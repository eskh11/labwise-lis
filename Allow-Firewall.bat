@echo off
setlocal EnableDelayedExpansion
title Allow LabWise HTTPS Firewall Configuration
color 0A
cls

net session >nul 2>&1
if %errorlevel% neq 0 (
    color 0E
    echo =========================================================================
    echo  [IMPORTANT] This action requires Administrator privileges.
    echo  Right-click "Allow-Firewall.bat" and choose "Run as administrator".
    echo =========================================================================
    echo.
    pause
    exit /b 1
)

for /f "usebackq delims=" %%I in (`powershell -NoProfile -Command "$ip=(Get-NetIPAddress -AddressFamily IPv4 -ErrorAction SilentlyContinue | Where-Object {$_.InterfaceAlias -match 'Tailscale' -or $_.IPAddress -like '100.*'} | Select-Object -First 1 -ExpandProperty IPAddress); if($ip){$ip}else{'Not Connected'}"`) do set "THIS_TS_IP=%%I"
set "THIS_HOTSPOT_IP="
for /f "usebackq delims=" %%I in (`powershell -NoProfile -Command "$ip=(Get-NetIPAddress -AddressFamily IPv4 -ErrorAction SilentlyContinue | Where-Object {$_.IPAddress -eq '192.168.137.1'} | Select-Object -First 1 -ExpandProperty IPAddress); if($ip){$ip}else{''}"`) do set "THIS_HOTSPOT_IP=%%I"
for /f "usebackq delims=" %%I in (`powershell -NoProfile -Command "$ip=(Get-NetIPConfiguration -ErrorAction SilentlyContinue | Where-Object {$_.IPv4DefaultGateway -and $_.InterfaceAlias -notmatch 'Tailscale|Virtual|VMware|Hyper-V|Loopback' -and $_.IPv4Address.IPAddress -notlike '192.168.137.*'} | Select-Object -First 1 -ExpandProperty IPv4Address | Select-Object -ExpandProperty IPAddress); if(-not $ip){$ip=(Get-NetIPAddress -AddressFamily IPv4 -ErrorAction SilentlyContinue | Where-Object {$_.IPAddress -notlike '127.*' -and $_.IPAddress -notlike '169.254.*' -and $_.IPAddress -notlike '100.*' -and $_.IPAddress -notlike '192.168.137.*' -and $_.PrefixOrigin -ne 'WellKnown'} | Select-Object -First 1 -ExpandProperty IPAddress)}; if($ip){$ip}else{'127.0.0.1'}"`) do set "THIS_LAN_IP=%%I"

echo =========================================================================
echo       LabWise LIS - HTTPS Firewall Configuration (Port 3443)
echo =========================================================================
echo.
echo   This PC Router LAN IP : %THIS_LAN_IP%
if defined THIS_HOTSPOT_IP echo   This PC Hotspot IP    : %THIS_HOTSPOT_IP%
echo   This PC Tailscale IP  : %THIS_TS_IP%
echo.
echo   Choose who can connect to HTTPS Port 3443:
echo     [1] Same Router Wi-Fi/LAN (Phones + Lab PCs) + Optional 2nd Room Tailscale IP
echo     [2] Specific IP(s) ONLY (Example: 100.85.12.40 or 100.85.12.40,192.168.1.50)
echo.

:CHOOSE_MODE
set "FW_MODE="
set /p "FW_MODE=Select mode [1 or 2]: "
if "%FW_MODE%"=="1" goto MODE_LAN_PLUS_TS
if "%FW_MODE%"=="2" goto MODE_SPECIFIC_IP
echo [ERROR] Please type 1 or 2.
goto CHOOSE_MODE

:MODE_LAN_PLUS_TS
echo.
echo   Enter the 2nd room PC Tailscale IP (e.g. 100.85.12.40),
echo   or press ENTER to allow Same Router Wi-Fi/LAN only for now:
set "EXTRA_IPS="
set /p "EXTRA_IPS=2nd Room IP (optional): "

