# Verifikasi fixture demo lokal, bukan arsip atau key produksi.
$ErrorActionPreference='Stop'
$portalRoot=Split-Path $PSScriptRoot -Parent
Set-Location -LiteralPath $portalRoot
$portalEnvFile=Join-Path $portalRoot '.runtime\container-verification.env'
$portalEnvironment=[IO.File]::ReadAllText($portalEnvFile)
if($portalEnvironment -notmatch '(?m)^APP_ENV=local\r?$' -or $portalEnvironment -notmatch '(?m)^PORTAL_DEMO_MODE=true\r?$' -or $portalEnvironment -notmatch '(?m)^DB_DATABASE=ut_portal\r?$'){throw 'Hanya fixture demo lokal yang diizinkan'}
$portalStamp=[DateTimeOffset]::UtcNow.ToUnixTimeMilliseconds()
$portalRuntime=[IO.Path]::GetFullPath((Join-Path $portalRoot '.runtime'))
$portalVerify=[IO.Path]::GetFullPath((Join-Path $portalRuntime ('backup-verification-'+$portalStamp)))
if(!$portalVerify.StartsWith($portalRuntime+[IO.Path]::DirectorySeparatorChar,[StringComparison]::OrdinalIgnoreCase)){throw 'Target fixture keluar runtime'}
New-Item -ItemType Directory -Path $portalVerify -Force | Out-Null
$portalAgeDir=Join-Path $portalRuntime 'age-release\age'
$portalIdentity=Join-Path $portalVerify 'identity.txt'
& (Join-Path $portalAgeDir 'age-keygen.exe') -o $portalIdentity
if($LASTEXITCODE){throw 'Keygen gagal'}
$env:PATH=$portalAgeDir+';'+$env:PATH
$env:AGE_RECIPIENT=(& (Join-Path $portalAgeDir 'age-keygen.exe') -y $portalIdentity)
$env:PORTAL_COMPOSE_ENV='.runtime/container-verification.env'
$env:COMPOSE_PROJECT_NAME='ut-palembang-verification'
if($portalVerify -notmatch '^[A-Za-z]:\\'){throw 'Fixture memerlukan drive lokal Windows'}
$portalPosix='/'+$portalVerify.Substring(0,1).ToLowerInvariant()+$portalVerify.Substring(2).Replace('\','/')
$env:BACKUP_DIR=$portalPosix+'/archives'
$portalCommon=@('--env-file','.runtime/container-verification.env','-p','ut-palembang-verification')
$portalSQL="SELECT json_build_object('users',(SELECT count(*) FROM users),'vehicles',(SELECT count(*) FROM vehicles),'requests',(SELECT count(*) FROM vehicle_requests),'cases',(SELECT count(*) FROM case_records),'assets',(SELECT count(*) FROM assets),'attachments',(SELECT count(*) FROM attachments),'audit',(SELECT count(*) FROM audit_events),'showcase',(SELECT count(*) FROM employee_achievements),'showcase_files',(SELECT count(*) FROM attachments WHERE owner_type='showcase'),'showcase_digest',(SELECT md5(coalesce(json_agg(t ORDER BY id)::text,'[]')) FROM employee_achievements t),'drafts',(SELECT count(*) FROM portal_drafts),'draft_photos',(SELECT count(*) FROM attachments WHERE owner_type='draft'),'draft_digest',(SELECT md5(coalesce(json_agg(t ORDER BY id)::text,'[]')) FROM portal_drafts t),'history_digest',md5(json_build_object('requests',(SELECT json_agg(t ORDER BY id) FROM vehicle_requests t),'revisions',(SELECT json_agg(t ORDER BY id) FROM request_revisions t),'events',(SELECT json_agg(t ORDER BY id) FROM case_events t),'audit',(SELECT json_agg(t ORDER BY id) FROM audit_events t),'claims',(SELECT json_agg(t ORDER BY id) FROM asset_claims t))::text),'preferences_digest',(SELECT md5(coalesce(json_agg(json_build_object('id',id,'theme',theme,'locale',locale) ORDER BY id)::text,'[]')) FROM users));"
function Read-PortalJSON([string]$Database,[string]$SQL){
 $portalText=& docker compose @portalCommon exec -T db sh -c 'PGPASSWORD="$POSTGRES_PASSWORD" psql -U "$POSTGRES_USER" -d "$1" -t -A -c "$2"' sh $Database $SQL
 if($LASTEXITCODE){throw 'Query verifikasi gagal'}
 return ($portalText | ConvertFrom-Json)
}
$portalBefore=Read-PortalJSON -Database 'ut_portal' -SQL $portalSQL
$portalDiagnosticsSQL="SELECT json_build_object('migration_000006',(SELECT count(*) FROM migrations WHERE migration='2026_10_05_000006_add_pilot_diagnostics'),'heartbeats',(SELECT count(*) FROM operational_heartbeats),'heartbeat_names',(SELECT coalesce(json_agg(name ORDER BY name),'[]'::json) FROM operational_heartbeats));"
$portalDiagnosticsBefore=Read-PortalJSON -Database 'ut_portal' -SQL $portalDiagnosticsSQL
if($portalDiagnosticsBefore.migration_000006 -ne 1){throw 'Migrasi diagnostik PQ belum diterapkan'}
$portalMetadataHash=& docker compose @portalCommon exec -T app php -r '$p="storage/app/private/operations/backup-status.json";if(!is_file($p))exit(1);echo hash_file("sha256",$p);'
if($LASTEXITCODE){throw 'Metadata backup diagnostik belum tersedia'}
$portalPhotos=Read-PortalJSON -Database 'ut_portal' -SQL "SELECT coalesce(json_agg(json_build_object('path',path,'hash',sha256)), '[]'::json) FROM attachments;"
$portalStarted=Get-Date
& 'C:\Program Files\Git\bin\bash.exe' -c 'PORTAL_COMPOSE_OVERRIDE="" bash scripts/backup.sh'
if($LASTEXITCODE){throw 'Backup gagal'}
$portalBackup=Get-ChildItem -LiteralPath (Join-Path $portalVerify 'archives') -Filter 'portal-*.tar.age' | Sort-Object LastWriteTime -Descending | Select-Object -First 1
if(!$portalBackup){throw 'Arsip tidak ditemukan'}
$env:BACKUP_FILE=$portalBackup.FullName.Replace('\','/')
$env:AGE_IDENTITY=$portalIdentity.Replace('\','/')
$env:RESTORE_FILES_DIR=($portalVerify+'/restored').Replace('\','/')
$env:RESTORE_DATABASE='ut_portal_restore_age_'+$portalStamp
$env:RESTORE_CONFIRM='restore-terpisah'
& 'C:\Program Files\Git\bin\bash.exe' -c 'PORTAL_COMPOSE_OVERRIDE="" bash scripts/restore.sh'
if($LASTEXITCODE){throw 'Restore gagal'}
$portalAfter=Read-PortalJSON -Database $env:RESTORE_DATABASE -SQL $portalSQL
$portalDiagnosticsAfter=Read-PortalJSON -Database $env:RESTORE_DATABASE -SQL $portalDiagnosticsSQL
if(($portalDiagnosticsBefore | ConvertTo-Json -Compress) -ne ($portalDiagnosticsAfter | ConvertTo-Json -Compress)){throw 'Diagnostik PQ restore berbeda'}
if(($portalBefore | ConvertTo-Json -Compress) -ne ($portalAfter | ConvertTo-Json -Compress)){throw 'Jumlah data berbeda'}
$portalPrivateRoot=[IO.Path]::GetFullPath((Join-Path $portalVerify 'restored\private'))
if((Get-FileHash -LiteralPath (Join-Path $portalPrivateRoot 'operations\backup-status.json') -Algorithm SHA256).Hash.ToLowerInvariant() -ne $portalMetadataHash.Trim()){throw 'Hash metadata diagnostik restore berbeda'}
foreach($portalPhoto in $portalPhotos){
 $portalPhotoPath=[IO.Path]::GetFullPath((Join-Path $portalPrivateRoot $portalPhoto.path))
 if(!$portalPhotoPath.StartsWith($portalPrivateRoot+[IO.Path]::DirectorySeparatorChar,[StringComparison]::OrdinalIgnoreCase)){throw 'Foto keluar fixture'}
 if((Get-FileHash -LiteralPath $portalPhotoPath -Algorithm SHA256).Hash.ToLowerInvariant() -ne $portalPhoto.hash){throw 'Hash foto berbeda'}
}
$portalHealth=$null
$portalHealthAttempts=0
while(!$portalHealth -and $portalHealthAttempts -lt 30){
 $portalHealthAttempts++
 try{$portalHealth=Invoke-RestMethod 'http://127.0.0.1:8080/health' -TimeoutSec 3}catch{Start-Sleep -Milliseconds 500}
}
if($portalHealth.status -ne 'ok'){throw 'Aplikasi belum pulih setelah backup'}
$portalReport=@{at=(Get-Date).ToUniversalTime().ToString('o');status='passed';encryption='age 1.3.2';restore_database=$env:RESTORE_DATABASE;counts=$portalAfter;diagnostics=$portalDiagnosticsAfter;diagnostic_metadata_verified=$true;photos_verified=@($portalPhotos).Count;health_attempts=$portalHealthAttempts;elapsed_s=[Math]::Round(((Get-Date)-$portalStarted).TotalSeconds);environment='Git Bash Windows host, Linux containers, separate restore DB/files';limits='Bukan off-server/RPO/RTO produksi'}
$portalReport | ConvertTo-Json -Depth 6 | Set-Content -LiteralPath (Join-Path $portalVerify 'report.json')
$portalMetadata=@{status='verified';verified_at=$portalReport.at;archive_sha256=(Get-FileHash -LiteralPath $portalBackup.FullName -Algorithm SHA256).Hash.ToLowerInvariant();scope='local-container-restored-fixture'} | ConvertTo-Json -Compress
$portalMetadata | & docker compose @portalCommon exec -T app php -r '$m=stream_get_contents(STDIN); $p="storage/app/private/operations"; if(!is_dir($p))mkdir($p,0770,true); if(file_put_contents($p."/backup-status.json",$m)===false)exit(1);'
if($LASTEXITCODE){throw 'Metadata backup terverifikasi gagal disimpan'}
$portalReport | ConvertTo-Json -Depth 6 -Compress
