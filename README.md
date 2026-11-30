# LabWise LIS — El-Obour Hospital Laboratory Information System (`v1.0.0`)

<div align="center">

![Version](https://img.shields.io/badge/version-v1.0.0-2563EB?style=for-the-badge)
![Next.js](https://img.shields.io/badge/Next.js-14.2-black?style=for-the-badge&logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-5.6-3178C6?style=for-the-badge&logo=typescript)
![Prisma](https://img.shields.io/badge/Prisma-5.22-2D3748?style=for-the-badge&logo=prisma)
![SQLite](https://img.shields.io/badge/SQLite-Local_Self--Hosted-003B57?style=for-the-badge&logo=sqlite)
![Responsive](https://img.shields.io/badge/UI-Desktop_%7C_Tablet_%7C_Mobile-10B981?style=for-the-badge)

**نظام إدارة المختبرات الطبية المتكامل — معمل مستشفى العبور للتحاليل الطبية**

*Self-hosted, fast, bilingual (Arabic / English) Laboratory Information System built for hospital labs, clinics, thermal barcode workflows, and local Wi-Fi workstations.*

</div>

---

## Key Features / المميزات الرئيسية

| Module | Highlights |
| :--- | :--- |
| **Patient Reception (`/patients`)** | Arabic primary registration with live AI/phonetic English transliteration, **Egyptian 14-digit National ID decoder** (auto-extracts Age, Gender & Governorate), mandatory Age / Gender / Insurance validation, department tracking, and cumulative patient trend history (`/patients/[id]`). |
| **Smart Test Ordering (`/orders/new`)** | Quick department profiles (`ICU Stat`, `Pre-Op`, `Diabetic`, `Oncology`, `Anemia`), instant search, pricing toggle (paid or free hospital mode), and priority flags (`Routine`, `Urgent`, `STAT`). |
| **Workstation Queue (`/workstation`)** | Daily reset queue numbers (`#1`, `#2`, ...), real-time progress bars, **Critical value alerts**, test-tube grouping, batch report printing, and responsive cards for tablets & phones. |
| **Barcode Studio (`/barcode/[orderId]`)** | Color-coded vacutainer separation (`EDTA`, `Citrate`, `Serum`, `Urine`, `Stool`, etc.), Code-128 SVG barcodes, auto-fit Arabic patient names (never truncated on `40×25mm` Zebra/Xprinter labels), hardware alignment offsets, Safe Zone presets, and A4 sheet mode. |
| **Medical Reports (`/reports/[orderId]`)** | Print-ready repeating headers/footers on A4 (`@media print`), automatic abnormality/critical flags, QR electronic report links, batch printing (`/reports/batch`), PDF generation, and **WhatsApp + Google Drive** direct report sharing. |
| **Microbiology (`/culture`)** | Specimen management, isolated organism tracking, colony counts, and full **Antibiogram** sensitivity/resistance tables (`S / I / R`). |
| **Analyzers, QC & Inventory** | Analyzer interface monitoring (`/analyzers` — Cobas c311/e411, Sysmex XN-550, Celltac G, Tosoh HPLC, GEM Premier), **Levey-Jennings QC charts** (`/qc`), reagent lot & expiry tracking (`/inventory`), billing/cashier receipts (`/billing`), and analytics (`/analytics`). |
| **Backup & Cloud Sync (`/settings`)** | Safe online **SQLite `VACUUM INTO`** backups (Manual / Daily / Weekly scheduler), one-click `.db` download, local mirror folder sync (Google Drive Desktop / OneDrive), and **Google Apps Script / OAuth 2.0** Google Drive cloud uploads. |

---

## Prerequisites & Download Links / المتطلبات الأساسية للتشغيل على أي جهاز

Before downloading and running LabWise on a new Windows hospital computer, make sure these prerequisites are installed:

| Requirement | Required? | Direct Official Download | PowerShell (`winget`) Install Command |
| :--- | :---: | :--- | :--- |
| **Node.js (v20 or v22 LTS)** | **Required** | [Download Node.js LTS](https://nodejs.org/) | `winget install --id OpenJS.NodeJS.LTS -e --source winget --accept-package-agreements --accept-source-agreements` |
| **Git for Windows** | **Required** *(for `git clone` & updates)* | [Download Git for Windows](https://git-scm.com/download/win) | `winget install --id Git.Git -e --source winget --accept-package-agreements --accept-source-agreements` |
| **Google Chrome** *(or Microsoft Edge)* | **Recommended** *(already built into Windows 10/11; needed for PDF export & printing)* | [Download Google Chrome](https://www.google.com/chrome/) | `winget install --id Google.Chrome -e --source winget --accept-package-agreements --accept-source-agreements` |
| **GitHub CLI (`gh`)** | *Optional* *(for easy GitHub login/cloning of private repos)* | [Download GitHub CLI](https://cli.github.com/) | `winget install --id GitHub.cli -e --source winget --accept-package-agreements --accept-source-agreements` |

### One-Line PowerShell Prerequisites Installer (Windows 10 / 11)

Open **PowerShell** on any new hospital PC and paste this block to install **Git**, **Node.js LTS**, and **Google Chrome** automatically:

```powershell
winget install --id Git.Git -e --source winget --accept-package-agreements --accept-source-agreements
winget install --id OpenJS.NodeJS.LTS -e --source winget --accept-package-agreements --accept-source-agreements
winget install --id Google.Chrome -e --source winget --accept-package-agreements --accept-source-agreements
```

*(If `winget` is missing on an older Windows PC, download Git from https://git-scm.com/download/win and Node.js LTS from https://nodejs.org/ using your browser.)*

> **Important:** After installing Git and Node.js for the first time, **close and reopen** PowerShell/Command Prompt so `git` and `node` are available on `PATH`.

---

## Fast Installation on Any Hospital PC / التثبيت السريع على أي جهاز بالمعمل

### Option A: 1-Click Automated Setup (Recommended)

1. Clone the repository into a clean folder (e.g. `C:\LabWise`):
   ```powershell
   git clone https://github.com/<YOUR-GITHUB-USERNAME>/<YOUR-REPO-NAME>.git C:\LabWise
   cd C:\LabWise
   ```
   *(If your GitHub repository is Private, sign in once with `gh auth login` or GitHub Desktop before cloning.)*

2. Double-click **`Install-LabWise.bat`** inside `C:\LabWise` *(or run `powershell -ExecutionPolicy Bypass -File scripts\setup-windows.ps1`)*.
   - Automatically verifies **Node.js** & **Chrome/Edge**.
   - Installs dependencies (`npm install`).
   - Generates Prisma Client & initializes the SQLite database (`npx prisma generate` + `npx prisma db push`).
   - Seeds the full test catalog, reference ranges, hospital departments, quick-order panels, initial reagents, and default accounts (`npm run db:seed:all`).
   - Compiles the optimized production build (`npm run build`).

3. Double-click **`Start-LabWise.bat`** to launch LabWise at `http://localhost:3000`.

---

### Option B: Manual Step-by-Step Terminal Setup

```powershell
# 1. Clone from GitHub
git clone https://github.com/<YOUR-GITHUB-USERNAME>/<YOUR-REPO-NAME>.git C:\LabWise
cd C:\LabWise

# 2. (Optional) Copy environment template only if using Gemini AI / Drive OAuth env vars
Copy-Item .env.example .env

# 3. Install npm dependencies
npm install

# 4. Initialize SQLite database & seed hospital test catalog + default users
npx prisma generate
npx prisma db push
npm run db:seed:all

# 5. Build & start production server
npm run build
npm run start
```

---

## Hospital Network (Wi-Fi / LAN) & Mobile Camera Setup

1. **Allow Windows Firewall Ports (One-Time Setup):**
   - Right-click **`Allow-Firewall.bat`** → **Run as administrator**.
   - Opens inbound TCP ports `3000` (HTTP) and `3443` (LAN HTTPS).

2. **Desktop / Reception PCs on Wi-Fi:**
   - Open the LAN URL printed by `Start-LabWise.bat` (e.g. `http://192.168.1.10:3000`).

3. **Phones / Tablets Camera Barcode Scanner (`https://...:3443`):**
   - Mobile browsers require HTTPS for live camera access (`html5-qrcode`) over Wi-Fi.
   - Launch **`Start-LabWise-HTTPS.bat`** instead of `Start-LabWise.bat`.
   - On phones/tablets, open `https://<SERVER-LAN-IP>:3443` (and download the local root certificate from `https://<SERVER-LAN-IP>:3443/api/mobile-cert` if needed).

---

## Default Login Accounts / بيانات الدخول الافتراضية

| Role | Username | Default Password |
| :--- | :--- | :--- |
| **System Administrator** | `admin` | `admin123` |
| **Consultant Pathologist** | `doctor` | `doctor123` |
| **Medical Technologist** | `tech` | `tech123` |
| **Receptionist** | `reception` | `rec123` |

> ⚠️ Change default passwords before deploying in production environments.

---

## Zebra / Thermal Printer Recommended Settings (`40×25mm`)

When printing stickers from `/barcode/[orderId]`:
- **Mode:** Thermal Roll (`رول حراري`) — Default preset **`40 × 25 مم ⭐ (Safe Zone)`**
- **Browser Print Dialog (`Ctrl + P`):**
  - Paper Size: Match label roll (`40×25mm` or custom `40mm × 25mm`)
  - Margins: **None (`بدون هوامش`)**
  - Scale: **100% / Default**
  - Headers and footers: **Off**

---

## Backing Up & Moving Your Lab Data Between PCs

- Your database is a single portable file: `prisma/dev.db` *(excluded from GitHub via `.gitignore` for patient privacy & security)*.
- To move existing patients, orders, and customized ranges from one PC to a new PC installed from GitHub:
  1. Go to **Settings → Backup & Google Drive** and click **تحميل نسخة فورية (.db)** (or copy `prisma/dev.db`).
  2. Paste it into `prisma/dev.db` on the new PC, then run **`Start-LabWise.bat`**.

---

## Optional Environment Variables (`.env`)

LabWise runs locally with zero `.env` configuration. Optional variables in [`.env.example`](.env.example):
- `PORT` — HTTP server port (default `3000`)
- `HTTPS_PORT` — Mobile LAN HTTPS proxy port (default `3443`)
- `GEMINI_API_KEY` — Optional Google Gemini key for AI Arabic-to-English patient name transliteration (built-in phonetic fallback works offline)
- `GOOGLE_CLIENT_ID` / `GOOGLE_CLIENT_SECRET` — Optional Google Drive OAuth credentials (UI also supports Google Apps Script & Local Sync Folder)
- `LABWISE_CHROME_PATH` — Custom Chrome/Edge path for headless report PDF generation

---

## Updating to Newer Releases / تحديث النسخة مستقبلاً

On any hospital PC installed from GitHub:

```powershell
cd C:\LabWise
git pull origin main
npm install
npx prisma generate
npx prisma db push
npm run build
```

Then start normally with `Start-LabWise.bat` (your `prisma/dev.db` patient data and `backups/` remain untouched).

---

**Release:** `v1.0.0` • Built with Next.js 14, React 18, TypeScript, Tailwind CSS, Prisma & SQLite.
