from __future__ import annotations

from fastapi.testclient import TestClient

from backend.app import create_app


class _FakeSession:
    def __init__(self, config) -> None:
        self.config = config

    def process(self, frame_bytes, metadata):
        assert frame_bytes == b"jpeg"
        return (
            {
                "type": "result",
                "frame_index": metadata.frame_index,
                "detection_count": 1,
            },
            b"annotated",
        )


def test_websocket_frame_round_trip() -> None:
    app = create_app(session_factory=_FakeSession)
    with TestClient(app) as client, client.websocket_connect("/ws/inference") as socket:
        socket.send_json(
            {
                "type": "configure",
                "source_id": "browser-camera",
                "mode": "full_frame",
                "confidence": 0.25,
                "imgsz": 640,
                "device": "cpu",
                "temporal_enabled": False,
            }
        )
        assert socket.receive_json()["status"] == "loading_model"
        assert socket.receive_json()["status"] == "ready"
        socket.send_json({"type": "frame", "frame_index": 0, "timestamp_s": 0.0})
        socket.send_bytes(b"jpeg")

        result = socket.receive_json()
        annotated = socket.receive_bytes()

    assert result["type"] == "result"
    assert result["detection_count"] == 1
    assert annotated == b"annotated"
