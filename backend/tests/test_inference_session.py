from __future__ import annotations

import cv2
import numpy as np
from maritime_sar.schemas import Detection, FrameResult, InferenceTiming

from backend.inference_session import InferenceSession
from backend.schemas import FrameMetadata, SessionConfig


class _FakeEngine:
    def __init__(self, _config) -> None:
        pass

    def process_frame(self, packet) -> FrameResult:
        return FrameResult(
            video_id=packet.video_id,
            frame_index=packet.frame_index,
            timestamp_s=packet.timestamp_s,
            detections=(
                Detection(
                    (5.0, 5.0, 20.0, 20.0),
                    0,
                    "person_in_water_candidate",
                    0.8,
                    "full_frame",
                ),
            ),
            tracks=(),
            timing=InferenceTiming(total_ms=2.0),
            scan_mode="full_frame",
            tile_count=0,
            forward_calls=1,
            input_images=1,
        )


def test_session_decodes_processes_and_encodes_frame() -> None:
    session = InferenceSession(
        SessionConfig(source_id="fixture", device="cpu"),
        engine_factory=_FakeEngine,
    )
    success, encoded = cv2.imencode(".jpg", np.zeros((40, 60, 3), dtype=np.uint8))
    assert success

    stats, annotated = session.process(
        encoded.tobytes(),
        FrameMetadata(frame_index=3, timestamp_s=0.1),
    )

    decoded = cv2.imdecode(np.frombuffer(annotated, dtype=np.uint8), cv2.IMREAD_COLOR)
    assert stats["frame_index"] == 3
    assert stats["detection_count"] == 1
    assert stats["scan_mode"] == "full_frame"
    assert decoded is not None
    assert np.count_nonzero(decoded) > 0
