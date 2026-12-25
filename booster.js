// Static Booster: current Chief Ministers and Governors, read from Wikipedia and rechecked daily.
const KEY='booster-v2',DAY=864e5;
const STATES='Andhra Pradesh,Arunachal Pradesh,Assam,Bihar,Chhattisgarh,Goa,Gujarat,Haryana,Himachal Pradesh,Jharkhand,Karnataka,Kerala,Madhya Pradesh,Maharashtra,Manipur,Meghalaya,Mizoram,Nagaland,Odisha,Punjab,Rajasthan,Sikkim,Tamil Nadu,Telangana,Tripura,Uttar Pradesh,Uttarakhand,West Bengal,Delhi,Jammu and Kashmir,Puducherry'.split(',');
const PAGES={cm:'List of current Indian chief ministers',gov:'List of current Indian governors'};
const clean=el=>{const c=el.cloneNode(true);c.querySelectorAll('sup,style,.sortkey,[style*="display:none"]').forEach(x=>x.remove());return c.textContent.replace(/\[[^\]]*\]|[†‡*]/g,'').replace(/\s+/g,' ').trim()};
function grid(table){
 const g=[];
 [...table.rows].forEach((tr,r)=>{g[r]??=[];let c=0;for(const cell of tr.cells){while(g[r][c]!==undefined)c++;const v={t:clean(cell),img:cell.querySelector('img[width]:not([width="1"])')?.getAttribute('src'),link:cell.querySelector('a[title]')?.title};for(let y=0;y<cell.rowSpan;y++){g[r+y]??=[];for(let x=0;x<cell.colSpan;x++)g[r+y][c+x]=v}c+=cell.colSpan}});
 return g;
}
async function readList(page){
 const q=new URLSearchParams({action:'parse',page,prop:'text',redirects:'1',format:'json',formatversion:'2',origin:'*'});
 const data=await (await fetch('https://en.wikipedia.org/w/api.php?'+q,{signal:AbortSignal.timeout(20000),cache:'no-store'})).json();
 const doc=new DOMParser().parseFromString(data.parse.text,'text/html'),out={};
 for(const table of doc.querySelectorAll('table.wikitable')){
  const g=grid(table),h=g.findIndex(r=>r&&Array.from(r).some(c=>/^name/i.test(c?.t))&&Array.from(r).some(c=>/state|territor/i.test(c?.t)));
  if(h<0)continue;
  const cols=re=>Array.from(g[h]).flatMap((c,i)=>re.test(c?.t||'')?[i]:[]),state=cols(/state|territor/i)[0],names=cols(/^name/i),since=cols(/took office|assumed|term start/i)[0],party=cols(/^party/i),photo=cols(/portrait|image|photo/i);
  for(const row of g.slice(h+1)){
   const place=row?.[state]?.t||'',s=STATES.find(x=>place.replace('&','and').startsWith(x)),cell=names.map(i=>row?.[i]).find(c=>c?.t);
   if(!s||!cell||cell.t===place||out[s])continue;
   const img=[...photo,...names].map(i=>row[i]?.img).find(Boolean);
   out[s]={name:cell.t,link:cell.link,since:(row[since]?.t||'').split('(')[0].trim(),party:party.map(i=>row[i]?.t).find(Boolean)||'',img:img?new URL(img,'https://en.wikipedia.org').href:''};
  }
 }
 if(Object.keys(out).length<25)throw Error('List layout not recognised');
 return out;
}
const load=()=>{try{return JSON.parse(localStorage.getItem(KEY))}catch{return null}};
async function addPhotos(list){
 const need=Object.values(list).filter(p=>!p.img&&p.link);
 if(!need.length)return;
 const q=new URLSearchParams({action:'query',titles:need.map(p=>p.link).join('|'),redirects:'1',prop:'pageimages',piprop:'thumbnail',pithumbsize:'160',pilimit:'50',format:'json',formatversion:'2',origin:'*'});
 try{
  const {query}=await (await fetch('https://en.wikipedia.org/w/api.php?'+q,{signal:AbortSignal.timeout(15000)})).json();
  for(const p of need){const title=query.redirects?.find(r=>r.from===p.link)?.to||p.link;p.img=query.pages.find(x=>x.title===title)?.thumbnail?.source||''}
 }catch(e){console.error(e)}
}
async function refresh(){
 const old=load(),[cm,gov]=await Promise.all([readList(PAGES.cm),readList(PAGES.gov)]),now=Date.now();
 await Promise.all([addPhotos(cm),addPhotos(gov)]);
 for(const [fresh,prev] of [[cm,old?.cm],[gov,old?.gov]])for(const s in fresh){
  const p=prev?.[s];if(p)fresh[s].changed=p.name!==fresh[s].name?now:p.changed;
 }
 const next={cm,gov,checked:now};try{localStorage.setItem(KEY,JSON.stringify(next))}catch{}
 return next;
}
export function boosterView(app,esc){
 app.innerHTML=`<div class="booster"><h1>Static Booster</h1><p id="b-status" role="status"></p><div class="b-tabs"><button data-t="cm" class="on">Chief Ministers</button><button data-t="gov">Governors</button></div><div class="month-bar"><input id="b-find" class="field" placeholder="Search a state or name"><button id="b-check">Check now</button></div><ul id="b-list" class="b-list"></ul></div>`;
 const box=app.querySelector('.booster'),$=s=>box.querySelector(s);
 let data=load(),tab='cm';
 const status=note=>$('#b-status').textContent=(data?`Last checked ${new Date(data.checked).toLocaleString('en-IN')}. Source: Wikipedia.`:'')+(note?' '+note:'');
 const draw=()=>{
  const term=$('#b-find').value.toLowerCase();
  $('#b-list').innerHTML=data?STATES.map(st=>[st,data[tab][st]]).filter(([st,p])=>p&&`${st} ${p.name} ${tab==='cm'?p.party:''}`.toLowerCase().includes(term)).map(([st,p])=>`<li><span class="b-face">${esc(p.name[0])}${p.img?`<img src="${esc(p.img)}" alt="" loading="lazy" onerror="this.remove()">`:''}</span><span class="b-who"><b>${esc(p.name)}</b><small>${st}${p.since?` · since ${esc(p.since)}`:''}</small></span>${p.changed&&Date.now()-p.changed<30*DAY?'<mark>New</mark>':''}${tab==='cm'&&p.party?`<span class="b-party">${esc(p.party)}</span>`:''}</li>`).join(''):'';
 };
 box.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{tab=b.dataset.t;box.querySelectorAll('[data-t]').forEach(x=>x.classList.toggle('on',x===b));draw()});
 const check=async()=>{
  status('Checking for changes…');
  try{data=await refresh();status();draw()}catch(e){console.error(e);status('Could not update now. Check your connection and try again.')}
 };
 $('#b-find').oninput=draw;$('#b-check').onclick=check;
 status();draw();
 if(!data||Date.now()-data.checked>DAY)check();
}
