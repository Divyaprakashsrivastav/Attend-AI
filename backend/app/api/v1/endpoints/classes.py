"""Class (course) REST endpoints."""

from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query, status

from app.api.deps import CurrentUser, DbSession
from app.application.services.class_service import ClassService
from app.core.exceptions import AppError, ConflictError, ForbiddenError, NotFoundError, ValidationError
from app.infrastructure.repositories.class_repository import SqlAlchemyClassRepository
from app.schemas.class_schema import (
    AssignClassroomRequest,
    AssignScheduleRequest,
    AssignStudentsRequest,
    AssignSubjectsRequest,
    ClassFormPayload,
    ClassListResponse,
    ClassResponse,
    EnrollmentStudentListResponse,
    EnrollmentStudentResponse,
    SubjectListResponse,
    SubjectResponse,
)

router = APIRouter(prefix="/classes", tags=["classes"])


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


@router.get("", response_model=ClassListResponse)
def list_classes(
    current_user: CurrentUser,
    service: ClassService = ClassServiceDep,
) -> ClassListResponse:
    try:
        items = [ClassResponse(**item) for item in service.list_classes(current_user)]
        return ClassListResponse(items=items)
    except AppError as exc:
        raise _handle_error(exc) from exc


@router.get("/subjects", response_model=SubjectListResponse)
def list_subjects(
    current_user: CurrentUser,
    service: ClassService = ClassServiceDep,
) -> SubjectListResponse:
    try:
        items = [SubjectResponse(**item) for item in service.list_subjects(current_user)]
        return SubjectListResponse(items=items)
    except AppError as exc:
        raise _handle_error(exc) from exc


@router.post("", response_model=ClassResponse, status_code=status.HTTP_201_CREATED)
def create_class(
    body: ClassFormPayload,
    current_user: CurrentUser,
    service: ClassService = ClassServiceDep,
) -> ClassResponse:
    try:
        return ClassResponse(**service.create_class(current_user, body))
    except AppError as exc:
        raise _handle_error(exc) from exc


@router.get("/{class_id}/students", response_model=EnrollmentStudentListResponse)
def list_class_students(
    class_id: UUID,
    current_user: CurrentUser,
    search: str | None = Query(default=None),
    department: str | None = Query(default=None),
    semester: int | None = Query(default=None),
    section: str | None = Query(default=None),
    service: ClassService = ClassServiceDep,
) -> EnrollmentStudentListResponse:
    try:
        items = service.list_assigned_students(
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


@router.post("/{class_id}/students", response_model=EnrollmentStudentListResponse)
def add_class_students(
    class_id: UUID,
    body: AssignStudentsRequest,
    current_user: CurrentUser,
    service: ClassService = ClassServiceDep,
) -> EnrollmentStudentListResponse:
    try:
        items = service.add_students(current_user, class_id, body.studentIds)
        return EnrollmentStudentListResponse(
            items=[EnrollmentStudentResponse(**item) for item in items]
        )
    except AppError as exc:
        raise _handle_error(exc) from exc


@router.delete("/{class_id}/students/{student_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_class_student(
    class_id: UUID,
    student_id: UUID,
    current_user: CurrentUser,
    service: ClassService = ClassServiceDep,
) -> None:
    try:
        service.remove_student(current_user, class_id, student_id)
    except AppError as exc:
        raise _handle_error(exc) from exc


@router.put("/{class_id}", response_model=ClassResponse)
def update_class(
    class_id: UUID,
    body: ClassFormPayload,
    current_user: CurrentUser,
    service: ClassService = ClassServiceDep,
) -> ClassResponse:
    try:
        return ClassResponse(**service.update_class(current_user, class_id, body))
    except AppError as exc:
        raise _handle_error(exc) from exc


@router.delete("/{class_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_class(
    class_id: UUID,
    current_user: CurrentUser,
    service: ClassService = ClassServiceDep,
) -> None:
    try:
        service.delete_class(current_user, class_id)
    except AppError as exc:
        raise _handle_error(exc) from exc


@router.put("/{class_id}/students", response_model=ClassResponse)
def assign_students(
    class_id: UUID,
    body: AssignStudentsRequest,
    current_user: CurrentUser,
    service: ClassService = ClassServiceDep,
) -> ClassResponse:
    try:
        return ClassResponse(
            **service.assign_students(current_user, class_id, body.studentIds)
        )
    except AppError as exc:
        raise _handle_error(exc) from exc


@router.put("/{class_id}/subjects", response_model=ClassResponse)
def assign_subjects(
    class_id: UUID,
    body: AssignSubjectsRequest,
    current_user: CurrentUser,
    service: ClassService = ClassServiceDep,
) -> ClassResponse:
    try:
        return ClassResponse(
            **service.assign_subjects(current_user, class_id, body.subjectIds)
        )
    except AppError as exc:
        raise _handle_error(exc) from exc


@router.put("/{class_id}/schedule", response_model=ClassResponse)
def assign_schedule(
    class_id: UUID,
    body: AssignScheduleRequest,
    current_user: CurrentUser,
    service: ClassService = ClassServiceDep,
) -> ClassResponse:
    try:
        return ClassResponse(
            **service.assign_schedule(current_user, class_id, body.schedule)
        )
    except AppError as exc:
        raise _handle_error(exc) from exc


@router.put("/{class_id}/classroom", response_model=ClassResponse)
def assign_classroom(
    class_id: UUID,
    body: AssignClassroomRequest,
    current_user: CurrentUser,
    service: ClassService = ClassServiceDep,
) -> ClassResponse:
    try:
        return ClassResponse(
            **service.assign_classroom(current_user, class_id, body.classroomId)
        )
    except AppError as exc:
        raise _handle_error(exc) from exc
