"""Student repository interface."""

from abc import ABC, abstractmethod
from datetime import datetime
from uuid import UUID

from app.domain.entities.student import StudentFaceRegistrationStatus, StudentProfile


class StudentRepository(ABC):
    @abstractmethod
    def get_profile_by_user_id(self, user_id: UUID) -> StudentProfile | None:
        raise NotImplementedError

    @abstractmethod
    def update_profile(
        self,
        user_id: UUID,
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
        profile_completed: bool | None = None,
    ) -> StudentProfile:
        raise NotImplementedError

    @abstractmethod
    def register_device(
        self,
        user_id: UUID,
        *,
        fingerprint: str,
        browser: str,
        platform: str,
        user_agent: str | None,
    ) -> StudentProfile:
        raise NotImplementedError

    @abstractmethod
    def complete_onboarding(self, user_id: UUID) -> StudentProfile:
        raise NotImplementedError

    @abstractmethod
    def get_face_status_by_user_id(
        self,
        user_id: UUID,
    ) -> StudentFaceRegistrationStatus | None:
        raise NotImplementedError

    @abstractmethod
    def register_face(
        self,
        user_id: UUID,
        *,
        registered_at: datetime,
        face_embedding: dict,
    ) -> StudentFaceRegistrationStatus:
        raise NotImplementedError

    @abstractmethod
    def commit(self) -> None:
        raise NotImplementedError

    @abstractmethod
    def rollback(self) -> None:
        raise NotImplementedError
