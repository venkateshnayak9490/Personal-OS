<#
.SYNOPSIS
  Desktop quick capture for Personal OS on Windows: Ctrl+Alt+T (task), Ctrl+Alt+N (note), Ctrl+Alt+I (idea).

.DESCRIPTION
  A web app can't hear keys while it's closed, but Windows can: a Start menu shortcut with a hotkey runs
  from anywhere. This makes three such shortcuts. Each opens /capture in a small Chrome app window
  (chrome.exe --app=...), ready to type. It is the same Chrome profile, so the same data as Personal OS,
  but its own window: the installed app keeps its size (it stays maximized if you keep it that way).

  With the desktop app (docs/DESKTOP.md), the shortcuts run personal-os.exe --capture=<kind> instead:
  installed copies are found by themselves, or pass -Exe <path to personal-os.exe>.

  Run it once, in your own PowerShell (not from inside another app):
      powershell -ExecutionPolicy Bypass -File scripts\quick-capture-hotkeys.ps1
  Undo:
      powershell -ExecutionPolicy Bypass -File scripts\quick-capture-hotkeys.ps1 -Remove

  If a key does nothing at first, sign out of Windows and back in once (Windows reads shortcut keys at sign-in).
#>
param(
  [string]$Origin = 'https://personal-os-ruby-xi.vercel.app',
  [string]$Exe = '',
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
$keys = [ordered]@{ task = 'T'; note = 'N'; idea = 'I' }

# The desktop app, if there is one: where its installer puts it, unless -Exe says otherwise.
if (-not $Exe) {
  $Exe = @("$env:LOCALAPPDATA\Personal OS\personal-os.exe", "$env:ProgramFiles\Personal OS\personal-os.exe") |
    Where-Object { Test-Path $_ } | Select-Object -First 1
}
if ($Exe) {
  if (-not (Test-Path $Exe)) { throw "No desktop app at $Exe" }
  $Exe = (Resolve-Path $Exe).Path
  New-Item -ItemType Directory -Force -Path $folder | Out-Null
  foreach ($kind in $keys.Keys) {
    $name = "Quick $kind"
    $lnk = $shell.CreateShortcut((Join-Path $folder "$name.lnk"))
    $lnk.TargetPath = $Exe
    $lnk.Arguments = "--capture=$kind"
    $lnk.WorkingDirectory = Split-Path $Exe
    $lnk.IconLocation = "$Exe,0"
    $lnk.Description = "Personal OS: $name"
    $lnk.Hotkey = "CTRL+ALT+$($keys[$kind])"
    $lnk.Save()
    "Ctrl+Alt+$($keys[$kind])  ->  $name (desktop app)"
  }
  "Done. The shortcuts are in Start > Personal OS quick capture."
  return
}

# The installed Personal OS shortcut says which Chrome and which profile hold your data.
$app = Get-ChildItem -Path $programs -Recurse -Filter 'Personal OS.lnk' -ErrorAction SilentlyContinue |
  ForEach-Object { $shell.CreateShortcut($_.FullName) } |
  Where-Object { $_.Arguments -match '--app-id=' } |
  Select-Object -First 1

$chrome = $null
if ($app) { $chrome = Join-Path (Split-Path $app.TargetPath) 'chrome.exe' }
if (-not $chrome -or -not (Test-Path $chrome)) {
  $chrome = @(
    "$env:ProgramFiles\Google\Chrome\Application\chrome.exe",
    "${env:ProgramFiles(x86)}\Google\Chrome\Application\chrome.exe",
    "$env:LOCALAPPDATA\Google\Chrome\Application\chrome.exe"
  ) | Where-Object { Test-Path $_ } | Select-Object -First 1
}
if (-not $chrome) { throw 'Google Chrome was not found on this computer.' }

$profileArg = '--profile-directory=Default'
if ($app -and $app.Arguments -match '--profile-directory=("[^"]+"|\S+)') { $profileArg = $Matches[0] }
$icon = if ($app) { $app.IconLocation } else { "$chrome,0" }

New-Item -ItemType Directory -Force -Path $folder | Out-Null
foreach ($kind in $keys.Keys) {
  $name = "Quick $kind"
  $lnk = $shell.CreateShortcut((Join-Path $folder "$name.lnk"))
  $lnk.TargetPath = $chrome
  $lnk.Arguments = "$profileArg --app=$Origin/capture?kind=$kind"
  $lnk.WorkingDirectory = Split-Path $chrome
  $lnk.IconLocation = $icon
  $lnk.Description = "Personal OS: $name"
  $lnk.Hotkey = "CTRL+ALT+$($keys[$kind])"
  $lnk.Save()
  "Ctrl+Alt+$($keys[$kind])  ->  $name"
}
"Done. The shortcuts are in Start > Personal OS quick capture."
