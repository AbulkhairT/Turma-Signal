import type { Config } from "tailwindcss";

/** Colors come from CSS variables (app/globals.css) so light and dark themes share one set of class names. */
const v = (name: string) => `rgb(var(--${name}) / <alpha-value>)`;

const config: Config = {
  darkMode: "class",
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}"
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["'Inter Variable'", "ui-sans-serif", "system-ui", "sans-serif"],
        display: ["'Inter Variable'", "ui-sans-serif", "system-ui", "sans-serif"]
      },
      colors: {
        paper: { DEFAULT: v("paper"), deep: v("paper-deep") },
        surface: v("surface"),
        "on-ink": v("on-ink"),
        ink: { DEFAULT: v("ink"), soft: v("ink-soft"), muted: v("ink-muted") },
        line: { DEFAULT: v("line"), strong: v("line-strong") },
        accent: { DEFAULT: v("accent"), deep: v("accent-deep"), warm: v("accent-warm") },
        startup: { 50: v("startup-50"), 200: v("startup-200"), 600: "#3B6BFF", 700: v("startup-700") },
        smb: { 50: v("smb-50"), 200: v("smb-200"), 600: "#0E9F6E", 700: v("smb-700") },
        store: { 50: v("store-50"), 200: v("store-200"), 600: "#F08C00", 700: v("store-700") },
        large: { 50: v("large-50"), 200: v("large-200"), 600: "#7C3AED", 700: v("large-700") }
      },
      boxShadow: {
        card: "0 1px 2px rgb(var(--shadow) / 0.06), 0 8px 24px -12px rgb(var(--shadow) / 0.22)",
        pop: "0 16px 48px -16px rgb(var(--shadow) / 0.4)",
        glow: "0 0 0 1px rgb(var(--accent) / 0.25), 0 10px 30px -10px rgb(var(--accent) / 0.45)"
      },
      backgroundImage: {
        aurora: "linear-gradient(135deg, rgb(var(--accent)) 0%, #8B5CF6 55%, #EC4899 100%)"
      }
    }
  },
  plugins: []
};

export default config;
