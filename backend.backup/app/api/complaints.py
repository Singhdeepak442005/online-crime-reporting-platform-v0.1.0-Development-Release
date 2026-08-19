from datetime import datetime
import hashlib
import uuid

from fastapi import APIRouter, Depends, HTTPException, UploadFile, File, Header
from sqlalchemy.orm import Session

from ..core.db import get_db
from ..core.security import decode_token
from ..core.config import settings
from ..models.models import User, Complaint, Evidence
from ..schemas import ComplaintIn, ComplaintOut
from ..services.storage import ensure_bucket

router = APIRouter(prefix="/api/complaints", tags=["Complaints"])


def current_user(db: Session, authorization: str | None):
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(401, "Authentication required")
    try:
        payload = decode_token(authorization.split(" ", 1)[1])
        user = db.get(User, int(payload["sub"]))
    except Exception:
        raise HTTPException(401, "Invalid token")
    if not user:
        raise HTTPException(401, "User not found")
    return user


@router.post("", response_model=ComplaintOut)
def create_complaint(
    data: ComplaintIn,
    authorization: str | None = Header(default=None),
    db: Session = Depends(get_db),
):
    user = current_user(db, authorization)
    cid = "CR-" + uuid.uuid4().hex[:10].upper()
    c = Complaint(
        complaint_id=cid,
        user_id=user.id,
        title=data.title,
        description=data.description,
        category=data.category,
        priority=data.priority,
        location=data.location,
        amount=data.amount,
        metadata_json=data.metadata,
    )
    db.add(c)
    db.commit()
    db.refresh(c)
    return ComplaintOut(
        complaint_id=c.complaint_id,
        title=c.title,
        category=c.category,
        priority=c.priority,
        status=c.status,
        created_at=c.created_at.isoformat(),
    )


@router.get("", response_model=list[ComplaintOut])
def list_complaints(
    authorization: str | None = Header(default=None),
    db: Session = Depends(get_db),
):
    user = current_user(db, authorization)
    rows = (
        db.query(Complaint)
        .filter(Complaint.user_id == user.id)
        .order_by(Complaint.created_at.desc())
        .all()
    )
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


@router.post("/{complaint_id}/evidence")
async def upload_evidence(
    complaint_id: str,
    authorization: str | None = Header(default=None),
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
):
    user = current_user(db, authorization)
    complaint = (
        db.query(Complaint)
        .filter(
            Complaint.complaint_id == complaint_id,
            Complaint.user_id == user.id,
        )
        .first()
    )
    if not complaint:
        raise HTTPException(404, "Complaint not found")

    data = await file.read()
    if len(data) > 20 * 1024 * 1024:
        raise HTTPException(413, "File too large for this development build")

    sha = hashlib.sha256(data).hexdigest()
    client = ensure_bucket()
    safe_name = (file.filename or "evidence").replace("/", "_").replace("\\", "_")
    key = f"{complaint_id}/{uuid.uuid4().hex}-{safe_name}"
    client.put_object(
        Bucket=settings.s3_bucket,
        Key=key,
        Body=data,
        ContentType=file.content_type or "application/octet-stream",
    )

    ev = Evidence(
        complaint_id=complaint.id,
        filename=file.filename or "evidence",
        object_key=key,
        content_type=file.content_type or "application/octet-stream",
        sha256=sha,
    )
    db.add(ev)
    db.commit()
    return {
        "message": "Evidence uploaded",
        "filename": file.filename,
        "sha256": sha,
        "object_key": key,
    }
