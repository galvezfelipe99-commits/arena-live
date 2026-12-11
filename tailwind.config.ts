import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        // Verde Supabase: reservado para botones principales, "EN VIVO" y estados activos.
        brand: {
          DEFAULT: "#3ECF8E",
          hover: "#34B97D",
          soft: "#ECFDF5",
        },
        surface: "#F8F9FA",
      },
      keyframes: {
        slideIn: {
          "0%": { opacity: "0", transform: "translateX(-12px)", backgroundColor: "#ECFDF5" },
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
