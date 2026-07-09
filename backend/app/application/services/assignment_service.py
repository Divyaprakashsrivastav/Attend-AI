"""Assignment management and AI submission analysis service."""

from __future__ import annotations

import re
import shutil
from datetime import UTC, datetime
from decimal import Decimal
from pathlib import Path
from uuid import UUID

from app.application.ai.assignment_analysis_engine import AssignmentAnalysisEngine
from app.core.config import Settings
from app.core.exceptions import ForbiddenError, NotFoundError, ValidationError
from app.core.utils import as_utc
from app.domain.entities.auth import AuthUser
from app.infrastructure.database.assignment_enums import (
    AssignmentStatus,
    AssignmentSubmissionStatus,
)
from app.infrastructure.database.models.assignment import Assignment
from app.infrastructure.database.models.assignment_analysis import AssignmentAnalysis
from app.infrastructure.database.models.assignment_submission import AssignmentSubmission
from app.infrastructure.repositories.assignment_repository import SqlAlchemyAssignmentRepository


class AssignmentService:
    def __init__(
        self,
        repository: SqlAlchemyAssignmentRepository,
        settings: Settings,
        analyzer: AssignmentAnalysisEngine | None = None,
    ) -> None:
        self._repo = repository
        self._settings = settings
        self._analyzer = analyzer or AssignmentAnalysisEngine()

    def list_teacher_assignments(self, current_user: AuthUser) -> list[dict]:
        teacher = self._require_teacher(current_user)
        assignments = self._repo.list_teacher_assignments(teacher.id)
        return [self._serialize_teacher_assignment(item) for item in assignments]

    def create_assignment(self, current_user: AuthUser, payload) -> dict:
        teacher = self._require_teacher(current_user)
        course = self._repo.get_course_for_teacher(payload.course_id, teacher.id)
        if not course:
            raise NotFoundError("Class not found")

        assignment = Assignment(
            institution_id=teacher.institution_id,
            course_id=course.id,
            teacher_id=teacher.id,
            title=payload.title.strip(),
            description=self._optional_text(payload.description),
            instructions=self._optional_text(payload.instructions),
            due_at=payload.due_at,
            status=self._parse_assignment_status(payload.status),
            similarity_threshold=self._threshold_decimal(payload.similarity_threshold),
            max_points=payload.max_points,
        )
        self._repo.create_assignment(assignment)
        self._repo.commit()
        created = self._repo.get_assignment_for_teacher(assignment.id, teacher.id)
        if not created:
            raise NotFoundError("Assignment not found after creation")
        return self._serialize_teacher_assignment(created)

    def update_assignment(self, current_user: AuthUser, assignment_id: UUID, payload) -> dict:
        teacher = self._require_teacher(current_user)
        assignment = self._repo.get_assignment_for_teacher(assignment_id, teacher.id)
        if not assignment:
            raise NotFoundError("Assignment not found")

        assignment.title = payload.title.strip()
        assignment.description = self._optional_text(payload.description)
        assignment.instructions = self._optional_text(payload.instructions)
        assignment.due_at = payload.due_at
        assignment.status = self._parse_assignment_status(payload.status)
        assignment.similarity_threshold = self._threshold_decimal(payload.similarity_threshold)
        assignment.max_points = payload.max_points

        self._repo.commit()
        refreshed = self._repo.get_assignment_for_teacher(assignment.id, teacher.id)
        if not refreshed:
            raise NotFoundError("Assignment not found after update")
        return self._serialize_teacher_assignment(refreshed)

    def delete_assignment(self, current_user: AuthUser, assignment_id: UUID) -> None:
        teacher = self._require_teacher(current_user)
        assignment = self._repo.get_assignment_for_teacher(assignment_id, teacher.id)
        if not assignment:
            raise NotFoundError("Assignment not found")

        for submission in assignment.submissions:
            self._cleanup_storage(submission.storage_dir)
        self._repo.delete_assignment(assignment)
        self._repo.commit()

    def get_teacher_submissions(self, current_user: AuthUser, assignment_id: UUID) -> dict:
        teacher = self._require_teacher(current_user)
        assignment = self._repo.get_assignment_for_teacher(assignment_id, teacher.id)
        if not assignment:
            raise NotFoundError("Assignment not found")
        submissions = self._repo.list_assignment_submissions(assignment_id)
        return {
            "assignment": self._serialize_teacher_assignment(assignment),
            "submissions": [self._serialize_submission(item) for item in submissions],
        }

    def list_student_assignments(self, current_user: AuthUser) -> list[dict]:
        student = self._require_student(current_user)
        assignments = self._repo.list_student_assignments(student.id)
        submissions = self._repo.list_student_submissions(
            student.id,
            [assignment.id for assignment in assignments],
        )
        submission_by_assignment = {
            submission.assignment_id: submission for submission in submissions
        }
        return [
            self._serialize_student_assignment(
                assignment,
                submission_by_assignment.get(assignment.id),
            )
            for assignment in assignments
        ]

    def submit_assignment(
        self,
        current_user: AuthUser,
        assignment_id: UUID,
        files: list[dict],
        notes: str | None = None,
    ) -> dict:
        student = self._require_student(current_user)
        assignment = self._repo.get_assignment_for_student(assignment_id, student.id)
        if not assignment:
            raise NotFoundError("Assignment not found")

        self._ensure_assignment_accepts_submission(assignment)
        self._validate_files(files, assignment.accepted_formats)
        existing = self._repo.get_submission(assignment_id, student.id)

        if existing and not self._can_resubmit(assignment):
            raise ValidationError("Resubmission is not allowed after the deadline")

        storage_dir, stored_files = self._store_submission_files(
            assignment_id=assignment.id,
            student_id=student.id,
            files=files,
        )

        submission = existing or AssignmentSubmission(
            institution_id=student.institution_id,
            assignment_id=assignment.id,
            student_id=student.id,
            student_name=student.user.full_name if student.user else current_user.full_name,
            roll_number=student.roll_number,
            status=AssignmentSubmissionStatus.PROCESSING,
            original_filenames=[],
            stored_files=[],
            storage_dir=str(storage_dir),
            page_count=0,
            content_hash="",
            submitted_at=datetime.now(UTC),
        )
        previous_storage = submission.storage_dir if existing else None
        submission.attempt_count = (submission.attempt_count + 1) if existing else 1
        submission.original_filenames = [item["filename"] for item in files]
        submission.stored_files = stored_files
        submission.storage_dir = str(storage_dir)
        submission.submission_notes = self._optional_text(notes)
        submission.status = AssignmentSubmissionStatus.PROCESSING
        submission.submitted_at = datetime.now(UTC)
        self._repo.save_submission(submission)
        self._repo.commit()

        try:
            extraction = self._analyzer.extract_submission(
                [Path(item["path"]) for item in stored_files]
            )
            submission.page_count = extraction.page_count
            submission.content_hash = extraction.content_hash
            analysis = submission.analysis or AssignmentAnalysis(
                institution_id=submission.institution_id,
                assignment_id=assignment.id,
                submission_id=submission.id,
            )
            analysis.ocr_text = extraction.ocr_text
            analysis.ocr_confidence = extraction.ocr_confidence
            analysis.confidence = extraction.confidence
            analysis.blank_page_count = len(extraction.blank_pages)
            analysis.missing_page_count = len(extraction.missing_pages)
            analysis.blank_pages = extraction.blank_pages
            analysis.missing_pages = extraction.missing_pages
            analysis.extracted_page_numbers = extraction.extracted_page_numbers
            analysis.analysis_payload = {
                "pages": [
                    {
                        "page_number": item.page_number,
                        "confidence": item.confidence,
                        "is_blank": item.is_blank,
                        "detected_page_markers": item.detected_page_markers,
                    }
                    for item in extraction.page_results
                ]
            }
            if submission.analysis is None:
                submission.analysis = analysis
            self._repo.save_analysis(analysis)
            self._recompute_similarity_for_assignment(assignment.id, float(assignment.similarity_threshold))
            submission.status = self._derive_submission_status(submission)
            submission.analysis.ai_report = self._analyzer.build_report(
                page_count=submission.page_count,
                blank_pages=submission.analysis.blank_pages,
                missing_pages=submission.analysis.missing_pages,
                similarity_score=submission.analysis.similarity_score,
                duplicate_content=submission.analysis.duplicate_content,
                confidence=submission.analysis.confidence,
            )
            self._repo.commit()
        except Exception as exc:
            submission.status = AssignmentSubmissionStatus.FAILED
            if submission.analysis:
                submission.analysis.ai_report = f"Analysis failed: {exc}"
            self._repo.commit()
            raise ValidationError(f"Assignment analysis failed: {exc}") from exc

        if previous_storage and previous_storage != submission.storage_dir:
            self._cleanup_storage(previous_storage)

        refreshed = self._repo.get_submission(assignment.id, student.id)
        if not refreshed:
            raise NotFoundError("Submission not found after upload")
        return {"submission": self._serialize_submission(refreshed)}

    def _recompute_similarity_for_assignment(self, assignment_id: UUID, threshold: float) -> None:
        submissions = self._repo.list_similarity_recompute_targets(assignment_id)
        analyzed = [
            submission
            for submission in submissions
            if submission.analysis and submission.analysis.ocr_text.strip()
        ]

        for submission in submissions:
            if not submission.analysis:
                continue
            matches: list[dict] = []
            max_score = 0.0
            for other in analyzed:
                if other.id == submission.id or not other.analysis:
                    continue
                score = self._analyzer.similarity_score(
                    submission.analysis.ocr_text,
                    other.analysis.ocr_text,
                )
                max_score = max(max_score, score)
                if score >= threshold or other.content_hash == submission.content_hash:
                    matches.append(
                        {
                            "submission_id": str(other.id),
                            "student_name": other.student_name,
                            "roll_number": other.roll_number,
                            "score": score,
                            "exact_match": other.content_hash == submission.content_hash,
                        }
                    )

            submission.analysis.similarity_score = round(max_score, 4)
            submission.analysis.duplicate_content = bool(matches)
            submission.analysis.similarity_matches = sorted(
                matches,
                key=lambda item: item["score"],
                reverse=True,
            )[:10]
            submission.status = self._derive_submission_status(submission)

    def _derive_submission_status(self, submission: AssignmentSubmission) -> AssignmentSubmissionStatus:
        analysis = submission.analysis
        if not analysis:
            return AssignmentSubmissionStatus.PROCESSING
        if analysis.duplicate_content or analysis.blank_page_count or analysis.missing_page_count:
            return AssignmentSubmissionStatus.FLAGGED
        return AssignmentSubmissionStatus.ANALYZED

    def _store_submission_files(
        self,
        *,
        assignment_id: UUID,
        student_id: UUID,
        files: list[dict],
    ) -> tuple[Path, list[dict]]:
        root = self._upload_root()
        timestamp = datetime.now(UTC).strftime("%Y%m%d%H%M%S")
        target_dir = root / str(assignment_id) / str(student_id) / f"attempt-{timestamp}"
        target_dir.mkdir(parents=True, exist_ok=True)

        stored_files: list[dict] = []
        for index, item in enumerate(files, start=1):
            original_name = item["filename"]
            safe_name = self._safe_filename(original_name, index=index)
            target_path = target_dir / safe_name
            target_path.write_bytes(item["content"])
            stored_files.append(
                {
                    "filename": original_name,
                    "path": str(target_path),
                    "content_type": item["content_type"],
                    "size_bytes": len(item["content"]),
                }
            )
        return target_dir, stored_files

    def _validate_files(self, files: list[dict], accepted_formats: str) -> None:
        if not files:
            raise ValidationError("At least one PDF or image file is required")
        if len(files) > self._settings.assignment_max_files:
            raise ValidationError(
                f"No more than {self._settings.assignment_max_files} files can be uploaded"
            )

        allowed = {item.strip().lower() for item in accepted_formats.split(",") if item.strip()}
        max_bytes = self._settings.assignment_max_file_mb * 1024 * 1024
        for item in files:
            suffix = Path(item["filename"]).suffix.lower().lstrip(".")
            if suffix not in allowed:
                raise ValidationError(
                    f"Unsupported file format: {item['filename']}. Allowed: {', '.join(sorted(allowed))}"
                )
            if len(item["content"]) > max_bytes:
                raise ValidationError(
                    f"{item['filename']} exceeds the {self._settings.assignment_max_file_mb} MB upload limit"
                )

    def _ensure_assignment_accepts_submission(self, assignment: Assignment) -> None:
        if assignment.status == AssignmentStatus.DRAFT:
            raise ValidationError("Assignment is not published yet")
        if assignment.status == AssignmentStatus.CLOSED:
            raise ValidationError("Assignment is closed")

    def _can_resubmit(self, assignment: Assignment) -> bool:
        if assignment.status != AssignmentStatus.PUBLISHED:
            return False
        if assignment.due_at and as_utc(assignment.due_at) < datetime.now(UTC):
            return False
        return True

    def _serialize_teacher_assignment(self, assignment: Assignment) -> dict:
        analyzed = sum(
            1 for submission in assignment.submissions if submission.status == AssignmentSubmissionStatus.ANALYZED
        )
        flagged = sum(
            1 for submission in assignment.submissions if submission.status == AssignmentSubmissionStatus.FLAGGED
        )
        return {
            "id": str(assignment.id),
            "course_id": str(assignment.course_id),
            "class_name": assignment.course.name if assignment.course else "",
            "class_code": assignment.course.code if assignment.course else "",
            "title": assignment.title,
            "description": assignment.description,
            "instructions": assignment.instructions,
            "due_at": assignment.due_at,
            "status": assignment.status.value,
            "similarity_threshold": float(assignment.similarity_threshold),
            "max_points": assignment.max_points,
            "total_submissions": len(assignment.submissions),
            "analyzed_submissions": analyzed,
            "flagged_submissions": flagged,
            "created_at": assignment.created_at,
        }

    def _serialize_student_assignment(
        self,
        assignment: Assignment,
        submission: AssignmentSubmission | None,
    ) -> dict:
        due_at = assignment.due_at
        is_overdue = bool(due_at and as_utc(due_at) < datetime.now(UTC))
        teacher_name = (
            assignment.teacher.user.full_name
            if assignment.teacher and assignment.teacher.user
            else ""
        )
        return {
            "id": str(assignment.id),
            "course_id": str(assignment.course_id),
            "class_name": assignment.course.name if assignment.course else "",
            "class_code": assignment.course.code if assignment.course else "",
            "title": assignment.title,
            "description": assignment.description,
            "instructions": assignment.instructions,
            "due_at": due_at,
            "status": assignment.status.value,
            "similarity_threshold": float(assignment.similarity_threshold),
            "max_points": assignment.max_points,
            "teacher_name": teacher_name,
            "submission": self._serialize_submission(submission) if submission else None,
            "can_resubmit": self._can_resubmit(assignment),
            "is_overdue": is_overdue,
        }

    def _serialize_submission(self, submission: AssignmentSubmission | None) -> dict | None:
        if submission is None:
            return None
        analysis = submission.analysis
        return {
            "id": str(submission.id),
            "assignment_id": str(submission.assignment_id),
            "student_id": str(submission.student_id),
            "student_name": submission.student_name,
            "roll_number": submission.roll_number,
            "status": submission.status.value,
            "attempt_count": submission.attempt_count,
            "original_filenames": submission.original_filenames,
            "submitted_at": submission.submitted_at,
            "page_count": submission.page_count,
            "content_hash": submission.content_hash,
            "submission_notes": submission.submission_notes,
            "analysis": (
                {
                    "ocr_text": analysis.ocr_text,
                    "ocr_confidence": analysis.ocr_confidence,
                    "similarity_score": analysis.similarity_score,
                    "duplicate_content": analysis.duplicate_content,
                    "blank_page_count": analysis.blank_page_count,
                    "missing_page_count": analysis.missing_page_count,
                    "confidence": analysis.confidence,
                    "similarity_matches": analysis.similarity_matches,
                    "blank_pages": analysis.blank_pages,
                    "missing_pages": analysis.missing_pages,
                    "extracted_page_numbers": analysis.extracted_page_numbers,
                    "ai_report": analysis.ai_report,
                }
                if analysis
                else None
            ),
        }

    def _require_teacher(self, current_user: AuthUser):
        if "teacher" not in current_user.roles and "admin" not in current_user.roles:
            raise ForbiddenError("Teacher access required")
        teacher = self._repo.get_teacher_by_user_id(current_user.id)
        if not teacher:
            raise NotFoundError("Teacher profile not found")
        return teacher

    def _require_student(self, current_user: AuthUser):
        if "student" not in current_user.roles and "admin" not in current_user.roles:
            raise ForbiddenError("Student access required")
        student = self._repo.get_student_by_user_id(current_user.id)
        if not student:
            raise NotFoundError("Student profile not found")
        return student

    @staticmethod
    def _parse_assignment_status(value: str) -> AssignmentStatus:
        normalized = value.upper().strip()
        try:
            return AssignmentStatus(normalized)
        except ValueError as exc:
            raise ValidationError("Invalid assignment status") from exc

    @staticmethod
    def _optional_text(value: str | None) -> str | None:
        if value is None:
            return None
        stripped = value.strip()
        return stripped or None

    @staticmethod
    def _threshold_decimal(value: float) -> Decimal:
        return Decimal(f"{value:.2f}")

    def _upload_root(self) -> Path:
        root = Path(self._settings.assignment_upload_dir)
        if not root.is_absolute():
            backend_root = Path(__file__).resolve().parents[3]
            root = (backend_root / root).resolve()
        root.mkdir(parents=True, exist_ok=True)
        return root

    @staticmethod
    def _safe_filename(filename: str, *, index: int) -> str:
        base = Path(filename).stem or f"file-{index}"
        suffix = Path(filename).suffix.lower()
        safe_base = re.sub(r"[^a-zA-Z0-9._-]+", "_", base).strip("._") or f"file-{index}"
        return f"{index:02d}-{safe_base}{suffix}"

    @staticmethod
    def _cleanup_storage(storage_dir: str | None) -> None:
        if not storage_dir:
            return
        path = Path(storage_dir)
        if path.exists():
            shutil.rmtree(path, ignore_errors=True)
