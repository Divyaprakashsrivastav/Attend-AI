"""Stability test for all core API endpoints."""

from __future__ import annotations

import json
import uuid
from fastapi.testclient import TestClient

from app.main import create_app


def main() -> None:
    app = create_app()
    results: list[tuple[str, int, str]] = []

    with TestClient(app) as client:
        for path in ["/api/v1/health", "/api/v1/ready"]:
            r = client.get(path)
            results.append((path, r.status_code, _snippet(r)))

        email = f"stab_{uuid.uuid4().hex[:8]}@test.com"
        reg = client.post(
            "/api/v1/auth/register",
            json={
                "email": email,
                "password": "Password123!",
                "first_name": "T",
                "last_name": "User",
                "role": "teacher",
                "institution_name": "Test Uni",
                "employee_id": f"E{uuid.uuid4().hex[:6]}",
            },
        )
        results.append(("POST /auth/register teacher", reg.status_code, _snippet(reg)))

        login = client.post(
            "/api/v1/auth/login",
            json={"email": "demo@attendai.com", "password": "Demo1234!"},
        )
        results.append(("POST /auth/login", login.status_code, _snippet(reg)))
        assert login.status_code == 200, login.text
        tokens = login.json()
        headers = {"Authorization": f"Bearer {tokens['access_token']}"}
        refresh = tokens["refresh_token"]

        me = client.get("/api/v1/auth/me", headers=headers)
        results.append(("GET /auth/me", me.status_code, _snippet(me)))

        ref = client.post("/api/v1/auth/refresh", json={"refresh_token": refresh})
        results.append(("POST /auth/refresh", ref.status_code, _snippet(ref)))
        if ref.status_code == 200:
            refresh = ref.json()["refresh_token"]

        lo = client.post("/api/v1/auth/logout", json={"refresh_token": refresh})
        results.append(("POST /auth/logout", lo.status_code, _snippet(lo)))

        login2 = client.post(
            "/api/v1/auth/login",
            json={"email": "demo@attendai.com", "password": "Demo1234!"},
        )
        headers = {"Authorization": f"Bearer {login2.json()['access_token']}"}

        for method, path, body in [
            ("GET", "/api/v1/classes", None),
            ("GET", "/api/v1/classes/subjects", None),
            (
                "POST",
                "/api/v1/classes",
                {
                    "name": "Stab Class",
                    "code": f"STB{uuid.uuid4().hex[:4]}",
                    "description": "",
                    "department": "CS",
                    "semester": 1,
                    "section": "A",
                    "academicYear": "2025-26",
                    "status": "active",
                    "color": "violet",
                },
            ),
        ]:
            if method == "GET":
                r = client.get(path, headers=headers)
            else:
                r = client.post(path, headers=headers, json=body)
            results.append((f"{method} {path}", r.status_code, _snippet(r)))

        for path in [
            "/api/v1/attendance/session/catalog",
            "/api/v1/attendance/session/active",
            "/api/v1/attendance/session/history",
        ]:
            r = client.get(path, headers=headers)
            results.append((f"GET {path}", r.status_code, _snippet(r)))

        catalog = client.get("/api/v1/attendance/session/catalog", headers=headers)
        if catalog.status_code == 200 and catalog.json().get("courses"):
            course = catalog.json()["courses"][0]
            subject_id = course.get("subject_id") or catalog.json()["subjects"][0]["id"]
            start = client.post(
                "/api/v1/attendance/session/start",
                headers=headers,
                json={
                    "course_id": course["id"],
                    "subject_id": subject_id,
                    "duration_minutes": 30,
                    "verification_method": "BLUETOOTH",
                },
            )
            results.append(("POST /attendance/session/start", start.status_code, _snippet(start)))
            if start.status_code == 200:
                sid = start.json()["session"]["id"]
                end = client.post(
                    "/api/v1/attendance/session/end",
                    headers=headers,
                    json={"session_id": sid},
                )
                results.append(("POST /attendance/session/end", end.status_code, _snippet(end)))

        r = client.get("/api/v1/student/profile", headers=headers)
        results.append(("GET /student/profile (teacher)", r.status_code, _snippet(r)))

        semail = f"stab_s_{uuid.uuid4().hex[:8]}@test.com"
        sreg = client.post(
            "/api/v1/auth/register",
            json={
                "email": semail,
                "password": "Password123!",
                "first_name": "S",
                "last_name": "User",
                "role": "student",
                "institution_name": "Test Uni",
                "roll_number": f"R{uuid.uuid4().hex[:6]}",
            },
        )
        results.append(("POST /auth/register student", sreg.status_code, _snippet(sreg)))
        if sreg.status_code == 201:
            sh = {"Authorization": f"Bearer {sreg.json()['access_token']}"}
            r = client.get("/api/v1/student/profile", headers=sh)
            results.append(("GET /student/profile (student)", r.status_code, _snippet(r)))

    failures = [r for r in results if r[1] >= 500]
    # Expected authz failures are not regressions
    failures = [
        r
        for r in failures
        if not (
            r[1] in (403, 422)
            and (
                "teacher)" in r[0]
                or r[0] == "POST /auth/logout"
            )
        )
    ]
    print(json.dumps(results, indent=2))
    if failures:
        print("\nFAILURES:", json.dumps(failures, indent=2))
        raise SystemExit(1)
    print("\nALL TESTS PASSED")


def _snippet(response) -> str:
    if response.status_code < 400:
        return "ok"
    return response.text[:300]


if __name__ == "__main__":
    main()
