"""Face registration template generation service."""

from __future__ import annotations

import base64
import hashlib
import io
from dataclasses import dataclass
from datetime import UTC, datetime
from typing import Protocol

import numpy as np
from PIL import Image, ImageOps

from app.core.exceptions import ValidationError

EMBEDDING_IMAGE_SIZE = 24
DEFAULT_SIMILARITY_THRESHOLD = 0.82


@dataclass(frozen=True, slots=True)
class FaceRegistrationCapture:
    angle: str
    image_data_url: str
    face_count: int
    detection_confidence: float | None
    captured_at: datetime | None
    bounding_box: dict | None = None


def _decode_image_data_url(image_data_url: str) -> Image.Image:
    if not image_data_url.startswith("data:image/") or "," not in image_data_url:
        raise ValidationError("Invalid face image data")

    try:
        _, encoded = image_data_url.split(",", 1)
        raw = base64.b64decode(encoded)
        image = Image.open(io.BytesIO(raw))
        image.load()
    except Exception as exc:  # pragma: no cover - defensive decode guard
        raise ValidationError("Unable to decode face image data") from exc

    return ImageOps.exif_transpose(image).convert("RGB")


def _normalized_box(bounds: dict | None, width: int, height: int) -> tuple[int, int, int, int]:
    if not bounds:
        inset_x = int(width * 0.12)
        inset_y = int(height * 0.12)
        return inset_x, inset_y, max(width - inset_x, inset_x + 1), max(height - inset_y, inset_y + 1)

    x = max(0.0, float(bounds.get("x", 0.0)))
    y = max(0.0, float(bounds.get("y", 0.0)))
    box_width = max(1.0, float(bounds.get("width", 1.0)))
    box_height = max(1.0, float(bounds.get("height", 1.0)))

    pad_x = box_width * 0.22
    pad_y = box_height * 0.26
    left = max(0, int(round(x - pad_x)))
    top = max(0, int(round(y - pad_y)))
    right = min(width, int(round(x + box_width + pad_x)))
    bottom = min(height, int(round(y + box_height + pad_y)))

    if right <= left or bottom <= top:
        inset_x = int(width * 0.12)
        inset_y = int(height * 0.12)
        return inset_x, inset_y, max(width - inset_x, inset_x + 1), max(height - inset_y, inset_y + 1)

    return left, top, right, bottom


def _vector_to_list(vector: np.ndarray) -> list[float]:
    return [round(float(value), 6) for value in vector.tolist()]


def build_face_embedding(image_data_url: str, *, bounding_box: dict | None = None) -> list[float]:
    image = _decode_image_data_url(image_data_url)
    left, top, right, bottom = _normalized_box(bounding_box, image.width, image.height)
    cropped = image.crop((left, top, right, bottom))
    grayscale = ImageOps.autocontrast(cropped.convert("L"))
    fitted = ImageOps.fit(
        grayscale,
        (EMBEDDING_IMAGE_SIZE, EMBEDDING_IMAGE_SIZE),
        method=Image.Resampling.BILINEAR,
        centering=(0.5, 0.5),
    )

    pixel_array = np.asarray(fitted, dtype=np.float32) / 255.0
    flat = pixel_array.flatten()
    flat = flat - float(flat.mean())
    flat_std = float(flat.std())
    if flat_std > 1e-6:
        flat = flat / flat_std

    horizontal = pixel_array.mean(axis=1)
    vertical = pixel_array.mean(axis=0)
    histogram, _ = np.histogram(pixel_array, bins=16, range=(0.0, 1.0), density=True)

    features = np.concatenate(
        [
            flat.astype(np.float32),
            horizontal.astype(np.float32),
            vertical.astype(np.float32),
            histogram.astype(np.float32),
        ]
    )
    norm = float(np.linalg.norm(features))
    if norm <= 1e-8:
        raise ValidationError("Unable to generate a valid face embedding")

    normalized = features / norm
    return _vector_to_list(normalized)


