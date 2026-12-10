$ErrorActionPreference='Stop'
$portalRoot=Split-Path $PSScriptRoot -Parent
$portalPhp=Join-Path $portalRoot '.runtime\php\php.exe'
if(!(Test-Path $portalPhp)){$portalPhp='php'}
& $portalPhp (Join-Path $portalRoot 'scripts\pint.php') --test
if($LASTEXITCODE){throw 'Format PHP gagal'}
& $portalPhp (Join-Path $portalRoot 'scripts\artisan.php') test --compact
if($LASTEXITCODE){throw 'Tes backend gagal'}
& $portalPhp (Join-Path $portalRoot 'scripts\artisan.php') test tests/Concurrency --compact
if($LASTEXITCODE){throw 'Tes concurrency gagal'}
npm --prefix $portalRoot run check
if($LASTEXITCODE){throw 'Pemeriksaan frontend gagal'}
