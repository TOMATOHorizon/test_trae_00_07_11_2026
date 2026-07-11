/** @type {import('tailwindcss').Config} */

export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    container: {
      center: true,
    },
    extend: {
      colors: {
        // 基底
        ink: {
          950: "#0A0E0F",
          900: "#0E1315",
          850: "#121819",
          800: "#161D1F",
          750: "#1B2326",
          700: "#232C30",
          600: "#2E393D",
          500: "#3D4A4F",
          400: "#5A6A70",
          300: "#8B95A1",
          200: "#B8C0C8",
          100: "#DDE3E8",
        },
        // 磷光青绿（主色）
        phosphor: {
          400: "#4FE8AC",
          500: "#3DDC97",
          600: "#2BB57C",
          700: "#1F8A5E",
          glow: "rgba(61, 220, 151, 0.45)",
        },
        // 琥珀（Pi Agent）
        amber: {
          400: "#FFC76B",
          500: "#F5B14C",
          600: "#D8942B",
          glow: "rgba(245, 177, 76, 0.4)",
        },
        // 信号红
        signal: {
          400: "#FF7A7A",
          500: "#FF5C5C",
          600: "#E03B3B",
        },
        // 信息蓝（群聊）
        info: {
          400: "#5BA8F5",
          500: "#3B8EE0",
        },
      },
      fontFamily: {
        sans: ['Sora', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        'phosphor': '0 0 0 1px rgba(61, 220, 151, 0.3), 0 0 20px rgba(61, 220, 151, 0.25)',
        'amber': '0 0 0 1px rgba(245, 177, 76, 0.3), 0 0 20px rgba(245, 177, 76, 0.2)',
        'inset-line': 'inset 0 1px 0 0 rgba(255, 255, 255, 0.04)',
      },
      animation: {
        'pulse-dot': 'pulse-dot 1.6s ease-in-out infinite',
        'scan': 'scan 3s linear infinite',
        'fade-in-down': 'fade-in-down 0.4s ease-out',
        'blink': 'blink 1.2s steps(2, start) infinite',
        'shimmer': 'shimmer 2.5s linear infinite',
      },
      keyframes: {
        'pulse-dot': {
          '0%, 100%': { opacity: '1', transform: 'scale(1)' },
          '50%': { opacity: '0.4', transform: 'scale(0.85)' },
        },
        'scan': {
          '0%': { transform: 'translateY(-100%)' },
          '100%': { transform: 'translateY(100%)' },
        },
        'fade-in-down': {
          '0%': { opacity: '0', transform: 'translateY(-8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        'blink': {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0' },
        },
        'shimmer': {
          '0%': { backgroundPosition: '-200% 0' },
          '100%': { backgroundPosition: '200% 0' },
        },
      },
      backgroundImage: {
        'grid-faint': 'linear-gradient(rgba(61, 220, 151, 0.04) 1px, transparent 1px), linear-gradient(90deg, rgba(61, 220, 151, 0.04) 1px, transparent 1px)',
        'noise': "url(\"data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.9' numOctaves='3'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)' opacity='0.5'/%3E%3C/svg%3E\")",
      },
    },
  },
  plugins: [],
};
