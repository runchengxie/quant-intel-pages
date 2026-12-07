import { readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { latestInsight, insightOutcomes, type Insight, type Outcome } from './insights.ts';
import type { ChartCard, ChartStatus } from './chart-data.ts';
import { validateUsReportTime } from './report-time.ts';

export const CHART_KEYS = ['dashboard', 'moneyflow', 'topic', 'sentiment', 'us_overnight', 'weekly_chart'] as const;
export type ChartKey = typeof CHART_KEYS[number];
export const VISUAL_REPORT_START_DATE = '2026-09-28';
export const CHART_TITLES: Record<ChartKey, string> = {
  dashboard: '综合仪表盘', moneyflow: '资金流向图', topic: '热点概念图',
  sentiment: '情绪指标图', us_overnight: '美股隔夜图', weekly_chart: '周度概览图',
};

export type JsonRecord = Record<string, unknown>;
export type ReportRecord = JsonRecord & { id: string; date: string; kind: string; source_url: string; publication?: string };
export type SummaryRecord = JsonRecord & { date: string };
export type MarketDailyRecord = JsonRecord & { run_id: string; content_hash?: unknown; publication?: string };

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isReportRecord(value: unknown): value is ReportRecord {
  return isRecord(value) && typeof value.id === 'string' && typeof value.date === 'string'
    && typeof value.kind === 'string' && typeof value.source_url === 'string';
}

export function dataRoot(): string {
  return path.resolve(process.env.ASTRO_DATA_ROOT || path.join(process.cwd(), 'artifacts/public'));
}

export function readJson(relativePath: string): unknown {
  const file = path.join(dataRoot(), relativePath);
  if (!existsSync(file)) return null;
  return JSON.parse(readFileSync(file, 'utf8')) as unknown;
}

export function loadAllReports(): ReportRecord[] {
  const index = readJson('data/reports.json');
  if (!isRecord(index) || index.schema_version !== 'market_intel_pages.reports.v1' || !Array.isArray(index.reports)) {
    throw new Error('invalid public report index');
  }
  const reports = index.reports.filter(isReportRecord);
  return reports.sort((a, b) =>
    b.date.localeCompare(a.date) || a.kind.localeCompare(b.kind));
}

export function loadReports(): ReportRecord[] {
  const reports = loadAllReports();
  const dates = [...new Set(reports.map((row) => row.date))].slice(0, 5);
  return reports.filter((row) => dates.includes(row.date));
}

export type LoadedCharts = ChartCard[] & { availability?: 'absent' | 'published' };

export function loadChart(reportId: string): LoadedCharts {
  if (!/^\d{4}-\d{2}-\d{2}-(?:morning|evening)$/.test(reportId)) throw new Error('invalid chart identity');
  const chart = readJson(`data/charts/${reportId}.json`);
  if (chart && !isPublicChartPayload(chart, reportId)) throw new Error('unreviewed or mismatched chart file');
  if (isRecord(chart) && Array.isArray(chart.charts) && chart.charts.every(isChartCard)) {
    return Object.assign(chart.charts, { availability: 'published' as const });
  }
  return Object.assign(CHART_KEYS.map((key) => ({
    key, title: key === 'sentiment' && reportId.endsWith('-evening') ? '市场温度计' : CHART_TITLES[key],
    status: 'missing' as const, reason: '尚无通过逐点审核的公开图表数据', points: [],
  })), { availability: 'absent' as const });
}

function isChartCard(value: unknown): value is ChartCard {
  return isRecord(value) && typeof value.key === 'string' && typeof value.title === 'string'
    && isChartStatus(value.status)
    && (value.reason === undefined || value.reason === null || typeof value.reason === 'string')
    && Array.isArray(value.points) && value.points.every((point) => isRecord(point)
      && typeof point.label === 'string' && typeof point.value === 'number' && Number.isFinite(point.value)
      && typeof point.unit === 'string' && typeof point.observation_date === 'string'
      && /^\d{4}-\d{2}-\d{2}$/.test(point.observation_date) && typeof point.source_label === 'string'
      && typeof point.source_url === 'string' && /^https:\/\//.test(point.source_url));
}

function isChartStatus(value: unknown): value is ChartStatus {
  return value === 'ok' || value === 'degraded' || value === 'missing' || value === 'skipped';
}

function isPublicChartPayload(chart: unknown, reportId: string): boolean {
  if (!isRecord(chart)) return false;
  return chart.schema_version === 'market_intel.a_share_charts.v1' && chart.publication === 'public'
    && chart.report_id === reportId && chart.date === reportId.slice(0, 10) && chart.kind === reportId.slice(11)
    && typeof chart.generated_at === 'string' && !Number.isNaN(Date.parse(chart.generated_at))
    && typeof chart.content_sha256 === 'string' && /^[a-f0-9]{64}$/i.test(chart.content_sha256)
    && Array.isArray(chart.charts) && chart.charts.every(isChartCard);
}

export function loadMarkdown(report: ReportRecord): string {
  if (report.source_url !== `reports/${report.id}.md`) throw new Error('report Markdown path mismatch');
  return readFileSync(path.join(dataRoot(), report.source_url), 'utf8');
}

export function loadSummaries(reports: ReportRecord[]): SummaryRecord[] {
  const allowed = new Set(reports.map((row) => row.id));
  const payload = readJson('data/daily_summaries.json');
  const summaries = isRecord(payload) && Array.isArray(payload.summaries)
    ? payload.summaries.filter((row): row is SummaryRecord => isRecord(row) && typeof row.date === 'string') : [];
  return summaries.filter((row) => allowed.has(String(row.morning_report_id)) && allowed.has(String(row.evening_report_id)));
}

export function loadMarketDaily(): MarketDailyRecord & { date: string; markdown: string | null; hasCitationFreeMarkdown: boolean } | null {
  const value = readJson('data/market_daily_report.json');
  if (!isRecord(value) || typeof value.run_id !== 'string' || !/^daily-\d{4}-\d{2}-\d{2}$/.test(value.run_id)) return null;
  return withMarketDailyFiles(value as MarketDailyRecord);
}

function withMarketDailyFiles(report: MarketDailyRecord): MarketDailyRecord & { date: string; markdown: string | null; hasCitationFreeMarkdown: boolean } {
  validateUsReportTime(report);
  const date = report.run_id.slice(6);
  const file = path.join(dataRoot(), `reports/${date}-market-daily.md`);
  const reading = path.join(dataRoot(), `reports/${date}-market-daily-no-citations.md`);
  return { ...report, date, markdown: existsSync(file) ? readFileSync(file, 'utf8') : null, hasCitationFreeMarkdown: existsSync(reading) };
}

export function loadMarketDailyHistory(): Array<MarketDailyRecord & { date: string; markdown: string; hasCitationFreeMarkdown: boolean }> {
  const history = readJson('data/market_daily_reports.json');
  const historyRows = isRecord(history) && history.schema_version === 'market_intel_pages.us_daily_history.v1'
    && Array.isArray(history.reports) ? history.reports : [];
  const fallback = loadMarketDaily();
  const rows = historyRows.length ? historyRows : fallback ? [fallback] : [];
  return rows.filter((row): row is MarketDailyRecord => isRecord(row) && typeof row.run_id === 'string'
    && row.publication === 'public' && /^daily-\d{4}-\d{2}-\d{2}$/.test(row.run_id))
    .slice(0, 5).map((row) => withMarketDailyFiles(row as MarketDailyRecord))
    .filter((row): row is MarketDailyRecord & { date: string; markdown: string; hasCitationFreeMarkdown: boolean } => row.markdown !== null);
}

export function loadLatestInsight(): Insight | null {
  return latestInsight(readJson('data/insights.json'));
}

export function loadInsightOutcomes(): Outcome[] {
  return insightOutcomes(readJson('data/insights.json'));
}

export type UsDailyStatus = {
  market: 'complete' | 'incomplete' | 'unknown';
  research: 'reviewed' | 'not_included' | 'unknown';
  publication: 'published' | 'unknown';
};

/** Only present the producer's assessment when its signed report identity matches. */
export function loadUsDailyStatus(report: MarketDailyRecord): UsDailyStatus {
  const unknown: UsDailyStatus = { market: 'unknown', research: 'unknown', publication: 'unknown' };
  const payload = readJson('data/us_daily_status.json');
  if (!isRecord(payload) || payload.schema_version !== 'market_intel_pages.us_daily_status.v1'
    || !Array.isArray(payload.reports) || report.publication !== 'public'
    || typeof report.content_hash !== 'string' || !/^[a-f0-9]{64}$/i.test(report.content_hash)) return unknown;
  const matches = payload.reports.filter((row) => isRecord(row) && row.run_id === report.run_id
    && row.date === report.run_id.slice(6) && row.content_hash === report.content_hash);
  if (matches.length !== 1) return unknown;
  const row = matches[0];
  const status = row.report_status;
  if (!isRecord(status) || !['complete', 'incomplete'].includes(String(status.market))
    || !['reviewed', 'not_included', 'unknown'].includes(String(status.research))
    || status.publication !== 'published' || !Array.isArray(row.missing_market_facts)
    || !row.missing_market_facts.every((fact: unknown) => typeof fact === 'string')) return unknown;
  return { market: status.market, research: status.research, publication: status.publication } as UsDailyStatus;
}
