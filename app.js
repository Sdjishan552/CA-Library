import {firebaseConfig,OWNER_EMAIL,RECAPTCHA_KEY} from './config.js';
import {quizView} from './quiz.js';
import {boosterView,autoUpdate} from './booster.js';
import {exportView} from './export.js';
import {homeView} from './home.js';
import {riversView} from './rivers.js';
import {atlasChips} from './atlas-links.js';
import {randomView} from './random.js';
import {record,topicShown,openLayer,closeLayer,onBack} from './back.js';
import {whoView} from './whoswho.js';
import {notebookView} from './notebook.js';
import {curl} from './page-turn.js';
import {currentAffairsView,topicEditor} from './current-affairs.js';
import {layoutPoints,watchPoints} from './point-columns.js';
import {parse} from './pdf-extract.js';
const F='https://www.gstatic.com/firebasejs/13.5.1/firebase-';
const [{initializeApp},A,D,K]=await Promise.all(['app','auth','firestore','app-check'].map(n=>import(F+n+'.js')));
const fb=initializeApp(firebaseConfig);
K.initializeAppCheck(fb,{provider:new K.ReCaptchaEnterpriseProvider(RECAPTCHA_KEY),isTokenAutoRefreshEnabled:true});
const auth=A.getAuth(fb), db=D.initializeFirestore(fb,{localCache:D.persistentLocalCache()});
const $=s=>document.querySelector(s), app=$('#app'), nav=$('#nav');
const esc=s=>String(s).replace(/[&<>"]/g,c=>`&#${c.charCodeAt(0)};`);
const mix=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const toast=m=>{const t=$('#toast');t.textContent=m;t.className='toast on';clearTimeout(toast.timer);toast.timer=setTimeout(()=>t.className='toast',3500)};
// Confirmation card shown for 3 seconds after news is added.
const popup=message=>{
 document.querySelector('.saved-popup')?.remove();clearTimeout(popup.timer);
 const el=document.createElement('div');el.className='saved-popup';el.setAttribute('role','status');
 el.innerHTML=`<span aria-hidden="true">✓</span><p>${esc(message)}</p>`;document.body.append(el);
 popup.timer=setTimeout(()=>el.remove(),3000);
};
const col=n=>D.collection(db,'users',auth.currentUser.uid,n);
// Firestore keeps a change on this device at once, but replies only after the server has it.
// Without this, saving while offline would stay on "Saving…" for ever. Resolves false if not yet synced.
const settle=async write=>{
 const synced=await Promise.race([write.then(()=>true),new Promise(r=>setTimeout(r,navigator.onLine?6000:300,false))]);
 if(!synced)write.catch(e=>{console.error(e);toast('A saved change could not sync: '+e.message)});
 return synced;
};
const dropPictures=items=>items.filter(x=>x.pic).forEach(x=>D.deleteDoc(D.doc(col('pictures'),x.pic)).catch(e=>console.info(e)));
let days=[], view='library', sync=()=>{};
// ---- Notes beside the news, and notes linked to news topics ----
let notes=[], shutNotes=null;
const noteName=x=>esc(x.title||'Untitled');
const noteOptions=()=>{const files=notes.filter(x=>x.folder),list=notes.filter(x=>!x.folder&&x.created),opts=a=>a.map(x=>`<option value="${x.id}">${noteName(x)}</option>`).join('');
 return '<option value="">🔗 Link a note…</option>'+opts(list.filter(x=>!files.some(f=>f.id===x.folderId)))+files.map(f=>`<optgroup label="${noteName(f)}">${opts(list.filter(x=>x.folderId===f.id))}</optgroup>`).join('')};
const NOTE_STOP=new Set('a about after again also an and any are as at be been being between both but by can come could did do does for from had has have he her here him his how i if in into is it its just may me more most must my new no nor not of on one or our out over own per so some such than that the their them then there these they this those to too under up us was we were what when where which while who why will with would you your'.split(' '));
// Words found in hundreds of headlines. On their own they do not show that a note is about the news.
const GENERIC=new Set('bank india indian national international world state government ministry commission committee scheme mission project day award report index summit policy act bill board authority council union minister president chief fund development organisation organization note notes list important current affairs facts points exam'.split(' '));
const autoNoteMatch=(x,n)=>{
 // Auto tags are based only on the note card title. Never inspect note body text.
 const split=text=>String(text||'').normalize('NFKC').toLocaleLowerCase().match(/[\p{L}\p{M}\p{N}]+/gu)||[];
 const pointText=items=>(Array.isArray(items)?items:[]).map(p=>typeof p==='string'?p:p&&typeof p==='object'?`${p.title||p.label||''} ${p.text||p.value||''}`:'').join(' ');
 const content=split(`${x.title||''} ${pointText(x.points)} ${pointText(x.extraPoints)}`),have=new Set(content);
 const heading=split(n.title).filter(t=>t.length>=2&&!NOTE_STOP.has(t)),key=heading.filter(t=>!GENERIC.has(t));
 if(key.length)return key.every(t=>have.has(t));
 // A title made only of common words ("World Bank") has to appear as a phrase.
 return heading.length>1&&` ${content.join(' ')} `.includes(` ${split(n.title).join(' ')} `);
};
const topicChips=x=>{try{return atlasChips(x)}catch(e){console.error(e);toast('Tags could not be shown: '+e.message);return ''}};
const noteTags=x=>{const explicit=new Set(x.notes||[]),linked=notes.filter(n=>!n.folder&&(explicit.has(n.id)||autoNoteMatch(x,n)));return `<div class="topic-note-tags" data-note-topic="${esc(x.title||'')}">${linked.map(n=>`<span class="note-related${explicit.has(n.id)?' manually-linked':''}"><button type="button" data-note="${n.id}">📓 ${noteName(n)}</button>${explicit.has(n.id)?`<button type="button" data-unlink="${n.id}" aria-label="Unlink ${noteName(n)}">Remove</button>`:'<small>Matched</small>'}</span>`).join('')}<select class="topic-note-select" data-link aria-label="Link a note to this topic">${noteOptions()}</select></div>`};
const closeNotes=()=>{shutNotes?.();shutNotes=null;document.querySelector('.note-dock')?.remove();document.body.classList.remove('notes-open')};
function openNotes(open){
 closeNotes();
 const dock=document.createElement('aside');dock.className='note-dock';dock.innerHTML='<header><strong>My notes</strong><button type="button">✕ Close</button></header><div></div>';
 document.body.append(dock);document.body.classList.add('notes-open');dock.querySelector('button').onclick=closeNotes;
 shutNotes=notebookView(dock.lastChild,{esc,D,col:()=>col('notes'),files:()=>col('files'),toast,jump,dock:true,open});
}
const show=h=>{app.innerHTML=h;scrollTo(0,0)};
const busy=m=>show(`<div class="spin"></div><p style="text-align:center">${m}</p>`);
let lastLibrary,searchText='',redrawSearch=null;
const acceptDays=s=>{days=s.docs.map(d=>d.data()).filter(d=>d.date&&Array.isArray(d.items)).sort((a,b)=>a.date.localeCompare(b.date));const now=JSON.stringify(days);if(now===lastLibrary)return;lastLibrary=now;if(view==='search'&&$('#topic-search'))redrawSearch();else if(view==='library'||view==='saved')go(view)};

A.onAuthStateChanged(auth,u=>{
  if(u&&u.email!==OWNER_EMAIL){A.signOut(auth);return toast('This app is private.')}
 nav.hidden=!u;
 if(u)autoUpdate();
 if(u)D.onSnapshot(col('notes'),s=>{notes=s.docs.map(d=>d.data());document.querySelectorAll('[data-link]').forEach(e=>e.innerHTML=noteOptions());document.querySelectorAll('.topic-note-tags[data-note-topic]').forEach(el=>{const title=el.dataset.noteTopic,x=days.flatMap(d=>d.items).find(i=>i.title===title);if(x)el.outerHTML=noteTags(x)})},e=>console.info(e));
 else{closeNotes();document.body.classList.remove('dr','dr-overview')}
 if(!u){show(`<section class="welcome"><div class="welcome-copy"><span class="eyebrow">Your personal study desk</span><h1>Make current affairs easier to revisit.</h1><p>Keep each day’s notes in one calm, searchable library. Sign in to open your study space.</p><button id="in" class="primary">Continue with Google</button></div><div class="welcome-action"><img src="icon-192.png" alt="CA Library"></div></section>`);
  $('#in').onclick=()=>A.signInWithPopup(auth,new A.GoogleAuthProvider()).catch(e=>toast(e.message));return}
 sync=async force=>{
  try{const snapshot=await D.getDocsFromServer(col('days'));acceptDays(snapshot);if(force)toast('Library is up to date.')}
  catch(e){console.error('Firestore server sync failed:',e);toast('Could not sync. Check your connection and sign-in.')}
 };
 D.onSnapshot(col('days'),s=>acceptDays(s),e=>{console.error('Firestore listener failed:',e);toast('Could not load live library updates: '+e.message)});
});
function go(v){stopWatching();closeNotes();view=v;document.body.classList.remove('topic-editing');app.scrollTop=0;document.body.classList.remove('ca-mode');document.body.classList.remove('reading','dr','dr-overview');document.body.classList.toggle('home-screen',v==='library');document.body.classList.toggle('add-screen',v==='add');nav.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b.dataset.v===v));({library,add,search,saved,test:()=>quizView(app,days,esc),booster:()=>boosterView(app,esc),export:()=>exportView(app,days,toast),rivers:()=>riversView(app,'in'),bengal:()=>riversView(app,'wb'),whoswho:()=>whoView(app,esc),notebook:()=>notebookView(app,{esc,D,col:()=>col('notes'),files:()=>col('files'),toast,jump}),random:()=>randomView(app,days,{esc,mix,points,fullDate,open:read,back:()=>go('library'),curl,fit:layoutPoints,watch:book=>{stopWatching=watchPoints(book)},loadImage:loadTopicImage,setFlip:f=>flip=f})})[v]();record({v})}
// Opens the atlas or Key people from a tag: "in,r,3" or "who,Name"
function jump(tag){const [m,t,i]=tag.split(',');if(m==='who'){go('booster');boosterView(app,esc,t);return}go(m==='wb'?'bengal':'rivers');riversView(app,m,{t,i:+i})}
onBack(s=>{const d=s.v==='read'&&days.find(x=>x.date===s.date);if(d)read(d,Math.min(s.topic,d.items.length));else go(s.v==='read'?'library':s.v)});
// A PDF being reviewed is not saved yet, so ask before throwing it away.
const keepReview=()=>!!document.querySelector('#pre .preview-top')&&!confirm('Discard the PDF you are reviewing? Nothing from it has been saved.');
nav.onclick=e=>{const b=e.target.closest('button[data-v]');if(b&&!keepReview())go(b.dataset.v)};
// A file dropped beside the drop area must not replace the app with that file.
for(const type of ['dragover','drop'])addEventListener(type,e=>{if(e.dataTransfer?.types.includes('Files'))e.preventDefault()});

