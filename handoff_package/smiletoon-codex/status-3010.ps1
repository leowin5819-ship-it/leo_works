$ErrorActionPreference = "SilentlyContinue"

Write-Host "=== Port 3010 ==="
netstat -ano | Select-String ":3010"

Write-Host ""
Write-Host "=== HTTP Check ==="
try {
  $resp = Invoke-WebRequest -Uri "http://localhost:3010/" -UseBasicParsing -TimeoutSec 5
  Write-Host ("Status: " + $resp.StatusCode)
} catch {
  Write-Host ("Error: " + $_.Exception.Message)
}

Write-Host ""
Write-Host "=== Recent Log Tail ==="
$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$outLog = Join-Path $root "server-3010.out.log"
$errLog = Join-Path $root "server-3010.err.log"

if (Test-Path $outLog) {
  Write-Host "[out]"
  Get-Content -LiteralPath $outLog -Tail 20
}
if (Test-Path $errLog) {
  Write-Host "[err]"
  Get-Content -LiteralPath $errLog -Tail 20
}
