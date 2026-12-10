<#
.SYNOPSIS
  Desktop quick capture for Personal OS on Windows: Ctrl+Alt+T (task), Ctrl+Alt+N (note), Ctrl+Alt+I (idea).

.DESCRIPTION
  A web app can't hear keys while it's closed, but Windows can: a Start menu shortcut with a hotkey runs
  from anywhere. This makes three such shortcuts. Each opens the installed Personal OS app (Chrome) at
  /capture in a small window, ready to type.

  Needs: Personal OS installed from Chrome on this computer (Install app). Run it once, in your own
  PowerShell (not from inside another app):
      powershell -ExecutionPolicy Bypass -File scripts\quick-capture-hotkeys.ps1
  Undo:
      powershell -ExecutionPolicy Bypass -File scripts\quick-capture-hotkeys.ps1 -Remove

  If a key does nothing at first, sign out of Windows and back in once (Windows reads shortcut keys at sign-in).
#>
param(
  [string]$Origin = 'https://personal-os-ruby-xi.vercel.app',
  [switch]$Remove
)
$ErrorActionPreference = 'Stop'

$programs = Join-Path $env:APPDATA 'Microsoft\Windows\Start Menu\Programs'
$folder = Join-Path $programs 'Personal OS quick capture'

if ($Remove) {
  if (Test-Path $folder) { Remove-Item -Recurse -Force $folder; 'Removed the quick capture shortcuts.' }
  else { 'Nothing to remove.' }
  return
}

$shell = New-Object -ComObject WScript.Shell
# The shortcut Chrome made when you installed the app: it knows how to start it (chrome_proxy.exe --app-id=...).
$app = Get-ChildItem -Path $programs -Recurse -Filter 'Personal OS.lnk' -ErrorAction SilentlyContinue |
  ForEach-Object { $shell.CreateShortcut($_.FullName) } |
  Where-Object { $_.Arguments -match '--app-id=' } |
  Select-Object -First 1
if (-not $app) {
  throw 'Personal OS is not installed as an app here. Open it in Chrome, choose Install app, then run this again.'
}

New-Item -ItemType Directory -Force -Path $folder | Out-Null
$keys = [ordered]@{ task = 'T'; note = 'N'; idea = 'I' }
foreach ($kind in $keys.Keys) {
  $name = "Quick $kind"
  $lnk = $shell.CreateShortcut((Join-Path $folder "$name.lnk"))
  $lnk.TargetPath = $app.TargetPath
  $lnk.Arguments = "$($app.Arguments) --app-launch-url-for-shortcuts-menu-item=$Origin/capture?kind=$kind"
  $lnk.WorkingDirectory = $app.WorkingDirectory
  $lnk.IconLocation = $app.IconLocation
  $lnk.Description = "Personal OS: $name"
  $lnk.Hotkey = "CTRL+ALT+$($keys[$kind])"
  $lnk.Save()
  "Ctrl+Alt+$($keys[$kind])  ->  $name"
}
"Done. The shortcuts are in Start > Personal OS quick capture."
