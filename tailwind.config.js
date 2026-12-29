/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        cobalt: "#0047AB",
        navy: "#0A192F",
        burgundy: "#6A1A28",
      },
    },
  },
  plugins: [],
};