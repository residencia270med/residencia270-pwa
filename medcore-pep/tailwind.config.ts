import type { Config } from "tailwindcss";
export default {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        mc: {
          navy: "#0f2a44",
          blue: "#1d5fa8",
          sky: "#e8f1fb",
          line: "#c9d4e0",
          teal: "#0e7c86",
          sel: "#2f6fd6",
        },
      },
      fontFamily: { sans: ["system-ui", "-apple-system", "Segoe UI", "Roboto", "Arial", "sans-serif"] },
    },
  },
  plugins: [],
} satisfies Config;
