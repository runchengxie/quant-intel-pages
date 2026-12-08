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
 const render=(panels:ReportPanel[],checkBytes=true)=>{
  try {const svg=buildReportSvg({...document,panels});return !checkBytes||new TextEncoder().encode(svg).length<=2_000_000?svg:null;}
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
 // Greedy admission establishes a bounded page count. Rebalance only the existing
 // contiguous boundaries; a chart or complete panel is never split for balancing.
 // Search by monotonic height; enforce bytes separately because SVG coordinate
 // serialization need not have monotonic byte length. Byte-constrained searches
 // fall back to inspecting every complete-panel boundary.
 const height=(svg:string)=>Number(/height="(\d+)"/.exec(svg)![1]);
 for(let pass=0;pass<32&&images.length>1;pass++){
  let changed=false;
  for(let pair=0;pair<images.length-1;pair++){
   const index=pass%2?images.length-2-pair:pair;
   const left=images[index],right=images[index+1];
   const panels=[...left.document.panels,...right.document.panels];
   let bestCut=left.document.panels.length,bestLeft=left.svg,bestRight=right.svg;
   let bestCost=height(bestLeft)**2+height(bestRight)**2;
   let low=1,high=panels.length-1,byteConstrained=false;
   const consider=(cut:number,first:string,second:string)=>{
    if(new TextEncoder().encode(first).length>2_000_000||new TextEncoder().encode(second).length>2_000_000){byteConstrained=true;return;}
    const cost=height(first)**2+height(second)**2;
    if(cost<bestCost){bestCut=cut;bestLeft=first;bestRight=second;bestCost=cost;}
   };
   while(low<=high){
    const cut=Math.floor((low+high)/2);
    const first=render(panels.slice(0,cut),false);if(!first){high=cut-1;continue;}
    const second=render(panels.slice(cut),false);if(!second){low=cut+1;continue;}
    const firstHeight=height(first),secondHeight=height(second);
    consider(cut,first,second);
    if(firstHeight<secondHeight)low=cut+1;else high=cut-1;
   }
   if(byteConstrained)for(let cut=1;cut<panels.length;cut++){
    const first=render(panels.slice(0,cut)),second=render(panels.slice(cut));
    if(first&&second)consider(cut,first,second);
   }
   if(bestCut!==left.document.panels.length){
    images[index]={document:{...document,panels:panels.slice(0,bestCut)},svg:bestLeft};
    images[index+1]={document:{...document,panels:panels.slice(bestCut)},svg:bestRight};
    changed=true;
   }
  }
  if(!changed)break;
 }
 if(!images.length){const svg=render([]);if(!svg)throw new Error(`Report ${document.id}: document notes cannot fit delivery image budgets`);images.push({document:{...document,panels:[]},svg});}
 return images.length>1?images.map((page,index)=>{const document={...page.document,imagePage:{index:index+1,count:images.length}};const svg=buildReportSvg(document);if(new TextEncoder().encode(svg).length>2_000_000)throw new Error(`Report ${document.id}: page label exceeds delivery SVG budget`);return {document,svg};}):images;
}

export function buildReportImages(document:ReportDocument):string[] {return buildReportImagePages(document).map(page=>page.svg);}
