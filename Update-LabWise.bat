@echo off
title LabWise LIS v1.1.0 - Safe Hospital Updater
color 0B
cls
echo Launching LabWise LIS safe updater (automatic DB backup + Git pull + rebuild)...
echo.
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0scripts\update-windows.ps1"
echo.
if %errorlevel% neq 0 (
    color 0C
    echo [ERROR] Update did not finish cleanly. Your previous database backup is safe inside backups\.
)
pause
