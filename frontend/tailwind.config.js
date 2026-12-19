/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          purple: '#673DE6',
          purpleDark: '#5229CC',
          blue: '#2F6BE0',
          heading: '#14122B',
          body: '#36344D',
          muted: '#66637F',
          tintPurple: '#EEEAFE',
          tintBlue: '#E4EEFF',
          border: '#E0DCF5',
          heroTop: '#9B8CF5',
          heroMid: '#C3BAFA',
          heroLow: '#E6E2FC',
        },
        status: {
          reported: '#E53935',
          progress: '#F57C00',
          fixed: '#16A34A',
        },
      },
      fontFamily: {
        sans: ['"DM Sans"', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      borderRadius: {
        card: '12px',
        btn: '10px',
      },
      borderWidth: {
        hairline: '0.5px',
      },
    },
  },
  plugins: [],
};
