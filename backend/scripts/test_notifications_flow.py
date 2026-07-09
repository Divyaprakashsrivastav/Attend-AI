"""Integration test: attendance-start notifications and notification center APIs."""

from __future__ import annotations

import uuid

from fastapi.testclient import TestClient

from app.main import create_app


def main() -> None:
    app = create_app()
    with TestClient(app) as client:
        teacher_login = client.post(
            "/api/v1/auth/login",
            json={"email": "demo@attendai.com", "password": "Demo1234!"},
        )
        assert teacher_login.status_code == 200, teacher_login.text
        teacher_headers = {"Authorization": f"Bearer {teacher_login.json()['access_token']}"}

        classes = client.get("/api/v1/classes", headers=teacher_headers)
        assert classes.status_code == 200, classes.text
        class_items = classes.json().get("items", [])
        if not class_items:
            created_class = client.post(
                "/api/v1/classes",
                headers=teacher_headers,
                json={
                    "name": "Notification Flow Test",
                    "code": f"NT{uuid.uuid4().hex[:4]}",
                    "description": "",
                    "department": "CS",
                    "semester": 1,
                    "section": "A",
                    "academicYear": "2025-26",
                    "status": "active",
                    "color": "violet",
                },
            )
            assert created_class.status_code == 201, created_class.text
            course_id = created_class.json()["id"]
        else:
            course_id = class_items[0]["id"]

        subjects = client.get("/api/v1/classes/subjects", headers=teacher_headers)
        assert subjects.status_code == 200, subjects.text
        subject_id = subjects.json()["items"][0]["id"]

        email = f"notif_{uuid.uuid4().hex[:6]}@test.com"
        roll_number = f"N{uuid.uuid4().hex[:5]}"
        student_register = client.post(
            "/api/v1/auth/register",
            json={
                "email": email,
                "password": "Password123!",
                "first_name": "Notification",
                "last_name": "Student",
                "role": "student",
                "institution_name": "Northbridge University",
                "roll_number": roll_number,
            },
        )
        assert student_register.status_code == 201, student_register.text
        student_headers = {
            "Authorization": f"Bearer {student_register.json()['access_token']}"
        }

        profile = client.get("/api/v1/student/profile", headers=student_headers)
        assert profile.status_code == 200, profile.text
        student_id = profile.json()["student_id"]

        assign = client.post(
            f"/api/v1/classes/{course_id}/students",
            headers=teacher_headers,
            json={"studentIds": [student_id]},
        )
        assert assign.status_code == 200, assign.text

        started = client.post(
            "/api/v1/attendance/session/start",
            headers=teacher_headers,
            json={
                "course_id": course_id,
                "subject_id": subject_id,
                "duration_minutes": 30,
                "verification_method": "MANUAL",
            },
        )
        assert started.status_code == 200, started.text

        notifications = client.get("/api/v1/notifications", headers=student_headers)
        assert notifications.status_code == 200, notifications.text
        assert notifications.json()["unreadCount"] >= 1
        assert any(
            item["title"] == "Attendance Started"
            for item in notifications.json()["items"]
        )

        first_notification_id = notifications.json()["items"][0]["id"]
        marked = client.patch(
            "/api/v1/notifications/read",
            headers=student_headers,
            json={"notificationIds": [first_notification_id]},
        )
        assert marked.status_code == 200, marked.text

        sent = client.post(
            "/api/v1/notifications/send",
            headers=teacher_headers,
            json={
                "course_id": course_id,
                "title": "Reminder",
                "message": "Submit your handwritten assignment by evening.",
                "type": "ANNOUNCEMENT",
            },
        )
        assert sent.status_code == 200, sent.text
        assert sent.json()["recipientCount"] >= 1

        refreshed = client.get("/api/v1/notifications", headers=student_headers)
        assert refreshed.status_code == 200, refreshed.text
        assert any(item["title"] == "Reminder" for item in refreshed.json()["items"])

        deleted = client.delete(
            f"/api/v1/notifications/{first_notification_id}",
            headers=student_headers,
        )
        assert deleted.status_code == 200, deleted.text

        print("ALL NOTIFICATION TESTS PASSED")


if __name__ == "__main__":
    main()
