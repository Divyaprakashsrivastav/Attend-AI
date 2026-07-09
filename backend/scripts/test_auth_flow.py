"""End-to-end authentication API verification."""

from __future__ import annotations

import json
import sys
import uuid
from pathlib import Path

BACKEND_ROOT = Path(__file__).resolve().parents[1]
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

from fastapi.testclient import TestClient

from app.core.config import get_settings
from app.infrastructure.database.session import get_engine, init_db
from app.main import create_app
from sqlalchemy import text

PASS = "PASS"
FAIL = "FAIL"
results: dict[str, str] = {}


def record(name: str, ok: bool, detail: str = "") -> None:
    results[name] = PASS if ok else FAIL
    status = PASS if ok else FAIL
    suffix = f" — {detail}" if detail else ""
    print(f"[{status}] {name}{suffix}")


def main() -> int:
    settings = get_settings()
    init_db(settings)
    client = TestClient(create_app())
    suffix = uuid.uuid4().hex[:8]

    student_email = f"auth.student.{suffix}@example.com"
    teacher_email = f"auth.teacher.{suffix}@example.com"
    password = "TestPass123!"

    # Student registration
    student_reg = client.post(
        "/api/v1/auth/register",
        json={
            "email": student_email,
            "password": password,
            "first_name": "Auth",
            "last_name": "Student",
            "role": "student",
            "institution_name": f"Auth Test University {suffix}",
            "roll_number": f"AUTH{suffix.upper()}",
        },
    )
    record(
        "Student registration",
        student_reg.status_code == 201,
        f"status={student_reg.status_code}",
    )
    if student_reg.status_code != 201:
        print(student_reg.text)
        return 1

    student_body = student_reg.json()
    student_access = student_body["access_token"]
    student_refresh = student_body["refresh_token"]
    student_user_id = student_body["user"]["id"]

    # Teacher registration
    teacher_reg = client.post(
        "/api/v1/auth/register",
        json={
            "email": teacher_email,
            "password": password,
            "first_name": "Auth",
            "last_name": "Teacher",
            "role": "teacher",
            "institution_name": f"Auth Test University {suffix}",
            "employee_id": f"TCH{suffix.upper()}",
        },
    )
    record(
        "Teacher registration",
        teacher_reg.status_code == 201,
        f"status={teacher_reg.status_code}",
    )
    if teacher_reg.status_code != 201:
        print(teacher_reg.text)
        return 1

    teacher_body = teacher_reg.json()
    teacher_access = teacher_body["access_token"]
    teacher_refresh = teacher_body["refresh_token"]
    teacher_user_id = teacher_body["user"]["id"]

    # Duplicate registration should not 500
    dup = client.post(
        "/api/v1/auth/register",
        json={
            "email": student_email,
            "password": password,
            "first_name": "Dup",
            "last_name": "User",
            "role": "student",
            "institution_name": "Any",
            "roll_number": "DUP001",
        },
    )
    record(
        "Duplicate registration returns 409 (not 500)",
        dup.status_code == 409,
        f"status={dup.status_code}",
    )

    # Student login
    student_login = client.post(
        "/api/v1/auth/login",
        json={"email": student_email, "password": password},
    )
    record(
        "Student login",
        student_login.status_code == 200
        and student_login.json()["user"]["primary_role"] == "student",
        f"status={student_login.status_code}",
    )

    # Teacher login
    teacher_login = client.post(
        "/api/v1/auth/login",
        json={"email": teacher_email, "password": password},
    )
    record(
        "Teacher login",
        teacher_login.status_code == 200
        and teacher_login.json()["user"]["primary_role"] == "teacher",
        f"status={teacher_login.status_code}",
    )

    # Invalid login should not 500
    bad_login = client.post(
        "/api/v1/auth/login",
        json={"email": student_email, "password": "WrongPass123!"},
    )
    record(
        "Invalid login returns 401 (not 500)",
        bad_login.status_code == 401,
        f"status={bad_login.status_code}",
    )

    # JWT /me for student
    me_student = client.get(
        "/api/v1/auth/me",
        headers={"Authorization": f"Bearer {student_access}"},
    )
    record(
        "JWT /auth/me (student)",
        me_student.status_code == 200 and me_student.json()["email"] == student_email,
        f"status={me_student.status_code}",
    )

    # JWT /me for teacher
    me_teacher = client.get(
        "/api/v1/auth/me",
        headers={"Authorization": f"Bearer {teacher_access}"},
    )
    record(
        "JWT /auth/me (teacher)",
        me_teacher.status_code == 200 and me_teacher.json()["email"] == teacher_email,
        f"status={me_teacher.status_code}",
    )

    # Refresh token rotation
    refresh_res = client.post(
        "/api/v1/auth/refresh",
        json={"refresh_token": student_refresh},
    )
    record(
        "JWT refresh token rotation",
        refresh_res.status_code == 200
        and "access_token" in refresh_res.json()
        and refresh_res.json()["refresh_token"] != student_refresh,
        f"status={refresh_res.status_code}",
    )
    new_refresh = refresh_res.json().get("refresh_token", student_refresh)

    # Logout
    logout_res = client.post(
        "/api/v1/auth/logout",
        json={"refresh_token": new_refresh},
    )
    record("Logout", logout_res.status_code == 200, f"status={logout_res.status_code}")

    # Refresh after logout should fail
    refresh_after_logout = client.post(
        "/api/v1/auth/refresh",
        json={"refresh_token": new_refresh},
    )
    record(
        "Refresh revoked after logout",
        refresh_after_logout.status_code == 401,
        f"status={refresh_after_logout.status_code}",
    )

    # Database persistence
    db_kind = "sqlite" if settings.is_sqlite else "postgresql"
    with get_engine().connect() as conn:
        user_count = conn.execute(
            text("SELECT COUNT(*) FROM users WHERE email IN (:s, :t)"),
            {"s": student_email, "t": teacher_email},
        ).scalar()
        refresh_count = conn.execute(
            text(
                """
                SELECT COUNT(*) FROM refresh_tokens rt
                JOIN users u ON u.id = rt.user_id
                WHERE u.email IN (:s, :t)
                """
            ),
            {"s": student_email, "t": teacher_email},
        ).scalar()

    record(
        f"Database stores users ({db_kind})",
        user_count == 2,
        f"users={user_count}",
    )
    record(
        f"Database stores refresh tokens ({db_kind})",
        refresh_count >= 2,
        f"tokens={refresh_count}",
    )

    # Seeded demo accounts still work
    demo = client.post(
        "/api/v1/auth/login",
        json={"email": "demo@attendai.com", "password": "Demo1234!"},
    )
    record(
        "Seeded teacher login",
        demo.status_code == 200,
        f"status={demo.status_code}",
    )

    print("\n=== AUTH CHECKLIST ===")
    for name, status in results.items():
        print(f"{status}  {name}")

    failed = [name for name, status in results.items() if status == FAIL]
    return 1 if failed else 0


if __name__ == "__main__":
    raise SystemExit(main())
