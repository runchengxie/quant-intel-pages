export const SUPPORTED_LOCALES = ['en-US', 'zh-CN'] as const;
export type Locale = typeof SUPPORTED_LOCALES[number];

export const PAGE_NOT_FOUND_LABELS = {
  title: ['页面未找到', 'Page not found'],
  description: ['此地址可能已变更。请查看最新报告，或切换到中文。', 'The address may have changed. Open the latest reports or switch to Chinese.'],
  home: ['最新报告', 'Latest reports'],
  chinese: ['中文', '中文'],
} as const;

export const ASIA_NEWS_LABELS = {
  title: ['亚洲市场新闻', 'Asia market news'], cn: ['A 股新闻', 'Mainland China news'], hk: ['港股新闻', 'Hong Kong news'],
  missing: ['暂无通过逐条审核的公开新闻。', 'No individually reviewed public news is available.'],
  dateOnly: ['来源仅提供日期，未提供具体发布时间。', 'The source provides a date only, without a publication time.'],
  translationMissing: ['英文译文缺项，保留来源语言。', 'English translation unavailable; source-language evidence retained.'],
  holiday: ['休市日发布的背景材料。', 'Background information published on a market holiday.'],
  cutoff: ['新闻截至', 'News cutoff'],
} as const;

export const US_REPORT_LABELS = {
  treasuryEvidenceCutoff: ['美债参考值核验截至（美东）', 'Treasury reference checked through (ET)'],
  treasuryClosedReference: ['美债休市，参考收益率截至', 'Treasury market closed; reference yields as of'],
  lastSessionChange: ['最近交易日变动', 'Last-session change'],
  treasuryHolidayReason: ['美债休市，展示最近交易日参考值及该交易日变动', 'Treasury market closed; values and changes refer to the last trading session'],
  treasuryExpectedFresh: ['应有观测日数据齐全', 'Expected observation data is complete'],
  treasuryObservationStale: ['尚未取得应有观测日数据', 'Expected observation data is unavailable'],
  treasuryReferenceDate: ['参考观测日', 'Reference observation date'],
  treasuryLastSessionYieldChange: ['收益率最近交易日变动', 'yield last-session change'],

  btcSpotGap: ['比特币现货行情', 'Bitcoin spot prices'],
  btcFuturesGap: ['比特币期货行情', 'Bitcoin futures prices'],
  optionalUnavailable: ['未提供可选数据。', 'Optional data unavailable: '],
  dataNotes: ['数据说明', 'Data notes'],
  optionalSpotUnaffected: ['不影响已核实的现货行情。', 'Verified spot prices are unaffected.'],
  researchContext: ['已核实解读', 'Reviewed interpretation'],
  downloadPng: ['下载图片版 PNG', 'Download PNG'],
  pngGenerating: ['正在生成 PNG…', 'Generating PNG…'],
  pngDone: ['图片版 PNG 已生成。', 'PNG generated.'],
  pngFailed: ['PNG 生成失败。请直接阅读网页报告。', 'PNG generation failed. Read the web report instead.'],
  recentReports: ['近期美股报告', 'Recent U.S. reports'],
  generated: ['生成时间', 'Generated'],
  drivers: ['市场驱动因素', 'Market drivers'],
  macroNews: ['经济数据与美联储动态', 'Economic releases and Federal Reserve updates'],
  companyNews: ['公司新闻', 'Company news'],
  dateOnly: ['仅提供日期', 'Date only'],
  unknownTimezone: ['时区未知', 'Timezone unknown'],
  sourcePublication: ['来源发布日期', 'Source publication'],
  filingAcceptance: ['申报受理时间', 'Filing acceptance'],
  marketCutoff: ['行情截至', 'Market facts cutoff'],
  newsRevised: ['新闻修订', 'News revised'],
  newsCutoff: ['新闻资料截止', 'News evidence cutoff'],
  newsMissing: ['暂无经核实新闻。', 'No reviewed news available.'],
  newsOnlyStatus: ['仅修订新闻，行情数据保留原版本。', 'News-only revision. Market facts retained.'],
  translationMissing: ['英文译文缺项，保留来源语言。', 'English translation unavailable. Source-language summary: '],
} as const;

