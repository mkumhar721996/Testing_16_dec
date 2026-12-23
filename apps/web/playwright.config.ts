import { defineConfig } from '@playwright/test';

const port = 4173;

export default defineConfig({
  testDir: './e2e',
  use: { baseURL: `http://127.0.0.1:${port}` },
  webServer: {
    // The build gets an interim clinician session; the availability e2e stubs the API routes.
    command: `pnpm exec tsc -b && pnpm exec vite build --mode e2e && pnpm exec vite preview --host 127.0.0.1 --port ${port} --strictPort`,
    env: {
      VITE_USER_ID: 'c1',
      VITE_USER_NAME: 'Dr Priya Raman',
      VITE_USER_ROLE: 'clinician',
      VITE_ACCESS_TOKEN: 'fake-token',
    },
    url: `http://127.0.0.1:${port}`,
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
