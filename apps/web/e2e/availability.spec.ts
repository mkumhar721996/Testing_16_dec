import { expect, test } from '@playwright/test';

test('a clinician sets weekly hours and adds an exception', async ({ page }) => {
  let weeklyHours: unknown[] = [];
  let exceptions: unknown[] = [];

  await page.route('**/clinicians/**', async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const availability = () => ({ weeklyHours, exceptions });
    if (url.pathname.endsWith('/availability')) return route.fulfill({ json: availability() });
    if (url.pathname.endsWith('/slots')) return route.fulfill({ json: { date: '', slots: ['09:00', '09:30'] } });
    if (url.pathname.endsWith('/weekly-hours')) {
      weeklyHours = request.postDataJSON().days;
    } else if (url.pathname.endsWith('/exceptions')) {
      exceptions = [{ id: 'e1', ...request.postDataJSON() }];
    }
    return route.fulfill({ json: { availability: availability(), affectedAppointments: [] } });
  });

  await page.goto('/');
  await page.getByRole('button', { name: 'Availability' }).click();
  await page.getByRole('button', { name: 'Set weekly hours' }).click();
  await page.getByLabel('Wednesday working').check();
  await page.getByRole('button', { name: 'Save weekly hours' }).click();
  await expect(page.getByText('Weekly hours saved')).toBeVisible();

  await page.getByRole('button', { name: 'Add exception' }).click();
  await page.getByLabel('First day').fill('2026-12-28');
  await page.getByLabel('Note').fill('Winter break');
  await page.getByRole('dialog').getByRole('button', { name: 'Add exception' }).click();
  await expect(page.getByText('Winter break')).toBeVisible();
});
