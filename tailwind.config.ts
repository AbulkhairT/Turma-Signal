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
        display: ["'Inter Variable'", "ui-sans-serif", "system-ui", "sans-serif"]
      },
      colors: {
        paper: { DEFAULT: "#F2F4F7", deep: "#E8ECF1" },
        ink: { DEFAULT: "#0B1324", soft: "#3B4556", muted: "#6B7588" },
        line: { DEFAULT: "#E3E8EF", strong: "#CBD3DE" },
        accent: { DEFAULT: "#1F5BFF", warm: "#F5A524" },
        startup: { 50: "#EEF3FF", 200: "#C7D7FE", 600: "#1F5BFF", 700: "#1847C9" },
        smb: { 50: "#E8F7F0", 200: "#B4E4CD", 600: "#0E9F6E", 700: "#0B7D57" },
        store: { 50: "#FFF5E6", 200: "#FCD9A0", 600: "#F08C00", 700: "#A65F00" },
        large: { 50: "#F3EEFF", 200: "#D9CBFE", 600: "#7C3AED", 700: "#6227CC" }
      },
      boxShadow: {
        card: "0 1px 2px rgba(11,19,36,0.06), 0 6px 20px -10px rgba(11,19,36,0.18)",
        pop: "0 12px 40px -12px rgba(11,19,36,0.35)"
      }
    }
  },
  plugins: []
};

export default config;
