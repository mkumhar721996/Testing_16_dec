import { expect, test } from '@playwright/test';

test('home page renders the app shell', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('Care Portal')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Projects' })).toBeVisible();
});
