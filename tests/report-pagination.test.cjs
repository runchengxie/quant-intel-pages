const test=require('node:test');const assert=require('node:assert/strict');
const {buildReportImages}=require('../src/lib/report-sections.ts');
const doc=panels=>({id:'long',title:'Report',date:'2026-12-07',locale:'en',panels});
test('complete ordered report spans bounded images without losing rows',()=>{
 const panels=Array.from({length:40},(_,i)=>({id:`panel-${i}`,title:`Panel ${i}`,kind:'text',rows:[{id:`row-${i}`,label:`Unique content ${i} ${'Detailed observation. '.repeat(60)}`}]}));
 const images=buildReportImages(doc(panels));assert.ok(images.length>1);
 const joined=images.join('');for(let i=0;i<40;i++)assert.equal((joined.match(new RegExp(`data-report-row="row-${i}"`,'g'))||[]).length,1);
 assert.deepEqual([...joined.matchAll(/data-report-panel="(panel-\d+)"/g)].map(x=>x[1]),panels.map(x=>x.id));
 for(const svg of images){assert.ok(Number(/height="(\d+)"/.exec(svg)[1])<=8000);assert.ok(Buffer.byteLength(svg)<=2_000_000);}
});
test('oversized text panels split between complete rows and retain trailing notes',()=>{
 const rows=Array.from({length:70},(_,i)=>({id:`r${i}`,label:`Row ${i} ${'Readable evidence. '.repeat(40)}`}));
 const images=buildReportImages(doc([{id:'large',title:'Large',kind:'text',rows,notes:['Final limitation']} ]));
 assert.ok(images.length>1);for(const row of rows)assert.equal(images.join('').split(`data-report-row="${row.id}"`).length-1,1);
 assert.equal(images.join('').split('Final limitation').length-1,1);
});
test('unsplittable row fails with report and panel diagnostic instead of omission',()=>{
 assert.throws(()=>buildReportImages(doc([{id:'impossible',title:'Huge',kind:'text',rows:[{id:'huge',label:'evidence '.repeat(100000)}]}])),/long.*impossible.*cannot fit/i);
});
test('section images also paginate long groups instead of blocking report publication',()=>{
 const {buildReportSectionImages}=require('../src/lib/report-sections.ts');
 const panels=Array.from({length:40},(_,i)=>({id:`research-${i}`,title:`Research ${i}`,kind:'text',rows:[{id:`r${i}`,label:'Complete finding. '.repeat(80)}]}));
 const sections=buildReportSectionImages(doc(panels));assert.ok(sections.length>1);assert.equal(new Set(sections.map(x=>x.key)).size,sections.length);
});
test('each saved page visibly identifies sequence in its report language',()=>{
 const panels=Array.from({length:40},(_,i)=>({id:`p${i}`,title:'Panel',kind:'text',rows:[{id:`r${i}`,label:'Complete observation. '.repeat(80)}]}));
 for(const locale of ['en','zh']){const images=buildReportImages({...doc(panels),locale});assert.ok(images.length>1);for(let i=0;i<images.length;i++)assert.ok(images[i].includes(locale==='en'?`Page ${i+1}/${images.length}`:`第 ${i+1}/${images.length} 页`));}
 const single=buildReportImages(doc([]))[0];assert.ok(!single.includes('Page 1/1'));
});
