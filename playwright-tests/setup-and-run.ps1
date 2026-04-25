# Setup and Run Playwright Tests - PowerShell Script
# Production-ready E2E testing for AI Virtual HR System

param(
    [Parameter()]
    [ValidateSet("all", "auth", "candidate", "employee", "hr", "admin", "chaos", "chrome", "firefox", "webkit", "headed", "ui", "debug", "report")]
    [string]$TestType = "all",
    
    [switch]$Install,
    [switch]$Setup,
    [switch]$Headed,
    [switch]$Debug,
    [switch]$Report
)

$ErrorActionPreference = "Stop"

Write-Host "========================================" -ForegroundColor Cyan
Write-Host "  AI Virtual HR - Playwright Test Suite" -ForegroundColor Cyan
Write-Host "========================================" -ForegroundColor Cyan
Write-Host ""

# Function to check if servers are running
function Test-Servers {
    Write-Host "Checking if servers are running..." -ForegroundColor Yellow
    
    $backend = $false
    $frontend = $false
    
    try {
        $response = Invoke-RestMethod -Uri "http://localhost:8000/health" -TimeoutSec 5
        if ($response.status -eq "healthy") {
            $backend = $true
            Write-Host "  ✅ Backend: Running on port 8000" -ForegroundColor Green
        }
    } catch {
        Write-Host "  ❌ Backend: Not responding on port 8000" -ForegroundColor Red
    }
    
    try {
        $response = Invoke-WebRequest -Uri "http://localhost:5173/login" -TimeoutSec 5
        if ($response.StatusCode -eq 200) {
            $frontend = $true
            Write-Host "  ✅ Frontend: Running on port 5173" -ForegroundColor Green
        }
    } catch {
        Write-Host "  ❌ Frontend: Not responding on port 5173" -ForegroundColor Red
    }
    
    if (-not $backend -or -not $frontend) {
        Write-Host "" -ForegroundColor Red
        Write-Host "WARNING: One or both servers are not running!" -ForegroundColor Red
        Write-Host "Please start them before running tests:" -ForegroundColor Yellow
        Write-Host "  Backend: cd ../backend && python -m uvicorn app.main:app --port 8000" -ForegroundColor Gray
        Write-Host "  Frontend: cd ../frontend && npm run dev" -ForegroundColor Gray
        Write-Host ""
        
        $continue = Read-Host "Continue anyway? (y/n)"
        if ($continue -ne 'y') {
            exit 1
        }
    }
    
    Write-Host ""
}

# Function to install dependencies
function Install-Dependencies {
    Write-Host "Installing dependencies..." -ForegroundColor Yellow
    
    if (-not (Test-Path "node_modules")) {
        Write-Host "  Installing npm packages..." -ForegroundColor Gray
        npm install
    } else {
        Write-Host "  ✅ Dependencies already installed" -ForegroundColor Green
    }
    
    Write-Host "  Installing Playwright browsers..." -ForegroundColor Gray
    npx playwright install chromium firefox webkit
    
    Write-Host "  ✅ Installation complete!" -ForegroundColor Green
    Write-Host ""
}

