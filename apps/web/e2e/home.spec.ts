import { expect, test } from '@playwright/test';

test('home page renders the heading', async ({ page }) => {
  await page.route('**/readings', (route) => route.fulfill({ json: [] }));
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'My health readings' })).toBeVisible();
});
