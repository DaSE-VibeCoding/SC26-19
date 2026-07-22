import { test, expect } from '@playwright/test';

test.describe('ModelRank Page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/modelrank');
    await expect(page.getByRole('heading', { name: 'ModelRank', exact: true })).toBeVisible();
  });

  test('clicking a model row renders the canonical model detail page', async ({ page }) => {
    const firstDataRow = page.locator('.leaderboard .lb-table tbody tr').first();
    await expect(firstDataRow).toBeVisible({ timeout: 15000 });

    const repoId = (await firstDataRow.locator('.name-main').innerText()).trim();
    const parts = repoId.split('/');
    expect(parts).toHaveLength(2);
    const [owner, name] = parts;

    await Promise.all([
      page.waitForURL(/\/repo\/models\//),
      firstDataRow.click(),
    ]);

    expect(new URL(page.url()).pathname).toBe(`/repo/models/${owner}/${name}`);
    await expect(page.getByRole('heading', { level: 1, name, exact: true })).toBeVisible();
    await expect(page.getByText('Downloads (All Time)', { exact: true })).toBeVisible();
  });
});
