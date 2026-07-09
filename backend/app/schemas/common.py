"""Shared API response envelopes."""

from typing import Any, Generic, TypeVar

from pydantic import BaseModel, Field

T = TypeVar("T")


class MessageResponse(BaseModel):
    """Simple message payload."""

    message: str


class HealthResponse(BaseModel):
    """Health check response."""

    status: str = "ok"
    service: str
    version: str
    environment: str


class ErrorDetail(BaseModel):
    """Standard error body."""

    code: str
    message: str


class ErrorResponse(BaseModel):
    """Wrapper for error responses."""

    error: ErrorDetail


class PaginatedResponse(BaseModel, Generic[T]):
    """Generic pagination envelope for list endpoints."""

    items: list[T]
    total: int = Field(ge=0)
    page: int = Field(ge=1, default=1)
    page_size: int = Field(ge=1, le=100, default=20)
    pages: int = Field(ge=0, default=0)


class TokenPayload(BaseModel):
    """JWT token pair (auth endpoints will use this later)."""

    access_token: str
    refresh_token: str
    token_type: str = "bearer"


class TokenClaims(BaseModel):
    """Decoded JWT claims."""

    sub: str
    type: str
    exp: int
    iat: int
    extra: dict[str, Any] = Field(default_factory=dict)
