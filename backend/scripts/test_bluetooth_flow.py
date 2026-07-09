"""Integration test: teacher enables Bluetooth eligibility and student becomes eligible."""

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
                    "name": "Bluetooth Test",
                    "code": f"BT{uuid.uuid4().hex[:4]}",
                    "description": "",
                    "department": "CS",
                    "semester": 1,
                    "section": "A",
                    "academicYear": "2025-26",
                    "status": "active",
                    "color": "cyan",
                },
            )
            assert cls.status_code == 201, cls.text
            class_id = cls.json()["id"]
        else:
            class_id = items[0]["id"]

        subjects = client.get("/api/v1/classes/subjects", headers=th)
        assert subjects.status_code == 200, subjects.text
        subject_id = subjects.json()["items"][0]["id"]

        start_attendance = client.post(
            "/api/v1/attendance/session/start",
            headers=th,
            json={
                "course_id": class_id,
                "subject_id": subject_id,
                "duration_minutes": 30,
                "verification_method": "MANUAL",
            },
        )
        assert start_attendance.status_code == 200, start_attendance.text
        session_id = start_attendance.json()["session"]["id"]
        session_code = start_attendance.json()["session"]["session_code"]

        start_bluetooth = client.post(
            "/api/v1/attendance/bluetooth/start",
            headers=th,
            json={"session_id": session_id},
        )
        assert start_bluetooth.status_code == 200, start_bluetooth.text
        assert start_bluetooth.json()["status"] == "ACTIVE"

        semail = f"ble_{uuid.uuid4().hex[:6]}@test.com"
        roll_number = f"B{uuid.uuid4().hex[:5]}"
        sreg = client.post(
            "/api/v1/auth/register",
            json={
                "email": semail,
                "password": "Password123!",
                "first_name": "Bluetooth",
                "last_name": "Student",
                "role": "student",
                "institution_name": "Northbridge University",
                "roll_number": roll_number,
            },
        )
        assert sreg.status_code == 201, sreg.text
        sh = {"Authorization": f"Bearer {sreg.json()['access_token']}"}

        profile = client.get("/api/v1/student/profile", headers=sh)
        assert profile.status_code == 200, profile.text
        student_id = profile.json()["student_id"]

        assign = client.post(
            f"/api/v1/classes/{class_id}/students",
            headers=th,
            json={"studentIds": [student_id]},
        )
        assert assign.status_code == 200, assign.text

        student_status = client.get(
            f"/api/v1/attendance/bluetooth/student?session_id={session_id}",
            headers=sh,
        )
        assert student_status.status_code == 200, student_status.text
        assert student_status.json()["eligibility_status"] == "NOT_ELIGIBLE"

        detect = client.post(
            "/api/v1/attendance/bluetooth/detect",
            headers=sh,
            json={
                "session_id": session_id,
                "device_name": f"AttendAI {session_code}",
                "rssi": -55,
                "tx_power": -59,
                "estimated_distance_meters": 0.63,
                "payload": {"source": "test_script"},
            },
        )
        assert detect.status_code == 200, detect.text
        assert detect.json()["eligibility_status"] == "ELIGIBLE"

        teacher_status = client.get(
            f"/api/v1/attendance/bluetooth/teacher?session_id={session_id}",
            headers=th,
        )
        assert teacher_status.status_code == 200, teacher_status.text
        assert teacher_status.json()["connected_students"] == 1
        assert teacher_status.json()["nearby_students"] == 1
        assert teacher_status.json()["student_devices"][0]["eligibility_status"] == "ELIGIBLE"

        stop_bluetooth = client.post(
            "/api/v1/attendance/bluetooth/stop",
            headers=th,
            json={"session_id": session_id},
        )
        assert stop_bluetooth.status_code == 200, stop_bluetooth.text
        assert stop_bluetooth.json()["status"] == "STOPPED"

        client.post(
            "/api/v1/attendance/session/end",
            headers=th,
            json={"session_id": session_id},
        )
        print("ALL BLUETOOTH TESTS PASSED")


if __name__ == "__main__":
    main()
