$ErrorActionPreference = 'Stop'
$dashboardRoot = $PSScriptRoot
$coreRoot = (Resolve-Path (Join-Path $dashboardRoot '..\maritime-sar-vision')).Path
$python = Join-Path $coreRoot '.venv\Scripts\python.exe'
$index = Join-Path $dashboardRoot 'dist\index.html'
if (-not (Test-Path -LiteralPath $python)) {
    throw "Core virtual environment not found: $python"
}

Push-Location $dashboardRoot
try {
    if (-not (Test-Path -LiteralPath $index)) {
        npm run build
    }
    $logDirectory = Join-Path $dashboardRoot 'logs'
    New-Item -ItemType Directory -Force -Path $logDirectory | Out-Null
    $server = Start-Process -FilePath $python `
        -ArgumentList @('-m', 'uvicorn', 'backend.app:app', '--host', '127.0.0.1', '--port', '8000') `
        -WorkingDirectory $dashboardRoot `
        -RedirectStandardOutput (Join-Path $logDirectory 'server.out.log') `
        -RedirectStandardError (Join-Path $logDirectory 'server.err.log') `
        -WindowStyle Hidden `
        -PassThru
    try {
        $ready = $false
        for ($attempt = 0; $attempt -lt 40; $attempt++) {
            try {
                $response = Invoke-WebRequest -Uri 'http://127.0.0.1:8000/api/health' -UseBasicParsing
                if ($response.StatusCode -eq 200) {
                    $ready = $true
                    break
                }
            } catch {
                Start-Sleep -Milliseconds 250
            }
        }
        if (-not $ready) {
            throw 'Dashboard backend did not become ready. Check logs/server.err.log.'
        }
        Write-Host 'Dashboard ready at http://127.0.0.1:8000'
        Start-Process 'http://127.0.0.1:8000'
        Wait-Process -Id $server.Id
    } finally {
        if (-not $server.HasExited) {
            Stop-Process -Id $server.Id
        }
    }
} finally {
    Pop-Location
}
