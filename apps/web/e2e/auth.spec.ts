import { expect, test } from '@playwright/test';

const AUTH0_DOMAIN = 'e2e-tenant.example.auth0.com';

test('signing in with no session goes to the Auth0 sign-in page', async ({ page }) => {
  await page.route(`https://${AUTH0_DOMAIN}/**`, (route) =>
    route.fulfill({ contentType: 'text/html', body: '<h1>Auth0 sign-in page</h1>' }),
  );

  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Sign in' })).toBeVisible();
  await page.getByRole('button', { name: 'Sign in' }).click();

  await page.waitForURL(new RegExp(`^https://${AUTH0_DOMAIN}/authorize`));
});