/** Exact source-bound presentation translations, not approval of new research. */
export const US_RESEARCH_TRANSLATIONS = {
  blsEmployment20261002: [
    '美国劳工统计局于10月2日美东08:30发布9月就业报告。非农就业增加2.9万人，失业率为4.2%。这些是本次公布的9月数据，后续仍可能修订。',
    'The U.S. Bureau of Labor Statistics released its September employment report on October 2 at 08:30 Eastern Time. Nonfarm payroll employment increased by 29,000 and the unemployment rate was 4.2%. These are the September figures available at this release and remain subject to revision.',
  ],
  schwabContext20261001: [
    '嘉信理财在10月1日美东09:13发布的盘前观察关注科技股表现与处于多年高位附近的美债收益率。这是当时的市场背景，不是收盘归因，也不证明全天趋势。',
    'Schwab’s October 1 pre-market note, published at 09:13 Eastern Time, focused on technology stocks and Treasury yields near multi-year highs. It describes the morning backdrop and does not establish the cause of the closing move or a full-day trend.',
  ],
  schwabCalendar20261001: [
    '嘉信理财10月1日的日程提示称，下一份美国就业报告将于10月2日美东08:30公布。该信息仅作为后续观察日程，不代表报告已经发布，也不能用于解释10月1日收盘。',
    'Schwab’s October 1 calendar listed the next U.S. employment report for October 2 at 08:30 Eastern Time. This is a scheduled release, not published employment data or an explanation of the October 1 close.',
  ],
  accentureResults20261001: [
    '埃森哲10月1日提交的财报披露，季度收入为186.8亿美元，同比增长6%；下一季度收入指引为177.5亿至184亿美元。公司预计2027财年以当地货币计的收入增长为3%至6%。这些是公司披露和指引，不构成对股价表现的判断。',
    'Accenture’s October 1 earnings filing reported quarterly revenue of USD 18.68 billion, up 6% year over year, and next-quarter revenue guidance of USD 17.75 to 18.4 billion. The company expects fiscal 2027 revenue growth of 3% to 6% in local currency. These figures are company disclosures and guidance, not an assessment of its share-price performance.',
  ],
  mccormickResults20261001: [
    '味好美10月1日发布的第三季度业绩公告披露，销售额增长17.4%，有机销售增长1.9%，调整后每股收益为0.86美元，并维持2026年全年展望。总销售增长与有机增长口径不同，不应混用。',
    'McCormick’s October 1 third-quarter results reported sales growth of 17.4%, organic sales growth of 1.9% and adjusted earnings per share of USD 0.86. The company maintained its full-year 2026 outlook. Total sales growth and organic growth use different measures and should be read separately.',
  ],
} as const;

export function usResearchText(source: string, locale: Locale): string {
  if (locale !== 'en-US') return source;
  const translated = Object.values(US_RESEARCH_TRANSLATIONS).find(([original]) => original === source)?.[1];
  return translated ?? (/[\u3400-\u9fff]/.test(source) ? US_REPORT_LABELS.translationMissing[1] + source : source);
}

