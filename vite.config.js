import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// Strict Tailwind v4 Vite plugin configuration — zero PostCSS
export default defineConfig({
  plugins: [react(), tailwindcss()],
});
