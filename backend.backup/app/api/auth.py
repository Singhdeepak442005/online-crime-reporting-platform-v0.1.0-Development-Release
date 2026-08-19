from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..core.db import get_db
from ..core.security import hash_password, verify_password, create_token
from ..models.models import User
from ..schemas import RegisterIn, LoginIn

router = APIRouter(
    prefix="/api/auth",
    tags=["Authentication"]
)


@router.post("/register")
def register(
    data: RegisterIn,
    db: Session = Depends(get_db)
):
    username = data.username.strip().lower()

    existing_username = (
        db.query(User)
        .filter(User.username == username)
        .first()
    )

    if existing_username:
        raise HTTPException(
            status_code=409,
            detail="Username is already taken"
        )

    existing_email = (
        db.query(User)
        .filter(User.email == data.email)
        .first()
    )

    if existing_email:
        raise HTTPException(
            status_code=409,
            detail="Email is already registered"
        )

    user = User(
        username=username,
        name=data.name.strip(),
        email=data.email,
        password_hash=hash_password(data.password),
        role="citizen"
    )

    db.add(user)
    db.commit()
    db.refresh(user)

    token = create_token(
        str(user.id),
        user.role
    )

    return {
        "access_token": token,
        "user": {
            "id": user.id,
            "username": user.username,
            "name": user.name,
            "email": user.email,
            "role": user.role
        }
    }


@router.post("/login")
def login(
    data: LoginIn,
    db: Session = Depends(get_db)
):
    username = data.username.strip().lower()

    user = (
        db.query(User)
        .filter(User.username == username)
        .first()
    )

    if not user:
        raise HTTPException(
            status_code=401,
            detail="Invalid username or password"
        )

    if not verify_password(
        data.password,
        user.password_hash
    ):
        raise HTTPException(
            status_code=401,
            detail="Invalid username or password"
        )

    token = create_token(
        str(user.id),
        user.role
    )

    return {
        "access_token": token,
        "user": {
            "id": user.id,
            "username": user.username,
            "name": user.name,
            "email": user.email,
            "role": user.role
        }
    }
