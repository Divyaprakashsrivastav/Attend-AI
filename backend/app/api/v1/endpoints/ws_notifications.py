"""WebSocket endpoint for per-user notifications."""

from __future__ import annotations

from uuid import UUID

import jwt
from fastapi import APIRouter, Query, WebSocket, WebSocketDisconnect, status

from app.core.config import get_settings
from app.core.security import decode_token
from app.infrastructure.database.session import get_session_factory
from app.infrastructure.realtime.notification_hub import notification_hub
from app.infrastructure.repositories.notification_repository import (
    SqlAlchemyNotificationRepository,
)

router = APIRouter(tags=["notification-ws"])


@router.websocket("/ws/notifications")
async def notifications_ws(
    websocket: WebSocket,
    token: str = Query(...),
) -> None:
    settings = get_settings()
    try:
        payload = decode_token(token, settings)
        if payload.get("type") != "access":
            await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
            return
        user_id = UUID(payload["sub"])
    except (jwt.PyJWTError, KeyError, ValueError):
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
        return

    db = get_session_factory()()
    try:
        from app.infrastructure.repositories.auth_repository import SqlAlchemyAuthRepository

        auth_user = SqlAlchemyAuthRepository(db).get_auth_user(user_id)
        if not auth_user:
            await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
            return

        repo = SqlAlchemyNotificationRepository(db)
        snapshot = repo.build_snapshot(user_id)
    except Exception:
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
        return
    finally:
        db.close()

    await notification_hub.connect(user_id, websocket)
    await websocket.send_json(
        {
            "event": "notification.snapshot",
            "unreadCount": snapshot["unreadCount"],
            "items": snapshot["items"],
        }
    )

    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        await notification_hub.disconnect(user_id, websocket)
