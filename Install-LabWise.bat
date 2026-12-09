@echo off
title LabWise LIS v1.1.0 - Automated Installer
color 0B
cls
echo Launching LabWise LIS automated Windows setup...
echo.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\setup-windows.ps1"
echo.
if %errorlevel% neq 0 (
    color 0C
    echo [ERROR] Setup did not finish cleanly. Please review the messages above.
)
pause
