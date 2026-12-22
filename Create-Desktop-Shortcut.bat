@echo off
setlocal
title Create LabWise LIS Desktop Shortcut
color 0A

cd /d "%~dp0"

if not exist "%~dp0Start-LabWise-HTTPS.bat" (
    color 0C
    echo [ERROR] Start-LabWise-HTTPS.bat was not found in:
    echo         %~dp0
    pause
    exit /b 1
)

powershell -NoProfile -ExecutionPolicy Bypass -Command ^
  "$root = (Get-Location).Path;" ^
  "$desk = [Environment]::GetFolderPath('Desktop');" ^
  "$lnk = Join-Path $desk 'LabWise LIS.lnk';" ^
  "$target = Join-Path $root 'Start-LabWise-HTTPS.bat';" ^
  "$ico = Join-Path $root 'public\labwise.ico';" ^
  "$ws = New-Object -ComObject WScript.Shell;" ^
  "$sc = $ws.CreateShortcut($lnk);" ^
  "$sc.TargetPath = $target;" ^
  "$sc.WorkingDirectory = $root;" ^
  "if (Test-Path $ico) { $sc.IconLocation = $ico + ',0' };" ^
  "$sc.Description = 'LabWise LIS - Secure HTTPS Server';" ^
  "$sc.Save();" ^
  "Write-Host ('[SUCCESS] Desktop shortcut created: ' + $lnk) -ForegroundColor Green;" ^
  "Write-Host ('          Target: ' + $target) -ForegroundColor Gray;" ^
  "if (Test-Path $ico) { Write-Host ('          Icon  : ' + $ico) -ForegroundColor Gray };"

if %errorlevel% neq 0 (
    color 0C
    echo [ERROR] Failed to create the desktop shortcut.
    pause
    exit /b 1
)

echo.
echo Press F5 on your Desktop if the LabWise icon does not appear immediately.
echo.
pause
