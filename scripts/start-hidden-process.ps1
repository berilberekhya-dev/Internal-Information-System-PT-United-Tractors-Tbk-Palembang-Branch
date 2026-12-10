param([Parameter(Mandatory=$true)][string]$SpecFile)
$ErrorActionPreference='Stop'
$portalRoot=[IO.Path]::GetFullPath((Split-Path $PSScriptRoot -Parent))
$spec=Get-Content -LiteralPath $SpecFile -Raw | ConvertFrom-Json
$executable=[IO.Path]::GetFullPath($spec.executable)
if(-not $executable.StartsWith(($portalRoot+'\.runtime\'),[StringComparison]::OrdinalIgnoreCase) -or [IO.Path]::GetFileName($executable) -notin @('php.exe','postgres.exe')){throw 'Executable must be a project runtime.'}
foreach($output in @($spec.stdout,$spec.stderr,$spec.pidFile)){
 $resolved=[IO.Path]::GetFullPath($output)
 if(-not $resolved.StartsWith(($portalRoot+'\.runtime\'),[StringComparison]::OrdinalIgnoreCase)){throw 'Output must remain in project runtime.'}
}
$portalArguments=@($spec.arguments | ForEach-Object { '"'+([string]$_).Replace('"','\"')+'"' })
$process=Start-Process -WindowStyle Hidden -PassThru -FilePath $executable -ArgumentList $portalArguments -WorkingDirectory $portalRoot -RedirectStandardOutput $spec.stdout -RedirectStandardError $spec.stderr
[IO.File]::WriteAllText($spec.pidFile,[string]$process.Id)