/** Stable semantic keys; each label has an English and Chinese presentation. */
export const ASIA_IMAGE_LABELS = {
  marketCharts: ['亚洲市场图表', 'Asian market charts'],
  aShareIndexOverview: ['A股指数总览', 'A-share index overview'],
  asiaOverview: ['亚洲市场概览', 'Asian market overview'],
  dataWarnings: ['数据警告 ', 'Data warnings: '],
  sourceTimeSemantics: ['来源时间取交易所日历的收盘时间。日线时间戳仅标识当地交易日。', 'Source times use exchange-calendar session closes. Daily bar timestamps identify local sessions.'],
  sourceTimeUnverified: ['来源时间的含义尚未核实。', 'The source time kind could not be verified.'],
  hongKongCloseData: ['香港收盘数据', 'Hong Kong close data'],
  japanCloseData: ['日本收盘数据', 'Japan close data'],
  koreaCloseData: ['韩国收盘数据', 'Korea close data'],
  evidence: ['证据', 'Evidence'],
  rawClose: ['收盘', 'Close'],
  rawReturn: ['涨跌幅', 'Daily return'],
  sessionStatus: ['状态', 'Status'],
  sessionClosed: ['已收盘', 'Closed session'],
  sessionPending: ['未收盘', 'Not yet closed'],
  hangSeng: ['恒生指数', 'Hang Seng'],
  nikkei225: ['日经225', 'Nikkei 225'],
  kospi: ['KOSPI', 'KOSPI'],
  marketRowMissing: ['原报告未提供可核实的市场行', 'No verifiable market row in the source report'],
  overviewSources: ['完整来源链接及证据见网页报告。', 'Full source links and evidence are available in the web report.'],
  holidayDescription: ['包含各亚洲市场的交易状态、当日收盘与涨跌幅。', 'Includes Asian market session status, current closes and daily returns.'],
  holidayTitle: ['各市场交易状态与收盘', 'Market sessions and closes'],
  holidayNote: ['A 股今日休市。其他市场开市时展示当日数据，休市时不沿用旧行情。', 'Mainland China is closed today. Open markets use current session data; closed markets have no carried-over prices.'],
  sessionDate: ['交易日期', 'Session date'],
  market: ['市场', 'Market'],
  closed: ['休市', 'Closed'],
  sessionMissing: ['当日数据缺失', 'Current session data missing'],
  mainland: ['A 股', 'Mainland China'],
  hongKong: ['香港', 'Hong Kong'],
  japan: ['日本', 'Japan'],
  korea: ['韩国', 'Korea'],

  title: ['亚洲市场收盘复盘', 'Asia market close review'],
  description: ['包含亚洲市场收盘摘要、市场广度、资金流向、市场温度、周度变化及关键来源。', 'Includes the Asia close summary, market breadth, money flow, market temperature, weekly changes, and key sources.'],
  index: ['指数', 'Index'],
  close: ['收盘点位', 'Close level'],
  amount: ['成交额（亿）', 'Turnover (CNY 100m)'],
  return: ['日涨跌', 'Daily return'],
  indexReturns: ['指数日涨跌', 'Index daily returns'],
  originalFacts: ['原报告事实 · 指数成交额存在重叠，不加总。', 'Original report facts · Index turnover overlaps and is not summed.'],
  fallback: ['无法解析的原始行', 'Unparsed row'],
  preview: ['当前显示 {shown} / {total} 行，其余内容见完整报告。', 'Preview {shown} / {total} rows; see the full report for the rest.'],
  missingReturn: ['日涨跌缺项，暂不绘制柱形。', 'Daily return missing; no bar drawn.'],
  direction: ['正值上涨 · 负值下跌 · 方向不表示数据审核状态。', 'Positive: up · Negative: down · Direction does not indicate data review status.'],
  ticker: ['代码', 'Ticker'],
  tickerName: ['代码 / 名称', 'Ticker / Name'],
  moversGroup: ['分组', 'Group'],
  advanceRate: ['上涨率', 'Advancing share'],
  gainers: ['涨幅前五', 'Top gainers'],
  decliners: ['跌幅前五', 'Top decliners'],
  data: ['数据:', 'Data:'],
  unavailable: ['暂无可公开数据', 'No public data available'],
  unreviewed: ['暂无通过审核的公开数据。', 'No reviewed public data available.'],
  skipped: ['跳过', 'Skipped'],
  missingFooter: ['缺少的数据会标为缺项。完整数值、方法和来源见网页报告。市场信息仅供研究参考。', 'Missing data is labelled explicitly. Full values, methods and sources are in the web report. For research reference only.'],
  edition: ['北京时间 19:00 目标版 · 以报告实际生成时间和数据日期为准', '19:00 Beijing time edition · Actual generation time and data dates apply'],
  backfill: ['历史补报', 'Historical backfill'],
  tableBarNote: ['条形从 0 开始，或以 0 为中心。同一列共用刻度，数值保留原报告精度。', 'Bars start at or center on zero; each column has its own scale. Published precision is preserved.'],
  distribution: ['涨跌分布（家数）', 'Return distribution (stocks)'],
  distributionLower: ['低于 −9.9%', 'Below −9.9%'],
  distributionUpper: ['不低于 +9.9%', 'At least +9.9%'],
  distributionNote: ['区间沿用原报告。包含 0 的区间可能含平盘股票，需要与上涨家数分开阅读。', 'Buckets follow the report; a bucket containing zero may include unchanged stocks and is not an advancing-stock count.'],
  vwapShare: ['站上 VWAP 比例', 'Share above VWAP'],
  openingGap: ['开盘跳空', 'Opening gap'],
  intradayRange: ['日内振幅中位数', 'Median intraday range'],
  closePosition: ['收盘位置', 'Closing position'],
  ratioScaleNote: ['比例与位置按 0–100% 展示。涨跌幅和振幅分别使用自己的刻度。', 'Shares and positions use 0–100%; gap and range use separate scales.'],
  flowDirectionNote: ['单项资金条形仅示数值与方向，不表示占成交额比例。', 'The single flow bar shows its value and direction, not a share of turnover.'],
  medianReturn: ['中位数涨跌', 'Median stock return'],
  weightedReturn: ['成交额加权涨跌', 'Turnover-weighted return'],
  totalTurnover: ['总成交', 'Total turnover'],
  upCount: ['上涨家数', 'Advancing stocks'],
  downCount: ['下跌家数', 'Declining stocks'],
  flatCount: ['平盘家数', 'Unchanged stocks'],
  limitUp: ['涨停家数', 'Limit-up stocks'],
  limitDown: ['跌停家数', 'Limit-down stocks'],
  overFive: ['涨幅超过 5%', 'Gainers above 5%'],
  belowFive: ['跌幅超过 5%', 'Decliners below -5%'],
  inflowCount: ['净流入家数', 'Net-inflow stocks'],
  outflowCount: ['净流出家数', 'Net-outflow stocks'],
  flowProxy: ['大单资金代理', 'Large-order flow proxy'],
  countUnit: [' 家', ' stocks'],
  cny100m: [' 亿元', ' CNY 100m'],
  overlapNote: ['涨跌停与超过 5% 的统计有重叠，分组比较，不加总。', 'Price-limit counts overlap with moves beyond 5%; compare groups separately.'],
  proxyNote: ['资金代理口径见原报告，不代表机构真实买卖。', 'This flow proxy does not identify actual institutional trades.'],
  weightedNote: ['成交额加权涨跌侧重高成交股票，不等同于指数收益。', 'Turnover weighting emphasizes high-turnover stocks; this is not an index return.'],
  maxBoard: ['最高连板', 'Longest limit-up streak'],
  boardUnit: [' 板', ' sessions'],
  trillionUnit: [' 万亿元', ' CNY trillion'],
  tenThousandUnit: [' 万元', ' CNY 10k'],
  yuanUnit: [' 元', ' CNY'],
  partialExchanges: ['部分交易所', 'Partial exchange coverage'],
  allExchanges: ['全市场，覆盖', 'All A-share exchanges, Covered exchanges:'],
  coveredExchanges: ['覆盖 ', 'Covered exchanges: '],
  unverifiedScope: ['覆盖范围未核实', 'Exchange scope unverified'],
  unverified: ['未核实', 'Unverified'],
  marginSource: ['Tushare 融资融券交易汇总', 'Tushare margin financing totals'],
  partialMarginReason: ['融资余额仅覆盖部分交易所，保留一致范围和实际观测日', 'Financing balances cover only some exchanges. Comparable coverage and actual observation dates are retained.'],
  partialMarginReasonPunctuated: ['融资余额仅覆盖部分交易所，保留一致范围和实际观测日。', 'Financing balances cover only some exchanges. Comparable coverage and actual observation dates are retained.'],
  lastFiveSessions: ['近5个交易日数据概览', 'Last five trading sessions'],
  alternativeObservation: ['使用替代来源或非目标日观测值', 'An alternative source or an observation outside the target date is used'],
  missingSessionReason: ['近期交易日数据缺项，来源中保留缺失开市日', 'Recent-session data is incomplete. Missing open sessions are listed in the source details.'],
  missingSessionSource: ['缺少开市日 ', 'Missing open sessions: '],
} as const;

