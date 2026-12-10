<#
.SYNOPSIS
  Desktop quick capture for Personal OS on Windows: Ctrl+Alt+T (task), Ctrl+Alt+N (note), Ctrl+Alt+I (idea).

.DESCRIPTION
  A web app can't hear keys while it's closed, but Windows can: a Start menu shortcut with a hotkey runs
  from anywhere. This makes three such shortcuts. Each opens "Personal OS Capture", a small separate app
  (same data as Personal OS), in a small window ready to type. Being its own app, its window size never
  touches the main app's (which stays maximized if you keep it that way).

  Run it once, in your own PowerShell (not from inside another app):
      powershell -ExecutionPolicy Bypass -File scripts\quick-capture-hotkeys.ps1
  The first time, it opens the capture page in Chrome: click Install (the icon at the right of the address
  bar, or menu > Cast, save and share > Install), close that window, then run the script again.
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
# The shortcut Chrome made when you installed the capture app: it knows how to start it (chrome_proxy.exe --app-id=...).
$app = Get-ChildItem -Path $programs -Recurse -Filter 'Personal OS Capture.lnk' -ErrorAction SilentlyContinue |
  ForEach-Object { $shell.CreateShortcut($_.FullName) } |
  Where-Object { $_.Arguments -match '--app-id=' } |
  Select-Object -First 1
if (-not $app) {
  Start-Process chrome.exe -ArgumentList "$Origin/capture"
  'First, install the small capture app: Chrome is open at the capture page.'
  'Click Install (the icon at the right of the address bar, or menu > Cast, save and share > Install),'
  'close the window that opens, then run this script again.'
  return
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
