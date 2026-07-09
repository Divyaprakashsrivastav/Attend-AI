"""Database session factory and engine configuration."""

from collections.abc import Generator
from pathlib import Path

from sqlalchemy import create_engine, text
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import Settings

_engine = None
_SessionLocal: sessionmaker[Session] | None = None


def init_db(settings: Settings) -> None:
    """Initialize SQLAlchemy engine and session factory."""
    global _engine, _SessionLocal

    url = settings.sqlalchemy_database_url
    connect_args: dict = {}
    engine_kwargs: dict = {
        "pool_pre_ping": True,
        "echo": settings.debug,
    }

    if url.startswith("sqlite"):
        db_path = Path(settings.sqlite_path)
        if not db_path.is_absolute():
            backend_root = Path(__file__).resolve().parents[3]
            db_path = (backend_root / db_path).resolve()
        db_path.parent.mkdir(parents=True, exist_ok=True)
        connect_args["check_same_thread"] = False
        engine_kwargs.pop("pool_pre_ping", None)
    else:
        engine_kwargs["pool_size"] = 10
        engine_kwargs["max_overflow"] = 20

    _engine = create_engine(url, connect_args=connect_args, **engine_kwargs)
    _SessionLocal = sessionmaker(
        bind=_engine,
        autocommit=False,
        autoflush=False,
        expire_on_commit=False,
    )


def ensure_schema(settings: Settings) -> None:
    """Create tables automatically when using SQLite for local development."""
    if not settings.is_sqlite:
        return
    import app.infrastructure.database.models  # noqa: F401
    from app.infrastructure.database.base import Base

    engine = get_engine()
    Base.metadata.create_all(bind=engine)
    _ensure_sqlite_schema_columns(engine)


def _ensure_sqlite_schema_columns(engine) -> None:
    """Add columns missing from older SQLite dev databases."""
    url = str(engine.url)
    if not url.startswith("sqlite"):
        return

    table_columns: dict[str, list[tuple[str, str]]] = {
        "students": [
            ("department_id", "CHAR(32)"),
            ("department", "VARCHAR(100)"),
            ("batch", "VARCHAR(50)"),
            ("emergency_contact_name", "VARCHAR(100)"),
            ("emergency_contact_phone", "VARCHAR(50)"),
            ("onboarding_completed", "BOOLEAN NOT NULL DEFAULT 0"),
            ("profile_completed", "BOOLEAN NOT NULL DEFAULT 0"),
            ("face_registered", "BOOLEAN NOT NULL DEFAULT 0"),
            ("face_registered_at", "DATETIME"),
            ("face_embedding", "JSON"),
            ("metadata", "TEXT NOT NULL DEFAULT '{}'"),
        ],
        "courses": [
            ("description", "TEXT NOT NULL DEFAULT ''"),
            ("department", "VARCHAR(100) NOT NULL DEFAULT ''"),
            ("status", "VARCHAR(20) NOT NULL DEFAULT 'active'"),
            ("color", "VARCHAR(20) NOT NULL DEFAULT 'violet'"),
            ("classroom_id", "VARCHAR(50)"),
        ],
        "attendance_records": [
            ("course_id", "CHAR(32)"),
            ("subject_id", "CHAR(32)"),
            ("teacher_id", "CHAR(32)"),
            ("joined_at", "DATETIME"),
        ],
    }

    with engine.connect() as conn:
        for table, additions in table_columns.items():
            rows = conn.execute(text(f"PRAGMA table_info({table})")).fetchall()
            if not rows:
                continue
            existing = {row[1] for row in rows}
            for name, col_type in additions:
                if name not in existing:
                    conn.execute(
                        text(f"ALTER TABLE {table} ADD COLUMN {name} {col_type}")
                    )
        conn.commit()
        _backfill_attendance_record_fks(conn)


def _backfill_attendance_record_fks(conn) -> None:
    """Populate denormalized FK columns added after records were created."""
    for column in ("course_id", "subject_id", "teacher_id"):
        conn.execute(
            text(
                f"""
                UPDATE attendance_records
                SET {column} = (
                    SELECT s.{column}
                    FROM attendance_sessions s
                    WHERE s.id = attendance_records.session_id
                )
                WHERE {column} IS NULL
                """
            )
        )
    conn.commit()


def run_postgres_migrations(settings: Settings) -> None:
    """Apply Alembic migrations when using PostgreSQL."""
    if settings.is_sqlite:
        return
    from alembic import command
    from alembic.config import Config

    backend_root = Path(__file__).resolve().parents[3]
    cfg = Config(str(backend_root / "alembic.ini"))
    command.upgrade(cfg, "head")


def check_db_connection() -> bool:
    """Return True if the database accepts a simple query."""
    try:
        with get_engine().connect() as conn:
            conn.execute(text("SELECT 1"))
        return True
    except Exception:
        return False


def get_engine():
    """Return the configured engine (raises if not initialized)."""
    if _engine is None:
        raise RuntimeError("Database not initialized. Call init_db() first.")
    return _engine


def get_session_factory() -> sessionmaker[Session]:
    """Return the configured session factory."""
    if _SessionLocal is None:
        raise RuntimeError("Database not initialized. Call init_db() first.")
    return _SessionLocal


def get_db() -> Generator[Session, None, None]:
    """Yield a database session and ensure it is closed."""
    session_factory = get_session_factory()
    db = session_factory()
    try:
        yield db
    finally:
        db.close()
