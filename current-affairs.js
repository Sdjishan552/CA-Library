// Add Current Affairs: title and content, each typed or read from a cropped image, in either order.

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

export function currentAffairsView(host,{toast,popup,save,back,next,today,fullDate}){
 host.innerHTML=`<form class="ca" novalidate>
 <div class="ca-grid">${PARTS.map(p=>`<section class="ca-part" data-part="${p.key}" tabindex="-1" aria-label="${p.name}">
  <div class="ca-head"><h2>${p.name}</h2><button type="button" class="ca-big" aria-pressed="false">Enlarge</button></div>
  ${p.field}
  <div class="ca-drop" tabindex="0">
   <span>Click here and press <kbd>Ctrl</kbd> + <kbd>V</kbd> to paste an image</span>
   <label class="ca-file">Choose image<input type="file" accept="image/*"></label>
  </div>
  <div class="ca-crop" hidden>
   <div class="ca-stage"><canvas tabindex="0" aria-label="${p.name} image crop. Arrow keys move the selection."></canvas></div>
   <p class="ca-hint">Drag over the text and let go to read it. Move or resize the box, or use the arrow keys (Shift is faster), to read again.</p>
   <div class="ca-actions">
    <button type="button" data-act="clear">Clear crop</button>
    <label class="ca-file">Replace<input type="file" accept="image/*"></label>
    <button type="button" class="quiet" data-act="remove">Remove image</button>
   </div>
  </div>
  <p class="ca-status" role="status"></p>
 </section>`).join('')}</div>
 <div class="ca-foot">
  <label>Edition date<input type="date" class="field" id="ca-date" value="${today}" required></label>
  <p>Check the title, content and date, then save.</p>
  <button type="button" class="quiet" data-back>Back</button>
  <button type="submit" class="primary">Save to daily book</button>
 </div>
</form>`;

 const form=host.querySelector('.ca'),busy=new Set();
 form.querySelectorAll('.ca-part').forEach(part=>setup(part,busy,toast));
 form.querySelector('[data-back]').onclick=back;
 // "Enlarge" gives one section the whole width for precise cropping.
 const grid=form.querySelector('.ca-grid');
 form.querySelectorAll('.ca-big').forEach(b=>b.onclick=()=>{
  const part=b.closest('.ca-part'),on=!part.classList.contains('big');
  grid.classList.toggle('one',on);
  form.querySelectorAll('.ca-part').forEach(x=>{const big=on&&x===part;x.classList.toggle('big',big);const t=x.querySelector('.ca-big');t.textContent=big?'Show both':'Enlarge';t.setAttribute('aria-pressed',big)});
 });
 // Stop a file dropped on the screen from replacing the app with the image.
 form.ondragover=e=>e.preventDefault();
 form.ondrop=e=>e.preventDefault();
 // Enter in the title box should not save before the review.
 form.querySelector('#ca-title').onkeydown=e=>{if(e.key==='Enter')e.preventDefault()};

 form.onsubmit=async e=>{
  e.preventDefault();
  const title=form.querySelector('#ca-title').value.trim(),date=form.querySelector('#ca-date').value;
  const points=form.querySelector('#ca-content').value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
  if(busy.size)return toast('Wait for the image to finish reading.');
  if(!title)return toast('Enter a title.');
  if(!date)return toast('Choose the edition date.');
  const button=form.querySelector('[type=submit]');button.disabled=true;button.textContent='Saving…';
  try{
   const synced=await save(date,{title,points});
   popup(synced?`News added to ${fullDate(date)}.`:'Saved on this device. It will sync when you are online.');
   // Start a fresh entry with the same date, unless you have already moved elsewhere.
   if(form.isConnected)next(date);
  }catch(error){
   console.error(error);button.disabled=false;button.textContent='Save to daily book';
   toast('Could not save. Check your connection and sign-in.');
  }
 };
}

function setup(part,busy,toast){
 const key=part.dataset.part,q=s=>part.querySelector(s);
 const stage=q('.ca-stage'),field=q('.ca-text'),drop=q('.ca-drop'),tools=q('.ca-crop'),canvas=q('canvas'),ctx=canvas.getContext('2d'),status=q('.ca-status');
 // crop is held in canvas pixels. version changes whenever the image does, so late results are ignored.
 let image=null,crop=null,start=null,version=0,lastRead='';
 // timer: waits for arrow keys to stop. running/again: one reading at a time, always of the latest crop.
 let timer=0,running=false,again=false;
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
  const k=Math.min((stage.clientWidth-8)/canvas.width,(stage.clientHeight-8)/canvas.height,3);
  canvas.style.width=Math.floor(canvas.width*k)+'px';canvas.style.height=Math.floor(canvas.height*k)+'px';
  draw();
 };
 new ResizeObserver(fitImage).observe(stage);

 const reset=()=>{
  version++;clearTimeout(timer);image=null;crop=null;start=null;busy.delete(key);
  tools.hidden=true;drop.hidden=false;status.textContent='';
  part.querySelectorAll('input[type=file]').forEach(i=>i.value='');
 };

 const setImage=blob=>{
  if(!blob?.type.startsWith('image/'))return toast('Choose or paste an image.');
  const mine=++version,img=new Image(),url=URL.createObjectURL(blob);
  img.onload=()=>{
   URL.revokeObjectURL(url);
   if(mine!==version)return;
   clearTimeout(timer);image=img;crop=null;start=null;busy.delete(key);
   const scale=Math.min(1,1600/img.naturalWidth,1600/img.naturalHeight);
   canvas.width=Math.max(1,Math.round(img.naturalWidth*scale));canvas.height=Math.max(1,Math.round(img.naturalHeight*scale));
   drop.hidden=true;tools.hidden=false;
   status.textContent='Image ready. Drag over the text you want.';
   fitImage();canvas.focus({preventScroll:true});
  };
  img.onerror=()=>{URL.revokeObjectURL(url);toast('This image could not be opened.')};
  img.src=url;
 };

 // Paste works anywhere in the section. Ordinary text pastes into the field as usual.
 part.addEventListener('paste',e=>{
  const data=e.clipboardData,item=[...(data?.items||[])].find(x=>x.type.startsWith('image/'));
  if(!item||(e.target===field&&data.getData('text/plain')))return;
  e.preventDefault();setImage(item.getAsFile());
 });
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
  if(!h)crop=null;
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
  if(!move||!image)return;
  e.preventDefault();
  // With no crop yet, the first arrow press makes one in the middle.
  if(!crop){crop={x:canvas.width*.1,y:canvas.height*.1,w:canvas.width*.8,h:canvas.height*.8};draw();return readSoon()}
  // One press moves 1 screen pixel, or 10 with Shift.
  const step=(e.shiftKey?10:1)*unit();
  crop.x=clamp(crop.x+move[0]*step,0,canvas.width-crop.w);
  crop.y=clamp(crop.y+move[1]*step,0,canvas.height-crop.h);
  draw();readSoon();
 };

 // Clears the crop and drops any reading still waiting or in progress.
 const stop=()=>{clearTimeout(timer);version++;crop=null;busy.delete(key);status.textContent='';draw()};

 q('[data-act=clear]').onclick=stop;
 q('[data-act=remove]').onclick=()=>{reset();drop.focus()};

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
   const cut=text.length>field.maxLength;text=text.slice(0,field.maxLength);
   const typed=field.value.trim();
   if(typed&&field.value!==lastRead&&!confirm(`Replace the text already in the ${key} box?`)){status.textContent='Your text was kept.';return}
   field.value=text;lastRead=field.value;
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
}
