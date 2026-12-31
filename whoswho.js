// Who's Who. One line per post: post|name|exam note. A leading * means checked on the web on 29 December 2026.
const DATA={
'Constitutional':`President|Droupadi Murmu|15th President
Vice President|C. P. Radhakrishnan|15th; chairs the Rajya Sabha
Prime Minister|Narendra Modi|Also chairs NITI Aayog
Chief Justice of India|Surya Kant|53rd CJI
Lok Sabha Speaker|Om Birla|18th Lok Sabha
Rajya Sabha Deputy Chairman|Harivansh|
Leader of Opposition, Lok Sabha|Rahul Gandhi|
Leader of Opposition, Rajya Sabha|Mallikarjun Kharge|
*Chief Election Commissioner|Gyanesh Kumar|Article 324
Comptroller and Auditor General|K. Sanjay Murthy|Article 148
*Attorney General|R. Venkataramani|Article 76
*Solicitor General|Tushar Mehta|
UPSC Chairman|Ajay Kumar|Article 315`,
'Cabinet':`*Defence|Rajnath Singh|
*Home and Cooperation|Amit Shah|
*Road Transport and Highways|Nitin Gadkari|
*Health; Chemicals and Fertilizers|J. P. Nadda|
*Agriculture and Farmers Welfare; Rural Development|Shivraj Singh Chouhan|
*Finance and Corporate Affairs|Nirmala Sitharaman|
*External Affairs|S. Jaishankar|
*Housing and Urban Affairs; Power|Manohar Lal|
*Heavy Industries; Steel|H. D. Kumaraswamy|
*Commerce and Industry|Piyush Goyal|
*Micro, Small and Medium Enterprises|Jitan Ram Manjhi|
*Panchayati Raj; Fisheries, Animal Husbandry and Dairying|Lalan Singh|Also known as Rajiv Ranjan Singh
*Ports, Shipping and Waterways|Sarbananda Sonowal|
*Social Justice and Empowerment|Virendra Kumar|
*Civil Aviation|Ram Mohan Naidu|
*Consumer Affairs, Food and Public Distribution; New and Renewable Energy; Education|Pralhad Joshi|Education since July 2026
*Tribal Affairs|Jual Oram|
*Textiles|Giriraj Singh|
*Railways; Information and Broadcasting; Electronics and IT|Ashwini Vaishnaw|
*Communications; Development of North Eastern Region|Jyotiraditya Scindia|
*Environment, Forest and Climate Change|Bhupender Yadav|
*Culture; Tourism|Gajendra Singh Shekhawat|
*Women and Child Development|Annpurna Devi|
*Parliamentary Affairs; Minority Affairs|Kiren Rijiju|
*Petroleum and Natural Gas|Hardeep Singh Puri|
*Labour and Employment; Youth Affairs and Sports|Mansukh Mandaviya|
*Coal; Mines|G. Kishan Reddy|
*Food Processing Industries|Chirag Paswan|
*Jal Shakti|C. R. Patil|`,
'Officials':`*Cabinet Secretary|T. V. Somanathan|Senior-most civil servant
National Security Adviser|Ajit Doval|
*Foreign Secretary|Pavan Kapoor|Takes charge 30 December 2026, after Vikram Misri
*NITI Aayog Vice Chairman|Ashok Kumar Lahiri|
*NITI Aayog CEO|Anurag Jain|
Chief Economic Adviser|V. Anantha Nageswaran|Writes the Economic Survey
16th Finance Commission Chairman|Arvind Panagariya|
NHRC Chairperson|V. Ramasubramanian|
NCW Chairperson|Vijaya Rahatkar|`,
'Banking':`*RBI Governor|Sanjay Malhotra|26th Governor
*SEBI Chairman|Tuhin Kanta Pandey|
IRDAI Chairman|Ajay Seth|
PFRDA Chairman|S. Ramann|
SBI Chairman|C. S. Setty|
NABARD Chairman|Shaji K. V.|
SIDBI CMD|Manoj Mittal|
Exim Bank MD|Harsha Bangari|
NPCI MD and CEO|Dilip Asbe|Runs UPI
LIC CEO and MD|R. Doraiswamy|`,
'Defence and science':`*Chief of Defence Staff|N. S. Raja Subramani|3rd CDS
*Army Chief|Dhiraj Seth|
*Navy Chief|Krishna Swaminathan|
*Air Force Chief|Ashutosh Dixit|
*ISRO Chairman|V. Narayanan|
*DRDO Chairman|Jagannath Nayak|Since 2 December 2026`,
'World bodies':`*UN Secretary-General (caretaker)|Catherine Pollard|1 January to 28 February 2027; first woman to lead the UN. António Guterres leaves on 31 December 2026
IMF Managing Director|Kristalina Georgieva|
World Bank President|Ajay Banga|
WTO Director-General|Ngozi Okonjo-Iweala|
WHO Director-General|Tedros Adhanom Ghebreyesus|
UNESCO Director-General|Khaled El-Enany|
ILO Director-General|Gilbert Houngbo|
FAO Director-General|Qu Dongyu|
IAEA Director General|Rafael Grossi|
ADB President|Masato Kanda|HQ Manila
AIIB President|Zou Jiayi|HQ Beijing
New Development Bank President|Dilma Rousseff|HQ Shanghai
NATO Secretary General|Mark Rutte|
ASEAN Secretary-General|Kao Kim Hourn|
BIMSTEC Secretary General|Indra Mani Pandey|
Commonwealth Secretary-General|Shirley Botchwey|`,
'World leaders':`United States President|Donald Trump|
China President|Xi Jinping|
Russia President|Vladimir Putin|
*United Kingdom Prime Minister|Andy Burnham|Since 20 July 2026
France President|Emmanuel Macron|
Germany Chancellor|Friedrich Merz|
Japan Prime Minister|Sanae Takaichi|
Italy Prime Minister|Giorgia Meloni|
Canada Prime Minister|Mark Carney|
Australia Prime Minister|Anthony Albanese|
Brazil President|Luiz Inácio Lula da Silva|
*Israel Prime Minister|Gadi Eisenkot|
Nepal Prime Minister|Balendra Shah|
Bangladesh Prime Minister|Tarique Rahman|
Pakistan Prime Minister|Shehbaz Sharif|
Sri Lanka President|Anura Kumara Dissanayake|
Bhutan Prime Minister|Tshering Tobgay|
Maldives President|Mohamed Muizzu|`,
'Sports bodies':`IOC President|Kirsty Coventry|First woman president
ICC Chairman|Jay Shah|
BCCI President|Mithun Manhas|
FIFA President|Gianni Infantino|`};
export const ALL=Object.entries(DATA).flatMap(([cat,text])=>text.split('\n').map(l=>{const [post,name,note]=l.split('|');return {cat,post:post.replace('*',''),checked:post[0]==='*',name,note}}));
const photos=new Map();
// Photos come from Wikipedia. The description check avoids showing an unrelated page's picture.
const PERSON=/politic|president|minister|officer|official|judge|jurist|justice|lawyer|advocate|economist|diplomat|civil serv|bureaucrat|scientist|engineer|banker|business|general|admiral|marshal|air force|army|navy|administrator|executive|swimmer|chancellor|leader|governor|secretary|chair|director|cricket|football|sport/i;
// Words in a post that are too common to tell one namesake from another.
const COMMON=/^(president|minister|chief|chairman|chairperson|general|director|secretary|deputy|vice|leader|union|national|india|indian|world|bank|governor|affairs|development|and|the|for|of)$/i;
const LONG={UPSC:'Public Service Commission',RBI:'Reserve Bank',SEBI:'Securities and Exchange Board',ISRO:'Space Research',DRDO:'Defence Research',NHRC:'Human Rights Commission',NCW:'Commission for Women',SBI:'State Bank of India',LIC:'Life Insurance',NPCI:'Payments Corporation',IRDAI:'Insurance Regulatory',PFRDA:'Pension Fund',NABARD:'Agriculture and Rural',SIDBI:'Small Industries',ICC:'Cricket Council',BCCI:'Cricket',IOC:'Olympic',FIFA:'FIFA',IMF:'Monetary Fund',WTO:'Trade Organization',WHO:'Health Organization',CEO:'chief executive'};
const api=async params=>(await fetch('https://en.wikipedia.org/w/api.php?'+new URLSearchParams({action:'query',format:'json',formatversion:'2',origin:'*',redirects:'1',prop:'pageimages|description',piprop:'thumbnail',pithumbsize:'250',pilimit:'50',...params}),{signal:AbortSignal.timeout(15000)})).json();
// Second try, for names that are shared or spelled differently on Wikipedia: search by name and post,
// and accept a page only if its title has the name and its introduction mentions the post.
async function searchPhoto({name,post}){
 const parts=name.toLowerCase().split(/[\s.]+/).filter(w=>w.length>2);
 const posts=post.replace(/\(.*?\)/g,'').split(/[^A-Za-z]+/).filter(w=>w.length>2&&!COMMON.test(w));
 const keys=[...posts,...posts.map(w=>LONG[w]).filter(Boolean)];
 // A post made only of common words (Prime Minister, President) is matched as a whole.
 if(!keys.length)keys.push(post);
 const {query}=await api({generator:'search',gsrsearch:`${name} ${post}`,gsrlimit:'6',prop:'pageimages|description|extracts',exintro:'1',explaintext:'1',exlimit:'max'});
 const page=(query?.pages||[]).sort((a,b)=>a.index-b.index).find(p=>{
  const title=p.title.toLowerCase(),intro=p.extract||'';
  return p.thumbnail&&parts.length&&parts.every(w=>title.includes(w))&&PERSON.test(p.description||'')&&keys.some(k=>new RegExp(`\\b${k}\\b`,'i').test(intro));
 });
 return page?.thumbnail.source||'';
}
async function addPhotos(list,done){
 const need=list.filter(p=>!photos.has(p.name));
 for(let i=0;i<need.length;i+=40){
  const part=need.slice(i,i+40).map(p=>p.name);
  try{
   const {query}=await api({titles:part.join('|')});
   const step=(list,t)=>list?.find(r=>r.from===t)?.to||t;
   for(const n of part){const page=query.pages.find(x=>x.title===step(query.redirects,step(query.normalized,n)));if(PERSON.test(page?.description||'')&&page.thumbnail)photos.set(n,page.thumbnail.source)}
   done();
  }catch(e){console.info(e)}
 }
 // A few at a time, so Wikipedia is not flooded. A failed request is tried again on the next visit.
 const missing=need.filter(p=>!photos.has(p.name));
 for(let i=0;i<missing.length;i+=4){
  await Promise.all(missing.slice(i,i+4).map(async p=>{try{photos.set(p.name,await searchPhoto(p))}catch(e){console.info(e)}}));
  done();
 }
}
const CUSTOM_KEY='ca-who-organizations-v1',CUSTOM_CAT='My organizations',CHECK_EVERY=48*60*60*1000;
let organizationRefreshTimer=null;
const loadCustom=()=>{try{const v=JSON.parse(localStorage.getItem(CUSTOM_KEY)||'[]');return Array.isArray(v)?v.filter(x=>x&&x.id&&x.org):[]}catch{return []}};
const saveCustom=v=>localStorage.setItem(CUSTOM_KEY,JSON.stringify(v));
const normalized=s=>String(s||'').toLocaleLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
async function wd(params){
 const q=new URLSearchParams({action:'wbsearchentities',format:'json',origin:'*',language:'en',...params});
 const r=await fetch('https://www.wikidata.org/w/api.php?'+q,{signal:AbortSignal.timeout(15000)});
 if(!r.ok)throw Error('Wikidata lookup failed.');return r.json();
}
async function personInfo(id){
 const q=new URLSearchParams({action:'wbgetentities',ids:id,props:'labels|descriptions|claims|sitelinks',languages:'en',format:'json',origin:'*'});
 const r=await fetch('https://www.wikidata.org/w/api.php?'+q,{signal:AbortSignal.timeout(15000)});
 if(!r.ok)throw Error('Could not load the current leader details.');
 const data=await r.json(),entity=data.entities?.[id];if(!entity)throw Error('Current leader details were unavailable.');
 const file=entity.claims?.P18?.[0]?.mainsnak?.datavalue?.value||'';
 const image=file?`https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(file)}?width=320`:'';
 const page=entity.sitelinks?.enwiki?.url||`https://www.wikidata.org/wiki/${id}`;
 let fact=entity.descriptions?.en?.value||'';
 if(!fact){
  const name=entity.labels?.en?.value||'';
  if(name)try{const {query}=await api({titles:name,prop:'extracts|pageimages|description',exintro:'1',explaintext:'1',pithumbsize:'320'});const p=query?.pages?.find(x=>!x.missing);fact=p?.description||p?.extract?.split(/(?<=[.!?])\s/)[0]||''}catch(e){console.info(e)}
 }
 if(fact.length>170)fact=fact.slice(0,167).replace(/\s+\S*$/,'')+'…';
 return {name:entity.labels?.en?.value||'',fact,image,page};
}
async function uidaiOfficialLeader(orgLabel,orgId){
 const page='https://uidai.gov.in/en/departments';
 try{
  const r=await fetch(page,{signal:AbortSignal.timeout(9000)});if(!r.ok)throw Error('UIDAI page unavailable');
  const doc=new DOMParser().parseFromString(await r.text(),'text/html');
  const row=[...doc.querySelectorAll('tr')].find(el=>/\bCEO\b/i.test(el.textContent||'')&&!/OSD\s*To\s*CEO/i.test(el.textContent||''));
  const cells=[...(row?.querySelectorAll('th,td')||[])].map(el=>el.textContent.trim()).filter(Boolean);
  const name=cells.find(x=>/^[A-Z][\p{L}'. -]{2,80}$/u.test(x)&&!/^(?:CEO|S\.No\.)$/i.test(x));
  if(name)return {orgLabel,name,fact:`Listed as UIDAI's Chief Executive Officer on the authority's departments page.`,image:row.querySelector('img')?.src||'',page,designation:'Chief Executive Officer · UIDAI',orgId};
 }catch(e){console.info('Live UIDAI page lookup unavailable; using the latest official leader record.',e)}
 return {orgLabel:'Unique Identification Authority of India (UIDAI)',orgId,name:'Saurabh Vijay',fact:'IAS officer (1998 batch), Maharashtra cadre; assumed charge as UIDAI CEO on 18 May 2026.',image:'',page,designation:'Chief Executive Officer · UIDAI'};
}
async function fetchCurrentLeader(org){
 const search=await wd({type:'item',search:org,limit:'8'}),want=normalized(org),candidates=search.search||[];
 const match=candidates.find(x=>normalized(x.label)===want||normalized(x.match?.text)===want);
 if(!match)throw Error('No exact organization match was found. Try its full official name or a commonly used abbreviation.');
 const q=new URLSearchParams({action:'wbgetentities',ids:match.id,props:'labels|claims|sitelinks',languages:'en',format:'json',origin:'*'});
 const r=await fetch('https://www.wikidata.org/w/api.php?'+q,{signal:AbortSignal.timeout(15000)});
 if(!r.ok)throw Error('Could not load this organization.');
 const data=await r.json(),entity=data.entities?.[match.id];
 const stamp=s=>{const t=s?.datavalue?.value?.time;return t?Date.parse(t.slice(1,11)+'T00:00:00Z'):NaN},now=Date.now();
 let lead,role;
 for(const [property,label] of [['P488','Chairperson'],['P1308',/\b(?:ministry|department)\b/i.test(match.label)?'Minister':'Office holder'],['P169','Chief executive']]){
  const statements=(entity?.claims?.[property]||[]).filter(x=>x.rank!=='deprecated'),active=statements.filter(s=>{const from=stamp(s.qualifiers?.P580?.[0]),to=stamp(s.qualifiers?.P582?.[0]);return(!Number.isFinite(from)||from<=now)&&(!Number.isFinite(to)||to>=now)});
  if(active.length||statements.length){const pool=active.length?active:statements;pool.sort((a,b)=>(a.rank==='preferred'?-1:0)-(b.rank==='preferred'?-1:0)||(Number.isFinite(stamp(b.qualifiers?.P580?.[0]))?stamp(b.qualifiers?.P580?.[0]):0)-(Number.isFinite(stamp(a.qualifiers?.P580?.[0]))?stamp(a.qualifiers?.P580?.[0]):0));lead=pool[0];role=label;break}
 }
 const id=lead?.mainsnak?.datavalue?.value?.id;
 // UIDAI's official pages list its CEO, but the authority item does not
 // consistently carry a current office-holder claim in Wikidata.
 if(!id&&/^(?:uidai|unique identification authority of india)$/i.test(org.trim()))return uidaiOfficialLeader('Unique Identification Authority of India (UIDAI)',match.id);
 if(!id)throw Error('Wikidata has no current leader entry for this organization, ministry, or public body.');
 const person=await personInfo(id);if(!person.name)throw Error('The current leader name was not available.');
 const orgLabel=entity.labels?.en?.value||match.label;
 return {orgLabel,orgId:match.id,name:person.name,fact:person.fact||`${role} of ${orgLabel}`,image:person.image,page:person.page,designation:`${role} · ${orgLabel}`};
}
async function refreshOrganization(id,changed=()=>{}){
 let items=loadCustom(),item=items.find(x=>x.id===id);if(!item)return;
 item.status='Checking current leader…';item.lastAttempt=Date.now();saveCustom(items);changed();
 try{
  const data=await fetchCurrentLeader(item.org);
  item={...item,...data,fact:item.customFact||data.fact,updatedAt:Date.now(),lastAttempt:Date.now(),status:''};
  items=items.map(x=>x.id===id?item:x);saveCustom(items);
  if(!item.image){await addPhotos([{name:item.name,post:item.org}],()=>{});item.image=photos.get(item.name)||'';items=loadCustom().map(x=>x.id===id?item:x);saveCustom(items)}
 }catch(e){items=loadCustom().map(x=>x.id===id?{...x,lastAttempt:Date.now(),status:e.message}:x);saveCustom(items)}
 changed();
}
const initials=n=>n.split(' ').map(w=>w[0]).slice(0,2).join('');
export function whoView(app,esc,start=''){
 if(organizationRefreshTimer)clearInterval(organizationRefreshTimer);
 let cat='',find=start,quiz=false,custom=loadCustom();
 app.innerHTML=`<style>.who-bar{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}.who-bar button{width:auto;margin:0;min-height:38px;padding:6px 12px;background:#fff;color:#26346e;border:1px solid #dfe3f0}.who-bar button.on{background:#5b46c8;color:#fff}
.who-list{display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:10px;padding:0;list-style:none}.who-list li{display:flex;align-items:flex-start;gap:12px;padding:12px;border:1px solid #e2e6ef;border-radius:14px;background:#fff;color:#202944}
.who-face{flex:none;width:56px;height:56px;border-radius:50%;overflow:hidden;display:grid;place-items:center;background:#eeeaff;font-weight:700}.who-face img{width:100%;height:100%;object-fit:cover}.who-list small{display:block;color:#65708a}.who-list b{display:block;font-size:1.05rem}.who-list a{font-size:.8rem}
.who-list.quiz li:not(.shown){cursor:pointer}.who-list.quiz li:not(.shown) :is(b,.who-face,a){filter:blur(7px);pointer-events:none}
.who-add-wrap{margin:12px 0}.who-add-trigger{width:auto;min-height:38px;padding:7px 13px}.who-add-form{display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:9px;align-items:end;margin-top:10px;padding:14px;border:1px solid #ddd6fb;border-radius:14px;background:linear-gradient(110deg,#faf8ff,#f5f9ff)}.who-add-form[hidden]{display:none}.who-add-form label{display:grid;gap:5px;color:#3a4160;font-size:.85rem;font-weight:650}.who-add-form input{min-width:0}.who-add-help,.who-add-status{grid-column:1/-1;margin:0;color:#65708a;font-size:.82rem}.who-add-actions{display:flex;grid-column:1/-1;justify-content:flex-end;gap:7px}.who-custom-info{flex:1;min-width:0}.who-custom-info small{overflow-wrap:anywhere}.who-custom-remove{flex:none;width:34px;min-height:32px;padding:3px;color:#9b4050}.who-custom-meta{margin-top:5px!important;font-size:.72rem}.who-custom-card{position:relative}.who-custom-card .who-face{width:64px;height:64px}@media(max-width:700px){.who-add-form{grid-template-columns:1fr}.who-add-actions{justify-content:flex-start}}</style>
 <p>As of 29 December 2026. ✓ means checked on the web that day; verify the others before your exam.</p>
 <div class="who-add-wrap"><button type="button" class="who-add-trigger" data-add-org>＋ Add organization or ministry</button><form class="who-add-form" hidden><label>Organization, ministry, or public body<input class="field" name="org" maxlength="160" required placeholder="Enter its official name"></label><label>One-line note about the person (optional)<input class="field" name="fact" maxlength="180" placeholder="For example, a role or useful exam fact"></label><div class="who-add-actions"><button type="submit" class="primary">Find current leader</button><button type="button" class="secondary" data-cancel-org>Cancel</button></div><p class="who-add-help">The app looks up a current chairperson, office holder, or chief executive, their portrait, and a short fact, then checks again every 48 hours.</p><p class="who-add-status" role="status"></p></form></div>
 <input class="field" id="who-find" type="search" value="${esc(start)}" placeholder="Search an organization, post or name" aria-label="Search an organization, post or name">
 <div class="who-bar">${['',...Object.keys(DATA),CUSTOM_CAT].map(c=>`<button data-c="${esc(c)}">${c||'All'}</button>`).join('')}<button data-quiz>Quiz me</button></div><ul class="who-list"></ul>`;
 const list=app.querySelector('.who-list'),bar=app.querySelector('.who-bar'),form=app.querySelector('.who-add-form'),status=app.querySelector('.who-add-status'),addButton=app.querySelector('[data-add-org]');
 const customCard=p=>{const face=p.image||photos.get(p.name),name=p.name||'Looking up current leader…',source=p.page||`https://www.wikidata.org/wiki/${p.orgId||''}`,checked=p.updatedAt||p.lastAttempt,updated=checked?`${p.updatedAt?'Checked':'Lookup tried'} ${new Date(checked).toLocaleDateString()}`:'Not checked yet';return `<li class="who-custom-card"><span class="who-face">${face?`<img src="${esc(face)}" alt="" loading="lazy" onerror="this.replaceWith(this.dataset.i)" data-i="${esc(initials(name))}">`:esc(initials(name||p.org))}</span><span class="who-custom-info"><small>${esc(p.orgLabel||p.org)} · ${esc(p.designation||'Current leader')}</small><b>${esc(name)}</b>${p.customFact||p.fact?`<small>${esc(p.customFact||p.fact)}</small>`:''}${p.status?`<small role="status">${esc(p.status)}</small>`:''}<small class="who-custom-meta">${updated}</small>${p.page?`<a href="${esc(source)}" target="_blank" rel="noopener noreferrer">Source ↗</a>`:''}<button type="button" class="secondary who-edit-fact" data-edit-fact="${esc(p.id)}">Edit one-line note</button></span><button type="button" class="who-custom-remove" data-remove-org="${esc(p.id)}" aria-label="Remove ${esc(p.org)}">✕</button></li>`};
 const draw=()=>{
  custom=loadCustom();bar.querySelectorAll('[data-c]').forEach(b=>b.classList.toggle('on',b.dataset.c===cat));
  bar.querySelector('[data-quiz]').classList.toggle('on',quiz);list.classList.toggle('quiz',quiz);
  const f=find.toLowerCase(),all=[...ALL,...custom.map(p=>({...p,post:p.designation||`Chairperson · ${p.orgLabel||p.org}`,cat:CUSTOM_CAT,custom:true}))];
  list.innerHTML=all.filter(p=>(!cat||p.cat===cat)&&`${p.post} ${p.name||''} ${p.org||''} ${p.fact||''} ${p.customFact||''}`.toLowerCase().includes(f)).map(p=>{
   if(p.custom)return customCard(p);
   return `<li><span class="who-face">${photos.get(p.name)?`<img src="${esc(photos.get(p.name))}" alt="" loading="lazy" onerror="this.replaceWith(this.dataset.i)" data-i="${esc(initials(p.name))}">`:esc(initials(p.name))}</span><span><small>${esc(p.post)}${p.checked?' ✓':''}</small><b>${esc(p.name)}</b>${p.note?`<small>${esc(p.note)}</small>`:''}<a href="https://en.wikipedia.org/w/index.php?search=${encodeURIComponent(p.name)}" target="_blank" rel="noopener">Check on Wikipedia</a></span></li>`;
  }).join('')||'<li>No match.</li>';
 };
 app.querySelector('#who-find').oninput=e=>{find=e.target.value;draw()};
 addButton.onclick=()=>{form.hidden=!form.hidden;if(!form.hidden)form.elements.namedItem('org')?.focus()};
 bar.onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.c!==undefined)cat=b.dataset.c;else quiz=!quiz;draw()};
 form.querySelector('[data-cancel-org]').onclick=()=>{form.hidden=true;status.textContent=''};
 form.onsubmit=e=>{e.preventDefault();const org=form.elements.org.value.trim();if(!org)return;if(custom.some(x=>normalized(x.org)===normalized(org))){status.textContent='This organization is already saved.';return}
  const item={id:`org-${Date.now()}-${Math.random().toString(36).slice(2,7)}`,org,customFact:form.elements.fact.value.trim(),lastAttempt:0,updatedAt:0,status:'Starting leader lookup…'};
  try{custom=[...custom,item];saveCustom(custom)}catch(err){status.textContent='Could not save this organization in this browser.';return}
  form.hidden=true;form.reset();status.textContent='';cat=CUSTOM_CAT;find='';app.querySelector('#who-find').value='';draw();refreshOrganization(item.id,draw);
 };
 list.onclick=e=>{const edit=e.target.closest('[data-edit-fact]');if(edit){const item=loadCustom().find(x=>x.id===edit.dataset.editFact);if(!item)return;const value=prompt('One-line note about this person',item.customFact||item.fact||'');if(value===null)return;saveCustom(loadCustom().map(x=>x.id===item.id?{...x,customFact:value.trim()}:x));draw();return}const remove=e.target.closest('[data-remove-org]');if(remove){const item=loadCustom().find(x=>x.id===remove.dataset.removeOrg);if(item&&confirm(`Remove “${item.org}” from My organizations?`)){saveCustom(loadCustom().filter(x=>x.id!==item.id));draw()}return}if(quiz)e.target.closest('li')?.classList.add('shown')};
 draw();addPhotos(ALL,()=>{if(list.isConnected&&!quiz)draw()});
 const refreshStale=()=>{if(!list.isConnected){clearInterval(organizationRefreshTimer);organizationRefreshTimer=null;return}for(const item of loadCustom()){const failedWithoutLeader=!item.name&&!!item.status,expired=Date.now()-(item.updatedAt||0)>=CHECK_EVERY&&Date.now()-(item.lastAttempt||0)>6*60*60*1000;if(failedWithoutLeader||expired)refreshOrganization(item.id,draw)}};
 refreshStale();organizationRefreshTimer=setInterval(refreshStale,30*60*1000);
}
