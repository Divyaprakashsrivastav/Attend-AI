"""Teacher-facing student directory endpoints."""

from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.api.deps import CurrentUser, DbSession
from app.application.services.class_service import ClassService
from app.core.exceptions import AppError, ConflictError, ForbiddenError, NotFoundError, ValidationError
from app.infrastructure.repositories.class_repository import SqlAlchemyClassRepository
from app.schemas.class_schema import EnrollmentStudentListResponse, EnrollmentStudentResponse

router = APIRouter(prefix="/students", tags=["students"])


def get_class_service(db: DbSession) -> ClassService:
    return ClassService(SqlAlchemyClassRepository(db))


ClassServiceDep = Depends(get_class_service)


def _handle_error(exc: AppError) -> HTTPException:
    if isinstance(exc, NotFoundError):
        code = status.HTTP_404_NOT_FOUND
    elif isinstance(exc, ForbiddenError):
        code = status.HTTP_403_FORBIDDEN
    elif isinstance(exc, ConflictError):
        code = status.HTTP_409_CONFLICT
    elif isinstance(exc, ValidationError):
        code = status.HTTP_400_BAD_REQUEST
    else:
        code = status.HTTP_400_BAD_REQUEST
    return HTTPException(status_code=code, detail=exc.message)


@router.get("", response_model=EnrollmentStudentListResponse)
def list_students(
    current_user: CurrentUser,
    search: str | None = Query(default=None),
    department: str | None = Query(default=None),
    semester: int | None = Query(default=None),
    section: str | None = Query(default=None),
    service: ClassService = ClassServiceDep,
) -> EnrollmentStudentListResponse:
    try:
        items = service.list_students(
            current_user,
            search=search,
            department=department,
            semester=semester,
            section=section,
        )
        return EnrollmentStudentListResponse(
            items=[EnrollmentStudentResponse(**item) for item in items]
        )
    except AppError as exc:
        raise _handle_error(exc) from exc


@router.get("/unassigned", response_model=EnrollmentStudentListResponse)
def list_unassigned_students(
    current_user: CurrentUser,
    class_id: UUID = Query(alias="classId"),
    search: str | None = Query(default=None),
    department: str | None = Query(default=None),
    semester: int | None = Query(default=None),
    section: str | None = Query(default=None),
    service: ClassService = ClassServiceDep,
) -> EnrollmentStudentListResponse:
    try:
        items = service.list_unassigned_students(
            current_user,
            class_id,
            search=search,
            department=department,
            semester=semester,
            section=section,
        )
        return EnrollmentStudentListResponse(
            items=[EnrollmentStudentResponse(**item) for item in items]
        )
    except AppError as exc:
        raise _handle_error(exc) from exc
