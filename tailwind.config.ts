import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./src/**/*.{ts,tsx}",
  ],

  theme: {
    extend: {
      colors: {
        primary: {
          500: "#10b981",
          600: "#059669",
          700: "#047857",
        },
      },
    },
  },

  plugins: [],
};

export default config;