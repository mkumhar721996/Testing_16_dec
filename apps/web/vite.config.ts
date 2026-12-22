import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // The design-system folder sits outside apps/web (its own pnpm workspace root).
  server: { fs: { allow: ['../..'] } },
});
