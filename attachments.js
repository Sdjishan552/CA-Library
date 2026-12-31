// PDF and Word files attached to notebook chapters: made smaller, stored in pieces, shown beside your writing.
const CDN='https://cdn.jsdelivr.net/npm/';
const PDFJS=CDN+'pdfjs-dist@4.10.38/build/';
const PIECE=900000,LIMIT=10e6,INPUT_LIMIT=60e6; // one database record must stay under 1 MB
export const sizeText=n=>n<1e6?Math.max(1,Math.round(n/1000))+' KB':(n/1e6).toFixed(1)+' MB';
const kind=name=>/\.pdf$/i.test(name)?'pdf':/\.docx$/i.test(name)?'docx':'';

const scripts={};
const script=src=>scripts[src]??=new Promise((ok,no)=>{
 const s=document.createElement('script');s.src=src;s.onload=ok;
 s.onerror=()=>{s.remove();delete scripts[src];no(Error('Could not load the document reader. Check your connection.'))};
 document.head.append(s);
});
const zipLib=()=>script(CDN+'jszip@3.10.1/dist/jszip.min.js');
async function pdfLib(){const pdf=await import(PDFJS+'pdf.min.mjs');pdf.GlobalWorkerOptions.workerSrc=PDFJS+'pdf.worker.min.mjs';return pdf}

const stream=async(bytes,T)=>new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(new T('gzip'))).arrayBuffer());
const toBlob=(canvas,type,q)=>new Promise(ok=>canvas.toBlob(ok,type,q));

// A PDF made of one JPEG picture per page. It is used for scans, where it is far smaller.
function picturePdf(pages){
 const enc=new TextEncoder(),parts=[],offsets=[];let length=0;
 const put=x=>{const b=typeof x==='string'?enc.encode(x):x;parts.push(b);length+=b.length};
 const object=(id,body,data)=>{offsets[id]=length;put(`${id} 0 obj\n${body}\n`);if(data){put('stream\n');put(data);put('\nendstream\n')}put('endobj\n')};
 put('%PDF-1.4\n');
 object(1,'<</Type/Catalog/Pages 2 0 R>>');
 object(2,`<</Type/Pages/Count ${pages.length}/Kids[${pages.map((_,i)=>`${3+i*3} 0 R`).join(' ')}]>>`);
 pages.forEach((p,i)=>{
  const id=3+i*3,draw=`q ${p.w} 0 0 ${p.h} 0 0 cm /I Do Q`;
  object(id,`<</Type/Page/Parent 2 0 R/MediaBox[0 0 ${p.w} ${p.h}]/Resources<</XObject<</I ${id+2} 0 R>>>>/Contents ${id+1} 0 R>>`);
  object(id+1,`<</Length ${draw.length}>>`,enc.encode(draw));
  object(id+2,`<</Type/XObject/Subtype/Image/Width ${p.pw}/Height ${p.ph}/ColorSpace/DeviceRGB/BitsPerComponent 8/Filter/DCTDecode/Length ${p.jpg.length}>>`,p.jpg);
 });
 const xref=length,count=offsets.length;
 put(`xref\n0 ${count}\n0000000000 65535 f \n${offsets.slice(1).map(o=>String(o).padStart(10,'0')+' 00000 n \n').join('')}trailer\n<</Size ${count}/Root 1 0 R>>\nstartxref\n${xref}\n%%EOF`);
 const out=new Uint8Array(length);let at=0;for(const p of parts){out.set(p,at);at+=p.length}
 return out;
}

