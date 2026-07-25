import { test, expect } from '@playwright/test';

test.describe('Models Page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/models');
    await expect(page.getByRole('heading', { name: 'Models', exact: true })).toBeVisible();
  });

  test('page loads and displays title', async ({ page }) => {
    await expect(page.locator('.page-title')).toHaveText('Models');
    await expect(page.locator('.page-subtitle')).toContainText(/Data as of|Track model performance/);
  });

  test('KPI cards display with data', async ({ page }) => {
    const statCards = page.locator('.stat-card');
    await expect(statCards).toHaveCount(3);

    const totalModels = statCards.filter({ hasText: 'Total Models' });
    await expect(totalModels).toBeVisible({ timeout: 15000 });

    const text = await totalModels.locator('.stat-value').textContent();
    const value = Number((text || '').replace(/[^\d]/g, ''));
    expect(value).toBeGreaterThan(0);
  });

  test('Model Growth Trend chart renders', async ({ page }) => {
    const activityChart = page.locator('.activity-chart');
    await expect(activityChart).toBeVisible({ timeout: 30000 });
    await expect(activityChart.locator('.section-title')).toContainText('Model Growth Trend');
    await expect(activityChart.locator('.ac-canvas')).toBeVisible();
  });

  test('granularity selector works', async ({ page }) => {
    const granularitySelector = page.locator('.page-header select');
    await expect(granularitySelector).toHaveValue('weekly');

    await Promise.all([
      page.waitForResponse((response) =>
        response.url().includes('/api/models/summary/') &&
        response.url().includes('granularity=daily') &&
        response.ok(),
      ),
      granularitySelector.selectOption('daily'),
    ]);
    await expect(granularitySelector).toHaveValue('daily');
    await expect(page.locator('.stat-card').filter({ hasText: 'New Today' })).toBeVisible();

    await Promise.all([
      page.waitForResponse((response) =>
        response.url().includes('/api/models/summary/') &&
        response.url().includes('granularity=monthly') &&
        response.ok(),
      ),
      granularitySelector.selectOption('monthly'),
    ]);
    await expect(granularitySelector).toHaveValue('monthly');
    await expect(page.locator('.stat-card').filter({ hasText: 'New This Month' })).toBeVisible();
  });

  test('downloads data is not zero', async ({ page }) => {
    const downloadsCard = page.locator('.stat-card').filter({ hasText: 'Total Downloads' });
    await expect(downloadsCard).toBeVisible({ timeout: 15000 });

    const text = await downloadsCard.locator('.stat-value').textContent();
    const value = Number((text || '').replace(/[^\d]/g, ''));
    expect(value).toBeGreaterThan(0);
  });

  test('leaderboard table displays', async ({ page }) => {
    const leaderboard = page.locator('.leaderboard');
    await expect(leaderboard).toBeVisible({ timeout: 30000 });
    await expect(leaderboard.locator('.section-title')).toContainText('Model Incremental Ranking');

    const rows = leaderboard.locator('.lb-table tbody tr');
    await expect(rows.first()).toBeVisible({ timeout: 15000 });
    expect(await rows.count()).toBeGreaterThan(0);
  });

  test('rank sort selector updates leaderboard', async ({ page }) => {
    const leaderboard = page.locator('.leaderboard');
    const sortSelector = leaderboard.locator('select');
    await expect(sortSelector).toHaveValue('downloads_delta');

    await Promise.all([
      page.waitForResponse((response) =>
        response.url().includes('/api/models/rank/incremental/') &&
        response.url().includes('sort_by=likes_delta') &&
        response.ok(),
      ),
      sortSelector.selectOption('likes_delta'),
    ]);

    await expect(sortSelector).toHaveValue('likes_delta');
    await expect(leaderboard.locator('.lb-table tbody tr').first()).toBeVisible();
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
