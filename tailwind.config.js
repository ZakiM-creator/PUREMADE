/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: "class",
  content: ["./src/**/*.{js,jsx,ts,tsx}", "./components/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        ink: "#202124",
        muted: "#73777F",
        line: "#E2E4E8",
        canvas: "#F6F7F9",
        brand: "#252525",
        soft: "#EEF1F7",
      },
    },
  },
  plugins: [],
};
