from __future__ import annotations

import asyncio
import json
from typing import Any

from fastapi import WebSocket
from starlette.websockets import WebSocketState


class ConnectionManager:
    def __init__(self) -> None:
        self._user_sockets: dict[int, list[WebSocket]] = {}
        self._lock = asyncio.Lock()

    async def connect(self, user_id: int, websocket: WebSocket) -> None:
        await websocket.accept()
        async with self._lock:
            self._user_sockets.setdefault(user_id, []).append(websocket)

    async def disconnect(self, user_id: int, websocket: WebSocket) -> None:
        async with self._lock:
            conns = self._user_sockets.get(user_id, [])
            if websocket in conns:
                conns.remove(websocket)
            if not conns and user_id in self._user_sockets:
                del self._user_sockets[user_id]

    async def broadcast_user(self, user_id: int, message: dict[str, Any]) -> None:
        async with self._lock:
            sockets = list(self._user_sockets.get(user_id, []))
        dead: list[tuple[int, WebSocket]] = []
        text = json.dumps(message, default=str)
        for ws in sockets:
            try:
                if ws.client_state == WebSocketState.CONNECTED:
                    await ws.send_text(text)
            except Exception:
                dead.append((user_id, ws))
        for uid, ws in dead:
            await self.disconnect(uid, ws)


manager = ConnectionManager()
