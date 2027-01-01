// PDF reading: turns a daily current-affairs PDF into topics. Keeps English text only.
const MONTHS='jan feb mar apr may jun jul aug sep oct nov dec'.split(' ');
const iso=(y,m,d)=>{
 const date=new Date(Date.UTC(+y,m-1,+d));
 return date.getUTCMonth()===m-1&&date.getUTCDate()===+d?date.toISOString().slice(0,10):'';
};
// Understands "5 January 2027", "5-Jan-2027", "2027-01-05" and "05.01.2027" (day first).
export function dateFromText(text){
 const s=String(text||'');
 let m=s.match(/(?:^|[^\d])(\d{1,2})(?:st|nd|rd|th)?[\s_-]+(Jan(?:uary)?|Feb(?:ruary)?|Mar(?:ch)?|Apr(?:il)?|May|June?|July?|Aug(?:ust)?|Sep(?:t(?:ember)?)?|Oct(?:ober)?|Nov(?:ember)?|Dec(?:ember)?),?[\s_-]+(20\d{2})(?!\d)/i);
 if(m)return iso(m[3],MONTHS.indexOf(m[2].slice(0,3).toLowerCase())+1,m[1]);
 if(m=s.match(/(?:^|[^\d])(20\d{2})[-_.](\d{2})[-_.](\d{2})(?!\d)/))return iso(m[1],+m[2],m[3]);
 if(m=s.match(/(?:^|[^\d])(\d{1,2})[-_.](\d{1,2})[-_.](20\d{2})(?!\d)/))return iso(m[3],+m[2],m[1]);
 return '';
}

// Joins the pieces of one printed line. A space is added only where there is a visible gap,
// so a word stored in two pieces is not broken apart.
export function joinRow(pieces){
 let text='',end=null;
 for(const t of [...pieces].sort((a,b)=>a.transform[4]-b.transform[4])){
  const x=t.transform[4],size=Math.abs(t.transform[3])||10;
  if(end!==null&&x-end>size*.15)text+=' ';
  text+=t.str;end=x+(t.width||0);
 }
 return text.replace(/\s+/g,' ').trim();
}

// These PDFs place the English and Hindi copy on the same line: keep the English prefix.
const english=raw=>String(raw||'').replace(/[\u0900-\u097F].*$/u,'').replace(/\(cid:\d+\)/gi,'').replace(/[\u200b-\u200f\ufeff]/g,'').replace(/\s+/g,' ').replace(/[\s|/]+$/,'').trim();

const examLine=raw=>{
 let line=english(raw).replace(/LIVE CURRENT AFFAIRS BY.*?(?=LIVE AT|$)/gi,' ').replace(/LIVE AT\s+\d{1,2}:\d{2}(?:\s*[AP]M)?/gi,' ');
 // Capitals only: "Right to live" must not be cut.
 line=line.replace(/\bLIVE\b.*$/,'');
 line=line.replace(/\bRevision\s*\/\s*/gi,' ').replace(/\b(\d{1,3})(?:\s+\1){1,5}\b/g,' ').replace(/\s+/g,' ').trim();
 line=line.replace(/(?:\s+\d{1,3}){2,}\s*$/,'').trim();
 if(!line||/^(?:\d{1,3}\s*)+$/.test(line)||/^(?:Important Days|Economy & Banking News|Revision)\s*\/?$/i.test(line))return '';
 return line;
};

const words=s=>new Set(String(s).toLowerCase().match(/[a-z0-9]{4,}/g)||[]);

