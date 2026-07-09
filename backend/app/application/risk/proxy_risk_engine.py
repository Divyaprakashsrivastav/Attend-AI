"""Heuristic proxy-risk scoring engine for attendance submissions."""

from __future__ import annotations

from dataclasses import dataclass, field
from datetime import datetime
from typing import Any
from uuid import UUID

from app.core.utils import as_utc
from app.infrastructure.database.attendance_enums import ProxyRiskStatus


@dataclass(frozen=True)
class ProxyRiskFactor:
    code: str
    reason: str
    impact: int


@dataclass(frozen=True)
class ProxyRiskContext:
    attendance_id: UUID
    student_id: UUID
    session_id: UUID
    joined_at: datetime
    session_started_at: datetime | None
    device_fingerprint: str | None = None
    browser: str | None = None
    operating_system: str | None = None
    user_agent: str | None = None
    ip_address: str | None = None
    gps_latitude: float | None = None
    gps_longitude: float | None = None
    previous_attendance_count: int = 0
    recent_attendance_count: int = 0
    average_join_offset_seconds: float | None = None
    known_device_fingerprints: list[str] = field(default_factory=list)
    known_browsers: list[str] = field(default_factory=list)
    known_operating_systems: list[str] = field(default_factory=list)
    previous_ip_addresses: list[str] = field(default_factory=list)
    multiple_devices: bool = False


@dataclass(frozen=True)
class ProxyRiskAssessment:
    risk_score: int
    confidence: int
    status: ProxyRiskStatus
    reason: str
    examples: list[str]
    factors: list[ProxyRiskFactor]
    signal_snapshot: dict[str, Any]


class ProxyRiskEngine:
    """Generate a proxy-risk score from attendance submission signals."""

    VERSION = "risk-engine-v1"

    def evaluate(self, context: ProxyRiskContext) -> ProxyRiskAssessment:
        score = 6
        factors: list[ProxyRiskFactor] = []

        def add(code: str, reason: str, impact: int) -> None:
            nonlocal score
            factors.append(ProxyRiskFactor(code=code, reason=reason, impact=impact))
            score += impact

        normalized_fp = (context.device_fingerprint or "").strip().lower()
        known_fps = {item.strip().lower() for item in context.known_device_fingerprints if item}
        normalized_browser = (context.browser or "").strip()
        normalized_os = (context.operating_system or "").strip()
        known_browsers = {item.strip() for item in context.known_browsers if item}
        known_os = {item.strip() for item in context.known_operating_systems if item}
        known_ips = {item.strip() for item in context.previous_ip_addresses if item}

        if normalized_fp:
            if known_fps and normalized_fp not in known_fps:
                add("new_device", "Joined from new device", 20)
            elif not known_fps:
                add("first_device", "No prior device history", 8)
            else:
                score -= 4
        else:
            add("missing_device", "Device fingerprint unavailable", 8)

        if normalized_browser:
            if normalized_browser.startswith("Unknown"):
                add("unknown_browser", "Unknown browser", 12)
            elif known_browsers and normalized_browser not in known_browsers:
                add("new_browser", "Joined from new browser", 10)
        else:
            add("missing_browser", "Browser signal unavailable", 4)

        if normalized_os:
            if normalized_os.startswith("Unknown"):
                add("unknown_os", "Unknown operating system", 10)
            elif known_os and normalized_os not in known_os:
                add("new_os", "Joined from unfamiliar operating system", 8)
        else:
            add("missing_os", "Operating system unavailable", 4)

        if context.ip_address:
            if known_ips and context.ip_address not in known_ips:
                add("new_ip", "Joined from new IP address", 10)
        else:
            add("missing_ip", "IP address unavailable", 6)

        if context.multiple_devices:
            add("multiple_devices", "Multiple devices registered", 10)

        join_offset = 0
        if context.session_started_at is not None:
            join_offset = int(
                (as_utc(context.joined_at) - as_utc(context.session_started_at)).total_seconds()
            )

        if context.average_join_offset_seconds is not None:
            deviation = abs(join_offset - int(context.average_join_offset_seconds))
            if deviation >= 900:
                add("timing_very_unusual", "Unusual timing compared with prior attendance", 16)
            elif deviation >= 600:
                add("timing_unusual", "Join timing differs from usual pattern", 10)
            elif context.previous_attendance_count >= 5:
                score -= 5
        elif context.previous_attendance_count == 0:
            add("no_history", "No previous attendance history", 10)

        if context.recent_attendance_count <= 1 and context.previous_attendance_count >= 3:
            add("low_frequency", "Attendance frequency dropped recently", 8)

        if context.gps_latitude is None or context.gps_longitude is None:
            score += 0

        score = max(0, min(100, score))

        confidence = 52
        if normalized_fp:
            confidence += 10
        if normalized_browser:
            confidence += 8
        if normalized_os:
            confidence += 8
        if context.ip_address:
            confidence += 6
        if context.previous_attendance_count > 0:
            confidence += 10
        if context.average_join_offset_seconds is not None:
            confidence += 6
        if context.gps_latitude is not None and context.gps_longitude is not None:
            confidence += 4
        confidence = max(40, min(99, confidence))

        status = self._status_for_score(score)
        ordered = sorted(factors, key=lambda item: item.impact, reverse=True)
        reason = (
            ordered[0].reason
            if ordered
            else "Pattern matches known attendance behaviour"
        )
        examples = [factor.reason for factor in ordered[:4]]

        snapshot = {
            "engine_version": self.VERSION,
            "inputs": {
                "device_fingerprint": context.device_fingerprint,
                "browser": context.browser,
                "operating_system": context.operating_system,
                "ip_address": context.ip_address,
                "gps": {
                    "latitude": context.gps_latitude,
                    "longitude": context.gps_longitude,
                }
                if context.gps_latitude is not None and context.gps_longitude is not None
                else None,
                "join_offset_seconds": join_offset,
            },
            "history": {
                "previous_attendance_count": context.previous_attendance_count,
                "recent_attendance_count": context.recent_attendance_count,
                "average_join_offset_seconds": context.average_join_offset_seconds,
                "multiple_devices": context.multiple_devices,
            },
            "factors": [
                {"code": factor.code, "reason": factor.reason, "impact": factor.impact}
                for factor in ordered
            ],
            "examples": examples,
        }

        return ProxyRiskAssessment(
            risk_score=score,
            confidence=confidence,
            status=status,
            reason=reason,
            examples=examples,
            factors=ordered,
            signal_snapshot=snapshot,
        )

    @staticmethod
    def _status_for_score(score: int) -> ProxyRiskStatus:
        if score >= 75:
            return ProxyRiskStatus.CRITICAL
        if score >= 50:
            return ProxyRiskStatus.HIGH
        if score >= 25:
            return ProxyRiskStatus.MEDIUM
        return ProxyRiskStatus.LOW