export function asiaImageLabel(key: keyof typeof ASIA_IMAGE_LABELS, locale: Locale): string {
  return ASIA_IMAGE_LABELS[key][locale === 'en-US' ? 1 : 0];
}

export const LOCALE_PATHS: Record<Locale, string> = {
  'en-US': '/en/',
  'zh-CN': '/?locale=zh-CN',
};

export function localePath(locale: Locale, base = ''): string {
  return `${base}${LOCALE_PATHS[locale]}`;
}

export const US_STATUS_LABELS = {
  title: ['报告状态', 'Report status'],
  market: { complete: ['行情齐全', 'Market data complete'], incomplete: ['行情有缺项', 'Market data incomplete'], unknown: ['行情状态未知', 'Market data status unknown'] },
  research: { reviewed: ['研究已审核', 'Research reviewed'], not_included: ['本期无研究解读', 'No research commentary in this edition'], unknown: ['研究状态未知', 'Research status unknown'] },
  publication: { published: ['已发布', 'Published'], unknown: ['发布状态未知', 'Publication status unknown'] },
} as const;

export const US_VALUE_CHANGE_LABELS = {
  indices: ['四大指数', 'Major indices'], equities: ['美股个股', 'U.S. equities'],
  treasury: ['美国国债', 'U.S. Treasuries'], crossAssets: ['跨资产', 'Cross assets'],
  asset: ['标的', 'Asset'], indexClose: ['收盘点位（点）', 'Close (points)'],
  equityClose: ['收盘价（美元）', 'Close (USD)'], yieldLevel: ['收益率（%）', 'Yield (%)'],
  assetClose: ['收盘价', 'Close'], dailyReturn: ['当日涨跌（%）', 'Daily change (%)'],
  yieldChange: ['当日变动（bp）', 'Daily change (bp)'],
  scaleNote: ['条形以 0 为中心，各分组独立刻度', 'Bars centered on zero; separate scale per group'],
  positive: ['上涨 / 上行', 'Up'], negative: ['下跌 / 下行', 'Down'],
  missing: ['缺项', 'Missing'], observed: ['观测日', 'Observed'],
  'USD/barrel': ['美元/桶', 'USD/barrel'], 'USD/troy_ounce': ['美元/金衡盎司', 'USD/troy oz'],
  'USD/bitcoin': ['美元/BTC', 'USD/BTC'],
} as const;

