"""Student profile and onboarding endpoints."""

from fastapi import APIRouter, Depends, HTTPException, Request, status

from app.api.deps import CurrentUser, DbSession, get_request_meta
from app.application.services.student_service import StudentService
from app.core.exceptions import AppError, ForbiddenError, NotFoundError, ValidationError
from app.infrastructure.repositories.student_repository import SqlAlchemyStudentRepository
from app.schemas.student import (
    DeviceRegisterRequest,
    StudentFaceRegisterRequest,
    StudentFaceRegisterResponse,
    StudentFaceStatusResponse,
    OnboardingCompleteResponse,
    StudentProfileResponse,
    StudentProfileUpdateRequest,
    face_status_to_response,
    profile_to_response,
)

router = APIRouter(prefix="/student", tags=["student"])


def get_student_service(db: DbSession) -> StudentService:
    return StudentService(SqlAlchemyStudentRepository(db))


StudentServiceDep = Depends(get_student_service)


@router.get("/profile", response_model=StudentProfileResponse)
def get_student_profile(
    current_user: CurrentUser,
    service: StudentService = StudentServiceDep,
) -> StudentProfileResponse:
    try:
        profile = service.get_profile(current_user)
        return profile_to_response(profile)
    except NotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=exc.message) from exc
    except ForbiddenError as exc:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=exc.message) from exc


@router.put("/profile", response_model=StudentProfileResponse)
def update_student_profile(
    body: StudentProfileUpdateRequest,
    current_user: CurrentUser,
    service: StudentService = StudentServiceDep,
) -> StudentProfileResponse:
    try:
        profile = service.update_profile(
            current_user,
            phone=body.phone,
            avatar_url=body.avatar_url,
            department=body.department,
            semester=body.semester,
            section=body.section,
            batch=body.batch,
            emergency_contact_name=body.emergency_contact_name,
            emergency_contact_phone=body.emergency_contact_phone,
            face_registered=body.face_registered,
        )
        return profile_to_response(profile)
    except ValidationError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=exc.message) from exc
    except (NotFoundError, ForbiddenError) as exc:
        status_code = (
            status.HTTP_404_NOT_FOUND
            if isinstance(exc, NotFoundError)
            else status.HTTP_403_FORBIDDEN
        )
        raise HTTPException(status_code=status_code, detail=exc.message) from exc


@router.post("/device/register", response_model=StudentProfileResponse)
def register_student_device(
    body: DeviceRegisterRequest,
    request: Request,
    current_user: CurrentUser,
    service: StudentService = StudentServiceDep,
) -> StudentProfileResponse:
    user_agent, _ = get_request_meta(request)
    try:
        profile = service.register_device(
            current_user,
            fingerprint=body.fingerprint,
            browser=body.browser,
            platform=body.platform,
            user_agent=body.user_agent or user_agent,
        )
        return profile_to_response(profile)
    except ValidationError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=exc.message) from exc
    except (NotFoundError, ForbiddenError) as exc:
        status_code = (
            status.HTTP_404_NOT_FOUND
            if isinstance(exc, NotFoundError)
            else status.HTTP_403_FORBIDDEN
        )
        raise HTTPException(status_code=status_code, detail=exc.message) from exc


@router.post("/onboarding/complete", response_model=OnboardingCompleteResponse)
def complete_student_onboarding(
    current_user: CurrentUser,
    service: StudentService = StudentServiceDep,
) -> OnboardingCompleteResponse:
    try:
        profile = service.complete_onboarding(current_user)
        return OnboardingCompleteResponse(
            message="Onboarding completed successfully",
            profile=profile_to_response(profile),
        )
    except ValidationError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=exc.message) from exc
    except AppError as exc:
        status_code = status.HTTP_404_NOT_FOUND if isinstance(exc, NotFoundError) else status.HTTP_403_FORBIDDEN
        raise HTTPException(status_code=status_code, detail=exc.message) from exc


@router.get("/face/status", response_model=StudentFaceStatusResponse)
def get_student_face_status(
    current_user: CurrentUser,
    service: StudentService = StudentServiceDep,
) -> StudentFaceStatusResponse:
    try:
        face_status = service.get_face_status(current_user)
        return face_status_to_response(face_status)
    except NotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=exc.message) from exc
    except ForbiddenError as exc:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=exc.message) from exc


@router.post("/face/register", response_model=StudentFaceRegisterResponse)
def register_student_face(
    body: StudentFaceRegisterRequest,
    current_user: CurrentUser,
    service: StudentService = StudentServiceDep,
) -> StudentFaceRegisterResponse:
    try:
        face_status = service.register_face(
            current_user,
            captures=[capture.model_dump() for capture in body.captures],
        )
        return StudentFaceRegisterResponse(
            message="Face registered successfully",
            status=face_status_to_response(face_status),
        )
    except ValidationError as exc:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail=exc.message) from exc
    except NotFoundError as exc:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail=exc.message) from exc
    except ForbiddenError as exc:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=exc.message) from exc
