param([switch]$Stop,[ValidateSet('demo','prepilot')][string]$Environment)
$ErrorActionPreference='Stop'
$portalRoot=Split-Path $PSScriptRoot -Parent
$portalArgs=@((Join-Path $PSScriptRoot 'local-runtime.mjs'))
if($Environment){$portalArgs+=@('--mode',$Environment)}
if($Stop){$portalArgs+='--stop'}
& node @portalArgs
if($LASTEXITCODE){throw 'Runtime lokal gagal; periksa log lingkungan.'}
