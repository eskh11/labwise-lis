@echo off
setlocal
title LabWise LIS - El-Obour Hospital Laboratory
color 0A
cls

for /f "usebackq delims=" %%I in (`powershell -NoProfile -Command "$ip=(Get-NetIPConfiguration -ErrorAction SilentlyContinue | Where-Object {$_.IPv4DefaultGateway -and $_.InterfaceAlias -notmatch 'Tailscale|Virtual|VMware|Hyper-V|Loopback' -and $_.IPv4Address.IPAddress -notlike '192.168.137.*'} | Select-Object -First 1 -ExpandProperty IPv4Address | Select-Object -ExpandProperty IPAddress); if(-not $ip){$ip=(Get-NetIPAddress -AddressFamily IPv4 -ErrorAction SilentlyContinue | Where-Object {$_.IPAddress -notlike '127.*' -and $_.IPAddress -notlike '169.254.*' -and $_.IPAddress -notlike '100.*' -and $_.IPAddress -notlike '192.168.137.*' -and $_.PrefixOrigin -ne 'WellKnown'} | Select-Object -First 1 -ExpandProperty IPAddress)}; if($ip){$ip}else{'127.0.0.1'}"`) do set "LAN_IP=%%I"

echo =========================================================================
echo       LabWise LIS v1.2.0 - El-Obour Hospital Laboratory
echo       El-Obour Laboratory Information System
echo =========================================================================
echo.
echo   [1] Local Server URL (This Computer):
echo       http://localhost:3000
echo.
echo   [2] Hospital Network / Wi-Fi URL (ONLY if Firewall allows Port 3000):
echo       http://%LAN_IP%:3000
echo.
echo   NOTE: Allow-Firewall.bat CLOSES Port 3000 externally and opens HTTPS 3443.
echo   For LAN / Phones / Remote PCs, run Start-LabWise-HTTPS.bat instead.
echo =========================================================================
echo.
echo Starting server... Keep this window open while using LabWise LIS.
echo.

cd /d "%~dp0"
if not exist ".next" (
    echo [INFO] First run build not found. Running Install-LabWise.bat setup first...
    call "%~dp0Install-LabWise.bat"
    exit /b %errorlevel%
)

powershell -NoProfile -Command "$envPath=Join-Path $PWD '.env'; $lines=if(Test-Path $envPath){Get-Content $envPath}else{@()}; if(-not ($lines | Where-Object {$_ -match '^\s*LABWISE_AUTH_SECRET\s*=\s*.{16,}'})){ $bytes=New-Object byte[] 32; [System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes); $secret=([System.BitConverter]::ToString($bytes)-replace'-','').ToLower(); $lines=@($lines | Where-Object {$_ -notmatch '^\s*LABWISE_AUTH_SECRET\s*='}) + ('LABWISE_AUTH_SECRET=' + $secret); [System.IO.File]::WriteAllLines($envPath, [string[]]$lines) }"

start http://localhost:3000
call npm run start
pause
