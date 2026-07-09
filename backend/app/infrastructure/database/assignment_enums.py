"""Assignment-related enum types."""

import enum


class AssignmentStatus(str, enum.Enum):
    DRAFT = "DRAFT"
    PUBLISHED = "PUBLISHED"
    CLOSED = "CLOSED"


class AssignmentSubmissionStatus(str, enum.Enum):
    NOT_SUBMITTED = "NOT_SUBMITTED"
    PROCESSING = "PROCESSING"
    ANALYZED = "ANALYZED"
    FLAGGED = "FLAGGED"
    FAILED = "FAILED"
