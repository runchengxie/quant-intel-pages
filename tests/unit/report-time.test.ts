import { test } from 'node:test';
import assert from 'node:assert/strict';

const morning = {
  schema_version: 'report_time.v1',
  edition_date: '2026-12-08',
  edition: 'morning',
  timezone: 'Asia/Shanghai',
  news_window_start_at: '2026-12-07T18:00:00+08:00',
  news_cutoff_at: '2026-12-08T06:00:00+08:00',
  scheduled_delivery_at: '2026-12-08T07:00:00+08:00',
  us_trade_date: '2026-12-07',
  us_regular_open_at: '2026-12-07T09:30:00-05:00',
  us_regular_close_at: '2026-12-07T16:00:00-05:00',
  us_calendar_version: 'xnys.2025-2027.v1',
  us_market_data_scope: 'official_close',
  us_extended_hours_coverage: 'unverified',
};

test('temporal consumer validates source metadata and preserves historical absence', async () => {
  const { validateReportTime, reportTimeLines } = await import('../../src/lib/report-time.ts');
  assert.deepEqual(validateReportTime(morning), morning);
  assert.deepEqual(reportTimeLines(undefined, 'en-US'), []);
  assert.match(reportTimeLines(morning, 'en-US').join('\n'), /07:00|07:00:00/);
  assert.match(reportTimeLines(morning, 'zh-CN').join('\n'), /官方收盘/);
  for (const mutation of [
    { news_cutoff_at: '2026-12-08T06:00:00' },
    { news_cutoff_at: '2026-12-08T07:00:00+08:00' },
    { published_at: '2026-12-08T07:00:00+08:00' },
    { us_trade_date: '2026-12-08' },
    { us_regular_close_at: '2026-12-07T20:00:00-05:00' },
    { schema_version: 'report_time.v2' },
  ])
    assert.throws(() => validateReportTime({ ...morning, ...mutation }));
});

test('US report identity cannot relabel an edition or include news beyond cutoff', async () => {
  const { validateUsReportTime } = await import('../../src/lib/report-time.ts');
  const payload = {
    run_id: 'daily-2026-12-07',
    generated_at: '2026-12-08T06:10:00+08:00',
    time_contract: morning,
  };
  assert.deepEqual(validateUsReportTime(payload), morning);
  assert.throws(() => validateUsReportTime({ ...payload, run_id: 'daily-2026-12-08' }));
  assert.throws(() =>
    validateUsReportTime({ ...payload, events: [{ source_time: '2026-12-08T06:01:00+08:00' }] }),
  );
  assert.throws(() =>
    validateUsReportTime({
      ...payload,
      events: [
        {
          source_time: null,
          publication_precision: 'date',
          source_date: '2026-12-07',
          source_timezone: 'UTC',
          usage: 'background',
        },
      ],
    }),
  );
});

test('US image document carries the same window as its public payload', async () => {
  const { summarizeMarketDaily } = await import('../../src/lib/market-daily-utils.ts');
  const { buildUsReportDocument } = await import('../../src/lib/us-report-document.ts');
  const payload = {
    schema_version: '1.0',
    run_id: 'daily-2026-12-07',
    generated_at: '2026-12-08T06:10:00+08:00',
    time_contract: morning,
    facts: [
      {
        id: 'index.spx.change_percent',
        metric: 'daily_return',
        unit: 'percent',
        value: 1,
        observation_date: '2026-12-07',
        quality: 'reviewed',
        source: 'Yahoo Finance',
        source_url: 'https://finance.yahoo.com/quote/%5EGSPC/history/',
      },
      {
        id: 'index.spx.close',
        metric: 'index_close',
        unit: 'points',
        value: 6000,
        observation_date: '2026-12-07',
        quality: 'ok',
        source: 'Yahoo Finance',
        source_url: 'https://finance.yahoo.com/quote/%5EGSPC/history/',
      },
    ],
  };
  const summary = summarizeMarketDaily(payload);
  assert.ok(summary);
  const document = buildUsReportDocument(summary, 'en');
  const times = document.panels.find((p) => p.id === 'report-time');
  assert.ok(times);
  assert.match(times.paragraphs!.join(' '), /2026-12-08T06:00:00\+08:00/);
  assert.match(times.paragraphs!.join(' '), /official close/);
  assert.equal(
    summarizeMarketDaily({ ...payload, time_contract: { ...morning, news_cutoff_at: 'invalid' } }),
    null,
  );
});

test('evening v2 permits 18:00 cutoff without relaxing v1', async () => {
  const { validateAsiaNews } = await import('../../src/lib/asia-news.ts');
  const { publicReportIdentity } = await import('../../src/lib/report-image-identity.ts');
  const { createHash } = require('node:crypto') as typeof import('node:crypto');
  const body = {
    schema_version: 'market_intel.asia_news_public.v2',
    publication: 'public',
    report_id: '2026-12-08-evening',
    date: '2026-12-08',
    kind: 'evening',
    generated_at: '2026-12-08T18:30:00+08:00',
    cutoff: '2026-12-08T18:00:00+08:00',
    report_sha256: createHash('sha256').update('# report').digest('hex'),
    status: 'missing',
    markets: { cn: [], hk: [] },
    time_contract: {
      schema_version: 'report_time.v1',
      edition_date: '2026-12-08',
      edition: 'evening',
      timezone: 'Asia/Shanghai',
      news_window_start_at: '2026-12-08T06:00:00+08:00',
      news_cutoff_at: '2026-12-08T18:00:00+08:00',
      scheduled_delivery_at: '2026-12-08T19:00:00+08:00',
    },
  };
  const payload = { ...body, content_sha256: publicReportIdentity(body) };
  assert.equal(validateAsiaNews(payload, body.report_id, '# report').time_contract!.edition, 'evening');
  const bad = { ...body, schema_version: 'market_intel.asia_news_public.v1' };
  assert.throws(() =>
    validateAsiaNews({ ...bad, content_sha256: publicReportIdentity(bad) }, body.report_id, '# report'),
  );
});

