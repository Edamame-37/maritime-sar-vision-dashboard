from __future__ import annotations

from fastapi.testclient import TestClient

from backend.app import create_app


def test_health_reports_frozen_model() -> None:
    with TestClient(create_app()) as client:
        response = client.get("/api/health")

    assert response.status_code == 200
    payload = response.json()
    assert payload["status"] == "PASS"
    assert payload["model_available"] is True
    assert payload["training_enabled"] is False
