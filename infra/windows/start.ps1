# Restart the already initialized native development services on this workstation.
$ErrorActionPreference = 'Stop'
$workspace = (Resolve-Path -LiteralPath (Join-Path $PSScriptRoot '../..')).Path
$mongo = Join-Path $workspace '.local/db/mongod.exe'
$redis = Join-Path $workspace '.local/redis/Redis-8.12.2-Windows-x64-cygwin/redis-server.exe'

function Test-YoussefPort([int]$Port) {
    $client = [System.Net.Sockets.TcpClient]::new()
    try {
        $client.Connect('127.0.0.1', $Port)
        return $true
    } catch {
        return $false
    } finally {
        $client.Dispose()
    }
}

if (-not (Test-Path -LiteralPath $mongo) -or -not (Test-Path -LiteralPath $redis)) {
    throw 'Native runtime missing. Use pnpm infra:up on a Docker host.'
}
if ((Get-FileHash -LiteralPath $mongo).Hash -ne '5DBBE39532F8B6D7B97159B918C283AB0DDB86F09A2C836B10BAB2B01FFF7DA0' -or
    (Get-FileHash -LiteralPath $redis).Hash -ne 'CA3FA1E13C666A223654121B842802EB229C666B11B71DA1D4807DE465438EC1') {
    throw 'Unexpected local executable. Check the installed runtime.'
}
if (-not (Test-YoussefPort 27017)) {
    Start-Process -WindowStyle Hidden -FilePath $mongo -WorkingDirectory $workspace -ArgumentList '--replSet rs0 --bind_ip 127.0.0.1 --port 27017 --dbpath .local/db --logpath .local/db.log --wiredTigerCacheSizeGB 0.3'
}
if (-not (Test-YoussefPort 6379)) {
    Start-Process -WindowStyle Hidden -FilePath $redis -WorkingDirectory (Split-Path -Parent $redis) -ArgumentList '--bind 127.0.0.1 --port 6379 --appendonly yes --maxmemory-policy noeviction'
}
for ($attempt = 0; $attempt -lt 30; $attempt++) {
    if ((Test-YoussefPort 27017) -and (Test-YoussefPort 6379)) {
        Write-Output 'Local ports 27017 and 6379 are listening. Check /v1/health after API startup.'
        return
    }
    Start-Sleep -Seconds 1
}
throw 'Local services did not start. Review .local/db.log and port availability.'
