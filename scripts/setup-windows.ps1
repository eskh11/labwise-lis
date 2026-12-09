# LabWise LIS — Automated Windows Setup & Prerequisites Installer (v1.1.0)
$ErrorActionPreference = 'Stop'

$RootDir = Split-Path -Parent $PSScriptRoot
Set-Location $RootDir

Write-Host '==========================================================================' -ForegroundColor Cyan
Write-Host '  LabWise LIS v1.1.0 — El-Obour Hospital Laboratory Setup' -ForegroundColor Cyan
Write-Host '  Automated Dependency Check, Database Bootstrap & Production Build' -ForegroundColor Gray
Write-Host '==========================================================================' -ForegroundColor Cyan
Write-Host ''

function Refresh-SessionPath {
    $machinePath = [System.Environment]::GetEnvironmentVariable('Path', 'Machine')
    $userPath = [System.Environment]::GetEnvironmentVariable('Path', 'User')
    $env:Path = "$machinePath;$userPath"
}

# 1. Check Node.js (v18+ / v20+ LTS recommended)
$nodeCmd = Get-Command node -ErrorAction SilentlyContinue
if (-not $nodeCmd) {
    Write-Host '[1/6] Node.js not found on this PC.' -ForegroundColor Yellow
    $wingetCmd = Get-Command winget -ErrorAction SilentlyContinue
    if ($wingetCmd) {
        Write-Host '      Installing Node.js LTS via winget...' -ForegroundColor Cyan
        winget install --id OpenJS.NodeJS.LTS -e --source winget --accept-package-agreements --accept-source-agreements
        Refresh-SessionPath
        $nodeCmd = Get-Command node -ErrorAction SilentlyContinue
    }
    if (-not $nodeCmd) {
        Write-Host ''
        Write-Host '[ERROR] Node.js LTS is required to run LabWise.' -ForegroundColor Red
        Write-Host 'Download & install Node.js LTS from: https://nodejs.org/' -ForegroundColor White
        Write-Host 'Then close this window, reopen it, and run Install-LabWise.bat again.' -ForegroundColor Yellow
        exit 1
    }
}

$nodeVer = (& node -v).Trim()
Write-Host "[1/6] Node.js detected: $nodeVer" -ForegroundColor Green

# 2. Check optional Chromium browser for PDF export / silent printing
$browserFound = @(
    'C:\Program Files\Google\Chrome\Application\chrome.exe',
    'C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe',
    'C:\Program Files\Microsoft\Edge\Application\msedge.exe'
) | Where-Object { Test-Path $_ } | Select-Object -First 1

if ($browserFound) {
    Write-Host "[2/6] Print/PDF browser detected: $browserFound" -ForegroundColor Green
} else {
    Write-Host '[2/6] Warning: Chrome/Edge not detected in default paths (PDF Drive upload needs Chrome/Edge).' -ForegroundColor Yellow
    Write-Host '      Download Google Chrome: https://www.google.com/chrome/' -ForegroundColor Gray
}

# 3. Install npm packages
Write-Host '[3/6] Installing Node.js dependencies (npm install)...' -ForegroundColor Cyan
& npm install
if ($LASTEXITCODE -ne 0) { throw "npm install failed with exit code $LASTEXITCODE" }

# 4. Generate Prisma client & sync SQLite database schema
Write-Host '[4/6] Generating Prisma Client and pushing SQLite schema...' -ForegroundColor Cyan
& npx prisma generate
if ($LASTEXITCODE -ne 0) { throw "prisma generate failed with exit code $LASTEXITCODE" }

& npx prisma db push --skip-generate
if ($LASTEXITCODE -ne 0) { throw "prisma db push failed with exit code $LASTEXITCODE" }

# 5. Seed initial catalog safely (skips populated tables cleanly)
Write-Host '[5/6] Bootstrapping initial LabWise database & test catalog...' -ForegroundColor Cyan
& node prisma/bootstrap-seed.js
if ($LASTEXITCODE -ne 0) { throw "bootstrap-seed.js failed with exit code $LASTEXITCODE" }

# 5.5 Ensure LABWISE_AUTH_SECRET exists in .env
$envPath = Join-Path $RootDir '.env'
$envLines = if (Test-Path $envPath) { Get-Content $envPath } else { @() }
if (-not ($envLines | Where-Object { $_ -match '^\s*LABWISE_AUTH_SECRET\s*=\s*.{16,}' })) {
    $bytes = New-Object byte[] 32
    [System.Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
    $secret = ([System.BitConverter]::ToString($bytes) -replace '-', '').ToLower()
    $envLines = @($envLines | Where-Object { $_ -notmatch '^\s*LABWISE_AUTH_SECRET\s*=' }) + "LABWISE_AUTH_SECRET=$secret"
    [System.IO.File]::WriteAllLines($envPath, [string[]]$envLines)
    Write-Host '[INFO] Generated LABWISE_AUTH_SECRET in .env for signed login sessions.' -ForegroundColor Green
}

# 6. Build production Next.js bundle
Write-Host '[6/6] Building production Next.js application (npm run build)...' -ForegroundColor Cyan
& npm run build
if ($LASTEXITCODE -ne 0) { throw "npm run build failed with exit code $LASTEXITCODE" }

$lanIp = (Get-NetIPAddress -AddressFamily IPv4 -ErrorAction SilentlyContinue |
    Where-Object {
        $_.IPAddress -notlike '127.*' -and
        $_.IPAddress -notlike '169.254.*' -and
        $_.PrefixOrigin -ne 'WellKnown'
    } |
    Select-Object -First 1 -ExpandProperty IPAddress)
if (-not $lanIp) { $lanIp = '<YOUR-SERVER-IP>' }

Write-Host ''
Write-Host '==========================================================================' -ForegroundColor Green
Write-Host '  [SUCCESS] LabWise LIS v1.1.0 is installed and ready!' -ForegroundColor Green
Write-Host '==========================================================================' -ForegroundColor Green
Write-Host "  Local URL         : http://localhost:3000" -ForegroundColor White
Write-Host "  Hospital LAN URL  : http://${lanIp}:3000" -ForegroundColor White
Write-Host "  Mobile Camera URL : https://${lanIp}:3443  (when using Start-LabWise-HTTPS.bat)" -ForegroundColor Gray
Write-Host ''
Write-Host '  Default Accounts:' -ForegroundColor Yellow
Write-Host '    - Admin     : admin / admin123'
Write-Host '    - Doctor    : doctor / doctor123'
Write-Host '    - Tech      : tech / tech123'
Write-Host '    - Reception : reception / rec123'
Write-Host ''
Write-Host '  Next Steps:' -ForegroundColor Cyan
Write-Host '    1. Run Allow-Firewall.bat as Administrator (to allow LAN / mobile Wi-Fi access).'
Write-Host '    2. Double-click Start-LabWise.bat whenever you want to launch the lab server.'
Write-Host '==========================================================================' -ForegroundColor Green
