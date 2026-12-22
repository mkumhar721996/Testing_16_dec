import { defineConfig } from '@playwright/test';

const port = 4173;

export default defineConfig({
  testDir: './e2e',
  use: { baseURL: `http://127.0.0.1:${port}` },
  webServer: {
    command: `pnpm run build && pnpm exec vite preview --host 127.0.0.1 --port ${port} --strictPort`,
    url: `http://127.0.0.1:${port}`,
    env: {
      VITE_AUTH0_DOMAIN: 'e2e-tenant.example.auth0.com',
      VITE_AUTH0_CLIENT_ID: 'e2e-client',
      VITE_AUTH0_AUDIENCE: 'https://api.clinic-care.example',
    },
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
