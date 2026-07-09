"""Integration test: finalized attendance records feed reports, student history, and exports."""

from __future__ import annotations

import uuid

from fastapi.testclient import TestClient

from app.main import create_app


def main() -> None:
    app = create_app()
    with TestClient(app) as client:
        tlogin = client.post(
            "/api/v1/auth/login",
            json={"email": "demo@attendai.com", "password": "Demo1234!"},
        )
        assert tlogin.status_code == 200, tlogin.text
        teacher_headers = {"Authorization": f"Bearer {tlogin.json()['access_token']}"}

        active = client.get("/api/v1/attendance/session/active", headers=teacher_headers)
        if active.status_code == 200 and active.json():
            sid = active.json()["session"]["id"]
            client.post(
                "/api/v1/attendance/session/end",
                headers=teacher_headers,
                json={"session_id": sid},
            )

        classes = client.get("/api/v1/classes", headers=teacher_headers)
        assert classes.status_code == 200, classes.text
        class_items = classes.json().get("items", [])
        if not class_items:
            created_class = client.post(
                "/api/v1/classes",
                headers=teacher_headers,
                json={
                    "name": "Reporting Test",
                    "code": f"RP{uuid.uuid4().hex[:4]}",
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
            class_id = created_class.json()["id"]
        else:
            class_id = class_items[0]["id"]

        subjects = client.get("/api/v1/classes/subjects", headers=teacher_headers)
        assert subjects.status_code == 200, subjects.text
        subject_id = subjects.json()["items"][0]["id"]

        email = f"reporting_{uuid.uuid4().hex[:6]}@test.com"
        roll_number = f"R{uuid.uuid4().hex[:5]}"
        student_register = client.post(
            "/api/v1/auth/register",
            json={
                "email": email,
                "password": "Password123!",
                "first_name": "Reporting",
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
            f"/api/v1/classes/{class_id}/students",
            headers=teacher_headers,
            json={"studentIds": [student_id]},
        )
        assert assign.status_code == 200, assign.text

        started = client.post(
            "/api/v1/attendance/session/start",
            headers=teacher_headers,
            json={
                "course_id": class_id,
                "subject_id": subject_id,
                "duration_minutes": 30,
                "verification_method": "MANUAL",
            },
        )
        assert started.status_code == 200, started.text
        session_id = started.json()["session"]["id"]

        joined = client.post(
            "/api/v1/attendance/join",
            headers=student_headers,
            json={
                "session_id": session_id,
                "device_fingerprint": f"reporting-device-{uuid.uuid4().hex[:16]}",
                "browser": "Chrome",
                "operating_system": "Windows",
            },
        )
        assert joined.status_code == 200, joined.text

        ended = client.post(
            "/api/v1/attendance/session/end",
            headers=teacher_headers,
            json={"session_id": session_id},
        )
        assert ended.status_code == 200, ended.text
        assert ended.json()["session"]["status"] == "CLOSED"

        history = client.get("/api/v1/attendance/history", headers=teacher_headers)
        assert history.status_code == 200, history.text
        assert any(item["session_id"] == session_id for item in history.json()["items"])

        report = client.get(
            f"/api/v1/attendance/report/{session_id}",
            headers=teacher_headers,
        )
        assert report.status_code == 200, report.text
        assert report.json()["summary"]["session_id"] == session_id

        student_attendance = client.get(
            "/api/v1/attendance/student",
            headers=student_headers,
        )
        assert student_attendance.status_code == 200, student_attendance.text
        assert any(
            item["session_id"] == session_id
            for item in student_attendance.json()["records"]
        )

        analytics = client.get("/api/v1/attendance/analytics", headers=teacher_headers)
        assert analytics.status_code == 200, analytics.text
        assert analytics.json()["total_sessions"] >= 1

        pdf_export = client.get(
            f"/api/v1/attendance/export/pdf?sessionId={session_id}",
            headers=teacher_headers,
        )
        assert pdf_export.status_code == 200, pdf_export.text
        assert pdf_export.headers["content-type"].startswith("application/pdf")

        excel_export = client.get(
            f"/api/v1/attendance/export/excel?sessionId={session_id}",
            headers=teacher_headers,
        )
        assert excel_export.status_code == 200, excel_export.text
        assert excel_export.headers["content-type"].startswith(
            "application/vnd.ms-excel"
        )

        print("ALL REPORTING TESTS PASSED")


if __name__ == "__main__":
    main()
