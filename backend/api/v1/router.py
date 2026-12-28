from fastapi import APIRouter

from api.v1 import (
    beyond,
    cms_snapshot,
    contact,
    featured_work,
    health,
    hero,
    journey,
    navigation,
    profile,
    profile_overview,
    projects,
)

api_v1_router = APIRouter()
api_v1_router.include_router(health.router)
api_v1_router.include_router(cms_snapshot.router)
api_v1_router.include_router(navigation.router)
api_v1_router.include_router(hero.router)
api_v1_router.include_router(profile.router)
api_v1_router.include_router(profile_overview.router)
api_v1_router.include_router(featured_work.router)
api_v1_router.include_router(journey.router)
api_v1_router.include_router(beyond.router)
api_v1_router.include_router(contact.router)
api_v1_router.include_router(projects.router)