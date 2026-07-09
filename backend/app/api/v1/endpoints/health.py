"""Health and readiness endpoints."""

from fastapi import APIRouter, status
from fastapi.responses import JSONResponse

from app.api.deps import SettingsDep
from app.infrastructure.database.session import check_db_connection
from app.schemas.common import HealthResponse, MessageResponse

router = APIRouter(tags=["Health"])


@router.get("/health", response_model=HealthResponse)
def health_check(settings: SettingsDep) -> HealthResponse:
    """Liveness probe — confirms the API process is running."""
    return HealthResponse(
        service=settings.app_name,
        version=settings.app_version,
        environment=settings.environment,
    )


@router.get("/ready", response_model=MessageResponse)
def readiness_check() -> MessageResponse | JSONResponse:
    """Readiness probe — verifies database connectivity."""
    if not check_db_connection():
        return JSONResponse(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            content={
                "error": {
                    "code": "database_unavailable",
                    "message": "Database is not reachable",
                }
            },
        )
    return MessageResponse(message="ready")
