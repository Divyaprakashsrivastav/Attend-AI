"""SQLAlchemy repository for assignments and submission analysis."""

from __future__ import annotations

from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session, joinedload

from app.infrastructure.database.assignment_enums import AssignmentStatus
from app.infrastructure.database.models.assignment import Assignment
from app.infrastructure.database.models.assignment_analysis import AssignmentAnalysis
from app.infrastructure.database.models.assignment_submission import AssignmentSubmission
from app.infrastructure.database.models.course import Course
from app.infrastructure.database.models.enrollment import Enrollment
from app.infrastructure.database.models.student import Student
from app.infrastructure.database.models.teacher import Teacher
from app.infrastructure.database.models.user import User


class SqlAlchemyAssignmentRepository:
    def __init__(self, session: Session) -> None:
        self._session = session

    def get_teacher_by_user_id(self, user_id: UUID) -> Teacher | None:
        return self._session.scalars(
            select(Teacher)
            .options(joinedload(Teacher.user))
            .where(Teacher.user_id == user_id)
        ).one_or_none()

    def get_student_by_user_id(self, user_id: UUID) -> Student | None:
        return self._session.scalars(
            select(Student)
            .options(joinedload(Student.user))
            .where(Student.user_id == user_id)
        ).one_or_none()

    def get_course_for_teacher(self, course_id: UUID, teacher_id: UUID) -> Course | None:
        stmt = (
            select(Course)
            .options(joinedload(Course.teacher).joinedload(Teacher.user))
            .where(Course.id == course_id, Course.teacher_id == teacher_id)
        )
        return self._session.scalars(stmt).unique().one_or_none()

    def create_assignment(self, assignment: Assignment) -> Assignment:
        self._session.add(assignment)
        self._session.flush()
        return assignment

    def delete_assignment(self, assignment: Assignment) -> None:
        self._session.delete(assignment)

    def get_assignment_for_teacher(
        self,
        assignment_id: UUID,
        teacher_id: UUID,
    ) -> Assignment | None:
        stmt = (
            select(Assignment)
            .options(
                joinedload(Assignment.course),
                joinedload(Assignment.teacher).joinedload(Teacher.user),
                joinedload(Assignment.submissions).joinedload(AssignmentSubmission.analysis),
            )
            .where(Assignment.id == assignment_id, Assignment.teacher_id == teacher_id)
        )
        return self._session.scalars(stmt).unique().one_or_none()

    def list_teacher_assignments(self, teacher_id: UUID) -> list[Assignment]:
        stmt = (
            select(Assignment)
            .options(
                joinedload(Assignment.course),
                joinedload(Assignment.teacher).joinedload(Teacher.user),
                joinedload(Assignment.submissions).joinedload(AssignmentSubmission.analysis),
            )
            .where(Assignment.teacher_id == teacher_id)
            .order_by(Assignment.created_at.desc())
        )
        return list(self._session.scalars(stmt).unique().all())

    def get_assignment_for_student(
        self,
        assignment_id: UUID,
        student_id: UUID,
    ) -> Assignment | None:
        stmt = (
            select(Assignment)
            .join(Course, Course.id == Assignment.course_id)
            .join(Enrollment, Enrollment.course_id == Course.id)
            .options(
                joinedload(Assignment.course),
                joinedload(Assignment.teacher).joinedload(Teacher.user),
            )
            .where(
                Assignment.id == assignment_id,
                Enrollment.student_id == student_id,
                Assignment.status != AssignmentStatus.DRAFT,
            )
        )
        return self._session.scalars(stmt).unique().one_or_none()

    def list_student_assignments(self, student_id: UUID) -> list[Assignment]:
        stmt = (
            select(Assignment)
            .join(Course, Course.id == Assignment.course_id)
            .join(Enrollment, Enrollment.course_id == Course.id)
            .options(
                joinedload(Assignment.course),
                joinedload(Assignment.teacher).joinedload(Teacher.user),
            )
            .where(
                Enrollment.student_id == student_id,
                Assignment.status != AssignmentStatus.DRAFT,
            )
            .order_by(Assignment.due_at.asc().nullslast(), Assignment.created_at.desc())
        )
        return list(self._session.scalars(stmt).unique().all())

    def list_student_submissions(
        self,
        student_id: UUID,
        assignment_ids: list[UUID],
    ) -> list[AssignmentSubmission]:
        if not assignment_ids:
            return []
        stmt = (
            select(AssignmentSubmission)
            .options(joinedload(AssignmentSubmission.analysis))
            .where(
                AssignmentSubmission.student_id == student_id,
                AssignmentSubmission.assignment_id.in_(assignment_ids),
            )
        )
        return list(self._session.scalars(stmt).unique().all())

    def get_submission(
        self,
        assignment_id: UUID,
        student_id: UUID,
    ) -> AssignmentSubmission | None:
        stmt = (
            select(AssignmentSubmission)
            .options(
                joinedload(AssignmentSubmission.analysis),
                joinedload(AssignmentSubmission.assignment).joinedload(Assignment.course),
                joinedload(AssignmentSubmission.student).joinedload(Student.user),
            )
            .where(
                AssignmentSubmission.assignment_id == assignment_id,
                AssignmentSubmission.student_id == student_id,
            )
        )
        return self._session.scalars(stmt).unique().one_or_none()

    def list_assignment_submissions(self, assignment_id: UUID) -> list[AssignmentSubmission]:
        stmt = (
            select(AssignmentSubmission)
            .options(
                joinedload(AssignmentSubmission.analysis),
                joinedload(AssignmentSubmission.student).joinedload(Student.user),
                joinedload(AssignmentSubmission.assignment)
                .joinedload(Assignment.course),
                joinedload(AssignmentSubmission.assignment)
                .joinedload(Assignment.teacher)
                .joinedload(Teacher.user),
            )
            .where(AssignmentSubmission.assignment_id == assignment_id)
            .order_by(AssignmentSubmission.submitted_at.desc())
        )
        return list(self._session.scalars(stmt).unique().all())

    def list_similarity_recompute_targets(
        self,
        assignment_id: UUID,
    ) -> list[AssignmentSubmission]:
        stmt = (
            select(AssignmentSubmission)
            .options(joinedload(AssignmentSubmission.analysis))
            .where(AssignmentSubmission.assignment_id == assignment_id)
        )
        return list(self._session.scalars(stmt).unique().all())

    def save_submission(self, submission: AssignmentSubmission) -> AssignmentSubmission:
        self._session.add(submission)
        self._session.flush()
        return submission

    def save_analysis(self, analysis: AssignmentAnalysis) -> AssignmentAnalysis:
        self._session.add(analysis)
        self._session.flush()
        return analysis

    def commit(self) -> None:
        self._session.commit()

    def rollback(self) -> None:
        self._session.rollback()
