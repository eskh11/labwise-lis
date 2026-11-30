/**
 * LabWise Pro — Apple Design System Tokens
 * Master token specifications for Dark & Light Glass Modes.
 */

export const colors = {
  // Base Canvas & Surfaces (Dark Mode)
  canvas: "#050507",
  surface: "rgba(18, 18, 24, 0.72)",
  card: "rgba(28, 28, 36, 0.55)",
  cardHover: "rgba(38, 38, 48, 0.75)",
  pill: "rgba(255, 255, 255, 0.08)",

  // Borders & Dividers
  borderSubtle: "rgba(255, 255, 255, 0.09)",
  borderHover: "rgba(255, 255, 255, 0.18)",
  borderFocus: "rgba(10, 132, 255, 0.60)",

  // Typography
  textPrimary: "#FFFFFF",
  textSecondary: "#9898A0",
  textMuted: "#5E5E68",

  // Medical & UI Accents
  accentBlue: "#0A84FF",     // Primary CTAs, active navigation, links
  accentCyan: "#64D2FF",     // Telemetry highlights, graphs
  accentEmerald: "#30D158",  // Verified results, normal ranges, uptime
  accentAmber: "#FF9F0A",    // Pending samples, warnings, borderline
  accentRose: "#FF453A",     // Critical flags, emergency alerts
  accentPurple: "#BF5AF2",   // Connected analyzers, specialized assays
} as const;

export const lightColors = {
  // Base Canvas & Surfaces (Apple macOS Light Glass Mode)
  canvas: "#E8EEF5",
  surface: "rgba(255, 255, 255, 0.65)",
  surfaceBorder: "rgba(255, 255, 255, 0.85)",
  card: "rgba(255, 255, 255, 0.82)",
  cardBorder: "rgba(255, 255, 255, 0.95)",
  cardHover: "rgba(255, 255, 255, 0.95)",
  pill: "rgba(0, 0, 0, 0.04)",

  // Borders
  borderSubtle: "rgba(0, 0, 0, 0.06)",
  borderHover: "rgba(0, 0, 0, 0.12)",
  borderFocus: "#2563EB",

  // Typography
  textPrimary: "#1E293B",     // slate-900 / dark graphite
  textSecondary: "#64748B",   // slate-500
  textMuted: "#94A3B8",       // slate-400

  // Brand & Medical Accents (from reference image)
  brandBlue: "#2563EB",       // Active pill background
  brandBlueDark: "#1D4ED8",
  accentEmerald: "#10B981",
  accentAmber: "#F59E0B",
  accentRose: "#EF4444",
  accentCyan: "#06B6D4",
  accentPurple: "#8B5CF6",

  // macOS Window Traffic Lights
  trafficRed: "#FF5F56",
  trafficYellow: "#FFBD2E",
  trafficGreen: "#27C93F",
} as const;

export const radii = {
  sm: "8px",
  md: "12px",
  lg: "16px",
  xl: "20px",
  "2xl": "26px",
  "3xl": "36px",
  pill: "9999px",
} as const;

export const shadows = {
  card: "0 4px 20px rgba(0, 0, 0, 0.35)",
  cardHover: "0 16px 36px rgba(0, 0, 0, 0.55)",
  glowBlue: "0 0 24px rgba(10, 132, 255, 0.35)",
  glowEmerald: "0 0 20px rgba(48, 209, 88, 0.30)",
  glowRose: "0 0 20px rgba(255, 69, 58, 0.35)",
} as const;

export const lightShadows = {
  glass: "0 20px 48px -10px rgba(30, 58, 90, 0.12), 0 1px 3px rgba(0, 0, 0, 0.04)",
  card: "0 4px 20px rgba(0, 0, 0, 0.03), 0 1px 2px rgba(0, 0, 0, 0.02)",
  cardHover: "0 14px 34px -6px rgba(30, 60, 100, 0.12)",
  brandBlue: "0 6px 18px rgba(37, 99, 235, 0.35)",
  drawer: "-20px 0 60px rgba(0, 0, 0, 0.12)",
} as const;

export const glass = {
  blur: "blur(28px) saturate(190%)",
  blurHeavy: "blur(34px) saturate(200%)",
  lightBlur: "blur(34px) saturate(190%)",
} as const;

export const animations = {
  // Apple Fluid Springs
  springSmooth: "cubic-bezier(0.16, 1, 0.3, 1)",
  springBouncy: "cubic-bezier(0.34, 1.56, 0.64, 1)",
  durations: {
    instant: "120ms",
    fast: "200ms",
    normal: "320ms",
    slow: "500ms",
  },
} as const;
