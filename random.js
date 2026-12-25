// Random revision: the same page, pictures and page-turn as the day reader. No repeats until all are shown.
export function randomView(app,days,ctx){
 const {esc,mix,points,fullDate,open,back,curl,fit,loadImage,setFlip}=ctx;
 const deck=mix(days.flatMap(d=>d.items.map((x,i)=>({d,i}))));
 if(!deck.length){app.innerHTML='<div class="empty"><h2>No topics yet</h2><p>Add a PDF first.</p></div>';return}
 document.body.classList.add('reading');
 app.innerHTML=`<div class="reader-top"><div class="reader-title">Random revision</div><div class="reader-tools"><button id="r-back">← Library</button><button id="r-open">Open in edition</button></div></div><div class="book"></div><div class="reader-controls"><button id="r-prev">Previous</button><button class="quiet" id="r-shuffle">Shuffle again</button><button class="primary" id="r-next">Next random topic</button></div><div class="reader-progress"><i></i></div>`;
 const q=s=>app.querySelector(s),book=q('.book');
 let n=0,moving=false;
 const sheet=k=>{
  const {d,i}=deck[k],x=d.items[i],mine=x.extraPoints||[];
  const el=document.createElement('article');el.className='page';
  el.innerHTML=`<span class="eyebrow"><span class="random-date">${fullDate(d.date)}</span> ${k+1} of ${deck.length}</span><h1>${esc(x.title)}</h1><figure class="topic-visual"></figure>${points(x)}${mine.length?`<section class="my-points"><h3>My added points</h3><ul>${mine.map(p=>`<li>${esc(p)}</li>`).join('')}</ul></section>`:''}`;
  loadImage(d,i,el.querySelector('.topic-visual'));
  return el;
 };
 const mark=()=>{q('#r-prev').disabled=n===0;q('#r-next').disabled=n===deck.length-1;q('.reader-progress i').style.transform=`scaleX(${(n+1)/deck.length})`};
 const turn=to=>{
  if(moving||to<0||to>=deck.length||to===n)return;
  const fwd=to>n,old=book.querySelector(':scope>.page'),el=sheet(to);n=to;mark();book.append(el);fit(el);
  if(matchMedia('(prefers-reduced-motion:reduce)').matches){old.remove();return}
  moving=true;curl(book,fwd?old:el,fwd,()=>{old.remove();el.style.visibility='';moving=false});
 };
 book.append(sheet(0));mark();
 const refit=()=>book.querySelectorAll(':scope>.page').forEach(fit);
 new ResizeObserver(refit).observe(book);new MutationObserver(refit).observe(book,{childList:true,subtree:true});refit();document.fonts.ready.then(refit);
 setFlip(step=>turn(n+step));
 q('#r-prev').onclick=()=>turn(n-1);q('#r-next').onclick=()=>turn(n+1);
 q('#r-shuffle').onclick=()=>{if(!moving)randomView(app,days,ctx)};
 q('#r-open').onclick=()=>open(deck[n].d,deck[n].i+1);
 q('#r-back').onclick=back;
 book.onsubmit=e=>{e.preventDefault();const term=e.target.querySelector('.image-query')?.value.trim();if(term)loadImage(deck[n].d,deck[n].i,e.target.closest('.topic-visual'),true,term)};
 let x0,y0;book.ontouchstart=e=>{x0=e.touches[0].clientX;y0=e.touches[0].clientY};
 book.ontouchend=e=>{const dx=e.changedTouches[0].clientX-x0,dy=e.changedTouches[0].clientY-y0;if(Math.abs(dx)>60&&Math.abs(dx)>Math.abs(dy)*1.5)turn(n+(dx<0?1:-1))};
}
