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

        // Light Mode Apple macOS Frosted Glass
        "canvas-light": "#E8EEF5",
        "surface-light": "rgba(255, 255, 255, 0.65)",
        "card-light": "rgba(255, 255, 255, 0.82)",
        "card-light-hover": "rgba(255, 255, 255, 0.95)",
        "border-light": "rgba(255, 255, 255, 0.85)",
        "border-light-inner": "rgba(255, 255, 255, 0.95)",
        "border-light-subtle": "rgba(0, 0, 0, 0.06)",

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
          blue: "#2563EB",
          "blue-dark": "#1D4ED8",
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
      boxShadow: {
        glass: '0 4px 20px rgba(0, 0, 0, 0.35)',
        'glass-hover': '0 16px 36px rgba(0, 0, 0, 0.55)',
        'glow-blue': '0 0 24px rgba(10, 132, 255, 0.35)',
        // Light Mode Shadows
        'light-glass': '0 20px 48px -10px rgba(30, 58, 90, 0.12), 0 1px 3px rgba(0, 0, 0, 0.04)',
        'light-card': '0 4px 20px rgba(0, 0, 0, 0.03), 0 1px 2px rgba(0, 0, 0, 0.02)',
        'light-card-hover': '0 14px 34px -6px rgba(30, 60, 100, 0.12)',
        'brand-blue': '0 6px 18px rgba(37, 99, 235, 0.35)',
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
