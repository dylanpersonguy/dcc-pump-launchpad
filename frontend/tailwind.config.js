/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        dcc: {
          primary: "#6C5CE7",
          secondary: "#A29BFE",
          accent: "#00CEC9",
          dark: "#0A0A1A",
          card: "#12122A",
          border: "#1E1E3F",
          green: "#00B894",
          red: "#E17055",
          text: "#DFE6E9",
          muted: "#636E72",
        },
      },
      fontFamily: {
        sans: ["Inter", "system-ui", "sans-serif"],
        mono: ["JetBrains Mono", "monospace"],
      },
    },
  },
  plugins: [],
};
