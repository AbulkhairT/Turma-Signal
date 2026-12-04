import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}"
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ["'Inter Variable'", "ui-sans-serif", "system-ui", "sans-serif"],
        display: ["'Fraunces Variable'", "ui-serif", "Georgia", "serif"]
      },
      colors: {
        paper: { DEFAULT: "#FBF8F3", deep: "#F3EEE6" },
        ink: { DEFAULT: "#1D1B19", soft: "#4A4540", muted: "#6F6860" },
        line: { DEFAULT: "#E6DFD4", strong: "#D3C9BA" },
        land: "#ECE5DA",
        startup: { 50: "#EEF0FF", 200: "#C9CEFB", 600: "#4F46E5", 700: "#4338CA" },
        smb: { 50: "#E7F5F1", 200: "#B5E0D5", 600: "#0F8A7A", 700: "#0F766E" },
        store: { 50: "#FDF0E4", 200: "#F6CFA8", 600: "#D06A14", 700: "#A5520C" }
      },
      boxShadow: {
        card: "0 1px 2px rgba(29,27,25,0.05), 0 4px 16px -8px rgba(29,27,25,0.12)",
        pop: "0 8px 30px -10px rgba(29,27,25,0.35)"
      }
    }
  },
  plugins: []
};

export default config;