test('Asia image document validates edition metadata embedded in source Markdown', async () => {
  const { buildAsiaReportDocument } = await import('../../src/lib/asia-report-document.ts');
  const window = {
    schema_version: 'report_time.v1',
    edition_date: '2026-12-08',
    edition: 'evening',
    timezone: 'Asia/Shanghai',
    news_window_start_at: '2026-12-08T06:00:00+08:00',
    news_cutoff_at: '2026-12-08T18:00:00+08:00',
    scheduled_delivery_at: '2026-12-08T19:00:00+08:00',
  };
  const report = { id: '2026-12-08-evening', date: '2026-12-08', kind: 'evening' };
  const markdown = `# 收盘复盘（2026-12-08）\n<!-- report-time-contract: ${JSON.stringify(window)} -->\n数据日期: 2026-12-08\n`;
  const doc = buildAsiaReportDocument(report, [], markdown, 'en');
  assert.match(
    doc.panels.find((p) => p.id === 'report-time')?.paragraphs!.join(' ') ?? '',
    /2026-12-08T18:00:00\+08:00/,
  );
  assert.throws(() => buildAsiaReportDocument({ ...report, kind: 'morning' }, [], markdown, 'en'));
  assert.throws(() => buildAsiaReportDocument(report, [], markdown + markdown, 'en'));
});

test('morning image keeps a compact dated news footer and full time details only on the web', async () => {
  const { summarizeMarketDaily } = await import('../../src/lib/market-daily-utils.ts');
  const { buildUsReportDocument } = await import('../../src/lib/us-report-document.ts');
  const { buildReportSvg } = await import('../../src/lib/report-document-svg.ts');
  const payload = {
    schema_version: '1.0',
    run_id: 'daily-2026-12-07',
    generated_at: '2026-12-08T06:10:00+08:00',
    time_contract: morning,
    facts: [
      {
        id: 'index.spx.change_percent',
        metric: 'daily_return',
        unit: 'percent',
        value: 1,
        observation_date: '2026-12-07',
        quality: 'reviewed',
        source: 'Yahoo Finance',
        source_url: 'https://finance.yahoo.com/quote/%5EGSPC/history/',
      },
    ],
  };
  for (const locale of ['en', 'zh'] as const) {
    const doc = buildUsReportDocument(summarizeMarketDaily(payload)!, locale),
      svg = buildReportSvg(doc);
    assert.equal(doc.panels.find((p) => p.id === 'report-time')!.disclosure, true);
    assert.equal(doc.notes!.length, 1);
    assert.match(doc.notes![0], /2026-12-07 18:00, 2026-12-08 06:00/);
    assert.match(doc.notes![0], /Asia\/Shanghai \(UTC\+08:00\)/);
    assert.doesNotMatch(svg, /data-report-panel="report-time"/);
    assert.match(
      doc.panels.find((p) => p.id === 'indices')!.notes!.join(' '),
      locale === 'en' ? /extended-hours.*unverified/ : /盘前盘后.*未核实/,
    );
    assert.ok(svg.indexOf('2026-12-07 18:00') > svg.indexOf('data-report-panel="data-status"'));
    assert.equal([...svg.matchAll(/2026-12-07 18:00/g)].length, 1);
  }
});

test('compact news footer converts equivalent timestamp offsets into the declared time zone', async () => {
  const { reportNewsWindowLine } = await import('../../src/lib/report-time.ts');
  const equivalent = { ...morning, news_window_start_at: '2026-12-07T10:00:00Z' };
  for (const locale of ['en-US', 'zh-CN'] as const)
    assert.equal(reportNewsWindowLine(equivalent, locale), reportNewsWindowLine(morning, locale));
  assert.equal(reportNewsWindowLine(undefined, 'en-US'), undefined);
});

test('home dates and delivery targets reflect the same edition in both languages', async () => {
  const { usSession } = await import('../../src/lib/site-locale.ts');
  const report = {
    date: '2026-12-07',
    run_id: 'daily-2026-12-07',
    generated_at: '2026-12-08T06:10:00+08:00',
  };
  const complete = {
    ...morning,
    schema_version: 'report_time.v2',
    delivery_policy: 'complete-first.v1',
    scheduled_delivery_at: '2026-12-08T07:30:00+08:00',
    data_ready_not_before: '2026-12-08T07:15:00+08:00',
    delivery_deadline_at: '2026-12-08T08:00:00+08:00',
  };
  for (const locale of ['en', 'zh'] as const) {
    const legacy = usSession(report, locale);
    assert.equal(legacy.date, report.date);
    assert.equal(legacy.label, locale === 'en' ? 'Report date' : '报告日期');
    assert.equal(legacy.schedule, undefined);
    assert.equal(usSession(null, locale).schedule, undefined);
    const v1 = usSession({ ...report, time_contract: morning }, locale);
    assert.match(v1.schedule!, /07:00/);
    const v2 = usSession({ ...report, time_contract: complete }, locale);
    assert.equal(v2.date, complete.us_trade_date);
    assert.equal(v2.schedule, locale === 'en' ? 'Planned delivery 07:30 · Beijing time' : '计划发送 07:30 · 北京时间');
    assert.throws(() => usSession({ ...report, time_contract: { ...complete, scheduled_delivery_at: 'invalid' } }, locale));
  }
});