// Gives up as soon as the pictures are not clearly smaller than the original
async function smallerPdf(bytes,budget,note){
 const pdf=await pdfLib(),task=pdf.getDocument({data:bytes.slice()}),doc=await task.promise,pages=[];let total=0;
 try{
  for(let n=1;n<=doc.numPages;n++){
   note(`Compressing page ${n} of ${doc.numPages}…`);
   const page=await doc.getPage(n),base=page.getViewport({scale:1}),view=page.getViewport({scale:Math.min(2,1300/base.width)});
   const c=document.createElement('canvas');c.width=Math.round(view.width);c.height=Math.round(view.height);
   await page.render({canvasContext:c.getContext('2d'),viewport:view,background:'#fff'}).promise;
   const jpg=new Uint8Array(await (await toBlob(c,'image/jpeg',.6)).arrayBuffer());
   total+=jpg.length;if(total>budget)return null;
   pages.push({w:+base.width.toFixed(2),h:+base.height.toFixed(2),pw:c.width,ph:c.height,jpg});
   c.width=c.height=0;page.cleanup();
  }
  return picturePdf(pages);
 }finally{task.destroy()}
}

// Word files: large pictures inside are reduced and everything is packed tighter. The text is untouched.
async function smallerDocx(bytes,note){
 note('Compressing the Word file…');await zipLib();
 const zip=await window.JSZip.loadAsync(bytes);
 for(const file of zip.file(/^word\/media\/.*\.(png|jpe?g)$/i)){
  try{
   const before=await file.async('blob'),img=await createImageBitmap(before),k=Math.min(1,1400/img.width,1400/img.height),png=/png$/i.test(file.name);
   const c=document.createElement('canvas');c.width=Math.max(1,Math.round(img.width*k));c.height=Math.max(1,Math.round(img.height*k));
   c.getContext('2d').drawImage(img,0,0,c.width,c.height);
   const after=await toBlob(c,png?'image/png':'image/jpeg',.68);
   if(after&&after.size<before.size)zip.file(file.name,after);
  }catch(e){console.info(e)}
 }
 return zip.generateAsync({type:'uint8array',compression:'DEFLATE',compressionOptions:{level:9}});
}

// Returns the smallest readable version: {bytes (as stored), gz, record}
export async function prepare(file,note){
 const type=kind(file.name);
 if(!type)throw Error('Choose a PDF or a Word (.docx) file. Old .doc files must first be saved as .docx.');
 if(file.size>INPUT_LIMIT)throw Error('This file is over 60 MB. Split it into smaller files.');
 note('Reading the file…');
 let bytes=new Uint8Array(await file.arrayBuffer()),packed=await stream(bytes,CompressionStream);
 try{
  const other=type==='pdf'?await smallerPdf(bytes,Math.min(bytes.length,packed.length)*.75,note):await smallerDocx(bytes,note);
  if(other){
   const otherPacked=await stream(other,CompressionStream);
   if(Math.min(other.length,otherPacked.length)<Math.min(bytes.length,packed.length)){bytes=other;packed=otherPacked}
  }
 }catch(e){console.info('Kept the original file.',e)}
 const gz=packed.length<bytes.length,stored=gz?packed:bytes;
 if(stored.length>LIMIT)throw Error(`Even after compressing, this file is ${sizeText(stored.length)}. The limit is ${sizeText(LIMIT)}.`);
 const id=Date.now()+'-'+Math.random().toString(36).slice(2,8);
 return {stored,record:{id,name:file.name,type,gz,size:stored.length,original:file.size,parts:Math.ceil(stored.length/PIECE)||1}};
}

// ---- Storage. ctx: {D, files (the collection), failed} ----
const piece=(ctx,f,i)=>ctx.D.doc(ctx.files(),`${f.id}_${i}`);
export function store(ctx,record,stored){
 for(let i=0;i<record.parts;i++)ctx.D.setDoc(piece(ctx,record,i),{data:ctx.D.Bytes.fromUint8Array(stored.slice(i*PIECE,(i+1)*PIECE))}).catch(ctx.failed);
}
export const remove=(ctx,f)=>{for(let i=0;i<f.parts;i++)ctx.D.deleteDoc(piece(ctx,f,i)).catch(ctx.failed)};
async function fetchFile(ctx,f){
 const list=await Promise.all([...Array(f.parts)].map(async(_,i)=>{const s=await ctx.D.getDoc(piece(ctx,f,i));if(!s.exists())throw Error('Part of this file is missing. Attach it again.');return s.data().data.toUint8Array()}));
 const all=new Uint8Array(await new Blob(list).arrayBuffer());
 return f.gz?stream(all,DecompressionStream):all;
}

