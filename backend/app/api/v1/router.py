from fastapi import APIRouter

from app.api.v1.admin import router as admin_router
from app.api.v1.auth import router as auth_router
from app.api.v1.curriculum import router as curriculum_router
from app.api.v1.gamification import router as gamification_router
from app.api.v1.quiz import router as quiz_router

api_router = APIRouter()
api_router.include_router(auth_router)
api_router.include_router(curriculum_router)
api_router.include_router(quiz_router)
api_router.include_router(gamification_router)
api_router.include_router(admin_router)
