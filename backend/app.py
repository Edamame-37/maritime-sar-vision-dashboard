from __future__ import annotations

import asyncio
import json
from collections.abc import Callable
from typing import Any

import torch
from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from pydantic import ValidationError

from backend.config import MAX_FRAME_BYTES, dist_root, find_core_root
from backend.inference_session import FrameProcessingError, InferenceSession
from backend.schemas import FrameMetadata, SessionConfig


def create_app(
    *,
    session_factory: Callable[[SessionConfig], Any] = InferenceSession,
) -> FastAPI:
    app = FastAPI(title="Maritime SAR Vision Dashboard", version="0.1.0")
    app.state.session_factory = session_factory
    app.add_middleware(
        CORSMiddleware,
        allow_origins=["http://127.0.0.1:5173", "http://localhost:5173"],
        allow_credentials=False,
        allow_methods=["GET"],
        allow_headers=["*"],
    )

    @app.get("/api/health")
    def health() -> dict[str, object]:
        core_root = find_core_root()
        model_path = core_root / "weights/yolo11n-seadronessee/best.pt"
        return {
            "status": "PASS" if model_path.is_file() else "FAIL",
            "model": "YOLO11n SeaDronesSee",
            "model_path": str(model_path),
            "model_available": model_path.is_file(),
            "cuda_available": torch.cuda.is_available(),
            "training_enabled": False,
        }

    @app.get("/api/runtime")
    def runtime() -> dict[str, object]:
        return {
            "modes": ["full_frame", "fixed", "adaptive"],
            "image_sizes": [640, 960, 1280],
            "devices": ["auto", "cpu", "cuda:0"],
            "max_frame_bytes": MAX_FRAME_BYTES,
            "target_label": "person_in_water_candidate",
        }

    @app.websocket("/ws/inference")
    async def inference_socket(websocket: WebSocket) -> None:
        await websocket.accept()
        try:
            raw_config = await websocket.receive_json()
            session_config = SessionConfig.model_validate(raw_config)
            await websocket.send_json({"type": "status", "status": "loading_model"})
            session = await asyncio.to_thread(app.state.session_factory, session_config)
            await websocket.send_json(
                {
                    "type": "status",
                    "status": "ready",
                    "source_id": session_config.source_id,
                }
            )
            pending_metadata: FrameMetadata | None = None
            while True:
                message = await websocket.receive()
                if message["type"] == "websocket.disconnect":
                    break
                text = message.get("text")
                frame_bytes = message.get("bytes")
                if text is not None:
                    pending_metadata = FrameMetadata.model_validate(json.loads(text))
                    continue
                if frame_bytes is None:
                    continue
                if pending_metadata is None:
                    await websocket.send_json(
                        {"type": "error", "message": "Frame metadata must precede binary data"}
                    )
                    continue
                if len(frame_bytes) > MAX_FRAME_BYTES:
                    await websocket.send_json(
                        {"type": "error", "message": "Frame exceeds maximum payload size"}
                    )
                    pending_metadata = None
                    continue
                result, annotated = await asyncio.to_thread(
                    session.process,
                    frame_bytes,
                    pending_metadata,
                )
                await websocket.send_json(result)
                await websocket.send_bytes(annotated)
                pending_metadata = None
        except WebSocketDisconnect:
            return
        except (ValidationError, json.JSONDecodeError, FrameProcessingError, ValueError) as exc:
            await websocket.send_json({"type": "error", "message": str(exc)})
            await websocket.close(code=1003)
        except Exception as exc:
            await websocket.send_json({"type": "error", "message": str(exc)})
            await websocket.close(code=1011)

    frontend = dist_root()
    if frontend.is_dir():
        app.mount("/", StaticFiles(directory=frontend, html=True), name="frontend")
    return app


app = create_app()
