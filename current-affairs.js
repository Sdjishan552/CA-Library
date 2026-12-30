// Add Current Affairs: title and content, each typed or read from a cropped image, in either order.
import {allDrafts,putDraft,removeDraft} from './drafts.js';
import {openLayer,closeLayer} from './back.js';

const OCR_URL='https://cdn.jsdelivr.net/npm/tesseract.js@5/dist/tesseract.min.js';
const PARTS=[
 {key:'title',name:'Title',field:'<input class="field ca-text" id="ca-title" maxlength="240" placeholder="Type the news headline" aria-label="Title text">'},
 {key:'content',name:'Content',field:'<textarea class="ca-text" id="ca-content" maxlength="8000" placeholder="Type the key points, one per line" aria-label="Content text"></textarea>'}
];

let loading;
function loadOcr(){
 if(window.Tesseract)return Promise.resolve();
 return loading??=new Promise((resolve,reject)=>{
  const s=document.createElement('script');s.src=OCR_URL;s.onload=resolve;
  s.onerror=()=>{s.remove();loading=null;reject(Error('Could not load text recognition. Check your connection.'))};
  document.head.append(s);
 });
}

// Removes video-banner text and stray slide numbers. "LIVE" is matched in capitals only,
// so an ordinary sentence containing "live" is not cut off.
const cleanLines=raw=>raw.split(/\r?\n/).map(l=>l
 .replace(/LIVE CURRENT AFFAIRS BY.*?(?=LIVE AT|$)/i,' ')
 .replace(/LIVE AT\s+\d{1,2}:\d{2}(?:\s*[AP]M)?/i,' ')
 .replace(/\bLIVE\b.*$/,'')
 .replace(/^\d{1,3}(?:\s+\d{1,3})+\s*/,'')
 .replace(/\s+/g,' ').trim())
 .filter(l=>l&&!/^(?:\d{1,3}|Revision\s*\/?|Current Affairs|Important Days\s*\/?)$/i.test(l));

// One point per line. A line starting with a small letter is the wrapped end of the line above.
const toPoints=lines=>lines.reduce((out,l)=>{
 if(out.length&&/^[a-z]/.test(l))out[out.length-1]+=' '+l;
 else out.push(l.replace(/^[•●▪◦‣»*-]\s*/,''));
 return out;
},[]).join('\n');

// Phones (upright or sideways): the page scrolls normally and the whole screenshot is shown before cropping.
const PHONE='(max-width:799px), (pointer:coarse) and (max-height:600px)';
document.head.insertAdjacentHTML('beforeend',`<style>
@media ${PHONE}{
 html,body.ca-mode{height:auto!important;max-height:none!important;overflow-y:auto!important}
 body.ca-mode :is(#app,#pre,.ca-book,.ca-pages,form.ca,.ca-grid,.ca-part,.ca-crop){height:auto!important;min-height:0!important;max-height:none!important;overflow:visible!important}
 body.ca-mode #app{padding-bottom:calc(110px + env(safe-area-inset-bottom))!important}
 body.ca-mode .ca-grid{display:flex!important;flex-direction:column}
 body.topic-editing .page.editing{overflow-y:auto!important}
 .ca-stage{flex:none!important;min-height:0!important;max-height:none!important}
 .ca-stage canvas{max-width:none!important;max-height:none!important;touch-action:none}
}
</style>`);

// Asks what to do with typed text when a screenshot has been read. Resolves 'both', 'replace' or ''.
const askText=name=>new Promise(done=>{
 const box=document.createElement('dialog');box.style.cssText='max-width:min(420px,92vw);border:0;border-radius:16px;padding:22px';
 box.innerHTML=`<h2>The ${name} box already has text</h2><p>What should happen to the text read from your screenshot?</p><div style="display:flex;flex-direction:column;gap:8px"><button type="button" class="primary" value="both">Keep my text and add screenshot text below</button><button type="button" value="replace">Remove my text, keep only screenshot text</button><button type="button" value="">Cancel (keep only my text)</button></div>`;
 if(name==='title')box.querySelector('[value=both]').textContent='Keep my text and add screenshot text after it';
 document.body.append(box);
 const end=(v,fromBack)=>{if(!fromBack)closeLayer();box.close();box.remove();done(v)};
 openLayer(()=>end('',true));
 box.onclick=e=>{const b=e.target.closest('button');if(b)end(b.value)};
 box.oncancel=e=>{e.preventDefault();end('')};
 box.showModal();
});

