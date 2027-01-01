// My Notebook: a book of your own notes, with formatting, one picture each and automatic tags.
import D from './atlas-info.js';
import {ALL} from './whoswho.js';
import {load} from './booster.js';
import {openLayer,closeLayer} from './back.js';
import {curl} from './page-turn.js';
import {prepare,store,remove,viewer,sizeText} from './attachments.js';

// ---- Tagging: rivers, parks, dams, people and the bodies they head ----
const ALIAS={Ganga:['Ganges'],Kaveri:['Cauvery'],Satluj:['Sutlej'],'Bhagirathi-Hooghly':['Hooghly'],Tapi:['Tapti']};
// Names that are also everyday words need "river", "park" and so on beside them
const RISKY=/^(Son|Ken|Ravi|Ajay|Mahi|Banas|Bhima|Krishna|Desert|Manas|Panna|Indravati|Mahananda|Rajaji|Sanjay Gandhi|Nanda Devi|Satpura)$/;
const COMMON=/^(Singh|Kumar|Yadav|Shah|Sharma|Gupta|Ram|Das|Patel|Reddy|Roy|Khan|Jain|Ali|Joshi|Mishra)$/;
const TITLE='PM|CM|President|Prime Minister|Chief Minister|Minister|Governor|Chairman|Chairperson|Justice|General|Admiral|Speaker|Secretary-General';
const NOT_BODY=new Set('CEO CMD CFO COO CTO MD DG ADG IAS IPS IFS IRS PM CM VP MP UT II III IV'.split(' '));
const LONG={'Election Commission':['Election Commission of India','Election Commission','ECI','EC'],'NITI Aayog':['NITI Aayog']};
const safe=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
const whole=s=>`(?<![\\w])(?:${s})(?![\\w])`;

function terms(){
 const list=[],add=(src,tag,flags='gi')=>list.push({rx:new RegExp(src,flags),tag});
 for(const m of ['in','wb']){
  const set=m==='wb'?D.wb:D.in_;
  set.r.forEach((r,i)=>{
   const n=r.n.replace(/ \(.*\)/,''),tag={key:'r:'+n,label:'🌊 '+n+' river',go:`${m},r,${i}`};
   for(const x of [n,...(ALIAS[n]||[])])add(RISKY.test(x)?`${whole(safe(x))}(?=\\s+river)|(?<=\\briver\\s)${whole(safe(x))}`:whole(safe(x)),tag);
  });
  set.p.forEach((p,i)=>{
   if(p[1]==='CONF')return;
   const n=p[0],tag={key:'p:'+n,label:'📍 '+n,go:`${m},p,${i}`};
   add(RISKY.test(n)?`${whole(safe(n))}(?=\\s+(?:National|Sanctuary|Tiger|Park))`:whole(safe(n)),tag);
  });
 }
 const saved=load(),people=[...ALL.map(p=>({name:p.name,post:p.post})),
  ...[['cm','Chief Minister'],['gov','Governor']].flatMap(([t,role])=>Object.entries(saved[t]).map(([st,p])=>({name:p.name,post:`${role}, ${st}`})))];
 const bodies=new Map();
 for(const {name,post} of people){
  const tag={key:'w:'+name,label:`👤 ${name}, ${post}`,go:`who,${name}`};
  const plain=name.replace(/\b[A-Z]\.\s*/g,'').trim(),last=plain.split(' ').pop();
  for(const f of new Set([name,...(plain.includes(' ')?[plain]:[])]))add(whole(safe(f)),tag);
  if(!COMMON.test(last))add(`(?<=\\b(?:${TITLE})\\s)${whole(safe(last))}`,tag);
  const found=[...String(post).matchAll(/\b[A-Z]{2,}[a-z]?[A-Z]*\b/g)].map(x=>x[0]).filter(x=>!NOT_BODY.has(x));
  for(const long of Object.keys(LONG))if(String(post).includes(long))found.push(long);
  for(const b of found)if(!bodies.has(b))bodies.set(b,{name,post});
 }
 // Writing "IRDAI" or "DRDO" tags the person in your lists who heads it
 for(const [body,p] of bodies){
  const tag={key:'b:'+body,label:`🏛 ${body}: ${p.name}`,go:`who,${p.name}`};
  for(const x of LONG[body]||[body])add(whole(safe(x)),tag,'g');
 }
 return list;
}
// Non-overlapping matches in a piece of text, the longest one winning
function matches(text,list){
 const hits=[];
 for(const {rx,tag} of list){rx.lastIndex=0;for(const m of text.matchAll(rx))hits.push({at:m.index,end:m.index+m[0].length,tag})}
 hits.sort((a,b)=>a.at-b.at||b.end-a.end);
 let free=0;return hits.filter(h=>h.at>=free&&(free=h.end));
}
const unique=hits=>[...new Map(hits.map(h=>[h.tag.key,h.tag])).values()];
// Underlines every tagged word on the page and returns the tags found
function tagPage(root,list){
 const walker=document.createTreeWalker(root,NodeFilter.SHOW_TEXT),nodes=[],all=[];
 while(walker.nextNode())nodes.push(walker.currentNode);
 for(const node of nodes){
  const hits=matches(node.data,list);if(!hits.length)continue;
  all.push(...hits);
  const out=document.createDocumentFragment();let from=0;
  for(const h of hits){
   const b=document.createElement('button');b.type='button';b.className='nb-tag';b.dataset.tag=h.tag.go;b.title=h.tag.label;b.textContent=node.data.slice(h.at,h.end);
   out.append(node.data.slice(from,h.at),b);from=h.end;
  }
  out.append(node.data.slice(from));node.replaceWith(out);
 }
 return unique(all);
}

