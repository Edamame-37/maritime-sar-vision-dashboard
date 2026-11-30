from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


class SessionConfig(BaseModel):
    model_config = ConfigDict(extra="forbid")

    type: Literal["configure"] = "configure"
    source_id: str = Field(min_length=1, max_length=128, pattern=r"^[A-Za-z0-9_.-]+$")
    mode: Literal["full_frame", "fixed", "adaptive"] = "full_frame"
    confidence: float = Field(default=0.25, ge=0.05, le=0.95)
    imgsz: Literal[640, 960, 1280] = 640
    device: Literal["auto", "cpu", "cuda:0"] = "auto"
    temporal_enabled: bool = False


class FrameMetadata(BaseModel):
    model_config = ConfigDict(extra="forbid")

    type: Literal["frame"] = "frame"
    frame_index: int = Field(ge=0)
    timestamp_s: float = Field(ge=0.0)
