"""Integration test: teacher starts session, enrolled student joins live portal."""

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
        th = {"Authorization": f"Bearer {tlogin.json()['access_token']}"}

        active = client.get("/api/v1/attendance/session/active", headers=th)
        if active.status_code == 200 and active.json():
            sid = active.json()["session"]["id"]
            client.post(
                "/api/v1/attendance/session/end",
                headers=th,
                json={"session_id": sid},
            )

        classes = client.get("/api/v1/classes", headers=th)
        assert classes.status_code == 200, classes.text
        items = classes.json().get("items", [])
        if not items:
            cls = client.post(
                "/api/v1/classes",
                headers=th,
                json={
                    "name": "Join Test",
                    "code": f"JT{uuid.uuid4().hex[:4]}",
                    "description": "",
                    "department": "CS",
                    "semester": 1,
                    "section": "A",
                    "academicYear": "2025-26",
                    "status": "active",
                    "color": "violet",
                },
            )
            assert cls.status_code == 201, cls.text
            class_id = cls.json()["id"]
        else:
            class_id = items[0]["id"]

        subjects = client.get("/api/v1/classes/subjects", headers=th)
        assert subjects.status_code == 200, subjects.text
        subject_id = subjects.json()["items"][0]["id"]

        start_payload = {
            "course_id": class_id,
            "subject_id": subject_id,
            "duration_minutes": 30,
            "verification_method": "MANUAL",
        }
        start = client.post(
            "/api/v1/attendance/session/start",
            headers=th,
            json=start_payload,
        )
        if start.status_code == 409:
            active = client.get("/api/v1/attendance/session/active", headers=th)
            if active.status_code == 200 and active.json():
                sid = active.json()["session"]["id"]
                client.post(
                    "/api/v1/attendance/session/end",
                    headers=th,
                    json={"session_id": sid},
                )
            start = client.post(
                "/api/v1/attendance/session/start",
                headers=th,
                json=start_payload,
            )
        assert start.status_code == 200, start.text
        session_id = start.json()["session"]["id"]
        print("STARTED", start.json()["session"]["session_code"])

        semail = f"join_{uuid.uuid4().hex[:6]}@test.com"
        roll_number = f"R{uuid.uuid4().hex[:5]}"
        sreg = client.post(
            "/api/v1/auth/register",
            json={
                "email": semail,
                "password": "Password123!",
                "first_name": "Join",
                "last_name": "Student",
                "role": "student",
                "institution_name": "Northbridge University",
                "roll_number": roll_number,
            },
        )
        assert sreg.status_code == 201, sreg.text
        sh = {
            "Authorization": f"Bearer {sreg.json()['access_token']}",
            "User-Agent": "AttendAI-Risk-Test/1.0",
            "X-Forwarded-For": "203.0.113.24",
        }

        inactive_student = client.get(
            "/api/v1/attendance/session/student-active",
            headers=sh,
        )
        assert inactive_student.status_code == 200, inactive_student.text
        assert inactive_student.json() is None

        profile = client.get("/api/v1/student/profile", headers=sh)
        assert profile.status_code == 200, profile.text
        student_id = profile.json()["student_id"]

        assign = client.post(
            f"/api/v1/classes/{class_id}/students",
            headers=th,
            json={"studentIds": [student_id]},
        )
        assert assign.status_code == 200, assign.text

        active_student = client.get(
            "/api/v1/attendance/session/student-active",
            headers=sh,
        )
        assert active_student.status_code == 200, active_student.text
        assert active_student.json() is not None
        print("ACTIVE_SESSION", active_student.json()["session_code"])

        join = client.post(
            "/api/v1/attendance/join",
            headers=sh,
            json={
                "session_id": session_id,
                "device_fingerprint": "a" * 64,
                "browser": "Unknown Browser",
                "operating_system": "Windows",
                "gps_latitude": 18.5204,
                "gps_longitude": 73.8567,
            },
        )
        assert join.status_code == 200, join.text
        print("JOINED present=", join.json()["session"]["present_count"])

        status = client.get(
            f"/api/v1/attendance/status?session_id={session_id}",
            headers=sh,
        )
        assert status.status_code == 200, status.text
        assert status.json()["joined"] is True
        assert status.json()["my_status"] == "PRESENT"

        tlive = client.get("/api/v1/attendance/live", headers=th)
        detail = tlive.json().get("detail")
        assert detail is not None
        record = detail["records"][0]
        print(
            "TEACHER present=",
            detail["session"]["present_count"],
            "pending=",
            detail["session"]["pending_count"],
        )
        assert detail["session"]["present_count"] == 1
        assert detail["session"]["pending_count"] == 0
        assert record["risk_score"] is not None
        assert record["risk_confidence"] is not None
        assert record["risk_status"] in {"LOW", "MEDIUM", "HIGH", "CRITICAL"}
        assert record["risk_reason"]

        risk = client.get(
            f"/api/v1/attendance/risk?session_id={session_id}",
            headers=th,
        )
        assert risk.status_code == 200, risk.text
        risk_payload = risk.json()
        assert risk_payload["total_verifications"] == 1
        assert risk_payload["items"][0]["attendance_id"] == record["id"]
        print(
            "RISK score=",
            risk_payload["items"][0]["risk_score"],
            "status=",
            risk_payload["items"][0]["status"],
        )

        rerun = client.post(
            "/api/v1/attendance/verify",
            headers=sh,
            json={
                "attendance_id": record["id"],
                "device_fingerprint": "b" * 64,
                "browser": "Unknown Browser",
                "operating_system": "Linux",
            },
        )
        assert rerun.status_code == 200, rerun.text
        assert rerun.json()["risk_score"] >= risk_payload["items"][0]["risk_score"]

        client.post(
            "/api/v1/attendance/session/end",
            headers=th,
            json={"session_id": session_id},
        )
        print("ALL JOIN TESTS PASSED")


if __name__ == "__main__":
    main()
