import calendar from '../data/equity_sessions_v1.json';
import { REPORT_TIME_LABELS, type Locale } from './locale.ts';

export type ReportTime = Record<string, string> & {
 schema_version: string; edition_date: string; edition: string; timezone: string;
 news_window_start_at: string; news_cutoff_at: string; scheduled_delivery_at: string;
};
const windowFields = ['schema_version','edition_date','edition','timezone','news_window_start_at','news_cutoff_at','scheduled_delivery_at'];
const usFields = ['us_trade_date','us_regular_open_at','us_regular_close_at','us_calendar_version','us_market_data_scope','us_extended_hours_coverage'];
const completeFirstFields = ['delivery_policy','delivery_deadline_at','data_ready_not_before'];
const stamp = (v: unknown): v is string => typeof v === 'string' && /(?:Z|[+-]\d{2}:\d{2})$/.test(v) && Number.isFinite(Date.parse(v));

/** Validate provider-owned rules against the pinned file calendar; never fill missing metadata. */
export function validateReportTime(value: unknown): ReportTime {
 if (!value || typeof value !== 'object' || Array.isArray(value)) throw Error('invalid report time contract');
 const v = value as Record<string, unknown>;
 if(v.schema_version==='report_time.v2')return validateCompleteFirst(v);
 const hasUs = Object.keys(v).some(k => k.startsWith('us_'));
 const fields = [...windowFields,...(hasUs ? usFields : [])].sort();
 if (Object.keys(v).sort().join(',') !== fields.join(',') || !Object.values(v).every(x=>typeof x==='string')
  || v.schema_version !== 'report_time.v1' || v.timezone !== 'Asia/Shanghai'
  || !['morning','evening'].includes(String(v.edition)) || typeof v.edition_date !== 'string'
  || !/^\d{4}-\d{2}-\d{2}$/.test(v.edition_date) || !Number.isFinite(Date.parse(v.edition_date))
  || new Date(v.edition_date).toISOString().slice(0,10) !== v.edition_date) throw Error('invalid report time identity');
 const cutoff = `${v.edition_date}T${v.edition==='morning'?'06':'18'}:00:00+08:00`;
 const end = Date.parse(cutoff);
 if (!stamp(v.news_window_start_at) || !stamp(v.news_cutoff_at) || !stamp(v.scheduled_delivery_at)
  || v.news_cutoff_at !== cutoff || Date.parse(v.news_window_start_at) !== end-12*3600000
  || Date.parse(v.scheduled_delivery_at) !== end+3600000) throw Error('inconsistent report time window');
 if (hasUs) validateUsSession(v,end);
 return {...v} as ReportTime;
}

function canonicalShanghai(stamp:unknown):stamp is string {
 if(typeof stamp!=='string'||!/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d\+08:00$/.test(stamp)||!Number.isFinite(Date.parse(stamp)))return false;
 return new Date(Date.parse(stamp)+8*3600000).toISOString().replace('.000Z','+08:00')===stamp;
}

function validateCompleteFirst(value:Record<string,unknown>):ReportTime {
 const legacy:Record<string,unknown>={...value,schema_version:'report_time.v1'};
 for(const key of completeFirstFields)delete legacy[key];
 legacy.scheduled_delivery_at=`${value.edition_date}T07:00:00+08:00`;
 const window=validateReportTime(legacy);
 if(value.edition!=='morning'||value.delivery_policy!=='complete-first.v1'
  ||!completeFirstFields.every(key=>Object.hasOwn(value,key))
  ||!['news_window_start_at','scheduled_delivery_at','delivery_deadline_at','data_ready_not_before'].every(key=>canonicalShanghai(value[key])))throw Error('invalid complete-first time contract');
 const target=String(value.scheduled_delivery_at),deadline=String(value.delivery_deadline_at),ready=String(value.data_ready_not_before);
 const cutoff=Date.parse(window.news_cutoff_at);
 const formatter=new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
 const parts=(stamp:number)=>Object.fromEntries(formatter.formatToParts(new Date(stamp)).map(part=>[part.type,part.value]));
 const report=parts(cutoff),gate=parts(Date.parse(ready));
 if(['year','month','day'].some(key=>report[key]!==gate[key])||`${gate.hour}:${gate.minute}:${gate.second}`!=='18:15:00'
  ||target.slice(0,10)!==window.edition_date||deadline.slice(0,10)!==window.edition_date
  ||Date.parse(target)<=cutoff||Date.parse(target)<Date.parse(ready)||Date.parse(target)>Date.parse(deadline))throw Error('inconsistent complete-first delivery bounds');
 return {...value} as ReportTime;
}

function validateUsSession(v: Record<string,unknown>, cutoff: number): void {
 const closes = calendar.session_closes as Record<string,string>;
 const day = Object.keys(closes).filter(d=>Date.parse(closes[d])<=cutoff).sort().at(-1);
 const localDay = new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(cutoff));
 if (!day || !Object.hasOwn(calendar.expected_observations,localDay) || v.us_trade_date !== day
  || v.us_calendar_version !== calendar.calendar_version || v.us_market_data_scope !== 'official_close'
  || v.us_extended_hours_coverage !== 'unverified' || !stamp(v.us_regular_open_at) || !stamp(v.us_regular_close_at)
  || Date.parse(v.us_regular_close_at) !== Date.parse(closes[day])) throw Error('invalid official US session');
 const close = Date.parse(closes[day]);
 const hour = Number(new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',hour:'2-digit',hourCycle:'h23'}).format(new Date(close)));
 if (Date.parse(v.us_regular_open_at) !== close-(hour-9.5)*3600000) throw Error('invalid official US opening');
}