// The Title and Content sections, each with its text box, image drop zone and crop tool.
const sections=()=>`<div class="ca-grid">${PARTS.map(p=>`<section class="ca-part" data-part="${p.key}" tabindex="-1" aria-label="${p.name}">
  <div class="ca-head"><h2>${p.name}</h2><button type="button" class="ca-big" aria-pressed="false">Enlarge</button></div>
  ${p.field}
  <div class="ca-drop" tabindex="0">
   <span>Press <kbd>Ctrl</kbd> + <kbd>V</kbd> to paste a screenshot</span>
   <label class="ca-file">Choose image<input type="file" accept="image/*"></label>
  </div>
  <div class="ca-crop" hidden>
   <div class="ca-stage"><canvas tabindex="0" aria-label="${p.name} image crop. Arrow keys move the selection."></canvas></div>
   <p class="ca-hint">Drag over the text and let go to read it. With a crop selected, arrow keys move it (Shift is faster).</p>
   <div class="ca-actions">
    <button type="button" data-act="clear">Clear crop</button>
    <label class="ca-file">Replace<input type="file" accept="image/*"></label>
    <button type="button" class="quiet" data-act="remove">Remove image</button>
   </div>
  </div>
  <p class="ca-status" role="status"></p>
 </section>`).join('')}</div>`;

// "Enlarge" gives one section the whole width for precise cropping.
function wireGrid(form){
 const grid=form.querySelector('.ca-grid');
 form.querySelectorAll('.ca-big').forEach(b=>b.onclick=()=>{
  const part=b.closest('.ca-part'),on=!part.classList.contains('big');
  grid.classList.toggle('one',on);
  form.querySelectorAll('.ca-part').forEach(x=>{const big=on&&x===part;x.classList.toggle('big',big);const t=x.querySelector('.ca-big');t.textContent=big?'Show both':'Enlarge';t.setAttribute('aria-pressed',big)});
 });
 // Stop a file dropped on the screen from replacing the app with the image.
 form.ondragover=e=>e.preventDefault();
 form.ondrop=e=>e.preventDefault();
}

// Edit a saved topic: its current text is filled in, and images can be cropped to add more.
export function topicEditor(host,{title,points,toast,save,cancel}){
 const form=document.createElement('form');form.className='ca topic-editor';form.noValidate=true;form.tabIndex=-1;
 form.innerHTML=`${sections()}
 <div class="ca-foot">
  <p>Edit the text, or paste a screenshot. Text read from the Content image is added below your points.</p>
  <button type="button" data-cancel>Cancel</button>
  <button type="submit" class="primary">Save changes</button>
 </div>`;
 host.append(form);
 const heading=form.querySelector('#ca-title'),content=form.querySelector('#ca-content');
 heading.removeAttribute('id');content.removeAttribute('id');content.removeAttribute('maxlength');
 heading.name='title';content.name='content';heading.value=title;content.value=points.join('\n');
 const busy=new Set(),parts={},held=new Set();
 let dirty=false;
 form.oninput=()=>{dirty=true};
 form.querySelectorAll('.ca-part').forEach(part=>{
  const key=part.dataset.part;
  parts[key]=setup(part,{busy,toast,append:key==='content',changed:()=>{dirty=true},keep:blob=>{blob?held.add(key):held.delete(key)}});
 });
 wireGrid(form);
 heading.onkeydown=e=>{if(e.key==='Enter')e.preventDefault()};
 form.querySelector('[data-cancel]').onclick=()=>{if(!dirty||confirm('Discard your changes?'))cancel()};
 // Paste anywhere fills both sections; click inside one first to paste there only.
 const paste=e=>{
  if(!form.isConnected)return document.removeEventListener('paste',paste);
  const data=e.clipboardData,item=[...(data?.items||[])].find(x=>x.type.startsWith('image/'));
  if(!item||(e.target.matches?.('input,textarea')&&data.getData('text/plain')))return;
  e.preventDefault();
  const file=item.getAsFile(),section=e.target.closest?.('.ca-part');
  if(section&&form.contains(section))return parts[section.dataset.part].setImage(file);
  const empty=PARTS.filter(p=>!held.has(p.key));
  for(const {key} of empty.length?empty:[PARTS[1]])parts[key].setImage(file);
 };
 document.addEventListener('paste',paste);
 form.onsubmit=async e=>{
  e.preventDefault();
  const name=heading.value.trim(),list=content.value.split(/\r?\n/).map(x=>x.replace(/^\s*[•●▪◦‣-]\s*/,'').trim()).filter(Boolean);
  if(busy.size)return toast('Wait for the image to finish reading.');
  if(!name)return toast('A topic needs a heading.');
  const button=form.querySelector('[type=submit]');button.disabled=true;button.textContent='Saving…';
  if(!await save(name,list)){button.disabled=false;button.textContent='Save changes'}
 };
 form.focus({preventScroll:true});
}

