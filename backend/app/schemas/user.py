import uuid
from datetime import datetime

from pydantic import BaseModel


class UserResponse(BaseModel):
    id: uuid.UUID
    username: str
    display_name: str
    role: str
    tier: str
    is_active: bool
    total_xp: int
    level: int
    avatar_url: str | None = None
    created_at: datetime

    model_config = {"from_attributes": True}


class CreateStudentRequest(BaseModel):
    username: str
    display_name: str
    password: str
    tier: str = "foundation"
    email: str | None = None


class UpdateStudentRequest(BaseModel):
    display_name: str | None = None
    tier: str | None = None
    is_active: bool | None = None
    email: str | None = None
