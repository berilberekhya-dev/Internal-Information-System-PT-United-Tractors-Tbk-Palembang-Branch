param([switch]$Enable,[switch]$Disable,[string]$PortalUrl)
$ErrorActionPreference='Stop'
$configPath=Join-Path $PSScriptRoot '..\.runtime\prepilot-adm\environment.json'
$configPath=[IO.Path]::GetFullPath($configPath)
$workspace=[IO.Path]::GetFullPath((Join-Path $PSScriptRoot '..'))
if (-not $configPath.StartsWith($workspace+[IO.Path]::DirectorySeparatorChar,[StringComparison]::OrdinalIgnoreCase)) { throw 'Invalid configuration path.' }
$settings=Get-Content -LiteralPath $configPath -Raw | ConvertFrom-Json -AsHashtable
if ($settings.DB_DATABASE -ne 'ut_portal_prepilot_adm' -or $settings.APP_ENV -ne 'local') { throw 'Only local prepilot is supported.' }
if ($Disable) { $settings.PORTAL_EMAIL_ENABLED='false' }
else {
    if (-not $PortalUrl) { $PortalUrl=if ($settings.PORTAL_EMAIL_URL) {$settings.PORTAL_EMAIL_URL} elseif ($settings.APP_URL) {$settings.APP_URL} else {'http://127.0.0.1:8000'} }
    Write-Host ('Tautan email akan memakai: '+$PortalUrl)
    $address=[Uri]$PortalUrl
    if ($address.Scheme -notin @('http','https') -or $address.UserInfo -or $address.Query -or $address.Fragment) { throw 'Use a portal base URL without credentials, query or fragment.' }
    Write-Host 'Gunakan App Password Gmail 16 huruf, bukan password login Gmail. Nilai tidak ditampilkan atau dicatat ke log.'
    $passwordInput=Read-Host 'App Password untuk pupalembang2023@gmail.com' -AsSecureString
    $buffer=[Runtime.InteropServices.Marshal]::SecureStringToBSTR($passwordInput)
    try { $appPassword=[Runtime.InteropServices.Marshal]::PtrToStringBSTR($buffer).Replace(' ','') } finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($buffer) }
    if ($appPassword -notmatch '^[a-zA-Z]{16}$') { throw 'App Password harus 16 huruf. Tidak ada konfigurasi diubah.' }
    $settings.PORTAL_GMAIL_APP_PASSWORD=$appPassword
    $settings.PORTAL_EMAIL_URL=$PortalUrl.TrimEnd('/')
    $settings.PORTAL_EMAIL_EMPLOYEE_ID='it_officer.demo'
    $settings.PORTAL_EMAIL_ENABLED=if ($Enable) {'true'} else {'false'}
    if ($Enable) { $settings.PORTAL_EMAIL_ENABLED_AFTER=[DateTime]::UtcNow.ToString('o') }
}
$settings | ConvertTo-Json -Depth 12 | Set-Content -LiteralPath $configPath -Encoding utf8
$appPassword=$null; $passwordInput=$null
Write-Host 'Konfigurasi lokal tersimpan tanpa menampilkan rahasia. Restart runtime prepilot agar perubahan berlaku.'
Write-Host 'Email hanya untuk notifikasi baru IT Officer setelah aktivasi; backlog tidak dikirim.'
