from fastapi import APIRouter, Depends, HTTPException, Header
from sqlalchemy.orm import Session

from ..core.db import get_db
from ..core.security import verify_password, create_token, decode_token
from ..models.models import User, Complaint
from ..schemas import ComplaintOut

router = APIRouter(prefix="/api/police", tags=["Police"])


def current_police(db: Session, authorization: str | None):
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(401, "Authentication required")
    try:
        payload = decode_token(authorization.split(" ", 1)[1])
        user = db.get(User, int(payload["sub"]))
    except Exception:
        raise HTTPException(401, "Invalid token")
    if not user or user.role != "police":
        raise HTTPException(403, "Police authorization required")
    return user


@router.post("/login")
def police_login(
    username: str,
    password: str,
    db: Session = Depends(get_db),
):
    username = username.strip().lower()
    officer = db.query(User).filter(User.username == username).first()
    if not officer:
        raise HTTPException(401, "Invalid police username or password")
    if officer.role != "police":
        raise HTTPException(403, "This account is not a police account")
    if not verify_password(password, officer.password_hash):
        raise HTTPException(401, "Invalid police username or password")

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
    rows = db.query(Complaint).order_by(Complaint.created_at.desc()).all()
    return [
        ComplaintOut(
            complaint_id=c.complaint_id,
            title=c.title,
            category=c.category,
            priority=c.priority,
            status=c.status,
            created_at=c.created_at.isoformat(),
        )
        for c in rows
    ]
