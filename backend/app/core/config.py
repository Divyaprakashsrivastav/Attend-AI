"""Application settings loaded from environment variables."""

from functools import lru_cache
from pathlib import Path
from typing import Literal

from pydantic import Field, PostgresDsn, computed_field
from pydantic_settings import BaseSettings, SettingsConfigDict

from app.core.network import resolve_public_app_url

DEFAULT_JWT_SECRET = "change-me-in-production-use-openssl-rand-hex-32"


class Settings(BaseSettings):
    """Central configuration for the AttendAI backend."""

    model_config = SettingsConfigDict(
        # Root .env (Next.js) then backend/.env — backend values override on conflict.
        env_file=("../.env", ".env"),
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore",
    )

    # Application
    app_name: str = Field(default="AttendAI API", alias="APP_NAME")
    app_version: str = Field(default="0.1.0", alias="APP_VERSION")
    environment: Literal["development", "staging", "production"] = Field(
        default="development",
        alias="ENVIRONMENT",
    )
    debug: bool = Field(default=False, alias="DEBUG")
    api_v1_prefix: str = Field(default="/api/v1", alias="API_V1_PREFIX")

    # Server
    host: str = Field(default="0.0.0.0", alias="HOST")
    port: int = Field(default=8000, alias="PORT")

    # Database components (used to build URL when DATABASE_URL is not set)
    postgres_host: str = Field(default="localhost", alias="POSTGRES_HOST")
    postgres_port: int = Field(default=5432, alias="POSTGRES_PORT")
    postgres_user: str = Field(default="attendai", alias="POSTGRES_USER")
    postgres_password: str = Field(default="attendai", alias="POSTGRES_PASSWORD")
    postgres_db: str = Field(default="attendai", alias="POSTGRES_DB")
    database_url: PostgresDsn | None = Field(default=None, alias="DATABASE_URL")
    use_sqlite: bool = Field(default=False, alias="USE_SQLITE")
    sqlite_path: str = Field(default="./data/attendai.db", alias="SQLITE_PATH")

    # JWT
    jwt_secret_key: str = Field(
        default=DEFAULT_JWT_SECRET,
        alias="JWT_SECRET_KEY",
    )
    jwt_algorithm: str = Field(default="HS256", alias="JWT_ALGORITHM")
    jwt_access_token_expire_minutes: int = Field(
        default=30,
        alias="JWT_ACCESS_TOKEN_EXPIRE_MINUTES",
    )
    jwt_refresh_token_expire_days: int = Field(
        default=7,
        alias="JWT_REFRESH_TOKEN_EXPIRE_DAYS",
    )

    # CORS
    cors_origins: str = Field(
        default="http://localhost:3000",
        alias="CORS_ORIGINS",
    )

    # Logging
    log_level: str = Field(default="INFO", alias="LOG_LEVEL")
    log_json: bool = Field(default=False, alias="LOG_JSON")

    # Auth / email
    frontend_url: str = Field(default="http://localhost:3000", alias="FRONTEND_URL")
    next_public_app_url: str | None = Field(default=None, alias="NEXT_PUBLIC_APP_URL")
    password_reset_token_expire_hours: int = Field(
        default=1,
        alias="PASSWORD_RESET_TOKEN_EXPIRE_HOURS",
    )
    assignment_upload_dir: str = Field(
        default="./data/assignment_uploads",
        alias="ASSIGNMENT_UPLOAD_DIR",
    )
    assignment_max_files: int = Field(default=10, alias="ASSIGNMENT_MAX_FILES")
    assignment_max_file_mb: int = Field(default=20, alias="ASSIGNMENT_MAX_FILE_MB")
    bluetooth_rssi_threshold_default: int = Field(
        default=-70,
        alias="BLUETOOTH_RSSI_THRESHOLD_DEFAULT",
    )
    bluetooth_default_tx_power: int = Field(
        default=-59,
        alias="BLUETOOTH_DEFAULT_TX_POWER",
    )
    bluetooth_default_range_meters: int = Field(
        default=10,
        alias="BLUETOOTH_DEFAULT_RANGE_METERS",
    )
    bluetooth_fresh_detection_seconds: int = Field(
        default=15,
        alias="BLUETOOTH_FRESH_DETECTION_SECONDS",
    )
    bluetooth_nonce_ttl_seconds: int = Field(
        default=900,
        alias="BLUETOOTH_NONCE_TTL_SECONDS",
    )
    bluetooth_service_uuid: str = Field(
        default="6e400001-b5a3-f393-e0a9-e50e24dcca9e",
        alias="BLUETOOTH_SERVICE_UUID",
    )

    @computed_field  # type: ignore[prop-decorator]
    @property
    def sqlalchemy_database_url(self) -> str:
        """Resolve SQLAlchemy connection string."""
        if self.use_sqlite:
            path = Path(self.sqlite_path)
            if not path.is_absolute():
                backend_root = Path(__file__).resolve().parents[2]
                path = (backend_root / path).resolve()
            return f"sqlite:///{path.as_posix()}"
        if self.database_url:
            url = str(self.database_url)
        else:
            url = (
                f"postgresql+psycopg2://{self.postgres_user}:{self.postgres_password}"
                f"@{self.postgres_host}:{self.postgres_port}/{self.postgres_db}"
            )
        # Prisma-style URLs may include ?schema=public — not valid for psycopg2
        return url.split("?")[0]

    @property
    def is_sqlite(self) -> bool:
        return self.use_sqlite or self.sqlalchemy_database_url.startswith("sqlite")

    @computed_field  # type: ignore[prop-decorator]
    @property
    def cors_origin_list(self) -> list[str]:
        """Parse comma-separated CORS origins."""
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]

    @computed_field  # type: ignore[prop-decorator]
    @property
    def attendance_public_url(self) -> str:
        """Public app URL embedded in attendance QR join links."""
        return resolve_public_app_url(
            self.next_public_app_url,
            environment=self.environment,
            port=3000,
        )

    @property
    def is_production(self) -> bool:
        return self.environment == "production"

    @property
    def using_default_jwt_secret(self) -> bool:
        return self.jwt_secret_key == DEFAULT_JWT_SECRET


@lru_cache
def get_settings() -> Settings:
    """Cached settings singleton for dependency injection."""
    return Settings()
