"""Class (course) management service."""

from __future__ import annotations

from datetime import datetime
from uuid import UUID

from app.core.exceptions import ConflictError, ForbiddenError, NotFoundError, ValidationError
from app.domain.entities.auth import AuthUser
from app.infrastructure.database.models.course import Course
from app.infrastructure.database.models.enrollment import Enrollment
from app.infrastructure.database.models.student import Student
from app.infrastructure.repositories.class_repository import SqlAlchemyClassRepository
from app.schemas.class_mappers import course_to_response, subject_to_response
from app.schemas.class_schema import ClassFormPayload, ScheduleSlotSchema


class ClassService:
    def __init__(self, repository: SqlAlchemyClassRepository) -> None:
        self._repo = repository

    def list_classes(self, current_user: AuthUser) -> list[dict]:
        teacher = self._require_teacher(current_user)
        courses = self._repo.list_teacher_courses(teacher.id)
        return [course_to_response(c).model_dump() for c in courses]

    def list_subjects(self, current_user: AuthUser) -> list[dict]:
        teacher = self._require_teacher(current_user)
        subjects = self._repo.list_institution_subjects(teacher.institution_id)
        return [subject_to_response(s).model_dump() for s in subjects]

    def create_class(self, current_user: AuthUser, payload: ClassFormPayload) -> dict:
        teacher = self._require_teacher(current_user)
        self._validate_status(payload.status)

        if self._repo.find_course_by_code_section(
            teacher.institution_id,
            payload.code.strip(),
            payload.section.strip(),
        ):
            raise ConflictError("A class with this code and section already exists")

        subject = self._repo.find_subject_by_code(
            teacher.institution_id,
            payload.code.strip(),
        )
        if not subject:
            subject = self._repo.create_subject(
                teacher.institution_id,
                payload.code.strip(),
                payload.name.strip(),
            )

        course = Course(
            institution_id=teacher.institution_id,
            subject_id=subject.id,
            teacher_id=teacher.id,
            code=payload.code.strip(),
            name=payload.name.strip(),
            section=payload.section.strip() or "A",
            semester=payload.semester,
            academic_year=payload.academicYear.strip() or "2025-26",
            description=payload.description.strip(),
            department=payload.department.strip(),
            status=payload.status.strip() or "active",
            color=payload.color.strip() or "violet",
            schedule={"slots": [], "subject_ids": [str(subject.id)]},
        )
        self._repo.create_course(course)
        self._repo.commit()
        return course_to_response(course).model_dump()

    def update_class(
        self,
        current_user: AuthUser,
        course_id: UUID,
        payload: ClassFormPayload,
    ) -> dict:
        teacher = self._require_teacher(current_user)
        self._validate_status(payload.status)

        course = self._repo.get_course_for_teacher(course_id, teacher.id)
        if not course:
            raise NotFoundError("Class not found")

        duplicate = self._repo.find_course_by_code_section(
            teacher.institution_id,
            payload.code.strip(),
            payload.section.strip(),
            exclude_id=course.id,
        )
        if duplicate:
            raise ConflictError("A class with this code and section already exists")

        course.name = payload.name.strip()
        course.code = payload.code.strip()
        course.section = payload.section.strip() or "A"
        course.semester = payload.semester
        course.academic_year = payload.academicYear.strip() or "2025-26"
        course.description = payload.description.strip()
        course.department = payload.department.strip()
        course.status = payload.status.strip() or "active"
        course.color = payload.color.strip() or "violet"

        self._repo.commit()
        return course_to_response(course).model_dump()

    def delete_class(self, current_user: AuthUser, course_id: UUID) -> None:
        teacher = self._require_teacher(current_user)
        course = self._repo.get_course_for_teacher(course_id, teacher.id)
        if not course:
            raise NotFoundError("Class not found")
        self._repo.delete_course(course)
        self._repo.commit()

    def assign_students(
        self,
        current_user: AuthUser,
        course_id: UUID,
        student_ids: list[str],
    ) -> dict:
        teacher = self._require_teacher(current_user)
        course = self._repo.get_course_for_teacher(course_id, teacher.id)
        if not course:
            raise NotFoundError("Class not found")

        parsed_ids = self._parse_uuids(student_ids, "student")
        students = self._repo.list_students_by_ids(teacher.institution_id, parsed_ids)
        if len(students) != len(parsed_ids):
            raise ValidationError("One or more students were not found")

        self._repo.sync_enrollments(course, teacher.institution_id, parsed_ids)
        self._repo.commit()
        refreshed = self._repo.get_course_for_teacher(course_id, teacher.id)
        return course_to_response(refreshed).model_dump()

    def list_assigned_students(
        self,
        current_user: AuthUser,
        course_id: UUID,
        *,
        search: str | None = None,
        department: str | None = None,
        semester: int | None = None,
        section: str | None = None,
    ) -> list[dict]:
        teacher = self._require_teacher(current_user)
        course = self._repo.get_course_for_teacher(course_id, teacher.id)
        if not course:
            raise NotFoundError("Class not found")

        enrollments = self._repo.list_class_enrollments(
            course.id,
            search=search,
            department=department,
            semester=semester,
            section=section,
        )
        return [self._serialize_enrollment(enrollment) for enrollment in enrollments]

    def list_unassigned_students(
        self,
        current_user: AuthUser,
        course_id: UUID,
        *,
        search: str | None = None,
        department: str | None = None,
        semester: int | None = None,
        section: str | None = None,
    ) -> list[dict]:
        teacher = self._require_teacher(current_user)
        course = self._repo.get_course_for_teacher(course_id, teacher.id)
        if not course:
            raise NotFoundError("Class not found")

        students = self._repo.list_unassigned_students(
            teacher.institution_id,
            course.id,
            search=search,
            department=department,
            semester=semester,
            section=section,
        )
        return [self._serialize_student(student) for student in students]

    def list_students(
        self,
        current_user: AuthUser,
        *,
        search: str | None = None,
        department: str | None = None,
        semester: int | None = None,
        section: str | None = None,
    ) -> list[dict]:
        teacher = self._require_teacher(current_user)
        students = self._repo.list_institution_students(
            teacher.institution_id,
            search=search,
            department=department,
            semester=semester,
            section=section,
        )
        return [self._serialize_student(student) for student in students]

    def add_students(
        self,
        current_user: AuthUser,
        course_id: UUID,
        student_ids: list[str],
    ) -> list[dict]:
        teacher = self._require_teacher(current_user)
        course = self._repo.get_course_for_teacher(course_id, teacher.id)
        if not course:
            raise NotFoundError("Class not found")

        parsed_ids = self._parse_uuids(student_ids, "student")
        students = self._repo.list_students_by_ids(teacher.institution_id, parsed_ids)
        if len(students) != len(parsed_ids):
            raise ValidationError("One or more students were not found")

        self._repo.add_enrollments(course, teacher.institution_id, parsed_ids)
        self._repo.commit()
        refreshed = self._repo.list_class_enrollments(course.id)
        return [self._serialize_enrollment(enrollment) for enrollment in refreshed]

    def remove_student(
        self,
        current_user: AuthUser,
        course_id: UUID,
        student_id: UUID,
    ) -> None:
        teacher = self._require_teacher(current_user)
        course = self._repo.get_course_for_teacher(course_id, teacher.id)
        if not course:
            raise NotFoundError("Class not found")
        try:
            self._repo.remove_enrollment(course.id, student_id)
        except ValueError as exc:
            raise NotFoundError(str(exc)) from exc
        self._repo.commit()

    def assign_subjects(
        self,
        current_user: AuthUser,
        course_id: UUID,
        subject_ids: list[str],
    ) -> dict:
        teacher = self._require_teacher(current_user)
        course = self._repo.get_course_for_teacher(course_id, teacher.id)
        if not course:
            raise NotFoundError("Class not found")

        if not subject_ids:
            raise ValidationError("At least one subject is required")

        parsed_ids = self._parse_uuids(subject_ids, "subject")
        for subject_id in parsed_ids:
            subject = self._repo.get_subject(subject_id, teacher.institution_id)
            if not subject:
                raise ValidationError("One or more subjects were not found")

        schedule_data = dict(course.schedule) if isinstance(course.schedule, dict) else {}
        schedule_data["subject_ids"] = [str(item) for item in parsed_ids]
        course.subject_id = parsed_ids[0]
        course.schedule = schedule_data
        self._repo.commit()
        refreshed = self._repo.get_course_for_teacher(course_id, teacher.id)
        return course_to_response(refreshed).model_dump()

    def assign_schedule(
        self,
        current_user: AuthUser,
        course_id: UUID,
        schedule: list[ScheduleSlotSchema],
    ) -> dict:
        teacher = self._require_teacher(current_user)
        course = self._repo.get_course_for_teacher(course_id, teacher.id)
        if not course:
            raise NotFoundError("Class not found")

        schedule_data = dict(course.schedule) if isinstance(course.schedule, dict) else {}
        schedule_data["slots"] = [slot.model_dump() for slot in schedule]
        if "subject_ids" not in schedule_data:
            schedule_data["subject_ids"] = [str(course.subject_id)]
        course.schedule = schedule_data
        self._repo.commit()
        refreshed = self._repo.get_course_for_teacher(course_id, teacher.id)
        return course_to_response(refreshed).model_dump()

    def assign_classroom(
        self,
        current_user: AuthUser,
        course_id: UUID,
        classroom_id: str | None,
    ) -> dict:
        teacher = self._require_teacher(current_user)
        course = self._repo.get_course_for_teacher(course_id, teacher.id)
        if not course:
            raise NotFoundError("Class not found")

        course.classroom_id = classroom_id.strip() if classroom_id else None
        self._repo.commit()
        refreshed = self._repo.get_course_for_teacher(course_id, teacher.id)
        return course_to_response(refreshed).model_dump()

    def _require_teacher(self, current_user: AuthUser):
        if "teacher" not in current_user.roles and "admin" not in current_user.roles:
            raise ForbiddenError("Teacher access required")
        teacher = self._repo.get_teacher_by_user_id(current_user.id)
        if not teacher:
            raise NotFoundError("Teacher profile not found")
        return teacher

    @staticmethod
    def _validate_status(status: str) -> None:
        if status not in {"active", "archived"}:
            raise ValidationError("Status must be active or archived")

    @staticmethod
    def _parse_uuids(values: list[str], label: str) -> list[UUID]:
        parsed: list[UUID] = []
        for value in values:
            try:
                parsed.append(UUID(value))
            except ValueError as exc:
                raise ValidationError(f"Invalid {label} id") from exc
        return parsed

    @staticmethod
    def _serialize_student(student: Student, *, joined_at: datetime | None = None) -> dict:
        user = student.user
        return {
            "id": str(student.id),
            "userId": str(student.user_id),
            "name": user.full_name if user else student.roll_number,
            "email": user.email if user else "",
            "avatarUrl": user.avatar_url if user else None,
            "rollNumber": student.roll_number,
            "department": student.department,
            "semester": student.semester,
            "section": student.section,
            "faceRegistered": student.face_registered,
            "deviceRegistered": any(device.is_active for device in student.registered_devices),
            "joinedAt": joined_at,
        }

    def _serialize_enrollment(self, enrollment: Enrollment) -> dict:
        return self._serialize_student(
            enrollment.student,
            joined_at=enrollment.created_at,
        )
