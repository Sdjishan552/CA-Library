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
const initials=n=>n.split(' ').map(w=>w[0]).slice(0,2).join('');
export function whoView(app,esc,start=''){
 let cat='',find=start,quiz=false;
 app.innerHTML=`<style>.who-bar{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}.who-bar button{width:auto;margin:0;min-height:38px;padding:6px 12px;background:#fff;color:#26346e;border:1px solid #dfe3f0}.who-bar button.on{background:#5b46c8;color:#fff}
.who-list{display:grid;grid-template-columns:repeat(auto-fill,minmax(270px,1fr));gap:10px;padding:0;list-style:none}.who-list li{display:flex;gap:12px;padding:12px;border:1px solid #e2e6ef;border-radius:14px;background:#fff;color:#202944}
.who-face{flex:none;width:56px;height:56px;border-radius:50%;overflow:hidden;display:grid;place-items:center;background:#eeeaff;font-weight:700}.who-face img{width:100%;height:100%;object-fit:cover}.who-list small{display:block;color:#65708a}.who-list b{display:block;font-size:1.05rem}.who-list a{font-size:.8rem}
.who-list.quiz li:not(.shown){cursor:pointer}.who-list.quiz li:not(.shown) :is(b,.who-face,a){filter:blur(7px);pointer-events:none}</style>
 <p>As of 29 December 2026. ✓ means checked on the web that day; verify the others before your exam.</p>
 <input class="field" id="who-find" type="search" value="${esc(start)}" placeholder="Search a post or name" aria-label="Search a post or name">
 <div class="who-bar">${['',...Object.keys(DATA)].map(c=>`<button data-c="${c}">${c||'All'}</button>`).join('')}<button data-quiz>Quiz me</button></div><ul class="who-list"></ul>`;
 const list=app.querySelector('.who-list'),bar=app.querySelector('.who-bar');
 const draw=()=>{
  bar.querySelectorAll('[data-c]').forEach(b=>b.classList.toggle('on',b.dataset.c===cat));
  bar.querySelector('[data-quiz]').classList.toggle('on',quiz);list.classList.toggle('quiz',quiz);
  const f=find.toLowerCase();
  list.innerHTML=ALL.filter(p=>(!cat||p.cat===cat)&&`${p.post} ${p.name}`.toLowerCase().includes(f)).map(p=>`<li><span class="who-face">${photos.get(p.name)?`<img src="${esc(photos.get(p.name))}" alt="" loading="lazy" onerror="this.replaceWith(this.dataset.i)" data-i="${esc(initials(p.name))}">`:esc(initials(p.name))}</span><span><small>${esc(p.post)}${p.checked?' ✓':''}</small><b>${esc(p.name)}</b>${p.note?`<small>${esc(p.note)}</small>`:''}<a href="https://en.wikipedia.org/w/index.php?search=${encodeURIComponent(p.name)}" target="_blank" rel="noopener">Check on Wikipedia</a></span></li>`).join('')||'<li>No match.</li>';
 };
 app.querySelector('#who-find').oninput=e=>{find=e.target.value;draw()};
 bar.onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.c!==undefined)cat=b.dataset.c;else quiz=!quiz;draw()};
 list.onclick=e=>{if(quiz)e.target.closest('li')?.classList.add('shown')};
 draw();addPhotos(ALL,()=>{if(list.isConnected&&!quiz)draw()});
}
