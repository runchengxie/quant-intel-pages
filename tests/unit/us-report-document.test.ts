import { test } from 'node:test';
import assert from 'node:assert/strict';
import { summarizeMarketDaily } from '../../src/lib/market-daily-utils.ts';
import { buildUsReportDocument } from '../../src/lib/us-report-document.ts';
function summary() {
  const s = summarizeMarketDaily({
    schema_version: '1.0',
    run_id: 'daily-2026-10-02',
    facts: [
      { id: 'index.spx.close', metric: 'index_close', unit: 'points', value: 6000.25 },
      {
        id: 'index.spx.change_percent',
        metric: 'daily_return',
        unit: 'percent',
        value: -1.25,
        quality: 'reviewed',
      },
    ].map((f) => ({
      ...f,
      observation_date: '2026-10-02',
      quality: f.quality ?? 'ok',
      source: 'Yahoo Finance',
      source_url: 'https://finance.yahoo.com/quote/%5EGSPC/history/',
    })),
    missing_sources: ['research'],
  });
  assert.ok(s);
  return s;
}
test('one security row combines admitted level, signed change, source, units and date', () => {
  const d = buildUsReportDocument(summary(), 'en');
  const p = d.panels.find((p) => p.id === 'indices');
  assert.ok(p != null);
  assert.equal(p.rows!.length, 1);
  assert.equal(p.rows![0].id, 'index.spx');
  assert.equal(p.rows![0].value, -1.25);
  assert.match(p.rows![0].valueText!, /-1.25%/);
  assert.match(p.rows![0].cells![0].text, /6,000.25/);
  assert.match(p.rows![0].cells![0].label, /points/);
  assert.equal(p.rows![0].observationDate, '2026-10-02');
  assert.equal(p.rows![0].sources![0].url, 'https://finance.yahoo.com/quote/%5EGSPC/history/');
  assert.equal(d.panels.flatMap((p) => p.rows ?? []).filter((r) => r.id === 'index.spx').length, 1);
});
test('partial pairs stay explicit and different observation dates never pair', () => {
  const s = summary();
  s.rows[0].observationDate = '2026-10-01';
  const d = buildUsReportDocument(s, 'en');
  const r = d.panels.find((p) => p.id === 'indices')!.rows![0];
  assert.match(r.cells![0].text, /Unavailable/);
  assert.equal(r.value, -1.25);
  assert.ok(d.panels.flatMap((p) => p.rows ?? []).some((r) => r.observationDate === '2026-10-01'));
});
test('all reviewed claims retain date-only precision and source records', () => {
  const s = summary();
  s.claimSections = [
    {
      key: 'drivers',
      title: '市场驱动因素',
      claims: Array.from({ length: 5 }, (_, i) => ({
        text: `Claim ${i}`,
        sourceUrls: ['https://issuer.test/release'],
        sectionKey: 'drivers',
        publication: [
          {
            id: `e${i}`,
            publication_precision: 'date',
            source_date: '2026-10-02',
            source_timezone: 'unknown',
          },
        ],
      })),
    },
  ];
  const d = buildUsReportDocument(s, 'en');
  const p = d.panels.find((p) => p.id === 'research-drivers');
  assert.ok(p != null);
  assert.equal(p.rows!.length, 5);
  assert.match(p.rows![0].details!.join(' '), /Date only.*Timezone unknown/);
  assert.doesNotMatch(JSON.stringify(p), /T00:00/);
  assert.ok(d.sources!.some((s) => s.url === 'https://issuer.test/release'));
});
test('holiday Treasury references keep last-session meaning outside same-day axes', () => {
  const s = summary();
  s.treasuryReferenceDate = '2026-10-01';
  s.treasuryReferenceCheckedAt = '2026-10-02T12:00:00Z';
  s.rows = [
    {
      ...s.rows[0],
      id: 'treasury.10y.level_percent',
      label: '10 年期美债',
      value: 4.2,
      unit: 'percent',
      quality: 'lagged',
      observationDate: '2026-10-01',
    },
    {
      ...s.rows[1],
      id: 'treasury.10y.change_bp',
      label: '10 年期美债',
      value: 2,
      unit: 'basis_points',
      quality: 'lagged',
      observationDate: '2026-10-01',
    },
  ];
  const d = buildUsReportDocument(s, 'en');
  assert.ok(!d.panels.some((p) => p.id === 'treasury'));
  const p = d.panels.find((p) => p.id === 'treasury-reference');
  assert.ok(p != null);
  assert.equal(p.rows!.length, 1);
  assert.match(p.notes!.join(' '), /last trading session/);
  assert.match(p.notes!.join(' '), /2026-10-02T12:00:00Z/);
});
test('equities, rates and cross assets keep independent change axes and pair-specific units', () => {
  const s = summary();
  const base = s.rows[0];
  s.rows.push(
    ...(
      [
        ['equity.aapl.close', 200, 'USD/share'],
        ['equity.aapl.change_percent', 1.5, 'percent'],
        ['treasury.10y.level_percent', 4.2, 'percent'],
        ['treasury.10y.change_bp', -3, 'basis_points'],
        ['cross_asset.brent.close', 85, 'USD/barrel'],
        ['cross_asset.brent.change_percent', 2, 'percent'],
      ] as const
    ).map(([id, value, unit]) => ({
      ...base,
      id,
      value,
      unit,
      label: id.startsWith('equity') ? 'AAPL' : id.startsWith('treasury') ? '10 年期美债' : '布伦特原油',
    })),
  );
  const d = buildUsReportDocument(s, 'en');
  for (const key of ['indices', 'equities', 'treasury', 'crossAssets'])
    assert.equal(d.panels.find((p) => p.id === key)!.rows!.length, 1);
  assert.equal(d.panels.find((p) => p.id === 'treasury')!.unit, 'bp');
  assert.equal(d.panels.find((p) => p.id === 'crossAssets')!.unit, '%');
  assert.match(d.panels.find((p) => p.id === 'crossAssets')!.rows![0].cells![0].text, /USD\/barrel/);
  const partial = structuredClone(s);
  partial.rows = partial.rows.filter((r) => r.id !== 'equity.aapl.change_percent');
  const row = buildUsReportDocument(partial, 'en').panels.find((p) => p.id === 'equities')!.rows![0];
  assert.equal(row.value, undefined);
  assert.equal(row.valueText, 'Unavailable');
});
test('remaining macro facts and all revision/gap notices remain accessible', () => {
  const s = summary();
  s.rows.push({
    ...s.rows[0],
    id: 'macro.cpi_yoy',
    label: 'CPI',
    value: 3.4,
    unit: 'percent',
    observationDate: '2026-08-01',
  });
  s.newsRevision = {
    factCutoff: '2026-10-02T20:00:00Z',
    newsCutoff: '2026-10-03T09:00:00Z',
    revisedAt: '2026-10-03T10:00:00Z',
  };
  s.gaps = ['research'];
  s.optionalGaps = ['bitcoin_futures'];
  s.nextMorningRevision = true;
  const d = buildUsReportDocument(s, 'en');
  assert.equal(
    d.panels.find((p) => p.id === 'additional-observations')!.rows![0].observationDate,
    '2026-08-01',
  );
  const status = d.panels.find((p) => p.id === 'data-status')!.paragraphs!.join(' ');
  for (const timestamp of Object.values(s.newsRevision)) assert.ok(status.includes(timestamp));
  assert.match(status, /research/);
  assert.match(status, /Bitcoin futures/);
});
test('macro units are readable in both locales and repeated values/quality stay in collapsed records', () => {
  const s = summary();
  s.rows = [
    {
      ...s.rows[0],
      id: 'macro.cpi_yoy',
      label: 'CPI',
      value: 3.74,
      unit: 'percent_yoy',
      text: 'CPI 3.74%',
      observationDate: '2026-09-01',
    },
    {
      ...s.rows[0],
      id: 'macro.nonfarm',
      label: 'Nonfarm payrolls',
      value: 29,
      unit: 'thousand_persons',
      text: 'Nonfarm payrolls 29.00 thousand_persons',
      observationDate: '2026-09-01',
    },
  ];
  for (const locale of ['en', 'zh'] as const) {
    const rows = buildUsReportDocument(s, locale).panels.find(
      (p) => p.id === 'additional-observations',
    )!.rows;
    assert.ok(rows != null);
    assert.equal(rows[0].valueText, '3.74%');
    assert.equal(rows[1].valueText, locale === 'en' ? '29.00 thousand people' : '29.00 千人');
    assert.ok(rows.every((r) => !r.details?.length));
    assert.match(rows[0].records!.join(' '), /percent_yoy/);
    assert.match(rows[1].records!.join(' '), /thousand_persons/);
    assert.ok(rows.every((r) => r.observationDate === '2026-09-01' && r.sources!.length === 1));
  }
});