const fullDate=d=>new Date(d+'T12:00').toLocaleDateString('en-IN',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
function library(){homeView(app,days,{esc,read,go,sync});scrollTo(0,0)}
const pointBody=p=>{const m=p.match(/^([^:]{2,40}):\s+(.*)$/),parts=(m?m[2]:p).split(/;\s+/);return `${m?`<strong>${esc(m[1])}</strong>`:''}${parts.length>1?`${esc(parts[0])}<ul>${parts.slice(1).map(t=>`<li>${esc(t)}</li>`).join('')}</ul>`:esc(parts[0])}`};
// own=true adds the reader's notes to the end of the list, in their own colour.
const points=(x,own)=>`<ol class="note-points">${(x.points||[]).map(p=>`<li>${pointBody(p)}</li>`).join('')}${own?(x.extraPoints||[]).map((p,k)=>`<li class="mine" data-mine="${k}"><span class="mine-tag">Added by you</span><span class="mine-text">${esc(p)}</span><span class="mine-actions"><button type="button" data-mine-edit>Edit</button><button type="button" data-mine-del>Delete</button></span></li>`).join(''):''}</ol>`;
let stopWatching=()=>{};
// A topic saved with a headline but no points or notes.
const headlineOnly=x=>!x.pic&&![...(x.points||[]),...(x.extraPoints||[])].some(p=>String(p).trim());
const card=(x,i,date)=>`<article class="card note"><header class="note-head"><span class="note-num">${String(i+1).padStart(2,'0')}</span><h2>${esc(x.title)}</h2></header>${date?`<div class="note-meta">${fullDate(date)}</div>`:''}${points(x)}</article>`;
function search(){
 show(`<header class="d-head"><div><h1>Find a topic</h1><p>Search the titles and details across every saved day.</p></div></header><label class="searchbox" style="display:block;width:100%;max-width:620px"><input id="topic-search" type="search" placeholder="Try a country, person, scheme, or keyword" autocomplete="off"></label><div id="topic-results" style="margin-top:23px"></div>`);
 const input=$('#topic-search'),out=$('#topic-results');input.value=searchText;
 const draw=()=>{searchText=input.value;const q=input.value.trim().toLowerCase();if(!q){out.innerHTML=`<div class="empty"><div class="empty-mark">⌕</div><h2>Search your CA library</h2><p>Type a keyword to find it in any saved topic or note.</p></div>`;return}
  const hits=[];days.forEach(d=>d.items.forEach((x,i)=>{const text=`${x.title} ${(x.points||[]).join(' ')} ${(x.extraPoints||[]).join(' ')}`;if(text.toLowerCase().includes(q))hits.push({d,x,i})}));
  out.innerHTML=hits.length?`<p class="results-count">${hits.length} ${hits.length===1?'topic':'topics'} found</p><div class="note-list">${hits.map(({d,x,i})=>`<button class="card result-card" data-date="${d.date}" data-topic="${i+1}"><span class="result-date">${fullDate(d.date)}</span><strong>${esc(x.title)}</strong><span class="result-snippet">${esc((x.points||[]).join(' · ').slice(0,190))}${(x.points||[]).join(' · ').length>190?'…':''}</span><span class="result-open">Open topic →</span></button>`).join('')}</div>`:`<div class="empty"><div class="empty-mark">⌕</div><h2>No matching topics</h2><p>Try a shorter keyword or a different spelling.</p></div>`;
 };
 input.oninput=draw;redrawSearch=draw;draw();
 out.onclick=e=>{const b=e.target.closest('[data-date]');if(b){const d=days.find(x=>x.date===b.dataset.date);if(d)read(d,+b.dataset.topic)}};
}
function saved(){
 const hits=days.flatMap(d=>d.items.map((x,i)=>({d,x,i})).filter(y=>y.x.bookmarked));
 show(`<header class="d-head"><div><h1>Saved topics</h1><p>Your revision list.</p></div></header>${hits.length?`<p class="results-count">${hits.length} saved ${hits.length===1?'topic':'topics'}</p><div class="note-list">${hits.map(({d,x,i})=>`<button class="card result-card" data-date="${d.date}" data-topic="${i+1}"><span class="result-date">${fullDate(d.date)}</span><strong>${esc(x.title)}</strong><span class="result-snippet">${esc((x.points||[]).join(' · ').slice(0,190))}</span><span class="result-open">Open topic →</span></button>`).join('')}</div>`:`<div class="empty"><div class="empty-mark">☆</div><h2>Build your revision list</h2><p>Open a topic and tap “Save topic” to keep it here.</p><button class="primary" id="browse">Browse library</button></div>`}`);
 $('#browse')?.addEventListener('click',()=>go('library'));
 app.querySelector('.note-list')?.addEventListener('click',e=>{const b=e.target.closest('[data-date]');if(b){const d=days.find(x=>x.date===b.dataset.date);if(d)read(d,+b.dataset.topic)}});
}
const plain=s=>{const el=document.createElement('div');el.innerHTML=String(s||'');return (el.textContent||'').replace(/\s+/g,' ').trim()};
const STOP=new Set('the a an of in on at to for and with from by new india indian first day national world its has'.split(' '));
const words=t=>plain(t).toLowerCase().split(/[^a-z0-9]+/).filter(w=>w.length>1&&!STOP.has(w));
async function fetchTopicImage(item,custom=''){
 const title=plain(item.title),body=title+' '+plain((item.points||[]).join(' '));
 const names=t=>(t.match(/\b[A-Z][\w’'-]*(?:\s+(?:(?:of|the|and|de)\s+)?[A-Z0-9][\w’'-]*)*/g)||[]).filter(n=>words(n).length);
 const terms=custom?[custom]:[...new Set([...names(title),title,...names((item.points||[])[0]||'').slice(0,2)])].slice(0,5);
 const inTitle=new Set(words(title)),inBody=new Set(words(body)),found=new Map();
 await Promise.allSettled(terms.map(async term=>{
  const q=new URLSearchParams({action:'query',generator:'search',gsrsearch:term,gsrlimit:'5',prop:'pageimages|info',piprop:'thumbnail|name',pithumbsize:'1200',pilimit:'5',inprop:'url',format:'json',origin:'*'});
  const data=await (await fetch('https://en.wikipedia.org/w/api.php?'+q,{signal:AbortSignal.timeout(12000)})).json();
  for(const p of Object.values(data.query?.pages||{})){
   if(!p.thumbnail||/flag|logo|emblem|seal|map|locator|\.svg/i.test(p.pageimage))continue;
   const w=words(p.title.replace(/\(.*\)/,'')),a=w.filter(x=>inTitle.has(x)).length,b=w.filter(x=>inBody.has(x)).length,cover=b/(w.length||1);
   if(!custom&&(!b||cover<.5))continue;
   const score=a*3+cover*4-p.index*.5;
   if(!found.has(p.pageid)||found.get(p.pageid).score<score)found.set(p.pageid,{score,url:p.thumbnail.source,title:p.title,page:p.fullurl,author:'Wikipedia: '+p.title,license:'licence at source'});
  }
 }));
 if(!found.size)throw Error('No matching image');
 return [...found.values()].sort((x,y)=>y.score-x.score);
}
// Your own screenshots are kept one per record, so a day with many of them stays within the database limit.
function keepPicture(data){
 const id=Date.now()+'-'+Math.random().toString(36).slice(2,8);
 D.setDoc(D.doc(col('pictures'),id),{data}).catch(e=>{console.error(e);toast(e.code==='permission-denied'?'The database refused the picture. Add a rule for "pictures" in Firestore.':'Could not save the picture: '+e.message)});
 return id;
}
async function showOwnPicture(container,d,index){
 const item=d.items[index];
 container.innerHTML='<div class="image-loading"><span class="image-pulse"></span><span>Opening your picture…</span></div>';
 try{
  const found=await D.getDoc(D.doc(col('pictures'),item.pic));if(!found.exists())throw Error('Picture not found');
  const src=found.data().data;
  container.innerHTML=`<div class="frame own"><img class="topic-image" src="${esc(src)}" alt="Your picture for this news" title="Tap to see it larger"><div class="img-tools"><button type="button" title="Remove this picture" aria-label="Remove this picture">✕</button></div></div>`;
  container.querySelector('img').onclick=()=>{
   const box=document.createElement('dialog');box.className='picture-view';box.innerHTML=`<img src="${esc(src)}" alt="Your picture, enlarged">`;
   const end=fromBack=>{if(!fromBack)closeLayer();box.remove()};
   document.body.append(box);openLayer(()=>end(true));box.onclick=()=>end();box.oncancel=e=>{e.preventDefault();end()};box.showModal();
  };
  container.querySelector('button').onclick=async()=>{
   if(!confirm('Remove your picture from this news?'))return;
   const latest=days.find(x=>x.date===d.date)||d,id=item.pic,items=latest.items.map(x=>{if(x.pic!==id)return x;const {pic,...rest}=x;return rest});
   try{await settle(D.updateDoc(D.doc(col('days'),d.date),{items}));latest.items=items;d.items=items;D.deleteDoc(D.doc(col('pictures'),id)).catch(e=>console.info(e));loadTopicImage(d,index,container)}
   catch(e){console.error(e);toast('Could not remove the picture. Please retry.')}
  };
 }catch(e){console.info(e);container.innerHTML='<div class="image-unavailable"><span>Your picture could not be opened. Check your connection.</span></div>'}
}
async function loadTopicImage(d,index,container,refresh=false,custom=''){
 if(!container)return;const item=d.items[index];
 if(item.pic)return showOwnPicture(container,d,index);
 if(item.image?.version===4&&!refresh){renderTopicImage(container,item.image,d,index);return}
 container.innerHTML='<div class="image-loading"><span class="image-pulse"></span><span>Finding the main person or subject…</span></div>';
 try{
  const choices=await fetchTopicImage(item,custom), prior=item.image?.url, found=choices[(choices.findIndex(x=>x.url===prior)+1)%choices.length],image={...found,version:4};
  if(refresh&&image.url===prior)toast('No other picture found. Try the search icon.');item.image=image;renderTopicImage(container,image,d,index);
  const ref=D.doc(col('days'),d.date), latest=days.find(x=>x.date===d.date)||d;
  const items=latest.items.map(x=>x.title===item.title&&!x.pic?{...x,image}:x);
  latest.items=items;D.updateDoc(ref,{items}).catch(e=>console.info('Image found but not cached in the library.',e));
 }catch(e){console.info('Related topic image was not available.',e);container.innerHTML='<div class="image-unavailable"><span>Couldn’t find a strong match automatically.</span><form class="image-search-form"><input class="image-query" type="search" placeholder="Search the person or subject" aria-label="Search for a topic image"><button type="submit" class="secondary">Find image</button></form><button type="button" class="quiet retry-image">Try automatic search again</button></div>';container.querySelector('.retry-image').onclick=()=>loadTopicImage(d,index,container,true)}
}
function renderTopicImage(container,image,d,index){
 container.innerHTML=`<div class="frame" style="--bg:url('${esc(encodeURI(decodeURI(image.url)).replace(/'/g,'%27'))}')"><img class="topic-image" src="${esc(image.url)}" alt="${esc(image.title||'Topic image')}" ></div><figcaption><span>Image: ${esc(image.author||'Wikimedia Commons contributor')} · ${esc(image.license||'See source')}</span><a href="${esc(image.page)}" target="_blank" rel="noopener noreferrer">Source ↗</a><button type="button" class="image-change">Change image</button><details class="manual-image-search"><summary>Search for a person or subject</summary><form class="image-search-form"><input class="image-query" type="search" placeholder="Enter a name or subject" aria-label="Search for a topic image" required><button type="submit" class="secondary">Find</button></form></details></figcaption>`;
 const tools=document.createElement('div');tools.className='img-tools';tools.innerHTML='<button type="button" title="Next picture" aria-label="Next picture">↻</button><button type="button" title="Search picture" aria-label="Search picture">⌕</button>';
 const [next,find]=tools.children;next.onclick=()=>loadTopicImage(d,index,container,true);find.onclick=()=>{const term=prompt('Picture of what?')?.trim();if(term)loadTopicImage(d,index,container,true,term)};
 container.querySelector('.frame').append(tools);
 const img=container.querySelector('img');img.onerror=()=>{container.innerHTML='<div class="image-unavailable"><span>This image could not be loaded.</span><form class="image-search-form"><input class="image-query" type="search" placeholder="Search the person or subject" aria-label="Search for a topic image"><button type="submit" class="secondary">Find image</button></form></div>';};
}
let flip=()=>{};
addEventListener('keydown',e=>{if((view==='read'||view==='random')&&!e.target.closest('input,textarea,select,.note-dock')&&!document.querySelector('dialog[open]')){if(e.key==='ArrowRight')flip(1);if(e.key==='ArrowLeft')flip(-1)}});
// ---- Daily reader ----
// Which topics have been opened, kept on this device only.
const readMarks=date=>{try{return new Set(JSON.parse(localStorage.getItem('dr-read'))?.[date]||[])}catch{return new Set()}};
const markRead=(date,title)=>{try{const all=JSON.parse(localStorage.getItem('dr-read'))||{};all[date]=[...new Set([...(all[date]||[]),title])];localStorage.setItem('dr-read',JSON.stringify(Object.fromEntries(Object.entries(all).sort().slice(-90))))}catch{}};
// Text size and colour of the reading page.
const SIZES=[.95,1.06,1.18,1.32], THEMES=[['light','Light'],['sepia','Sepia'],['night','Night']];
const prefs=(()=>{try{return {size:1,theme:'light',...JSON.parse(localStorage.getItem('dr-prefs'))}}catch{return {size:1,theme:'light'}}})();
const applyPrefs=()=>{document.body.style.setProperty('--dr-size',(SIZES[prefs.size]||SIZES[1])+'rem');document.body.dataset.drTheme=prefs.theme};
const savePrefs=()=>{applyPrefs();try{localStorage.setItem('dr-prefs',JSON.stringify(prefs))}catch{}};
const calm=()=>matchMedia('(prefers-reduced-motion:reduce)').matches;
// The new page glides in over the old one. Returns a function that finishes at once.
function glide(old,el,forward,done){
 const x=forward?48:-48,timing={duration:340,easing:'cubic-bezier(.2,.8,.2,1)',fill:'both'};
 const moves=[old.animate([{opacity:1,transform:'none'},{opacity:0,transform:`translateX(${-x/2}px)`}],{...timing,duration:200}),
  el.animate([{opacity:0,transform:`translateX(${x}px)`},{opacity:1,transform:'none'}],timing)];
 let over=false;
 const finish=()=>{if(over)return;over=true;moves.forEach(m=>m.cancel());done()};
 moves[1].onfinish=finish;return finish;
}
const dayName=d=>new Date(d+'T12:00').toLocaleDateString('en-IN',{weekday:'short',day:'numeric',month:'short'});

