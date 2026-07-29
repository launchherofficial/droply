import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./app/**/*.{ts,tsx}", "./components/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        droply: {
          cream: "#FFF8F3",
          panel: "#FFFDFB",
          card: "#FFFFFF",
          lightPink: "#FFE6EC",
          pink: "#F65B83",
          pinkHover: "#E94D73",
          roseBorder: "#F4C8D2",
          espresso: "#3A1F16",
          brown: "#6B4536",
          muted: "#9C7568",
          border: "#EEDDD4",
          success: "#6C9A63",
          successBg: "#EEF7EA",
          warning: "#D99A3D",
          warningBg: "#FFF4DF",
          danger: "#E9566F",
          dangerBg: "#FFE8ED",
          successText: "#6C9A63",
          warningText: "#D99A3D",
          softBrown: "#6B4536",
          sidebar: "#FFFDFB"
        }
      },
      boxShadow: {
        soft: "0 14px 35px rgba(58,31,22,.06)",
        panel: "0 20px 50px rgba(58,31,22,.08)"
      },
      borderRadius: {
        panel: "18px"
      },
      fontFamily: {
        serif: ["var(--font-heading)", "Georgia", "serif"],
        sans: ["var(--font-body)", "ui-sans-serif", "system-ui", "sans-serif"]
      }
    }
  },
  plugins: []
};
export default config;
