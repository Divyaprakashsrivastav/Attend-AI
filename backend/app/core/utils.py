"""Slug helpers."""

import re
import uuid
from datetime import UTC, datetime


def slugify(value: str) -> str:
    slug = re.sub(r"[^a-z0-9]+", "-", value.lower()).strip("-")
    return slug or f"institution-{uuid.uuid4().hex[:8]}"


def as_utc(value: datetime) -> datetime:
    """Normalize DB datetimes for comparisons (SQLite may return naive values)."""
    if value.tzinfo is None:
        return value.replace(tzinfo=UTC)
    return value.astimezone(UTC)
