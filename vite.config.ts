import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

const backend = { '/api/': 'http://127.0.0.1:4174' };
export default defineConfig({
  base: process.env.PORTFOLIO_BASE || '/',
  plugins: [react(), tailwindcss()],
  server: { proxy: backend },
  preview: { proxy: backend },
});
