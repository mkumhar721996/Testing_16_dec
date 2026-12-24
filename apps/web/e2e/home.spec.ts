import { expect, test } from '@playwright/test';

test('home page renders the doses heading and mark controls', async ({ page }) => {
  await page.route('**/doses*', (route) => {
    const date = new URL(route.request().url()).searchParams.get('date');
    const body = [
      {
        id: `m1:${date}:08:00`,
        medicationId: 'm1',
        name: 'Metformin',
        strength: '500 mg',
        scheduledDate: date,
        scheduledTime: '08:00',
        mark: null,
        markable: true,
      },
    ];
    return route.fulfill({
      json: body,
      headers: { 'access-control-allow-origin': '*' },
    });
  });
  await page.route('**/medications', (route) =>
    route.fulfill({ json: [], headers: { 'access-control-allow-origin': '*' } }),
  );
  await page.goto('/');
  await expect(page.getByRole('heading', { name: "Today's doses" })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Mark taken' }).first()).toBeVisible();
});
