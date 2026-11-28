<#
.SYNOPSIS
  Wake and unlock the dedicated test phone (OPPO PDVM00) over adb.

.DESCRIPTION
  The test phone has a 4-digit lock-screen PIN. Any scripted test that turns the
  screen off (`adb shell input keyevent 26` is a TOGGLE) can leave it locked, and
  a locked device makes `adb exec-out screencap` capture only the keyguard page
  (CDP Page.captureScreenshot may hang as well). Run this before taking shots or
  driving the app after a screen-off test.

  The PIN is NOT stored in this repository. Pass it explicitly or via env var.

.PARAMETER Pin
  4-digit lock-screen PIN. Falls back to $env:JIWEI_DEVICE_PIN.

.PARAMETER Serial
  adb serial, defaults to the dedicated device 90487af7.

.PARAMETER Adb
  Path to adb.exe, defaults to the jiwei-toolchain install.

.EXAMPLE
  $env:JIWEI_DEVICE_PIN = '******'; pwsh -File scripts\unlock-device.ps1

.EXAMPLE
  pwsh -File scripts\unlock-device.ps1 -Pin 1234
#>
param(
  [string]$Pin = $env:JIWEI_DEVICE_PIN,
  [string]$Serial = '90487af7',
  [string]$Adb = (Join-Path $env:LOCALAPPDATA 'jiwei-toolchain\android-sdk\platform-tools\adb.exe')
)

$ErrorActionPreference = 'Stop'

if (-not (Test-Path -LiteralPath $Adb)) { throw "adb not found: $Adb" }
& $Adb -s $Serial wait-for-device | Out-Null

function Get-KeyguardState {
  $out = & $Adb -s $Serial shell "dumpsys window | grep -e isKeyguardShowing" 2>$null
  if ("$out" -match 'isKeyguardShowing=(true|false)') { return $Matches[1] }
  return 'unknown'
}

& $Adb -s $Serial shell input keyevent 224 | Out-Null   # wake; no-op when already lit
Start-Sleep -Milliseconds 600

if ((Get-KeyguardState) -eq 'false') {
  Write-Output 'device already unlocked'
  exit 0
}

if (-not $Pin) {
  throw 'device is locked but no PIN supplied: pass -Pin <PIN> or set $env:JIWEI_DEVICE_PIN'
}

& $Adb -s $Serial shell wm dismiss-keyguard | Out-Null
Start-Sleep -Milliseconds 500
& $Adb -s $Serial shell input swipe 360 1400 360 400 300 | Out-Null
Start-Sleep -Milliseconds 800
& $Adb -s $Serial shell input text $Pin | Out-Null
Start-Sleep -Milliseconds 500
& $Adb -s $Serial shell input keyevent 66 | Out-Null
Start-Sleep -Milliseconds 1500

if ((Get-KeyguardState) -eq 'false') {
  Write-Output 'unlocked'
  exit 0
}

# Second attempt: the PIN pad is sometimes hidden again after the swipe settles.
& $Adb -s $Serial shell input swipe 360 1400 360 400 300 | Out-Null
Start-Sleep -Milliseconds 800
& $Adb -s $Serial shell input text $Pin | Out-Null
& $Adb -s $Serial shell input keyevent 66 | Out-Null
Start-Sleep -Milliseconds 1500

$state = Get-KeyguardState
if ($state -eq 'false') {
  Write-Output 'unlocked (second attempt)'
  exit 0
}

Write-Error "still locked (isKeyguardShowing=$state) - wrong PIN, or the swipe coordinates no longer match the screen"
exit 1