/** Exact translations of published Asian interpretations; source evidence remains unchanged. */
export const ASIA_RESEARCH_TRANSLATIONS = {
  postHolidayCool: ['节后首个交易日A股偏冷，指数普跌、高成交标的承压，市场状态观察分显示脆弱度偏高。', 'Mainland stocks were subdued on the first session after the holiday. Indexes fell broadly, high-turnover stocks came under pressure, and market-state observation scores indicated elevated fragility.'],
} as const;
export const ASIA_RESEARCH_LABELS = {
  translationMissing: ['英文解读暂缺，请查看中文原文及依据。', 'An English interpretation is not available. Read the original Chinese text and supporting evidence.'],
  original: ['查看中文解读原文', 'Read the original Chinese interpretation'],
} as const;
export const REPORT_TIME_LABELS = {
 completeFirst: ['优先等待完整数据；计划时间不保证数据届时齐备。', 'Complete-first delivery; the planned time does not guarantee data availability.'],
 dataReady: ['最早数据就绪检查时间（北京时间）', 'Earliest data readiness check (Asia/Shanghai)'],
 deadline: ['发送截止时间（北京时间）', 'Delivery deadline (Asia/Shanghai)'],
 compactWindow: ['新闻窗口（不含起点，含截止）', 'News window (start excluded, end included)'],
 background: ['背景或补充资料，不计入本窗口新增新闻', 'Background / catch-up; not a new publication in this window'],
 window: ['新闻主要统计窗口（不含起点，含截止）', 'Primary news window (start excluded, end included)'],
 delivery: ['计划发送（北京时间）', 'Planned delivery (Asia/Shanghai)'],
 session: ['美股正式交易时段（官方收盘口径）', 'U.S. official session (official close)'],
 scope: ['股票日涨跌使用官方收盘价。夜盘和盘后覆盖尚未核实；跨资产行情采用各自来源的统计边界。', 'Daily equity returns use official closes. Extended-hours coverage is unverified; cross-asset observations follow their own source boundaries.'],
} as const;