// ---- Only safe formatting is ever kept ----
const TAGS=new Set('B STRONG I EM U S STRIKE SPAN FONT DIV P BR H2 H3 UL OL LI BLOCKQUOTE HR TABLE TBODY THEAD TR TD TH SUB SUP MARK'.split(' '));
const STYLES=['color','background-color','font-size','font-weight','font-style','text-decoration','text-align','margin-left'];
function clean(html,keepStyle=true){
 const doc=new DOMParser().parseFromString(String(html||''),'text/html');
 doc.querySelectorAll('script,style,iframe,object,embed,noscript,template,svg,math,link,meta,title').forEach(x=>x.remove());
 const walk=node=>{for(const el of [...node.children]){
  walk(el);
  if(!TAGS.has(el.tagName)){el.replaceWith(...el.childNodes);continue}
  const css=keepStyle?STYLES.map(p=>[p,el.style.getPropertyValue(p)]).filter(([,v])=>v&&!/url\(/i.test(v)):[];
  const color=keepStyle&&el.getAttribute('color'),size=keepStyle&&el.getAttribute('size');
  for(const a of [...el.attributes])if(!['colspan','rowspan'].includes(a.name))el.removeAttribute(a.name);
  css.forEach(([p,v])=>el.style.setProperty(p,v));
  if(color)el.setAttribute('color',color);if(size)el.setAttribute('size',size);
 }};
 walk(doc.body);return doc.body.innerHTML;
}
const textOf=html=>{const d=new DOMParser().parseFromString(String(html||'').replace(/<\/(div|p|h2|h3|li|td|th|blockquote)>|<br>/gi,'$& '),'text/html');return d.body.textContent.replace(/\s+/g,' ').trim()};

const dateOf=t=>new Date(t).toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'});
const written=c=>`Written ${dateOf(c.created)}${c.updated&&dateOf(c.updated)!==dateOf(c.created)?` · edited ${dateOf(c.updated)}`:''}`;

// Turns a pasted link into the address of the picture itself
async function pictureAddress(link){
 const u=new URL(link),inside=u.searchParams.get('imgurl'); // Google Images result
 if(inside)return inside;
 if(!/(^|\.)(wikipedia|wikimedia)\.org$/.test(u.hostname)||u.hostname==='upload.wikimedia.org')return link;
 const full=decodeURIComponent(u.pathname+u.hash),file=full.match(/File:([^?#]+)/)?.[1],title=file?'File:'+file:full.match(/\/wiki\/([^#]+)/)?.[1];
 if(!title)return link;
 const q=new URLSearchParams({action:'query',format:'json',formatversion:'2',origin:'*',redirects:'1',titles:title,...(file?{prop:'imageinfo',iiprop:'url',iiurlwidth:'1000'}:{prop:'pageimages',piprop:'thumbnail',pithumbsize:'1000'})});
 const page=(await (await fetch(`https://${u.hostname.replace('.m.','.')}/w/api.php?${q}`,{signal:AbortSignal.timeout(15000)})).json()).query?.pages?.[0];
 const found=page?.imageinfo?.[0]?.thumburl||page?.thumbnail?.source;
 if(!found)throw Error('No picture found on that page.');
 return found;
}

const CSS=`.nb{max-width:1100px;margin:0 auto}.nb button{font-family:inherit}
.nb .d-head{margin:0 0 12px}.nb-search{width:100%;margin-bottom:12px}
.nb-index{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:14px}
.nb-box{display:flex;flex-direction:column;align-items:stretch;gap:8px;text-align:left;min-height:190px;padding:14px;border:1px solid var(--line);border-top:5px solid var(--c,#6a55d9);border-radius:14px;background:#fff;box-shadow:0 2px 10px rgba(45,39,102,.06);overflow:hidden}
.nb-box:hover{box-shadow:0 8px 22px rgba(45,39,102,.14)}
.nb-index>:nth-child(5n+2){--c:#1f5fd0}.nb-index>:nth-child(5n+3){--c:#0c7a4f}.nb-index>:nth-child(5n+4){--c:#d18a12}.nb-index>:nth-child(5n+5){--c:#bd2f52}
.nb-box small{color:var(--c,#6a55d9);font-weight:700;letter-spacing:.08em;text-transform:uppercase}
.nb-box strong{font-size:1.08rem;line-height:1.35;color:var(--ink);overflow-wrap:anywhere}
.nb-box img{width:100%;height:150px;object-fit:contain;border-radius:9px;background:#f6f5fc}
.nb-date{font-size:.76rem;font-weight:600;color:var(--mute)}
.nb-box p{margin:0;font-weight:400;font-size:.85rem;line-height:1.5;color:var(--mute);display:-webkit-box;-webkit-line-clamp:3;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:anywhere}
.nb-chips{display:flex;flex-wrap:wrap;gap:6px}.nb-box .nb-chips{margin-top:auto}
.nb-chips span{padding:0 8px;border-radius:99px;background:var(--tint);color:#3d3190;font-size:.72rem;font-weight:600;line-height:1.8}
.nb-new{align-items:center;justify-content:center;border:2px dashed #c5bbf3;background:#faf9ff;color:#5540c4;font-size:1rem}
.nb-new b{font-size:2.2rem;line-height:1}
.nb-bar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:10px}.nb-bar button{padding:6px 13px;font-size:.88rem}.nb-bar .nb-gap{margin-left:auto}
.nb .page{padding:26px clamp(16px,5vw,56px);min-height:60vh;background:#fff}.nb .page.turning{z-index:3;box-shadow:18px 6px 38px rgba(45,39,102,.28)}.nb .page{transform-origin:left center;backface-visibility:hidden}
.nb .book{margin:0 0 10px}
.nb-body{font-size:1.06rem;line-height:1.8;color:#2b3045;overflow-wrap:anywhere;min-width:0}
.nb-body h2{font-size:1.35rem;margin:18px 0 6px}.nb-body h3{font-size:1.12rem;margin:14px 0 4px;color:#3d3190}
.nb-body ul,.nb-body ol{padding-left:26px;margin:6px 0}
.nb-body blockquote{margin:10px 0;padding:8px 14px;border-left:4px solid var(--accent);background:#f7f5ff;border-radius:0 10px 10px 0}
.nb-body table{border-collapse:collapse;width:100%;margin:10px 0;table-layout:fixed}.nb-body td,.nb-body th{border:1px solid #cfcbe8;padding:6px 9px;vertical-align:top}
.nb-body hr{border:0;border-top:2px solid var(--line);margin:14px 0}
.nb-pic{float:right;width:min(320px,42%);margin:0 0 12px 20px;border-radius:12px;border:1px solid var(--line)}
.nb-tag{display:inline;padding:0 1px;margin:0;border:0;border-bottom:2px dotted var(--accent);border-radius:0;background:var(--tint);color:inherit;font:inherit;line-height:inherit;cursor:pointer}
.nb-tagged{clear:both;margin-top:18px;padding-top:12px;border-top:1px solid var(--line)}
.nb-tagged button{padding:3px 12px;border-radius:99px;font-size:.8rem;background:var(--tint);border-color:#d8d0fb;text-align:left}
.nb-tools{position:sticky;top:-12px;z-index:4;display:flex;flex-wrap:wrap;gap:4px;align-items:center;padding:8px;margin-bottom:10px;background:#fff;border:1px solid var(--line);border-radius:14px;box-shadow:0 4px 14px rgba(45,39,102,.1)}
.nb-tools button{min-width:34px;min-height:34px;padding:2px 8px;font-size:.88rem;line-height:1}
.nb-tools button.on{background:var(--accent);border-color:var(--accent);color:#fff}
.nb-tools i.sep{width:1px;height:24px;background:var(--line);margin:0 4px}
.nb-tools .sw{min-width:28px;width:28px;padding:0;font-weight:800}
.nb-title{width:100%;font-size:1.5rem!important;font-weight:700;margin-bottom:12px;border:0!important;border-bottom:2px solid var(--accent)!important;border-radius:0!important;padding:4px 0!important}
.nb-edit{min-height:45vh;outline:none}.nb-edit:empty::before{content:attr(data-hint);color:#9aa0bd}
.nb-photo{display:flex;flex-wrap:wrap;gap:10px;align-items:center;margin-bottom:12px}.nb-photo img{max-height:120px;max-width:100%;border-radius:10px;border:1px solid var(--line)}
.nb-status{margin-left:auto;font-size:.8rem;color:var(--mute)}
.nb-files{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-bottom:10px}
.nb-file{display:inline-flex;max-width:100%}.nb-file button{padding:5px 11px;font-size:.84rem;background:#fff;overflow-wrap:anywhere;text-align:left}
.nb-file button:first-child{border-radius:9px 0 0 9px}.nb-file button+button{border-radius:0 9px 9px 0;border-left:0;color:#a43e38}
.nb-busy{font-size:.84rem;font-weight:600;color:var(--accent)}
.nb.split{max-width:none;height:100%;min-height:0;display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);grid-template-rows:minmax(0,1fr);gap:12px}
.nb.split .nb-left{min-height:0;overflow:auto}.nb.split .nb-tools{top:0}.nb.split .nb-pic{width:45%}.nb.split .page{padding:18px 20px}
.nb-side{display:flex;flex-direction:column;min-width:0;min-height:0;background:#fff;border:1px solid var(--line);border-radius:14px;overflow:hidden}
.nb-file-bar{display:flex;gap:6px;align-items:center;padding:6px 8px;border-bottom:1px solid var(--line);background:var(--tint)}
.nb-file-bar strong{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:.88rem;color:var(--ink)}
.nb-file-bar button{padding:3px 10px;font-size:.82rem}
.nb-dir{position:relative;overflow:hidden;border-color:#ded5ff;background:linear-gradient(145deg,#fff 25%,#f4f0ff 100%);text-align:left;cursor:grab;transition:transform .16s,box-shadow .16s,border-color .16s}
.nb-move-files{grid-column:1/-1;padding:10px 12px;border:1px solid var(--line);border-radius:12px;background:#fff}.nb-move-files summary{cursor:pointer;font-weight:650;color:var(--ink)}.nb-move-files>div{display:flex;flex-wrap:wrap;gap:8px;margin-top:10px}.nb-move-files .nb-dir{flex:1 1 150px;min-height:100px}
.nb-dir::before{content:attr(data-initial);display:grid;place-items:center;flex:none;width:42px;height:42px;margin-bottom:8px;border-radius:14px;background:linear-gradient(140deg,#ffbd38,#ff8f42);color:#fff;font-size:1.35rem;font-weight:850;box-shadow:inset 0 1px 0 #ffffff80,0 5px 12px #ec9a3830;text-shadow:0 2px 3px #8d470b55}
.nb-dir strong{display:block}.nb-dir.drag-over{transform:translateY(-2px);border-color:var(--accent);box-shadow:0 0 0 3px var(--tint)}
.nb-box[draggable=true]{cursor:grab}.nb-box.dragging{opacity:.45}
.nb-doc{flex:1;min-height:0;overflow:auto;padding:10px;background:#e9edf0}
.nb-sheet{margin:0 auto 10px;background:#fff;box-shadow:0 2px 10px rgba(20,33,61,.15)}.nb-sheet canvas{display:block;width:100%}
.nb-word section.docx{width:auto!important;min-height:0!important;margin:0 0 10px;padding:20px!important;background:#fff;box-shadow:0 2px 10px rgba(20,33,61,.15);overflow-wrap:anywhere}.nb-word img{max-width:100%}
select.nb-sort{width:auto;min-height:38px;margin:0 0 0 auto;font-size:.86rem}
.nb-find{display:flex;gap:8px;margin-bottom:12px}.nb-find .nb-search{flex:1;min-width:0;margin:0}
.nb-print{display:none}
@media print{
 html,body.nb-printing{height:auto!important;overflow:visible!important;background:#fff!important}
 body.nb-printing>*:not(.nb-print){display:none!important}
 body.nb-printing .nb-print{display:block;color:#000;font-size:12pt}
 .nb-print .nb-pic{float:right;width:40%}.nb-print table{border-collapse:collapse;width:100%}.nb-print td,.nb-print th{border:1px solid #888;padding:4px 8px}
 .nb-print .nb-tag{border:0;background:none;padding:0}.nb-print .nb-tagged{display:none}
 .nb-print *{-webkit-print-color-adjust:exact;print-color-adjust:exact}
}
@media(max-width:799px){.nb.split{grid-template-columns:minmax(0,1fr);grid-template-rows:minmax(0,1fr) minmax(0,1fr);gap:8px}.nb-index{grid-template-columns:1fr 1fr;gap:8px}.nb-box{padding:10px;min-height:150px}.nb-tools{flex-wrap:nowrap;overflow-x:auto;top:-8px}.nb-tools>*{flex:none}.nb-pic{float:none;display:block;width:100%;margin:0 0 12px}}`;

const HIGHLIGHT=[['#fff176','Yellow'],['#b9f6ca','Green'],['#b3e5fc','Blue'],['#ffcdd2','Pink']];
const INK=[['#14213d','Black'],['#c0392b','Red'],['#1668d6','Blue'],['#0f7a58','Green']];
const TOOLS=[['undo','↶','Undo'],['redo','↷','Redo'],0,['bold','<b>B</b>','Bold (Ctrl+B)'],['italic','<i>I</i>','Italic (Ctrl+I)'],['underline','<u>U</u>','Underline (Ctrl+U)'],['strikeThrough','<s>S</s>','Strike through'],0,
 ['formatBlock:h2','H1','Heading'],['formatBlock:h3','H2','Subheading'],['formatBlock:div','¶','Normal text'],['fontSize:2','A−','Small text'],['fontSize:3','A','Normal size'],['fontSize:5','A+','Large text'],0,
 ...HIGHLIGHT.map(([c,n])=>['hiliteColor:'+c,'✎',n+' highlight',`background:${c}`]),['hiliteColor:transparent','⌫','Remove highlight'],0,
 ...INK.map(([c,n])=>['foreColor:'+c,'A',n+' text',`color:${c}`]),0,
 ['insertUnorderedList','•≡','Bullet list'],['insertOrderedList','1.','Numbered list'],['outdent','⇤','Move left'],['indent','⇥','Move right'],['justifyLeft','⯇','Align left'],['justifyCenter','≡','Centre'],['justifyRight','⯈','Align right'],0,
 ['formatBlock:blockquote','❝','Quote box'],['table','▦','Insert table'],['insertHorizontalRule','―','Divider line'],['removeFormat','Tx','Clear formatting']];

let folders=[],notes=null,listening=false,draw=()=>{},openId=null,flush=()=>{};
addEventListener('pagehide',()=>flush());
document.addEventListener('visibilitychange',()=>{if(document.hidden)flush()});

// Order of the cards in the index. Pinned notes always come first.
const SORTS={created:['Oldest first',(a,b)=>a.created-b.created],recent:['Recently edited',(a,b)=>(b.updated||b.created)-(a.updated||a.created)],title:['Title A–Z',(a,b)=>(a.title||'').localeCompare(b.title||'')]};
const savedSort=()=>{try{const v=localStorage.getItem('nb-sort');return SORTS[v]?v:'created'}catch{return 'created'}};
const length=html=>{const n=textOf(html).split(' ').filter(Boolean).length;return `${n} ${n===1?'word':'words'} · ${Math.max(1,Math.round(n/180))} min read`};

// ctx: {esc, D, col (the notes collection), files (the attachments collection), toast, jump(tag)}
export function notebookView(app,ctx){
 const {esc,D,col,files,toast,jump}=ctx;
 flush();
 app.innerHTML=`<style>${CSS}</style><div class="nb"><div class="nb-left"></div><aside class="nb-side" aria-label="Attached file" hidden></aside></div>`;
 // box holds your writing; the side panel holds an opened file
 const root=app.querySelector('.nb'),box=root.querySelector('.nb-left'),side=root.querySelector('.nb-side'),$=s=>box.querySelector(s);
 const list=terms();
 let layered=false,screen='index',find='',folder='',sort=savedSort();
 const inFolder=c=>folders.some(f=>f.id===c.folderId)?c.folderId:'';
 const siblings=c=>notes.filter(x=>inFolder(x)===inFolder(c));
 const ref=id=>D.doc(col(),id);
 const byId=id=>(notes||[]).find(c=>c.id===id);
 const number=c=>siblings(c).findIndex(x=>x.id===c.id)+1;
 const sorted=a=>a.sort((x,y)=>x.created-y.created);
 const failed=e=>{console.error(e);toast(e.code==='permission-denied'?'The database refused the notebook. Add a rule for "notes" in Firestore.':'Could not save the notebook: '+e.message)};

 let stopViewer=null,openFile=null,busyNote='';
 const closeFile=()=>{stopViewer?.();stopViewer=openFile=null;side.hidden=true;side.textContent='';root.classList.remove('split')};
 const showFile=f=>{closeFile();openFile=f.id;side.hidden=false;root.classList.add('split');app.scrollTop=0;stopViewer=viewer(side,fileCtx,f,closeFile)};
 const fileCtx={D,files,failed:e=>{console.error(e);toast(e.code==='permission-denied'?'The database refused the file. Add a rule for "files" in Firestore.':'Could not save the file: '+e.message)}};
 // The list of attached files under a note, with open, remove and attach
 function fileStrip(host,c){
  const list=(byId(c.id)||c).files||[];
  host.innerHTML=list.map(f=>`<span class="nb-file"><button type="button" data-file="${f.id}">${f.type==='pdf'?'📕':'📘'} ${esc(f.name)} <small>${sizeText(f.size)}${f.original>f.size*1.05?`, was ${sizeText(f.original)}`:''}</small></button><button type="button" data-drop="${f.id}" aria-label="Remove ${esc(f.name)}">✕</button></span>`).join('')+(busyNote?`<span class="nb-busy" role="status">${esc(busyNote)}</span>`:`<label class="ca-file">📎 Attach PDF or Word<input type="file" accept=".pdf,.docx" multiple></label>`);
 }
 const redrawStrip=()=>{const host=$('.nb-files');const c=host&&byId(openId);if(c)fileStrip(host,c)};
 const saveFiles=(c,list)=>{
  const latest=byId(c.id);if(latest)latest.files=list;c.files=list;
  D.setDoc(ref(c.id),{files:list,updated:Date.now()},{merge:true}).catch(failed);
 };
 async function attach(c,chosen){
  for(const file of chosen){
   try{
    const {record,stored}=await prepare(file,m=>{busyNote=m;redrawStrip()});
    if(!byId(c.id))throw Error('The note was deleted, so the file was not attached.');
    store(fileCtx,record,stored);
    saveFiles(c,[...(byId(c.id).files||[]),record]);
    toast(`Attached ${file.name}: ${sizeText(record.original)} → ${sizeText(record.size)}`);
   }catch(e){console.error(e);toast(e.message)}
  }
  busyNote='';redrawStrip();
 }
 // ready() makes sure the note is saved before a file is added to it
 function wireFiles(host,c,ready){
  fileStrip(host,c);
  host.onchange=e=>{if(busyNote||!e.target.files.length)return;const chosen=[...e.target.files];ready();busyNote='Reading the file…';attach(c,chosen);redrawStrip()};
  host.onclick=e=>{
   const list=(byId(c.id)||c).files||[];
   const open=e.target.closest('[data-file]');if(open){const f=list.find(f=>f.id===open.dataset.file);if(f)showFile(f);return}
   const drop=e.target.closest('[data-drop]');if(!drop)return;
   const f=list.find(f=>f.id===drop.dataset.drop);if(!f||!confirm(`Remove “${f.name}” from this note?`))return;
   if(openFile===f.id)closeFile();
   saveFiles(c,list.filter(x=>x!==f));remove(fileCtx,f);fileStrip(host,c);
  };
 }

 const back=()=>{layered=false;if(screen==='index')folder='';openId=null;index();if(folder)enter()};
 // Beside the news, the phone's Back button belongs to the reader
 const enter=()=>{if(!ctx.dock&&!layered){layered=true;openLayer(back)}};
 const toIndex=()=>{openId=null;if(layered&&!folder){layered=false;closeLayer()}index()};

 function index(){
  flush();closeFile();screen='index';app.scrollTop=0;
  box.innerHTML=`<header class="d-head"><div><h1>My notebook</h1><p class="nb-where"></p></div></header><div class="nb-bar nb-folder"></div>
  <div class="nb-find"><input type="search" class="field nb-search" placeholder="Search notes, names, topics" value="${esc(find)}" aria-label="Search notes"><select class="nb-sort" aria-label="Sort notes">${Object.entries(SORTS).map(([k,[name]])=>`<option value="${k}"${k===sort?' selected':''}>${name}</option>`).join('')}</select></div><div class="nb-index"></div>`;
  const grid=$('.nb-index');
  const fill=()=>{
   if(!notes){grid.innerHTML='<div class="spin"></div>';return}
   const f=find.trim().toLowerCase();
   const here=folders.find(x=>x.id===folder);if(!here)folder='';
   $('.nb-where').textContent=here?'File: '+here.title:'Make files to sort your notes, or keep notes right here.';
   $('.nb-folder').innerHTML=here?'<button data-f="up">← All files</button><button data-f="rename">Rename file</button><button data-f="remove">Delete file</button>':'<button data-f="new">📁 New file</button>';
   const files_=f?'':folder?`<details class="nb-move-files"><summary>Move a note to another file</summary><div><button class="nb-box nb-dir nb-main-drop" data-dir="" data-initial="⌂" aria-label="Drop here to move a note to the main notebook"><strong>Main notebook</strong><span class="nb-date">Drop here to move it out of this file</span></button>${folders.filter(x=>x.id!==folder).map(x=>`<button class="nb-box nb-dir" data-dir="${x.id}" data-initial="${esc((x.title||'?').trim().charAt(0).toUpperCase())}" aria-label="Drop here to move a note into ${esc(x.title)}"><strong>${esc(x.title)}</strong><span class="nb-date">${notes.filter(c=>c.folderId===x.id).length} notes</span></button>`).join('')}</div></details>`:folders.map(x=>`<button class="nb-box nb-dir" data-dir="${x.id}" data-initial="${esc((x.title||'?').trim().charAt(0).toUpperCase())}" aria-label="Open file ${esc(x.title)}. Drop a note here to move it"><strong>${esc(x.title)}</strong><span class="nb-date">${notes.filter(c=>c.folderId===x.id).length} notes · drop a note to move</span></button>`).join('');
   const cards=notes.filter(c=>f&&!folder||inFolder(c)===folder).sort((a,b)=>!!b.pinned-!!a.pinned||SORTS[sort][1](a,b)).map(c=>{
    const text=textOf(c.html),tags=unique(matches(c.title+' . '+text,list));
    if(f&&!`${c.title} ${text} ${tags.map(t=>t.label).join(' ')}`.toLowerCase().includes(f))return '';
    return `<button class="nb-box" data-open="${c.id}" draggable="true" aria-label="Drag to move ${esc(c.title||'Untitled')} into a file"><small>${c.pinned?'★ Pinned · ':''}Note ${number(c)}</small><strong>${esc(c.title||'Untitled')}</strong><span class="nb-date">${written(c)}</span>${c.image?`<img referrerpolicy="no-referrer" src="${esc(c.image)}" alt="">`:''}<p>${esc(text.slice(0,200))}</p>${c.files?.length?`<span class="nb-date">📎 ${c.files.length} ${c.files.length===1?'file':'files'}</span>`:''}${tags.length?`<span class="nb-chips">${tags.slice(0,3).map(t=>`<span>${esc(t.label.split(/[,:]/)[0])}</span>`).join('')}${tags.length>3?`<span>+${tags.length-3}</span>`:''}</span>`:''}</button>`;
   }).join('');
   grid.innerHTML=files_+cards+(f?'':'<button class="nb-box nb-new" data-new><b>＋</b>New note</button>')||'<p>No note matches.</p>';
  };
  $('.nb-search').oninput=e=>{find=e.target.value;fill()};
  $('.nb-sort').onchange=e=>{sort=e.target.value;try{localStorage.setItem('nb-sort',sort)}catch{}fill()};
  grid.onclick=e=>{
   if(e.target.closest('[data-new]')){const now=Date.now();enter();return edit({id:String(now),title:'',html:'',image:'',folderId:folder,created:now},true)}
   const d=e.target.closest('[data-dir]');if(d){folder=d.dataset.dir;find='';enter();return index()}
   const b=e.target.closest('[data-open]');if(b){enter();read(b.dataset.open)}
  };
  let dragging=null;
  grid.ondragstart=e=>{const card=e.target.closest('[data-open]');if(!card)return;dragging=card.dataset.open;e.dataTransfer.setData('text/plain',dragging);e.dataTransfer.effectAllowed='move';card.classList.add('dragging')};
  grid.ondragend=e=>{e.target.closest('[data-open]')?.classList.remove('dragging');grid.querySelectorAll('.drag-over').forEach(x=>x.classList.remove('drag-over'));dragging=null};
  grid.ondragover=e=>{if(e.target.closest('[data-dir]')||folder){e.preventDefault();const target=e.target.closest('[data-dir]');grid.querySelectorAll('.drag-over').forEach(x=>{if(x!==target)x.classList.remove('drag-over')});target?.classList.add('drag-over');e.dataTransfer.dropEffect='move'}};
  grid.ondrop=e=>{const target=e.target.closest('[data-dir]');if(!target&&!folder)return;e.preventDefault();const id=e.dataTransfer.getData('text/plain')||dragging,c=byId(id),to=target?target.dataset.dir:folder;if(!c||inFolder(c)===to)return;const dest=folders.find(x=>x.id===to),label=dest?.title||'the main notebook';if(!confirm(`Move “${c.title||'Untitled'}” to ${label}?`))return;c.folderId=to;D.setDoc(ref(c.id),{folderId:to,updated:Date.now()},{merge:true}).then(()=>toast(`Moved to ${label}.`)).catch(failed);fill()};
  $('.nb-folder').onclick=e=>{
   const a=e.target.closest('button')?.dataset.f,here=folders.find(x=>x.id===folder);if(!a)return;
   if(a==='up'){folder='';return toIndex()}
   if(a==='remove'){
    if(!confirm(`Delete the file “${here.title}”? Its notes are kept in the main notebook.`))return;
    notes.filter(c=>c.folderId===folder).forEach(c=>{c.folderId='';D.setDoc(ref(c.id),{folderId:''},{merge:true}).catch(failed)});
    folders=folders.filter(x=>x!==here);D.deleteDoc(ref(here.id)).catch(failed);folder='';return toIndex();
   }
   const title=prompt('File name',here?.title||'')?.trim().slice(0,60);if(!title)return;
   const item=a==='new'?{id:'f'+Date.now(),created:Date.now(),folder:true,title}:{...here,title};
   folders=a==='new'?[...folders,item]:folders.map(x=>x.id===item.id?item:x);
   D.setDoc(ref(item.id),item).catch(failed);fill();
  };
  draw=fill;fill();
 }

 const page=c=>{
  const el=document.createElement('article');el.className='page';
  el.innerHTML=`<span class="eyebrow">Note ${number(c)} of ${siblings(c).length}</span><h1>${esc(c.title||'Untitled')}</h1><p class="nb-date">${written(c)} · ${length(c.html)}</p><div>${c.image?`<img class="nb-pic" referrerpolicy="no-referrer" src="${esc(c.image)}" alt="Picture for ${esc(c.title)}">`:''}<div class="nb-body">${clean(c.html)}</div></div>`;
  const tags=tagPage(el.querySelector('.nb-body'),list);
  const all=[...new Map([...unique(matches(c.title,list)),...tags].map(t=>[t.key,t])).values()];
  if(all.length)el.insertAdjacentHTML('beforeend',`<div class="nb-tagged"><small>Tagged in this note</small><div class="nb-chips">${all.map(t=>`<button type="button" data-tag="${esc(t.go)}">${esc(t.label)}</button>`).join('')}</div></div>`);
  return el;
 };

 // Prints only the note; the browser's print box can also save it as a PDF.
 const print=c=>{
  const sheet=document.createElement('div');sheet.className='nb-print';sheet.append(page(c));
  const done=()=>{sheet.remove();document.body.classList.remove('nb-printing');removeEventListener('afterprint',done)};
  document.querySelector('.nb-print')?.remove();document.body.append(sheet);document.body.classList.add('nb-printing');
  addEventListener('afterprint',done);window.print();
 };

 function read(id){
  flush();const c=byId(id);if(!c)return toIndex();
  screen='read';openId=id;app.scrollTop=0;
  box.innerHTML=`<div class="nb-bar"><button data-a="index">← Index</button><button class="primary" data-a="edit">Edit</button><button data-a="pin"></button><button data-a="print">Print / PDF</button><button data-a="del">Delete</button><span class="nb-gap"></span><button data-a="prev">‹ Previous</button><button data-a="next">Next ›</button></div><div class="nb-files"></div><div class="book"></div>`;
  const book=$('.book');book.append(page(c));
  let current=c,finish=null;
  const strip=()=>wireFiles($('.nb-files'),current,()=>{});
  const mark=()=>{$('[data-a=pin]').textContent=current.pinned?'★ Pinned':'☆ Pin';$('[data-a=prev]').disabled=number(current)===1;$('[data-a=next]').disabled=number(current)===siblings(current).length};
  const turn=step=>{
   finish?.();
   const to=siblings(current)[number(current)-1+step];if(!to)return;
   const old=book.querySelector(':scope>.page'),el=page(to),fwd=step>0;current=to;openId=to.id;closeFile();strip();mark();book.append(el);
   if(matchMedia('(prefers-reduced-motion:reduce)').matches)return old.remove();
   finish=curl(book,fwd?old:el,fwd,()=>{old.remove();finish=null});
  };
  mark();strip();
  box.querySelector('.nb-bar').onclick=e=>{
   const a=e.target.closest('button')?.dataset.a;if(!a)return;
   if(a==='index')toIndex();
   if(a==='edit')edit(current);
   if(a==='pin'){
    const pinned=!current.pinned;current={...current,pinned};notes=notes.map(x=>x.id===current.id?current:x);
    D.setDoc(ref(current.id),{pinned},{merge:true}).catch(failed);mark();toast(pinned?'Pinned to the top of your notes.':'Unpinned.');
   }
   if(a==='print')print(current);
   if(a==='prev')turn(-1);
   if(a==='next')turn(1);
   if(a==='del'&&confirm(`Delete the note “${current.title||'Untitled'}”?`)){
    (current.files||[]).forEach(f=>remove(fileCtx,f));
    D.deleteDoc(ref(current.id)).catch(failed);notes=notes.filter(x=>x.id!==current.id);toast('Note deleted.');toIndex();
   }
  };
  book.onclick=e=>{const t=e.target.closest('[data-tag]');if(t)jump(t.dataset.tag)};
  let x0,y0;book.ontouchstart=e=>{x0=e.touches[0].clientX;y0=e.touches[0].clientY};
  book.ontouchend=e=>{const dx=e.changedTouches[0].clientX-x0,dy=e.changedTouches[0].clientY-y0;if(Math.abs(dx)>70&&Math.abs(dx)>Math.abs(dy)*1.8)turn(dx<0?1:-1)};
  // Data arriving from another device redraws the open page
  draw=()=>{const now=byId(openId);if(now&&JSON.stringify(now)!==JSON.stringify(current)){current=now;book.replaceChildren(page(now));strip();mark()}};
 }

 function edit(note,isNew){
  screen='edit';openId=note.id;app.scrollTop=0;draw=()=>{};
  const c={...note};
  box.innerHTML=`<div class="nb-bar"><button data-a="done" class="primary">✓ Done</button><button data-a="index">← Index</button><label>File <select class="nb-move"><option value="">No file</option>${folders.map(f=>`<option value="${f.id}"${f.id===c.folderId?' selected':''}>${esc(f.title)}</option>`).join('')}</select></label><span class="nb-status" role="status">${isNew?'Saves as you type':'Saved'}</span></div>
  <div class="nb-tools" role="toolbar" aria-label="Formatting">${TOOLS.map(t=>t?`<button type="button" data-cmd="${t[0]}" title="${t[2]}" aria-label="${t[2]}"${t[3]?` class="sw" style="${t[3]}"`:''}>${t[1]}</button>`:'<i class="sep"></i>').join('')}</div>
  <article class="page"><input class="field nb-title" maxlength="200" placeholder="Note title" aria-label="Note title" value="${esc(c.title)}">
  <div class="nb-photo"></div><div class="nb-files"></div><div class="nb-body nb-edit" contenteditable="true" role="textbox" aria-multiline="true" aria-label="Note text" data-hint="Start writing… for example about IRDAI, DRDO or the Kumbh Mela."></div>
  <div class="nb-tagged"><small>Tags found as you write</small><div class="nb-chips"></div></div></article>`;
  const title=$('.nb-title'),body=$('.nb-edit'),photo=$('.nb-photo'),status=$('.nb-status'),tools=$('.nb-tools');
  body.innerHTML=clean(c.html);
  let timer=0,dirty=false,created=!isNew,tagTimer=0,warned=false;

  const write=fields=>{
   c.updated=Date.now();c.files=byId(c.id)?.files||c.files;
   const data={id:c.id,title:c.title,html:c.html,created:c.created,updated:c.updated,folderId:c.folderId||'',...fields};
   if(!created)data.image=c.image;
   created=true;
   const k=notes?.findIndex(x=>x.id===c.id);
   if(notes)k<0?sorted(notes).push({...c}):notes[k]={...c};
   D.setDoc(ref(c.id),data,{merge:true}).catch(failed);
  };
  const save=()=>{
   clearTimeout(timer);if(!dirty)return;
   c.title=title.value.trim();c.html=clean(body.innerHTML);
   if(!created&&!c.title&&!textOf(c.html)&&!c.image)return;
   if(c.html.length>400000){if(!warned){warned=true;toast('This note is too long to save. Move some of it to a new note.')}status.textContent='Not saved: too long';return}
   dirty=false;write();status.textContent='Saved';
  };
  flush=save;
  $('.nb-move').onchange=e=>{c.folderId=folder=e.target.value;c.title=title.value.trim();c.html=clean(body.innerHTML);write();status.textContent='Saved'};
  const tags=()=>{
   const all=unique(matches(title.value+' . '+textOf(body.innerHTML),list));
   $('.nb-tagged .nb-chips').innerHTML=all.map(t=>`<span>${esc(t.label)}</span>`).join('')||'<span>None yet</span>';
  };
  const changed=()=>{dirty=true;status.textContent='Saving…';clearTimeout(timer);timer=setTimeout(save,900);clearTimeout(tagTimer);tagTimer=setTimeout(tags,500)};
  title.oninput=body.oninput=changed;
  title.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();body.focus()}};

  // Only the picture's web address is saved, so it takes almost no database space
  const picture=()=>{
   photo.innerHTML=`${c.image?`<img referrerpolicy="no-referrer" src="${esc(c.image)}" alt="Chapter picture">`:''}<input class="field" type="url" placeholder="Paste a picture link (https://…)" aria-label="Picture link">${c.image?'<button type="button" class="quiet" data-p="remove">Remove picture</button>':''}`;
  };
  const setImage=url=>{c.image=url;c.title=title.value.trim();c.html=clean(body.innerHTML);write({image:url});picture();status.textContent='Saved'};
  let fetching=false;
  const addLink=async()=>{
   const link=photo.querySelector('input')?.value.trim();
   if(!link||fetching)return;
   if(!/^https?:\/\/\S+$/i.test(link))return toast('Paste a link that starts with https://');
   fetching=true;status.textContent='Fetching picture…';
   try{
    const url=await pictureAddress(link);
    if(url.length>2000)throw Error('That link is too long.');
    await new Promise((ok,no)=>{const test=new Image();test.referrerPolicy='no-referrer';test.onload=ok;test.onerror=()=>no(Error('No picture at that link. Right-click the picture and choose “Copy image address”.'));test.src=url});
    if(box.contains(photo))setImage(url);
   }catch(e){
    console.info(e);status.textContent='Picture not added';
    toast(navigator.onLine?e.message:'Connect to the internet, then paste the link again.');
   }
   fetching=false;
  };
  // Pasting is enough: the picture is fetched straight away
  photo.onpaste=()=>setTimeout(addLink);
  photo.onchange=addLink;
  photo.onclick=e=>{if(e.target.closest('[data-p="remove"]'))setImage('')};
  photo.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();addLink()}};
  picture();tags();
  wireFiles($('.nb-files'),c,()=>{c.title=title.value.trim();c.html=clean(body.innerHTML);clearTimeout(timer);dirty=false;write();status.textContent='Saved'});

  const run=(cmd,value)=>{body.focus();document.execCommand('styleWithCSS',false,true);document.execCommand(cmd,false,value)};
  document.execCommand('defaultParagraphSeparator',false,'div');
  // Keeps the selected words selected while a button is pressed
  tools.onmousedown=e=>e.preventDefault();
  tools.onclick=e=>{
   const b=e.target.closest('[data-cmd]');if(!b)return;
   const [cmd,value]=b.dataset.cmd.split(':');
   if(!body.contains(getSelection().anchorNode))body.focus();
   if(cmd==='table')run('insertHTML',`<table><tbody>${'<tr><td><br></td><td><br></td><td><br></td></tr>'.repeat(3)}</tbody></table><div><br></div>`);
   // With nothing selected the browser ignores "transparent", so white ends the highlight for what is typed next
   else if(value==='transparent'&&getSelection().isCollapsed)run(cmd,'#ffffff');
   else run(cmd,cmd==='formatBlock'?`<${value}>`:value);
   changed();states();
  };
  const states=()=>{
   if(!body.isConnected)return document.removeEventListener('selectionchange',states);
   for(const cmd of ['bold','italic','underline','strikeThrough','insertUnorderedList','insertOrderedList'])tools.querySelector(`[data-cmd="${cmd}"]`).classList.toggle('on',body.contains(getSelection().anchorNode)&&document.queryCommandState(cmd));
  };
  document.addEventListener('selectionchange',states);
  body.onkeydown=e=>{if(e.key==='Tab'){e.preventDefault();run(e.shiftKey?'outdent':'indent');changed()}};
  // Pasted web pages keep their structure but not their fonts and colours. Picture files are not stored.
  body.onpaste=e=>{
   const data=e.clipboardData,file=[...data.items].find(x=>x.type.startsWith('image/'))?.getAsFile();
   const html=data.getData('text/html'),text=data.getData('text/plain');
   e.preventDefault();
   if(file&&!text)return toast('Paste the picture’s link in the box above instead.');
   if(html)run('insertHTML',clean(html,false));else run('insertText',text);
   changed();
  };
  body.ondrop=e=>{e.preventDefault();const file=e.dataTransfer.files?.[0];if(file)toast('Use a picture link instead.')};

  box.querySelector('.nb-bar').onclick=e=>{
   const a=e.target.closest('button')?.dataset.a;if(!a)return;
   save();
   if(a==='index'||!created)toIndex();else read(c.id);
  };
  if(isNew)title.focus();
 }

 if(!listening){
  listening=true;
  D.onSnapshot(col(),s=>{notes=sorted(s.docs.map(d=>d.data()).filter(d=>d.id&&d.created));folders=notes.filter(d=>d.folder);notes=notes.filter(d=>!d.folder);draw()},e=>{listening=false;notes=[];failed(e);draw()});
 }
 // After following a tag, Back returns to the note you were reading
 const offline=e=>{if(e.target.tagName==='IMG')e.target.alt='Picture will show when you are online'};
 box.addEventListener('error',offline,true);
 const retry=()=>box.querySelectorAll('img').forEach(i=>{if(!i.naturalWidth)i.src=i.getAttribute('src')});
 addEventListener('online',retry);
 let resume=ctx.open||openId;
 index();
 const reopen=()=>{const c=resume&&box.isConnected&&byId(resume);if(c){resume=null;folder=inFolder(c);enter();read(c.id)}};
 queueMicrotask(reopen);
 if(resume&&!byId(resume)){const first=draw;draw=()=>{first();reopen()}}
 return ()=>{flush();closeFile();removeEventListener('online',retry);flush=()=>{};draw=()=>{};openId=null};
}
