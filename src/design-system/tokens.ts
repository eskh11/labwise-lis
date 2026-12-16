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
  // Base Canvas & Surfaces (Vora SaaS Admin Design System × LabWise)
  canvas: "#F4F4F4",
  surface: "#FFFFFF",
  surfaceBorder: "#EEEEEE",
  card: "#FFFFFF",
  cardHeader: "#FEFEFE",
  cardBorder: "#F0F0F0",
  cardHover: "#FFFFFF",
  pill: "#F4F4F4",

  // Borders
  borderSubtle: "#EEEEEE",
  borderRow: "#F0F0F0",
  borderInput: "#EAEAEA",
  borderHover: "rgba(41, 83, 232, 0.35)",
  borderFocus: "#2953E8",

  // Typography
  textPrimary: "#0F0F0F",     // Hero KPI & High-contrast Ink
  textLogo: "#3E486B",        // Wordmark Ink
  textSecondary: "#404040",   // Subheadings & Labels
  textTab: "#656565",         // Tab Labels
  textMeta: "#858585",        // Secondary Meta
  textMuted: "#9B9B9B",       // Sidebar Inactive & Muted

  // Brand & Medical Accents (Vora Cobalt + Navy + Semantic Pills)
  brandBlue: "#2953E8",       // Primary CTA, Active Cobalt Bar & Links
  brandBlueHover: "#1F43C3",  // Hover State
  brandBlueDark: "#09268A",   // Deep Navy Dark Feature Cards
  accentEmerald: "#379941",   // Verified / Normal Text (#54D969 dot, #E2FFE7 bg)
  accentSlate: "#0F172A",     // Structural Dark Accents
  accentRose: "#FF4C41",      // Critical Alerts (#FFEBEB bg)
  accentAmber: "#D2843C",     // Pending / Borderline (#FFF2EB bg, #FFAB2D dot)
  accentCyan: "#29D1E8",      // Telemetry & Secondary Charts
  accentPurple: "#9F65FF",    // Analyzers / Molecular
  accentBlueSoft: "#EEF2FF",  // Primary Light Tint
  accentIconTint: "#ECF0FF",  // KPI Icon Container Tint

  // Minimal Window Controls
  trafficRed: "#FF4C41",
  trafficYellow: "#FFAB2D",
  trafficGreen: "#54D969",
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
  glass: "0 12px 23px rgba(62, 73, 84, 0.04)",
  card: "0 12px 23px rgba(62, 73, 84, 0.04)",
  cardHover: "0 16px 32px rgba(41, 83, 232, 0.08), 0 4px 10px rgba(62, 73, 84, 0.04)",
  brandBlue: "0 4px 25px rgba(67, 220, 128, 0.18)",
  sidebar: "18px 4px 35px rgba(0, 0, 0, 0.02)",
  drawer: "-16px 0 40px rgba(15, 23, 42, 0.08)",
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