const blankImages=d=>!d.images.title&&!d.images.content;
const isEmpty=d=>blankImages(d)&&!d.title.trim()&&!d.content.trim();

// A stack of news pages. Paste screenshots quickly during class; crop and save them later.
export function currentAffairsView(host,{toast,popup,save,back,today,fullDate}){
 host.innerHTML=`<div class="ca-book">
 <div class="ca-bar">
  <button type="button" data-go="-1" aria-label="Previous news">‹ Prev</button>
  <div class="ca-chips" role="group" aria-label="News pages"></div>
  <button type="button" data-go="1" aria-label="Next news">Next ›</button>
  <span class="ca-count" role="status"></span>
  <button type="button" class="quiet" data-delete>Delete this</button>
 </div>
 <div class="ca-pages">Loading your screenshots…</div></div>`;
 const root=host.querySelector('.ca-book'),pages=root.querySelector('.ca-pages'),chips=root.querySelector('.ca-chips');
 let drafts=[],at=0,lastId=0,warned=false;
 const built=new Map();

 const warn=e=>{console.error(e);if(!warned){warned=true;toast('This browser cannot keep screenshots. Save them before leaving this screen.')}};
 const persist=d=>{
  clearTimeout(d.timer);
  if(!drafts.includes(d)||!root.isConnected)return;
  const {id,date,title,content,images}=d;
  (isEmpty(d)?removeDraft(id):putDraft({id,date,title,content,images})).catch(warn);
 };
 const later=d=>{clearTimeout(d.timer);d.timer=setTimeout(persist,300,d)};
 const newDraft=()=>{
  lastId=Math.max(Date.now(),lastId+1);
  const d={id:lastId,date:drafts.at(-1)?.date||today(),title:'',content:'',images:{}};
  drafts.push(d);return d;
 };

 const bar=()=>{
  chips.innerHTML=drafts.map((d,i)=>`<button type="button" data-page="${i}" class="${i===at?'on':''}${isEmpty(d)?'':' held'}" aria-label="News ${i+1}${isEmpty(d)?', empty':', not saved yet'}"${i===at?' aria-current="page"':''}>${i+1}</button>`).join('');
  chips.querySelector('.on')?.scrollIntoView({block:'nearest',inline:'nearest'});
  const waiting=drafts.filter(d=>!isEmpty(d)).length;
  root.querySelector('.ca-count').textContent=waiting?`${waiting} waiting to be saved`:'Nothing waiting';
  root.querySelector('[data-go="-1"]').disabled=at===0;
  root.querySelector('[data-go="1"]').disabled=at===drafts.length-1&&isEmpty(drafts[at]);
  root.querySelector('[data-delete]').disabled=isEmpty(drafts[at]);
 };

 const build=d=>{
  const form=document.createElement('form');form.className='ca';form.noValidate=true;form.tabIndex=-1;
  form.innerHTML=`${sections()}
 <div class="ca-foot">
  <label>Edition date<input type="date" class="field" name="date" required></label>
  <p>Paste now, crop and save whenever you are free.</p>
  <button type="button" class="quiet" data-back>Back</button>
  <button type="submit" class="primary">Save to daily book</button>
 </div>`;
  const busy=new Set(),parts={};
  const title=form.querySelector('#ca-title'),content=form.querySelector('#ca-content'),date=form.querySelector('[name=date]');
  // ids must stay unique although several pages exist at once
  title.removeAttribute('id');content.removeAttribute('id');title.name='title';content.name='content';
  title.value=d.title;content.value=d.content;date.value=d.date;
  const changed=()=>{d.title=title.value;d.content=content.value;d.date=date.value;later(d);bar()};
  form.oninput=changed;date.onchange=changed;
  form.querySelectorAll('.ca-part').forEach(part=>{
   const key=part.dataset.part;
   parts[key]=setup(part,{busy,toast,changed,keep:blob=>{if(blob)d.images[key]=blob;else delete d.images[key];persist(d);bar()}});
   if(d.images[key])parts[key].setImage(d.images[key],true);
  });
  form.querySelector('[data-back]').onclick=back;
  wireGrid(form);
  title.onkeydown=e=>{if(e.key==='Enter')e.preventDefault()};

  form.onsubmit=async e=>{
   e.preventDefault();
   const heading=title.value.trim(),day=date.value,points=content.value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
   if(busy.size)return toast('Wait for the image to finish reading.');
   if(!heading)return toast('Enter a title.');
   if(!day)return toast('Choose the edition date.');
   const button=form.querySelector('[type=submit]');button.disabled=true;button.textContent='Saving…';busy.add('save');
   try{
    const synced=await save(day,{title:heading,points});
    popup(synced?`News added to ${fullDate(day)}.`:'Saved on this device. It will sync when you are online.');
    remove(d);
   }catch(error){
    console.error(error);busy.delete('save');button.disabled=false;button.textContent='Save to daily book';
    toast('Could not save. Your screenshot is still here.');
   }
  };
  pages.append(form);
  const page={form,parts,busy};built.set(d.id,page);return page;
 };

 const show=i=>{
  // An empty page left behind in the middle of the stack is dropped.
  const old=drafts[at];
  at=Math.max(0,Math.min(i,drafts.length-1));
  if(old&&old!==drafts[at]&&old!==drafts.at(-1)&&isEmpty(old)){const k=drafts.indexOf(old);drafts.splice(k,1);built.get(old.id)?.form.remove();built.delete(old.id);if(k<at)at--}
  const d=drafts[at],page=built.get(d.id)||build(d);
  built.forEach((p,id)=>p.form.hidden=id!==d.id);
  // Release far-away pages so dozens of screenshots do not fill the memory.
  drafts.forEach((x,k)=>{const p=built.get(x.id);if(p&&Math.abs(k-at)>2&&!p.busy.size){persist(x);p.form.remove();built.delete(x.id)}});
  bar();page.form.focus({preventScroll:true});
  return page;
 };
 const go=step=>{
  if(step>0&&at===drafts.length-1){if(isEmpty(drafts[at]))return;newDraft()}
  show(at+step);
 };
 function remove(d){
  const k=drafts.indexOf(d);if(k<0)return;
  clearTimeout(d.timer);drafts.splice(k,1);removeDraft(d.id).catch(warn);
  built.get(d.id)?.form.remove();built.delete(d.id);
  if(!root.isConnected)return;
  if(!drafts.length)newDraft();
  if(k<at)at--;
  show(at);
 }

 root.querySelector('.ca-bar').onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  if(b.dataset.go)go(+b.dataset.go);
  else if(b.dataset.page)show(+b.dataset.page);
  else if(b.hasAttribute('data-delete')&&confirm(`Delete news ${at+1} and its screenshot?`))remove(drafts[at]);
 };

 // Paste anywhere: both sections get the screenshot; if this page is full, it starts the next news.
 // Click inside one section first to paste into that section only.
 const paste=e=>{
  if(!root.isConnected)return stopListening();
  const data=e.clipboardData,item=[...(data?.items||[])].find(x=>x.type.startsWith('image/'));
  if(!item||!drafts.length||(e.target.matches?.('input,textarea')&&data.getData('text/plain')))return;
  e.preventDefault();
  const file=item.getAsFile(),section=e.target.closest?.('.ca-part');
  if(section&&root.contains(section))return built.get(drafts[at].id).parts[section.dataset.part].setImage(file);
  let d=drafts[at];
  if(d.images.title&&d.images.content){
   if(!isEmpty(drafts.at(-1)))newDraft();
   show(drafts.length-1);d=drafts[at];
  }
  const page=built.get(d.id);
  for(const {key} of PARTS)if(!d.images[key])page.parts[key].setImage(file);
  toast(`News ${at+1}: screenshot held.`);
 };
 const keys=e=>{
  if(!root.isConnected)return stopListening();
  if(e.defaultPrevented||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||e.target.matches?.('input,textarea,select'))return;
  const step={ArrowLeft:-1,ArrowRight:1}[e.key];
  if(step&&drafts.length){e.preventDefault();go(step)}
 };
 const stopListening=()=>{document.removeEventListener('paste',paste);document.removeEventListener('keydown',keys)};
 document.addEventListener('paste',paste);document.addEventListener('keydown',keys);

 // Open on a fresh page, ready to paste; earlier screenshots are to the left.
 allDrafts().catch(e=>{warn(e);return []}).then(list=>{
  if(!root.isConnected)return;
  drafts=list;lastId=drafts.at(-1)?.id||0;newDraft();
  pages.textContent='';at=drafts.length-1;show(at);
  navigator.storage?.persist?.().catch(()=>{});
 });
}

