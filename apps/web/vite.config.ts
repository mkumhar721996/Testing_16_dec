import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // design-system/ sits above the app folder; /results reaches the API without CORS changes.
    fs: { allow: ['../..'] },
    proxy: { '/results': 'http://localhost:3000' },
  },
});
