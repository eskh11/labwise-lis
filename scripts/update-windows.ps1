# LabWise LIS — Safe Windows Updater (Preserves prisma\dev.db, .env, .certs, and backups)
$ErrorActionPreference = 'Stop'

$RootDir = Split-Path -Parent $PSScriptRoot
Set-Location $RootDir

Write-Host '==========================================================================' -ForegroundColor Cyan
Write-Host '  LabWise LIS — Safe Update Utility (v1.2.0)' -ForegroundColor Cyan
Write-Host '  Automatic DB Backup + Pull Latest Release + Schema Sync + Rebuild' -ForegroundColor Gray
Write-Host '==========================================================================' -ForegroundColor Cyan
Write-Host ''

# 1. Stop any running LabWise server processes cleanly so files and SQLite are unlocked
Write-Host '[1/4] Stopping running LabWise background server processes (if any)...' -ForegroundColor Cyan
Get-CimInstance Win32_Process -ErrorAction SilentlyContinue |
    Where-Object {
        $_.Name -eq 'node.exe' -and $_.CommandLine -and (
            $_.CommandLine -like '*labwise*next*start*' -or
            $_.CommandLine -like '*labwise*scripts*https-proxy*' -or
            $_.CommandLine -like '*labwise*scripts*start-secure-server*'
        )
    } |
    ForEach-Object {
        Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue
    }
Start-Sleep -Milliseconds 600

# 2. Automatic pre-update SQLite backup
$dbPath = Join-Path $RootDir 'prisma\dev.db'
if (Test-Path $dbPath) {
    $backupDir = Join-Path $RootDir 'backups'
    if (-not (Test-Path $backupDir)) {
        New-Item -ItemType Directory -Path $backupDir | Out-Null
    }
    $stamp = Get-Date -Format 'yyyyMMdd-HHmmss'
    $backupFile = Join-Path $backupDir "pre-update-$stamp.db"
    Copy-Item -Path $dbPath -Destination $backupFile -Force
    Write-Host "[2/4] Patient database backed up safely to: backups\pre-update-$stamp.db" -ForegroundColor Green
} else {
    Write-Host '[2/4] No existing prisma\dev.db found (clean install mode).' -ForegroundColor Gray
}

# 3. Pull latest source from GitHub if installed via Git
if (Test-Path (Join-Path $RootDir '.git')) {
    $gitCmd = Get-Command git -ErrorAction SilentlyContinue
    if (-not $gitCmd) {
        throw 'Git is not installed or not in PATH. Install Git for Windows, or extract the release ZIP manually (never overwrite prisma\dev.db).'
    }

    Write-Host '[3/4] Downloading latest updates from GitHub (origin main)...' -ForegroundColor Cyan
    $dirty = & git status --porcelain --untracked-files=no
    if ($dirty) {
        Write-Host '      Saving local tracked changes cleanly with git stash...' -ForegroundColor Yellow
        & git stash push -m "labwise-pre-update-$((Get-Date -Format 'yyyyMMdd-HHmmss'))"
        if ($LASTEXITCODE -ne 0) { throw "git stash failed with exit code $LASTEXITCODE" }
    }

    & git fetch origin --tags
    if ($LASTEXITCODE -ne 0) { throw "git fetch failed with exit code $LASTEXITCODE" }

    & git pull --ff-only origin main
    if ($LASTEXITCODE -ne 0) { throw "git pull failed with exit code $LASTEXITCODE" }
} else {
    Write-Host '[3/4] Note: .git folder not found (ZIP installation).' -ForegroundColor Yellow
    Write-Host '      Make sure you extracted the new release files into this folder WITHOUT replacing prisma\dev.db, .env, .certs, or backups.' -ForegroundColor Yellow
}

# 4. Run standard dependency install, non-destructive Prisma push, auth secret check & build
Write-Host '[4/4] Upgrading dependencies, database schema, and production build...' -ForegroundColor Cyan
& (Join-Path $PSScriptRoot 'setup-windows.ps1')
if ($LASTEXITCODE -ne 0) { throw "setup-windows.ps1 failed with exit code $LASTEXITCODE" }

# 5. Create Desktop shortcut for Start-LabWise-HTTPS.bat once (if not already present)
$desktopDir = [Environment]::GetFolderPath('Desktop')
$shortcutPath = Join-Path $desktopDir 'LabWise LIS.lnk'
$httpsLauncher = Join-Path $RootDir 'Start-LabWise-HTTPS.bat'
$iconPath = Join-Path $RootDir 'public\labwise.ico'
if ((Test-Path $httpsLauncher) -and -not (Test-Path $shortcutPath)) {
    try {
        $ws = New-Object -ComObject WScript.Shell
        $sc = $ws.CreateShortcut($shortcutPath)
        $sc.TargetPath = $httpsLauncher
        $sc.WorkingDirectory = $RootDir
        if (Test-Path $iconPath) { $sc.IconLocation = "$iconPath,0" }
        $sc.Description = 'LabWise LIS - Secure HTTPS Server'
        $sc.Save()
        Write-Host "[OK] Created Desktop shortcut (one-time): $shortcutPath" -ForegroundColor Green
    } catch {
        Write-Host "[WARN] Could not auto-create Desktop shortcut. Run Create-Desktop-Shortcut.bat manually." -ForegroundColor Yellow
    }
}

Write-Host ''
Write-Host '==========================================================================' -ForegroundColor Green
Write-Host '  [SUCCESS] LabWise LIS updated safely with all patient data intact!' -ForegroundColor Green
Write-Host '==========================================================================' -ForegroundColor Green
Write-Host '  Next Steps:' -ForegroundColor Yellow
Write-Host '    1. Run Allow-Firewall.bat as Administrator (if firewall rules need updating for 3443/5000/50003).' -ForegroundColor White
Write-Host '    2. Start the server using Start-LabWise-HTTPS.bat (or the LabWise LIS desktop shortcut).' -ForegroundColor White
Write-Host '==========================================================================' -ForegroundColor Green
