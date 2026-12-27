export interface FactLike {
  id?: string;
  source_url?: string;
}

export interface FactSource {
  href: string;
  label: string;
}

export const factSource = (fact: FactLike | null | undefined): FactSource | null => {
  const href = fact?.source_url;
  if (typeof href !== 'string' || !/^https:\/\//.test(href)) return null;
  const id = fact?.id || '';
  const label = href.startsWith('https://home.treasury.gov/') ? '美国财政部'
    : href.startsWith('https://fred.stlouisfed.org/') ? 'FRED'
      : href.startsWith('https://finance.yahoo.com/') ? 'Yahoo Finance'
        : href.startsWith('https://site.financialmodelingprep.com/') ? 'FMP'
          : href.startsWith('https://www.coingecko.com/') ? 'CoinGecko'
            : href.startsWith('https://www.kraken.com/') ? 'Kraken'
              : href.startsWith('https://www-cdn.abcnews.com/') ? 'ABC News'
              : id.startsWith('index.') ? '核实报道' : '来源';
  return { href, label };
};

export const uniqueFactSources = (facts: FactLike[]): FactSource[] => {
  const sources = facts.map(factSource).filter((source): source is FactSource => source !== null);
  return sources.filter((source, index) => sources.findIndex((item) => item.href === source.href) === index);
};

// Present the kind of evidence. Preserve the original label for source checks.
const feedNames: Record<string, readonly [string, string]> = {
  'Yahoo Finance': ['市场行情', 'Market quotes'],
  'FMP': ['财务与行情数据', 'Financial and market data'],
  'Financial Modeling Prep': ['财务与行情数据', 'Financial and market data'],
  'CoinGecko': ['加密资产行情', 'Crypto prices'],
  'Alpaca': ['证券行情', 'Equity quotes'],
  '东方财富概念板块（Tushare 授权数据）': ['授权概念板块数据', 'Licensed sector data'],
  'Eastmoney concept sectors (data authorized through Tushare)': ['授权概念板块数据', 'Licensed sector data'],
};

export function sourceCaption(label: string, locale: 'zh' | 'en') {
  const key = label.trim();
  if (Object.hasOwn(feedNames, key)) return feedNames[key][locale === 'en' ? 1 : 0];
  if (/^Tushare$/i.test(key)) return locale === 'en' ? 'Market data' : '行情数据';
  return label.replace(/^Tushare\s+/i, '');
}
