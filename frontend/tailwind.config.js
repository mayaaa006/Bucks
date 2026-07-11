/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    extend: {
      colors: {
        paper: "#F8F4E8",
        ink: "#09090B",
        acid: "#D2E823",
      },
      fontFamily: {
        dela: ['"Dela Gothic One"', "cursive"],
        space: ['"Space Grotesk"', "sans-serif"],
      },
      boxShadow: {
        brutal: "4px 4px 0px 0px #09090B",
        "brutal-sm": "2px 2px 0px 0px #09090B",
        "brutal-lg": "8px 8px 0px 0px #09090B",
      },
    },
  },
  plugins: [],
};
