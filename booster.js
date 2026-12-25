// Static Booster: current Chief Ministers and Governors, read from Wikipedia and rechecked daily.
const KEY='booster-v1',DAY=864e5;
const STATES='Andhra Pradesh,Arunachal Pradesh,Assam,Bihar,Chhattisgarh,Goa,Gujarat,Haryana,Himachal Pradesh,Jharkhand,Karnataka,Kerala,Madhya Pradesh,Maharashtra,Manipur,Meghalaya,Mizoram,Nagaland,Odisha,Punjab,Rajasthan,Sikkim,Tamil Nadu,Telangana,Tripura,Uttar Pradesh,Uttarakhand,West Bengal,Delhi,Jammu and Kashmir,Puducherry'.split(',');
const PAGES={cm:'List of current Indian chief ministers',gov:'List of current Indian governors'};
const clean=el=>{const c=el.cloneNode(true);c.querySelectorAll('sup,style,.sortkey,[style*="display:none"]').forEach(x=>x.remove());return c.textContent.replace(/\[[^\]]*\]|[†‡*]/g,'').replace(/\s+/g,' ').trim()};
function grid(table){
 const g=[];
 [...table.rows].forEach((tr,r)=>{g[r]??=[];let c=0;for(const cell of tr.cells){while(g[r][c]!==undefined)c++;const text=clean(cell);for(let y=0;y<cell.rowSpan;y++){g[r+y]??=[];for(let x=0;x<cell.colSpan;x++)g[r+y][c+x]=text}c+=cell.colSpan}});
 return g;
}
async function readList(page){
 const q=new URLSearchParams({action:'parse',page,prop:'text',redirects:'1',format:'json',formatversion:'2',origin:'*'});
 const data=await (await fetch('https://en.wikipedia.org/w/api.php?'+q,{signal:AbortSignal.timeout(20000),cache:'no-store'})).json();
 const doc=new DOMParser().parseFromString(data.parse.text,'text/html'),out={};
 for(const table of doc.querySelectorAll('table.wikitable')){
  const g=grid(table),h=g.findIndex(r=>r.some(c=>/^name/i.test(c))&&r.some(c=>/state|territor/i.test(c)));
  if(h<0)continue;
  const cols=re=>g[h].flatMap((c,i)=>re.test(c)?[i]:[]),state=cols(/state|territor/i)[0],names=cols(/^name/i),since=cols(/took office|assumed|term start/i)[0];
  for(const row of g.slice(h+1)){
   const s=STATES.find(x=>(row[state]||'').replace('&','and').startsWith(x)),name=names.map(i=>row[i]).find(Boolean);
   if(s&&name&&name!==row[state]&&!out[s])out[s]={name,since:(row[since]||'').split('(')[0].trim()};
  }
 }
 if(Object.keys(out).length<25)throw Error('List layout not recognised');
 return out;
}
const load=()=>{try{return JSON.parse(localStorage.getItem(KEY))}catch{return null}};
async function refresh(){
 const old=load(),[cm,gov]=await Promise.all([readList(PAGES.cm),readList(PAGES.gov)]),now=Date.now();
 for(const [fresh,prev] of [[cm,old?.cm],[gov,old?.gov]])for(const s in fresh){
  const p=prev?.[s];if(p)fresh[s].changed=p.name!==fresh[s].name?now:p.changed;
 }
 const next={cm,gov,checked:now};try{localStorage.setItem(KEY,JSON.stringify(next))}catch{}
 return next;
}
export function boosterView(app,esc){
 app.innerHTML=`<div class="booster"><h1>Static Booster</h1><p id="b-status" role="status"></p><div class="month-bar"><input id="b-find" class="field" placeholder="Search a state or name"><button id="b-check">Check now</button></div><div id="b-list" class="b-grid"></div></div>`;
 const box=app.querySelector('.booster'),$=s=>box.querySelector(s);
 let data=load();
 const status=note=>$('#b-status').textContent=(data?`Last checked ${new Date(data.checked).toLocaleString('en-IN')}. Source: Wikipedia.`:'')+(note?' '+note:'');
 const person=(label,p)=>`<p><small>${label}${p?.changed&&Date.now()-p.changed<30*DAY?' <mark>New</mark>':''}</small><b>${p?esc(p.name):'—'}</b>${p?.since?`<small>since ${esc(p.since)}</small>`:''}</p>`;
 const draw=()=>{
  const term=$('#b-find').value.toLowerCase();
  $('#b-list').innerHTML=data?STATES.filter(s=>`${s} ${data.cm[s]?.name} ${data.gov[s]?.name}`.toLowerCase().includes(term)).map(s=>`<article><h3>${s}</h3>${person('Chief Minister',data.cm[s])}${['Delhi','Jammu and Kashmir','Puducherry'].includes(s)?'<small>Has a Lieutenant Governor (not listed here)</small>':person('Governor',data.gov[s])}</article>`).join(''):'';
 };
 const check=async()=>{
  status('Checking for changes…');
  try{data=await refresh();status();draw()}catch(e){console.error(e);status('Could not update now. Check your connection and try again.')}
 };
 $('#b-find').oninput=draw;$('#b-check').onclick=check;
 status();draw();
 if(!data||Date.now()-data.checked>DAY)check();
}
