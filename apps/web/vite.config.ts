import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const designSystem = fileURLToPath(new URL('../../design-system', import.meta.url));

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: { alias: { '@design-system': designSystem } },
  server: { fs: { allow: ['../..'] } },
});
