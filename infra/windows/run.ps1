param([ValidateSet('auto','native','docker','compose')][string]$Mode='auto')
$ErrorActionPreference = 'Stop'
Set-Location -LiteralPath (Join-Path $PSScriptRoot '../..')
$initialized = (Test-Path -LiteralPath '.local/db/WiredTiger') -and (Test-Path -LiteralPath '.env')
if ($Mode -eq 'auto') {
    $Mode = if ($initialized) { 'native' } else { 'compose' }
}
function Invoke-YeCommand {
    param([string]$File, [string[]]$Arguments)
    & $File @Arguments
    if ($LASTEXITCODE -ne 0) { throw "$File failed (exit $LASTEXITCODE)." }
}
if ($Mode -ne 'native') {
    if (-not (Get-Command docker.exe -ErrorAction SilentlyContinue)) {
        throw 'Docker Engine is unavailable. Install Docker Desktop with Linux containers on a supported host.'
    }
    $endpoint = docker.exe context inspect --format '{{.Endpoints.docker.Host}}'
    if ($LASTEXITCODE -ne 0 -or $endpoint -notlike 'npipe://*' -or
        ($env:DOCKER_HOST -and $env:DOCKER_HOST -notlike 'npipe://*')) {
        throw 'Use a local Windows Docker named pipe, not a remote Docker context.'
    }
    $os = docker.exe info --format '{{.OSType}}'
    if ($LASTEXITCODE -ne 0 -or $os -ne 'linux') { throw 'Start a Linux Docker engine first.' }
}
$busy = [Net.NetworkInformation.IPGlobalProperties]::GetIPGlobalProperties().GetActiveTcpListeners() |
    Where-Object { $_.Port -in 3000,3001,4000 }
if ($busy) {
    if ($Mode -eq 'native' -and (Get-Command node.exe -ErrorAction SilentlyContinue)) {
        node.exe infra/docker/check-demo.cjs --workstation
        if ($LASTEXITCODE -eq 0) {
            Write-Host 'Youssef demo already running. http://localhost:3000/ar | http://localhost:3001/ar'
            exit 0
        }
    }
    throw 'App ports in use. Check http://localhost:3000/ar and stop the previous app task before starting another.'
}
Write-Host "Youssef local demo ($Mode) | http://localhost:3000/ar | http://localhost:3001/ar"
if ($Mode -eq 'compose') {
    Invoke-YeCommand docker.exe @('compose','-f','compose.demo.yml','up','--build','--abort-on-container-exit')
} elseif ($Mode -eq 'docker') {
    & "$PSScriptRoot/docker-run.ps1"
} else {
    if (-not $initialized) { throw 'Existing native demo required. Use run.cmd compose on a clean checkout.' }
    if (-not (Get-Command node.exe -ErrorAction SilentlyContinue)) { throw 'Install Node.js 24.19+ (24 LTS).' }
    Invoke-YeCommand node.exe @('infra/windows/check-local.cjs')
    # VS Code may inject the API's development mode into every task.
    # Next chooses its own mode. The API alone reloads NODE_ENV from .env.
    Remove-Item -LiteralPath Env:NODE_ENV -ErrorAction SilentlyContinue
    # Make the pinned package manager available to Turbo without changing global PATH.
    $bin = (New-Item -ItemType Directory -Path .local/ye-bin -Force).FullName
    if (Get-Command corepack.cmd -ErrorAction SilentlyContinue) {
        Invoke-YeCommand corepack.cmd @('enable','--install-directory',$bin,'pnpm')
        $env:PATH = "$bin;$env:PATH"
    }
    $env:COREPACK_ENABLE_DOWNLOAD_PROMPT = '0'
    $version = pnpm.cmd --version
    if ($LASTEXITCODE -ne 0 -or $version -ne '11.25.0') { throw 'pnpm 11.25.0 required.' }
    Invoke-YeCommand pnpm.cmd @('install','--frozen-lockfile')
    & "$PSScriptRoot/start.ps1"
    Invoke-YeCommand pnpm.cmd @('build')
    Invoke-YeCommand pnpm.cmd @('start')
}
