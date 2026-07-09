"""Pluggable face verification service abstractions."""

from __future__ import annotations

from dataclasses import dataclass
from datetime import UTC, datetime
from typing import Protocol

from app.application.services.face_registration_service import compare_face_template
from app.core.exceptions import ValidationError


@dataclass(slots=True)
class FaceVerificationInput:
    provider: str
    face_count: int
    detection_confidence: float | None
    brightness_score: float | None
    face_area_ratio: float | None
    frame_width: int | None
    frame_height: int | None
    captured_at: datetime | None
    bounding_box: dict | None
    image_data_url: str | None
    registered_face_template: dict | None = None


@dataclass(slots=True)
class FaceVerificationResult:
    verified: bool
    status: str
    message: str
    provider: str
    face_count: int
    detection_confidence: float | None
    brightness_score: float | None
    face_area_ratio: float | None
    captured_at: datetime
    metadata: dict


class FaceVerificationProvider(Protocol):
    provider_name: str

    def verify(self, payload: FaceVerificationInput) -> FaceVerificationResult: ...


class MediaPipeFaceVerificationProvider:
    provider_name = "MEDIAPIPE"

    MIN_CONFIDENCE = 0.65
    MIN_BRIGHTNESS = 35.0
    MIN_FACE_AREA_RATIO = 0.08

    def verify(self, payload: FaceVerificationInput) -> FaceVerificationResult:
        captured_at = payload.captured_at or datetime.now(UTC)
        metadata = {
            "frame_width": payload.frame_width,
            "frame_height": payload.frame_height,
            "bounding_box": payload.bounding_box,
        }

        if payload.face_count <= 0:
            return FaceVerificationResult(
                verified=False,
                status="FACE_NOT_FOUND",
                message="Face not found. Please position your face inside the frame.",
                provider=self.provider_name,
                face_count=payload.face_count,
                detection_confidence=payload.detection_confidence,
                brightness_score=payload.brightness_score,
                face_area_ratio=payload.face_area_ratio,
                captured_at=captured_at,
                metadata=metadata,
            )

        if payload.face_count > 1:
            return FaceVerificationResult(
                verified=False,
                status="MULTIPLE_FACES_DETECTED",
                message="Multiple faces detected. Only one face should be visible.",
                provider=self.provider_name,
                face_count=payload.face_count,
                detection_confidence=payload.detection_confidence,
                brightness_score=payload.brightness_score,
                face_area_ratio=payload.face_area_ratio,
                captured_at=captured_at,
                metadata=metadata,
            )

        if (
            payload.brightness_score is not None
            and payload.brightness_score < self.MIN_BRIGHTNESS
        ):
            return FaceVerificationResult(
                verified=False,
                status="LIGHTING_TOO_DARK",
                message="Lighting is too dark. Please move to a brighter area.",
                provider=self.provider_name,
                face_count=payload.face_count,
                detection_confidence=payload.detection_confidence,
                brightness_score=payload.brightness_score,
                face_area_ratio=payload.face_area_ratio,
                captured_at=captured_at,
                metadata=metadata,
            )

        if (
            payload.detection_confidence is None
            or payload.detection_confidence < self.MIN_CONFIDENCE
        ):
            return FaceVerificationResult(
                verified=False,
                status="LOW_CONFIDENCE",
                message="Low confidence detection. Please look directly at the camera and try again.",
                provider=self.provider_name,
                face_count=payload.face_count,
                detection_confidence=payload.detection_confidence,
                brightness_score=payload.brightness_score,
                face_area_ratio=payload.face_area_ratio,
                captured_at=captured_at,
                metadata=metadata,
            )

        if (
            payload.face_area_ratio is None
            or payload.face_area_ratio < self.MIN_FACE_AREA_RATIO
        ):
            return FaceVerificationResult(
                verified=False,
                status="MOVE_CLOSER",
                message="Move closer to the camera so your face fills more of the frame.",
                provider=self.provider_name,
                face_count=payload.face_count,
                detection_confidence=payload.detection_confidence,
                brightness_score=payload.brightness_score,
                face_area_ratio=payload.face_area_ratio,
                captured_at=captured_at,
                metadata=metadata,
            )

        if not payload.registered_face_template:
            raise ValidationError("Face registration required before verification")
        if not payload.image_data_url:
            raise ValidationError("Live face capture is required for verification")

        comparison = compare_face_template(
            payload.registered_face_template,
            payload.image_data_url,
            bounding_box=payload.bounding_box,
        )
        metadata.update(comparison)
        if not comparison["matched"]:
            return FaceVerificationResult(
                verified=False,
                status="FACE_MISMATCH",
                message=(
                    "Live face does not match the registered student profile. "
                    "Please align your face and try again."
                ),
                provider=self.provider_name,
                face_count=payload.face_count,
                detection_confidence=payload.detection_confidence,
                brightness_score=payload.brightness_score,
                face_area_ratio=payload.face_area_ratio,
                captured_at=captured_at,
                metadata=metadata,
            )

        return FaceVerificationResult(
            verified=True,
            status="VERIFICATION_SUCCESS",
            message="Face verification succeeded.",
            provider=self.provider_name,
            face_count=payload.face_count,
            detection_confidence=payload.detection_confidence,
            brightness_score=payload.brightness_score,
            face_area_ratio=payload.face_area_ratio,
            captured_at=captured_at,
            metadata=metadata,
        )


class FaceVerificationService:
    def __init__(self, providers: list[FaceVerificationProvider] | None = None) -> None:
        provider_list = providers or [MediaPipeFaceVerificationProvider()]
        self._providers = {
            provider.provider_name.upper(): provider for provider in provider_list
        }

    def verify(self, payload: FaceVerificationInput) -> FaceVerificationResult:
        provider = self._providers.get(payload.provider.upper())
        if provider is None:
            raise ValidationError("Unsupported face verification provider")
        return provider.verify(payload)