def compare_face_template(
    template: dict,
    image_data_url: str,
    *,
    bounding_box: dict | None = None,
) -> dict:
    live_embedding = np.asarray(
        build_face_embedding(image_data_url, bounding_box=bounding_box),
        dtype=np.float32,
    )
    threshold = float(template.get("similarity_threshold") or DEFAULT_SIMILARITY_THRESHOLD)

    capture_refs = template.get("captures") or []
    reference_vectors: list[tuple[str, np.ndarray]] = []
    for capture in capture_refs:
        embedding = capture.get("embedding")
        angle = str(capture.get("angle") or "unknown")
        if isinstance(embedding, list) and embedding:
            reference_vectors.append((angle, np.asarray(embedding, dtype=np.float32)))

    average_embedding = template.get("average_embedding")
    if isinstance(average_embedding, list) and average_embedding:
        reference_vectors.append(("average", np.asarray(average_embedding, dtype=np.float32)))

    if not reference_vectors:
        raise ValidationError("Stored face template is outdated. Please register your face again.")

    best_similarity = -1.0
    best_angle = "unknown"
    for angle, reference in reference_vectors:
        denominator = float(np.linalg.norm(reference) * np.linalg.norm(live_embedding))
        if denominator <= 1e-8:
            continue
        similarity = float(np.dot(reference, live_embedding) / denominator)
        if similarity > best_similarity:
            best_similarity = similarity
            best_angle = angle

    if best_similarity < 0:
        raise ValidationError("Unable to compare the live face with the registered template.")

    return {
        "provider": str(template.get("provider") or "UNKNOWN"),
        "similarity_score": round(best_similarity, 4),
        "similarity_threshold": round(threshold, 4),
        "matched": best_similarity >= threshold,
        "matched_reference": best_angle,
    }


class FaceTemplateProvider(Protocol):
    provider_name: str

    def generate(self, captures: list[FaceRegistrationCapture]) -> dict: ...


class PlaceholderFaceTemplateProvider:
    provider_name = "PLACEHOLDER_TEMPLATE_V1"

    def generate(self, captures: list[FaceRegistrationCapture]) -> dict:
        if not captures:
            raise ValidationError("No face captures provided")

        digests: list[dict] = []
        for capture in captures:
            digest = hashlib.sha256(capture.image_data_url.encode("utf-8")).hexdigest()
            digests.append(
                {
                    "angle": capture.angle,
                    "capture_hash": digest,
                    "captured_at": (
                        capture.captured_at.isoformat()
                        if capture.captured_at
                        else datetime.now(UTC).isoformat()
                    ),
                    "detection_confidence": capture.detection_confidence,
                }
            )

        combined = hashlib.sha256(
            "|".join(f"{item['angle']}:{item['capture_hash']}" for item in digests).encode(
                "utf-8"
            )
        ).hexdigest()

        return {
            "provider": self.provider_name,
            "template_hash": combined,
            "capture_count": len(captures),
            "angles": [capture.angle for capture in captures],
            "captures": digests,
            "generated_at": datetime.now(UTC).isoformat(),
        }


class FaceRegistrationService:
    def __init__(self, provider: FaceTemplateProvider | None = None) -> None:
        self._provider = provider or StatisticalFaceTemplateProvider()

    def generate_template(self, captures: list[FaceRegistrationCapture]) -> dict:
        return self._provider.generate(captures)


class StatisticalFaceTemplateProvider:
    provider_name = "IMAGE_EMBEDDING_V2"

    def generate(self, captures: list[FaceRegistrationCapture]) -> dict:
        if not captures:
            raise ValidationError("No face captures provided")

        template_captures: list[dict] = []
        reference_vectors: list[np.ndarray] = []
        for capture in captures:
            embedding = build_face_embedding(
                capture.image_data_url,
                bounding_box=capture.bounding_box,
            )
            template_captures.append(
                {
                    "angle": capture.angle,
                    "captured_at": (
                        capture.captured_at.isoformat()
                        if capture.captured_at
                        else datetime.now(UTC).isoformat()
                    ),
                    "detection_confidence": capture.detection_confidence,
                    "embedding": embedding,
                    "bounding_box": capture.bounding_box,
                }
            )
            reference_vectors.append(np.asarray(embedding, dtype=np.float32))

        mean_vector = np.mean(reference_vectors, axis=0)
        mean_norm = float(np.linalg.norm(mean_vector))
        if mean_norm <= 1e-8:
            raise ValidationError("Unable to generate a valid face template")

        average_embedding = _vector_to_list(mean_vector / mean_norm)

        return {
            "provider": self.provider_name,
            "capture_count": len(captures),
            "angles": [capture.angle for capture in captures],
            "captures": template_captures,
            "average_embedding": average_embedding,
            "similarity_threshold": DEFAULT_SIMILARITY_THRESHOLD,
            "generated_at": datetime.now(UTC).isoformat(),
        }
