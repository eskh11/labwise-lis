/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/design-system/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/lib/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/hooks/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        // Dark Mode Base
        canvas: "#050507",
        surface: "rgba(18, 18, 24, 0.72)",
        "card-glass": "rgba(28, 28, 36, 0.55)",
        "card-hover": "rgba(38, 38, 48, 0.75)",
        pill: "rgba(255, 255, 255, 0.08)",
        "border-subtle": "rgba(255, 255, 255, 0.09)",
        "border-hover": "rgba(255, 255, 255, 0.18)",
        "border-focus": "rgba(10, 132, 255, 0.60)",

        // Light Mode Vora Design System
        "canvas-light": "#F4F4F4",
        "surface-light": "#FFFFFF",
        "card-light": "#FFFFFF",
        "card-light-hover": "#FFFFFF",
        "border-light": "#EEEEEE",
        "border-light-inner": "#F0F0F0",
        "border-light-subtle": "#EAEAEA",
        vora: {
          bg: "#F4F4F4",
          primary: "#2953E8",
          "primary-hover": "#1F43C3",
          navy: "#09268A",
          cyan: "#29D1E8",
          tint: "#EEF2FF",
          "tint-btn": "#E7ECFF",
          "tint-icon": "#ECF0FF",
          "logo-ink": "#3E486B",
          ink: "#0F0F0F",
          sub: "#404040",
          tab: "#656565",
          meta: "#595959",
          muted: "#666666",
          green: "#54D969",
          orange: "#FFAB2D",
          red: "#FF4C41",
          purple: "#9F65FF",
        },

        text: {
          primary: "#FFFFFF",
          secondary: "#9898A0",
          muted: "#5E5E68",
          // Light Mode Typography
          "light-primary": "#1E293B",
          "light-secondary": "#64748B",
          "light-muted": "#94A3B8",
        },
        brand: {
          blue: "#2953E8",
          "blue-dark": "#09268A",
        },
        accent: {
          blue: "#0A84FF",
          cyan: "#64D2FF",
          emerald: "#30D158",
          amber: "#FF9F0A",
          rose: "#FF453A",
          purple: "#BF5AF2",
        },
        traffic: {
          red: "#FF5F56",
          yellow: "#FFBD2E",
          green: "#27C93F",
        },
      },
      borderRadius: {
        '3xl': '36px',
        '2xl': '26px',
        'xl': '20px',
        'pill': '9999px',
      },
      fontFamily: {
        vora: ["var(--font-poppins)", "var(--font-cairo)", "Segoe UI", "system-ui", "sans-serif"],
        "vora-display": ["var(--font-poppins)", "var(--font-cairo)", "sans-serif"],
        arabic: ["var(--font-cairo)", "var(--font-poppins)", "Segoe UI", "Tahoma", "sans-serif"],
      },
      boxShadow: {
        glass: '0 4px 20px rgba(0, 0, 0, 0.35)',
        'glass-hover': '0 16px 36px rgba(0, 0, 0, 0.55)',
        'glow-blue': '0 0 24px rgba(10, 132, 255, 0.35)',
        // Vora SaaS Admin Design System Shadows
        'vora-card': '0 12px 23px rgba(62, 73, 84, 0.04)',
        'vora-sm': '0 4px 4px rgba(62, 73, 84, 0.04)',
        'vora-sidebar': '18px 4px 35px rgba(0, 0, 0, 0.02)',
        'vora-cta': '0 4px 20px rgba(41, 83, 232, 0.22)',
        'minimal': '0 12px 23px rgba(62, 73, 84, 0.04)',
        'minimal-hover': '0 16px 32px rgba(41, 83, 232, 0.09), 0 4px 10px rgba(62, 73, 84, 0.04)',
        'minimal-blue': '0 4px 20px rgba(41, 83, 232, 0.22)',
        'light-glass': '0 12px 23px rgba(62, 73, 84, 0.04)',
        'light-card': '0 12px 23px rgba(62, 73, 84, 0.04)',
        'light-card-hover': '0 12px 24px rgba(15, 23, 42, 0.06), 0 2px 6px rgba(15, 23, 42, 0.04)',
        'brand-blue': '0 1px 2px rgba(15, 23, 42, 0.08)',
      },
      transitionTimingFunction: {
        'spring-smooth': 'cubic-bezier(0.16, 1, 0.3, 1)',
        'spring-bouncy': 'cubic-bezier(0.34, 1.56, 0.64, 1)',
      },
      animation: {
        'pulse-subtle': 'pulseSubtle 3s ease-in-out infinite',
        'alert-pulse': 'alertPulse 1.8s ease-in-out infinite',
        'drawer-in': 'drawerIn 0.42s cubic-bezier(0.16, 1, 0.3, 1) forwards',
        'float': 'floatCard 6s ease-in-out infinite',
      },
      keyframes: {
        pulseSubtle: {
          '0%, 100%': { opacity: '1', transform: 'scale(1)' },
          '50%': { opacity: '0.85', transform: 'scale(0.99)' },
        },
        alertPulse: {
          '0%, 100%': { opacity: '1', transform: 'scale(1)' },
          '50%': { opacity: '0.6', transform: 'scale(1.05)' },
        },
        drawerIn: {
          '0%': { transform: 'translateX(100%)' },
          '100%': { transform: 'translateX(0)' },
        },
        floatCard: {
          '0%, 100%': { transform: 'translateY(0)' },
          '50%': { transform: 'translateY(-6px)' },
        },
      },
    },
  },
  plugins: [],
};
