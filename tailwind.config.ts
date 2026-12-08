import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Qp Digital light theme — warm cream surfaces, deep gold accent, dark
        // brown text (matches qp-digital.co.uk). Token names are kept from the
        // earlier dark theme so every page picks the new look up automatically:
        //   ink   = page/surface backgrounds (now light)
        //   cream = text colours (now dark)
        //   gold  = accent, darkened so it reads on light backgrounds
        ink: {
          DEFAULT: "#FBF8F1", // page background
          soft: "#F4EEDF", // header/footer, slightly deeper
          card: "#FFFFFF", // card surfaces
          border: "#E7DDC9", // hairline borders
        },
        gold: {
          100: "#F7EBCB",
          200: "#C99A47",
          300: "#8F5F22", // accent text + primary buttons
          400: "#A06C22",
          500: "#B8862F",
          600: "#C9A25A",
          700: "#7A4F1B",
        },
        cream: {
          DEFAULT: "#2B2217", // primary text
          dim: "#6B5F4D", // secondary text
        },
      },
      fontFamily: {
        sans: ["var(--font-body)", "ui-sans-serif", "system-ui", "sans-serif"],
        display: ["var(--font-display)", "var(--font-body)", "sans-serif"],
        serif: ["var(--font-wordmark)", "ui-serif", "Georgia", "serif"],
        mono: ["var(--font-mono)", "ui-monospace", "SFMono-Regular", "monospace"],
      },
    },
  },
  plugins: [],
};

export default config;
