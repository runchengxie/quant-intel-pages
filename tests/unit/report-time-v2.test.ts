import { test } from 'node:test';import assert from 'node:assert/strict';
const {validateReportTime,validateUsReportTime,reportTimeLines}=require('../../src/lib/report-time.ts');
const calendar=require('../../src/data/equity_sessions_v1.json');
function window(edition:string,reportDay:string,ready:string){
 const cutoff=`${edition}T06:00:00+08:00`;
 const session=Object.keys(calendar.session_closes).filter(day=>Date.parse(calendar.session_closes[day])<=Date.parse(cutoff)).sort().at(-1);
 assert.ok(session);
 const close=calendar.session_closes[session];const hour=Number(new Intl.DateTimeFormat('en-US',{timeZone:'America/New_York',hour:'2-digit',hourCycle:'h23'}).format(new Date(close)));
 return {schema_version:'report_time.v2',edition_date:edition,edition:'morning',timezone:'Asia/Shanghai',news_window_start_at:`${reportDay}T18:00:00+08:00`,news_cutoff_at:cutoff,scheduled_delivery_at:`${edition}T08:00:00+08:00`,delivery_policy:'complete-first.v1',delivery_deadline_at:`${edition}T09:00:00+08:00`,data_ready_not_before:`${edition}T${ready}:00+08:00`,us_trade_date:session,us_regular_close_at:close,us_regular_open_at:new Date(Date.parse(close)-(hour-9.5)*3600000).toISOString(),us_calendar_version:calendar.calendar_version,us_market_data_scope:'official_close',us_extended_hours_coverage:'unverified'};
}
test('v2 complete-first gate uses NY report date and DST independently of last equity session',()=>{
 for(const [edition,day,ready] of [['2026-12-08','2026-12-07','07:15'],['2026-07-07','2026-07-06','06:15'],['2026-12-07','2026-12-06','07:15'],['2026-11-27','2026-11-26','07:15']]){
  const w=window(edition,day,ready);assert.deepEqual(validateReportTime(w),w);
  assert.deepEqual(validateUsReportTime({run_id:`daily-${day}`,generated_at:w.news_cutoff_at,time_contract:w}),w);
  if(day==='2026-12-06'||day==='2026-11-26')assert.notEqual(w.us_trade_date,day);
 }
});
test('v2 rejects unknown policy, invalid dates, ready gates and noncanonical stamps',()=>{
 const w=window('2026-12-08','2026-12-07','07:15');
 for(const mutation of [{schema_version:'report_time.v3'},{delivery_policy:'other'},{edition:'evening'},{extra:'x'},{data_ready_not_before:'2026-12-08T07:14:00+08:00'},{data_ready_not_before:'2026-12-07T07:15:00+08:00'},{scheduled_delivery_at:'2026-12-08T07:00:00+08:00'},{scheduled_delivery_at:'2026-12-09T08:00:00+08:00'},{delivery_deadline_at:'2026-12-08T07:30:00+08:00'},{delivery_deadline_at:'2026-12-09T09:00:00+08:00'},{scheduled_delivery_at:'2026-12-08T00:00:00Z'},{scheduled_delivery_at:'2026-12-08T08:00:00.000000+08:00'},{news_window_start_at:'2026-12-07T10:00:00Z'}])assert.throws(()=>validateReportTime({...w,...mutation}));
 for(const key of ['delivery_policy','delivery_deadline_at','data_ready_not_before','us_regular_open_at']){const bad:Record<string,unknown>={...w};delete bad[key];assert.throws(()=>validateReportTime(bad));}
 assert.deepEqual(validateReportTime({...w,scheduled_delivery_at:w.data_ready_not_before,delivery_deadline_at:w.data_ready_not_before}),{...w,scheduled_delivery_at:w.data_ready_not_before,delivery_deadline_at:w.data_ready_not_before});
});
test('v2 readable metadata exposes target, ready gate and deadline in both languages',()=>{
 const w=window('2026-12-08','2026-12-07','07:15');
 for(const locale of ['en-US','zh-CN']){const text=reportTimeLines(w,locale).join('\n');assert.match(text,/08:00:00/);assert.match(text,/09:00:00/);assert.match(text,/07:15:00/);assert.match(text,locale==='en-US'?/complete.first|Complete.first/:/完整/);}
});

test('the home card uses the last equity session on a weekend and keeps the report ID intact', async () => {
  const { usSession } = await import('../../src/lib/site-locale.ts');
  const time = window('2026-12-07', '2026-12-06', '07:15');
  const report = { date: '2026-12-06', run_id: 'daily-2026-12-06', generated_at: time.news_cutoff_at, time_contract: time };
  const original = structuredClone(report);
  for (const locale of ['en', 'zh'] as const) {
    const card = usSession(report, locale);
    assert.equal(card.date, '2026-12-04');
    assert.equal(card.label, locale === 'en' ? 'U.S. trading day (America/New_York)' : '美股交易日（美东时间）');
    assert.match(card.schedule!, /08:00/);
  }
  assert.deepEqual(report, original);
});
