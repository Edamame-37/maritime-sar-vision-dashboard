from __future__ import annotations

from backend.config import build_runtime_config, find_core_root


def test_runtime_config_uses_selected_frozen_model() -> None:
    core_root = find_core_root()
    config = build_runtime_config(
        mode="adaptive",
        confidence=0.3,
        imgsz=640,
        device="cpu",
        temporal_enabled=True,
    )

    assert core_root.name == "maritime-sar-vision"
    assert config.model.weights.is_file()
    assert config.model.weights.parent.name == "yolo11n-seadronessee"
    assert config.inference.mode == "adaptive"
    assert config.tracking.enabled is True
    assert config.temporal.enabled is True
