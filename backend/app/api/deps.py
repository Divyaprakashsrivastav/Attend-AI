"""FastAPI dependency injection."""

from collections.abc import Generator
from typing import Annotated, Callable
from uuid import UUID

import jwt
from fastapi import Depends, HTTPException, Request, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.application.services.auth_service import AuthService
from app.core.config import Settings, get_settings
from app.core.exceptions import ForbiddenError, UnauthorizedError
from app.core.security import decode_token
from app.domain.entities.auth import AuthUser
from app.infrastructure.database.session import get_db
from app.infrastructure.repositories.auth_repository import SqlAlchemyAuthRepository

SettingsDep = Annotated[Settings, Depends(get_settings)]
DbSession = Annotated[Session, Depends(get_db)]

bearer_scheme = HTTPBearer(auto_error=False)


def get_auth_repository(db: DbSession) -> SqlAlchemyAuthRepository:
    return SqlAlchemyAuthRepository(db)


AuthRepositoryDep = Annotated[SqlAlchemyAuthRepository, Depends(get_auth_repository)]


def get_auth_service(
    repository: AuthRepositoryDep,
    settings: SettingsDep,
) -> AuthService:
    return AuthService(repository, settings)


AuthServiceDep = Annotated[AuthService, Depends(get_auth_service)]


def get_request_meta(request: Request) -> tuple[str | None, str | None]:
    user_agent = request.headers.get("user-agent")
    forwarded = request.headers.get("x-forwarded-for")
    ip_address = forwarded.split(",")[0].strip() if forwarded else request.client.host
    return user_agent, ip_address


def get_current_token_payload(
    settings: SettingsDep,
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(bearer_scheme)],
) -> dict:
    """Validate Bearer JWT access token."""
    if credentials is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated",
            headers={"WWW-Authenticate": "Bearer"},
        )
    try:
        payload = decode_token(credentials.credentials, settings)
    except jwt.PyJWTError as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired token",
            headers={"WWW-Authenticate": "Bearer"},
        ) from exc

    if payload.get("type") != "access":
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token type",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return payload


CurrentTokenPayload = Annotated[dict, Depends(get_current_token_payload)]


def get_current_user(
    payload: CurrentTokenPayload,
    auth_service: AuthServiceDep,
) -> AuthUser:
    """Load the authenticated user from the database."""
    try:
        user_id = UUID(payload["sub"])
    except (KeyError, ValueError) as exc:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid token subject",
        ) from exc

    try:
        return auth_service.get_current_user(user_id)
    except UnauthorizedError as exc:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail=exc.message) from exc


CurrentUser = Annotated[AuthUser, Depends(get_current_user)]


def require_roles(*allowed_roles: str) -> Callable:
    """Role-based access control dependency factory."""

    def dependency(current_user: CurrentUser) -> AuthUser:
        if not any(role in current_user.roles for role in allowed_roles):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Insufficient permissions",
            )
        return current_user

    return dependency
