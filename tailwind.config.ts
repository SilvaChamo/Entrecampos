import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './src/pages/**/*.{js,ts,jsx,tsx,mdx}',
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
    './src/lib/share.ts',
  ],
  theme: {
    extend: {
      colors: {
        'entrecampos-green': '#2E7D32',
        'entrecampos-brown': '#795548',
        'entrecampos-bg': '#FAFAFA',
        'entrecampos-text': '#212121',
        // Paleta da página institucional (variáveis definidas na própria página, a partir das cores do painel)
        inst: Object.fromEntries(['verde', 'claro', 'vermelho', 'escuro', 'titulo', 'hover', 'suave', 'suave2'].map((n) => [n, `rgb(var(--i-${n}) / <alpha-value>)`])),
      },
    },
  },
  plugins: [],
};

export default config;