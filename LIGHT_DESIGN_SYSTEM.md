# ❄️ LabWise Pro — Apple macOS Light Glass Design System

> **Architecture & Guidelines for AI Models & Developers:**  
> This specification defines the complete **Light Mode / Frosted Glass Interface** inspired by Apple macOS / VisionOS aesthetics (clean floating capsules, frosted glass, traffic lights, deep royal blue accents, and nested rounded cards).

---

## 1. Visual Identity & Aesthetic Principles

* **Floating Canvas**: The workspace floats on a soft Apple Silk Wave mesh background (`#E8EEF5` with pastel blue ambient waves).
* **Frosted Glass Surface**: Windows and sidebars float above the canvas using `backdrop-filter: blur(34px) saturate(190%)` with a translucent white fill `rgba(255, 255, 255, 0.65)` and bright white specular border `rgba(255, 255, 255, 0.85)`.
* **Deep Royal Blue Accent**: The active navigation pill, primary CTAs, and key indicators use `#2563EB` with a soft blue elevation glow (`0 6px 18px rgba(37, 99, 235, 0.35)`).
* **Nested White Floating Cards**: Inside the glass sidebar and panels, distinct operational sections sit inside pure white capsules (`rgba(255, 255, 255, 0.82)`) with subtle shadows and `rounded-2xl` corners.
* **Apple Window Controls**: Traffic lights (Red `#FF5F56`, Yellow `#FFBD2E`, Green `#27C93F`) at the top of the sidebar.
* **Responsive Collapsible Sidebar**: Smoothly toggles between expanded (`285px`) and icon-only pill (`78px`) with spring physics.

---

## 2. Design Tokens Reference

Tokens are exported in `src/design-system/tokens.ts` under `lightColors`, `lightShadows`, and `radii`.

| Token Role | Tailwind Class / CSS | Hex / RGBA | Description |
| :--- | :--- | :--- | :--- |
| **Canvas** | `bg-canvas-light` / `.light-mode-canvas` | `#E8EEF5` | Ambient silk desktop wallpaper |
| **Glass Surface** | `.glass-light-surface` | `rgba(255, 255, 255, 0.65)` | Floating sidebar & header bar |
| **Inner Card** | `.glass-light-card` | `rgba(255, 255, 255, 0.82)` | Nested analyzers card, stat cards |
| **Inner Card Hover**| `.glass-light-card:hover` | `rgba(255, 255, 255, 0.95)` | Elevated hover card state |
| **Brand Active Pill**| `.brand-blue-pill` | `#2563EB` → `#1D4ED8` | Active navigation & primary buttons |
| **Text Primary** | `text-text-light-primary` | `#1E293B` | Dark graphite text (titles & values) |
| **Text Secondary** | `text-text-light-secondary` | `#64748B` | Slate text (labels & descriptions) |
| **Text Muted** | `text-text-light-muted` | `#94A3B8` | Section counters (`Menu: 6`), headers |
| **Status Verified** | `bg-emerald-500/15 text-emerald-700` | `#10B981` | Normal lab tests & uptime |
| **Status Warning** | `bg-amber-500/15 text-amber-700` | `#F59E0B` | In-analyzer & borderline tests |
| **Status Critical**| `bg-rose-500/15 text-rose-700` | `#EF4444` | Panic values & delta alerts |

---

## 3. Sidebar Architecture (From Reference Image)

The sidebar (`aside.glass-sidebar`) is divided into 4 stacked sections:

1. **Header**:
   * macOS Traffic lights (Red, Yellow, Green).
   * Floating toggle pill button with chevron arrow (`toggleSidebar()`).
   * User Profile Capsule: Avatar circle with gradient border, "Good Day 👋" greeting, and user name.
2. **Main Menu (`Menu: 6`)**:
   * Dashboard (`/`)
   * Lab Workstation (`/workstation`) — with critical count badge
   * Patients & MRN (`/patients`)
   * Billing & Cashier (`/billing`)
   * Quality Control (`/qc`)
   * Reports & Barcode (`/reports`)
   * *Active state uses `.brand-blue-pill` with pure white text and icon.*
3. **Connected Services / Analyzers (`Service: 3` / `Analyzers: 4`)**:
   * Nested white glass card displaying connected instruments (Roche Cobas, Sysmex, Mindray, "+ Add new device").
4. **Bottom Settings & Actions**:
   * Settings mini-dock (General, Notifications with count badge, Printer, Theme).
   * Floating Action Card: Central circular blue `+` button with "Create new order" / "Or use quick scan".

---

## 4. Page-by-Page Specifications

