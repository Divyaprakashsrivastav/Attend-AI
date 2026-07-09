"""Map Course ORM rows to class API responses."""

from __future__ import annotations

from app.infrastructure.database.models.course import Course
from app.infrastructure.database.models.enrollment import Enrollment
from app.infrastructure.database.models.subject import Subject
from app.schemas.class_schema import ClassResponse, ScheduleSlotSchema, SubjectResponse


def _schedule_data(course: Course) -> dict:
    data = course.schedule if isinstance(course.schedule, dict) else {}
    return data


def _schedule_slots(course: Course) -> list[ScheduleSlotSchema]:
    data = _schedule_data(course)
    raw_slots = data.get("slots", [])
    if not isinstance(raw_slots, list):
        return []
    slots: list[ScheduleSlotSchema] = []
    for slot in raw_slots:
        if not isinstance(slot, dict):
            continue
        slots.append(
            ScheduleSlotSchema(
                id=str(slot.get("id", "")),
                day=str(slot.get("day", "monday")),
                startTime=str(slot.get("startTime", slot.get("start_time", "09:00"))),
                endTime=str(slot.get("endTime", slot.get("end_time", "10:00"))),
                subjectId=str(slot.get("subjectId", slot.get("subject_id", ""))),
            )
        )
    return slots


def _subject_ids(course: Course) -> list[str]:
    data = _schedule_data(course)
    raw = data.get("subject_ids")
    if isinstance(raw, list) and raw:
        return [str(item) for item in raw]
    return [str(course.subject_id)]


def course_to_response(course: Course, enrollments: list[Enrollment] | None = None) -> ClassResponse:
    student_ids = [str(e.student_id) for e in (enrollments or course.enrollments or [])]
    return ClassResponse(
        id=str(course.id),
        name=course.name,
        code=course.code,
        description=course.description or "",
        department=course.department or "",
        semester=course.semester,
        section=course.section,
        academicYear=course.academic_year,
        studentIds=student_ids,
        subjectIds=_subject_ids(course),
        classroomId=course.classroom_id,
        schedule=_schedule_slots(course),
        status=course.status or "active",
        color=course.color or "violet",
    )


def subject_to_response(subject: Subject) -> SubjectResponse:
    return SubjectResponse(
        id=str(subject.id),
        code=subject.code,
        name=subject.name,
        credits=0,
    )
