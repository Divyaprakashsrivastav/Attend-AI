"""WebSocket connection hub for per-user notifications."""

from __future__ import annotations

import asyncio
import json
from typing import Any
from uuid import UUID

from fastapi import WebSocket


class NotificationConnectionHub:
    def __init__(self) -> None:
        self._connections: dict[UUID, set[WebSocket]] = {}
        self._lock = asyncio.Lock()

    async def connect(self, user_id: UUID, websocket: WebSocket) -> None:
        await websocket.accept()
        async with self._lock:
            self._connections.setdefault(user_id, set()).add(websocket)

    async def disconnect(self, user_id: UUID, websocket: WebSocket) -> None:
        async with self._lock:
            peers = self._connections.get(user_id)
            if not peers:
                return
            peers.discard(websocket)
            if not peers:
                self._connections.pop(user_id, None)

    async def broadcast(self, user_id: UUID, payload: dict[str, Any]) -> None:
        async with self._lock:
            peers = list(self._connections.get(user_id, set()))

        if not peers:
            return

        message = json.dumps(payload, default=str)
        stale: list[WebSocket] = []
        for websocket in peers:
            try:
                await websocket.send_text(message)
            except Exception:
                stale.append(websocket)

        if stale:
            async with self._lock:
                bucket = self._connections.get(user_id)
                if bucket:
                    for websocket in stale:
                        bucket.discard(websocket)


notification_hub = NotificationConnectionHub()
