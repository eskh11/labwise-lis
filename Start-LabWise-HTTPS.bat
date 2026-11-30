@echo off
setlocal
title LabWise LIS + Mobile HTTPS Camera Scanner
color 0B
cls

for /f "usebackq delims=" %%I in (`powershell -NoProfile -Command "$ip=(Get-NetIPAddress -AddressFamily IPv4 -ErrorAction SilentlyContinue | Where-Object {$_.IPAddress -notlike '127.*' -and $_.IPAddress -notlike '169.254.*' -and $_.PrefixOrigin -ne 'WellKnown'} | Select-Object -First 1 -ExpandProperty IPAddress); if($ip){$ip}else{'127.0.0.1'}"`) do set "LAN_IP=%%I"

echo =========================================================================
echo   LabWise LIS v1.0.0 - Server + LAN HTTPS Proxy (Camera Barcode Scanner)
echo =========================================================================
echo.
echo   Desktop Local URL : http://localhost:3000
echo   Mobile HTTPS URL  : https://%LAN_IP%:3443
echo   Root CA Installer : https://%LAN_IP%:3443/api/mobile-cert
echo.
echo =========================================================================
echo.

cd /d "%~dp0"
if not exist ".next" (
    echo [INFO] Running setup first because .next build is missing...
    call "%~dp0Install-LabWise.bat"
    exit /b %errorlevel%
)

start "LabWise HTTP Server (3000)" cmd /k "cd /d "%~dp0" && npm run start"
timeout /t 3 /nobreak >nul
start https://localhost:3443
call npm run dev:https
pause
