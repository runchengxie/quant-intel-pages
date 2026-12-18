import { test } from 'node:test';
import assert from 'node:assert/strict';
const meta = (): import('../../src/lib/report-followup.ts').ReportFollowup => ({
  schema_version: 'report_followup.v1',
  report_id: 'daily-2026-12-07',
  cutoff_at: '2026-12-08T06:12:00+08:00',
  baseline: { status: 'unavailable', report_id: null, cutoff_at: null, sha256: null },
  coverage: [{ scope: 'news', status: 'partial', evidence_count: 1 }],
  evidence_sha256: '0'.repeat(64),
  watchpoints: [],
});
test('followup validates explicit metadata and preserves missing baseline without outcomes', async () => {
  const { validateReportFollowup, followupPanels } = await import('../../src/lib/report-followup.ts');
  const v = validateReportFollowup(meta(), 'daily-2026-12-07');
  assert.equal(v.baseline.status, 'unavailable');
  assert.match(JSON.stringify(followupPanels(undefined, 'en')), /unavailable/);
  for (const change of [
    { cutoff_at: '2026-12-08' },
    { baseline: { ...meta().baseline, status: 'provided' } },
    { coverage: [{ scope: 'news', status: 'quiet', evidence_count: 0 }] },
  ])
    assert.throws(() => validateReportFollowup({ ...meta(), ...change }, meta().report_id));
});
test('watchpoints retain authored state, provenance and source language', async () => {
  const { validateReportFollowup, followupPanels } = await import('../../src/lib/report-followup.ts');
  const v = meta();
  v.watchpoints = [
    {
      watch_id: 'rates.next',
      text: { 'zh-CN': '观察利率' },
      status: 'open',
      due_at: '2026-12-01T00:00:00Z',
      evidence_ids: ['old.rate'],
      origin_report_id: 'daily-2026-12-04',
      known_at: '2026-12-04T00:00:00Z',
      source_urls: ['https://example.com/rates'],
    },
  ];
  v.baseline = {
    status: 'provided',
    report_id: 'daily-2026-12-04',
    cutoff_at: '2026-12-04T06:00:00Z',
    sha256: '1'.repeat(64),
  };
  const parsed = validateReportFollowup(v, v.report_id);
  const rendered = JSON.stringify(followupPanels(parsed, 'en'));
  assert.match(rendered, /Open/);
  assert.match(rendered, /zh-CN/);
  assert.match(rendered, /old.rate/);
  assert.doesNotMatch(rendered, /resolved/);
  assert.throws(() =>
    validateReportFollowup(
      { ...v, watchpoints: [{ ...v.watchpoints[0], known_at: '2026-12-09T00:00:00Z' }] },
      v.report_id,
    ),
  );
});
test('portable digest binds IEEE754 numeric fields and excludes retrieval and titles', async () => {
  const { sha256, evidenceDigest } = await import('../../src/lib/evidence-digest.ts');
  const { createHash } = require('node:crypto') as typeof import('node:crypto');
  for (const s of ['', 'abc', '观察事项', 'a'.repeat(200)])
    assert.equal(sha256(s), createHash('sha256').update(s).digest('hex'));
  const row = { id: 'rates.x', value: 3, source_url: 'https://example.com', quality: 'ok' };
  assert.equal(evidenceDigest([row]), evidenceDigest([{ ...row, previous: null, revised: null }]));
  assert.equal(
    evidenceDigest([row]),
    evidenceDigest([{ ...row, retrieved_at: 'later', headline: 'changed' }]),
  );
  assert.notEqual(evidenceDigest([row]), evidenceDigest([{ ...row, value: 4 }]));
  assert.throws(() => evidenceDigest([{ ...row, value: Infinity }]));
});
test('current evidence must bind IDs, source URLs and values; carried IDs remain distinct', async () => {
  const { validateFollowupEvidence } = await import('../../src/lib/report-followup.ts');
  const { evidenceDigest } = await import('../../src/lib/evidence-digest.ts');
  const v = meta(),
    rows = [
      {
        id: 'rates.x',
        value: 3,
        source_time: '2026-12-07T00:00:00Z',
        source_url: 'https://example.com/rates',
      },
    ];
  v.evidence_sha256 = evidenceDigest(rows);
  v.watchpoints = [
    {
      watch_id: 'rates.next',
      text: { 'en-US': 'Check rates' },
      status: 'open',
      due_at: null,
      evidence_ids: ['rates.x'],
      origin_report_id: v.report_id,
      known_at: v.cutoff_at,
      source_urls: ['https://example.com/rates'],
    },
  ];
  validateFollowupEvidence(v, rows);
  assert.throws(() => validateFollowupEvidence(v, [{ ...rows[0], value: 4 }]));
  assert.throws(() => validateFollowupEvidence(v, []));
  assert.throws(() =>
    validateFollowupEvidence(
      { ...v, watchpoints: [{ ...v.watchpoints[0], source_urls: ['https://evil.example'] }] },
      rows,
    ),
  );
});
test('US admission rejects present tampering; historical absence has explicit coverage in shared documents', async () => {
  const { summarizeMarketDaily } = await import('../../src/lib/market-daily-utils.ts');
  const { buildUsReportDocument } = await import('../../src/lib/us-report-document.ts');
  const { evidenceDigest } = await import('../../src/lib/evidence-digest.ts');
  const payload = {
    schema_version: '1.0',
    run_id: 'daily-2026-12-07',
    facts: [
      {
        id: 'macro.cpi_yoy',
        metric: 'cpi',
        unit: 'percent',
        value: 3,
        observation_date: '2026-12-07',
        quality: 'ok',
        source: 'FRED',
        source_url: 'https://fred.stlouisfed.org/series/CPIAUCSL',
      },
    ],
    events: [],
    source_status: { research: { quality: 'reviewed' } },
  };
  const old = summarizeMarketDaily(payload);
  assert.ok(old);
  assert.equal(old.sourceCoverage!.find((c) => c.scope === 'research')!.status, 'not_provided');
  assert.match(JSON.stringify(buildUsReportDocument(old, 'en')), /comprehensive news/);
  const follow = meta();
  follow.evidence_sha256 = evidenceDigest([]);
  assert.ok(summarizeMarketDaily({ ...payload, report_followup: follow }));
  assert.equal(
    summarizeMarketDaily({ ...payload, report_followup: { ...follow, report_id: 'other' } }),
    null,
  );
  assert.equal(
    summarizeMarketDaily({ ...payload, report_followup: { ...follow, evidence_sha256: '0'.repeat(64) } }),
    null,
  );
});
test('Asia admits bound metadata before holiday early return and keeps both locale panels', async () => {
  const { buildAsiaReportDocument } = await import('../../src/lib/asia-report-document.ts');
  const { followupFromMarkdown } = await import('../../src/lib/report-followup.ts');
  const { evidenceDigest } = await import('../../src/lib/evidence-digest.ts');
  const follow = meta();
  follow.report_id = 'asia-2026-12-07-evening';
  follow.evidence_sha256 = evidenceDigest([]);
  const source = `<!-- report-followup: ${JSON.stringify(follow)} -->\n<!-- report-followup-evidence: [] -->\n## 亚洲市场收盘复盘（20261207）\nA 股今日休市。`;
  for (const locale of ['en', 'zh'] as const) {
    const doc = buildAsiaReportDocument(
      { id: follow.report_id, date: '2026-12-07', kind: 'evening' },
      [],
      source,
      locale,
    );
    assert.ok(doc.panels.find((p) => p.id === 'report-coverage'));
    assert.ok(doc.panels.find((p) => p.id === 'report-followup'));
  }
  assert.throws(() =>
    followupFromMarkdown(source.replace('<!-- report-followup-evidence: [] -->', ''), follow.report_id),
  );
  assert.throws(() => followupFromMarkdown(source, 'other'));
});
test('provider canonical fixture numeric and absent-field digest stays interoperable', async () => {
  const { evidenceDigest } = await import('../../src/lib/evidence-digest.ts');
  assert.equal(
    evidenceDigest([
      {
        id: 'fact-1',
        value: 3,
        source_url: 'https://example.org/data',
        source_time: '2026-12-07T00:00:00+00:00',
        quality: 'official',
      },
    ]),
    '6cb6d9b2f35eb8c963b312ae445f8b7bf84262bade7377dedcf3fc35d378dd70',
  );
});
test('large valid watchpoint sets keep complete state and explicitly bound shared image/web presentation', async () => {
  const { validateReportFollowup, followupPanels } = await import('../../src/lib/report-followup.ts');
  const { buildReportSvg } = await import('../../src/lib/report-document-svg.ts');
  const v = meta();
  v.watchpoints = Array.from({ length: 50 }, (_, i) => ({
    watch_id: `watch.${i}`,
    text: { 'en-US': 'Watch the next release. '.repeat(20) },
    status: 'open',
    due_at: null,
    evidence_ids: ['fact.x'],
    origin_report_id: v.report_id,
    known_at: v.cutoff_at,
    source_urls: ['https://example.com'],
  }));
  const admitted = validateReportFollowup(v, v.report_id);
  for (const locale of ['en', 'zh'] as const) {
    const panels = followupPanels(admitted, locale);
    assert.equal(panels[1].rows!.length, 3);
    assert.equal(admitted.watchpoints.length, 50);
    assert.match(JSON.stringify(panels), /47/);
    assert.ok(
      Number(
        /height="(\d+)"/.exec(
          buildReportSvg({ id: 'bounded', title: 'Report', date: '2026-12-07', locale, panels }),
        )![1],
      ) < 8000,
    );
  }
  const carry = { ...v.watchpoints[0], origin_report_id: 'forged', status: 'resolved' };
  assert.throws(() => validateReportFollowup({ ...v, watchpoints: [carry] }, v.report_id));
});
test('Asia comment transport rejects malformed, orphan, duplicate and private or extra evidence', async () => {
  const { followupFromMarkdown } = await import('../../src/lib/report-followup.ts');
  const { evidenceDigest } = await import('../../src/lib/evidence-digest.ts');
  const v = meta();
  v.evidence_sha256 = evidenceDigest([]);
  const m = `<!-- report-followup: ${JSON.stringify(v)} -->`;
  const e = '<!-- report-followup-evidence: [] -->';
  assert.ok(followupFromMarkdown(`${m}\n${e}`, v.report_id));
  for (const bad of [
    e,
    '<!-- report-followup: broken',
    `${m}\n${e}\n${e}`,
    `${m}\n<!-- report-followup-evidence: [{"id":"unused","value":1}] -->`,
    `${m}\n<!-- report-followup-evidence: [{"id":"unused","private":"x"}] -->`,
    `${m}\n<!-- report-followup-evidence: ${' '.repeat(2 * 1024 * 1024)}[] -->`,
  ])
    assert.throws(() => followupFromMarkdown(bad, v.report_id));
  assert.equal(followupFromMarkdown('ordinary source', v.report_id), undefined);
});
test('legacy coverage follows conservative source evidence counts and research selection rules', async () => {
  const { fallbackSourceCoverage } = await import('../../src/lib/report-followup.ts');
  const coverage = fallbackSourceCoverage(
    {
      quotes: { quality: 'ok' },
      rates: { quality: 'degraded' },
      equities: { reason: 'holiday_reference' },
      research: { quality: 'reviewed' },
    },
    [],
    [],
  );
  assert.equal(coverage.find((c) => c.scope === 'quotes')!.status, 'unknown');
  assert.equal(coverage.find((c) => c.scope === 'rates')!.status, 'unavailable');
  assert.equal(coverage.find((c) => c.scope === 'equities')!.status, 'unknown');
  assert.equal(coverage.find((c) => c.scope === 'research')!.status, 'not_provided');
  const present = fallbackSourceCoverage(
    { rates: { quality: 'lagged' } },
    [{ id: 'treasury.x' }],
    [{ id: 'event.x', quality: 'reviewed', event_type: 'news' }],
  );
  assert.equal(present.find((c) => c.scope === 'rates')!.status, 'partial');
  assert.equal(present.find((c) => c.scope === 'research')!.status, 'partial');
});
test('current watchpoint cannot know later timed or date-only evidence', async () => {
  const { validateFollowupEvidence } = await import('../../src/lib/report-followup.ts');
  const { evidenceDigest } = await import('../../src/lib/evidence-digest.ts');
  const v = meta();
  v.watchpoints = [
    {
      watch_id: 'point.x',
      text: { 'en-US': 'Check' },
      status: 'open',
      due_at: null,
      evidence_ids: ['event.x'],
      origin_report_id: v.report_id,
      known_at: '2026-12-07T01:00:00Z',
      source_urls: ['https://example.com'],
    },
  ];
  for (const row of [
    { id: 'event.x', source_url: 'https://example.com' },
    { id: 'event.x', source_url: 'https://example.com', source_time: '2026-12-07T02:00:00Z' },
    {
      id: 'event.x',
      source_url: 'https://example.com',
      source_time: null,
      publication_precision: 'date',
      source_date: '2026-12-07',
      source_timezone: 'unknown',
      usage: 'background',
    },
  ]) {
    v.evidence_sha256 = evidenceDigest([row]);
    assert.throws(() => validateFollowupEvidence(v, [row]));
  }
});
test('producer visible followup section is replaced by bounded shared panels in actual Asia document', async () => {
  const { buildAsiaReportDocument } = await import('../../src/lib/asia-report-document.ts');
  const { buildReportSvg } = await import('../../src/lib/report-document-svg.ts');
  const { evidenceDigest } = await import('../../src/lib/evidence-digest.ts');
  const v = meta();
  v.watchpoints = Array.from({ length: 50 }, (_, i) => ({
    watch_id: `watch.${i}`,
    text: { 'en-US': 'Long check question. '.repeat(23) },
    status: 'open',
    due_at: null,
    evidence_ids: ['fact.x'],
    origin_report_id: v.report_id,
    known_at: v.cutoff_at,
    source_urls: ['https://example.com'],
  }));
  const evidence = [
    { id: 'fact.x', value: 3, source_time: '2026-12-07T00:00:00Z', source_url: 'https://example.com' },
  ];
  v.evidence_sha256 = evidenceDigest(evidence);
  for (const heading of ['覆盖情况与后续跟踪', 'Coverage and followup']) {
    const markdown = `<!-- report-followup: ${JSON.stringify(v)} -->\n<!-- report-followup-evidence: ${JSON.stringify(evidence)} -->\n### ${heading}\n\n${v.watchpoints.map((w) => '- ' + w.watch_id + ': ' + w.text['en-US']).join('\n')}\n\n## 一、市场状态\nCalm`;
    for (const locale of ['en', 'zh'] as const) {
      const doc = buildAsiaReportDocument(
        { id: v.report_id, date: '2026-12-07', kind: 'evening' },
        [],
        markdown,
        locale,
      );
      assert.ok(!doc.panels.some((p) => p.id.startsWith('source-')));
      assert.equal(doc.panels.find((p) => p.id === 'report-followup')!.rows!.length, 3);
      assert.ok(Number(/height="(\d+)"/.exec(buildReportSvg(doc))![1]) < 8000);
    }
  }
});
