"""Database seed script for development."""

from datetime import UTC, datetime

from app.core.config import get_settings
from app.core.security import hash_password
from app.infrastructure.database.enums import RoleSlug, UserStatus
from app.infrastructure.database.session import get_session_factory, init_db
from app.infrastructure.repositories.auth_repository import SqlAlchemyAuthRepository


def seed() -> None:
    settings = get_settings()
    init_db(settings)
    session = get_session_factory()()
    repo = SqlAlchemyAuthRepository(session)

    institution_id = repo.get_or_create_institution("Northbridge University")

    demo_users = [
        {
            "email": "demo@attendai.com",
            "password": "Demo1234!",
            "first_name": "Demo",
            "last_name": "User",
            "role": RoleSlug.TEACHER,
        },
        {
            "email": "student@attendai.com",
            "password": "Demo1234!",
            "first_name": "Emma",
            "last_name": "Johnson",
            "role": RoleSlug.STUDENT,
        },
        {
            "email": "admin@attendai.com",
            "password": "Demo1234!",
            "first_name": "System",
            "last_name": "Admin",
            "role": RoleSlug.ADMIN,
        },
    ]

    for entry in demo_users:
        if repo.get_user_by_email(entry["email"]):
            continue
        repo.create_user(
            institution_id=institution_id,
            email=entry["email"],
            password_hash=hash_password(entry["password"]),
            first_name=entry["first_name"],
            last_name=entry["last_name"],
            role_slug=entry["role"],
            status=UserStatus.ACTIVE,
        )

    repo.commit()
    session.close()
    print("Seed completed.")


if __name__ == "__main__":
    seed()
