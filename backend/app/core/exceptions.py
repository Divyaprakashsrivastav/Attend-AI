"""Application-wide exception types and HTTP mapping."""

from fastapi import FastAPI, Request, status
from fastapi.responses import JSONResponse

from app.core.logging import get_logger


class AppError(Exception):
    """Base application error."""

    def __init__(self, message: str, *, code: str = "app_error") -> None:
        self.message = message
        self.code = code
        super().__init__(message)


class NotFoundError(AppError):
    """Resource not found."""

    def __init__(self, message: str = "Resource not found") -> None:
        super().__init__(message, code="not_found")


class UnauthorizedError(AppError):
    """Authentication required or invalid credentials."""

    def __init__(self, message: str = "Unauthorized") -> None:
        super().__init__(message, code="unauthorized")


class ForbiddenError(AppError):
    """Authenticated but not permitted."""

    def __init__(self, message: str = "Forbidden") -> None:
        super().__init__(message, code="forbidden")


class ValidationError(AppError):
    """Invalid input or business rule violation."""

    def __init__(self, message: str = "Validation failed") -> None:
        super().__init__(message, code="validation_error")


class ConflictError(AppError):
    """Resource conflict (duplicate, state violation)."""

    def __init__(self, message: str = "Conflict", *, code: str = "conflict") -> None:
        super().__init__(message, code=code)


class ServiceUnavailableError(AppError):
    """Dependency unavailable (e.g. database)."""

    def __init__(self, message: str = "Service temporarily unavailable") -> None:
        super().__init__(message, code="service_unavailable")


def register_exception_handlers(app: FastAPI) -> None:
    """Map domain exceptions to consistent JSON error responses."""

    def _find_operational_error(exc: BaseException):
        from sqlalchemy.exc import OperationalError

        if isinstance(exc, OperationalError):
            return exc
        if isinstance(exc, ExceptionGroup):
            for sub in exc.exceptions:
                found = _find_operational_error(sub)
                if found is not None:
                    return found
        cause = exc.__cause__ or exc.__context__
        if cause is not None and cause is not exc:
            return _find_operational_error(cause)
        return None

    @app.exception_handler(AppError)
    async def app_error_handler(_request: Request, exc: AppError) -> JSONResponse:
        status_code = status.HTTP_400_BAD_REQUEST
        if isinstance(exc, NotFoundError):
            status_code = status.HTTP_404_NOT_FOUND
        elif isinstance(exc, UnauthorizedError):
            status_code = status.HTTP_401_UNAUTHORIZED
        elif isinstance(exc, ForbiddenError):
            status_code = status.HTTP_403_FORBIDDEN
        elif isinstance(exc, ConflictError):
            status_code = status.HTTP_409_CONFLICT
        elif isinstance(exc, ServiceUnavailableError):
            status_code = status.HTTP_503_SERVICE_UNAVAILABLE

        return JSONResponse(
            status_code=status_code,
            content={"error": {"code": exc.code, "message": exc.message}},
        )

    @app.exception_handler(Exception)
    async def unhandled_error_handler(request: Request, exc: Exception) -> JSONResponse:
        logger = get_logger("app.errors")

        operational_error = _find_operational_error(exc)
        if operational_error is not None:
            logger.error(
                "Database error on %s %s: %s",
                request.method,
                request.url.path,
                operational_error,
            )
            return JSONResponse(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                content={
                    "error": {
                        "code": "database_unavailable",
                        "message": "Database is not available. Start PostgreSQL or enable USE_SQLITE=true.",
                    }
                },
            )

        logger.exception("Unhandled error on %s %s", request.method, request.url.path)
        return JSONResponse(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            content={"error": {"code": "internal_error", "message": "Internal server error"}},
        )