if "%EXTRA_IPS%"=="" (
    set "CLEAN_IPS=LocalSubnet"
    goto APPLY_RULE
)

powershell -NoProfile -Command "$raw=$env:EXTRA_IPS; $ips=$raw.Split(',') | ForEach-Object {$_.Trim()} | Where-Object {$_}; if(-not $ips){exit 1}; foreach($ip in $ips){ $parts=$ip.Split('/'); if($parts.Count -gt 2){exit 1}; $parsed=$null; if(-not [System.Net.IPAddress]::TryParse($parts[0],[ref]$parsed) -or $parsed.AddressFamily -ne 'InterNetwork' -or $parts[0] -eq '0.0.0.0' -or $parts[0] -eq '255.255.255.255'){exit 1}; if($parts.Count -eq 2){ $cidr=0; if(-not [int]::TryParse($parts[1],[ref]$cidr) -or $cidr -lt 8 -or $cidr -gt 32){exit 1} } }; exit 0"
if %errorlevel% neq 0 (
    echo [ERROR] Invalid IPv4/CIDR format. Example: 100.85.12.40
    goto MODE_LAN_PLUS_TS
)

for /f "usebackq delims=" %%I in (`powershell -NoProfile -Command "('LocalSubnet,' + (($env:EXTRA_IPS.Split(',') | ForEach-Object {$_.Trim()} | Where-Object {$_}) -join ','))"`) do set "CLEAN_IPS=%%I"
goto APPLY_RULE

:MODE_SPECIFIC_IP
echo.
echo   Enter allowed IPv4 or CIDR (comma-separated, e.g. 100.85.12.40,192.168.1.50):
set "ALLOWED_IPS="
set /p "ALLOWED_IPS=Allowed Remote IP(s): "
if "%ALLOWED_IPS%"=="" (
    echo [ERROR] Please enter at least one valid IPv4 address.
    goto MODE_SPECIFIC_IP
)

powershell -NoProfile -Command "$raw=$env:ALLOWED_IPS; $ips=$raw.Split(',') | ForEach-Object {$_.Trim()} | Where-Object {$_}; if(-not $ips){exit 1}; foreach($ip in $ips){ if($ip -ieq 'LocalSubnet'){continue}; $parts=$ip.Split('/'); if($parts.Count -gt 2){exit 1}; $parsed=$null; if(-not [System.Net.IPAddress]::TryParse($parts[0],[ref]$parsed) -or $parsed.AddressFamily -ne 'InterNetwork' -or $parts[0] -eq '0.0.0.0' -or $parts[0] -eq '255.255.255.255'){exit 1}; if($parts.Count -eq 2){ $cidr=0; if(-not [int]::TryParse($parts[1],[ref]$cidr) -or $cidr -lt 8 -or $cidr -gt 32){exit 1} } }; exit 0"
if %errorlevel% neq 0 (
    echo [ERROR] Invalid IPv4/CIDR format. Example: 100.85.12.40
    goto MODE_SPECIFIC_IP
)

for /f "usebackq delims=" %%I in (`powershell -NoProfile -Command "($env:ALLOWED_IPS.Split(',') | ForEach-Object {$_.Trim()} | Where-Object {$_}) -join ','"`) do set "CLEAN_IPS=%%I"

