$ErrorActionPreference = "Stop"

Write-Host "================================="
Write-Host "  GovFlow AI - Repeatable Demo"
Write-Host "================================="
Write-Host "Starting servers in the background..."

# Ensure we are in the root directory
$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
Set-Location $scriptDir

# Start backend and frontend concurrently
$serverJob = Start-Job -ScriptBlock {
    Set-Location $args[0]
    npm run dev
} -ArgumentList $scriptDir

Write-Host "Waiting for servers to initialize (10s)..."
Start-Sleep -Seconds 10

Write-Host "Running E2E Workflow Test..."
Set-Location "$scriptDir\backend"
npx tsx test-e2e.ts

$testResult = $LASTEXITCODE

Write-Host "Cleaning up servers..."
Stop-Job $serverJob
Remove-Job $serverJob

Set-Location $scriptDir

if ($testResult -eq 0) {
    Write-Host "================================="
    Write-Host "  Demo completed successfully! 🚀"
    Write-Host "================================="
} else {
    Write-Host "================================="
    Write-Host "  Demo failed with errors."
    Write-Host "================================="
}

exit $testResult