test('rolling daily closes and partial editions use each source value rather than an earlier close', () => {
  for (const [date, close, formatted] of [
    ['2026-10-23', 7623.68, '7,623.68'],
    ['2026-10-26', 7676.77, '7,676.77'],
  ] as const) {
    const s = summary();
    s.date = date;
    s.rows = s.rows.map((row) => ({
      ...row,
      observationDate: date,
      value: row.id === 'index.spx.close' ? close : row.value,
    }));
    for (const locale of ['en', 'zh'] as const) {
      const doc = buildUsReportDocument(s, locale);
      const row = doc.panels.find((panel) => panel.id === 'indices')!.rows![0];
      assert.equal(doc.date, date);
      assert.equal(row.observationDate, date);
      assert.equal(row.cells![0].text, formatted);
      assert.ok(!doc.panels.some((panel) => ['equities', 'treasury'].includes(panel.id)));
    }
  }
});

test('morning image excludes source diagnostics but preserves website detail and adjacent limitations', () => {
  const { buildReportSvg } =
    require('../../src/lib/report-document-svg.ts') as typeof import('../../src/lib/report-document-svg.ts');
  const s = summary();
  s.gaps = ['布伦特期货行情', '黄金期货行情', '白银期货行情'];
  s.sourceCoverage = [{ scope: 'cross_asset', status: 'partial', evidence_count: 2 }];
  for (const locale of ['en', 'zh'] as const) {
    const d = buildUsReportDocument(s, locale),
      coverage = d.panels.find((p) => p.id === 'report-coverage');
    assert.ok(coverage != null);
    assert.equal(coverage.disclosure, true);
    assert.equal(coverage.rows![0].cells![0].text, '2');
    const svg = buildReportSvg(d);
    assert.doesNotMatch(svg, /data-report-panel="report-coverage"/);
    const p = d.panels.find((p) => p.id === 'crossAssets');
    assert.ok(p, 'missing market group must remain visible');
    assert.match(p.notes!.join(' '), locale === 'en' ? /Brent|cross.asset/i : /布伦特|跨资产/);
    assert.match(p.notes!.join(' '), locale === 'en' ? /gold|cross.asset/i : /黄金|跨资产/);
  }
});

test('independent unavailable BTC spot coverage stays adjacent even without a cross-asset table', () => {
  const s = summary();
  s.sourceCoverage = [
    { scope: 'cross_asset', status: 'available', evidence_count: 6 },
    { scope: 'btc_spot', status: 'unavailable', evidence_count: 0 },
  ];
  for (const locale of ['en', 'zh'] as const) {
    const d = buildUsReportDocument(s, locale),
      p = d.panels.find((p) => p.id === 'crossAssets');
    assert.ok(p);
    assert.match(p.notes!.join(' '), locale === 'en' ? /BTC\/USD spot.*incomplete/ : /比特币现货.*不完整/);
  }
});
