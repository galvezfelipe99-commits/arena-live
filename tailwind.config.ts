import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // Verde Supabase: reservado para botones principales, "EN VIVO" y estados activos.
        brand: {
          DEFAULT: "#3ECF8E",
          hover: "#10B981",
          soft: "#0F2A20",
        },
        gold: { DEFAULT: "#E5B84B", light: "#F6D365", deep: "#B8860B" },
        ink: "#050608",
        // Tema Dark Luxury: la escala zinc se invierte (50 = superficie oscura, 950 = blanco).
        white: "#0C0F14",
        zinc: {
          50: "#131822",
          100: "#161C27",
          200: "#232A36",
          300: "#2F3846",
          400: "#64748B",
          500: "#94A3B8",
          600: "#94A3B8",
          700: "#CBD5E1",
          800: "#E2E8F0",
          900: "#F1F5F9",
          950: "#FFFFFF",
        },
        surface: "#131822",
      },
      keyframes: {
        slideIn: {
          "0%": { opacity: "0", transform: "translateX(-12px)", backgroundColor: "#0F2A20" },
          "100%": { opacity: "1", transform: "translateX(0)" },
        },
        pop: {
          "0%": { transform: "scale(1)" },
          "40%": { transform: "scale(1.15)", color: "#3ECF8E" },
          "100%": { transform: "scale(1)" },
        },
        floatUp: {
          "0%": { opacity: "0", transform: "translateY(8px)" },
          "20%": { opacity: "1", transform: "translateY(0)" },
          "100%": { opacity: "0", transform: "translateY(-28px)" },
        },
      },
      animation: {
        slideIn: "slideIn 450ms ease-out",
        pop: "pop 600ms ease-out",
        floatUp: "floatUp 1600ms ease-out forwards",
      },
      fontFamily: {
        sans: ["var(--font-inter)", "ui-sans-serif", "system-ui", "sans-serif"],
        display: ["var(--font-jakarta)", "var(--font-inter)", "ui-sans-serif", "sans-serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
      },
    },
  },
  plugins: [],
};

export default config;
