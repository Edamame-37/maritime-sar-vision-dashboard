$ErrorActionPreference = 'Stop'
$dashboardRoot = $PSScriptRoot
$coreRoot = (Resolve-Path (Join-Path $dashboardRoot '..\maritime-sar-vision')).Path
$python = Join-Path $coreRoot '.venv\Scripts\python.exe'
if (-not (Test-Path -LiteralPath $python)) {
    throw "Core virtual environment not found: $python"
}

Push-Location $dashboardRoot
try {
    npm install
    Push-Location (Join-Path $dashboardRoot 'backend')
    try {
        & $python -m pip install -r requirements.txt
    } finally {
        Pop-Location
    }
    npm run lint
    npm run test
    npm run build
} finally {
    Pop-Location
}
