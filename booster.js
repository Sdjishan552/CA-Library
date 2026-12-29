import {whoView} from './whoswho.js';
// Static Booster: Chief Ministers and Governors. A saved list shows at once; Wikipedia is rechecked daily.
const KEY='booster-v3',DAY=864e5;
const STATES='Andhra Pradesh,Arunachal Pradesh,Assam,Bihar,Chhattisgarh,Goa,Gujarat,Haryana,Himachal Pradesh,Jharkhand,Karnataka,Kerala,Madhya Pradesh,Maharashtra,Manipur,Meghalaya,Mizoram,Nagaland,Odisha,Punjab,Rajasthan,Sikkim,Tamil Nadu,Telangana,Tripura,Uttar Pradesh,Uttarakhand,West Bengal,Delhi,Jammu and Kashmir,Puducherry'.split(',');
const UTS=['Delhi','Jammu and Kashmir','Puducherry'];
const PAGES={cm:'List of current Indian chief ministers',gov:'List of current Indian governors',lg:'List of current Indian lieutenant governors and administrators'};

// Saved list, as Wikipedia showed it on 14 December 2026. Live results replace it.
const SEED_DATE=Date.parse('2026-12-14T09:00:00+05:30');
const rows=t=>Object.fromEntries(t.trim().split('\n').map(l=>{const [s,name,since,party='']=l.split('|');return [s,{name,link:name,since,party,img:''}]}));
const SEED={cm:rows(`
Andhra Pradesh|N. Chandrababu Naidu|12 June 2024|Telugu Desam Party
Arunachal Pradesh|Pema Khandu|17 July 2016|Bharatiya Janata Party
Assam|Himanta Biswa Sarma|10 May 2021|Bharatiya Janata Party
Bihar|Samrat Choudhary|15 April 2026|Bharatiya Janata Party
Chhattisgarh|Vishnu Deo Sai|13 December 2023|Bharatiya Janata Party
Goa|Pramod Sawant|19 March 2019|Bharatiya Janata Party
Gujarat|Bhupendrabhai Patel|13 September 2021|Bharatiya Janata Party
Haryana|Nayab Singh Saini|12 March 2024|Bharatiya Janata Party
Himachal Pradesh|Sukhvinder Singh Sukhu|11 December 2022|Indian National Congress
Jharkhand|Hemant Soren|4 July 2024|Jharkhand Mukti Morcha
Karnataka|D. K. Shivakumar|3 June 2026|Indian National Congress
Kerala|V. D. Satheesan|18 May 2026|Indian National Congress
Madhya Pradesh|Mohan Yadav|13 December 2023|Bharatiya Janata Party
Maharashtra|Devendra Fadnavis|5 December 2024|Bharatiya Janata Party
Manipur|Yumnam Khemchand Singh|4 February 2026|Bharatiya Janata Party
Meghalaya|Conrad Sangma|6 March 2018|National People's Party
Mizoram|Lalduhoma|8 December 2023|Zoram People's Movement
Nagaland|Neiphiu Rio|8 March 2018|Naga People's Front
Odisha|Mohan Charan Majhi|12 June 2024|Bharatiya Janata Party
Punjab|Bhagwant Mann|16 March 2022|Aam Aadmi Party
Rajasthan|Bhajan Lal Sharma|15 December 2023|Bharatiya Janata Party
Sikkim|Prem Singh Tamang|27 May 2019|Sikkim Krantikari Morcha
Tamil Nadu|C. Joseph Vijay|10 May 2026|Tamilaga Vettri Kazhagam
Telangana|Revanth Reddy|7 December 2023|Indian National Congress
Tripura|Manik Saha|15 May 2022|Bharatiya Janata Party
Uttar Pradesh|Yogi Adityanath|19 March 2017|Bharatiya Janata Party
Uttarakhand|Pushkar Singh Dhami|4 July 2021|Bharatiya Janata Party
West Bengal|Suvendu Adhikari|9 May 2026|Bharatiya Janata Party
Delhi|Rekha Gupta|20 February 2025|Bharatiya Janata Party
Jammu and Kashmir|Omar Abdullah|16 October 2024|Jammu & Kashmir National Conference
Puducherry|N. Rangaswamy|7 May 2021|All India N.R. Congress`),gov:rows(`
Andhra Pradesh|Syed Abdul Nazeer|24 February 2023
Arunachal Pradesh|Kaiwalya Trivikram Parnaik|16 February 2023
Assam|Lakshman Acharya|30 July 2024
Bihar|Syed Ata Hasnain|14 March 2026
Chhattisgarh|Ramen Deka|31 July 2024
Goa|Ashok Gajapathi Raju|26 July 2025
Gujarat|Acharya Devvrat|22 July 2019
Haryana|Ashim Kumar Ghosh|21 July 2025
Himachal Pradesh|Kavinder Gupta|10 March 2026
Jharkhand|Santosh Kumar Gangwar|31 July 2024
Karnataka|Sudha Yadav|16 October 2026
Kerala|Om Prakash Mathur|23 October 2026
Madhya Pradesh|Mangubhai C. Patel|8 July 2021
Maharashtra|Jishnu Dev Varma|10 March 2026
Manipur|Ajay Kumar Bhalla|3 January 2025
Meghalaya|C. H. Vijayashankar|30 July 2024
Mizoram|V. K. Singh|16 January 2025
Nagaland|Nand Kishore Yadav|13 March 2026
Odisha|Braj Mohan Ram|18 October 2026
Punjab|Gulab Chand Kataria|31 July 2024
Rajasthan|Haribhau Bagade|31 July 2024
Sikkim|Dushyant Kumar Gautam|19 October 2026
Tamil Nadu|Rajendra Arlekar|12 March 2026
Telangana|Shiv Pratap Shukla|11 March 2026
Tripura|N. Indrasena Reddy|26 October 2023
Uttar Pradesh|Anandiben Patel|29 July 2019
Uttarakhand|Dhal Singh Bisen|19 October 2026
West Bengal|R. N. Ravi|12 March 2026
Delhi|Taranjit Singh Sandhu|11 March 2026
Jammu and Kashmir|Manoj Sinha|7 August 2020
Puducherry|Kuniyil Kailashnathan|7 August 2024`)};

