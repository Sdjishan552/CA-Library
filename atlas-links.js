// Finds rivers, parks and dams named in a news topic.
import D from './atlas-info.js';
import {ALL} from './whoswho.js';
import {load} from './booster.js';
const COMMON=/^(Singh|Kumar|Yadav|Shah|Sharma|Gupta|Ram|Das|Patel|Reddy|Roy|Khan|Jain|Ali|Joshi|Mishra)$/;
const TITLE='PM|CM|President|Prime Minister|Chief Minister|Minister|Governor|Chairman|Chairperson|Justice|General|Admiral|Speaker|Secretary-General';
// Full name, the name without initials, or a title beside a distinctive surname
// Makes a name safe to search for, whatever brackets or symbols it contains
const safe=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');
function named(text,name){
 if(!name||/^vacant/i.test(name))return false;
 const plain=name.replace(/\b[A-Z]\.\s*/g,'').trim(),last=plain.split(' ').pop();
 const forms=[safe(name)];if(plain.includes(' '))forms.push(safe(plain));
 if(!COMMON.test(last))forms.push(`(?:${TITLE})\\s+${safe(last)}`);
 return forms.some(f=>new RegExp(`\\b${f}(?![\\w])`,'i').test(text));
}
function people(text){
 const d=load(),list=[...ALL.map(p=>[p.name,p.post]),...[['cm','Chief Minister'],['gov','Governor']].flatMap(([t,role])=>Object.entries(d[t]).map(([st,p])=>[p.name,`${role}, ${st}`]))];
 return [...new Map(list.filter(([n])=>named(text,n))).entries()].slice(0,6);
}
const ALIAS={Ganga:'Ganges',Kaveri:'Cauvery',Satluj:'Sutlej','Bhagirathi-Hooghly':'Hooghly',Tapi:'Tapti'};
// Names that are also common words or people's names need the word "river", "park" and so on beside them
const RISKY=/^(Son|Ken|Ravi|Ajay|Mahi|Banas|Bhima|Krishna|Desert|Manas|Panna|Indravati|Mahananda|Rajaji|Sanjay Gandhi|Nanda Devi|Satpura)$/;
const hit=(text,name,extra)=>new RegExp(RISKY.test(name)?`\\b${name}\\s+(?:${extra})|\\briver\\s+${name}\\b`:`\\b${name.replace(/[()]/g,'\\$&')}(?![\\w])`,'i').test(text);
export function atlasLinks(item){
 const text=[item.title,...(item.points||[]),...(item.extraPoints||[])].join(' . '),out=new Map();
 for(const m of ['in','wb']){
  const set=m==='wb'?D.wb:D.in_;
  set.r.forEach((r,i)=>{const n=r.n.replace(/ \(.*\)/,'');if([n,ALIAS[n]].some(x=>x&&hit(text,x,'river')))if(!out.has(n))out.set(n,{m,t:'r',i,n:n+' river'})});
  set.p.forEach((p,i)=>{if(p[1]!=='CONF'&&hit(text,p[0],'National|Sanctuary|Tiger|Park')&&!out.has(p[0]+p[1]))out.set(p[0]+p[1],{m,t:'p',i,n:p[0]})});
 }
 return [...out.values()].slice(0,6);
}
const chip=(data,label)=>`<button type="button" class="secondary" data-atlas="${data}">${label}</button>`;
export const atlasChips=item=>{const l=atlasLinks(item),who=people([item.title,...(item.points||[]),...(item.extraPoints||[])].join(' . '));return l.length||who.length?`<div class="atlas-links" style="display:flex;flex-wrap:wrap;gap:8px;margin:14px 0"><small>Locate:</small>${l.map(a=>chip(`${a.m},${a.t},${a.i}`,'📍 '+a.n)).join('')}${who.map(([n,post])=>chip(`who,${n}`,`👤 ${n}, ${post}`)).join('')}</div>`:''};
