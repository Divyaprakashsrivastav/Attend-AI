"""SQLAlchemy student repository."""

from datetime import datetime
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.domain.entities.student import StudentFaceRegistrationStatus, StudentProfile
from app.domain.repositories.student_repository import StudentRepository
from app.infrastructure.database.models.institution import Institution
from app.infrastructure.database.models.registered_device import RegisteredDevice
from app.infrastructure.database.models.student import Student
from app.infrastructure.database.models.user import User


class SqlAlchemyStudentRepository(StudentRepository):
    def __init__(self, session: Session) -> None:
        self._session = session

    def get_profile_by_user_id(self, user_id: UUID) -> StudentProfile | None:
        student = self._get_student_row(user_id)
        if student is None:
            return None
        return self._to_profile(student)

    def get_face_status_by_user_id(
        self,
        user_id: UUID,
    ) -> StudentFaceRegistrationStatus | None:
        student = self._get_student_row(user_id)
        if student is None:
            return None
        return StudentFaceRegistrationStatus(
            student_id=student.id,
            face_registered=student.face_registered,
            registered_at=student.face_registered_at,
        )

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
        student = self._require_student(user_id)
        user = student.user

        if phone is not None:
            user.phone = phone.strip() or None
        if avatar_url is not None:
            user.avatar_url = avatar_url or None
        if department is not None:
            student.department = department.strip() or None
        if semester is not None:
            student.semester = semester
        if section is not None:
            student.section = section.strip() or None
        if batch is not None:
            student.batch = batch.strip() or None
        if emergency_contact_name is not None:
            student.emergency_contact_name = emergency_contact_name.strip() or None
        if emergency_contact_phone is not None:
            student.emergency_contact_phone = emergency_contact_phone.strip() or None
        if face_registered is not None:
            student.face_registered = face_registered
        if profile_completed is not None:
            student.profile_completed = profile_completed

        self._session.flush()
        return self._to_profile(student)

    def register_device(
        self,
        user_id: UUID,
        *,
        fingerprint: str,
        browser: str,
        platform: str,
        user_agent: str | None,
    ) -> StudentProfile:
        student = self._require_student(user_id)
        fingerprint = fingerprint.strip().lower()

        existing = self._session.scalars(
            select(RegisteredDevice).where(
                RegisteredDevice.student_id == student.id,
                RegisteredDevice.fingerprint == fingerprint,
            )
        ).one_or_none()

        if existing:
            existing.browser = browser
            existing.platform = platform
            existing.user_agent = user_agent
            existing.is_active = True
        else:
            self._session.add(
                RegisteredDevice(
                    student_id=student.id,
                    fingerprint=fingerprint,
                    browser=browser,
                    platform=platform,
                    user_agent=user_agent,
                    is_active=True,
                )
            )

        self._session.flush()
        return self._to_profile(student)

    def complete_onboarding(self, user_id: UUID) -> StudentProfile:
        student = self._require_student(user_id)
        student.onboarding_completed = True
        student.profile_completed = True
        self._session.flush()
        return self._to_profile(student)

    def register_face(
        self,
        user_id: UUID,
        *,
        registered_at: datetime,
        face_embedding: dict,
    ) -> StudentFaceRegistrationStatus:
        student = self._require_student(user_id)
        student.face_registered = True
        student.face_registered_at = registered_at
        student.face_embedding = face_embedding
        self._session.flush()
        return StudentFaceRegistrationStatus(
            student_id=student.id,
            face_registered=student.face_registered,
            registered_at=student.face_registered_at,
        )

    def commit(self) -> None:
        self._session.commit()

    def rollback(self) -> None:
        self._session.rollback()

    def _get_student_row(self, user_id: UUID) -> Student | None:
        stmt = (
            select(Student)
            .options(
                joinedload(Student.user),
                joinedload(Student.registered_devices),
            )
            .where(Student.user_id == user_id)
        )
        return self._session.scalars(stmt).unique().one_or_none()

    def _require_student(self, user_id: UUID) -> Student:
        student = self._get_student_row(user_id)
        if student is None:
            raise ValueError("Student profile not found")
        return student

    def _to_profile(self, student: Student) -> StudentProfile:
        institution = self._session.get(Institution, student.institution_id)
        user = student.user
        device_registered = any(
            device.is_active for device in (student.registered_devices or [])
        )

        return StudentProfile(
            student_id=student.id,
            user_id=user.id,
            email=user.email,
            first_name=user.first_name,
            last_name=user.last_name,
            institution_name=institution.name if institution else "",
            roll_number=student.roll_number,
            phone=user.phone,
            avatar_url=user.avatar_url,
            department=student.department,
            semester=student.semester,
            section=student.section,
            batch=student.batch,
            emergency_contact_name=student.emergency_contact_name,
            emergency_contact_phone=student.emergency_contact_phone,
            onboarding_completed=student.onboarding_completed,
            profile_completed=student.profile_completed,
            face_registered=student.face_registered,
            face_registered_at=student.face_registered_at,
            device_registered=device_registered,
        )
