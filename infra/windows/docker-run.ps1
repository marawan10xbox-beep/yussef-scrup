# Called by run.ps1 after checking Docker and application ports.
$ErrorActionPreference = 'Stop'
$image = 'youssef-local:demo'
Invoke-YeCommand docker.exe @('build','-t',$image,'-f','infra/docker/demo.Dockerfile','.')
$network = 'ye-preview-' + [Guid]::NewGuid().ToString('N')
Invoke-YeCommand docker.exe @('network','create',$network)
$owned = @()
try {
    foreach ($service in 'mongo','redis') {
        $options = @('run','-d','--rm','--network',$network,'--network-alias',$service,'--name',"ye-preview-$service")
        if ($service -eq 'mongo') {
            $options += @('-v','ye-preview-mongo:/data/db','mongo:8.0','mongod','--bind_ip_all','--replSet','rs0')
        } else {
            $options += @('-v','ye-preview-redis:/data','redis:8-alpine','redis-server','--appendonly','yes','--maxmemory-policy','noeviction')
        }
        $id = docker.exe @options
        if ($LASTEXITCODE -ne 0 -or $id -notmatch '^[a-f0-9]{64}$') { throw "Cannot start $service." }
        $owned += $id
    }
    Invoke-YeCommand docker.exe @('run','--rm','--init','--network',$network,'--name','ye-preview-web',
        '-p','127.0.0.1:3000:3000','-p','127.0.0.1:3001:3001','-p','127.0.0.1:4000:4000',$image)
} finally {
    foreach ($id in $owned) { docker.exe stop $id | Out-Null }
    docker.exe network rm $network | Out-Null
}
