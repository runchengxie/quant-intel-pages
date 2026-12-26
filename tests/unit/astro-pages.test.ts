import type { ReportRecord } from '../../src/lib/reports.ts';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, cpSync, writeFileSync, mkdtempSync, rmSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import * as path from 'node:path';
import * as vm from 'node:vm';

const root = path.join(__dirname, '../..');
function npm(args: string[], options: import('node:child_process').ExecFileSyncOptions) {
  if (process.env.npm_execpath)
    return execFileSync(process.execPath, [process.env.npm_execpath, ...args], options);
  return execFileSync('npm', args, options);
}
const defaultOutput = mkdtempSync(path.join(path.dirname(root), 'astro-unit-site-'));
const previousOutput = process.env.ASTRO_OUT_DIR;
process.env.ASTRO_OUT_DIR = defaultOutput;
test.after(() => {
  if (previousOutput === undefined) delete process.env.ASTRO_OUT_DIR;
  else process.env.ASTRO_OUT_DIR = previousOutput;
  rmSync(defaultOutput, { recursive: true });
});

function assertDriverSectionMatchesReport(
  chart: string,
  report: { sections?: { key: string; claims?: unknown[] }[] },
) {
  const hasVerifiedDrivers = report.sections?.some(
    (section) => section.key === 'drivers' && section.claims?.length,
  );
  if (hasVerifiedDrivers) assert.match(chart, /市场驱动因素/);
  else assert.doesNotMatch(chart, /市场驱动因素/);
}

