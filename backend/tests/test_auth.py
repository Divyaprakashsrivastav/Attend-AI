"""Authentication endpoint tests."""

import os

import pytest
from fastapi.testclient import TestClient

os.environ.setdefault("JWT_SECRET_KEY", "test-secret-key-for-pytest-only")
os.environ.setdefault("ENVIRONMENT", "development")
os.environ.setdefault(
    "DATABASE_URL",
    "postgresql+psycopg2://attendai:attendai@localhost:5432/attendai_test",
)

from app.main import create_app  # noqa: E402


@pytest.fixture
def client() -> TestClient:
    app = create_app()
    with TestClient(app) as test_client:
        yield test_client


def test_register_login_flow(client: TestClient):
    email = "pytest-user@attendai.com"
    password = "Test1234!"

    register = client.post(
        "/api/v1/auth/register",
        json={
            "email": email,
            "password": password,
            "first_name": "Py",
            "last_name": "Test",
            "role": "student",
            "institution_name": "Pytest University",
            "roll_number": "PYTEST-001",
        },
    )
    if register.status_code == 409:
        login = client.post(
            "/api/v1/auth/login",
            json={"email": email, "password": password},
        )
        assert login.status_code == 200
        return

    assert register.status_code == 201, register.text
    data = register.json()
    assert data["user"]["email"] == email
    assert "access_token" in data
    assert "refresh_token" in data

    me = client.get(
        "/api/v1/auth/me",
        headers={"Authorization": f"Bearer {data['access_token']}"},
    )
    assert me.status_code == 200
    assert me.json()["email"] == email
