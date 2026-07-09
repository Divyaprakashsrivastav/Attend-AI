"""FastAPI application factory."""

from contextlib import asynccontextmanager

import asyncio
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.middleware import RequestLoggingMiddleware
from app.api.v1.router import api_router
from app.core.config import Settings, get_settings
from app.core.exceptions import register_exception_handlers
from app.core.logging import get_logger, setup_logging
from app.infrastructure.database.session import check_db_connection, ensure_schema, init_db
from app.infrastructure.realtime.notification_runtime import notification_runtime
from app.infrastructure.realtime.session_runtime import session_runtime

logger = get_logger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Startup and shutdown hooks."""
    settings: Settings = app.state.settings
    setup_logging(settings)
    if settings.is_production and settings.using_default_jwt_secret:
        raise RuntimeError("JWT_SECRET_KEY must be set in production")
    session_runtime.bind_loop(asyncio.get_running_loop())
    notification_runtime.bind_loop(asyncio.get_running_loop())
    init_db(settings)
    ensure_schema(settings)
    if not settings.is_sqlite:
        try:
            from app.infrastructure.database.session import run_postgres_migrations

            run_postgres_migrations(settings)
            logger.info("PostgreSQL migrations applied")
        except Exception as exc:
            logger.error("PostgreSQL migration failed: %s", exc)
            if settings.is_production:
                raise
    if check_db_connection():
        db_kind = "sqlite" if settings.is_sqlite else "postgresql"
        logger.info("Database connected (%s)", db_kind)
    else:
        logger.error("Database connection failed — registration and login will not work")
    logger.info("Starting %s [%s]", settings.app_name, settings.environment)
    yield
    logger.info("Shutting down %s", settings.app_name)


def create_app() -> FastAPI:
    """Build and configure the FastAPI application."""
    settings = get_settings()

    app = FastAPI(
        title=settings.app_name,
        version=settings.app_version,
        description="AttendAI backend API — attendance, BLE, and AI verification.",
        docs_url="/docs",
        redoc_url="/redoc",
        openapi_url="/openapi.json",
        lifespan=lifespan,
    )
    app.state.settings = settings

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    app.add_middleware(RequestLoggingMiddleware)

    register_exception_handlers(app)
    app.include_router(api_router, prefix=settings.api_v1_prefix)

    @app.get("/", tags=["Root"], include_in_schema=False)
    def root() -> dict[str, str]:
        return {
            "service": settings.app_name,
            "docs": "/docs",
            "health": f"{settings.api_v1_prefix}/health",
        }

    return app


app = create_app()