function read(d,start=0){stopWatching();view='read';document.body.classList.remove('topic-editing','home-screen','add-screen','ca-mode','reading');document.body.classList.add('dr');applyPrefs();app.scrollTop=0;
 const last=d.items.length;let editingTopic=false,arranging=false;const selectedForMove=new Set();record({v:'read',date:d.date,topic:Math.min(Math.max(0,start),last)});
 const num=i=>String(i+1).padStart(2,'0');
 const preview=x=>{const t=(x.points||[]).join(' · ');return t.length>150?t.slice(0,150)+'…':t};
 const overview=()=>{
  const seen=readMarks(d.date),done=d.items.filter(x=>seen.has(x.title)).length,next=d.items.findIndex(x=>!seen.has(x.title));
  const head=`<header class="dr-hero"><span class="dr-label">Daily edition</span><h1>${fullDate(d.date)}</h1><p>${last} ${last===1?'topic':'topics'} · ${done} read</p><div class="dr-hero-actions">${arranging?'':`<button type="button" class="dr-primary" data-p="${next<0?1:next+1}">${done&&next>=0?'Continue reading':next<0?'Read again':'Start reading'} →</button>`}<button type="button" data-arrange>${arranging?'✓ Done':'Manage topics'}</button></div></header>`;
  if(arranging)return head+`<div class="dr-manage-bar"><span class="edition-select-count">${selectedForMove.size} selected</span><button type="button" data-select-all>${selectedForMove.size===last?'Clear selection':'Select all'}</button><button type="button" class="dr-primary" data-move-selected${selectedForMove.size?'':' disabled'}>Move to date…</button></div><ol class="dr-manage">${d.items.map((x,i)=>`<li><input type="checkbox" data-select-topic="${i}" aria-label="Select ${esc(x.title)}"${selectedForMove.has(i)?' checked':''}><select data-pos="${i}" aria-label="Position of ${esc(x.title)}">${d.items.map((_,k)=>`<option value="${k}"${k===i?' selected':''}>${k+1}</option>`).join('')}</select><span>${esc(x.title)}</span><button type="button" data-move="${i},-1" aria-label="Move up"${i?'':' disabled'}>▲</button><button type="button" data-move="${i},1" aria-label="Move down"${i<last-1?'':' disabled'}>▼</button></li>`).join('')}</ol>`;
  return head+`<ol class="dr-cards">${d.items.map((x,i)=>`<li style="--i:${Math.min(i,12)}"><button type="button" data-p="${i+1}" class="${seen.has(x.title)?'seen':''}${headlineOnly(x)?' bare':''}"><span class="dr-num">${seen.has(x.title)?'✓':num(i)}</span><span class="dr-card-text"><strong>${esc(x.title)}</strong>${headlineOnly(x)?'<span class="bare-tag">Headline only</span>':`<span class="dr-preview">${esc(preview(x))}</span>`}</span><span class="dr-flags">${x.bookmarked?'<i title="Saved">★</i>':''}${x.notes?.length?'<i title="Has notes">📓</i>':''}</span></button></li>`).join('')}</ol>`;
 };
 const upNext=n=>n<last?`<button type="button" class="dr-next" data-p="${n+1}"><small>Up next</small><strong>${esc(d.items[n].title)}</strong><span aria-hidden="true">→</span></button>`
  :near(1)?`<button type="button" class="dr-next" data-flip="1"><small>Edition finished · next day</small><strong>${fullDate(near(1).date)}</strong><span aria-hidden="true">→</span></button>`
  :`<button type="button" class="dr-next" data-p="0"><small>Edition finished</small><strong>Back to all topics</strong><span aria-hidden="true">↑</span></button>`;
 const topic=n=>{const x=d.items[n-1];
  return `<div class="dr-sheet"><span class="dr-label">Topic ${n} of ${last}</span><h1>${esc(x.title)}</h1><figure class="topic-visual" data-date="${d.date}" data-topic="${n-1}"><div class="image-loading"><span class="image-pulse"></span><span>Finding a related image…</span></div></figure><div class="topic-content">${headlineOnly(x)?'<p class="dr-none">Only the headline is saved. Add your own point below, or use ⋯ → Edit topic.</p>':''}${points(x,true)}<details class="add-point"><summary>＋ Add my own point</summary><form class="point-form"><label for="personal-point">Add information you want to remember</label><textarea id="personal-point" maxlength="1200" placeholder="Write your note for this topic…" required></textarea><div class="point-actions"><small>Saved with this topic in your library.</small><button class="primary" type="submit">Save point</button></div></form></details></div><section class="dr-related" aria-label="Related"><h2>Related</h2>${noteTags(x)}${topicChips(x)}</section>${upNext(n)}</div>`};
 // A fault in tagging must never stop a news page from opening
 const sheet=n=>{const el=document.createElement('article');el.className='page';if(editingTopic&&n>0){el.classList.add('editing');openEditor(el,n-1);return el}try{el.innerHTML=n?topic(n):overview()}catch(e){console.error(e);el.innerHTML=`<h1>This page could not be opened</h1><p>${esc(e.message)}</p>`;return el}if(n>0)loadTopicImage(d,n-1,el.querySelector('.topic-visual'));return el};
 show(`<div class="dr-root"><div class="reader-top"><button type="button" class="dr-icon" id="back" aria-label="Back to library" title="Library">←</button><div class="reader-heading"><div class="reader-title">${dayName(d.date)}</div><div class="reader-count" aria-live="polite"></div></div><div class="reader-tools"><button type="button" id="bookmark" aria-label="Save topic">☆</button><details class="dr-pop dr-look"><summary aria-label="Text size and colour" title="Text size and colour">Aa</summary><div><span>Text size</span><div class="dr-seg"><button type="button" data-size="-1" aria-label="Smaller text">A−</button><button type="button" data-size="1" aria-label="Larger text">A+</button></div><span>Page colour</span><div class="dr-seg">${THEMES.map(([k,name])=>`<button type="button" data-theme="${k}">${name}</button>`).join('')}</div></div></details><details class="dr-pop reader-more"><summary aria-label="More actions" title="More">⋯</summary><div><button type="button" id="notes-btn">📓 Notes</button><button type="button" id="edit-topic">✎ Edit topic</button><button type="button" id="move-topic">Move this topic to date…</button><button type="button" id="move-edition">Move this edition to date…</button><button type="button" id="del-topic">Delete topic</button><button type="button" id="del">Delete edition</button></div></details></div><div class="reader-progress"><i></i></div></div>
 <div class="dr-body"><aside class="dr-rail" aria-label="Topics in this edition"></aside><div class="book"></div></div>
 <div class="reader-controls"><button type="button" id="prev"></button><button type="button" id="toc">☰ Topics</button><button type="button" class="dr-primary" id="nxt"></button></div>
 <dialog class="dr-drawer" aria-label="Topics in this edition"><header><strong>Topics</strong><button type="button" data-close aria-label="Close">✕</button></header><nav></nav></dialog></div>`);
 const book=$('.book'),rail=$('.dr-rail'),drawer=$('.dr-drawer');let n=Math.min(Math.max(0,start),last),finishTurn=null;
 const first=sheet(n);first.classList.add('dr-enter');book.append(first);
 const list=()=>{const seen=readMarks(d.date);return `<button type="button" data-jump="0"${n===0?' class="on" aria-current="page"':''}><span class="dr-num">☰</span><span>All topics</span></button>`+d.items.map((x,i)=>`<button type="button" data-jump="${i+1}" class="${n===i+1?'on':''}${seen.has(x.title)?' seen':''}"${n===i+1?' aria-current="page"':''}><span class="dr-num">${seen.has(x.title)?'✓':num(i)}</span><span>${esc(x.title)}</span></button>`).join('')};
 const drawRail=()=>{const top=rail.scrollTop;rail.innerHTML=list();rail.scrollTop=top;const on=rail.querySelector('.on');if(on){const r=rail.getBoundingClientRect(),o=on.getBoundingClientRect();if(o.top<r.top)rail.scrollTop-=r.top-o.top+8;else if(o.bottom>r.bottom)rail.scrollTop+=o.bottom-r.bottom+8}};
 // Redraws the open page without losing the reader's place
 const redraw=()=>{finishTurn?.();const top=book.querySelector('.page')?.scrollTop||0;book.replaceChildren(sheet(n));book.firstChild.scrollTop=top;mark()};
 const backFromEdit=()=>{if(confirm('Discard your changes?'))stopEditing(true);else openLayer(backFromEdit)};
 const stopEditing=fromBack=>{if(fromBack!==true)closeLayer();editingTopic=false;document.body.classList.remove('topic-editing');redraw()};
 const openEditor=(el,at)=>topicEditor(el,{title:d.items[at].title,points:d.items[at].points||[],toast,cancel:stopEditing,save:async(title,points,shot)=>{
  const pic=shot?keepPicture(shot):'';
  const latest=days.find(x=>x.date===d.date)||d,items=latest.items.map((x,i)=>i===at?{...x,title,points,...(pic?{pic}:{})}:x);
  try{await settle(D.updateDoc(D.doc(col('days'),d.date),{items}));latest.items=items;d.items=items;if(el.isConnected)stopEditing();toast('Topic contents updated.');return true}
  catch(e){console.error(e);toast('Could not save these edits. Please retry.');return false}
 }});
 // Moves one news item to a new place in this edition
 const moveTopic=(from,to)=>{
  const latest=days.find(x=>x.date===d.date)||d,items=[...latest.items];
  if(to<0||to>=items.length||to===from)return;
  items.splice(to,0,items.splice(from,1)[0]);latest.items=items;d.items=items;
  selectedForMove.clear();redraw();
  D.updateDoc(D.doc(col('days'),d.date),{items}).catch(e=>{console.error(e);toast('Could not save the new order. Please retry.')});
 };
 const changeLinks=async(at,change,message)=>{
  const latest=days.find(x=>x.date===d.date)||d,items=latest.items.map((x,i)=>i===at?{...x,notes:change(x.notes||[])}:x);
  try{await settle(D.updateDoc(D.doc(col('days'),d.date),{items}));latest.items=items;d.items=items;redraw();toast(message)}
  catch(e){console.error(e);toast('Could not save the link. Please retry.')}
 };
 const near=k=>days[days.findIndex(x=>x.date===d.date)+k];
 const chooseMoveDate=()=>new Promise(resolve=>{
  const dialog=document.createElement('dialog');dialog.style.cssText='width:min(420px,calc(100vw - 32px));border:1px solid #ddd6fb;border-radius:16px;padding:20px;color:#20284a;box-shadow:0 18px 60px #1114';
  dialog.innerHTML=`<form method="dialog"><h2 style="margin:0 0 8px">Move to another date</h2><p style="margin:0 0 12px">Choose the edition date for the moved news.</p><label style="display:grid;gap:6px">Edition date<input class="field" type="date" name="target" required value="${localToday()}"></label><div style="display:flex;justify-content:flex-end;gap:8px;margin-top:16px"><button type="submit" value="cancel">Cancel</button><button type="submit" class="primary" value="move">Move</button></div></form>`;
  document.body.append(dialog);dialog.addEventListener('close',()=>{const value=dialog.returnValue==='move'?dialog.querySelector('[name=target]').value:'';dialog.remove();resolve(value)},{once:true});dialog.showModal();
 });
 const moveToDate=async(indexes=null)=>{
  if(indexes!==null&&!indexes.length)return toast('Select at least one news item.');
  const target=await chooseMoveDate();if(!target)return;
  if(target===d.date)return toast('Choose a different date.');
  const source=days.find(x=>x.date===d.date)||d,chosen=indexes===null?source.items.map((_,i)=>i):[...new Set(indexes)].filter(i=>i>=0&&i<source.items.length).sort((a,b)=>a-b),moving=chosen.map(i=>source.items[i]);
  if(!moving.length||moving.some(x=>!x))return toast('The selected news could not be found.');
  const destination=days.find(x=>x.date===target),destinationItems=[...(destination?.items||[]),...moving];
  const chosenSet=new Set(chosen),remaining=source.items.filter((_,i)=>!chosenSet.has(i));
  const label=fullDate(target),kind=indexes===null?'the whole edition':moving.length===1?'this topic':`${moving.length} selected topics`;
  if(!confirm(`Move ${kind} to ${label}?${destination?` It will be added after the ${destination.items.length} topic${destination.items.length===1?'':'s'} already there.`:''}`))return;
  try{
   finishTurn?.();const batch=D.writeBatch(db),sourceRef=D.doc(col('days'),d.date),targetRef=D.doc(col('days'),target);
   batch.set(targetRef,{date:target,items:destinationItems},{merge:true});
   if(remaining.length)batch.set(sourceRef,{date:d.date,items:remaining},{merge:true});else batch.delete(sourceRef);
   await settle(batch.commit());
   const moved={...(destination||{}),date:target,items:destinationItems},nextDays=days.filter(x=>x.date!==target&&x.date!==d.date);
   if(remaining.length)nextDays.push({...source,date:d.date,items:remaining});nextDays.push(moved);days=nextDays.sort((a,b)=>a.date.localeCompare(b.date));
   const movedStart=destination?.items?.length||0;toast(indexes===null?'Edition moved.':moving.length===1?'Topic moved.':`${moving.length} topics moved.`);read(moved,indexes===null?0:movedStart);
  }catch(error){console.error(error);toast('Could not move the news. It is still in the original edition.')}
 };
 // Saves a change to the reader's own notes on one topic, then redraws that page.
 const changeNotes=async(at,change,message)=>{
  finishTurn?.();
  const latest=days.find(x=>x.date===d.date)||d,items=latest.items.map((x,i)=>i===at?{...x,extraPoints:change([...(x.extraPoints||[])])}:x);
  try{await settle(D.updateDoc(D.doc(col('days'),d.date),{items}));latest.items=items;d.items=items;redraw();toast(message)}
  catch(e){console.error(e);toast('Could not save your note. Check your connection and retry.')}
 };

 const mark=()=>{
  const back=n===0&&near(-1),on=n===last&&near(1);
  $('#prev').disabled=n===0&&!near(-1);$('#prev').textContent=back?'‹ Previous day':'‹ Previous';
  $('#nxt').disabled=n===last&&!near(1);$('#nxt').textContent=on?'Next day ›':n===0?'Start ›':'Next ›';
  $('.reader-count').textContent=n?`${n} of ${last}`:`${last} ${last===1?'topic':'topics'}`;
  $('.reader-progress i').style.transform=`scaleX(${last?n/last:1})`;
  for(const id of ['bookmark','edit-topic','del-topic','move-topic'])$('#'+id).hidden=n===0;
  const saved=n>0&&!!d.items[n-1].bookmarked,star=$('#bookmark');star.textContent=saved?'★':'☆';star.setAttribute('aria-pressed',saved);star.title=saved?'Saved topic':'Save topic';
  document.body.classList.toggle('dr-overview',n===0);
  document.querySelectorAll('[data-theme]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.theme===prefs.theme));
  $('[data-size="-1"]').disabled=prefs.size<=0;$('[data-size="1"]').disabled=prefs.size>=SIZES.length-1;
  if(n>0)markRead(d.date,d.items[n-1].title);
  drawRail();
 };
 const updateMoveSelection=()=>{const count=selectedForMove.size,label=book.querySelector('.edition-select-count'),move=book.querySelector('[data-move-selected]'),all=book.querySelector('[data-select-all]');if(label)label.textContent=`${count} selected`;if(move)move.disabled=!count;if(all)all.textContent=count===d.items.length?'Clear selection':'Select all'};
 const go2=to=>{
  if(editingTopic||to<0||to>last||to===n)return;
  finishTurn?.();
  const fwd=to>n,old=book.querySelector(':scope>.page'),el=sheet(to);n=to;el.classList.add('dr-enter');topicShown(n);book.append(el);mark();
  if(calm()){old.remove();return}
  finishTurn=glide(old,el,fwd,()=>{old.remove();finishTurn=null});
 };
 flip=step=>{if(editingTopic)return;const to=n+step;if(to>=0&&to<=last)return go2(to);const o=near(step);if(o&&!finishTurn)read(o,step<0?o.items.length:0)};mark();
 $('#prev').onclick=()=>flip(-1);$('#nxt').onclick=()=>flip(1);
 const jumpTo=e=>{const b=e.target.closest('[data-jump]');if(b)go2(+b.dataset.jump);return b};
 rail.onclick=jumpTo;
 // On a phone the topic list is a sheet that slides up
 $('#toc').onclick=()=>{drawer.querySelector('nav').innerHTML=list();drawer.showModal();drawer.querySelector('.on')?.scrollIntoView({block:'center'})};
 drawer.onclick=e=>{if(e.target===drawer||e.target.closest('[data-close]')||jumpTo(e))drawer.close()};
 const closePops=except=>document.querySelectorAll('.dr-pop[open]').forEach(p=>{if(p!==except)p.open=false});
 const outside=e=>closePops(e.target.closest('.dr-pop'));
 document.addEventListener('click',outside);stopWatching=()=>document.removeEventListener('click',outside);
 $('.reader-more>div').onclick=()=>closePops();
 $('.dr-look>div').onclick=e=>{const b=e.target.closest('button');if(!b)return;if(b.dataset.size)prefs.size=Math.max(0,Math.min(SIZES.length-1,prefs.size+ +b.dataset.size));else prefs.theme=b.dataset.theme;savePrefs();mark()};
 $('#edit-topic').onclick=()=>{if(n===0)return;finishTurn?.();editingTopic=true;openLayer(backFromEdit);document.body.classList.add('topic-editing');book.replaceChildren(sheet(n));scrollTo(0,0)};
 $('#bookmark').onclick=async()=>{if(n===0)return;const latest=days.find(x=>x.date===d.date)||d,items=latest.items.map((x,i)=>i===n-1?{...x,bookmarked:!x.bookmarked}:x);latest.items=items;d.items=items;mark();try{await settle(D.updateDoc(D.doc(col('days'),d.date),{items}));toast(items[n-1].bookmarked?'Topic saved for revision.':'Topic removed from saved topics.')}catch(e){console.error(e);toast('Could not save this topic. Please retry.')}};
 book.onchange=e=>{const pick=e.target.closest('[data-select-topic]');if(pick){const index=+pick.dataset.selectTopic;if(pick.checked)selectedForMove.add(index);else selectedForMove.delete(index);updateMoveSelection();return}const s=e.target.closest('[data-pos]');if(s)moveTopic(+s.dataset.pos,+s.value);const l=e.target.closest('[data-link]');if(l?.value){finishTurn?.();changeLinks(n-1,a=>[...new Set([...a,l.value])],'Note linked.')}};
 book.onclick=e=>{
  if(e.target.closest('[data-select-all]')){if(selectedForMove.size===d.items.length)selectedForMove.clear();else d.items.forEach((_,i)=>selectedForMove.add(i));book.querySelectorAll('[data-select-topic]').forEach(c=>c.checked=selectedForMove.has(+c.dataset.selectTopic));updateMoveSelection();return}
  if(e.target.closest('[data-move-selected]')){moveToDate([...selectedForMove].sort((a,b)=>a-b));return}
  if(e.target.closest('[data-arrange]')){arranging=!arranging;redraw();return}
  const move=e.target.closest('[data-move]');if(move){const [i,k]=move.dataset.move.split(',').map(Number);moveTopic(i,i+k);return}
  const note_=e.target.closest('[data-note]');if(note_)return openNotes(note_.dataset.note);
  const un=e.target.closest('[data-unlink]');if(un)return changeLinks(n-1,a=>a.filter(id=>id!==un.dataset.unlink),'Note unlinked.');
  const place=e.target.closest('[data-atlas]');
  if(place){const [m,t,i]=place.dataset.atlas.split(',');if(m==='who'){go('booster');boosterView(app,esc,t);return}go(m==='wb'?'bengal':'rivers');riversView(app,m,{t,i:+i});return}
  const note=e.target.closest('li.mine');
  if(note){
   const k=+note.dataset.mine,at=n-1;
   if(e.target.closest('[data-mine-edit]')){note.innerHTML=`<form class="mine-form"><textarea maxlength="1200" required aria-label="Edit your note">${esc(d.items[at].extraPoints[k])}</textarea><span class="mine-actions"><button type="submit" class="primary">Save</button><button type="button" data-mine-cancel>Cancel</button></span></form>`;note.querySelector('textarea').focus();return}
   if(e.target.closest('[data-mine-del]')){if(confirm('Delete this note?'))changeNotes(at,list=>list.filter((_,i)=>i!==k),'Note deleted.');return}
   if(e.target.closest('[data-mine-cancel]')){redraw();return}
  }
  if(e.target.closest('[data-flip]'))return flip(1);
  const t=e.target.closest('[data-p]');if(t)go2(+t.dataset.p);};
 book.onsubmit=async e=>{if(e.target.matches('.image-search-form')){e.preventDefault();const term=e.target.querySelector('.image-query').value.trim();if(term)loadTopicImage(d,n-1,e.target.closest('.topic-visual'),true,term);return}if(!e.target.matches('.point-form,.mine-form'))return;e.preventDefault();const text=e.target.querySelector('textarea').value.trim();if(!text)return;if(e.target.matches('.mine-form')){const k=+e.target.closest('li.mine').dataset.mine;changeNotes(n-1,list=>(list[k]=text,list),'Note updated.')}else changeNotes(n-1,list=>[...list,text],'Your note was added.')};
 let x0,y0;book.ontouchstart=e=>{x0=e.target.closest('textarea,input,select,.topic-note-tags,.dr-manage')?NaN:e.touches[0].clientX;y0=e.touches[0].clientY};
 book.ontouchend=e=>{const dx=e.changedTouches[0].clientX-x0,dy=e.changedTouches[0].clientY-y0;if(Math.abs(dx)>60&&Math.abs(dx)>Math.abs(dy)*1.5)flip(dx<0?1:-1)};
 $('#del-topic').onclick=async()=>{
  if(n===0)return;finishTurn?.();
  const latest=days.find(x=>x.date===d.date)||d,at=n-1;
  if(latest.items.length===1)return toast('This is the only topic. Use Delete edition instead.');
  if(!confirm(`Delete the topic “${latest.items[at].title}”?`))return;
  const items=latest.items.filter((x,i)=>i!==at);
  const gone=latest.items[at];
  try{await settle(D.updateDoc(D.doc(col('days'),d.date),{items}));dropPictures([gone]);latest.items=items;d.items=items;read(latest,Math.min(at+1,items.length));toast('Topic deleted.')}
  catch(e){console.error(e);toast('Could not delete this topic. Please retry.')}
 };
 $('#back').onclick=()=>go('library');
 $('#notes-btn').onclick=()=>shutNotes?closeNotes():openNotes();
 $('#move-topic').onclick=()=>moveToDate([n-1]);$('#move-edition').onclick=()=>moveToDate(null);
 $('#del').onclick=async()=>{if(confirm(`Delete the ${fullDate(d.date)} edition and all its notes?`)){try{const items=(days.find(x=>x.date===d.date)||d).items;await settle(D.deleteDoc(D.doc(col('days'),d.date)));dropPictures(items);toast('Edition deleted.');go('library')}catch(e){console.error(e);toast('Could not delete this edition. Please retry.')}}};
}

const dateStep=(date,amount)=>{if(!/^\d{4}-\d{2}-\d{2}$/.test(date||''))return '';const [y,m,d]=date.split('-').map(Number);return new Date(Date.UTC(y,m-1,d+amount)).toISOString().slice(0,10)};
// Today in the device's own time zone (toISOString gives the UTC date, which is yesterday early in the morning in India).
const localToday=()=>{const d=new Date();return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`};
// Appends one topic without replacing the edition. Resolves false if the server has not confirmed yet (offline).
const addTopic=(date,item)=>settle(D.setDoc(D.doc(col('days'),date),{date,items:D.arrayUnion(item)},{merge:true}));
// Asks what to do when the date already has an edition. Resolves 'merge', 'replace' or ''.
function askMerge(date,had,got){return new Promise(done=>{
 const box=document.createElement('dialog');box.style.cssText='max-width:420px;border:0;border-radius:16px;padding:22px';
 box.innerHTML=`<h2>${date} already has ${had} topics</h2><p>Merge keeps them, with your stars and notes, and adds the ${got} from this PDF. Replace deletes them.</p><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="primary" value="merge">Merge</button><button value="replace">Replace</button><button value="">Cancel</button></div>`;
 document.body.append(box);const end=(v,fromBack)=>{if(!fromBack)closeLayer();box.close();box.remove();done(v)};openLayer(()=>end('',true));
 box.onclick=e=>{const b=e.target.closest('button');if(b)end(b.value)};box.oncancel=e=>{e.preventDefault();end('')};box.showModal();
})}
function add(){
 show(`<header class="d-head add-head"><div><h1>Add current affairs</h1><p>Upload a daily PDF, type one news item, or build one from screenshots.</p></div></header><section class="card upload-card"><div class="upload-zone" id="drop"><div><div class="upload-icon">↑</div><h2>Drop your PDF here</h2><p>or choose a file from your device</p><button class="secondary choose" type="button">Choose PDF</button></div><input type="file" id="f" accept="application/pdf"></div><div class="upload-foot"><span>PDF files only</span><span>·</span><span>Files are read in your browser</span></div></section><div id="pre"></div>`);
 const uploadCard=app.querySelector('.upload-card'),pre=$('#pre'),manual=document.createElement('button'),questionButton=document.createElement('button'),pdfMode=document.createElement('button'),modes=document.createElement('div');
 modes.className='add-mode-tabs';pdfMode.type=manual.type=questionButton.type='button';pdfMode.className=manual.className=questionButton.className='add-mode-button';pdfMode.textContent='Upload PDF';manual.textContent='Add news';questionButton.textContent='Add current affairs';
 modes.append(pdfMode,manual,questionButton);app.querySelector('.add-head').after(modes);pdfMode.classList.add('active');
 const showPdf=()=>{input.value='';document.body.classList.remove('ca-mode');uploadCard.hidden=false;pre.innerHTML='';modes.querySelectorAll('button').forEach(x=>x.classList.toggle('active',x===pdfMode))};
 pdfMode.onclick=()=>{if(!keepReview())showPdf()};
 const input=$('#f'),zone=$('#drop');
 app.querySelector('.choose').onclick=()=>input.click();input.hidden=true;
 manual.onclick=()=>{
  if(keepReview())return;
  document.body.classList.remove('ca-mode');
  uploadCard.hidden=true;modes.querySelectorAll('button').forEach(x=>x.classList.toggle('active',x===manual));const today=localToday();
  pre.innerHTML=`<section class="card manual-news"><div class="manual-news-heading"><div><span class="eyebrow">Add one item without a PDF</span><h2>News entry</h2></div><button class="quiet" type="button" id="manual-cancel">Cancel</button></div><form id="manual-news-form"><label for="manual-date">Edition date</label><input type="date" id="manual-date" value="${today}" required><label for="manual-title">News title</label><input id="manual-title" maxlength="240" placeholder="Enter the headline" required><label for="manual-points">Exam points <small>one point per line</small></label><textarea id="manual-points" rows="7" maxlength="6000" placeholder="Add the key facts you want to remember"></textarea><div class="manual-news-actions"><small>If this date already has an edition, the news will be added to it.</small><button class="primary" type="submit">Save news</button></div></form></section>`;
  $('#manual-cancel').onclick=showPdf;
  const form=$('#manual-news-form'),head=$('#manual-title'),body=$('#manual-points');
  const remember=()=>{try{localStorage.setItem('manual-news',JSON.stringify({title:head.value,points:body.value}))}catch{}};
  try{const kept=JSON.parse(localStorage.getItem('manual-news'));head.value=kept?.title||'';body.value=kept?.points||''}catch{}
  form.oninput=remember;
  $('#manual-news-form').onsubmit=async e=>{e.preventDefault();const date=$('#manual-date').value,title=$('#manual-title').value.trim(),points=$('#manual-points').value.split(/\r?\n/).map(x=>x.replace(/^\s*[•●▪◦‣*-]\s*/,'').trim()).filter(Boolean);if(!date||!title)return toast('Enter a date and news title.');const submit=e.target.querySelector('[type=submit]');submit.disabled=true;submit.textContent='Saving…';
   try{const synced=await addTopic(date,{title,points});popup(synced?`News added to ${fullDate(date)}.`:'Saved on this device. It will sync when you are online.');localStorage.removeItem('manual-news');$('#manual-title')&&($('#manual-title').value='',$('#manual-points').value='',$('#manual-title').focus())}
   catch(error){console.error(error);toast('Could not save this news. Check your connection and try again.')}
   finally{submit.disabled=false;submit.textContent='Save news'}
  };
 };
 questionButton.onclick=()=>{
  if(keepReview())return;pre.innerHTML='';
  uploadCard.hidden=true;modes.querySelectorAll('button').forEach(x=>x.classList.toggle('active',x===questionButton));
  document.body.classList.add('ca-mode');
  currentAffairsView(pre,{toast,popup,keepPicture,fullDate,today:localToday,save:addTopic,back:showPdf});
 };
 input.onchange=e=>{if(e.target.files?.[0])preview(e.target.files[0])};
 ['dragenter','dragover'].forEach(type=>zone.addEventListener(type,e=>{e.preventDefault();zone.classList.add('drag')}));
 ['dragleave','drop'].forEach(type=>zone.addEventListener(type,e=>{e.preventDefault();zone.classList.remove('drag')}));
 zone.addEventListener('drop',e=>{const file=e.dataTransfer.files?.[0];if(file)preview(file)});
 async function preview(file){
  if(file.type!=='application/pdf'&&!file.name.toLowerCase().endsWith('.pdf'))return toast('Choose a PDF file.');
  input.value='';uploadCard.hidden=true;modes.querySelectorAll('button').forEach(x=>x.classList.toggle('active',x===pdfMode));
  const pre=$('#pre');pre.innerHTML='<div class="spin"></div><p class="loading-copy">Reading the PDF and arranging its topics…</p>';
  try{
   const r=await parse(file);if(!r.items.length)throw Error('No English topics were found in this PDF.');
   let editing=false,editionDate=r.date||localToday(),mergeTo={};
   const previousEdition=()=>days.find(d=>d.date===dateStep(editionDate,-1))||null;
   const mergeControl=(i,previous)=>previous?`<label class="merge-control">Save this topic <select data-merge="${i}"><option value="" ${mergeTo[i]?'':'selected'}>in this edition</option>${previous.items.map((x,j)=>`<option value="${j}" ${String(mergeTo[i])===String(j)?'selected':''}>with ${esc(x.title)}</option>`).join('')}</select></label>`:'';
   const rememberDate=()=>{if($('#dt'))editionDate=$('#dt').value};
   const syncEdits=()=>{if(!editing)return;pre.querySelectorAll('.edit-topic').forEach(el=>{const i=+el.dataset.i;r.items[i].title=el.querySelector('.edit-title').value.trim();r.items[i].points=el.querySelector('.edit-points').value.split(/\r?\n/).map(p=>p.replace(/^\s*[•●▪◦‣-]\s*/,'').trim()).filter(Boolean)})};
   const drawPreview=()=>{
    const previous=previousEdition(),sourceLabel=r.format==='exam-key-points'?'Exam key points only':`${r.items.length} topics found · English text`;
    pre.innerHTML=`<div class="preview-top"><div><span class="eyebrow">Review before saving</span><h2>${esc(file.name)}</h2><p>${sourceLabel}</p></div><button class="quiet" id="clear-preview">Choose another</button></div><div class="preview-tools"><label class="field-label" for="dt">Edition date</label><input class="field" type="date" id="dt" value="${editionDate}"><div class="preview-tool-buttons"><button class="secondary" id="toggle-edit">${editing?'Done editing':'Edit all extracted text'}</button><button class="secondary" id="add-topic">＋ Add a topic</button></div><p class="edit-hint">Correct headings and points here before saving. Each point goes on its own line.</p>${previous?`<p class="merge-hint">You can send a topic to the edition from ${fullDate(previous.date)}. This is available only for the immediately previous date.</p>`:''}</div><div class="preview-scroll">${editing?r.items.map((x,i)=>`<section class="import-topic"><section class="edit-topic" data-i="${i}"><div class="edit-topic-head"><span class="note-num">${String(i+1).padStart(2,'0')}</span><label>Topic heading<input class="field edit-title" value="${esc(x.title)}"></label><button class="remove-topic" type="button" data-remove="${i}" aria-label="Remove topic ${i+1}">Remove</button></div><label class="field-label">Points <span class="label-help">one per line</span></label><textarea class="field edit-points" rows="${Math.max(3,Math.min(8,(x.points||[]).length+1))}">${esc((x.points||[]).join('\n'))}</textarea></section>${mergeControl(i,previous)}</section>`).join(''):r.items.map((x,i)=>`<section class="import-topic">${card(x,i)}${mergeControl(i,previous)}</section>`).join('')}</div><div class="preview-actions"><small>Topics marked for merging are added to the selected previous topic and omitted from today’s edition.</small><button class="primary" id="save">Save ${r.items.length} topics</button></div>`;
    $('#clear-preview').onclick=()=>{input.value='';showPdf()};
    $('#toggle-edit').onclick=()=>{rememberDate();syncEdits();editing=!editing;drawPreview()};
    $('#dt').onchange=()=>{syncEdits();editionDate=$('#dt').value;mergeTo={};drawPreview()};
    pre.querySelectorAll('[data-merge]').forEach(select=>select.onchange=()=>{mergeTo[select.dataset.merge]=select.value});
    $('#add-topic').onclick=()=>{rememberDate();syncEdits();r.items.push({title:'New topic',points:[]});editing=true;drawPreview();pre.querySelector('.edit-topic:last-child .edit-title')?.focus()};
    if(!editing)pre.querySelectorAll('.import-topic').forEach((section,i)=>{const remove=document.createElement('button');remove.type='button';remove.className='remove-topic remove-import-topic';remove.dataset.remove=String(i);remove.textContent='Delete news';remove.setAttribute('aria-label',`Delete ${r.items[i].title}`);section.append(remove)});
    pre.querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>{rememberDate();syncEdits();r.items.splice(+b.dataset.remove,1);mergeTo={};drawPreview()});
    $('#save').onclick=async()=>{syncEdits();const date=$('#dt').value;if(!date)return toast('Choose the edition date first.');
     if(r.items.some(x=>!x.title.trim()))return toast('Every topic needs a heading before saving.');
     if(!r.items.length)return toast('Add at least one topic before saving.');
     const previous=days.find(d=>d.date===dateStep(date,-1))||null,choices=Object.entries(mergeTo).filter(([,target])=>target!==''),kept=r.items.filter((_,i)=>mergeTo[i]==null||mergeTo[i]==='');
     if(choices.length&&!previous)return toast('Merging is only available with an edition from the immediately previous date.');
     const old=days.find(d=>d.date===date);let final=kept;
     if(old&&kept.length){
      const way=await askMerge(fullDate(date),old.items.length,kept.length);if(!way)return;
      if(way==='replace')var replaced=old.items;
      if(way==='merge'){
       final=old.items.map(x=>({...x,points:[...(x.points||[])]}));
       const key=x=>x.title.toLowerCase().replace(/\W+/g,' ').trim();
       for(const item of kept){const same=final.find(x=>key(x)===key(item));if(same)same.points=[...new Set([...same.points,...(item.points||[])])];else final.push(item)}
      }
     }
     if(!kept.length&&!choices.length)return toast('Choose at least one topic to save.');
     busy('Saving your edition…');
     try{
      const batch=D.writeBatch(db);
      if(choices.length){
       const updated=previous.items.map(x=>({...x,points:[...(x.points||[])]}));
       for(const [source,target] of choices){const destination=updated[Number(target)],incoming=r.items[Number(source)];if(!destination||!incoming)continue;const seen=new Set(destination.points);for(const point of incoming.points||[])if(!seen.has(point)){destination.points.push(point);seen.add(point)}}
       batch.update(D.doc(col('days'),previous.date),{items:updated});
      }
      if(kept.length)batch.set(D.doc(col('days'),date),{date,items:final});
      const synced=await settle(batch.commit());
      if(replaced)dropPictures(replaced);
      const summary=[kept.length?`${kept.length} topics saved for ${fullDate(date)}`:'',choices.length?`${choices.length} topic${choices.length===1?'':'s'} added to the previous edition`:''].filter(Boolean).join('; ');
      $('#pre')?.replaceChildren();go('add');popup(summary+(synced?'.':'. Saved on this device; it will sync when you are online.'))
     }
     catch(x){console.error(x);go('add');toast('Could not save this PDF. Check your connection and try again.')}
    };
   };
   drawPreview();
  }catch(x){pre.innerHTML=`<div class="empty"><div class="empty-mark">!</div><h2>We could not read this PDF</h2><p>${esc(x.message||'Try a different file.')}</p><button class="secondary" id="try-again">Choose another file</button></div>`;$('#try-again').onclick=()=>{input.value='';showPdf()}}
 }
}
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');
addEventListener('unhandledrejection',e=>toast('Something went wrong: '+(e.reason?.message||e.reason)));
// Shows any code error on the screen, so it can be read without opening developer tools. Tap it to close.
addEventListener('error',e=>{
 if(!e.message||document.querySelector('.error-note'))return;
 const box=document.createElement('button');box.type='button';box.className='error-note';
 box.style.cssText='position:fixed;z-index:50;left:12px;right:12px;bottom:12px;text-align:left;background:#fde8e8;border:2px solid #b42318;color:#5c130d;padding:12px';
 box.textContent=`Error: ${e.message} (${(e.filename||'').split('/').pop()}, line ${e.lineno})`;
 box.onclick=()=>box.remove();document.body.append(box);
});
