import { test, expect } from '@playwright/test';

test.describe('OpenGauge Dashboard', () => {
  test('overview page loads and displays KPI cards', async ({ page }) => {
    await page.goto('/');

    await expect(page).toHaveTitle(/OpenGauge/i);
    await expect(page.getByRole('heading', { name: 'Dashboard Overview' })).toBeVisible();

    const statCards = page.locator('.stat-card');
    await expect(statCards).toHaveCount(3);

    const contentGrowth = statCards.filter({ hasText: 'Content Growth' });
    await expect(contentGrowth.locator('.stat-value')).toContainText(/\d/);
  });

  const navigationCases = [
    { label: 'Models', path: '/models', title: 'Models' },
    { label: 'Datasets', path: '/datasets', title: 'Datasets' },
    { label: 'Papers', path: '/papers', title: '论文' },
    { label: 'Spaces', path: '/spaces', title: 'Spaces' },
  ];

  for (const { label, path, title } of navigationCases) {
    test(`navigation to ${label} page works`, async ({ page }) => {
      await page.goto('/');

      const link = page.locator(`a[href="${path}"]`).first();
      await expect(link).toBeVisible();
      await link.click();

      await expect(page).toHaveURL(new RegExp(`${path}/?$`));
      await expect(page.locator('.page-title')).toHaveText(title);
    });
  }

  test('charts render correctly', async ({ page }) => {
    await page.goto('/');

    const activityChart = page.locator('.activity-chart');
    await expect(activityChart).toBeVisible({ timeout: 30000 });
    await expect(activityChart.locator('.section-title')).toContainText('Platform Activity');
    await expect(activityChart.locator('.ac-canvas')).toBeVisible();
  });

  test('time range selector works', async ({ page }) => {
    await page.goto('/');

    const activityChart = page.locator('.activity-chart');
    const tabs = activityChart.locator('.ac-tab');
    await expect(tabs).toHaveCount(5, { timeout: 30000 });

    const defaultTab = activityChart.getByRole('button', { name: '30D', exact: true });
    await expect(defaultTab).toHaveClass(/active/);

    const sevenDayTab = activityChart.getByRole('button', { name: '7D', exact: true });
    await Promise.all([
      page.waitForResponse((response) =>
        response.url().includes('/api/overview/trend/') &&
        response.url().includes('range=7d') &&
        response.ok(),
      ),
      sevenDayTab.click(),
    ]);
    await expect(activityChart.getByRole('button', { name: '7D', exact: true })).toBeVisible();
  });
});
