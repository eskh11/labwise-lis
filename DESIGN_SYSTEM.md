# 🧬 LabWise Pro — Apple Design System & Motion Specification

> **For AI Models, Developers & Designers:** This document is the single source of truth for all UI design and frontend development across the LabWise laboratory information system. Every new page, modal, or component must strictly conform to these rules.

---

## 1. Aesthetic Philosophy

The design language embodies **Apple Pro Medical Software**:
* **Pure Dark Canvas**: Deep `#050507` backdrop with subtle ambient light gradients (`accent-blue` and `accent-purple` radial glows).
* **Glassmorphism**: Frosted glass surfaces using `backdrop-filter: blur(28px) saturate(190%)` paired with delicate `1px` white specular borders (`rgba(255, 255, 255, 0.09)`).
* **Fluid Apple Springs**: No robotic linear transitions. All micro-interactions use `cubic-bezier(0.16, 1, 0.3, 1)`.
* **Tactile Feedback**: Interactive elements gently depress (`active:scale-95`) when clicked and elevate (`hover:-translate-y-1`) with soft drop shadows when hovered.
* **Pill-Shaped Controls**: High-contrast, clean pill buttons (`rounded-pill`).

---

## 2. Core Tokens & CSS Variables

Tokens are declared in `src/design-system/tokens.ts` and configured in `tailwind.config.ts`.

### Color Palette

| Token | Class / Variable | Hex / RGBA | Role |
| :--- | :--- | :--- | :--- |
| **Canvas** | `bg-canvas` | `#050507` | Entire viewport background |
| **Surface** | `bg-surface` | `rgba(18, 18, 24, 0.72)` | Sidebar navigation, search bar |
| **Card Glass** | `bg-card-glass` | `rgba(28, 28, 36, 0.55)` | Stat containers, tables, charts |
| **Card Hover** | `bg-card-hover` | `rgba(38, 38, 48, 0.75)` | Hover state of glass cards |
| **Border Subtle** | `border-border-subtle` | `rgba(255, 255, 255, 0.09)` | Default glass outline |
| **Border Focus** | `border-border-focus` | `rgba(10, 132, 255, 0.60)` | Active inputs / selections |
| **Text Primary** | `text-text-primary` | `#FFFFFF` | Main titles, values, numbers |
| **Text Secondary**| `text-text-secondary`| `#9898A0` | Subtitles, labels, descriptions |
| **Text Muted** | `text-text-muted` | `#5E5E68` | Table headers, timestamps, units |
| **Accent Blue** | `text-accent-blue` / `bg-accent-blue` | `#0A84FF` | CTAs, active indicators, links |
| **Accent Emerald**| `text-accent-emerald` | `#30D158` | Normal test ranges, verified status |
| **Accent Amber** | `text-accent-amber` | `#FF9F0A` | Pending, in-progress, warning |
| **Accent Rose** | `text-accent-rose` | `#FF453A` | Critical laboratory flags |
| **Accent Cyan** | `text-accent-cyan` | `#64D2FF` | Telemetry graphs, badges |
| **Accent Purple**| `text-accent-purple` | `#BF5AF2` | Connected analyzers |

---

## 3. Motion & Animation Standards

Apple-style physics are defined as Tailwind transition utilities:

* **Smooth Spring (Default)**: `ease-spring-smooth` (`cubic-bezier(0.16, 1, 0.3, 1)`)
  * Use for: Card elevation, drawer open/close, hover states.
* **Bouncy Spring**: `ease-spring-bouncy` (`cubic-bezier(0.34, 1.56, 0.64, 1)`)
  * Use for: Icon hover scales, notification popups, toggle switches.
* **Tactile Press**: `active:scale-95` on all buttons and clickable items.
* **Alert Pulse**: `animate-alert-pulse`
  * Applied automatically to critical laboratory results.
* **Drawer Slide-in**: `animate-drawer-in` (`0.42s ease-spring-smooth`).

---

## 4. Component Library (`@/components/ui`)

Every component is modular, fully typed with TypeScript, and exports from `@/components/ui`.

### 1. Card
Frosted glass container with top specular highlight and hover physics.
```tsx
import { Card } from "@/components/ui";

<Card hoverable={true}>
  <h3 className="text-lg font-bold text-white">Specimen Analysis</h3>
  <p className="text-sm text-text-secondary">Cobas 8000 Series</p>
</Card>
```

### 2. Button
Pill-shaped CTA button with smooth click press scaling.
```tsx
import { Button } from "@/components/ui";

<Button variant="primary" size="md">Add Accession</Button>
<Button variant="secondary" size="sm">Filter</Button>
<Button variant="danger" size="md">Reject Specimen</Button>
```

### 3. Badge
Status badge with color-coded dot indicator and alert pulse for critical values.
```tsx
import { Badge } from "@/components/ui";

<Badge variant="completed">Verified</Badge>
<Badge variant="pending">In Analyzer</Badge>
<Badge variant="critical">Critical High (3.8 mg/dL)</Badge>
```

### 4. StatCard
Four-quadrant metric card with trend delta and icon highlight.
```tsx
import { StatCard } from "@/components/ui";

<StatCard
  title="Registered Patients"
  value="2,847"
  trend={{ value: "14% vs wk", isUp: true }}
  icon={<PatientIcon />}
/>
```

### 5. Input / SearchBar
Glassmorphic input with glowing border on focus.
```tsx
import { Input } from "@/components/ui";

<Input 
  placeholder="Search by MRN, barcode, or patient name..." 
  icon={<SearchIcon />} 
/>
```

### 6. Drawer
Slide-over panel for specimen details and rapid test verification.
```tsx
import { Drawer, Button } from "@/components/ui";

<Drawer 
  isOpen={isDrawerOpen} 
  onClose={() => setIsDrawerOpen(false)} 
  title="Specimen #4095 - Cardiac Troponin"
  subtitle="Patient: Marcus Vance | MRN-90219"
  footer={
    <div className="flex gap-3">
      <Button variant="primary" className="flex-1">Sign & Release</Button>
      <Button variant="secondary" onClick={() => setIsDrawerOpen(false)}>Close</Button>
    </div>
  }
>
  <div>Detailed diagnostic parameters...</div>
</Drawer>
```

---

## 5. Instructions for AI Models

When generating or modifying any UI in this codebase:
1. Always import UI primitives from `@/components/ui`.
2. Do not use raw white backgrounds or standard generic tables; wrap tables inside a `Card` or `.glass-panel`.
3. Use the defined semantic colors (e.g. `text-accent-rose` for critical lab values, never arbitrary hex).
4. Maintain `active:scale-95` on all clickable interactive items.
