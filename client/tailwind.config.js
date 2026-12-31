/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        paper: {
          DEFAULT: '#FFFFFF',
          sheet: '#FFFFFF',
          warm: '#F7F8FA',
          rule: '#E6E8EE',
          deep: '#D1D5DE',
        },
        ink: {
          DEFAULT: '#111827',
          soft: '#374151',
          muted: '#6B7280',
          faint: '#9CA3AF',
        },
        cobalt: {
          DEFAULT: '#0B5CFF',
          hover: '#0047D9',
          bg: '#EFF5FF',
          border: '#C6DAFF',
        },
        terra: {
          DEFAULT: '#C95534',
          soft: '#E06B47',
          bg: '#FEF2EE',
          border: '#F7C9B9',
        },
        confirmed: {
          DEFAULT: '#0F766E',
          bg: '#F0FDFA',
          border: '#99F6E4',
        },
        unclear: {
          DEFAULT: '#B45309',
          bg: '#FFFBEB',
          border: '#FDE68A',
        },
        missing: {
          DEFAULT: '#BE123C',
          bg: '#FFF1F2',
          border: '#FECDD3',
        },
      },
      fontFamily: {
        display: ['"Plus Jakarta Sans"', '"Inter"', 'system-ui', 'sans-serif'],
        serif: ['"Plus Jakarta Sans"', '"Inter"', 'system-ui', 'sans-serif'],
        sans: ['"Inter"', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        soft: '0 2px 12px -4px rgba(17, 24, 39, 0.08), 0 1px 3px rgba(17, 24, 39, 0.04)',
        card: '0 10px 30px -18px rgba(17, 24, 39, 0.14), 0 1px 3px rgba(17, 24, 39, 0.04)',
        float: '0 20px 50px -24px rgba(17, 24, 39, 0.22)',
      },
      borderRadius: {
        paper: '12px',
      },
    },
  },
  plugins: [],
};
