import {heroui} from "@heroui/react";
/** @type {import('tailwindcss').Config} */

module.exports = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx,mjs}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx,mjs}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx,mjs}',
    './components/**/*.{js,ts,jsx,tsx,mdx,mjs}',
    "./node_modules/@heroui/theme/dist/**/*.{js,ts,jsx,tsx,mjs}",
    "./node_modules/@heroui/**/node_modules/@heroui/theme/dist/**/*.{js,ts,jsx,tsx,mjs}"
  ],
  theme: {
    extend: {
      backgroundImage: {
        'gradient-radial': 'radial-gradient(var(--tw-gradient-stops))',
        'gradient-conic':
          'conic-gradient(from 180deg at 50% 50%, var(--tw-gradient-stops))',
      },
    },
  },
  darkMode: "class",
  plugins: [
    heroui()
  ],
}