const clean=el=>{const c=el.cloneNode(true);c.querySelectorAll('sup,style,.sortkey,[style*="display:none"]').forEach(x=>x.remove());return c.textContent.replace(/\[[^\]]*\]|[†‡*]/g,'').replace(/\s+/g,' ').trim()};
function grid(table){
 const g=[];
 [...table.rows].forEach((tr,r)=>{g[r]??=[];let c=0;for(const cell of tr.cells){while(g[r][c]!==undefined)c++;const v={t:clean(cell),img:cell.querySelector('img[width]:not([width="1"])')?.getAttribute('src'),link:cell.querySelector('a[title]')?.title};for(let y=0;y<cell.rowSpan;y++){g[r+y]??=[];for(let x=0;x<cell.colSpan;x++)g[r+y][c+x]=v}c+=cell.colSpan}});
 return g;
}
const NAME=/^(name|officeholder|incumbent)|^(lieutenant )?governor$/i,PLACE=/state|territor/i;
export function parseList(html,min){
 const doc=new DOMParser().parseFromString(html,'text/html'),out={};
 for(const table of doc.querySelectorAll('table.wikitable')){
  const g=grid(table),h=g.findIndex(r=>r&&Array.from(r).some(c=>NAME.test(c?.t||''))&&Array.from(r).some(c=>PLACE.test(c?.t||'')));
  if(h<0)continue;
  const cols=re=>Array.from(g[h]).flatMap((c,i)=>re.test(c?.t||'')?[i]:[]),state=cols(PLACE)[0],names=cols(NAME),since=cols(/took office|assumed|term start/i)[0],party=cols(/party/i),photo=cols(/portrait|image|photo/i);
  for(const row of g.slice(h+1)){
   const place=(row?.[state]?.t||'').replace('&','and'),s=STATES.find(x=>place.startsWith(x)),cell=names.map(i=>row?.[i]).find(c=>c?.t);
   if(!s||!cell||cell.t===row[state].t||out[s])continue;
   const img=[...photo,...names].map(i=>row[i]?.img).find(Boolean);
   out[s]={name:cell.t,link:cell.link,since:(row[since]?.t||'').split('(')[0].trim(),party:party.map(i=>row[i]?.t).find(Boolean)||'',img:img?new URL(img,'https://en.wikipedia.org').href:''};
  }
 }
 if(Object.keys(out).length<min)throw Error('List layout not recognised');
 return out;
}
const api=async params=>(await fetch('https://en.wikipedia.org/w/api.php?'+new URLSearchParams({format:'json',formatversion:'2',origin:'*',redirects:'1',...params}),{signal:AbortSignal.timeout(20000),cache:'no-store'})).json();
const readList=async(page,min)=>parseList((await api({action:'parse',page,prop:'text'})).parse.text,min);

