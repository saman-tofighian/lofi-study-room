/** @type {import("tailwindcss").Config} */
module.exports = {
  content: ['./app/**/*.{js,jsx}', './components/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: { ink: '#150F1C', amber: '#FFB45E', rose: '#FF7D8E', cream: '#F6EADB', mint: '#7BE0B2' },
      fontFamily: { sans: ['Vazirmatn', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'] },
    },
  },
  plugins: [],
};