# Function to run tests
function Run-Tests {
    param([string]$Type)
    
    Write-Host "Running tests: $Type" -ForegroundColor Cyan
    Write-Host "========================================" -ForegroundColor Cyan
    Write-Host ""
    
    $command = ""
    
    switch ($Type) {
        "all" { $command = "npx playwright test" }
        "auth" { $command = "npx playwright test tests/auth/" }
        "candidate" { $command = "npx playwright test tests/candidate/" }
        "employee" { $command = "npx playwright test tests/employee/" }
        "hr" { $command = "npx playwright test tests/hr/" }
        "admin" { $command = "npx playwright test tests/admin/" }
        "chaos" { $command = "npx playwright test tests/chaos/ --timeout=300000" }
        "chrome" { $command = "npx playwright test --project=chromium" }
        "firefox" { $command = "npx playwright test --project=firefox" }
        "webkit" { $command = "npx playwright test --project=webkit" }
        "headed" { $command = "npx playwright test --headed" }
        "ui" { $command = "npx playwright test --ui" }
        "debug" { $command = "npx playwright test --debug" }
        "report" { 
            Show-Report
            return
        }
    }
    
    if ($Headed) {
        $command += " --headed"
    }
    
    if ($Debug) {
        $command += " --debug"
    }
    
    Write-Host "Executing: $command" -ForegroundColor Gray
    Write-Host ""
    
    Invoke-Expression $command
    
    $exitCode = $LASTEXITCODE
    
    Write-Host ""
    Write-Host "========================================" -ForegroundColor Cyan
    
    if ($exitCode -eq 0) {
        Write-Host "  ✅ All tests passed!" -ForegroundColor Green
    } else {
        Write-Host "  ❌ Some tests failed (Exit code: $exitCode)" -ForegroundColor Red
        Write-Host "  View report: npm run show-report" -ForegroundColor Yellow
    }
    
    Write-Host "========================================" -ForegroundColor Cyan
}

# Function to show report
function Show-Report {
    Write-Host "Opening HTML report..." -ForegroundColor Cyan
    npx playwright show-report
}

# Main execution

# Check servers first
Test-Servers

# Install if requested or if node_modules missing
if ($Install -or $Setup -or -not (Test-Path "node_modules")) {
    Install-Dependencies
}

# Show available commands if no test type specified
if ($TestType -eq "all" -and -not $Install -and -not $Setup) {
    Write-Host "Available test commands:" -ForegroundColor Cyan
    Write-Host "  -TestType all       : Run all tests" -ForegroundColor Gray
    Write-Host "  -TestType auth      : Authentication tests only" -ForegroundColor Gray
    Write-Host "  -TestType candidate : Candidate module tests" -ForegroundColor Gray
    Write-Host "  -TestType employee  : Employee module tests" -ForegroundColor Gray
    Write-Host "  -TestType hr        : HR module tests" -ForegroundColor Gray
    Write-Host "  -TestType admin     : Admin module tests" -ForegroundColor Gray
    Write-Host "  -TestType chaos     : Chaos testing" -ForegroundColor Gray
    Write-Host "  -TestType chrome    : Chrome browser only" -ForegroundColor Gray
    Write-Host "  -TestType firefox   : Firefox browser only" -ForegroundColor Gray
    Write-Host "  -TestType webkit    : WebKit/Safari browser only" -ForegroundColor Gray
    Write-Host "  -TestType headed    : Run with visible browser" -ForegroundColor Gray
    Write-Host "  -TestType ui        : Open UI mode" -ForegroundColor Gray
    Write-Host "  -TestType debug     : Debug mode" -ForegroundColor Gray
    Write-Host "  -TestType report    : Show HTML report" -ForegroundColor Gray
    Write-Host ""
    Write-Host "Switches:" -ForegroundColor Cyan
    Write-Host "  -Install  : Install dependencies" -ForegroundColor Gray
    Write-Host "  -Setup    : Full setup (install + browsers)" -ForegroundColor Gray
    Write-Host "  -Headed   : Run with visible browser" -ForegroundColor Gray
    Write-Host "  -Debug    : Debug mode" -ForegroundColor Gray
    Write-Host ""
    Write-Host "Examples:" -ForegroundColor Cyan
    Write-Host '  .\setup-and-run.ps1 -TestType candidate' -ForegroundColor Yellow
    Write-Host '  .\setup-and-run.ps1 -TestType all -Headed' -ForegroundColor Yellow
    Write-Host '  .\setup-and-run.ps1 -Install' -ForegroundColor Yellow
    Write-Host ""
}

# Run tests
if ($TestType -ne "all" -or $Install -or $Setup) {
    Run-Tests -Type $TestType
}
