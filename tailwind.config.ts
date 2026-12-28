import type { Config } from "tailwindcss";

/**
 * DualCurve frontend — brand system v3 (BNB).
 *
 * Cool near-black surfaces, BNB gold as primary + a tempered
 * cobalt as accent — the SmallCurve carries the brand color
 * (frequent, warm) and the LargeCurve keeps the cooler tone
 * (rare, precise). Blue is dialed back so yellow dominates.
 *
 *   --bg:        #08090B     near-black
 *   --bg-2:      #0C0E12     elevated surface
 *   --panel:     #0F1217     cards
 *   --line:      #1A1E25     hairline border
 *   --line-2:    #262B34     active border
 *   --fg:        #ECEFF3     ink
 *   --fg-dim:    #8B94A1     secondary ink
 *   --fg-faint:  #555D6A     muted
 *   --brand:     #F0B90B     BNB gold — brand + SmallCurve + CTAs
 *   --brand-deep:#C99A08
 *   --cool:      #4B85FF     tempered cobalt — LargeCurve only
 *   --glow:      rgba(240,185,11,.45)
 */
const config: Config = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        bg: "#08090B",
        surface: {
          DEFAULT: "#0F1217",
          elevated: "#0C0E12",
        },
        border: {
          DEFAULT: "#1A1E25",
          active: "#262B34",
        },
        text: {
          DEFAULT: "#ECEFF3",
          secondary: "#8B94A1",
          muted: "#555D6A",
          faint: "#262B34",
        },
        accent: {
          // SmallCurve = BNB gold (frequent, warm)
          primary: "#F0B90B",
          "primary-dim": "#C99A08",
          // LargeCurve = tempered cobalt (rare, cool)
          secondary: "#4B85FF",
          "secondary-dim": "#3B6FE0",
        },
        base: {
          DEFAULT: "#F0B90B",  // brand / CTAs
          deep: "#C99A08",
          glow: "rgba(240,185,11,.45)",
        },
        warn: "#f59e0b",
        danger: "#ef4444",
        strike: "#ff3344",
        ok: "#F7D24B",
      },
      fontFamily: {
        sans: [
          "Space Grotesk",
          "system-ui",
          "-apple-system",
          "Segoe UI",
          "Roboto",
          "sans-serif",
        ],
        mono: [
          "JetBrains Mono",
          "IBM Plex Mono",
          "ui-monospace",
          "SFMono-Regular",
          "Menlo",
          "Consolas",
          "monospace",
        ],
        display: [
          "Space Grotesk",
          "system-ui",
          "sans-serif",
        ],
      },
      letterSpacing: {
        tight: "-0.025em",
        wider: "0.08em",
        widest2: "0.18em",
        eyebrow: "0.34em",
      },
      keyframes: {
        blink: {
          "0%,49%": { opacity: "1" },
          "50%,100%": { opacity: "0" },
        },
      },
      animation: {
        blink: "blink 1.1s steps(1) infinite",
      },
    },
  },
  plugins: [],
};

export default config;
