/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      boxShadow: {
        soft: "0 12px 35px rgba(15, 23, 42, .08)"
      }
    }
  },
  plugins: []
};
