import uuid

from fastapi import APIRouter, Depends, Query
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.v1.deps import require_admin
from app.core.exceptions import BadRequestError, NotFoundError
from app.core.security import hash_password
from app.database import get_db
from app.models.user import User
from app.schemas.user import CreateStudentRequest, UpdateStudentRequest, UserResponse

router = APIRouter(prefix="/admin", tags=["admin"])


@router.get("/students", response_model=list[UserResponse])
async def list_students(
    search: str | None = Query(None),
    skip: int = Query(0, ge=0),
    limit: int = Query(50, ge=1, le=100),
    admin: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    query = select(User).where(User.role == "student").offset(skip).limit(limit)
    if search:
        query = query.where(
            User.display_name.ilike(f"%{search}%") | User.username.ilike(f"%{search}%")
        )
    query = query.order_by(User.display_name)
    result = await db.execute(query)
    return result.scalars().all()


@router.post("/students", response_model=UserResponse, status_code=201)
async def create_student(
    body: CreateStudentRequest,
    admin: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    existing = await db.execute(select(User).where(User.username == body.username))
    if existing.scalar_one_or_none():
        raise BadRequestError("Username already taken")

    student = User(
        username=body.username,
        display_name=body.display_name,
        password_hash=hash_password(body.password),
        role="student",
        tier=body.tier,
        email=body.email,
        created_by=admin.id,
    )
    db.add(student)
    await db.commit()
    await db.refresh(student)
    return student


@router.get("/students/{student_id}", response_model=UserResponse)
async def get_student(
    student_id: uuid.UUID,
    admin: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(User).where(User.id == student_id, User.role == "student")
    )
    student = result.scalar_one_or_none()
    if not student:
        raise NotFoundError("Student not found")
    return student


@router.put("/students/{student_id}", response_model=UserResponse)
async def update_student(
    student_id: uuid.UUID,
    body: UpdateStudentRequest,
    admin: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(User).where(User.id == student_id, User.role == "student")
    )
    student = result.scalar_one_or_none()
    if not student:
        raise NotFoundError("Student not found")

    if body.display_name is not None:
        student.display_name = body.display_name
    if body.tier is not None:
        student.tier = body.tier
    if body.is_active is not None:
        student.is_active = body.is_active
    if body.email is not None:
        student.email = body.email

    await db.commit()
    await db.refresh(student)
    return student


@router.post("/students/{student_id}/reset-password")
async def reset_student_password(
    student_id: uuid.UUID,
    admin: User = Depends(require_admin),
    db: AsyncSession = Depends(get_db),
):
    result = await db.execute(
        select(User).where(User.id == student_id, User.role == "student")
    )
    student = result.scalar_one_or_none()
    if not student:
        raise NotFoundError("Student not found")

    temp_password = f"reset_{student.username}_2024"
    student.password_hash = hash_password(temp_password)
    await db.commit()
    return {"message": "Password reset", "temporary_password": temp_password}
