"""Assignment module REST endpoints."""

from __future__ import annotations

from uuid import UUID

from fastapi import APIRouter, Depends, File, Form, HTTPException, Response, UploadFile, status

from app.api.deps import CurrentUser, DbSession
from app.application.services.assignment_service import AssignmentService
from app.core.config import get_settings
from app.core.exceptions import AppError, ForbiddenError, NotFoundError, ValidationError
from app.infrastructure.repositories.assignment_repository import SqlAlchemyAssignmentRepository
from app.schemas.assignments import (
    AssignmentCreateRequest,
    AssignmentSubmitResponse,
    AssignmentSubmissionListResponse,
    AssignmentTeacherItemResponse,
    AssignmentTeacherListResponse,
    AssignmentUpdateRequest,
    StudentAssignmentItemResponse,
    StudentAssignmentListResponse,
)

router = APIRouter(prefix="/assignments", tags=["assignments"])


def get_assignment_service(db: DbSession) -> AssignmentService:
    return AssignmentService(
        SqlAlchemyAssignmentRepository(db),
        get_settings(),
    )


AssignmentServiceDep = Depends(get_assignment_service)


def _handle_error(exc: AppError) -> HTTPException:
    if isinstance(exc, NotFoundError):
        code = status.HTTP_404_NOT_FOUND
    elif isinstance(exc, ForbiddenError):
        code = status.HTTP_403_FORBIDDEN
    elif isinstance(exc, ValidationError):
        code = status.HTTP_400_BAD_REQUEST
    else:
        code = status.HTTP_400_BAD_REQUEST
    return HTTPException(status_code=code, detail=exc.message)


@router.get("", response_model=AssignmentTeacherListResponse)
def list_teacher_assignments(
    current_user: CurrentUser,
    service: AssignmentService = AssignmentServiceDep,
) -> AssignmentTeacherListResponse:
    try:
        return AssignmentTeacherListResponse(
            items=[
                AssignmentTeacherItemResponse(**item)
                for item in service.list_teacher_assignments(current_user)
            ]
        )
    except AppError as exc:
        raise _handle_error(exc) from exc


@router.post("", response_model=AssignmentTeacherItemResponse, status_code=status.HTTP_201_CREATED)
def create_assignment(
    body: AssignmentCreateRequest,
    current_user: CurrentUser,
    service: AssignmentService = AssignmentServiceDep,
) -> AssignmentTeacherItemResponse:
    try:
        return AssignmentTeacherItemResponse(
            **service.create_assignment(current_user, body)
        )
    except AppError as exc:
        raise _handle_error(exc) from exc


@router.put("/{assignment_id}", response_model=AssignmentTeacherItemResponse)
def update_assignment(
    assignment_id: UUID,
    body: AssignmentUpdateRequest,
    current_user: CurrentUser,
    service: AssignmentService = AssignmentServiceDep,
) -> AssignmentTeacherItemResponse:
    try:
        return AssignmentTeacherItemResponse(
            **service.update_assignment(current_user, assignment_id, body)
        )
    except AppError as exc:
        raise _handle_error(exc) from exc


@router.delete(
    "/{assignment_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    response_class=Response,
    response_model=None,
)
def delete_assignment(
    assignment_id: UUID,
    current_user: CurrentUser,
    service: AssignmentService = AssignmentServiceDep,
) -> None:
    try:
        service.delete_assignment(current_user, assignment_id)
    except AppError as exc:
        raise _handle_error(exc) from exc


@router.get("/{assignment_id}/submissions", response_model=AssignmentSubmissionListResponse)
def get_assignment_submissions(
    assignment_id: UUID,
    current_user: CurrentUser,
    service: AssignmentService = AssignmentServiceDep,
) -> AssignmentSubmissionListResponse:
    try:
        payload = service.get_teacher_submissions(current_user, assignment_id)
        return AssignmentSubmissionListResponse(**payload)
    except AppError as exc:
        raise _handle_error(exc) from exc


@router.get("/student", response_model=StudentAssignmentListResponse)
def list_student_assignments(
    current_user: CurrentUser,
    service: AssignmentService = AssignmentServiceDep,
) -> StudentAssignmentListResponse:
    try:
        return StudentAssignmentListResponse(
            items=[
                StudentAssignmentItemResponse(**item)
                for item in service.list_student_assignments(current_user)
            ]
        )
    except AppError as exc:
        raise _handle_error(exc) from exc


@router.post("/{assignment_id}/submit", response_model=AssignmentSubmitResponse)
async def submit_assignment(
    assignment_id: UUID,
    current_user: CurrentUser,
    files: list[UploadFile] = File(...),
    notes: str | None = Form(default=None),
    service: AssignmentService = AssignmentServiceDep,
) -> AssignmentSubmitResponse:
    try:
        payload = []
        for file in files:
            payload.append(
                {
                    "filename": file.filename or "upload.bin",
                    "content_type": file.content_type or "application/octet-stream",
                    "content": await file.read(),
                }
            )
        return AssignmentSubmitResponse(
            **service.submit_assignment(current_user, assignment_id, payload, notes)
        )
    except AppError as exc:
        raise _handle_error(exc) from exc
