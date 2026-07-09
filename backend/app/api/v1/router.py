"""Version 1 API router aggregator."""

from fastapi import APIRouter

from app.api.v1.endpoints import (
    assignments,
    attendance,
    attendance_face,
    attendance_live,
    attendance_reporting,
    auth,
    bluetooth_attendance,
    classes,
    health,
    notifications,
    student,
    students_directory,
    ws_attendance,
    ws_notifications,
)

api_router = APIRouter()
api_router.include_router(health.router)
api_router.include_router(auth.router)
api_router.include_router(student.router)
api_router.include_router(students_directory.router)
api_router.include_router(classes.router)
api_router.include_router(assignments.router)
api_router.include_router(notifications.router)
api_router.include_router(attendance.router)
api_router.include_router(attendance_face.router)
api_router.include_router(attendance_live.router)
api_router.include_router(attendance_reporting.router)
api_router.include_router(bluetooth_attendance.router)
api_router.include_router(ws_attendance.router)
api_router.include_router(ws_notifications.router)
