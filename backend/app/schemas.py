from pydantic import BaseModel, EmailStr, Field
from typing import Any


class RegisterIn(BaseModel):
    username: str = Field(
        min_length=3,
        max_length=80,
        pattern=r"^[A-Za-z0-9_.-]+$"
    )
    name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


class LoginIn(BaseModel):
    username: str = Field(min_length=3, max_length=80)
    password: str = Field(min_length=8, max_length=128)


class ComplaintIn(BaseModel):
    title: str = Field(min_length=3, max_length=180)
    description: str = Field(min_length=10)
    category: str = Field(min_length=2, max_length=100)
    priority: str = "normal"
    location: str | None = None
    amount: int | None = None
    phone: str = Field(
        min_length=13,
        max_length=13,
        pattern=r"^\+91[0-9]{10}$"
    )
    metadata: dict[str, Any] = {}


class AIAnalyzeIn(BaseModel):
    text: str = Field(min_length=3)


class ComplaintOut(BaseModel):
    complaint_id: str
    title: str
    category: str
    priority: str
    status: str
    created_at: str
    phone: str | None = None
    location: str | None = None
    received_at: str | None = None
    viewed_at: str | None = None
    investigation_started_at: str | None = None
    resolved_at: str | None = None
    closed_at: str | None = None
    police_note: str | None = None
