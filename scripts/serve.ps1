# Start the dev web server with whatever Python this machine has (works on both machines).
# Usage: powershell -ExecutionPolicy Bypass -File scripts/serve.ps1 <port> <folder>
param([string]$Port = '5174', [string]$Folder = 'web')
$root = Split-Path $PSScriptRoot -Parent

$candidates = @()
$candidates += Get-ChildItem "$env:USERPROFILE\.uv\python\cpython-3*\python.exe" -EA SilentlyContinue
foreach ($base in 'H:\setup', 'D:\setup', 'C:\Program Files\Blender Foundation') {
  $candidates += Get-ChildItem "$base\*blender*\*\python\bin\python.exe" -EA SilentlyContinue
}
$sys = Get-Command python -EA SilentlyContinue | Where-Object { $_.Source -notmatch 'WindowsApps' }
if ($sys) { $candidates += Get-Item $sys.Source }

$py = $candidates | Select-Object -First 1
if (-not $py) { Write-Error 'No Python found (uv, Blender, or PATH).'; exit 1 }
"Python: $($py.FullName)"
Set-Location $root
& $py.FullName (Join-Path $root 'scripts\dev_server.py') $Port $Folder
exit $LASTEXITCODE
