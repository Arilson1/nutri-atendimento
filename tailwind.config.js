/** @type {import('tailwindcss').Config} */
const v = (n) => `rgb(var(--${n}) / <alpha-value>)`;
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      fontFamily: { sans: ["Inter", "ui-sans-serif", "system-ui", "sans-serif"] },
      colors: {
        brand: { DEFAULT: v("brand"), dark: v("brand-dark"), light: v("brand-light"), soft: v("brand-soft") },
        accent: v("accent"),
      },
    },
  },
  plugins: [],
};
