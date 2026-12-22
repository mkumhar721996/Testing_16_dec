import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // The design-system stylesheets live at the repository root, outside this app.
  server: { fs: { allow: ['../..'] } },
});