export function load(){
 try{const d=JSON.parse(localStorage.getItem(KEY));if(d?.cm&&d?.gov)return d}catch{}
 return {cm:SEED.cm,gov:SEED.gov,checked:SEED_DATE,seed:true};
}
const store=d=>{try{localStorage.setItem(KEY,JSON.stringify(d))}catch{}};
// Photos for people the list table had no picture for. The description check avoids a namesake's photo.
async function addPhotos(list){
 const need=Object.values(list).filter(p=>!p.img&&p.link);
 if(!need.length)return false;
 let found=false;
 try{
  const {query}=await api({action:'query',titles:need.map(p=>p.link).join('|'),prop:'pageimages|description',piprop:'thumbnail',pithumbsize:'240',pilimit:'50'});
  for(const p of need){
   const step=(list,t)=>list?.find(r=>r.from===t)?.to||t,title=step(query.redirects,step(query.normalized,p.link)),page=query.pages.find(x=>x.title===title);
   if(/politic|governor|minister|indian|general|officer|judge|diplomat|civil serv/i.test(page?.description||'')&&page.thumbnail){p.img=page.thumbnail.source;found=true}
  }
 }catch(e){console.info(e)}
 return found;
}
let running;
async function refresh(){
 const old=load();
 const [cm,gov,lg]=await Promise.allSettled([readList(PAGES.cm,25),readList(PAGES.gov,25),readList(PAGES.lg,1)]);
 if(cm.status==='rejected'&&gov.status==='rejected')throw cm.reason;
 const next={cm:{...old.cm,...cm.value},gov:{...old.gov,...gov.value},checked:Date.now(),partial:[cm,gov,lg].some(r=>r.status==='rejected')};
 if(lg.value)for(const s of UTS)if(lg.value[s])next.gov[s]=lg.value[s];
 await Promise.all([addPhotos(next.cm),addPhotos(next.gov)]);
 store(next);
 return next;
}
// One check at a time, shared by the app start and the Booster page.
export const update=()=>running??=refresh().finally(()=>running=null);
export const autoUpdate=()=>{const d=load();if(d.seed||Date.now()-d.checked>DAY)update().catch(e=>console.info(e))};

const isNew=p=>Date.now()-Date.parse(p.since)<90*DAY;
export const latestChanges=(n=4)=>{const d=load();return [['cm','Chief Minister'],['gov','Governor']].flatMap(([t,role])=>Object.entries(d[t]).map(([st,p])=>({st,role:t==='gov'&&UTS.includes(st)?'Lt Governor':role,...p}))).filter(p=>Date.parse(p.since)).sort((a,b)=>Date.parse(b.since)-Date.parse(a.since)).slice(0,n)};

export function boosterView(app,esc,focus){
 app.innerHTML=`<div class="booster"><header class="d-head"><div><h1>Key people</h1><p id="b-status" role="status"></p></div><div class="d-actions b-tabs"><button data-t="cm" class="on">Chief Ministers</button><button data-t="gov">Governors</button><button data-t="who">Other posts</button></div></header><div class="month-bar"><input id="b-find" class="field" placeholder="Search a state, name or party"><button id="b-check">Check now</button></div><ul id="b-list" class="b-cards"></ul><div id="b-who"></div></div>`;
 const box=app.querySelector('.booster'),$=s=>box.querySelector(s);
 let data=load(),tab='cm';
 const status=note=>$('#b-status').textContent=`${data.seed?'Saved list as of':'Last checked'} ${new Date(data.checked).toLocaleDateString('en-IN',{day:'numeric',month:'long',year:'numeric'})}. Source: Wikipedia.${note?' '+note:''}`;
 const draw=()=>{
  const other=tab==='who';
  for(const s of ['.month-bar','#b-list','#b-status'])$(s).style.display=other?'none':'';
  $('#b-who').style.display=other?'':'none';
  if(other)return;
  const term=$('#b-find').value.toLowerCase();
  const list=STATES.map(st=>[st,data[tab][st]]).filter(([st,p])=>p&&`${st} ${p.name} ${tab==='cm'?p.party:''}`.toLowerCase().includes(term)).sort((a,b)=>a[0].localeCompare(b[0]));
  $('#b-list').innerHTML=list.map(([st,p])=>`<li><span class="b-state">${st}${tab==='gov'&&UTS.includes(st)?' · Lt Governor':''}</span><span class="b-face">${esc(p.name.split(' ').map(w=>w[0]).slice(0,2).join(''))}${p.img?`<img src="${esc(p.img)}" alt="${esc(p.name)}" loading="lazy" onerror="this.remove()">`:''}</span><b>${esc(p.name)}</b>${p.since?`<small>Since ${esc(p.since)}</small>`:''}${tab==='cm'&&p.party?`<span class="b-party">${esc(p.party)}</span>`:''}${isNew(p)?'<mark>New</mark>':''}</li>`).join('')||'<li>No match.</li>';
 };
 const redraw=()=>{if(box.isConnected){data=load();draw()}};
 box.querySelectorAll('[data-t]').forEach(b=>b.onclick=()=>{show(b.dataset.t)});
 const show=(t,find='')=>{tab=t;box.querySelectorAll('[data-t]').forEach(x=>x.classList.toggle('on',x.dataset.t===t));if(t==='who')whoView($('#b-who'),esc,find);else if(find)$('#b-find').value=find;draw()};
 const check=async()=>{
  status('Checking for changes…');
  try{await update();redraw();status(data.partial?'Some lists could not be read, so saved names are shown for those.':'')}
  catch(e){console.error(e);status('Could not update now, so the saved list is shown.')}
 };
 $('#b-find').oninput=draw;$('#b-check').onclick=check;
 status();draw();
 // Arriving from a news topic: open the tab holding that person and filter to the name
 if(focus)show(['cm','gov'].find(t=>Object.values(data[t]).some(p=>p.name===focus))||'who',focus);
 if(data.seed||Date.now()-data.checked>DAY)check();
 else Promise.all([addPhotos(data.cm),addPhotos(data.gov)]).then(f=>{if(f.some(Boolean)){store(data);redraw()}});
}