function setup(part,{busy,toast,keep,changed,append}){
 const key=part.dataset.part,q=s=>part.querySelector(s);
 const stage=q('.ca-stage'),field=q('.ca-text'),drop=q('.ca-drop'),tools=q('.ca-crop'),canvas=q('canvas'),ctx=canvas.getContext('2d'),status=q('.ca-status');
 // crop is held in canvas pixels. version changes whenever the image does, so late results are ignored.
 let image=null,crop=null,start=null,version=0,lastRead='';
 // timer: waits for arrow keys to stop. running/again: one reading at a time, always of the latest crop.
 let timer=0,running=false,again=false;
 // fresh: a newly drawn crop, as opposed to an adjustment of the last one.
 let fresh=true;
 const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));

 // Canvas pixels per screen pixel, so lines and handles look the same at any size.
 const unit=()=>canvas.width/(canvas.getBoundingClientRect().width||canvas.width);
 const draw=()=>{
  if(!image)return;
  const {width:W,height:H}=canvas;
  ctx.clearRect(0,0,W,H);ctx.drawImage(image,0,0,W,H);
  if(!crop)return;
  const u=unit(),{x,y,w,h}=crop;
  ctx.fillStyle='rgba(20,33,61,.5)';ctx.beginPath();ctx.rect(0,0,W,H);ctx.rect(x,y,w,h);ctx.fill('evenodd');
  ctx.strokeStyle='#ff6b3d';ctx.lineWidth=2*u;ctx.strokeRect(x,y,w,h);
  ctx.fillStyle='#fff';
  for(const hx of [0,.5,1])for(const hy of [0,.5,1]){
   if(hx===.5&&hy===.5)continue;
   ctx.beginPath();ctx.rect(x+w*hx-5*u,y+h*hy-5*u,10*u,10*u);ctx.fill();ctx.stroke();
  }
 };

 // Fit the picture to the space available; small screenshots are enlarged up to 3 times.
 const fitImage=()=>{
  if(!image||!stage.clientWidth)return;
  let k;
  if(matchMedia(PHONE).matches){
   // Fit to the width, then make the area as tall as the picture, so nothing is cut off.
   const s=getComputedStyle(stage),padX=parseFloat(s.paddingLeft)+parseFloat(s.paddingRight),padY=parseFloat(s.paddingTop)+parseFloat(s.paddingBottom);
   k=Math.min((stage.clientWidth-padX-8)/canvas.width,Math.max(240,innerHeight*.75)/canvas.height,3);
   const border=stage.offsetHeight-stage.clientHeight;
   stage.style.height=Math.ceil(canvas.height*k+padY+8+(s.boxSizing==='border-box'?border:-padY))+'px';
  }else{
   stage.style.height='';
   k=Math.min((stage.clientWidth-8)/canvas.width,(stage.clientHeight-8)/canvas.height,3);
  }
  canvas.style.width=Math.floor(canvas.width*k)+'px';canvas.style.height=Math.floor(canvas.height*k)+'px';
  draw();
 };
 new ResizeObserver(fitImage).observe(stage);

 const reset=()=>{
  version++;clearTimeout(timer);image=null;crop=null;start=null;busy.delete(key);
  tools.hidden=true;drop.hidden=false;status.textContent='';
  part.querySelectorAll('input[type=file]').forEach(i=>i.value='');
 };

 const setImage=(blob,restore)=>{
  if(!blob?.type.startsWith('image/'))return toast('Choose or paste an image.');
  if(!restore)keep(blob);
  const mine=++version,img=new Image(),url=URL.createObjectURL(blob);
  img.onload=()=>{
   URL.revokeObjectURL(url);
   if(mine!==version)return;
   clearTimeout(timer);image=img;fresh=true;crop=null;start=null;busy.delete(key);
   const scale=Math.min(1,1600/img.naturalWidth,1600/img.naturalHeight);
   canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
   drop.hidden=true;tools.hidden=false;
   status.textContent='Image ready. Drag over the text you want.';
   fitImage();
  };
  img.onerror=()=>{URL.revokeObjectURL(url);if(mine===version)keep(null);toast('This image could not be opened.')};
  img.src=url;
 };

 part.querySelectorAll('input[type=file]').forEach(i=>i.onchange=()=>{if(i.files[0])setImage(i.files[0]);i.value=''});
 drop.onclick=e=>{if(!e.target.closest('label'))drop.focus()};
 drop.ondragover=e=>e.preventDefault();
 drop.ondrop=e=>{e.preventDefault();setImage(e.dataTransfer.files[0])};

 const point=e=>{const r=canvas.getBoundingClientRect();return {x:clamp((e.clientX-r.left)*canvas.width/r.width,0,canvas.width),y:clamp((e.clientY-r.top)*canvas.height/r.height,0,canvas.height)}};
 // Which part of the crop is under the pointer: a resize handle (-1, 0, 1 on each axis), the inside, or nothing.
 const hit=p=>{
  if(!crop)return null;
  const r=12*unit(),{x,y,w,h}=crop;
  if(p.x<x-r||p.x>x+w+r||p.y<y-r||p.y>y+h+r)return null;
  const hx=Math.abs(p.x-x)<=r?-1:Math.abs(p.x-x-w)<=r?1:0,hy=Math.abs(p.y-y)<=r?-1:Math.abs(p.y-y-h)<=r?1:0;
  return {hx,hy,move:!hx&&!hy};
 };
 const cursor=h=>!h?'crosshair':h.move?'move':!h.hx?'ns-resize':!h.hy?'ew-resize':h.hx===h.hy?'nwse-resize':'nesw-resize';
 canvas.onpointerdown=e=>{
  if(!image||e.button)return;e.preventDefault();canvas.focus({preventScroll:true});
  const p=point(e),h=hit(p);
  if(!h){crop=null;fresh=true}
  clearTimeout(timer);
  start={p,h,from:crop&&{...crop}};canvas.setPointerCapture(e.pointerId);draw();
 };
 canvas.onpointermove=e=>{
  const p=point(e);
  if(!start){canvas.style.cursor=cursor(hit(p));return}
  const {p:a,h,from}=start,dx=p.x-a.x,dy=p.y-a.y;
  if(!h)crop={x:Math.min(a.x,p.x),y:Math.min(a.y,p.y),w:Math.abs(dx),h:Math.abs(dy)};
  else if(h.move)crop={...from,x:clamp(from.x+dx,0,canvas.width-from.w),y:clamp(from.y+dy,0,canvas.height-from.h)};
  else{
   let l=from.x,t=from.y,r=l+from.w,b=t+from.h;
   if(h.hx<0)l=clamp(l+dx,0,canvas.width);if(h.hx>0)r=clamp(r+dx,0,canvas.width);
   if(h.hy<0)t=clamp(t+dy,0,canvas.height);if(h.hy>0)b=clamp(b+dy,0,canvas.height);
   crop={x:Math.min(l,r),y:Math.min(t,b),w:Math.abs(r-l),h:Math.abs(b-t)};
  }
  draw();
 };
 // Letting go of the mouse reads the cropped area, if the crop is new or has changed.
 const release=()=>{
  if(!start)return;const {from}=start;start=null;
  if(crop&&(crop.w<8*unit()||crop.h<8*unit()))crop=null;
  draw();
  if(crop&&(busy.has(key)||!from||['x','y','w','h'].some(k=>crop[k]!==from[k])))readCrop();
  else if(!crop&&!running)busy.delete(key);
 };
 canvas.onpointerup=release;
 canvas.onpointercancel=()=>{start=null;draw()};
 // Arrow keys read once you stop pressing them.
 const readSoon=()=>{clearTimeout(timer);busy.add(key);timer=setTimeout(readCrop,800)};
 canvas.onkeydown=e=>{
  const move={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
  if(e.key==='Escape'){stop();return}
  // Without a crop (or with Ctrl) the arrows change the news page instead.
  if(!move||!image||!crop||e.ctrlKey||e.metaKey)return;
  e.preventDefault();
  // One press moves 1 screen pixel, or 10 with Shift.
  const step=(e.shiftKey?10:1)*unit();
  crop.x=clamp(crop.x+move[0]*step,0,canvas.width-crop.w);
  crop.y=clamp(crop.y+move[1]*step,0,canvas.height-crop.h);
  draw();readSoon();
 };

 // Clears the crop and drops any reading still waiting or in progress.
 const stop=()=>{clearTimeout(timer);version++;crop=null;busy.delete(key);status.textContent='';draw()};

 q('[data-act=clear]').onclick=stop;
 q('[data-act=remove]').onclick=()=>{reset();keep(null);drop.focus()};

 async function readCrop(){
  clearTimeout(timer);
  if(!image||!crop)return;
  if(running){again=true;busy.add(key);return}
  running=true;again=false;
  const mine=version,c={...crop};
  // Cut from the original image (no overlay, full detail). Small crops are enlarged to read better.
  const ratio=image.naturalWidth/canvas.width,sw=c.w*ratio,sh=c.h*ratio,zoom=clamp(1400/sw,1,3);
  const out=document.createElement('canvas');out.width=Math.max(1,Math.round(sw*zoom));out.height=Math.max(1,Math.round(sh*zoom));
  const o=out.getContext('2d');o.fillStyle='#fff';o.fillRect(0,0,out.width,out.height);
  o.drawImage(image,c.x*ratio,c.y*ratio,sw,sh,0,0,out.width,out.height);
  busy.add(key);status.textContent='Loading text recognition…';
  try{
   await loadOcr();
   const result=await window.Tesseract.recognize(out,'eng',{logger:m=>{if(mine===version&&m.status==='recognizing text')status.textContent=`Reading image… ${Math.round((m.progress||0)*100)}%`}});
   if(mine!==version||again)return;
   const lines=cleanLines(result.data.text);
   if(!lines.length)throw Error('No text found. Try a clearer or larger crop.');
   let text=key==='title'?lines.join(' '):toPoints(lines);
   const max=field.maxLength>0?field.maxLength:Infinity;
   const gap=key==='title'?' ':'\n';
   // Adjusting the same crop again only swaps the last reading; typed text stays as it is.
   const adjusting=!fresh&&lastRead&&field.value.endsWith(lastRead);
   let before=adjusting?field.value.slice(0,-lastRead.length):'';
   const typed=field.value.trim();
   // Ask whenever the box holds something other than the untouched last reading.
   if(!adjusting&&typed){
    if(field.value!==lastRead){
     status.textContent='Text read. Choose what to do with it.';
     const way=await askText(key);
     if(mine!==version)return;
     if(!way){status.textContent='Your text was kept.';return}
     if(way==='both')before=field.value;
    }else if(append)before=field.value;
   }
   before=before.trimEnd();
   const base=before?before+gap:'',added=text.slice(0,Math.max(0,max-base.length)),cut=added.length<text.length;
   if(!added){status.textContent='The box is full, so nothing was added.';return}
   field.value=base+added;lastRead=added;fresh=false;changed();
   field.scrollTop=field.scrollHeight;
   status.textContent=cut?'Text added but shortened to fit. Please check it.':'Text added. Check and edit it above.';
  }catch(error){
   console.error(error);
   if(mine===version)status.textContent=error?.message||'Could not read this image.';
  }finally{
   running=false;
   if(again){again=false;readCrop()}
   else if(mine===version)busy.delete(key);
  }
 }
 return {setImage};
}