// ---- The panel on the right ----
export function viewer(side,ctx,f,close){
 side.innerHTML=`<div class="nb-file-bar"><strong></strong><button type="button" data-v="out" aria-label="Zoom out">−</button><button type="button" data-v="in" aria-label="Zoom in">+</button><button type="button" data-v="save">Download</button><button type="button" data-v="close" aria-label="Close file">✕</button></div><div class="nb-doc"><div class="spin"></div></div>`;
 side.querySelector('strong').textContent=f.name;
 const view=side.querySelector('.nb-doc');
 let zoom=1,bytes,task,doc,watch,turn=0,alive=true;
 const stop=()=>{alive=false;watch?.disconnect();task?.destroy()};
 // Pages are drawn as they come into view, so long files stay quick
 const drawPdf=async()=>{
  const mine=++turn;watch?.disconnect();
  const first=(await doc.getPage(1)).getViewport({scale:1}),width=Math.max(200,view.clientWidth-24)*zoom;
  if(!alive||mine!==turn)return;
  view.textContent='';
  watch=new IntersectionObserver(seen=>seen.forEach(async e=>{
   if(!e.isIntersecting)return;watch.unobserve(e.target);
   const page=await doc.getPage(+e.target.dataset.page);if(!alive||mine!==turn)return;
   const base=page.getViewport({scale:1}),v=page.getViewport({scale:width/base.width*Math.min(2,devicePixelRatio||1)});
   const c=document.createElement('canvas');c.width=v.width;c.height=v.height;e.target.style.height='auto';e.target.append(c);
   await page.render({canvasContext:c.getContext('2d'),viewport:v}).promise.catch(x=>console.info(x));
  }),{root:view,rootMargin:'600px'});
  for(let n=1;n<=doc.numPages;n++){
   const holder=document.createElement('div');holder.className='nb-sheet';holder.dataset.page=n;
   holder.style.width=width+'px';holder.style.height=width*first.height/first.width+'px';view.append(holder);watch.observe(holder);
  }
 };
 const drawDocx=async()=>{
  await zipLib();await script(CDN+'docx-preview@0.3.5/dist/docx-preview.min.js');
  const page=document.createElement('div');page.className='nb-word';
  await window.docx.renderAsync(new Blob([bytes]),page,page,{inWrapper:false,ignoreWidth:true,ignoreHeight:true,renderAltChunks:false,useBase64URL:true});
  page.querySelectorAll('a[href]').forEach(a=>{if(!/^(https?:|mailto:|#)/i.test(a.getAttribute('href')))a.removeAttribute('href');else{a.target='_blank';a.rel='noopener noreferrer'}});
  if(!alive)return;
  view.textContent='';view.append(page);
 };
 side.querySelector('.nb-file-bar').onclick=e=>{
  const a=e.target.closest('button')?.dataset.v;if(!a)return;
  if(a==='close'){stop();return close()}
  if(a==='save'){
   if(!bytes)return;
   const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([bytes]));link.download=f.name;document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(link.href),1000);return;
  }
  zoom=Math.max(.6,Math.min(3,zoom*(a==='in'?1.25:.8)));
  if(doc)drawPdf();else view.firstElementChild.style.zoom=zoom;
 };
 (async()=>{
  try{
   bytes=await fetchFile(ctx,f);if(!alive)return;
   if(f.type==='docx')return await drawDocx();
   const pdf=await pdfLib();task=pdf.getDocument({data:bytes.slice()});doc=await task.promise;if(alive)await drawPdf();
  }catch(e){console.error(e);if(alive){view.innerHTML='<p class="nb-doc-error"></p>';view.firstChild.textContent='This file could not be opened. '+e.message}}
 })();
 return stop;
}