:APPLY_RULE
echo.
echo Applying firewall rules (Port 3000 closed externally, Port 3443 HTTPS restricted, Ports 5000/50003 Analyzer LAN)...
echo Checking for inbound Node.js Block rules that override Allow rules on Public networks...
powershell -NoProfile -Command "$rules=@(Get-NetFirewallRule -Action Block -Direction Inbound -ErrorAction SilentlyContinue | Where-Object { $_.DisplayName -eq 'Node.js JavaScript Runtime' }); if($rules.Count -gt 0){ $rules | Remove-NetFirewallRule -ErrorAction Stop; Write-Host ('[FIXED] Removed ' + $rules.Count + ' inbound Block rule(s) for Node.js JavaScript Runtime.') -ForegroundColor Green } else { Write-Host '[OK] No inbound Block rules found for Node.js JavaScript Runtime.' -ForegroundColor Gray }"
if %errorlevel% neq 0 (
    color 0E
    echo [WARN] Could not check/remove Node.js inbound Block rules. Continuing...
    color 0A
)
netsh advfirewall firewall delete rule name="LabWise LIS (Port 3000)" >nul 2>&1
netsh advfirewall firewall delete rule name="LabWise LIS HTTPS (Port 3443)" >nul 2>&1
netsh advfirewall firewall delete rule name="LabWise Analyzer Sysmex (Port 5000)" >nul 2>&1
netsh advfirewall firewall delete rule name="LabWise Analyzer Celltac (Port 50003)" >nul 2>&1
netsh advfirewall firewall delete rule name="LabWise LIS Ports" >nul 2>&1

netsh advfirewall firewall add rule name="LabWise LIS HTTPS (Port 3443)" dir=in action=allow protocol=TCP localport=3443 profile=any remoteip=%CLEAN_IPS%
if %errorlevel% neq 0 (
    color 0C
    echo [ERROR] Failed to add firewall rule.
    pause
    exit /b 1
)

netsh advfirewall firewall add rule name="LabWise Analyzer Sysmex (Port 5000)" dir=in action=allow protocol=TCP localport=5000 profile=any remoteip=LocalSubnet
if %errorlevel% neq 0 (
    color 0C
    echo [ERROR] Failed to add Sysmex Port 5000 firewall rule.
    pause
    exit /b 1
)

netsh advfirewall firewall add rule name="LabWise Analyzer Celltac (Port 50003)" dir=in action=allow protocol=TCP localport=50003 profile=any remoteip=LocalSubnet
if %errorlevel% neq 0 (
    color 0C
    echo [ERROR] Failed to add Celltac Port 50003 firewall rule.
    pause
    exit /b 1
)

netsh advfirewall firewall add rule name="LabWise LIS Ports" dir=in action=allow protocol=TCP localport=5000,5100,5200,5300,5400,5500,5600,5800,6000,7000,8000,9100,50001,50003 profile=any remoteip=LocalSubnet >nul 2>&1

echo.
echo =========================================================================
echo  [SUCCESS] Firewall Applied!
echo  - Port 3000 (HTTP)     : CLOSED to external devices (127.0.0.1 only)
echo  - Port 3443 (HTTPS)    : OPEN ONLY for [%CLEAN_IPS%]
echo  - Port 5000 (Sysmex)   : OPEN for Same Lab Router/LAN (LocalSubnet)
echo  - Port 50003 (Celltac) : OPEN for Same Lab Router/LAN (LocalSubnet)
echo.
echo  Open on same router (PCs / Phones) : https://%THIS_LAN_IP%:3443
if defined THIS_HOTSPOT_IP echo  Open on Server Hotspot             : https://%THIS_HOTSPOT_IP%:3443
echo  Open on 2nd room (Tailscale)       : https://%THIS_TS_IP%:3443
echo  Sysmex XN-530 Host IP / Port       : %THIS_LAN_IP% / Port 5000
echo  Celltac G Host IP / Port           : %THIS_LAN_IP% / Port 50003
echo.
echo  NOTE: Always use Start-LabWise-HTTPS.bat (https://...:3443, NOT :3000).
echo =========================================================================
echo.
netsh advfirewall firewall show rule name="LabWise LIS HTTPS (Port 3443)"
netsh advfirewall firewall show rule name="LabWise Analyzer Sysmex (Port 5000)"
netsh advfirewall firewall show rule name="LabWise Analyzer Celltac (Port 50003)"
echo.
pause
