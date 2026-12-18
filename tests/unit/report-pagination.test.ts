import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildReportImages } from '../../src/lib/report-sections.ts';
import type { ReportPanel, ReportDocument } from '../../src/lib/report-document.ts';
const doc = (panels: ReportPanel[]): ReportDocument => ({
  id: 'long',
  title: 'Report',
  date: '2026-12-07',
  locale: 'en',
  panels,
});
test('complete ordered report spans bounded images without losing rows', () => {
  const panels: ReportPanel[] = Array.from({ length: 40 }, (_, i) => ({
    id: `panel-${i}`,
    title: `Panel ${i}`,
    kind: 'text',
    rows: [{ id: `row-${i}`, label: `Unique content ${i} ${'Detailed observation. '.repeat(60)}` }],
  }));
  const images = buildReportImages(doc(panels));
  assert.ok(images.length > 1);
  const joined = images.join('');
  for (let i = 0; i < 40; i++)
    assert.equal((joined.match(new RegExp(`data-report-row="row-${i}"`, 'g')) || []).length, 1);
  assert.deepEqual(
    [...joined.matchAll(/data-report-panel="(panel-\d+)"/g)].map((x) => x[1]),
    panels.map((x) => x.id),
  );
  for (const svg of images) {
    assert.ok(Number(/height="(\d+)"/.exec(svg)![1]) <= 8000);
    assert.ok(Buffer.byteLength(svg) <= 2_000_000);
  }
});
test('oversized text panels split between complete rows and retain trailing notes', () => {
  const rows = Array.from({ length: 70 }, (_, i) => ({
    id: `r${i}`,
    label: `Row ${i} ${'Readable evidence. '.repeat(40)}`,
  }));
  const images = buildReportImages(
    doc([{ id: 'large', title: 'Large', kind: 'text', rows, notes: ['Final limitation'] }]),
  );
  assert.ok(images.length > 1);
  for (const row of rows) assert.equal(images.join('').split(`data-report-row="${row.id}"`).length - 1, 1);
  assert.equal(images.join('').split('Final limitation').length - 1, 1);
});
test('unsplittable row fails with report and panel diagnostic instead of omission', () => {
  assert.throws(
    () =>
      buildReportImages(
        doc([
          {
            id: 'impossible',
            title: 'Huge',
            kind: 'text',
            rows: [{ id: 'huge', label: 'evidence '.repeat(100000) }],
          },
        ]),
      ),
    /long.*impossible.*cannot fit/i,
  );
});
test('section images also paginate long groups instead of blocking report publication', () => {
  const { buildReportSectionImages } =
    require('../../src/lib/report-sections.ts') as typeof import('../../src/lib/report-sections.ts');
  const panels: ReportPanel[] = Array.from({ length: 40 }, (_, i) => ({
    id: `research-${i}`,
    title: `Research ${i}`,
    kind: 'text',
    rows: [{ id: `r${i}`, label: 'Complete finding. '.repeat(80) }],
  }));
  const sections = buildReportSectionImages(doc(panels));
  assert.ok(sections.length > 1);
  assert.equal(new Set(sections.map((x) => x.key)).size, sections.length);
});
test('each saved page visibly identifies sequence in its report language', () => {
  const panels: ReportPanel[] = Array.from({ length: 40 }, (_, i) => ({
    id: `p${i}`,
    title: 'Panel',
    kind: 'text',
    rows: [{ id: `r${i}`, label: 'Complete observation. '.repeat(80) }],
  }));
  for (const locale of ['en', 'zh'] as const) {
    const images = buildReportImages({ ...doc(panels), locale });
    assert.ok(images.length > 1);
    for (let i = 0; i < images.length; i++)
      assert.ok(
        images[i].includes(
          locale === 'en' ? `Page ${i + 1}/${images.length}` : `第 ${i + 1}/${images.length} 页`,
        ),
      );
  }
  const single = buildReportImages(doc([]))[0];
  assert.ok(!single.includes('Page 1/1'));
});
test('modest panel whitespace reduction keeps a near-budget report together without shrinking type', () => {
  const panels: ReportPanel[] = Array.from({ length: 32 }, (_, i) => ({
    id: `p${i}`,
    title: 'Panel',
    kind: 'text',
    rows: [{ id: `r${i}`, label: 'Observation. '.repeat(i < 13 ? 64 : 63) }],
  }));
  const images = buildReportImages(doc(panels));
  assert.equal(images.length, 1);
  assert.ok(Number(/height="(\d+)"/.exec(images[0])![1]) <= 8000);
  assert.match(images[0], /font-size="19"/);
  assert.match(images[0], /font-size="13"/);
  for (let i = 0; i < 32; i++) assert.equal(images[0].split(`data-report-row="r${i}"`).length - 1, 1);
});
test('genuinely long reports balance complete panels across pages instead of leaving a tiny tail', () => {
  const { buildReportImagePages } =
    require('../../src/lib/report-sections.ts') as typeof import('../../src/lib/report-sections.ts');
  const panels: ReportPanel[] = Array.from({ length: 69 }, (_, i) => ({
    id: `p${i}`,
    title: 'Panel',
    kind: 'text',
    rows: [{ id: `r${i}`, label: 'Observation. '.repeat(63) }],
  }));
  const pages = buildReportImagePages(doc(panels));
  assert.equal(pages.length, 3);
  const counts = pages.map((p) => p.document.panels.length);
  assert.ok(Math.max(...counts) - Math.min(...counts) <= 1, `Unbalanced complete panels: ${counts}`);
  assert.deepEqual(
    pages.flatMap((p) => p.document.panels.map((p) => p.id)),
    panels.map((p) => p.id),
  );
  for (const page of pages) {
    assert.ok(Number(/height="(\d+)"/.exec(page.svg)![1]) <= 8000);
    assert.ok(Buffer.byteLength(page.svg) <= 2_000_000);
  }
});
test('balancing retains an indivisible large panel even when a shorter page is unavoidable', () => {
  const { buildReportImagePages } =
    require('../../src/lib/report-sections.ts') as typeof import('../../src/lib/report-sections.ts');
  const panels: ReportPanel[] = [
    {
      id: 'large-chart-context',
      title: 'Complete analysis',
      kind: 'text',
      paragraphs: Array(220).fill('Evidence retained.'),
    },
    {
      id: 'short-context',
      title: 'Limitations',
      kind: 'text',
      paragraphs: Array(45).fill('Source limitation retained.'),
    },
  ];
  const pages = buildReportImagePages(doc(panels));
  assert.equal(pages.length, 2);
  assert.deepEqual(
    pages.map((p) => p.document.panels.map((p) => p.id)),
    [['large-chart-context'], ['short-context']],
  );
  assert.equal(
    pages
      .map((p) => p.svg)
      .join('')
      .split('Evidence retained.').length - 1,
    220,
  );
  assert.equal(
    pages
      .map((p) => p.svg)
      .join('')
      .split('Source limitation retained.').length - 1,
    45,
  );
});
test('byte-constrained balancing keeps complete panels within the SVG budget even when heights stay uneven', () => {
  const { buildReportImagePages } =
    require('../../src/lib/report-sections.ts') as typeof import('../../src/lib/report-sections.ts');
  const panels: ReportPanel[] = [
    {
      id: 'large-svg-first',
      title: 'First complete table',
      kind: 'rows',
      rows: [{ id: 'a', label: 'A', valueText: 'x'.repeat(1_050_000) }],
    },
    {
      id: 'large-svg-second',
      title: 'Second complete table',
      kind: 'rows',
      rows: [{ id: 'b', label: 'B', valueText: 'x'.repeat(1_050_000) }],
    },
    {
      id: 'context',
      title: 'Context',
      kind: 'text',
      paragraphs: Array(200).fill('Complete evidence context.'),
    },
  ];
  const pages = buildReportImagePages(doc(panels));
  assert.equal(pages.length, 2);
  assert.deepEqual(
    pages.flatMap((p) => p.document.panels.map((p) => p.id)),
    ['large-svg-first', 'large-svg-second', 'context'],
  );
  for (const page of pages) assert.ok(Buffer.byteLength(page.svg) <= 2_000_000);
});
