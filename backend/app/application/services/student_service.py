"""Student onboarding service."""

from datetime import UTC, datetime
from uuid import UUID

from app.core.exceptions import ForbiddenError, NotFoundError, ValidationError
from app.domain.entities.auth import AuthUser
from app.domain.entities.student import StudentFaceRegistrationStatus, StudentProfile
from app.application.services.face_registration_service import (
    FaceRegistrationCapture,
    FaceRegistrationService,
)
from app.domain.repositories.student_repository import StudentRepository


class StudentService:
    REQUIRED_FACE_ANGLES = ("front", "left", "right", "up", "down")

    def __init__(
        self,
        repository: StudentRepository,
        face_registration_service: FaceRegistrationService | None = None,
    ) -> None:
        self._repository = repository
        self._face_registration_service = (
            face_registration_service or FaceRegistrationService()
        )

    def get_profile(self, current_user: AuthUser) -> StudentProfile:
        self._require_student(current_user)
        profile = self._repository.get_profile_by_user_id(current_user.id)
        if profile is None:
            raise NotFoundError("Student profile not found")
        return profile

    def update_profile(
        self,
        current_user: AuthUser,
        *,
        phone: str | None = None,
        avatar_url: str | None = None,
        department: str | None = None,
        semester: int | None = None,
        section: str | None = None,
        batch: str | None = None,
        emergency_contact_name: str | None = None,
        emergency_contact_phone: str | None = None,
        face_registered: bool | None = None,
    ) -> StudentProfile:
        self._require_student(current_user)

        if avatar_url and len(avatar_url) > 500_000:
            raise ValidationError("Profile photo is too large")

        profile = self._repository.update_profile(
            current_user.id,
            phone=phone,
            avatar_url=avatar_url,
            department=department,
            semester=semester,
            section=section,
            batch=batch,
            emergency_contact_name=emergency_contact_name,
            emergency_contact_phone=emergency_contact_phone,
            face_registered=face_registered,
            profile_completed=self._is_profile_complete(
                phone=phone,
                department=department,
                semester=semester,
                section=section,
                batch=batch,
                emergency_contact_name=emergency_contact_name,
                emergency_contact_phone=emergency_contact_phone,
                current=self._repository.get_profile_by_user_id(current_user.id),
            ),
        )
        self._repository.commit()
        return profile

    def register_device(
        self,
        current_user: AuthUser,
        *,
        fingerprint: str,
        browser: str,
        platform: str,
        user_agent: str | None,
    ) -> StudentProfile:
        self._require_student(current_user)

        if not fingerprint or len(fingerprint) < 16:
            raise ValidationError("Invalid device fingerprint")

        profile = self._repository.register_device(
            current_user.id,
            fingerprint=fingerprint,
            browser=browser,
            platform=platform,
            user_agent=user_agent,
        )
        self._repository.commit()
        return profile

    def complete_onboarding(self, current_user: AuthUser) -> StudentProfile:
        self._require_student(current_user)
        profile = self._repository.get_profile_by_user_id(current_user.id)
        if profile is None:
            raise NotFoundError("Student profile not found")

        missing = self._onboarding_missing_fields(profile)
        if missing:
            raise ValidationError(
                f"Complete all onboarding steps before finishing: {', '.join(missing)}"
            )

        completed = self._repository.complete_onboarding(current_user.id)
        self._repository.commit()
        return completed

    def get_face_status(self, current_user: AuthUser) -> StudentFaceRegistrationStatus:
        self._require_student(current_user)
        status = self._repository.get_face_status_by_user_id(current_user.id)
        if status is None:
            raise NotFoundError("Student profile not found")
        return status

    def register_face(
        self,
        current_user: AuthUser,
        *,
        captures: list[dict],
    ) -> StudentFaceRegistrationStatus:
        self._require_student(current_user)
        if len(captures) != len(self.REQUIRED_FACE_ANGLES):
            raise ValidationError("Capture all required face angles before registering")

        normalized_captures: list[FaceRegistrationCapture] = []
        seen_angles: set[str] = set()
        for raw_capture in captures:
            angle = str(raw_capture.get("angle", "")).strip().lower()
            if angle not in self.REQUIRED_FACE_ANGLES:
                raise ValidationError(f"Unsupported capture angle: {angle or 'unknown'}")
            if angle in seen_angles:
                raise ValidationError(f"Duplicate capture angle: {angle}")
            seen_angles.add(angle)

            face_count = int(raw_capture.get("face_count", 0))
            if face_count <= 0:
                raise ValidationError(f"No face detected for {angle} capture")
            if face_count > 1:
                raise ValidationError(f"Multiple faces detected for {angle} capture")

            confidence = raw_capture.get("detection_confidence")
            confidence_value = float(confidence) if confidence is not None else None
            if confidence_value is not None and confidence_value < 0.5:
                raise ValidationError(f"Low confidence face detection for {angle} capture")

            image_data_url = str(raw_capture.get("image_data_url", "")).strip()
            if not image_data_url.startswith("data:image/"):
                raise ValidationError(f"Invalid image capture for {angle}")

            captured_at_raw = raw_capture.get("captured_at")
            captured_at = None
            if captured_at_raw:
                captured_at = datetime.fromisoformat(str(captured_at_raw).replace("Z", "+00:00"))

            normalized_captures.append(
                FaceRegistrationCapture(
                    angle=angle,
                    image_data_url=image_data_url,
                    face_count=face_count,
                    detection_confidence=confidence_value,
                    captured_at=captured_at,
                    bounding_box=raw_capture.get("bounding_box"),
                )
            )

        missing = [
            angle for angle in self.REQUIRED_FACE_ANGLES if angle not in seen_angles
        ]
        if missing:
            raise ValidationError(
                f"Missing face captures: {', '.join(missing)}"
            )

        face_template = self._face_registration_service.generate_template(
            normalized_captures
        )
        registered = self._repository.register_face(
            current_user.id,
            registered_at=datetime.now(UTC),
            face_embedding=face_template,
        )
        self._repository.commit()
        return registered

    def _require_student(self, current_user: AuthUser) -> None:
        if "student" not in current_user.roles and "admin" not in current_user.roles:
            raise ForbiddenError("Student access required")

    def _is_profile_complete(
        self,
        *,
        phone: str | None,
        department: str | None,
        semester: int | None,
        section: str | None,
        batch: str | None,
        emergency_contact_name: str | None,
        emergency_contact_phone: str | None,
        current: StudentProfile | None,
    ) -> bool:
        effective_phone = phone if phone is not None else (current.phone if current else None)
        effective_department = (
            department if department is not None else (current.department if current else None)
        )
        effective_semester = (
            semester if semester is not None else (current.semester if current else None)
        )
        effective_section = (
            section if section is not None else (current.section if current else None)
        )
        effective_batch = batch if batch is not None else (current.batch if current else None)
        effective_emergency_name = (
            emergency_contact_name
            if emergency_contact_name is not None
            else (current.emergency_contact_name if current else None)
        )
        effective_emergency_phone = (
            emergency_contact_phone
            if emergency_contact_phone is not None
            else (current.emergency_contact_phone if current else None)
        )

        return all(
            [
                effective_phone,
                effective_department,
                effective_semester is not None,
                effective_section,
                effective_batch,
                effective_emergency_name,
                effective_emergency_phone,
            ]
        )

    def _onboarding_missing_fields(self, profile: StudentProfile) -> list[str]:
        missing: list[str] = []
        if not profile.phone:
            missing.append("phone")
        if not profile.department:
            missing.append("department")
        if profile.semester is None:
            missing.append("semester")
        if not profile.section:
            missing.append("section")
        if not profile.batch:
            missing.append("batch")
        if not profile.emergency_contact_name:
            missing.append("emergency contact name")
        if not profile.emergency_contact_phone:
            missing.append("emergency contact phone")
        if not profile.device_registered:
            missing.append("device registration")
        return missing
