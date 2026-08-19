from datetime import datetime

from fastapi import APIRouter, Depends, HTTPException, Header
from pydantic import BaseModel
from sqlalchemy.orm import Session

from ..core.db import get_db
from ..core.security import verify_password, create_token, decode_token
from ..models.models import User, Complaint
from ..schemas import ComplaintOut

router = APIRouter(prefix="/api/police", tags=["Police"])


class PoliceNoteIn(BaseModel):
    note: str


class StatusUpdateIn(BaseModel):
    status: str


def current_police(db: Session, authorization: str | None):
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(401, "Authentication required")

    try:
        token = authorization.split(" ", 1)[1]
        payload = decode_token(token)
        user = db.get(User, int(payload["sub"]))
    except Exception:
        raise HTTPException(401, "Invalid token")

    if not user or user.role != "police":
        raise HTTPException(403, "Police authorization required")

    return user


def complaint_output(c: Complaint):
    return ComplaintOut(
        complaint_id=c.complaint_id,
        title=c.title,
        category=c.category,
        priority=c.priority,
        status=c.status,
        created_at=c.created_at.isoformat(),
        phone=c.phone,
        location=c.location,
        received_at=c.received_at.isoformat() if c.received_at else None,
        viewed_at=c.viewed_at.isoformat() if c.viewed_at else None,
        investigation_started_at=(
            c.investigation_started_at.isoformat()
            if c.investigation_started_at else None
        ),
        resolved_at=(
            c.resolved_at.isoformat()
            if c.resolved_at else None
        ),
        closed_at=(
            c.closed_at.isoformat()
            if c.closed_at else None
        ),
        police_note=c.police_note,
    )


@router.post("/login")
def police_login(
    username: str,
    password: str,
    db: Session = Depends(get_db),
):
    username = username.strip().lower()

    officer = (
        db.query(User)
        .filter(User.username == username)
        .first()
    )

    if not officer:
        raise HTTPException(
            401,
            "Invalid police username or password"
        )

    if officer.role != "police":
        raise HTTPException(
            403,
            "This account is not a police account"
        )

    if not verify_password(password, officer.password_hash):
        raise HTTPException(
            401,
            "Invalid police username or password"
        )

    token = create_token(str(officer.id), "police")

    return {
        "access_token": token,
        "user": {
            "id": officer.id,
            "username": officer.username,
            "name": officer.name,
            "email": officer.email,
            "role": officer.role,
        },
    }


@router.get("/cases", response_model=list[ComplaintOut])
def police_cases(
    authorization: str | None = Header(default=None),
    db: Session = Depends(get_db),
):
    current_police(db, authorization)

    rows = (
        db.query(Complaint)
        .order_by(Complaint.created_at.desc())
        .all()
    )

    return [complaint_output(c) for c in rows]


@router.patch("/cases/{complaint_id}/view")
def mark_viewed(
    complaint_id: str,
    authorization: str | None = Header(default=None),
    db: Session = Depends(get_db),
):
    officer = current_police(db, authorization)

    complaint = (
        db.query(Complaint)
        .filter(Complaint.complaint_id == complaint_id)
        .first()
    )

    if not complaint:
        raise HTTPException(404, "Complaint not found")

    now = datetime.utcnow()

    if not complaint.received_at:
        complaint.received_at = now

    if not complaint.viewed_at:
        complaint.viewed_at = now

    complaint.viewed_by = officer.id

    if complaint.status == "submitted":
        complaint.status = "viewed"

    db.commit()
    db.refresh(complaint)

    return complaint_output(complaint)


@router.patch("/cases/{complaint_id}/status")
def update_status(
    complaint_id: str,
    data: StatusUpdateIn,
    authorization: str | None = Header(default=None),
    db: Session = Depends(get_db),
):
    current_police(db, authorization)

    allowed = {
        "submitted",
        "received",
        "viewed",
        "under_investigation",
        "resolved",
        "closed",
    }

    if data.status not in allowed:
        raise HTTPException(400, "Invalid complaint status")

    complaint = (
        db.query(Complaint)
        .filter(Complaint.complaint_id == complaint_id)
        .first()
    )

    if not complaint:
        raise HTTPException(404, "Complaint not found")

    now = datetime.utcnow()

    if not complaint.received_at:
        complaint.received_at = now

    if data.status in {
        "viewed",
        "under_investigation",
        "resolved",
        "closed",
    }:
        if not complaint.viewed_at:
            complaint.viewed_at = now

    if data.status == "under_investigation":
        if not complaint.investigation_started_at:
            complaint.investigation_started_at = now

    if data.status == "resolved":
        if not complaint.resolved_at:
            complaint.resolved_at = now

    if data.status == "closed":
        if not complaint.resolved_at:
            complaint.resolved_at = now
        if not complaint.closed_at:
            complaint.closed_at = now

    complaint.status = data.status

    db.commit()
    db.refresh(complaint)

    return complaint_output(complaint)


@router.patch("/cases/{complaint_id}/note")
def save_police_note(
    complaint_id: str,
    data: PoliceNoteIn,
    authorization: str | None = Header(default=None),
    db: Session = Depends(get_db),
):
    current_police(db, authorization)

    complaint = (
        db.query(Complaint)
        .filter(Complaint.complaint_id == complaint_id)
        .first()
    )

    if not complaint:
        raise HTTPException(404, "Complaint not found")

    complaint.police_note = data.note.strip()

    if not complaint.received_at:
        complaint.received_at = datetime.utcnow()

    db.commit()
    db.refresh(complaint)

    return complaint_output(complaint)
