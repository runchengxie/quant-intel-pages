import { newsEvidenceEnd } from './report-time.ts';
import { evidenceDigest, EVIDENCE_FIELDS } from './evidence-digest.ts';
import type {ReportPanel} from './report-document.ts';
import {FOLLOWUP_LABELS,FOLLOWUP_STATUS,FOLLOWUP_SCOPES} from './report-followup-locale.ts';
type Row=Record<string,unknown>;
export interface ReportFollowup {schema_version:'report_followup.v1';report_id:string;cutoff_at:string;baseline:{status:'unavailable'|'provided';report_id:string|null;cutoff_at:string|null;sha256:string|null};coverage:{scope:string;status:string;evidence_count:number}[];evidence_sha256:string;watchpoints:{watch_id:string;text:Partial<Record<'en-US'|'zh-CN',string>>;status:string;due_at:string|null;evidence_ids:string[];origin_report_id:string;known_at:string;source_urls:string[]}[];}
const obj=(v:unknown):v is Row=>!!v&&typeof v==='object'&&!Array.isArray(v);
const text=(v:unknown):v is string=>typeof v==='string'&&v.trim().length>0;
const stamp=(v:unknown):v is string=>text(v)&&/^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d(?:\.\d+)?(?:Z|[+-]\d\d:\d\d)$/.test(v)&&Number.isFinite(Date.parse(v));
const hash=(v:unknown)=>typeof v==='string'&&/^[a-f0-9]{64}$/.test(v);
const identifier=(v:unknown)=>text(v)&&/^[A-Za-z0-9][A-Za-z0-9_.:-]*$/.test(v);
const keys=(v:Row,list:string)=>Object.keys(v).sort().join(',')===list.split(' ').sort().join(',');
const strings=(v:unknown):v is string[]=>Array.isArray(v)&&v.every(text)&&new Set(v).size===v.length;
const url=(v:unknown)=>{try{if(!text(v))return false;const u=new URL(v);return u.protocol==='https:'&&!u.username&&!u.password;}catch{return false;}};
export function validateReportFollowup(value:unknown,reportId:string):ReportFollowup {
 if(!obj(value)||!keys(value,'schema_version report_id cutoff_at baseline coverage evidence_sha256 watchpoints')||value.schema_version!=='report_followup.v1'||value.report_id!==reportId||!stamp(value.cutoff_at)||!hash(value.evidence_sha256))throw Error('invalid report followup identity');
 const b=value.baseline;if(!obj(b)||!keys(b,'status report_id cutoff_at sha256')||(b.status==='unavailable'?b.report_id!==null||b.cutoff_at!==null||b.sha256!==null:b.status!=='provided'||!text(b.report_id)||b.report_id===reportId||!stamp(b.cutoff_at)||Date.parse(b.cutoff_at)>=Date.parse(value.cutoff_at)||!hash(b.sha256)))throw Error('invalid followup baseline');
 if(!Array.isArray(value.coverage)||value.coverage.length>30||value.coverage.some(c=>!obj(c)||!keys(c,'scope status evidence_count')||!identifier(c.scope)||!['available','partial','unavailable','reference','not_provided','unknown','pending','closed'].includes(String(c.status))||!Number.isSafeInteger(c.evidence_count)||Number(c.evidence_count)<0)||new Set(value.coverage.map(c=>c.scope)).size!==value.coverage.length)throw Error('invalid followup coverage');
 if(!Array.isArray(value.watchpoints)||value.watchpoints.length>50||value.watchpoints.some(w=>!obj(w)||!keys(w,'watch_id text status due_at evidence_ids origin_report_id known_at source_urls')||!identifier(w.watch_id)||!obj(w.text)||!Object.keys(w.text).length||Object.entries(w.text).some(([k,v])=>!['en-US','zh-CN'].includes(k)||!text(v)||v.length>500)||!['open','unverified','resolved','cancelled'].includes(String(w.status))||!(w.due_at===null||stamp(w.due_at))||!strings(w.evidence_ids)||!w.evidence_ids.length||!text(w.origin_report_id)||!stamp(w.known_at)||Date.parse(w.known_at)>Date.parse(value.cutoff_at as string)||!strings(w.source_urls)||!w.source_urls.length||!w.source_urls.every(url))||new Set(value.watchpoints.map(w=>w.watch_id)).size!==value.watchpoints.length)throw Error('invalid followup watchpoint');
 for(const w of value.watchpoints)if(w.origin_report_id!==reportId&&(b.status!=='provided'||!stamp(b.cutoff_at)||Date.parse(w.known_at)>Date.parse(b.cutoff_at)||!['open','unverified'].includes(w.status)))throw Error('invalid carried watchpoint');
 return value as unknown as ReportFollowup;
}
export function followupFromMarkdown(markdown:string,reportId:string):ReportFollowup|undefined {
 const prefixes=markdown.split('\n').filter(line=>line.startsWith('<!-- report-followup'));
 if(!prefixes.length)return undefined;
 if(prefixes.length!==2||prefixes.some(line=>new TextEncoder().encode(line).length>2*1024*1024))throw Error('invalid followup comment transport');
 const records=[...markdown.matchAll(/^<!-- report-followup: (.+) -->$/gm)];
 const evidence=[...markdown.matchAll(/^<!-- report-followup-evidence: (.+) -->$/gm)];
 if(records.length!==1||evidence.length!==1)throw Error('ambiguous or malformed followup metadata');
 const value=validateReportFollowup(JSON.parse(records[0][1]),reportId),rows=JSON.parse(evidence[0][1]);
 if(!Array.isArray(rows)||!rows.every(row=>obj(row)&&Object.keys(row).every(key=>EVIDENCE_FIELDS.includes(key))))throw Error('invalid followup evidence transport');
 const ids=new Set(value.watchpoints.filter(w=>w.origin_report_id===reportId).flatMap(w=>w.evidence_ids));
 if(rows.length!==ids.size||rows.some(row=>!ids.has(row.id)))throw Error('unbound followup evidence transport');
 validateFollowupEvidence(value,rows);return value;
}
/** Remove only the validated producer's localized duplicate presentation section. */
export function withoutFollowupPresentation(markdown:string):string {
 let skip=false;return markdown.split('\n').filter(line=>{if(/^### (?:覆盖情况与后续跟踪|Coverage and followup)\s*$/.test(line)){skip=true;return false;}if(skip&&/^#{1,3} /.test(line))skip=false;return !skip;}).join('\n');
}
export function followupPanels(value:ReportFollowup|undefined,locale:'en'|'zh',fallback:ReportFollowup['coverage']=[]):ReportPanel[]{
 const t=FOLLOWUP_LABELS[locale],index=locale==='en'?1:0;const status=(s:string)=>FOLLOWUP_STATUS[s]?.[index]??s;
 const coverage=value?.coverage??fallback;
 if(!value&&!coverage.length)return [{id:'report-coverage',title:t.coverage,kind:'text',paragraphs:[t.missing,t.note]},{id:'report-followup',title:t.watch,kind:'text',paragraphs:[t.none]}];
 const panels:ReportPanel[]=[{id:'report-coverage',title:t.coverage,kind:'rows',paragraphs:[...(coverage.length>8?[`${t.remaining}: ${coverage.length-8}`]:[]),...(!value?[t.missing]:[`${t.cutoff}: ${value.cutoff_at}`]),t.note],rows:coverage.length?coverage.slice(0,8).map(c=>({id:c.scope,label:FOLLOWUP_SCOPES[c.scope]?.[index]??c.scope,valueText:status(c.status),cells:[{label:t.evidence,text:String(c.evidence_count)}]})):[{id:'coverage-unknown',label:status('not_provided'),valueText:status('unknown')}]}];
 panels.push({id:'report-followup',title:t.watch,kind:'rows',paragraphs:[`${t.baseline}: ${value?.baseline.status==='provided'?`${value.baseline.report_id} · ${value.baseline.cutoff_at}`:t.none}`,...(!value?.watchpoints.length?[t.empty]:[]),...(value?.watchpoints.some(w=>w.evidence_ids.length>3||w.source_urls.length>3||Object.values(w.text).some(s=>s!.length>180))?[t.remaining]:[]),...((value?.watchpoints.length??0)>3?[`${t.remaining}: ${value!.watchpoints.length-3}`]:[])],rows:value?.watchpoints.slice(0,3).map(w=>{const requested=locale==='en'?'en-US':'zh-CN';const source=w.text[requested]?requested:Object.keys(w.text)[0] as 'en-US'|'zh-CN';return {id:w.watch_id,label:`${w.text[source]!.length>180?w.text[source]!.slice(0,180)+'…':w.text[source]}${source!==requested?` [${source}]`:''}`,valueText:status(w.status),details:[`${t.origin}: ${w.origin_report_id}`,`${t.known}: ${w.known_at}`,...(w.due_at?[`${t.due}: ${w.due_at}`]:[]),`${t.evidence}: ${w.evidence_ids.slice(0,3).join(', ')+(w.evidence_ids.length>3?` … (+${w.evidence_ids.length-3})`:'')}`],sources:w.source_urls.slice(0,3).map((url,i)=>({label:`${t.source} ${i+1}`,url}))};})});return panels;
}
export function fallbackSourceCoverage(statuses:Record<string,{quality?:string;reason?:string;session?:string}|undefined>|undefined,facts:{id:string}[],events:{id:string;quality?:string;event_type?:unknown}[]):ReportFollowup['coverage'] {
 const prefixes:Record<string,string>={rates:'treasury.',macro:'macro.',quotes:'index.',equities:'equity.',cross_asset:'cross_asset.',btc_spot:'cross_asset.bitcoin_spot.'};
 const rows=[...facts,...events];
 const result=Object.entries(prefixes).map(([scope,prefix])=>{const count=rows.filter(row=>row.id.startsWith(prefix)).length,status=statuses?.[scope],quality=status?.quality;return {scope,evidence_count:count,status:status?.reason==='holiday_reference'?(count?'reference':'unknown'):['ok','reviewed'].includes(quality??'')?(count?'available':'unknown'):['degraded','lagged'].includes(quality??'')?(count?'partial':'unavailable'):status&&Object.keys(status).length?'unknown':'not_provided'};});
 const count=events.filter(row=>row.quality==='reviewed'&&Object.hasOwn(row,'event_type')).length,research=statuses?.research;
 result.push({scope:'research',evidence_count:count,status:count?'partial':research?.quality==='degraded'&&research.reason!=='not_connected'?'unavailable':'not_provided'},{scope:'extended_hours',evidence_count:0,status:'not_provided'});return result;
}

export function validateFollowupEvidence(value:ReportFollowup,rows:Record<string,unknown>[]):void {
 const current=value.watchpoints.filter(w=>w.origin_report_id===value.report_id),ids=new Set(current.flatMap(w=>w.evidence_ids));
 const referenced=rows.filter(r=>ids.has(String(r.id)));
 if(new Set(referenced.map(r=>r.id)).size!==referenced.length||referenced.length!==ids.size||evidenceDigest(referenced)!==value.evidence_sha256)throw Error('followup evidence binding mismatch');
 for(const w of current){for(const row of referenced.filter(r=>w.evidence_ids.includes(String(r.id))))if(newsEvidenceEnd(row)>Date.parse(w.known_at))throw Error('watchpoint predates available evidence');const urls=new Set(rows.filter(r=>w.evidence_ids.includes(String(r.id))).map(r=>r.source_url));if(w.source_urls.some(u=>!urls.has(u)))throw Error('watchpoint source binding mismatch');}
}
