# import json

# from fastapi import APIRouter, Query, WebSocket, WebSocketDisconnect

# from app.auth_core import decode_token_safe
# from app.database import SessionLocal
# from app.models import User
# from app.ws_manager import manager

# router = APIRouter(tags=["websocket"])


# @router.websocket("/ws/notifications")
# async def notifications_ws(
#     websocket: WebSocket,
#     token: str | None = Query(None),
# ) -> None:
#     if not token:
#         await websocket.close(code=4401)
#         return
#     payload = decode_token_safe(token)
#     if payload is None or "sub" not in payload:
#         await websocket.close(code=4401)
#         return
#     try:
#         user_id = int(payload["sub"])
#     except (TypeError, ValueError):
#         await websocket.close(code=4401)
#         return

#     db = SessionLocal()
#     try:
#         user = db.get(User, user_id)
#         if user is None:
#             await websocket.close(code=4401)
#             return
#     finally:
#         db.close()

#     await manager.connect(user_id, websocket)
#     try:
#         while True:
#             raw = await websocket.receive_text()
#             try:
#                 data = json.loads(raw)
#             except json.JSONDecodeError:
#                 continue
#             if data.get("type") == "ping":
#                 await websocket.send_text(json.dumps({"type": "pong"}))
#     except WebSocketDisconnect:
#         pass
#     finally:
#         await manager.disconnect(user_id, websocket)


import json

from fastapi import APIRouter, Query, WebSocket, WebSocketDisconnect

from app.auth_core import decode_token_safe
from app.database import SessionLocal
from app.models import User
from app.ws_manager import manager

router = APIRouter(tags=["websocket"])


@router.websocket("/ws/notifications")
async def notifications_ws(
    websocket: WebSocket,
    token: str | None = Query(None),
) -> None:
    # 🔍 Debug: Print token
    print("WS TOKEN:", token)

    if not token:
        print("❌ No token provided")
        await websocket.close(code=4401)
        return

    # 🔍 Decode token
    payload = decode_token_safe(token)
    print("WS PAYLOAD:", payload)

    if payload is None:
        print("❌ Invalid or expired token")
        await websocket.close(code=4401)
        return

    if "sub" not in payload:
        print("❌ 'sub' not found in token")
        await websocket.close(code=4401)
        return

    try:
        user_id = int(payload["sub"])
        print("✅ USER ID:", user_id)
    except (TypeError, ValueError):
        print("❌ Invalid user_id format")
        await websocket.close(code=4401)
        return

    # 🔍 DB check
    db = SessionLocal()
    try:
        user = db.get(User, user_id)
        print("DB USER:", user)

        if user is None:
            print("❌ User not found in DB")
            await websocket.close(code=4401)
            return
    finally:
        db.close()

    # ✅ Accept connection AFTER all validations
    await manager.connect(user_id, websocket)
    print("✅ WebSocket connected for user:", user_id)

    try:
        while True:
            raw = await websocket.receive_text()

            try:
                data = json.loads(raw)
            except json.JSONDecodeError:
                print("⚠️ Invalid JSON received")
                continue

            # Handle ping-pong
            if data.get("type") == "ping":
                await websocket.send_text(json.dumps({"type": "pong"}))

    except WebSocketDisconnect:
        print("🔌 WebSocket disconnected:", user_id)

    finally:
        await manager.disconnect(user_id, websocket)
        print("❎ Cleaned up connection for user:", user_id)