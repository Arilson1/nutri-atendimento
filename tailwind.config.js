/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: { DEFAULT: "#5C4A45", dark: "#463733", light: "#EBE2DC", soft: "#F7F3EF" },
        accent: "#D4B26A",
      },
    },
  },
  plugins: [],
};
