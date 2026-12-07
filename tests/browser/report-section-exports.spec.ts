import {expect,test} from '@playwright/test';
import {dailyDocuments,latestEvening} from './daily-source';
import {buildReportSections,buildReportImages} from '../../src/lib/report-sections';
for(const locale of ['en','zh'] as const)for(const width of [390,1280])test(`section PNG download preserves dated identity at ${width}px ${locale}`,async({page})=>{
 await page.setViewportSize({width,height:950});
 await page.goto(`/quant-intel-pages/${locale==='en'?'en/':'?locale=zh-CN'}`);
 const reportDocument=dailyDocuments(locale).asia;
 const sections=buildReportSections(reportDocument);const section=sections.find(section=>section.key==='money-flow')??sections[0];expect(section).toBeDefined();
 const button=page.locator(`button[data-report-kind="asia-daily"][data-report-section="${section.key}"]`);
 await expect(button).toHaveCount(1);
 const group=button.locator('xpath=ancestor::details[1]');
 await group.locator(':scope > summary').click();
 const svg=group.locator(`[data-section-image="${section.key}"] svg`);
 await expect(svg).toBeHidden();
 const logical=await svg.evaluate(node=>({width:Number(node.getAttribute('width')),height:Number(node.getAttribute('height'))}));
 expect(logical.width).toBe(960);expect(logical.height).toBeLessThanOrEqual(8000);
 const expectedMoneyflow=reportDocument.panels.find(panel=>panel.id==='chart-moneyflow');
 expect(await svg.locator('[data-report-panel]').evaluateAll(nodes=>nodes.map(node=>node.getAttribute('data-report-panel')))).toEqual(section.document.panels.map(panel=>panel.id));
 await expect(svg.locator('[data-report-panel="chart-moneyflow"]')).toHaveCount(expectedMoneyflow?1:0);
 if(!expectedMoneyflow)await expect(page.locator('[data-native-asia] [data-report-panel="supplemental-chart-status"]')).toHaveCount(1);
 if(section.key==='money-flow')await expect(svg.locator('[data-report-panel="industry"]')).toHaveCount(0);
 expect(await svg.textContent()).toContain(latestEvening.date);
 const pending=page.waitForEvent('download');await button.click();const download=await pending;
 expect(download.suggestedFilename()).toBe(`${latestEvening.date}-asia-daily-${section.key}-report.png`);
 await expect(group.locator(`[data-section-status="${section.key}"]`)).toContainText(locale==='en'?'PNG':'PNG');
 await expect(page.locator('#download-asia-report')).toHaveCount(buildReportImages(reportDocument).length?1:0);
 expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
});
test('duplicate section keys scope to their own report and reject invalid filename identity',async({page})=>{
 await page.goto('/quant-intel-pages/en/');
 const group=page.locator('[data-report-section-exports]').filter({has:page.locator('button[data-report-kind="asia-daily"]')});
 const button=group.locator('button[data-report-section="overview"]');await group.locator(':scope > summary').click();
 const pending=page.waitForEvent('download');await button.click();expect((await pending).suggestedFilename()).toContain('-asia-daily-overview-report.png');
 const unrelated=page.locator('button[data-report-kind="market-daily"][data-report-section="overview"]').first().locator('xpath=ancestor::details[1]');
 expect(await unrelated.locator('[data-section-status="overview"]').textContent()).toBe('');
 const handle=await button.elementHandle();
 await handle!.evaluate(node=>(node as HTMLButtonElement).dataset.reportSection='../unsafe');
 await handle!.click();await expect(group.locator('[data-section-status="overview"]')).toContainText('failed');
});

for(const locale of ['en','zh'] as const)test(`complete Asia images retain ordered identity and download every page ${locale}`,async({page})=>{
 await page.goto(`/quant-intel-pages/${locale==='en'?'en/':'?locale=zh-CN'}`);
 const expected=dailyDocuments(locale).asia;
 const wrapper=page.locator('[data-report-image-pages]');
 const buttons=wrapper.locator('button[data-report-image]');
 const count=await buttons.count();expect(count).toBeGreaterThan(0);
 expect(await wrapper.getAttribute('data-report-page-count')).toBe(String(count));
 const ids=await wrapper.locator('svg [data-report-panel]').evaluateAll(nodes=>nodes.map(node=>node.getAttribute('data-report-panel')));
 expect(ids).toEqual(expected.panels.filter(panel=>!panel.disclosure).map(panel=>panel.id));
 for(let index=0;index<count;index++){
  const button=buttons.nth(index);
  await expect(button).toHaveAttribute('data-report-page-index',String(index+1));
  await expect(button).toHaveAttribute('data-report-page-count',String(count));
  await expect(button).toHaveAttribute('data-report-date',latestEvening.date);
  await expect(button).toHaveAttribute('data-report-content-hash',/^[a-f0-9]{64}$/);
  const pending=page.waitForEvent('download');await button.click();const download=await pending;
  expect(download.suggestedFilename()).toBe(`${latestEvening.date}-asia-daily${count>1?`-page-${index+1}-of-${count}`:''}-report.png`);
  expect(await download.failure()).toBeNull();
 }
});
