param(
    [switch]$KillOnly
)

Write-Host "=========================================" -ForegroundColor Cyan
Write-Host " AI Virtual HR - System Startup Script   " -ForegroundColor Cyan
Write-Host "=========================================" -ForegroundColor Cyan
Write-Host ""

function Kill-Port {
    param ([int]$Port)
    $processIds = Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess
    
    if ($processIds) {
        Write-Host "[!] Found process(es) on port $Port (PIDs: $($processIds -join ', ')). Terminating..." -ForegroundColor Yellow
        foreach ($procId in $processIds) {
            Stop-Process -Id $procId -Force -ErrorAction SilentlyContinue
            Write-Host "    -> Killed PID $procId" -ForegroundColor Green
        }
        Start-Sleep -Seconds 1
    } else {
        Write-Host "[+] Port $Port is free." -ForegroundColor Green
    }
}

# 1. Kill lingering processes on ports 8000 (Backend) and 5173 (Frontend)
Write-Host "Cleaning up lingering ports..." -ForegroundColor Cyan
Kill-Port 8000
Kill-Port 5173

if ($KillOnly) {
    Write-Host "Cleanup complete."
    exit
}

# 2. Start Backend Server
Write-Host "Starting Backend on Port 8000..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd backend; if (Test-Path .venv\Scripts\activate.ps1) { .\.venv\Scripts\activate.ps1 }; uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload" -WindowStyle Normal

# 3. Start Frontend Server
Write-Host "Starting Frontend on Port 5173..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd frontend; npm run dev" -WindowStyle Normal

Write-Host ""
Write-Host "=========================================" -ForegroundColor Cyan
Write-Host " Servers are launching in new windows!   " -ForegroundColor Green
Write-Host " Backend: http://localhost:8000          " -ForegroundColor White
Write-Host " Frontend: http://localhost:5173         " -ForegroundColor White
Write-Host "=========================================" -ForegroundColor Cyan
