from fastapi import APIRouter

from api.v1 import beyond, contact, health, profile, projects

api_v1_router = APIRouter()
api_v1_router.include_router(health.router)
api_v1_router.include_router(beyond.router)
api_v1_router.include_router(contact.router)
api_v1_router.include_router(profile.router)
api_v1_router.include_router(projects.router)