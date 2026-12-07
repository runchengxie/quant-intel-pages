/** Portable SHA-256: shared by static admission and the legacy browser bundle. */
export function sha256(text:string):string {
 const bytes=new TextEncoder().encode(text),length=Math.ceil((bytes.length+9)/64)*64,data=new Uint8Array(length);data.set(bytes);data[bytes.length]=128;
 const view=new DataView(data.buffer);view.setUint32(length-4,bytes.length*8>>>0);view.setUint32(length-8,Math.floor(bytes.length/0x20000000));
 const primes:number[]=[];for(let n=2;primes.length<64;n++)if(!primes.some(p=>p*p<=n&&n%p===0))primes.push(n);
 const constants=primes.map(p=>(Math.cbrt(p)%1)*0x100000000>>>0),h=primes.slice(0,8).map(p=>(Math.sqrt(p)%1)*0x100000000>>>0);
 const r=(x:number,n:number)=>(x>>>n)|(x<<(32-n));
 for(let offset=0;offset<length;offset+=64){const w:number[]=[];for(let i=0;i<64;i++){if(i<16)w[i]=view.getUint32(offset+i*4);else{const a=w[i-15],b=w[i-2];w[i]=(w[i-16]+(r(a,7)^r(a,18)^(a>>>3))+w[i-7]+(r(b,17)^r(b,19)^(b>>>10)))>>>0;}}
 let [a,b,c,d,e,f,g,z]=h;for(let i=0;i<64;i++){const t1=(z+(r(e,6)^r(e,11)^r(e,25))+((e&f)^(~e&g))+constants[i]+w[i])>>>0,t2=((r(a,2)^r(a,13)^r(a,22))+((a&b)^(a&c)^(b&c)))>>>0;z=g;g=f;f=e;e=(d+t1)>>>0;d=c;c=b;b=a;a=(t1+t2)>>>0;}[a,b,c,d,e,f,g,z].forEach((v,i)=>h[i]=(h[i]+v)>>>0);}
 return h.map(v=>v.toString(16).padStart(8,'0')).join('');
}
export const EVIDENCE_FIELDS='id value actual source_url quality observation_date source_time publication_precision source_date source_timezone time_role usage unit metric previous change event_type forecast revised'.split(' ').sort();
export function evidenceDigest(rows:Record<string,unknown>[]):string {
 const ids=new Set<string>();const normalized=rows.map(row=>{if(typeof row.id!=='string'||ids.has(row.id))throw Error('invalid duplicate evidence identity');ids.add(row.id);const record:Record<string,unknown>={};for(const key of EVIDENCE_FIELDS){const v=Object.hasOwn(row,key)?row[key]:null;if(typeof v==='number'){if(!Number.isFinite(v)||(Number.isInteger(v)&&!Number.isSafeInteger(v)))throw Error('unsafe evidence number');const bytes=new Uint8Array(8);new DataView(bytes.buffer).setFloat64(0,v);record[key]={number:[...bytes].map(x=>x.toString(16).padStart(2,'0')).join('')};}else if(v===null||typeof v==='string')record[key]=v;else throw Error('invalid evidence scalar');}return record;}).sort((a,b)=>String(a.id)<String(b.id)?-1:String(a.id)>String(b.id)?1:0);
 return sha256(JSON.stringify(normalized));
}
