@echo off
setlocal
title LabWise LIS - Secure HTTPS Server (Keep Open)
color 0B
cls

cd /d "%~dp0"
if not exist ".next" (
    echo [INFO] Running setup first because .next build is missing...
    call "%~dp0Install-LabWise.bat"
    exit /b %errorlevel%
)

powershell -NoProfile -Command "$envPath=Join-Path $PWD '.env'; $lines=if(Test-Path $envPath){Get-Content $envPath}else{@()}; if(-not ($lines | Where-Object {$_ -match '^\s*LABWISE_AUTH_SECRET\s*=\s*.{16,}'})){ $bytes=New-Object byte[] 32; [System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes); $secret=([System.BitConverter]::ToString($bytes)-replace'-','').ToLower(); $lines=@($lines | Where-Object {$_ -notmatch '^\s*LABWISE_AUTH_SECRET\s*='}) + ('LABWISE_AUTH_SECRET=' + $secret); [System.IO.File]::WriteAllLines($envPath, [string[]]$lines) }"

echo Cleaning up any stale LabWise background server processes...
powershell -NoProfile -Command "Get-CimInstance Win32_Process -ErrorAction SilentlyContinue | Where-Object { $_.Name -eq 'node.exe' -and $_.CommandLine -and ($_.CommandLine -like '*labwise*next*start*' -or $_.CommandLine -like '*labwise*scripts*https-proxy*' -or $_.CommandLine -like '*labwise*scripts*start-secure-server*') } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }"

for /f "usebackq delims=" %%I in (`powershell -NoProfile -Command "$ip=(Get-NetIPAddress -AddressFamily IPv4 -ErrorAction SilentlyContinue | Where-Object {$_.InterfaceAlias -match 'Tailscale' -or $_.IPAddress -like '100.*'} | Select-Object -First 1 -ExpandProperty IPAddress); if($ip){$ip}else{'Not Connected'}"`) do set "TS_IP=%%I"
set "HOTSPOT_IP="
for /f "usebackq delims=" %%I in (`powershell -NoProfile -Command "$ip=(Get-NetIPAddress -AddressFamily IPv4 -ErrorAction SilentlyContinue | Where-Object {$_.IPAddress -eq '192.168.137.1'} | Select-Object -First 1 -ExpandProperty IPAddress); if($ip){$ip}else{''}"`) do set "HOTSPOT_IP=%%I"
for /f "usebackq delims=" %%I in (`powershell -NoProfile -Command "$ip=(Get-NetIPConfiguration -ErrorAction SilentlyContinue | Where-Object {$_.IPv4DefaultGateway -and $_.InterfaceAlias -notmatch 'Tailscale|Virtual|VMware|Hyper-V|Loopback' -and $_.IPv4Address.IPAddress -notlike '192.168.137.*'} | Select-Object -First 1 -ExpandProperty IPv4Address | Select-Object -ExpandProperty IPAddress); if(-not $ip){$ip=(Get-NetIPAddress -AddressFamily IPv4 -ErrorAction SilentlyContinue | Where-Object {$_.IPAddress -notlike '127.*' -and $_.IPAddress -notlike '169.254.*' -and $_.IPAddress -notlike '100.*' -and $_.IPAddress -notlike '192.168.137.*' -and $_.PrefixOrigin -ne 'WellKnown'} | Select-Object -First 1 -ExpandProperty IPAddress)}; if($ip){$ip}else{'127.0.0.1'}"`) do set "LAN_IP=%%I"

echo =========================================================================
echo   LabWise LIS - Secure Server + HTTPS Proxy (Single Window Mode)
echo =========================================================================
echo.
echo   Main PC Local URL        : http://localhost:3000
echo   Same Router HTTPS (LAN)  : https://%LAN_IP%:3443
if defined HOTSPOT_IP echo   Server Hotspot HTTPS     : https://%HOTSPOT_IP%:3443
echo   2nd Room Tailscale HTTPS : https://%TS_IP%:3443
echo   Root CA Cert Download    : https://%LAN_IP%:3443/api/mobile-cert
echo.
echo   Security: HTTP (3000) is bound strictly to 127.0.0.1 (localhost).
echo   Phones ^& remote PCs connect ONLY over encrypted HTTPS (3443).
echo   TIP: Do NOT click inside this window (if title says "Select", press Esc).
echo =========================================================================
echo.

start "" cmd /c "timeout /t 4 /nobreak >nul && start http://localhost:3000"
call node scripts\start-secure-server.js
pause
