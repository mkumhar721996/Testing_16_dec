import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // The design system lives at the repository root, outside the app.
  server: { fs: { allow: ['../..'] } },
});
