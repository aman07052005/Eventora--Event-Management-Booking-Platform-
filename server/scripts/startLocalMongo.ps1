$ErrorActionPreference = 'Stop'
$repoRoot = Split-Path -Parent (Split-Path -Parent $PSScriptRoot)
$mongoExe = 'C:\Program Files\MongoDB\Server\8.2\bin\mongod.exe'
$localRoot = Join-Path $repoRoot '.local'
$dataPath = Join-Path $localRoot 'eventora-mongo-data'
$logPath = Join-Path $localRoot 'eventora-mongo.log'
$pidPath = Join-Path $localRoot 'eventora-mongo.pid'

if (-not (Test-Path -LiteralPath $mongoExe)) { throw 'MongoDB 8.2 mongod.exe was not found at its inspected local path.' }
if (Test-NetConnection -ComputerName 127.0.0.1 -Port 27018 -InformationLevel Quiet) { throw 'Port 27018 is already in use; no process was changed.' }
New-Item -ItemType Directory -Path $dataPath -Force | Out-Null
$mongoArgs = @('--dbpath', $dataPath, '--port', '27018', '--bind_ip', '127.0.0.1', '--auth', '--logpath', $logPath, '--logappend')
$process = Start-Process -FilePath $mongoExe -ArgumentList $mongoArgs -WindowStyle Hidden -PassThru
Set-Content -LiteralPath $pidPath -Value $process.Id -NoNewline

$ready = $false
for ($attempt = 0; $attempt -lt 45; $attempt += 1) {
    Start-Sleep -Seconds 1
    if ($process.HasExited) { throw "The isolated MongoDB process exited. Review $logPath." }
    if (Test-NetConnection -ComputerName 127.0.0.1 -Port 27018 -InformationLevel Quiet) { $ready = $true; break }
}
if (-not $ready) { throw "MongoDB did not become ready on 127.0.0.1:27018. Review $logPath." }
Write-Output 'Isolated MongoDB is listening on 127.0.0.1:27018.'
