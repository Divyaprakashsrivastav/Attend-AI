"""Background runtime for in-app notification broadcasts."""

from __future__ import annotations

import asyncio
from uuid import UUID

from app.infrastructure.realtime.notification_hub import notification_hub


class NotificationRuntimeManager:
    def __init__(self) -> None:
        self._loop: asyncio.AbstractEventLoop | None = None

    def bind_loop(self, loop: asyncio.AbstractEventLoop) -> None:
        self._loop = loop

    def publish(self, user_id: UUID, payload: dict) -> None:
        loop = self._resolve_loop()
        if loop is None:
            return

        def schedule() -> None:
            asyncio.create_task(notification_hub.broadcast(user_id, payload))

        self._run_on_loop(loop, schedule)

    def publish_many(self, events: list[tuple[UUID, dict]]) -> None:
        loop = self._resolve_loop()
        if loop is None or not events:
            return

        def schedule() -> None:
            for user_id, payload in events:
                asyncio.create_task(notification_hub.broadcast(user_id, payload))

        self._run_on_loop(loop, schedule)

    def _run_on_loop(self, loop: asyncio.AbstractEventLoop, callback) -> None:
        try:
            if asyncio.get_running_loop() is loop:
                callback()
                return
        except RuntimeError:
            pass
        loop.call_soon_threadsafe(callback)

    def _resolve_loop(self) -> asyncio.AbstractEventLoop | None:
        if self._loop is not None:
            return self._loop
        try:
            return asyncio.get_running_loop()
        except RuntimeError:
            return None


notification_runtime = NotificationRuntimeManager()
