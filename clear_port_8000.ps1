# PowerShell Script to Clear Port 8000
# Run this as Administrator if you see "Access Denied" errors.

$port = 8000
$process = Get-NetTCPConnection -LocalPort $port -ErrorAction SilentlyContinue | Select-Object -ExpandProperty OwningProcess -First 1

if ($process) {
    Write-Host "Found process $process on port $port. Attempting to kill..." -ForegroundColor Cyan
    try {
        Stop-Process -Id $process -Force
        Write-Host "Successfully cleared port $port." -ForegroundColor Green
    } catch {
        Write-Host "Failed to kill process $process. Please run this script as Administrator." -ForegroundColor Red
    }
} else {
    Write-Host "Port $port is already free." -ForegroundColor Yellow
}
