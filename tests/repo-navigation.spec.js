import { test, expect } from '@playwright/test';

for (const entity of [
  { path: '/datasets', type: 'datasets', heading: 'Datasets' },
  { path: '/spaces', type: 'spaces', heading: 'Spaces' },
]) {
  test(`${entity.type} row opens its canonical detail page`, async ({ page }) => {
    await page.goto(entity.path);
    await expect(page.getByRole('heading', { name: entity.heading, exact: true })).toBeVisible();

    const firstDataRow = page.locator('.leaderboard .lb-table tbody tr').first();
    await expect(firstDataRow).toBeVisible({ timeout: 15000 });
    const repoId = (await firstDataRow.locator('.name-main').innerText()).trim();
    const parts = repoId.split('/');
    expect(parts).toHaveLength(2);
    const [owner, name] = parts;

    await Promise.all([
      page.waitForURL(new RegExp(`/repo/${entity.type}/`)),
      firstDataRow.click(),
    ]);

    expect(new URL(page.url()).pathname).toBe(`/repo/${entity.type}/${owner}/${name}`);
    await expect(page.getByRole('heading', { level: 1, name, exact: true })).toBeVisible();
  });
}

test('direct repository search opens the canonical model detail page', async ({ page }) => {
  await page.goto('/');
  const repoId = 'sentence-transformers/all-MiniLM-L6-v2';
  const search = page.getByPlaceholder('Search repos...');

  await search.fill(repoId);
  await Promise.all([
    page.waitForURL(/\/repo\/models\//),
    search.press('Enter'),
  ]);

  expect(new URL(page.url()).pathname).toBe(`/repo/models/${repoId}`);
  await expect(page.getByRole('heading', {
    level: 1,
    name: 'all-MiniLM-L6-v2',
    exact: true,
  })).toBeVisible();
});
