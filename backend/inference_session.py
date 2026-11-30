from __future__ import annotations

from collections.abc import Callable
from time import perf_counter
from typing import Any

import cv2
import numpy as np
from maritime_sar.schemas import FramePacket
from maritime_sar.vision.pipeline import InferenceEngine
from maritime_sar.visualization import render_frame

from backend.config import build_runtime_config
from backend.schemas import FrameMetadata, SessionConfig


class FrameProcessingError(RuntimeError):
    """Raised when an incoming browser frame is invalid or cannot be processed."""


class InferenceSession:
    def __init__(
        self,
        session_config: SessionConfig,
        *,
        engine_factory: Callable[[Any], Any] = InferenceEngine,
    ) -> None:
        self.session_config = session_config
        self.runtime_config = build_runtime_config(
            mode=session_config.mode,
            confidence=session_config.confidence,
            imgsz=session_config.imgsz,
            device=session_config.device,
            temporal_enabled=session_config.temporal_enabled,
        )
        self.engine = engine_factory(self.runtime_config)

    def process(
        self,
        jpeg_bytes: bytes,
        metadata: FrameMetadata,
    ) -> tuple[dict[str, object], bytes]:
        encoded = np.frombuffer(jpeg_bytes, dtype=np.uint8)
        frame = cv2.imdecode(encoded, cv2.IMREAD_COLOR)
        if frame is None or frame.size == 0:
            raise FrameProcessingError("Incoming payload is not a decodable JPEG frame")
        start = perf_counter()
        result = self.engine.process_frame(
            FramePacket(
                video_id=self.session_config.source_id,
                frame_index=metadata.frame_index,
                timestamp_s=metadata.timestamp_s,
                image=frame,
            )
        )
        rendered = render_frame(
            frame,
            result.detections,
            result.tracks,
            decision_confidence=self.runtime_config.model.decision_conf,
        )
        success, output = cv2.imencode(".jpg", rendered, [cv2.IMWRITE_JPEG_QUALITY, 88])
        if not success:
            raise FrameProcessingError("Unable to encode annotated JPEG frame")
        elapsed_s = perf_counter() - start
        decision_count = sum(
            detection.confidence >= self.runtime_config.model.decision_conf
            for detection in result.detections
        )
        confirmed_count = sum(track.status == "confirmed" for track in result.tracks)
        response = {
            "type": "result",
            "frame_index": result.frame_index,
            "timestamp_s": result.timestamp_s,
            "detection_count": decision_count,
            "raw_detection_count": len(result.detections),
            "confirmed_track_count": confirmed_count,
            "track_count": len(result.tracks),
            "processing_fps": 1.0 / elapsed_s if elapsed_s > 0 else None,
            "latency_ms": elapsed_s * 1000.0,
            "model_latency_ms": result.timing.total_ms,
            "scan_mode": result.scan_mode,
            "tile_count": result.tile_count,
            "forward_calls": result.forward_calls,
        }
        return response, output.tobytes()