### 1. Dashboard (`src/app/page.tsx`)
* **Header Bar**: Floating light glass capsule containing system title, global search bar (`rounded-pill`), and "New Accession" CTA.
* **Metric Cards**: 4-column grid of `.glass-light-card` capsules showing Registered Patients, Pending Tests, Ready Results, and Active Analyzers.
* **Activity Graph**: Smooth SVG throughput curve with blue-to-emerald gradient fill and hover points.
* **Specimen Feed**: Rounded glass table with verified/critical status capsules and click-to-inspect drawer.

### 2. Patients & Reception (`src/app/patients/page.tsx`)
* **Filter Bar**: Glass pill group (All, Outpatient, Inpatient, VIP, Insurance).
* **Patient Table**: Clean white rounded rows (`rounded-xl`), patient avatar badge, MRN tag, phone, and quick "New Test Order" action button.
* **Quick Drawer**: Slides out from right with patient medical history and previous test records.

### 3. Lab Workstation (`src/app/workstation/page.tsx`)
* **Dual Panel Layout**:
  * Left Panel: Waiting sample queue with tube color indicators (Yellow Serum, Purple EDTA, Blue Citrate).
  * Right Panel: Test entry worksheet with auto-flagging (Green for normal, Bold Red for critical values exceeding reference ranges).
  * Top Action: "Validate & Release Results" in `.brand-blue-pill`.

### 4. Analyzer Hub (`src/app/analyzers/page.tsx`)
* **Device Grid**: Direct expansion of the "Service: 3" card from the reference image.
* Each analyzer shows real-time ASTM/HL7 connection status, reagent volume progress bars, and calibration countdowns.

### 5. Billing & Invoices (`src/app/billing/page.tsx`)
* **Financial Overview**: Total daily collections, pending insurance claims, discounts.
* **Invoice Table**: Patient name, requested tests, payment method pill (Cash, Visa, Insurance), and one-click receipt print.

### 6. Quality Control (`src/app/qc/page.tsx`)
* **Levey-Jennings Chart**: Visualized on a frosted glass panel with ±1SD, ±2SD, ±3SD limits and Westgard rule alert tags.

---

## 5. 📱 Full Responsive Architecture Across All Devices

The design system incorporates an adaptive responsive hierarchy conforming to **Apple Human Interface Guidelines (HIG)**:

### 📐 Breakpoint Matrix

| Device Type | Viewport Width | Sidebar Behavior | Layout Strategy |
| :--- | :--- | :--- | :--- |
| **Desktop / 4K / iMac** | `> 1280px` | Floating 285px expanded (collapsible to 78px pill) | 4-column metric grid + 1.55:1.25 dual panel split |
| **Laptops / iPad Pro Landscape** | `1024px – 1280px`| Floating 285px (auto-collapses on demand) | 2-column metrics + responsive stacked panels |
| **Tablets / iPad Portrait** | `768px – 1024px` | Slim 78px floating pill dock (saves 200px width) | 2-column metrics + single-column stacked panels |
| **Mobile Phones (iPhone / Android)**| `< 768px` | Off-canvas slide-out glass drawer with backdrop blur | 1-column touch-friendly cards + horizontal table swipe |

### 🛠️ Key Mobile & Tablet Adaptations

1. **Off-Canvas Mobile Navigation**:
   * On screens `< 768px`, the floating glass sidebar stays smoothly tucked away off-screen (`left: -320px`).
   * Tapping the top hamburger menu button slides the sidebar into view with smooth spring easing (`cubic-bezier(0.16, 1, 0.3, 1)`), backed by a frosted dimming overlay (`backdrop-filter: blur(8px)`).
   * Selecting any destination automatically closes the drawer.
2. **Touch-Target Sizing (Apple 44px Rule)**:
   * All navigation links, buttons, and action pills maintain a minimum tap target of `44px × 44px` with `active:scale-95` tactile compression.
3. **Responsive Glass Tables**:
   * Data tables (specimen feed, patients directory) automatically adopt `overflow-x: auto` with smooth momentum touch scrolling and rounded row padding.
4. **Adaptive Slide-Over Drawers**:
   * On desktop: Fixed `440px` slide-out panel from right.
   * On mobile (`< 768px`): Expands to `100%` full-screen width with a top close button and bottom sticky action buttons.

---

## 6. Live Interactive Prototype

Test and interact with the complete responsive system in your browser right now:
👉 **[apple_light_glass_prototype.html](file:///c:/Users/eskh4/Documents/Eslam/RL_CD2019SQL\RL_CD2019SQL\labwise\public\apple_light_glass_prototype.html)**

* **Desktop**: Click the chevron toggle button to switch between the 285px expanded sidebar and the 78px collapsed pill sidebar.
* **Mobile / Tablet**: Resize your browser window (or press `F12` and switch to iPhone/iPad responsive view) to test:
  * The hamburger menu button.
  * The off-canvas glass drawer with blur backdrop.
  * 1-column and 2-column responsive layout transformations.
  * The full-width diagnostic specimen drawer.
