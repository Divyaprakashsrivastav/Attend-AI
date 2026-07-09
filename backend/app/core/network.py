"""Network helpers for resolving public URLs during local development."""

from __future__ import annotations

import logging
import socket
from urllib.parse import urlparse

logger = logging.getLogger(__name__)

_LOOPBACK_HOSTS = frozenset({"localhost", "127.0.0.1"})


def detect_lan_ip() -> str | None:
    """Return the best-effort LAN IPv4 address for this machine."""
    try:
        with socket.socket(socket.AF_INET, socket.SOCK_DGRAM) as sock:
            sock.connect(("8.8.8.8", 80))
            ip = sock.getsockname()[0]
            if ip and ip not in _LOOPBACK_HOSTS:
                return ip
    except OSError:
        pass

    try:
        for info in socket.getaddrinfo(socket.gethostname(), None, socket.AF_INET):
            ip = info[4][0]
            if ip and not ip.startswith("127."):
                return ip
    except OSError:
        pass

    return None


def resolve_public_app_url(
    raw_url: str | None,
    *,
    environment: str,
    port: int = 3000,
) -> str:
    """
    Resolve the public app base URL used in attendance QR join links.

    Priority:
    1. NEXT_PUBLIC_APP_URL when it points at a non-loopback host
    2. LAN IP auto-detection in non-production environments
    3. localhost with a developer warning
    """
    if raw_url and raw_url.strip():
        normalized = raw_url.strip().rstrip("/")
        parsed = urlparse(normalized)
        host = (parsed.hostname or "").lower()
        scheme = parsed.scheme or "http"
        resolved_port = parsed.port or port

        if host and host not in _LOOPBACK_HOSTS:
            return normalized

        if environment != "production":
            lan_ip = detect_lan_ip()
            if lan_ip:
                resolved = f"{scheme}://{lan_ip}:{resolved_port}"
                logger.warning(
                    "NEXT_PUBLIC_APP_URL uses loopback (%s); QR codes will use LAN IP %s",
                    host or raw_url,
                    resolved,
                )
                return resolved

    if environment != "production":
        lan_ip = detect_lan_ip()
        if lan_ip:
            resolved = f"http://{lan_ip}:{port}"
            logger.info(
                "NEXT_PUBLIC_APP_URL is unset; using detected LAN IP for QR codes: %s",
                resolved,
            )
            return resolved

    logger.warning(
        "Could not resolve a LAN-reachable app URL for QR codes. "
        "Set NEXT_PUBLIC_APP_URL to your laptop IP, e.g. http://192.168.29.105:3000"
    )
    return f"http://localhost:{port}"
