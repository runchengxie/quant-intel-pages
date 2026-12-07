import type {ReportDocument,ReportPanel} from './report-document';
import {buildReportSvg,ReportImageBudgetError} from './report-document-svg';
import {reportRowGeometry} from './report-document-geometry';
import {reportSectionLabels} from './report-section-locale';
export type ReportSectionKey='overview'|'rankings'|'money-flow'|'history'|'research'|'other';
export interface ReportSection {key:ReportSectionKey;label:string;document:ReportDocument;}
const order:ReportSectionKey[]=['overview','rankings','money-flow','history','research','other'];
function group(panel:ReportPanel):ReportSectionKey {
 if(panel.kind==='line'||panel.kind==='stack-history')return 'history';
 if(/^(?:flow(?:-|$)|chart-moneyflow$|financing$)/.test(panel.id))return 'money-flow';
 if(/^(?:industry|turnover|concepts|movers|chart-topic)/.test(panel.id))return 'rankings';
 if(/^research(?:-|$)/.test(panel.id))return 'research';
 if(/^(?:asia-|state$|dimensions$|contradiction$|next-session$|previous-session$|indices$|overview|intraday$|distribution$|limits|treasury|commodities|crypto|fx)/.test(panel.id))return 'overview';
 return 'other';
}
/** Partition admitted presentation panels; raw facts and source identities remain intact. */
export function buildReportSections(document:ReportDocument):ReportSection[] {
 const labels=reportSectionLabels[document.locale];
 return order.flatMap(key=>{
  const panels=document.panels.filter(panel=>!panel.disclosure&&group(panel)===key);
  if(!panels.length)return [];
  const label=labels[key];
  return [{key,label,document:{...document,id:`${document.id}--${key}`,title:`${document.title} · ${label}`,panels}}];
 });
}
export function buildWholeReportImage(document:ReportDocument):string|null {
 try{return buildReportSvg(document);}catch(error){if(error instanceof ReportImageBudgetError)return null;throw error;}
}
export function buildReportSectionImages(document:ReportDocument) {
 return buildReportSections(document).flatMap(section=>{const pages=buildReportImagePages(section.document);return pages.map((page,index)=>({...section,document:page.document,key:pages.length>1?`${section.key}-${index+1}`:section.key,label:pages.length>1?`${section.label} · ${index+1}/${pages.length}`:section.label,svg:page.svg}));});
}

/** Ordered complete image pages, bounded before publication. Never drops admitted content. */
export function buildReportImagePages(document:ReportDocument):{document:ReportDocument;svg:string}[] {
 const images:{document:ReportDocument;svg:string}[]=[];let pending:ReportPanel[]=[];
 const render=(panels:ReportPanel[])=>{
  try {const svg=buildReportSvg({...document,panels});return new TextEncoder().encode(svg).length<=2_000_000?svg:null;}
  catch(error){if(error instanceof ReportImageBudgetError)return null;throw error;}
 };
 const flush=()=>{if(!pending.length)return;const svg=render(pending);if(!svg)throw new Error(`Report ${document.id}: pending image cannot fit delivery budgets`);images.push({document:{...document,panels:pending},svg});pending=[];if(images.length>32)throw new Error(`Report ${document.id}: exceeds 32 image pages`);};
 const admit=(panel:ReportPanel)=>{
  if(render([...pending,panel])){pending.push(panel);return;}
  flush();
  if(render([panel])){pending=[panel];return;}
  // Only text/row tables can be separated without changing chart semantics.
  // Keep global scale and observation-date decisions fixed across row fragments.
  if((panel.kind==='text'||panel.kind==='rows')&&(panel.rows?.length??0)>1){
   const rows=panel.rows!;
   for(const row of rows){const geometry=reportRowGeometry(panel,row);admit({...panel,rows:[{...row,...(geometry?{scale:[geometry.min,geometry.max] as [number,number]}:{})}],paragraphs:undefined,notes:undefined,sources:undefined});}
   if(panel.paragraphs?.length||panel.notes?.length||panel.sources?.length)admit({...panel,rows:[],});
   return;
  }
  throw new Error(`Report ${document.id}, panel ${panel.id}: cannot fit delivery image budgets without splitting content`);
 };
 for(const panel of document.panels)if(!panel.disclosure)admit(panel);
 flush();
 if(!images.length){const svg=render([]);if(!svg)throw new Error(`Report ${document.id}: document notes cannot fit delivery image budgets`);images.push({document:{...document,panels:[]},svg});}
 return images.length>1?images.map((page,index)=>{const document={...page.document,imagePage:{index:index+1,count:images.length}};const svg=buildReportSvg(document);if(new TextEncoder().encode(svg).length>2_000_000)throw new Error(`Report ${document.id}: page label exceeds delivery SVG budget`);return {document,svg};}):images;
}

export function buildReportImages(document:ReportDocument):string[] {return buildReportImagePages(document).map(page=>page.svg);}
