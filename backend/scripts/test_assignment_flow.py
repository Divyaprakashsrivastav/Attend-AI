"""Integration test: teacher assignments and student uploads."""

from __future__ import annotations

import io
import uuid

from fastapi.testclient import TestClient
from PIL import Image, ImageDraw

from app.main import create_app


def build_test_image() -> bytes:
    image = Image.new("RGB", (1200, 1600), color="white")
    draw = ImageDraw.Draw(image)
    lines = [
        "Assignment Test",
        "Binary trees store values in nodes.",
        "Left child values are smaller.",
        "Right child values are larger.",
        "Traversal can be preorder, inorder, postorder.",
    ]
    y = 120
    for line in lines:
        draw.text((80, y), line, fill="black")
        y += 120

    buffer = io.BytesIO()
    image.save(buffer, format="PNG")
    return buffer.getvalue()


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
                    "name": "Assignment Flow Test",
                    "code": f"AT{uuid.uuid4().hex[:4]}",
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

        email = f"assignment_{uuid.uuid4().hex[:6]}@test.com"
        roll_number = f"A{uuid.uuid4().hex[:5]}"
        student_register = client.post(
            "/api/v1/auth/register",
            json={
                "email": email,
                "password": "Password123!",
                "first_name": "Assignment",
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

        created_assignment = client.post(
            "/api/v1/assignments",
            headers=teacher_headers,
            json={
                "course_id": course_id,
                "title": "Handwritten Tree Notes",
                "description": "Upload your handwritten binary-tree notes.",
                "instructions": "Scan all pages clearly.",
                "status": "PUBLISHED",
                "similarity_threshold": 0.75,
            },
        )
        assert created_assignment.status_code == 201, created_assignment.text
        assignment_id = created_assignment.json()["id"]

        teacher_list = client.get("/api/v1/assignments", headers=teacher_headers)
        assert teacher_list.status_code == 200, teacher_list.text
        assert any(item["id"] == assignment_id for item in teacher_list.json()["items"])

        student_list = client.get("/api/v1/assignments/student", headers=student_headers)
        assert student_list.status_code == 200, student_list.text
        assert any(item["id"] == assignment_id for item in student_list.json()["items"])

        image_bytes = build_test_image()
        submitted = client.post(
            f"/api/v1/assignments/{assignment_id}/submit",
            headers=student_headers,
            data={"notes": "Submitting generated integration-test pages."},
            files=[("files", ("assignment.png", image_bytes, "image/png"))],
        )
        assert submitted.status_code == 200, submitted.text
        submission = submitted.json()["submission"]
        assert submission["status"] in {"ANALYZED", "FLAGGED"}, submitted.text
        assert submission["analysis"]["ocr_text"] is not None

        submissions = client.get(
            f"/api/v1/assignments/{assignment_id}/submissions",
            headers=teacher_headers,
        )
        assert submissions.status_code == 200, submissions.text
        assert len(submissions.json()["submissions"]) >= 1

        print("ALL ASSIGNMENT TESTS PASSED")


if __name__ == "__main__":
    main()
