# Maritime SAR Vision Dashboard

Local React dashboard for the frozen pretrained YOLO pipeline in the sibling
`maritime-sar-vision` repository. It supports browser camera input and local video playback with
frame-by-frame backend inference.

The system detects `person_in_water_candidate` objects. It does not determine drowning, medical
condition, or whether an emergency has occurred.

## Setup

Prerequisites:

- `C:\my-project\maritime-sar-vision` with its Python 3.11 `.venv` and validated model weights.
- Node.js and npm.

```powershell
cd C:\my-project\maritime-sar-vision-dashboard
.\setup_dashboard.ps1
```

## Run

```powershell
.\run_dashboard.ps1
```

The launcher builds React when needed, starts the local FastAPI server, opens
`http://127.0.0.1:8000`, and keeps running until the server process stops. Server logs are written
under ignored `logs/`.

## Development

Terminal 1:

```powershell
C:\my-project\maritime-sar-vision\.venv\Scripts\python.exe -m uvicorn `
  backend.app:app --host 127.0.0.1 --port 8000
```

Terminal 2:

```powershell
npm run dev
```

Vite proxies `/api` and `/ws` to the backend.

## Behavior

- Camera frames come from `getUserMedia` and remain local.
- Imported video stays in the browser; the original file is not uploaded.
- Only the latest captured JPEG is sent to the localhost backend after the prior result returns.
- The selected frozen YOLO11n SeaDronesSee checkpoint is loaded once per WebSocket session.
- Full-frame, fixed tiling, adaptive tiling, ByteTrack, and temporal state use the core package.
- Browser frame streaming is intended for demonstration, not frame-exact research evaluation.

## Validation status

Validated locally on 2026-11-30:

- React lint, component/protocol tests, and production build passed.
- FastAPI lint and four backend tests passed.
- `/api/health`, `/api/runtime`, and the production SPA returned successful responses.
- One real MOBDrone frame and one camera-0 frame completed the WebSocket inference path and
  returned decodable annotated images.
- No training or fine-tuning was performed.

Interactive browser visual QA was not available in the implementation environment. Run the
manual checklist in `C:\my-project\maritime-sar-vision\docs\WEB_DASHBOARD_RUNBOOK.md` on the
target browser before operational demonstration.
