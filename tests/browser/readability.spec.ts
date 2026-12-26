import { expect, test } from '@playwright/test';
import { loadMarketDaily } from '../../src/lib/reports';
import { validateUsReportTime } from '../../src/lib/report-time';
for (const locale of ['en', 'zh'] as const) {
  test(`dates, disclosure and readable evidence ${locale}`, async ({page}, testInfo) => {
    await page.setViewportSize({width:390,height:844});
    await page.goto(`/quant-intel-pages/${locale === 'en' ? 'en/' : '?locale=zh-CN'}`);
    const market = loadMarketDaily();
    const time = market && validateUsReportTime(market);
    const card = page.locator('.session-nav a[href="#us-session"]');
    if (time) {
      await expect(card).toContainText(locale === 'en' ? 'U.S. trading day (America/New_York)' : '美股交易日（美东时间）');
      await expect(card.locator('strong')).toHaveText(time.us_trade_date);
      const clock = new Date(Date.parse(time.scheduled_delivery_at) + 8 * 3600_000).toISOString().slice(11, 16);
      await expect(card).toContainText(locale === 'en' ? `Planned delivery ${clock} · Beijing time` : `计划发送 ${clock} · 北京时间`);
    } else {
      await expect(card.locator('small')).toHaveText([locale === 'en' ? 'Report date' : '报告日期']);
      await expect(card.locator('strong')).toHaveText(market?.date ?? (locale === 'en' ? 'Pending' : '待更新'));
    }
    for (const panel of await page.locator('[data-native-asia] details[data-report-panel$="-additional"]').all()) {
      const count = await panel.locator('[data-report-row]').count();
      await expect(panel.locator('summary')).toContainText(locale === 'en' ? `Show remaining ${count} items` : `展开其余 ${count} 项`);
      await panel.locator('summary').click();
      await expect(panel.locator('[data-report-row]').last()).toBeVisible();
    }
    const source = page.locator('.document-evidence').first();
    expect(await source.evaluate(node => parseFloat(getComputedStyle(node).fontSize))).toBeGreaterThanOrEqual(14);
    expect(await page.locator('.hero p').evaluate(node => parseFloat(getComputedStyle(node).fontSize))).toBeGreaterThanOrEqual(16);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
    await page.screenshot({path:testInfo.outputPath(`${locale}-disclosure-mobile.png`)});
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.screenshot({path:testInfo.outputPath(`${locale}-mobile.png`)});
    await page.setViewportSize({width:1440,height:1000});
    await page.screenshot({path:testInfo.outputPath(`${locale}-desktop.png`)});
  });
}
