import { validateUsReportTime } from './report-time.ts';
import type { MarketDailyRecord } from './reports.ts';

export type SiteLocale = 'en' | 'zh';
export const publicationPaused = true;
export const siteLabels = {
  en: {
    pause: 'Updates are paused. The dates and schedules below refer to archived editions.',
    methodTitle: 'How the reports are made',
    method: 'The reporting pipeline collects observations and records a date for each series. It exports a snapshot for the website. The site displays that snapshot without fetching fresh quotes. When a report includes model commentary, check its interpretation against the linked sources.',
    gaps: 'A market holiday and a missing observation have different meanings. Check the session status and the last observation date before comparing markets. A missing return does not mean zero.',
    marketDay: 'U.S. trading day (America/New_York)', reportDay: 'Report date', usSchedule: (time: string) => `Planned delivery ${time} · Beijing time`, asiaSchedule: 'Planned publication 19:00 · Beijing time', generationMissing: 'Actual generation time unavailable.',
    navigation: 'Primary navigation', us: 'U.S. Morning', asia: 'Asia Evening', weekly: 'Weekly Style Analysis', about: 'About',
    language: '中文', switchDark: 'Switch to dark mode', switchLight: 'Switch to light mode',
    aboutTitle: 'About this project',
    intro: 'Quant Market Intel brings together U.S. morning reports, Asia evening reports and weekly market style analysis. Read the latest report first, then use earlier editions to follow how the observations changed.',
    publications: 'What you can read',
    usDescription: 'A review of the previous U.S. session, with market prices, reviewed news and source links. When available, the report shows its planned delivery time in Beijing.',
    asiaDescription: 'A review of Asian market closes, session status and reviewed news. Scheduled for 19:00 Beijing time.',
    weeklyDescription: 'Weekly observations of value regimes, large- and small-cap relative strength and crowding, with historical charts and source data.',
    datesTitle: 'Read the dates and sources',
    dates: 'The report date, generation time and observation dates describe different things. Check the dates beside each series and the source evidence; a publication date does not mean every observation is from that day. Market holidays and missing data are identified in the report.',
    readingTitle: 'Reading and sharing',
    reading: 'Use the language and theme controls on any page. Weekly reports include native charts and optional interactive views; dated links preserve the edition you are reading. Image and source downloads remain available on the report pages.',
    limitsTitle: 'Scope and limitations',
    limits: 'These reports are research references. Historical returns, style classifications and crowding observations do not predict future performance. Read the evidence and data limitations alongside each conclusion.',
    linksTitle: 'Methods and project source', docs: 'Methods and detailed documentation', source: 'Website source on GitHub',
  },
  zh: {
    pause: '报告暂停更新。下方日期和计划时间对应已发布的历史报告。',
    methodTitle: '报告怎么生成',
    method: '上游程序采集数据，逐项记录观测日期，再导出一份快照。网站按快照展示，不实时拉取行情。有些报告附有模型解读，可以对照文中链接核查原始材料。',
    gaps: '休市和缺数据要分开看。比较两个市场前，先核对交易状态和最近一次观测日期。收益率缺失时，不能按零计算。',
    marketDay: '美股交易日（美东时间）', reportDay: '报告日期', usSchedule: (time: string) => `计划发送 ${time} · 北京时间`, asiaSchedule: '计划发布 19:00 · 北京时间', generationMissing: '实际生成时间未提供',
    navigation: '主导航', us: '美股早报', asia: '亚洲晚报', weekly: '每周风格分析', about: '关于此项目',
    language: 'English', switchDark: '切换深色模式', switchLight: '切换浅色模式',
    aboutTitle: '关于此项目',
    intro: 'Quant 市场情报汇集美股早报、亚洲晚报和每周市场风格分析。你可以先读最新一期，再通过历史版本了解市场观察如何变化。',
    publications: '这里有哪些报告',
    usDescription: '梳理上一交易日的美股行情、经核实新闻和来源链接。有计划发送时间时，报告会按北京时间标明。',
    asiaDescription: '梳理亚洲市场收盘行情、各市场交易状态和经核实新闻，计划于北京时间 19:00 发布。',
    weeklyDescription: '观察价值风格状态、大小盘相对强弱和拥挤度，提供历史图表及来源数据。',
    datesTitle: '如何看日期与来源',
    dates: '阅读时请先看指标旁的数据日期和来源。报告日期说明这是哪一期，生成时间说明报告何时写成，每项数据仍以自己的观测日为准。报告会注明休市和数据缺项。',
    readingTitle: '阅读与分享',
    reading: '每个页面都可以切换中英文和深浅主题。周报正文直接展示图表，交互图表可以按需展开。分享当期链接可以保留报告版本，图片和来源文件可在报告页下载。',
    limitsTitle: '范围与局限',
    limits: '报告供研究参考。历史收益和风格观察只描述已发生的市场情况，未来表现仍有不确定性。请结合样本范围阅读拥挤度，并查看各项结论的依据和数据局限。',
    linksTitle: '方法与项目源码', docs: '计算方法与详细文档', source: 'GitHub 网站源码',
  },
} as const;

export function usSession(report: (MarketDailyRecord & { date: string }) | null, locale: SiteLocale) {
  const labels = siteLabels[locale];
  const time = report && validateUsReportTime(report);
  if (!time) return { label: labels.reportDay, date: report?.date, schedule: undefined };

  const clock = new Intl.DateTimeFormat('en-GB', {
    timeZone: time.timezone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
  }).format(new Date(time.scheduled_delivery_at));
  return { label: labels.marketDay, date: time.us_trade_date, schedule: labels.usSchedule(clock) };
}
