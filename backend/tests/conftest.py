"""Pytest fixtures."""

import os

import pytest
from fastapi.testclient import TestClient

# Ensure required settings exist before app import
os.environ.setdefault("JWT_SECRET_KEY", "test-secret-key-for-pytest-only")
os.environ.setdefault("ENVIRONMENT", "development")
os.environ.setdefault("DATABASE_URL", "postgresql+psycopg2://attendai:attendai@localhost:5432/attendai_test")

from app.main import create_app  # noqa: E402


@pytest.fixture
def client() -> TestClient:
    """HTTP client for API integration tests."""
    app = create_app()
    with TestClient(app) as test_client:
        yield test_client
