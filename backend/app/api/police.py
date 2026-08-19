from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..core.db import get_db
from ..core.security import verify_password, create_token
from ..models.models import User

router = APIRouter(
    prefix="/api/police",
    tags=["Police"]
)


@router.post("/login")
def police_login(
    username: str,
    password: str,
    db: Session = Depends(get_db)
):
    username = username.strip().lower()

    officer = (
        db.query(User)
        .filter(User.username == username)
        .first()
    )

    if not officer:
        raise HTTPException(
            status_code=401,
            detail="Invalid police username or password"
        )

    if officer.role != "police":
        raise HTTPException(
            status_code=403,
            detail="This account is not a police account"
        )

    if not verify_password(
        password,
        officer.password_hash
    ):
        raise HTTPException(
            status_code=401,
            detail="Invalid police username or password"
        )

    token = create_token(
        str(officer.id),
        "police"
    )

    return {
        "access_token": token,
        "user": {
            "id": officer.id,
            "username": officer.username,
            "name": officer.name,
            "email": officer.email,
            "role": officer.role
        }
    }
