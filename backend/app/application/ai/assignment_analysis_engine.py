"""Local OCR and academic-integrity analysis for assignment submissions."""

from __future__ import annotations

import hashlib
import io
import math
import re
from collections import Counter
from dataclasses import dataclass
from pathlib import Path

import numpy as np
from PIL import Image, ImageOps, ImageStat

try:
    import pymupdf
except ImportError:  # pragma: no cover - compatibility fallback
    import fitz as pymupdf  # type: ignore[no-redef]

from rapidocr import RapidOCR


@dataclass(frozen=True)
class SubmissionPageResult:
    page_number: int
    extracted_text: str
    confidence: float
    is_blank: bool
    detected_page_markers: list[int]


@dataclass(frozen=True)
class SubmissionExtractionResult:
    ocr_text: str
    ocr_confidence: float
    content_hash: str
    page_count: int
    blank_pages: list[int]
    missing_pages: list[int]
    extracted_page_numbers: list[int]
    confidence: float
    page_results: list[SubmissionPageResult]


class AssignmentAnalysisEngine:
    def __init__(self) -> None:
        self._ocr = RapidOCR()

    def extract_submission(self, files: list[Path]) -> SubmissionExtractionResult:
        page_results: list[SubmissionPageResult] = []

        for file_path in files:
            suffix = file_path.suffix.lower()
            if suffix == ".pdf":
                page_results.extend(self._extract_pdf_pages(file_path))
            else:
                page_results.append(self._extract_image_page(file_path, len(page_results) + 1))

        ocr_text = "\n\n".join(
            page.extracted_text.strip() for page in page_results if page.extracted_text.strip()
        ).strip()
        scores = [page.confidence for page in page_results if page.confidence > 0]
        blank_pages = [page.page_number for page in page_results if page.is_blank]
        extracted_page_numbers = [
            marker
            for page in page_results
            for marker in page.detected_page_markers
        ]
        missing_pages = self._detect_missing_pages(extracted_page_numbers)
        ocr_confidence = round(sum(scores) / len(scores), 4) if scores else 0.0
        confidence = self._overall_confidence(
            ocr_confidence=ocr_confidence,
            blank_pages=blank_pages,
            missing_pages=missing_pages,
            has_text=bool(ocr_text),
        )
        normalized = self.normalize_text(ocr_text)
        content_hash = hashlib.sha256(normalized.encode("utf-8")).hexdigest()
        if not normalized:
            content_hash = self._hash_files(files)

        return SubmissionExtractionResult(
            ocr_text=ocr_text,
            ocr_confidence=ocr_confidence,
            content_hash=content_hash,
            page_count=len(page_results),
            blank_pages=blank_pages,
            missing_pages=missing_pages,
            extracted_page_numbers=sorted(set(extracted_page_numbers)),
            confidence=confidence,
            page_results=page_results,
        )

    @staticmethod
    def normalize_text(text: str) -> str:
        collapsed = re.sub(r"\s+", " ", text.lower()).strip()
        return re.sub(r"[^a-z0-9\s]", "", collapsed)

    @classmethod
    def similarity_score(cls, left: str, right: str) -> float:
        left_norm = cls.normalize_text(left)
        right_norm = cls.normalize_text(right)
        if not left_norm or not right_norm:
            return 0.0

        left_counter = Counter(left_norm.split())
        right_counter = Counter(right_norm.split())
        common = set(left_counter) & set(right_counter)
        numerator = sum(left_counter[token] * right_counter[token] for token in common)
        left_magnitude = math.sqrt(sum(value * value for value in left_counter.values()))
        right_magnitude = math.sqrt(sum(value * value for value in right_counter.values()))
        if left_magnitude == 0 or right_magnitude == 0:
            return 0.0
        return round(numerator / (left_magnitude * right_magnitude), 4)

    @staticmethod
    def build_report(
        *,
        page_count: int,
        blank_pages: list[int],
        missing_pages: list[int],
        similarity_score: float,
        duplicate_content: bool,
        confidence: float,
    ) -> str:
        notes = [
            f"Processed {page_count} page(s).",
            f"OCR confidence: {round(confidence * 100)}%.",
        ]
        if blank_pages:
            notes.append(f"Blank page(s) detected: {', '.join(str(item) for item in blank_pages)}.")
        else:
            notes.append("No blank pages detected.")
        if missing_pages:
            notes.append(
                f"Possible missing page numbers: {', '.join(str(item) for item in missing_pages)}."
            )
        else:
            notes.append("No missing page-number gaps detected.")
        notes.append(f"Highest similarity score: {round(similarity_score * 100, 1)}%.")
        if duplicate_content:
            notes.append("Submission is flagged for duplicate or highly similar content.")
        else:
            notes.append("No duplicate-content threshold breach detected.")
        return " ".join(notes)

    def _extract_pdf_pages(self, file_path: Path) -> list[SubmissionPageResult]:
        results: list[SubmissionPageResult] = []
        with pymupdf.open(file_path) as document:
            for index, page in enumerate(document, start=1):
                pixmap = page.get_pixmap(dpi=180)
                image = Image.open(io.BytesIO(pixmap.tobytes("png"))).convert("RGB")
                results.append(self._analyze_image(image, index))
        return results

    def _extract_image_page(self, file_path: Path, page_number: int) -> SubmissionPageResult:
        image = Image.open(file_path).convert("RGB")
        return self._analyze_image(image, page_number)

    def _analyze_image(self, image: Image.Image, page_number: int) -> SubmissionPageResult:
        grayscale = ImageOps.grayscale(image)
        stat = ImageStat.Stat(grayscale)
        mean = stat.mean[0] if stat.mean else 255
        stddev = stat.stddev[0] if stat.stddev else 0
        is_blank = mean > 245 and stddev < 8

        image_array = np.array(image)
        result = self._ocr(image_array)
        txts = tuple(getattr(result, "txts", ()) or ())
        scores = tuple(getattr(result, "scores", ()) or ())
        extracted_text = "\n".join(text.strip() for text in txts if text and text.strip()).strip()
        confidence = round(sum(scores) / len(scores), 4) if scores else 0.0
        detected_page_markers = self._extract_page_markers(extracted_text)

        return SubmissionPageResult(
            page_number=page_number,
            extracted_text=extracted_text,
            confidence=confidence,
            is_blank=is_blank and not extracted_text,
            detected_page_markers=detected_page_markers,
        )

    @staticmethod
    def _extract_page_markers(text: str) -> list[int]:
        snippets = []
        stripped = text.strip()
        if not stripped:
            return []
        snippets.append(stripped[:80])
        if len(stripped) > 80:
            snippets.append(stripped[-80:])

        numbers: list[int] = []
        for snippet in snippets:
            for match in re.finditer(r"(?:page|pg)?\s*(\d{1,3})", snippet, flags=re.IGNORECASE):
                try:
                    value = int(match.group(1))
                except ValueError:
                    continue
                if 0 < value <= 500:
                    numbers.append(value)
        return numbers

    @staticmethod
    def _detect_missing_pages(page_numbers: list[int]) -> list[int]:
        ordered = sorted(set(number for number in page_numbers if number > 0))
        if len(ordered) < 2:
            return []
        missing: list[int] = []
        for previous, current in zip(ordered, ordered[1:]):
            if current - previous > 1:
                missing.extend(range(previous + 1, current))
        return missing

    @staticmethod
    def _overall_confidence(
        *,
        ocr_confidence: float,
        blank_pages: list[int],
        missing_pages: list[int],
        has_text: bool,
    ) -> float:
        baseline = ocr_confidence if has_text else 0.2
        penalty = min(0.4, len(blank_pages) * 0.1 + len(missing_pages) * 0.05)
        return max(0.0, round(min(1.0, baseline) - penalty, 4))

    @staticmethod
    def _hash_files(files: list[Path]) -> str:
        digest = hashlib.sha256()
        for file_path in files:
            digest.update(file_path.read_bytes())
        return digest.hexdigest()
