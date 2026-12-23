import { expect, test, type Page } from '@playwright/test';
async function onboard(page: Page) {
  await page.goto('/'); await page.getByRole('button', { name: 'Get started' }).click();
  await page.getByLabel('Age').fill('28'); await page.getByLabel('Height (cm)').fill('178'); await page.getByLabel('Weight (kg)').fill('82');
  for (let i = 0; i < 2; i++) await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByLabel('Goal weight').fill('76'); await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByRole('button', { name: 'See my plan' }).click(); await page.getByRole('button', { name: 'Start tracking' }).click();
  await expect(page.getByTestId('kcal-left')).toBeVisible();
}
const num = async (page: Page) => Number((await page.getByTestId('kcal-left').innerText()).replace(/\D/g, ''));

test('onboard, log food, edit it, remove it, survive reload', async ({ page }) => {
  const errors: string[] = []; page.on('pageerror', (e) => errors.push(e.message));
  await onboard(page); const start = await num(page);
  await page.getByRole('button', { name: 'Add food' }).click(); await page.getByLabel('Search foods').fill('egg boiled');
  await page.getByRole('button', { name: /^Egg, whole, boiled/ }).click(); await page.getByLabel('Amount').fill('2'); await page.getByRole('button', { name: 'Add to log' }).click();
  await page.getByRole('button', { name: 'Done (1)' }).click(); await expect(page.getByText('2 × 1 large egg')).toBeVisible();
  await page.goto('/'); await expect.poll(() => num(page)).toBe(start - 155);
  await page.goto('/log'); await page.getByText('2 × 1 large egg').click(); await page.getByLabel('Amount').fill('4'); await page.getByRole('button', { name: 'Save changes' }).click();
  await expect(page.getByText('4 × 1 large egg')).toBeVisible();
  await page.getByText('4 × 1 large egg').click(); await page.getByRole('button', { name: 'Remove from log' }).click(); await expect(page.getByText('Nothing logged')).toBeVisible();
  expect(errors).toEqual([]);
});
test('custom food, recipe, quick add and manual targets', async ({ page }) => {
  await onboard(page); await page.goto('/add'); await page.getByRole('button', { name: 'New food' }).click();
  await page.getByLabel('Name', { exact: true }).fill('Test bar'); await page.getByLabel('Serving weight (g)').fill('50'); await page.getByLabel('Calories (kcal)').fill('200'); await page.getByLabel('Protein (g)').fill('20');
  await page.getByRole('button', { name: 'Save food' }).click(); await expect(page.getByText('200 kcal').first()).toBeVisible(); await page.getByRole('button', { name: 'Add to log' }).click();
  await page.getByRole('button', { name: 'Quick add' }).click(); await page.getByLabel('Protein (g)').fill('25'); await page.getByRole('button', { name: 'Add to log' }).click();
  await page.getByRole('button', { name: 'New recipe' }).click(); await page.getByLabel('Recipe name').fill('Bowl'); await page.getByRole('button', { name: 'Add', exact: true }).click();
  await page.getByLabel('Search foods').fill('basmati'); await page.getByRole('button', { name: /^Basmati rice/ }).click(); await page.getByRole('button', { name: 'Add ingredient' }).click();
  await page.getByRole('button', { name: 'Save recipe' }).click(); await page.getByRole('button', { name: 'My foods' }).click(); await expect(page.getByText('Bowl')).toBeVisible();
  await page.goto('/log'); await expect(page.getByText('300').first()).toBeVisible();
  await page.goto('/plan'); await page.getByRole('button', { name: 'Set my own targets' }).click(); await page.getByLabel('Protein target').fill('200'); await page.getByLabel('Carbs target').fill('200'); await page.getByLabel('Fat target').fill('60');
  await page.getByRole('button', { name: 'Save targets' }).click(); await expect(page.getByText('2,140').first()).toBeVisible();
});
test('refuses minors and unsafe goals', async ({ page }) => {
  await page.goto('/'); await page.getByRole('button', { name: 'Get started' }).click();
  await page.getByLabel('Age').fill('16'); await page.getByLabel('Height (cm)').fill('178'); await page.getByLabel('Weight (kg)').fill('82');
  await expect(page.getByRole('alert')).toContainText('18'); await expect(page.getByRole('button', { name: 'Continue' })).toBeDisabled();
  await page.getByLabel('Age').fill('25'); for (let i = 0; i < 2; i++) await page.getByRole('button', { name: 'Continue' }).click();
  await page.getByLabel('Goal weight').fill('50'); await expect(page.getByRole('alert')).toContainText('healthy range'); await expect(page.getByRole('button', { name: 'Continue' })).toBeDisabled();
});
test('works offline once loaded', async ({ page, context }) => {
  await onboard(page); await page.evaluate(async () => { await navigator.serviceWorker.ready; }); await page.reload(); await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  await context.setOffline(true); await page.goto('/trends'); await expect(page.getByRole('heading', { name: 'Trends' })).toBeVisible();
  await page.goto('/add'); await page.getByLabel('Search foods').fill('paneer'); await expect(page.getByRole('button', { name: /^Paneer/ }).first()).toBeVisible();
});
