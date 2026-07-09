"""Background runtime for active attendance sessions."""

from __future__ import annotations

import asyncio
from dataclasses import dataclass
from uuid import UUID

from app.core.config import get_settings
from app.infrastructure.database.session import get_session_factory
from app.infrastructure.realtime.session_hub import session_hub
from app.infrastructure.repositories.attendance_repository import SqlAlchemyAttendanceRepository


@dataclass
class SessionRuntime:
    session_id: UUID
    timer_task: asyncio.Task


class SessionRuntimeManager:
    def __init__(self) -> None:
        self._runtimes: dict[UUID, SessionRuntime] = {}
        self._loop: asyncio.AbstractEventLoop | None = None

    def bind_loop(self, loop: asyncio.AbstractEventLoop) -> None:
        """Attach the ASGI event loop so sync endpoints can schedule background work."""
        self._loop = loop

    def is_running(self, session_id: UUID) -> bool:
        return session_id in self._runtimes

    def start(self, session_id: UUID) -> None:
        if session_id in self._runtimes:
            return

        loop = self._resolve_loop()
        if loop is None:
            return

        def launch() -> None:
            if session_id in self._runtimes:
                return
            timer_task = asyncio.create_task(self._timer_loop(session_id))
            self._runtimes[session_id] = SessionRuntime(
                session_id=session_id,
                timer_task=timer_task,
            )

        self._run_on_loop(loop, launch)

    def stop(self, session_id: UUID) -> None:
        loop = self._resolve_loop()
        if loop is None:
            self._runtimes.pop(session_id, None)
            return

        def cancel() -> None:
            runtime = self._runtimes.pop(session_id, None)
            if not runtime:
                return
            runtime.timer_task.cancel()

        self._run_on_loop(loop, cancel)

    def notify_update(self, session_id: UUID) -> None:
        """Push an immediate snapshot after a student joins (replaces auto-simulation)."""
        loop = self._resolve_loop()
        if loop is None:
            return

        def schedule() -> None:
            asyncio.create_task(self._broadcast_snapshot(session_id))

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

    async def _timer_loop(self, session_id: UUID) -> None:
        try:
            while True:
                await self._broadcast_snapshot(session_id)
                await asyncio.sleep(1)
        except asyncio.CancelledError:
            return

    async def _broadcast_snapshot(self, session_id: UUID) -> None:
        settings = get_settings()
        db = get_session_factory()()
        try:
            repo = SqlAlchemyAttendanceRepository(db)
            snapshot = repo.build_live_snapshot(session_id, settings)
            if snapshot:
                await session_hub.broadcast(session_id, snapshot)
        finally:
            db.close()


session_runtime = SessionRuntimeManager()
