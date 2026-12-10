param(
    [switch]$Start,
    [switch]$Stop,
    [string]$WifiAddress,
    [ValidateSet('demo','prepilot')][string]$Environment
)

$ErrorActionPreference = 'Stop'
$portalRoot = Split-Path $PSScriptRoot -Parent
$runtime = Join-Path $portalRoot '.runtime'
$php = Join-Path $runtime 'php\php.exe'
$pidFile = Join-Path $runtime 'office-review-http.pid'
$port = 8002

if ($Start -and $Stop) { throw 'Pilih -Start atau -Stop.' }

if ($Stop) {
    & node (Join-Path $PSScriptRoot 'local-runtime.mjs') --stop --wifi-only
    if ($LASTEXITCODE) { throw 'Gagal menghentikan listener Wi-Fi.' }
    Write-Output 'Akses web Wi-Fi dihentikan. Preview lokal port 8000 tetap berjalan.'
    exit
}

if (-not $WifiAddress) {
    $wifi = Get-NetIPAddress -InterfaceAlias 'Wi-Fi' -AddressFamily IPv4 |
        Where-Object { $_.AddressState -eq 'Preferred' -and $_.IPAddress -notlike '169.254.*' } |
        Select-Object -First 1
    if (-not $wifi) { throw 'Wi-Fi belum memiliki IPv4. Sambungkan laptop ke Wi-Fi terlebih dahulu.' }
    $WifiAddress = $wifi.IPAddress
}

$parsedAddress = $null
if (-not [System.Net.IPAddress]::TryParse($WifiAddress, [ref]$parsedAddress) -or
    $parsedAddress.AddressFamily -ne [System.Net.Sockets.AddressFamily]::InterNetwork) {
    throw 'Alamat Wi-Fi tidak valid.'
}

$url = "http://${WifiAddress}:${port}/login"
if (-not $Start) {
    $process = if (Test-Path -LiteralPath $pidFile) { Get-Process -Id ([int](Get-Content -LiteralPath $pidFile)) -ErrorAction SilentlyContinue }
    Write-Output "Alamat HP: $url"
    Write-Output "Listener: $(if ($process -and $process.Path -eq $php) { 'berjalan' } else { 'belum berjalan' })"
    exit
}

if (-not (Test-Path -LiteralPath $php)) { throw 'PHP portable tidak tersedia.' }
$portalArgs=@((Join-Path $PSScriptRoot 'local-runtime.mjs'),'--wifi',$WifiAddress)
if($Environment){$portalArgs+=@('--mode',$Environment)}
& node @portalArgs
if($LASTEXITCODE){throw 'Akses Wi-Fi gagal; periksa log lingkungan.'}
