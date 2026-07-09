"""Authentication API endpoints."""

from fastapi import APIRouter, Request, status

from app.api.deps import AuthServiceDep, CurrentUser, get_request_meta
from app.schemas.auth import (
    AuthResponse,
    ForgotPasswordRequest,
    ForgotPasswordResponse,
    LoginRequest,
    LogoutRequest,
    MessageResponse,
    RefreshRequest,
    RegisterRequest,
    ResetPasswordRequest,
    TokenRefreshResponse,
    UserResponse,
    user_to_response,
)

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/register", response_model=AuthResponse, status_code=status.HTTP_201_CREATED)
def register(
    payload: RegisterRequest,
    request: Request,
    auth_service: AuthServiceDep,
) -> AuthResponse:
    user_agent, ip_address = get_request_meta(request)
    user, access_token, refresh_token = auth_service.register(
        email=payload.email,
        password=payload.password,
        first_name=payload.first_name,
        last_name=payload.last_name,
        role=payload.role,
        institution_name=payload.institution_name,
        roll_number=payload.roll_number,
        employee_id=payload.employee_id,
        department=payload.department,
        semester=payload.semester,
        section=payload.section,
        user_agent=user_agent,
        ip_address=ip_address,
    )
    return AuthResponse(
        user=user_to_response(user),
        access_token=access_token,
        refresh_token=refresh_token,
    )


@router.post("/login", response_model=AuthResponse)
def login(
    payload: LoginRequest,
    request: Request,
    auth_service: AuthServiceDep,
) -> AuthResponse:
    user_agent, ip_address = get_request_meta(request)
    user, access_token, refresh_token = auth_service.login(
        email=payload.email,
        password=payload.password,
        user_agent=user_agent,
        ip_address=ip_address,
    )
    return AuthResponse(
        user=user_to_response(user),
        access_token=access_token,
        refresh_token=refresh_token,
    )


@router.post("/refresh", response_model=TokenRefreshResponse)
def refresh_tokens(
    payload: RefreshRequest,
    request: Request,
    auth_service: AuthServiceDep,
) -> TokenRefreshResponse:
    user_agent, ip_address = get_request_meta(request)
    _, access_token, refresh_token = auth_service.refresh(
        refresh_token=payload.refresh_token,
        user_agent=user_agent,
        ip_address=ip_address,
    )
    return TokenRefreshResponse(
        access_token=access_token,
        refresh_token=refresh_token,
    )


@router.post("/logout", response_model=MessageResponse)
def logout(payload: LogoutRequest, auth_service: AuthServiceDep) -> MessageResponse:
    auth_service.logout(refresh_token=payload.refresh_token)
    return MessageResponse(message="Logged out successfully")


@router.post("/forgot-password", response_model=ForgotPasswordResponse)
def forgot_password(
    payload: ForgotPasswordRequest,
    auth_service: AuthServiceDep,
) -> ForgotPasswordResponse:
    reset_url = auth_service.forgot_password(email=payload.email)
    return ForgotPasswordResponse(
        message="If an account exists for that email, a reset link has been sent.",
        reset_url=reset_url,
    )


@router.post("/reset-password", response_model=MessageResponse)
def reset_password(
    payload: ResetPasswordRequest,
    auth_service: AuthServiceDep,
) -> MessageResponse:
    auth_service.reset_password(token=payload.token, new_password=payload.password)
    return MessageResponse(message="Password reset successfully")


@router.get("/me", response_model=UserResponse)
def get_me(current_user: CurrentUser) -> UserResponse:
    return user_to_response(current_user)