export function validateUsReportTime(payload: Record<string,unknown>): ReportTime | undefined {
 if (!Object.hasOwn(payload,'time_contract')) return undefined;
 const window = validateReportTime(payload.time_contract);
 const cutoff = Date.parse(window.news_cutoff_at);
 const reportDay = new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'}).format(new Date(cutoff));
 if (window.edition !== 'morning' || !window.us_trade_date || payload.run_id !== `daily-${reportDay}`
  || !stamp(payload.generated_at) || Date.parse(payload.generated_at)<cutoff) throw Error('US report edition mismatch');
 const events = payload.events ?? [];
 if (!Array.isArray(events) || events.some(e=>newsEvidenceEnd(e)>cutoff)) throw Error('news exceeds edition cutoff');
 const quality = payload.quality_summary as {news_revision?:{news_cutoff?:string}} | undefined;
 if (quality?.news_revision && (!stamp(quality.news_revision.news_cutoff) || Date.parse(quality.news_revision.news_cutoff)!==cutoff)) throw Error('news revision changed edition cutoff');
 return window;
}

export function newsEvidenceEnd(event: Record<string,unknown>): number {
 if (!event || typeof event !== 'object') throw Error('invalid news evidence');
 if(event.publication_precision!=='date') {
  if(!stamp(event.source_time)) throw Error('invalid publication timestamp');
  return Date.parse(event.source_time);
 }
 if(typeof event.source_date!=='string' || !/^\d{4}-\d{2}-\d{2}$/.test(event.source_date)
  || event.source_time != null || event.usage!=='background') throw Error('invalid date-only evidence');
 const target=Date.parse(`${event.source_date}T00:00:00Z`)+86400000;
 if(!Number.isFinite(target)) throw Error('invalid source date');
 if(event.source_timezone==='unknown') return target+12*3600000;
 if(typeof event.source_timezone!=='string') throw Error('publication timezone missing');
 const formatter=new Intl.DateTimeFormat('en-CA',{timeZone:event.source_timezone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
 let instant=target;
 for(let i=0;i<4;i++) {
  const parts=Object.fromEntries(formatter.formatToParts(new Date(instant)).map(p=>[p.type,p.value]));
  const local=Date.parse(`${parts.year}-${parts.month}-${parts.day}T${parts.hour}:${parts.minute}:${parts.second}Z`);
  if(local===target) return instant;
  instant+=target-local;
 }
 throw Error('ambiguous publication date boundary');
}

export function newsWindowRole(window: ReportTime, event: {source_time?:string|null;publication_precision?:string}): 'background'|'incremental' {
 if(event.publication_precision==='date' || !event.source_time) return 'background';
 if(!stamp(event.source_time) || Date.parse(event.source_time)>Date.parse(window.news_cutoff_at)) throw Error('source after cutoff');
 return Date.parse(event.source_time)>Date.parse(window.news_window_start_at)?'incremental':'background';
}

export function reportTimeLines(value: unknown, locale: Locale): string[] {
 if (value === undefined) return [];
 const window = validateReportTime(value), i=locale==='en-US'?1:0;
 const t = REPORT_TIME_LABELS;
 const lines = [`${t.window[i]}: (${window.news_window_start_at}, ${window.news_cutoff_at}]`,`${t.delivery[i]}: ${window.scheduled_delivery_at}`];
 if(window.schema_version==='report_time.v2')lines.push(t.completeFirst[i],`${t.dataReady[i]}: ${window.data_ready_not_before}`,`${t.deadline[i]}: ${window.delivery_deadline_at}`);
 if (window.us_trade_date) lines.push(`${t.session[i]}: ${window.us_trade_date} · ${window.us_regular_open_at} — ${window.us_regular_close_at}`,t.scope[i]);
 return lines;
}

export function reportTimeFromMarkdown(markdown: string, date: string, edition: string): ReportTime | undefined {
 const records = [...markdown.matchAll(/^<!-- report-time-contract: (.+) -->$/gm)];
 if (!records.length) return undefined;
 if (records.length !== 1) throw Error('ambiguous report time metadata');
 const window = validateReportTime(JSON.parse(records[0][1]));
 if (window.edition_date !== date || window.edition !== edition) throw Error('source report edition mismatch');
 return window;
}

/** Compact reader footer; full validated timestamps remain in the web detail panel. */
export function reportNewsWindowLine(value: unknown, locale: Locale): string | undefined {
 if(value===undefined)return undefined;
 const window=validateReportTime(value),index=locale==='en-US'?1:0;
 const formatter=new Intl.DateTimeFormat('en-CA',{timeZone:window.timezone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
 const format=(stamp:string)=>{
  const parts=Object.fromEntries(formatter.formatToParts(new Date(stamp)).map(part=>[part.type,part.value]));
  return `${parts.year}-${parts.month}-${parts.day} ${parts.hour}:${parts.minute}`;
 };
 return `${REPORT_TIME_LABELS.compactWindow[index]}: (${format(window.news_window_start_at)}, ${format(window.news_cutoff_at)}] Asia/Shanghai (UTC+08:00)`;
}
