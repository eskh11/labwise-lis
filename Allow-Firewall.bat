@echo off
setlocal
title Allow LabWise through Windows Firewall
color 0A
cls

for /f "usebackq delims=" %%I in (`powershell -NoProfile -Command "$ip=(Get-NetIPAddress -AddressFamily IPv4 -ErrorAction SilentlyContinue | Where-Object {$_.IPAddress -notlike '127.*' -and $_.IPAddress -notlike '169.254.*' -and $_.PrefixOrigin -ne 'WellKnown'} | Select-Object -First 1 -ExpandProperty IPAddress); if($ip){$ip}else{'<SERVER-IP>'}"`) do set "LAN_IP=%%I"

echo =========================================================================
echo       LabWise LIS - Windows Firewall Configuration
echo =========================================================================
echo.
echo Opening Inbound TCP Ports 3000 (HTTP) and 3443 (Mobile HTTPS) for LAN...
echo.
netsh advfirewall firewall delete rule name="LabWise LIS (Port 3000)" >nul 2>&1
netsh advfirewall firewall delete rule name="LabWise LIS HTTPS (Port 3443)" >nul 2>&1
netsh advfirewall firewall add rule name="LabWise LIS (Port 3000)" dir=in action=allow protocol=TCP localport=3000
set "ERR1=%errorlevel%"
netsh advfirewall firewall add rule name="LabWise LIS HTTPS (Port 3443)" dir=in action=allow protocol=TCP localport=3443
set "ERR2=%errorlevel%"

echo.
if %ERR1% equ 0 if %ERR2% equ 0 (
    echo =========================================================================
    echo  [SUCCESS] Ports 3000 and 3443 are now OPEN on your local network!
    echo  Devices on the same Wi-Fi/LAN can now open:
    echo    - HTTP : http://%LAN_IP%:3000
    echo    - HTTPS: https://%LAN_IP%:3443
    echo =========================================================================
) else (
    color 0E
    echo =========================================================================
    echo  [IMPORTANT] This action requires Administrator privileges.
    echo  Right-click "Allow-Firewall.bat" and choose "Run as administrator".
    echo =========================================================================
)
echo.
pause
