from __future__ import annotations

import os
from dataclasses import replace
from pathlib import Path

from maritime_sar.config import AppConfig, load_config


class DashboardConfigError(RuntimeError):
    """Raised when the dashboard cannot resolve its local runtime."""


MAX_FRAME_BYTES = 8 * 1024 * 1024


def dashboard_root() -> Path:
    return Path(__file__).resolve().parents[1]


def find_core_root() -> Path:
    candidates: list[Path] = []
    configured = os.environ.get("MARITIME_SAR_ROOT")
    if configured:
        candidates.append(Path(configured))
    candidates.append(dashboard_root().parent / "maritime-sar-vision")
    for candidate in candidates:
        if (candidate / "configs/selected_model.yaml").is_file() and (
            candidate / "src/maritime_sar"
        ).is_dir():
            return candidate.resolve()
    raise DashboardConfigError(
        "Core project not found. Set MARITIME_SAR_ROOT or place this dashboard beside "
        "maritime-sar-vision."
    )


def dist_root() -> Path:
    return dashboard_root() / "dist"


def build_runtime_config(
    *,
    mode: str,
    confidence: float,
    imgsz: int,
    device: str,
    temporal_enabled: bool,
) -> AppConfig:
    core_root = find_core_root()
    config = load_config(core_root / "configs/selected_model.yaml")
    model = replace(
        config.model,
        weights=(core_root / config.model.weights).resolve(),
        device=device,
        imgsz=imgsz,
        tile_imgsz=imgsz,
        decision_conf=confidence,
    )
    return replace(
        config,
        model=model,
        inference=replace(config.inference, mode=mode),
        tracking=replace(config.tracking, enabled=True),
        temporal=replace(config.temporal, enabled=temporal_enabled),
    )