test('legacy page reads public data and reports from the site root', () => {
  const app = readFileSync(path.join(root, 'src/legacy/app.js'), 'utf8');
  assert.match(app, /fetch\("\.\.\/data\/reports\.json"/);
  assert.match(app, /fetch\("\.\.\/data\/market_daily_report\.json"/);
  assert.match(app, /fetch\("\.\.\/data\/daily_summaries\.json"/);
  assert.match(app, /optionalIndex\("\.\.\/data\/insights\.json"/);
  assert.match(app, /optionalIndex\("\.\.\/data\/health\.json"/);
  assert.match(app, /link\.href = `\.\.\/reports\//);
  assert.match(app, /source\.href = `\.\.\/\$\{report\.source_url\}`/);
});

test('public locale contract defaults the root entry to English and keeps Chinese explicit', () => {
  const locale = readFileSync(path.join(root, 'src/lib/locale.ts'), 'utf8');
  const home = readFileSync(path.join(root, 'src/pages/index.astro'), 'utf8');
  assert.match(locale, /'en-US': '\/en\/'/);
  assert.match(locale, /'zh-CN': '\/\?locale=zh-CN'/);
  assert.match(home, /get\('locale'\) !== 'zh-CN'/);
  assert.match(home, /new URL\('en\/', document\.baseURI\)/);
});

test('Astro emits a readable recent-report site with Asian market chart states', () => {
  const chartCards = readFileSync(path.join(root, 'src/components/ChartCards.astro'), 'utf8');
  assert.match(chartCards, /ChartIsland\.tsx/);
  npm(['run', 'build'], { cwd: root, stdio: 'pipe' });
  const index = readFileSync(path.join(defaultOutput, 'index.html'), 'utf8');
  const reports: ReportRecord[] = JSON.parse(
    readFileSync(path.join(root, 'artifacts/public/data/reports.json'), 'utf8'),
  ).reports;
  const latestEvening = reports
    .filter((row) => row.kind === 'evening')
    .sort((a, b) => b.date.localeCompare(a.date))[0];
  assert.match(index, /Quant 市场情报/);
  assert.ok(index.includes('/quant-intel-pages/'));
  assert.ok(index.includes('href="/quant-intel-pages/about/?locale=zh-CN"'));
  assert.ok(!index.includes('/market-intel-pages/'));
  assert.match(index, /id="theme-toggle"/);
  const english = readFileSync(path.join(defaultOutput, 'en/index.html'), 'utf8');
  assert.match(english, /<button[^>]*id="theme-toggle"[^>]*aria-pressed="false"/);
  assert.match(english, /aria-label="Switch to dark mode"/);
  assert.doesNotMatch(english, /亚洲市场收盘复盘|目标日期|六维观察|市场状态/);
  assert.match(english, /Asia market close review|Target date|Six-dimension observation|Market state/);
  assert.match(
    english.slice(0, english.indexOf('</head>')),
    /market-intel-theme/,
    'English theme is initialized before body paint',
  );
  const header = index.match(/<header class="topbar site-header">([\s\S]*?)<\/header>/)?.[1];
  assert.ok(header);
  assert.match(header, /href="#us-session"[^>]*>美股早报<\/a>/);
  assert.match(header, /href="#asia-session"[^>]*>亚洲晚报<\/a>/);
  assert.match(header, /href="\/quant-intel-pages\/about\/\?locale=zh-CN"[^>]*>关于此项目<\/a>/);
  assert.match(header, /<button[^>]*id="theme-toggle"[^>]*aria-pressed="false"/);
  assert.match(index, /id="us-session"/);
  assert.match(index, /id="asia-session"/);
  assert.match(index, /id="market-title">美股早报/);
  assert.match(index, /id="asia-session-title">亚洲晚报/);
  assert.doesNotMatch(index, /晚报与历史晨报|旧晨报保留归档|id="kind-filter"|id="date-filter"/);
  const latestEveningDate = reports
    .filter((row) => row.kind === 'evening')
    .map((row) => row.date)
    .sort()
    .at(-1);
  const hasVisualHistory = reports.some(
    (row) => row.kind === 'evening' && row.date >= '2026-09-25' && row.date < latestEveningDate!,
  );
  if (hasVisualHistory) assert.match(index, /历史亚洲收盘复盘/);
  else assert.doesNotMatch(index, /历史亚洲收盘复盘/);
  assert.match(index, /阅读全文与数据质量说明/);
  assert.match(index, /核对来源链接/);
  assert.match(index, /id="market-daily-chart"/);
  assert.match(index, /id="asia-daily-chart"/);
  assert.match(index, /id="download-market-chart"/);
  assert.match(index, /id="download-asia-report"/);
  assert.match(index, /Markdown 阅读版/);
  assert.ok(index.indexOf('aria-label="下载这份美股报告"') < index.indexOf('id="market-daily-chart"'));
  const usSection = index.slice(index.indexOf('id="us-session"'), index.indexOf('id="asia-session"'));
  const currentUs = usSection.slice(0, usSection.indexOf('class="market-history"'));
  assert.match(currentUs, /aria-label="报告状态"/);
  for (const dimension of ['market', 'research', 'publication'] as const)
    assert.match(currentUs, new RegExp(`data-status-dimension="${dimension}"`));
  const usReport = JSON.parse(
    readFileSync(path.join(root, 'artifacts/public/data/market_daily_report.json'), 'utf8'),
  );
  const usDate = usReport.run_id.slice(6);
  assert.ok(currentUs.includes(`data-report-content-hash="${usReport.content_hash}"`));
  assert.ok(currentUs.includes(`reports/${usDate}-market-daily.md">Markdown 原文`));
  assert.ok(currentUs.includes(`reports/${usDate}-market-daily-no-citations.md">Markdown 阅读版`));
  assert.ok(currentUs.includes(`reports/${usDate}-market-daily.txt">纯文本报告`));
  assert.ok(currentUs.indexOf('Markdown 原文') < currentUs.indexOf('id="market-daily-chart"'));
  assert.ok(currentUs.indexOf('Markdown 阅读版') < currentUs.indexOf('id="market-daily-chart"'));
  assert.ok(currentUs.indexOf('纯文本报告') < currentUs.indexOf('id="market-daily-chart"'));
  assert.doesNotMatch(currentUs, /class="index-grid"|class="market-table"/);
  const chart = index.match(
    /<div class="market-chart-graphic market-report-graphic" id="market-daily-chart">([\s\S]*?)<\/div>/,
  )?.[1];
  assert.ok(chart);
  assertDriverSectionMatchesReport(chart, usReport);
  assert.match(chart, /关键来源/);
  const chartHeader = chart.split('<g data-report-panel=')[0];
  assert.ok(chartHeader.includes(`报告日 ${usDate}`));
  assert.ok(!chartHeader.includes(`观测日 ${usDate}`));
  const asia = index.match(/id="asia-daily-chart"[^>]*>([\s\S]*?)<\/div>/)?.[1];
  const eveningHash = execFileSync(
    'python',
    [
      '-c',
      'import hashlib,json,sys; row=json.load(sys.stdin); print(hashlib.sha256(json.dumps(row,ensure_ascii=False,sort_keys=True,separators=(",",":")).encode()).hexdigest())',
    ],
    {
      input: JSON.stringify(latestEvening),
      encoding: 'utf8',
    },
  ).trim();
  assert.ok(index.includes(`data-report-content-hash="${eveningHash}"`));
  assert.ok(asia);
  const eveningMarkdown = readFileSync(path.join(root, 'artifacts/public', latestEvening.source_url), 'utf8');
  const reportId = latestEvening.id;
  const { buildAsiaReportDocument } =
    require('../../src/lib/asia-report-document.ts') as typeof import('../../src/lib/asia-report-document.ts');
  const { loadChart } = require('../../src/lib/reports.ts') as typeof import('../../src/lib/reports.ts');
  const document = buildAsiaReportDocument(latestEvening, loadChart(latestEvening.id), eveningMarkdown, 'zh');
  for (const panel of document.panels.filter((panel) => !panel.disclosure)) {
    assert.ok(asia.includes(`data-report-panel="${panel.id}"`), panel.id);
  }
  assert.doesNotMatch(asia, /美股隔夜图/);
  const styles = readdirSync(path.join(defaultOutput, '_astro'))
    .filter((name) => name.endsWith('.css'))
    .map((name) => readFileSync(path.join(defaultOutput, `_astro/${name}`), 'utf8'))
    .join('\n');
  assert.match(styles, /:root\[data-theme=?"?dark/);
  const topNavRules = [...styles.matchAll(/\.top-nav\{([^}]*)\}/g)].map((match) => match[1]);
  const homeTopNav = topNavRules.find((rule) => rule.includes('margin-right:40px'));
  assert.ok(homeTopNav, 'compiled home site has top navigation styles');
  assert.ok(Number(homeTopNav.match(/gap:(\d+)px/)?.[1]) >= 36, 'top navigation links have generous spacing');
  assert.ok(
    Number(homeTopNav.match(/margin-right:(\d+)px/)?.[1]) >= 40,
    'navigation has space before the theme button',
  );
  assert.match(homeTopNav, /flex-shrink:0/);
  const report = path.join(defaultOutput, `reports/${reportId}/index.html`);
  assert.ok(existsSync(report));
  assert.ok(existsSync(path.join(defaultOutput, '404.html')));
  const html = readFileSync(report, 'utf8');
  assert.match(html, /id="asia-daily-chart"/);
  assert.match(html, /阅读完整报告与来源/);
  assert.doesNotMatch(html, /data-chart-key="us_overnight"/);
  assert.ok(html.includes(`/quant-intel-pages/reports/${reportId}.md`));
  assert.doesNotMatch(html, /private-chat-target/);
  assert.doesNotMatch(index, /echarts\.|ChartIsland\.|\.png["']/);
  assert.doesNotMatch(html, /echarts\.|ChartIsland\.|\.png["']/);
  assert.match(index, /<a href="https:\/\/home\.treasury\.gov[^"]*"[^>]*>美国财政部<\/a>/);
  assert.doesNotMatch(index, /\| 流动性 \|/);
  if (/^\|.+\|$/m.test(eveningMarkdown)) assert.match(html, /<table>/);
});

test('English report pages translate source-language presentation text', () => {
  npm(['run', 'build'], { cwd: root, stdio: 'pipe' });
  const { reports }: { reports: ReportRecord[] } = JSON.parse(
    readFileSync(path.join(root, 'artifacts/public/data/reports.json'), 'utf8'),
  );
  const report = reports.find((row) => row.kind === 'evening' && row.date >= '2026-09-25');
  assert.ok(report, 'a published visual evening report is required');
  const englishReport = readFileSync(path.join(defaultOutput, `en/reports/${report.id}/index.html`), 'utf8');
  assert.doesNotMatch(englishReport, /亚洲市场收盘复盘|六维观察|热门概念|市场状态/);
  assert.match(englishReport, /Asia market close review|Six-dimension observation|Hot concepts|Market state/);
});

test('English homepage includes every reviewed research source link', () => {
  npm(['run', 'build'], { cwd: root, stdio: 'pipe' });
  const html = readFileSync(path.join(defaultOutput, 'en/index.html'), 'utf8');
  const report = JSON.parse(
    readFileSync(path.join(root, 'artifacts/public/data/market_daily_report.json'), 'utf8'),
  );
  const sourceBlock = html.match(
    /<details class="secondary-report market-sources">([\s\S]*?)<\/details>/,
  )?.[1];
  assert.ok(sourceBlock);
  for (const href of new Set<string>(
    report.claims.flatMap((claim: { sources: string[] }) => claim.sources),
  )) {
    const escaped = href.replaceAll('&', '&amp;');
    assert.ok(sourceBlock.includes(`href="${escaped}"`), `Missing reviewed research citation: ${href}`);
    assert.equal(sourceBlock.split(`href="${escaped}"`).length - 1, 1, 'Source links are deduplicated');
  }
});

test('English homepage exposes dated PNG controls and recent U.S. history', () => {
  npm(['run', 'build'], { cwd: root, stdio: 'pipe' });
  const html = readFileSync(path.join(defaultOutput, 'en/index.html'), 'utf8');
  const report = JSON.parse(
    readFileSync(path.join(root, 'artifacts/public/data/market_daily_report.json'), 'utf8'),
  );
  const date = report.run_id.slice(6);
  assert.match(html, /id="download-market-chart"/);
  assert.match(html, /aria-label="Report status"/);
  const { loadUsDailyStatus } =
    require('../../src/lib/reports.ts') as typeof import('../../src/lib/reports.ts');
  const { US_STATUS_LABELS } = require('../../src/lib/locale.ts') as typeof import('../../src/lib/locale.ts');
  const status = loadUsDailyStatus(report);
  for (const dimension of ['market', 'research', 'publication'] as const) {
    assert.ok(html.includes(`data-status-dimension="${dimension}" data-status-value="${status[dimension]}"`));
    assert.ok(
      html.includes((US_STATUS_LABELS[dimension] as Record<string, readonly string[]>)[status[dimension]][1]),
    );
  }
  assert.match(html, /id="download-asia-report"/);
  assert.ok(
    html.includes(
      `data-report-date="${date}" data-report-kind="market-daily" data-report-content-hash="${report.content_hash}"`,
    ),
  );
  assert.match(html, /data-chart-target="#market-daily-chart svg"/);
  assert.match(html, /data-chart-target="#asia-daily-chart svg"/);
  const generated = new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(report.generated_at || report.as_of));
  assert.ok(html.includes(generated));
  assert.match(html, /America\/New_York/);
  assert.match(html, /Recent U\.S\. reports/);
  const history = JSON.parse(
    readFileSync(path.join(root, 'artifacts/public/data/market_daily_reports.json'), 'utf8'),
  );
  for (const row of history.reports.filter(
    (row: { run_id: string }) => row.run_id.slice(6) >= '2026-09-28' && row.run_id !== report.run_id,
  )) {
    assert.ok(html.includes(`id="market-history-chart-${row.run_id.slice(6)}"`));
  }
});

test('English home uses the same report sections and responsive shell as Chinese home', () => {
  const english = readFileSync(path.join(root, 'src/pages/en/index.astro'), 'utf8');
  for (const marker of [
    'class="shell"',
    'class="session-nav"',
    'id="us-session"',
    'id="asia-session"',
    'id="market-daily-chart"',
    '<ReportImagePages',
    'class="reports-section"',
  ]) {
    assert.ok(english.includes(marker), `English home is missing ${marker}`);
  }
  assert.match(english, /<html lang="en-US">/);
  assert.match(english, /reportEditorialLabels\.en\.usTitle/);
  assert.match(english, /reportEditorialLabels\.en\.asiaTitle/);
});

test('new Asian evening reports build a visual history while old direct links remain available', () => {
  const fixture = mkdtempSync(path.join(path.dirname(root), 'modern-evening-history-'));
  try {
    cpSync(path.join(root, 'artifacts/public'), fixture, { recursive: true });
    const indexFile = path.join(fixture, 'data/reports.json');
    const reportIndex = JSON.parse(readFileSync(indexFile, 'utf8'));
    const sample = path.join(__dirname, '../fixtures/asia-evening');
    const template = JSON.parse(readFileSync(path.join(sample, 'report.json'), 'utf8'));
    const morning = {
      ...template,
      id: '2026-09-24-morning',
      kind: 'morning',
      source_url: 'reports/2026-09-24-morning.md',
    };
    reportIndex.reports = [morning];
    writeFileSync(path.join(fixture, morning.source_url), '# Historical morning fixture\n');
    for (const date of ['2026-09-28', '2026-09-29']) {
      const id = `${date}-evening`;
      reportIndex.reports.push({
        ...template,
        id,
        date,
        title: `收盘复盘（${date}）`,
        source_url: `reports/${id}.md`,
        generation_mode: 'scheduled',
      });
      cpSync(path.join(sample, 'report.md'), path.join(fixture, `reports/${id}.md`));
      const chart = JSON.parse(readFileSync(path.join(sample, 'charts.json'), 'utf8'));
      chart.report_id = id;
      chart.date = date;
      writeFileSync(path.join(fixture, `data/charts/${id}.json`), JSON.stringify(chart));
    }
    writeFileSync(indexFile, JSON.stringify(reportIndex));
    npm(['run', 'build', '--', '--outDir', path.join(fixture, 'built')], {
      cwd: root,
      stdio: 'pipe',
      env: { ...process.env, ASTRO_DATA_ROOT: fixture },
    });
    const home = readFileSync(path.join(fixture, 'built/index.html'), 'utf8');
    assert.match(home, /历史亚洲收盘复盘/);
    assert.match(home, /reports\/2026-09-28-evening\//);
    assert.doesNotMatch(home, /reports\/2026-09-24-morning\//);
    const modern = readFileSync(path.join(fixture, 'built/reports/2026-09-28-evening/index.html'), 'utf8');
    assert.match(modern, /id="asia-daily-chart"/);
    assert.match(modern, /id="download-asia-report"/);
    assert.ok(existsSync(path.join(fixture, 'built/reports/2026-09-24-morning/index.html')));
  } finally {
    rmSync(fixture, { recursive: true, force: true });
  }
});

test('US daily macro-only edition keeps economic data without inventing market charts', () => {
  const fixture = mkdtempSync(path.join(path.dirname(root), 'market-daily-empty-chart-'));
  try {
    cpSync(path.join(root, 'artifacts/public/data'), path.join(fixture, 'data'), { recursive: true });
    cpSync(path.join(root, 'artifacts/public/reports'), path.join(fixture, 'reports'), { recursive: true });
    const file = path.join(fixture, 'data/market_daily_report.json');
    const report = JSON.parse(
      readFileSync(path.join(__dirname, '../fixtures/market-daily-complete.json'), 'utf8'),
    );
    report.facts = report.facts.filter((fact: { id: string }) => fact.id.startsWith('macro.'));
    report.claims = [];
    report.source_status.equities = { quality: 'missing' };
    writeFileSync(file, JSON.stringify(report));
    writeFileSync(
      path.join(fixture, 'data/market_daily_reports.json'),
      JSON.stringify({ schema_version: 'market_intel_pages.us_daily_history.v1', reports: [report] }),
    );
    // Historical test content belongs to the fixture, independent of the current public window.
    cpSync(
      path.join(__dirname, '../fixtures/market-daily-complete.md'),
      path.join(fixture, `reports/${report.run_id.slice(6)}-market-daily.md`),
    );
    npm(['run', 'build', '--', '--outDir', path.join(fixture, 'built')], {
      cwd: root,
      stdio: 'pipe',
      env: { ...process.env, ASTRO_DATA_ROOT: fixture },
    });
    const html = readFileSync(path.join(fixture, 'built/index.html'), 'utf8');
    const chart = html.match(/id="market-daily-chart">([\s\S]*?)<\/div>/)?.[1];
    assert.ok(chart);
    assert.match(chart, /经济数据|CPI 同比/);
    assert.doesNotMatch(
      chart,
      /四大指数收盘涨跌|美股个股日涨跌|美债收益率水平|美债收益率当日变动|跨资产日涨跌|BTC\/USD/,
    );
    assert.match(html, /id="download-market-chart"/);
  } finally {
    rmSync(fixture, { recursive: true, force: true });
  }
});

test('visual report keeps verified market facts and source links together', () => {
  const fixture = mkdtempSync(path.join(path.dirname(root), 'market-daily-complete-chart-'));
  try {
    cpSync(path.join(root, 'artifacts/public/data'), path.join(fixture, 'data'), { recursive: true });
    cpSync(path.join(root, 'artifacts/public/reports'), path.join(fixture, 'reports'), { recursive: true });
    const report = JSON.parse(
      readFileSync(path.join(__dirname, '../fixtures/market-daily-complete.json'), 'utf8'),
    );
    report.time_contract = {
      schema_version: 'report_time.v2', edition_date: '2026-09-30', edition: 'morning', timezone: 'Asia/Shanghai',
      news_window_start_at: '2026-09-29T18:00:00+08:00', news_cutoff_at: '2026-09-30T06:00:00+08:00',
      scheduled_delivery_at: '2026-09-30T07:30:00+08:00', delivery_policy: 'complete-first.v1',
      data_ready_not_before: '2026-09-30T06:15:00+08:00', delivery_deadline_at: '2026-09-30T08:00:00+08:00',
      us_trade_date: '2026-09-29', us_regular_open_at: '2026-09-29T13:30:00Z', us_regular_close_at: '2026-09-29T20:00:00Z',
      us_calendar_version: 'xnys.2025-2027.v1', us_market_data_scope: 'official_close', us_extended_hours_coverage: 'unverified',
    };
    writeFileSync(path.join(fixture, 'data/market_daily_report.json'), JSON.stringify(report));
    writeFileSync(
      path.join(fixture, 'data/market_daily_reports.json'),
      JSON.stringify({ schema_version: 'market_intel_pages.us_daily_history.v1', reports: [report] }),
    );
    // Historical test content belongs to the fixture, independent of the current public window.
    cpSync(
      path.join(__dirname, '../fixtures/market-daily-complete.md'),
      path.join(fixture, `reports/${report.run_id.slice(6)}-market-daily.md`),
    );
    npm(['run', 'build', '--', '--outDir', path.join(fixture, 'built')], {
      cwd: root,
      stdio: 'pipe',
      env: { ...process.env, ASTRO_DATA_ROOT: fixture },
    });
    const index = readFileSync(path.join(fixture, 'built/index.html'), 'utf8');
    const english = readFileSync(path.join(fixture, 'built/en/index.html'), 'utf8');
    assert.match(index, /计划发送 07:30 · 北京时间/);
    assert.match(english, /Planned delivery 07:30 · Beijing time/);
    for (const page of [index, english]) assert.ok(page.includes(report.time_contract.scheduled_delivery_at));
    const chart = index.match(/id="market-daily-chart">([\s\S]*?)<\/div>/)?.[1];
    assert.ok(chart);
    assert.match(chart, /收益率（%）/);
    const twoYear = report.facts.find((fact: { id: string }) => fact.id === 'treasury.2y.level_percent');
    assert.ok(twoYear);
    const twoYearSection = chart.slice(chart.indexOf('2 年期美债'));
    assert.ok(twoYearSection.slice(0, 600).includes(`>${twoYear.value.toFixed(2)}</text>`));
    assert.match(chart, /跨资产/);
    assert.match(chart, /BTC\/USD 现货/);
    assertDriverSectionMatchesReport(chart, report);
    assert.match(chart, /关键来源/);
    assert.match(index, /<a href="https:\/\/home\.treasury\.gov[^"]*"[^>]*>美国财政部<\/a>/);
    assert.match(index, /阅读全文与数据质量说明/);
  } finally {
    rmSync(fixture, { recursive: true, force: true });
  }
});

test('all visible US daily Markdown editions disclose public source quality', () => {
  const history = JSON.parse(
    readFileSync(path.join(root, 'artifacts/public/data/market_daily_reports.json'), 'utf8'),
  );
  for (const report of history.reports) {
    const date = report.run_id.slice(6);
    const markdown = readFileSync(
      path.join(root, `artifacts/public/reports/${date}-market-daily.md`),
      'utf8',
    );
    assert.match(markdown, /## 数据质量与核验说明/);
    if (report.source_status.research?.reason === 'not_connected') {
      assert.match(markdown, /研究材料尚未接入，不提供未经核实的解释/);
    }
  }
});

test('historical insight discloses timing, limitations and verification units', () => {
  const insight = JSON.parse(readFileSync(path.join(root, 'artifacts/public/data/insights.json'), 'utf8'))
    .insights[0];
  if (!insight) return;
  const index = readFileSync(path.join(defaultOutput, 'index.html'), 'utf8');
  assert.match(index, /数据截至/);
  assert.match(index, /解读生成/);
  if (insight.generation_mode === 'retrospective') assert.match(index, /依据旧报告或补发报告生成/);
  if (insight.quality_warnings.length) assert.match(index, /数据缺项与限制/);
  const point = insight.analysis.watchpoints[0];
  if (point) {
    assert.ok(index.includes(insight.metrics[point.metric].label));
    assert.match(index, /待验证|条件满足|条件未满足|数据不足，无法验证/);
  }
});

test('GFM tables render but untrusted HTML and script URLs are removed', async () => {
  const { renderMarkdown } = await import('../../src/lib/markdown.ts');
  const html = renderMarkdown(
    '| 维度 | 值 |\n|---|---:|\n| 流动性 | 17.1 |\n\n<script>alert(1)</script>\n[bad](javascript:alert(1))',
  );
  assert.match(html, /<table>/);
  assert.match(html, /流动性/);
  assert.doesNotMatch(html, /<script|href="javascript:/);
});

test('market daily source URLs become compact numbered links only in the rendered page', async () => {
  const { renderMarkdown } = await import('../../src/lib/markdown.ts');
  const source = '- 来源：https://example.com/one, https://example.org/two';
  const html = renderMarkdown(source, { compactSources: true });
  assert.match(html, /<a href="https:\/\/example.com\/one"[^>]*>来源1<\/a>/);
  assert.match(html, /<a href="https:\/\/example.org\/two"[^>]*>来源2<\/a>/);
  assert.doesNotMatch(html, />https:\/\/example.com\/one</);
  assert.match(renderMarkdown(source), /https:\/\/example.com\/one/);
});

test('single table-row evidence is labelled instead of showing raw Markdown pipes', async () => {
  const { formatEvidenceLine } = await import('../../src/lib/evidence.ts');
  assert.equal(
    formatEvidenceLine('六维观察', '| 流动性 | 25.4 | 偏弱 | 成交额/历史中位 0.90x |'),
    '维度：流动性；观察分：25.4；状态：偏弱；证据：成交额/历史中位 0.90x',
  );
  assert.equal(
    formatEvidenceLine('七、行业板块 TOP10', '| 电子 | +0.94% | +0.53% | 436 | 59.9% |'),
    '行业：电子；均涨跌：+0.94%；中位数：+0.53%；家数：436；上涨率：59.9%',
  );
  assert.equal(formatEvidenceLine('市场总览', '上涨 1891 家 | 下跌 3564 家'), '上涨 1891 家 | 下跌 3564 家');
});

test('verified watchpoint outcome shows labelled table evidence', () => {
  const fixture = mkdtempSync(path.join(path.dirname(root), 'market-insight-outcome-'));
  try {
    cpSync(path.join(root, 'artifacts/public/data'), path.join(fixture, 'data'), { recursive: true });
    cpSync(path.join(root, 'artifacts/public/reports'), path.join(fixture, 'reports'), { recursive: true });
    const file = path.join(fixture, 'data/insights.json');
    const reports: ReportRecord[] = JSON.parse(
      readFileSync(path.join(fixture, 'data/reports.json'), 'utf8'),
    ).reports;
    const report = reports
      .filter((row) => row.kind === 'evening')
      .sort((a, b) => b.date.localeCompare(a.date))[0];
    assert.ok(report, 'an evening report is available for the evidence link');
    const timestamp = `${report.date}T19:00:00+08:00`;
    const insight = {
      id: 'watchpoint-fixture',
      date: report.date,
      as_of: timestamp,
      generated_at: timestamp,
      evidence: [],
      metrics: { liquidity: { label: '流动性', unit: '%' } },
      analysis: {
        overview: { text: 'Synthetic watchpoint rendering example.', evidence_ids: [] },
        changes: [],
        tensions: [],
        watchpoints: [
          {
            question: 'Is liquidity above the threshold?',
            metric: 'liquidity',
            operator: '>=',
            threshold: 25,
            evidence_ids: [],
          },
        ],
      },
    };
    const dailyFile = path.join(fixture, 'data/market_daily_report.json');
    const daily = JSON.parse(readFileSync(dailyFile, 'utf8'));
    daily.generated_at = 'invalid timestamp';
    writeFileSync(dailyFile, JSON.stringify(daily));
    const outcome = {
      insight_id: insight.id,
      watchpoint_index: 0,
      status: 'met',
      report_id: report.id,
      observed_date: report.date,
      observed_value: 25.4,
      evidence: [
        {
          report_id: report.id,
          section: '六维观察',
          text: '| 流动性 | 25.4 | 偏弱 | 成交额/历史中位 0.90x |',
        },
      ],
    };
    writeFileSync(
      file,
      JSON.stringify({
        schema_version: 'market_intel_pages.insights.v1',
        insights: [insight],
        outcomes: [outcome],
      }),
    );
    npm(['run', 'build', '--', '--outDir', path.join(fixture, 'built')], {
      cwd: root,
      stdio: 'pipe',
      env: { ...process.env, ASTRO_DATA_ROOT: fixture },
    });
    const html = readFileSync(path.join(fixture, 'built/index.html'), 'utf8');
    assert.match(html, /查看核对依据/);
    assert.match(html, /维度：流动性；观察分：25\.4；状态：偏弱/);
    assert.doesNotMatch(html, /\| 流动性 \|/);
  } finally {
    rmSync(fixture, { recursive: true, force: true });
  }
});

test('both rendered locales expose independent producer assessments', () => {
  const temporary = mkdtempSync(path.join(path.dirname(root), 'us-status-render-'));
  try {
    const data = path.join(temporary, 'input');
    const output = path.join(temporary, 'site');
    cpSync(path.join(root, 'artifacts/public'), data, { recursive: true });
    const report = JSON.parse(readFileSync(path.join(data, 'data/market_daily_report.json'), 'utf8'));
    // A news-only revision keeps the market observation timestamp and advances generation.
    report.generated_at = new Date(new Date(report.as_of).getTime() + 3600000).toISOString();
    writeFileSync(path.join(data, 'data/market_daily_report.json'), JSON.stringify(report));
    writeFileSync(
      path.join(data, 'data/us_daily_status.json'),
      JSON.stringify({
        schema_version: 'market_intel_pages.us_daily_status.v1',
        reports: [
          {
            run_id: report.run_id,
            date: report.run_id.slice(6),
            content_hash: report.content_hash,
            report_status: { market: 'complete', research: 'not_included', publication: 'published' },
            missing_market_facts: [],
          },
        ],
      }),
    );
    npm(['run', 'build'], {
      cwd: root,
      env: { ...process.env, ASTRO_DATA_ROOT: data, ASTRO_OUT_DIR: output },
      stdio: 'pipe',
    });
    for (const [entry, labels] of [
      ['index.html', ['行情齐全', '本期无研究解读', '已发布']],
      ['en/index.html', ['Market data complete', 'No research commentary in this edition', 'Published']],
    ] as const) {
      const html = readFileSync(path.join(output, entry), 'utf8');
      const current = html.slice(html.indexOf('id="us-session"'), html.indexOf('class="market-history"'));
      for (const label of labels) assert.ok(current.includes(label));
      assert.doesNotMatch(current, /研究待审核|Research pending review/);
    }
    const generationLabel = (value: string) =>
      new Intl.DateTimeFormat('en-US', {
        timeZone: 'America/New_York',
        year: 'numeric',
        month: 'short',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }).format(new Date(value));
    let english = readFileSync(path.join(output, 'en/index.html'), 'utf8');
    assert.ok(english.includes(generationLabel(report.generated_at)));
    assert.ok(!english.includes(generationLabel(report.as_of)));
    delete report.generated_at;
    writeFileSync(path.join(data, 'data/market_daily_report.json'), JSON.stringify(report));
    npm(['run', 'build'], {
      cwd: root,
      env: { ...process.env, ASTRO_DATA_ROOT: data, ASTRO_OUT_DIR: output },
      stdio: 'pipe',
    });
    english = readFileSync(path.join(output, 'en/index.html'), 'utf8');
    assert.ok(english.includes('Actual generation time unavailable.'), 'missing generation must be explicit');
    assert.ok(
      !english.includes(generationLabel(report.as_of)),
      'an observation timestamp must not masquerade as generation',
    );
    const chinese = readFileSync(path.join(output, 'index.html'), 'utf8');
    assert.ok(chinese.includes('实际生成时间未提供。'));
  } finally {
    rmSync(temporary, { recursive: true });
  }
});

test('English Asian overview translates catalog prose and links the preserved source for unmapped research', () => {
  const { ASIA_RESEARCH_TRANSLATIONS } =
    require('../../src/lib/locale.ts') as typeof import('../../src/lib/locale.ts');
  const temporary = mkdtempSync(path.join(path.dirname(root), 'asia-research-locale-'));
  try {
    const data = path.join(temporary, 'input'),
      output = path.join(temporary, 'site');
    cpSync(path.join(root, 'artifacts/public'), data, { recursive: true });
    const reports: ReportRecord[] = JSON.parse(
      readFileSync(path.join(data, 'data/reports.json'), 'utf8'),
    ).reports;
    const report = reports
      .filter((row) => row.kind === 'evening')
      .sort((a, b) => b.date.localeCompare(a.date))[0];
    assert.ok(report, 'an evening report is required');
    const chartFile = path.join(data, `data/charts/${report.id}.json`);
    const chart = {
      schema_version: 'market_intel.a_share_charts.v1',
      publication: 'public',
      report_id: report.id,
      date: report.date,
      kind: report.kind,
      generated_at: `${report.date}T12:00:00Z`,
      content_sha256: 'a'.repeat(64),
      charts: [] as unknown[],
    };
    require('node:fs').mkdirSync(path.dirname(chartFile), { recursive: true });
    chart.charts[0] = {
      key: 'dashboard',
      title: '市场广度',
      status: 'ok',
      points: [
        {
          label: '上涨率',
          value: 41.23,
          unit: '%',
          observation_date: report.date,
          source_label: 'Evidence source',
          source_url: 'https://source.example/static-evidence',
        },
      ],
    };
    writeFileSync(chartFile, JSON.stringify(chart));
    for (const [source, expected] of [
      ASIA_RESEARCH_TRANSLATIONS.postHolidayCool,
      ['未知的新研究结论，市场状态仍待核对。', 'An English interpretation is not available.'],
    ]) {
      const insight = {
        date: '2026-10-08',
        as_of: '2026-10-08T10:45:00Z',
        generated_at: '2026-10-08T10:45:00Z',
        evidence: [],
        analysis: { overview: { text: source, evidence_ids: [] } },
      };
      writeFileSync(path.join(data, 'data/insights.json'), JSON.stringify({ insights: [insight] }));
      npm(['run', 'build'], {
        cwd: root,
        env: { ...process.env, ASTRO_DATA_ROOT: data, ASTRO_OUT_DIR: output },
        stdio: 'pipe',
      });
      const html = readFileSync(path.join(output, 'en/index.html'), 'utf8');
      assert.ok(html.includes(expected));
      assert.ok(html.includes('/?locale=zh-CN#insight-title'));
      assert.doesNotMatch(html, /亚洲市场收盘复盘|目标日期|六维观察|市场状态/);
      assert.equal(
        JSON.parse(readFileSync(path.join(data, 'data/insights.json'), 'utf8')).insights[0].analysis.overview
          .text,
        source,
      );
      for (const prefix of ['', 'en/']) {
        const evidence = readFileSync(path.join(output, `${prefix}reports/${report.id}/index.html`), 'utf8');
        assert.ok(evidence.includes('41.23'));
        assert.ok(evidence.includes('https://source.example/static-evidence'));
        assert.ok(evidence.includes(report.date));
        assert.doesNotMatch(evidence, /ChartIsland\.|echarts\./);
      }
    }
  } finally {
    rmSync(temporary, { recursive: true });
  }
});
