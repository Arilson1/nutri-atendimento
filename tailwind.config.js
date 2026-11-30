/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: { DEFAULT: "#17594A", dark: "#0F4034", light: "#DCEBE4", soft: "#F2F8F5" },
        accent: "#E0A526",
      },
    },
  },
  plugins: [],
};
