// Home dashboard: stats, calendar with topic counts, latest headlines, revision and leader updates.
import {latestChanges} from './booster.js';
let shown='';
const MONTH=d=>new Date(d+'-01T12:00').toLocaleDateString('en-IN',{month:'long',year:'numeric'});
const short=d=>new Date(d+'T12:00').toLocaleDateString('en-IN',{weekday:'short',day:'numeric',month:'short'});
const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;

export function homeView(app,days,{esc,read,go,sync}){
 document.body.classList.add('home-screen');
 const now=new Date(),today=iso(now),hour=now.getHours(),latest=days[days.length-1];
 const all=days.flatMap(d=>d.items.map((x,i)=>({d,x,i})));
 const saved=all.filter(t=>t.x.bookmarked);
 // Keep this panel focused on the current day; older editions remain available
 // from the calendar and the daily book reader.
 const todaysEdition=days.find(d=>d.date===today);
 const bare=x=>![...(x.points||[]),...(x.extraPoints||[])].some(p=>String(p).trim());
 const row=(t,label)=>`<button class="line${bare(t.x)?' bare':''}" data-open="${t.d.date}" data-topic="${t.i+1}"><span>${label}</span>${esc(t.x.title)}${bare(t.x)?' <em class="bare-tag">Headline only</em>':''}</button>`;
 app.innerHTML=`<div class="dash">
 <header class="d-head"><div><h1>Good ${hour<12?'morning':hour<17?'afternoon':'evening'}</h1><p>${now.toLocaleDateString('en-IN',{weekday:'long',day:'numeric',month:'long',year:'numeric'})}</p></div>
  <div class="d-actions">${latest?'<button class="primary" id="h-latest">Read latest edition</button>':''}<button data-go="add">Add PDF</button><button id="h-sync">Sync</button></div></header>
 <section class="d-stats">
  <button data-go="search"><strong>${days.length}</strong>Study days</button>
  <button data-go="search"><strong>${all.length}</strong>Topics</button>
  <button data-go="saved"><strong>${saved.length}</strong>Saved</button>
  <button data-go="test"><strong>10</strong>Question test</button>
  <button data-go="booster"><strong>👥</strong>Key people</button>
  <button data-go="random"><strong>🔀</strong>Random revision</button>
  <button data-go="rivers"><strong>🌊</strong>Rivers of India</button>
  <button data-go="bengal"><strong>🐅</strong>Rivers of West Bengal</button>
 </section>
 <section class="panel d-cal"><div class="p-head"><h2 id="c-title"></h2><span><button id="c-prev" aria-label="Previous month">‹</button><button id="c-next" aria-label="Next month">›</button></span></div>
  <div class="cal-week">${'Mon,Tue,Wed,Thu,Fri,Sat,Sun'.split(',').map(x=>`<span>${x}</span>`).join('')}</div><div class="cal-grid"></div><p class="cal-note"></p></section>
 <section class="panel d-news"><div class="p-head"><h2>Today’s headlines</h2><small>${todaysEdition?short(todaysEdition.date):'Today'}</small></div><div class="p-scroll">${todaysEdition?.items.length?todaysEdition.items.map((x,i)=>row({d:todaysEdition,x,i},i+1)).join(''):'<p class="none">No current affairs edition has been added for today yet.</p>'}</div></section>
 <section class="panel d-lead"><div class="p-head"><h2>Newest CMs and Governors</h2><button data-go="booster">See all</button></div><div class="p-scroll">${latestChanges(5).map(p=>`<button class="line" data-go="booster"><span>${esc(p.st)} · ${p.role}</span>${esc(p.name)}<small>since ${esc(p.since)}</small></button>`).join('')}</div></section>
 </div>`;
 const q=s=>app.querySelector(s);
 if(!shown)shown=(latest?.date||today).slice(0,7);
 const count=Object.fromEntries(days.map(d=>[d.date,d.items.length]));
 const calendar=()=>{
  const [y,m]=shown.split('-').map(Number),blank=(new Date(y,m-1,1).getDay()+6)%7,length=new Date(y,m,0).getDate();
  q('#c-title').textContent=MONTH(shown);
  let cells='<i></i>'.repeat(blank),total=0,editions=0;
  for(let n=1;n<=length;n++){
   const date=`${shown}-${String(n).padStart(2,'0')}`,c=count[date];
   if(c){total+=c;editions++}
   cells+=`<button class="cal-day${c?' has':''}${date===today?' today':''}" ${c?`data-open="${date}"`:'disabled'} aria-label="${short(date)}${c?`, ${c} topics`:''}"><b>${n}</b>${c?`<span>${c}<em> topics</em></span>`:''}</button>`;
  }
  q('.cal-grid').innerHTML=cells;
  q('.cal-note').textContent=editions?`${editions} ${editions===1?'edition':'editions'} and ${total} topics this month. Tap a date to read.`:'No editions in this month.';
 };
 const move=k=>{const [y,m]=shown.split('-').map(Number);shown=iso(new Date(y,m-1+k,1)).slice(0,7);calendar()};
 calendar();
 q('#c-prev').onclick=()=>move(-1);q('#c-next').onclick=()=>move(1);
 q('#h-sync').onclick=()=>sync(true);
 q('#h-latest')?.addEventListener('click',()=>read(latest));
 q('.dash').onclick=e=>{
  const g=e.target.closest('[data-go]');if(g)return go(g.dataset.go);
  const o=e.target.closest('[data-open]');if(o){const d=days.find(x=>x.date===o.dataset.open);if(d)read(d,+o.dataset.topic||0)}
 };
}
