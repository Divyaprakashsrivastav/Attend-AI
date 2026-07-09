"""Create AttendAI PostgreSQL role/database, migrate, and seed."""

from __future__ import annotations

import os
import sys
from pathlib import Path

from sqlalchemy import create_engine, text
from sqlalchemy.engine import make_url
from sqlalchemy.exc import OperationalError

BACKEND_ROOT = Path(__file__).resolve().parents[1]
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

from app.core.config import get_settings  # noqa: E402


def admin_url(settings) -> str:
    """Connect to the default postgres database as superuser."""
    admin_user = os.getenv("POSTGRES_ADMIN_USER", "postgres")
    admin_password = os.getenv("POSTGRES_ADMIN_PASSWORD", settings.postgres_password)

    if settings.database_url:
        url = make_url(str(settings.database_url).split("?")[0])
        return str(
            url.set(
                drivername="postgresql+psycopg2",
                username=admin_user,
                password=admin_password,
                database="postgres",
            )
        )

    return (
        f"postgresql+psycopg2://{admin_user}:{admin_password}"
        f"@{settings.postgres_host}:{settings.postgres_port}/postgres"
    )


def ensure_role_and_database(settings) -> None:
    admin = create_engine(admin_url(settings), isolation_level="AUTOCOMMIT")
    with admin.connect() as conn:
        role_exists = conn.execute(
            text("SELECT 1 FROM pg_roles WHERE rolname = :name"),
            {"name": settings.postgres_user},
        ).scalar()
        if not role_exists:
            conn.execute(
                text(
                    f"CREATE ROLE {settings.postgres_user} "
                    f"LOGIN PASSWORD :password"
                ),
                {"password": settings.postgres_password},
            )
            print(f"Created role: {settings.postgres_user}")

        db_exists = conn.execute(
            text("SELECT 1 FROM pg_database WHERE datname = :name"),
            {"name": settings.postgres_db},
        ).scalar()
        if not db_exists:
            conn.execute(
                text(f"CREATE DATABASE {settings.postgres_db} OWNER {settings.postgres_user}")
            )
            print(f"Created database: {settings.postgres_db}")


def run_migrations() -> None:
    from alembic import command
    from alembic.config import Config

    cfg = Config(str(BACKEND_ROOT / "alembic.ini"))
    command.upgrade(cfg, "head")
    print("Alembic migrations applied.")


def run_seed() -> None:
    from scripts.seed import seed

    seed()


def verify_api() -> None:
    from fastapi.testclient import TestClient

    from app.main import create_app

    app = create_app()
    with TestClient(app) as client:
        login = client.post(
            "/api/v1/auth/login",
            json={"email": "demo@attendai.com", "password": "Demo1234!"},
        )
        assert login.status_code == 200, login.text
        token = login.json()["access_token"]
        headers = {"Authorization": f"Bearer {token}"}

        classes = client.get("/api/v1/classes", headers=headers)
        assert classes.status_code == 200, classes.text

        catalog = client.get("/api/v1/attendance/session/catalog", headers=headers)
        assert catalog.status_code == 200, catalog.text

    print("API verification OK (auth, classes, attendance catalog).")


def main() -> None:
    settings = get_settings()
    if settings.use_sqlite:
        print("USE_SQLITE is enabled. Set USE_SQLITE=false to use PostgreSQL.")
        sys.exit(1)

    print(f"Target: {settings.sqlalchemy_database_url}")
    try:
        ensure_role_and_database(settings)
    except OperationalError as exc:
        print(
            "\nCannot connect to PostgreSQL. Ensure the server is running on "
            f"{settings.postgres_host}:{settings.postgres_port}.\n"
            f"Error: {exc}\n"
        )
        sys.exit(1)

    engine = create_engine(settings.sqlalchemy_database_url)
    with engine.connect() as conn:
        conn.execute(text("SELECT 1"))
    print("Database connection OK.")

    run_migrations()
    run_seed()
    verify_api()
    print("PostgreSQL setup complete.")


if __name__ == "__main__":
    main()
