"""WebSocket endpoint for live attendance sessions."""

from uuid import UUID

import jwt
from fastapi import APIRouter, Query, WebSocket, WebSocketDisconnect, status

from app.application.services.attendance_service import AttendanceService
from app.core.config import get_settings
from app.core.security import decode_token
from app.infrastructure.database.session import get_session_factory
from app.infrastructure.realtime.session_hub import session_hub
from app.infrastructure.repositories.attendance_repository import SqlAlchemyAttendanceRepository

router = APIRouter(tags=["attendance-ws"])


@router.websocket("/ws/attendance/session/{session_id}")
async def attendance_session_ws(
    websocket: WebSocket,
    session_id: UUID,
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
        repo = SqlAlchemyAttendanceRepository(db)
        service = AttendanceService(repo)
        from app.infrastructure.repositories.auth_repository import SqlAlchemyAuthRepository

        auth_user = SqlAlchemyAuthRepository(db).get_auth_user(user_id)
        if not auth_user:
            await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
            return

        session = service.get_session_for_viewer(auth_user, session_id)
        snapshot = repo.build_live_snapshot(session.id, settings)
    except Exception:
        await websocket.close(code=status.WS_1008_POLICY_VIOLATION)
        return
    finally:
        db.close()

    await session_hub.connect(session_id, websocket)
    if snapshot:
        await websocket.send_json(snapshot)

    try:
        while True:
            await websocket.receive_text()
    except WebSocketDisconnect:
        await session_hub.disconnect(session_id, websocket)
