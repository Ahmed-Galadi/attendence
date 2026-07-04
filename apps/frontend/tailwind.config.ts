import type { Config } from 'tailwindcss';

const config: Config = {
  content: ['./src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // Brand accent — strong blue (255c99 / 7ea3cc).
        primary: {
          50: '#eef4fa',
          100: '#d8e6f3',
          200: '#b7d0e9',
          300: '#7ea3cc',
          400: '#4f80b8',
          500: '#3269a4',
          600: '#255c99',
          700: '#1f4d80',
          800: '#1d4271',
          900: '#1b3a63',
          950: '#12273f',
        },
        // Near-black neutrals — dark end anchored on 262626 (sidebar/login).
        gray: {
          50: '#f7f7f7',
          100: '#ededed',
          200: '#dfdfdf',
          300: '#c8c8c8',
          400: '#9a9a9a',
          500: '#6f6f6f',
          600: '#525252',
          700: '#3d3d3d',
          800: '#2e2e2e',
          900: '#262626',
          950: '#171717',
        },
      },
      fontFamily: {
        sans: ['var(--font-inter)', 'ui-sans-serif', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        xl: '0.875rem',
        '2xl': '1.125rem',
      },
      boxShadow: {
        soft: '0 1px 2px 0 rgb(15 23 42 / 0.04), 0 1px 3px 0 rgb(15 23 42 / 0.06)',
        card: '0 1px 3px 0 rgb(15 23 42 / 0.06), 0 1px 2px -1px rgb(15 23 42 / 0.08)',
        elevated: '0 10px 25px -5px rgb(15 23 42 / 0.10), 0 8px 10px -6px rgb(15 23 42 / 0.06)',
        glow: '0 0 0 1px rgb(79 70 229 / 0.10), 0 4px 16px -2px rgb(79 70 229 / 0.20)',
      },
      keyframes: {
        slideUp: {
          from: { opacity: '0', transform: 'translateY(0.75rem)' },
          to: { opacity: '1', transform: 'translateY(0)' },
        },
        fadeIn: {
          from: { opacity: '0' },
          to: { opacity: '1' },
        },
        scaleIn: {
          from: { opacity: '0', transform: 'scale(0.96)' },
          to: { opacity: '1', transform: 'scale(1)' },
        },
      },
      animation: {
        'slide-up': 'slideUp 0.25s ease-out',
        'fade-in': 'fadeIn 0.2s ease-out',
        'scale-in': 'scaleIn 0.18s ease-out',
      },
    },
  },
  plugins: [],
};

export default config;
