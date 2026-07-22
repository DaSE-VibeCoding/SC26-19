import { chromium } from 'playwright';

const browser = await chromium.launch({ headless: true });

for (const name of ['Overview - Design A - Refined Evolution', 'Overview - Design B - Editorial Data Tool']) {
  const page = await browser.newPage();
  await page.setViewportSize({ width: 1440, height: 900 });
  const filePath = `/home/yinch/Projects/OpenGauge-web/designs/${name}.html`;
  await page.goto(`file://${filePath}`);
  await page.waitForTimeout(1000);
  await page.screenshot({ path: `/home/yinch/Projects/OpenGauge-web/designs/${name}.png`, fullPage: true });
  console.log(`Screenshot taken: ${name}.png`);
  await page.close();
}

await browser.close();
console.log('Done');
