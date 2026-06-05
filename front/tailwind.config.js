/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        mundyr: '#4D4634',
        zoloto: '#F39200',
        'hrozove-nebo': '#293757',
        stal: '#707276',
        step: '#6A653A',
      },
      fontFamily: {
        sans: ['UAF Sans', 'Inter', 'system-ui', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
