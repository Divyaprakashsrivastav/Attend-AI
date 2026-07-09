"""SQLAlchemy class (course) repository."""

from __future__ import annotations

from uuid import UUID

from sqlalchemy import delete, func, or_, select
from sqlalchemy.orm import Session, joinedload

from app.infrastructure.database.models.course import Course
from app.infrastructure.database.models.enrollment import Enrollment
from app.infrastructure.database.models.student import Student
from app.infrastructure.database.models.subject import Subject
from app.infrastructure.database.models.teacher import Teacher
from app.infrastructure.database.models.user import User


class SqlAlchemyClassRepository:
    def __init__(self, session: Session) -> None:
        self._session = session

    def get_teacher_by_user_id(self, user_id: UUID) -> Teacher | None:
        return self._session.scalars(
            select(Teacher).where(Teacher.user_id == user_id)
        ).one_or_none()

    def list_teacher_courses(self, teacher_id: UUID) -> list[Course]:
        stmt = (
            select(Course)
            .options(joinedload(Course.enrollments), joinedload(Course.subject))
            .where(Course.teacher_id == teacher_id)
            .order_by(Course.name)
        )
        return list(self._session.scalars(stmt).unique().all())

    def get_course_for_teacher(self, course_id: UUID, teacher_id: UUID) -> Course | None:
        return self._session.scalars(
            select(Course)
            .options(joinedload(Course.enrollments), joinedload(Course.subject))
            .where(Course.id == course_id, Course.teacher_id == teacher_id)
        ).unique().one_or_none()

    def find_course_by_code_section(
        self,
        institution_id: UUID,
        code: str,
        section: str,
        *,
        exclude_id: UUID | None = None,
    ) -> Course | None:
        stmt = select(Course).where(
            Course.institution_id == institution_id,
            Course.code == code,
            Course.section == section,
        )
        if exclude_id:
            stmt = stmt.where(Course.id != exclude_id)
        return self._session.scalars(stmt).one_or_none()

    def list_institution_subjects(self, institution_id: UUID) -> list[Subject]:
        stmt = (
            select(Subject)
            .where(Subject.institution_id == institution_id)
            .order_by(Subject.name)
        )
        return list(self._session.scalars(stmt).all())

    def get_subject(self, subject_id: UUID, institution_id: UUID) -> Subject | None:
        return self._session.scalars(
            select(Subject).where(
                Subject.id == subject_id,
                Subject.institution_id == institution_id,
            )
        ).one_or_none()

    def find_subject_by_code(self, institution_id: UUID, code: str) -> Subject | None:
        return self._session.scalars(
            select(Subject).where(
                Subject.institution_id == institution_id,
                Subject.code == code,
            )
        ).one_or_none()

    def create_subject(self, institution_id: UUID, code: str, name: str) -> Subject:
        subject = Subject(institution_id=institution_id, code=code, name=name)
        self._session.add(subject)
        self._session.flush()
        return subject

    def create_course(self, course: Course) -> Course:
        self._session.add(course)
        self._session.flush()
        return course

    def delete_course(self, course: Course) -> None:
        self._session.delete(course)

    def list_students_by_ids(
        self,
        institution_id: UUID,
        student_ids: list[UUID],
    ) -> list[Student]:
        if not student_ids:
            return []
        stmt = (
            select(Student)
            .options(joinedload(Student.user), joinedload(Student.registered_devices))
            .where(
                Student.institution_id == institution_id,
                Student.id.in_(student_ids),
            )
        )
        return list(self._session.scalars(stmt).unique().all())

    def list_class_enrollments(
        self,
        course_id: UUID,
        *,
        search: str | None = None,
        department: str | None = None,
        semester: int | None = None,
        section: str | None = None,
    ) -> list[Enrollment]:
        stmt = (
            select(Enrollment)
            .join(Enrollment.student)
            .join(Student.user)
            .options(
                joinedload(Enrollment.student).joinedload(Student.user),
                joinedload(Enrollment.student).joinedload(Student.registered_devices),
            )
            .where(Enrollment.course_id == course_id)
            .order_by(User.first_name, User.last_name)
        )
        stmt = self._apply_student_filters(
            stmt,
            search=search,
            department=department,
            semester=semester,
            section=section,
        )
        return list(self._session.scalars(stmt).unique().all())

    def list_unassigned_students(
        self,
        institution_id: UUID,
        course_id: UUID,
        *,
        search: str | None = None,
        department: str | None = None,
        semester: int | None = None,
        section: str | None = None,
    ) -> list[Student]:
        assigned_subquery = select(Enrollment.student_id).where(Enrollment.course_id == course_id)
        stmt = (
            select(Student)
            .join(Student.user)
            .options(joinedload(Student.user), joinedload(Student.registered_devices))
            .where(
                Student.institution_id == institution_id,
                Student.id.not_in(assigned_subquery),
            )
            .order_by(User.first_name, User.last_name)
        )
        stmt = self._apply_student_filters(
            stmt,
            search=search,
            department=department,
            semester=semester,
            section=section,
        )
        return list(self._session.scalars(stmt).unique().all())

    def list_institution_students(
        self,
        institution_id: UUID,
        *,
        search: str | None = None,
        department: str | None = None,
        semester: int | None = None,
        section: str | None = None,
    ) -> list[Student]:
        stmt = (
            select(Student)
            .join(Student.user)
            .options(joinedload(Student.user), joinedload(Student.registered_devices))
            .where(Student.institution_id == institution_id)
            .order_by(User.first_name, User.last_name)
        )
        stmt = self._apply_student_filters(
            stmt,
            search=search,
            department=department,
            semester=semester,
            section=section,
        )
        return list(self._session.scalars(stmt).unique().all())

    def add_enrollments(
        self,
        course: Course,
        institution_id: UUID,
        student_ids: list[UUID],
    ) -> None:
        existing = {enrollment.student_id for enrollment in course.enrollments}
        for student_id in student_ids:
            if student_id in existing:
                continue
            self._session.add(
                Enrollment(
                    institution_id=institution_id,
                    course_id=course.id,
                    student_id=student_id,
                )
            )
        self._session.flush()

    def remove_enrollment(self, course_id: UUID, student_id: UUID) -> None:
        enrollment = self._session.scalars(
            select(Enrollment).where(
                Enrollment.course_id == course_id,
                Enrollment.student_id == student_id,
            )
        ).one_or_none()
        if enrollment is None:
            raise ValueError("Student is not assigned to this class")
        self._session.delete(enrollment)
        self._session.flush()

    def sync_enrollments(
        self,
        course: Course,
        institution_id: UUID,
        student_ids: list[UUID],
    ) -> None:
        existing = {e.student_id: e for e in course.enrollments}
        desired = set(student_ids)

        for student_id, enrollment in list(existing.items()):
            if student_id not in desired:
                self._session.delete(enrollment)

        for student_id in desired:
            if student_id not in existing:
                self._session.add(
                    Enrollment(
                        institution_id=institution_id,
                        course_id=course.id,
                        student_id=student_id,
                    )
                )
        self._session.flush()

    def clear_enrollments(self, course_id: UUID) -> None:
        self._session.execute(delete(Enrollment).where(Enrollment.course_id == course_id))

    def commit(self) -> None:
        self._session.commit()

    def rollback(self) -> None:
        self._session.rollback()

    @staticmethod
    def _apply_student_filters(
        stmt,
        *,
        search: str | None,
        department: str | None,
        semester: int | None,
        section: str | None,
    ):
        if search:
            term = f"%{search.strip().lower()}%"
            stmt = stmt.where(
                or_(
                    func.lower(User.first_name).like(term),
                    func.lower(User.last_name).like(term),
                    func.lower(User.email).like(term),
                    func.lower(Student.roll_number).like(term),
                )
            )
        if department:
            stmt = stmt.where(Student.department == department)
        if semester is not None:
            stmt = stmt.where(Student.semester == semester)
        if section:
            stmt = stmt.where(Student.section == section)
        return stmt
