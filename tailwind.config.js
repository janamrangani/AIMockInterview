/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: ["class"],
  content: [
    "./app/**/*.{js,ts,jsx,tsx}",
    "./components/**/*.{js,ts,jsx,tsx}",
    "./lib/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["var(--font-geist-sans)", "system-ui", "sans-serif"],
        mono: ["var(--font-geist-mono)", "ui-monospace", "monospace"],
      },
      colors: {
        // These shades swap between light and dark; the values are in app/globals.css
        zinc: { 50: "rgb(var(--zinc-50) / <alpha-value>)", 100: "rgb(var(--zinc-100) / <alpha-value>)", 200: "rgb(var(--zinc-200) / <alpha-value>)", 300: "rgb(var(--zinc-300) / <alpha-value>)", 400: "rgb(var(--zinc-400) / <alpha-value>)", 500: "rgb(var(--zinc-500) / <alpha-value>)", 600: "rgb(var(--zinc-600) / <alpha-value>)", 700: "rgb(var(--zinc-700) / <alpha-value>)" },
        emerald: { 50: "rgb(var(--emerald-50) / <alpha-value>)", 100: "rgb(var(--emerald-100) / <alpha-value>)", 200: "rgb(var(--emerald-200) / <alpha-value>)", 500: "rgb(var(--emerald-500) / <alpha-value>)", 600: "rgb(var(--emerald-600) / <alpha-value>)", 700: "rgb(var(--emerald-700) / <alpha-value>)" },
        amber: { 50: "rgb(var(--amber-50) / <alpha-value>)", 100: "rgb(var(--amber-100) / <alpha-value>)", 200: "rgb(var(--amber-200) / <alpha-value>)", 300: "rgb(var(--amber-300) / <alpha-value>)", 500: "rgb(var(--amber-500) / <alpha-value>)", 600: "rgb(var(--amber-600) / <alpha-value>)", 700: "rgb(var(--amber-700) / <alpha-value>)", 800: "rgb(var(--amber-800) / <alpha-value>)", 900: "rgb(var(--amber-900) / <alpha-value>)" },
        red: { 50: "rgb(var(--red-50) / <alpha-value>)", 100: "rgb(var(--red-100) / <alpha-value>)", 200: "rgb(var(--red-200) / <alpha-value>)", 300: "rgb(var(--red-300) / <alpha-value>)" },
        panel: "hsl(var(--panel))",
        border: "hsl(var(--border))",
        input: "hsl(var(--input))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        secondary: {
          DEFAULT: "hsl(var(--secondary))",
          foreground: "hsl(var(--secondary-foreground))",
        },
        destructive: {
          DEFAULT: "hsl(var(--destructive))",
          foreground: "hsl(var(--destructive-foreground))",
        },
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        card: {
          DEFAULT: "hsl(var(--card))",
          foreground: "hsl(var(--card-foreground))",
        },
        popover: {
          DEFAULT: "hsl(var(--popover))",
          foreground: "hsl(var(--popover-foreground))",
        },
      },
      borderRadius: {
        lg: "var(--radius)",
        md: "calc(var(--radius) - 2px)",
        sm: "calc(var(--radius) - 4px)",
      },
      animation: {
        marquee: "marquee 30s linear infinite",
      },
      keyframes: {
        marquee: {
          "0%": { transform: "translateX(0)" },
          "100%": { transform: "translateX(-50%)" },
        },
      },
    },
  },
  plugins: [],
};