export function examTopics(lines,pages=[],linePages=[]){
 const headlines=[];let inGlance=false,current=-1;
 for(const raw of lines){
  const line=examLine(raw);if(/TODAY['’]S NEWS AT A GLANCE/i.test(line)){inGlance=true;continue}
  if(!inGlance)continue;
  const m=line.match(/^(\d{1,2})[.)]\s*(.+)$/);
  if(m&&+m[1]===headlines.length+1&&headlines.length<30){headlines.push(m[2]);current=headlines.length-1;continue}
  if(headlines.length&&/^(?:Important Points|Key Points)/i.test(line))break;
  if(current>=0&&line&&!/^\d{1,2}$/.test(line)&&!/^Q\./i.test(line))headlines[current]+=' '+line;
 }
 const groups=[],groupPages=[];
 for(let i=0;i<lines.length;i++){
  if(!/Key Points for Exams\s*:/i.test(examLine(lines[i])))continue;
  const points=[];let open=false;
  for(let j=i+1;j<lines.length&&j<i+35;j++){
   const raw=String(lines[j]||''),line=examLine(raw);
   if(/Key Points for Exams\s*:/i.test(line))break;
   if(/(?:^|\s)(?:Q\.|Question\b)/i.test(line)||/^Important Points\s*:/i.test(line))break;
   if(!line||/^[A-D][.)]/.test(line))continue;
   const field=line.match(/^([^:]{2,65}):\s*(.+)$/),bullet=line.match(/^[•●▪◦‣-]\s*(.{3,})$/);
   if(bullet){points.push(bullet[1].trim());open=true}
   else if(field){points.push(`${field[1].trim()}: ${field[2].trim()}`);open=true}
   else if(open&&/^[a-z(]/.test(line))points[points.length-1]+=' '+line; // wrapped line
   else open=false;
  }
  const unique=[...new Set(points.map(p=>p.replace(/\s+/g,' ').trim()))];
  if(unique.length){groups.push(unique);groupPages.push(linePages[i]??-1)}
 }
 const pageTitle=pageIndex=>{
  for(let p=pageIndex-1;p>=0;p--){
   const raw=pages[p]||[],joined=raw.join(' ');
   if(/(?:Important|Key) Points|\bQ\.|\b[A-D][.)]\s|LIVE CURRENT AFFAIRS|TODAY['’]S NEWS/i.test(joined))continue;
   const candidates=raw.map(examLine).filter(line=>line.length>3&&line.length<150&&!/^[\d\s.,/()-]+$/.test(line)&&!/:\s/.test(line)&&!/^\d{1,2}\s+(?:January|February|March|April|May|June|July|August|September|October|November|December)/i.test(line));
   if(candidates.length&&candidates.length<=5)return candidates.join(' ').replace(/\s+/g,' ').trim();
  }
  return '';
 };
 // When a topic has no key points the two lists differ in length, so match headlines by their words.
 const headline=(points,i)=>{
  if(headlines.length===groups.length)return headlines[i];
  const own=words(pageTitle(groupPages[i])+' '+points.join(' '));
  let best='',score=1;
  for(const h of headlines){const n=[...words(h)].filter(w=>own.has(w)).length;if(n>score){best=h;score=n}}
  return best;
 };
 return groups.map((points,i)=>({title:(headline(points,i)||pageTitle(groupPages[i])||`Current affairs topic ${i+1}`).replace(/\s+/g,' ').trim(),points}));
}

const BULLET=/^(?:[•●▪◦‣■□◆◇➢➤►▶✔✓❖»\uf0b7\uf0a7\uf0d8*]|[-–—](?=\s))\s*/;
const FIELD=/^[A-Z][^:]{1,40}:\s+\S/;

// Page headers and footers: the same text at the top or bottom of most pages.
function runningLines(pages){
 if(pages.length<3)return new Set();
 const seen=new Map(),key=l=>l.replace(/\d+/g,'#');
 for(const page of pages)for(const k of new Set([...page.slice(0,2),...page.slice(-2)].map(key)))seen.set(k,(seen.get(k)||0)+1);
 return new Set([...seen].filter(([k,n])=>n>=Math.ceil(pages.length*.6)&&!/^#[.)]?\s/.test(k)&&!BULLET.test(k)).map(([k])=>k));
}

// Numbered headlines (1, 2, 3 …) with their points underneath.
export function outlineTopics(pages){
 const clean=pages.map(page=>page.map(english).filter(Boolean)),running=runningLines(clean);
 const items=[];let cur,punctuated=false;
 for(const page of clean)for(const l of page){
  if(running.has(l.replace(/\d+/g,'#'))||/^(?:page\s*)?\d{1,3}(?:\s*(?:of|\/)\s*\d{1,3})?$/i.test(l))continue;
  if(/SHUCHITA|SHUSHMITA|Short Notes|Based on the supplied|Exam-focused|^English\s*\+/i.test(l)||/^\d{1,2}\s+(?:JAN|FEB|MAR|APR|MAY|JUN|JUL|AUG|SEP|OCT|NOV|DEC)[A-Z]*\s+20\d{2}\b.{0,30}$/i.test(l))continue;
  const h=l.match(/^0?(\d{1,2})([.)])?\s+(.+)$/);
  // "2 lakh crore …" at the start of a line is not headline number 2.
  if(h&&+h[1]===items.length+1&&(h[2]||(!punctuated&&!/^[a-z]/.test(h[3])))){
   if(!items.length)punctuated=!!h[2];
   items.push(cur={title:h[3].trim(),points:[],bulleted:false});continue;
  }
  if(!cur)continue;
  const n=cur.points.length;
  if(BULLET.test(l)){cur.points.push(l.replace(BULLET,''));cur.bulleted=true}
  else if(n){
   const last=cur.points[n-1];
   if(!cur.bulleted&&(FIELD.test(l)||(/[.!?]$/.test(last)&&/^[A-Z]/.test(l))))cur.points.push(l);
   else cur.points[n-1]+=' '+l;
  }else if(FIELD.test(l)||(/[.!?]$/.test(cur.title)&&!/^[a-z]/.test(l)))cur.points.push(l);
  else cur.title+=' '+l;
 }
 const tidy=s=>s.replace(/\s+/g,' ').trim();
 return items.map(x=>({title:tidy(x.title),points:x.points.map(tidy).filter(Boolean)}));
}

export function readTopics(pages,fileName=''){
 const lines=pages.flat(),linePages=pages.flatMap((p,i)=>p.map(()=>i)),all=lines.join(' ');
 const date=dateFromText(fileName)||dateFromText(all);
 if(/Key Points for Exams\s*:/i.test(all)){
  const items=examTopics(lines,pages,linePages);
  if(items.length)return {date,items,format:'exam-key-points'};
 }
 return {date,items:outlineTopics(pages)};
}

// lib is only passed by tests; the app loads PDF.js from the CDN.
export async function parse(file,lib){
 const P='https://cdn.jsdelivr.net/npm/pdfjs-dist@4.10.38/build/';
 const pdf=lib||await import(P+'pdf.min.mjs');
 if(!lib)pdf.GlobalWorkerOptions.workerSrc=P+'pdf.worker.min.mjs';
 const task=pdf.getDocument({data:new Uint8Array(await file.arrayBuffer())});
 try{
  const doc=await task.promise.catch(e=>{throw e.name==='PasswordException'?Error('This PDF is password protected. Save an unlocked copy and try again.'):e});
  const pages=[];
  for(let n=1;n<=doc.numPages;n++){
   const rows=[];
   for(const t of (await (await doc.getPage(n)).getTextContent()).items){
    if(!t.str.trim())continue;const y=t.transform[5];
    let r=rows.find(r=>Math.abs(r.y-y)<4);if(!r)rows.push(r={y,c:[]});r.c.push(t);
   }
   pages.push(rows.sort((a,b)=>b.y-a.y).map(r=>joinRow(r.c)));
  }
  if(!pages.flat().length)throw Error('This PDF is made of pictures (a scan), so it has no text to read. Use “Add current affairs” and paste screenshots of its pages.');
  return readTopics(pages,file.name);
 }finally{task.destroy()}
}
