$ErrorActionPreference = "Stop"

$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$outLog = Join-Path $root "server-3010.out.log"
$errLog = Join-Path $root "server-3010.err.log"

# Kill processes currently listening on 3010
$pids = netstat -ano |
  Select-String ":3010" |
  ForEach-Object { ($_ -split "\s+")[-1] } |
  Where-Object { $_ -match "^\d+$" } |
  Sort-Object -Unique

foreach ($targetPid in $pids) {
  try {
    taskkill /PID $targetPid /F | Out-Null
  } catch {
    # ignore if process already exited
  }
}

if (Test-Path $outLog) { Remove-Item -LiteralPath $outLog -Force }
if (Test-Path $errLog) { Remove-Item -LiteralPath $errLog -Force }

$buildIdPath = Join-Path $root ".next\BUILD_ID"
$runTarget = if (Test-Path $buildIdPath) { "start" } else { "dev" }

# Use cmd.exe redirection to avoid Start-Process PATH dictionary collisions.
$cmd = "npm.cmd run $runTarget -- -p 3010 1> `"$outLog`" 2> `"$errLog`""
Start-Process -FilePath "cmd.exe" `
  -ArgumentList "/c", $cmd `
  -WorkingDirectory $root `
  -WindowStyle Hidden `
  | Out-Null

Start-Sleep -Seconds 2
netstat -ano | Select-String ":3010"
Write-Host ("Server started in '" + $runTarget + "' mode. Open: http://localhost:3010")
