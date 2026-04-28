$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$pidFile = Join-Path $root ".server-3010.pid"
$ts = Get-Date -Format "yyyyMMdd-HHmmss"
$outLog = Join-Path $root ("server-3010-" + $ts + ".out.log")
$errLog = Join-Path $root ("server-3010-" + $ts + ".err.log")

function Stop-ExistingServer {
  if (Test-Path $pidFile) {
    $savedPid = (Get-Content -LiteralPath $pidFile -ErrorAction SilentlyContinue | Select-Object -First 1)
    if ($savedPid -and $savedPid -match "^\d+$") {
      try {
        taskkill /PID $savedPid /F | Out-Null
      } catch {
      }
    }
    Remove-Item -LiteralPath $pidFile -Force -ErrorAction SilentlyContinue
  }

  $pids = netstat -ano |
    Select-String ":3010" |
    ForEach-Object { ($_ -split "\s+")[-1] } |
    Where-Object { $_ -match "^\d+$" } |
    Sort-Object -Unique

  foreach ($targetPid in $pids) {
    try {
      taskkill /PID $targetPid /F | Out-Null
    } catch {
    }
  }
}

Set-Location $root
Stop-ExistingServer

Write-Host "Building latest code..."
npm.cmd run build | Out-Host

Write-Host "Starting server on :3010 ..."
$proc = Start-Process -FilePath "npm.cmd" `
  -ArgumentList "run", "start", "--", "-p", "3010" `
  -WorkingDirectory $root `
  -RedirectStandardOutput $outLog `
  -RedirectStandardError $errLog `
  -WindowStyle Hidden `
  -PassThru

$proc.Id | Out-File -LiteralPath $pidFile -Encoding ascii -Force

Start-Sleep -Seconds 2
$listening = netstat -ano | Select-String "LISTENING" | Select-String ":3010"
if (-not $listening) {
  Write-Host "Server failed to listen on 3010."
  Write-Host "Check logs:"
  Write-Host $outLog
  Write-Host $errLog
  exit 1
}

Write-Host "Server is running: http://localhost:3010"
Write-Host ("PID: " + $proc.Id)
Write-Host ("OUT: " + $outLog)
Write-Host ("ERR: " + $errLog)
