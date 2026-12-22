import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // index.css imports the shared design system from the repository root.
  server: { fs: { allow: ['../..'] } },
});
