// Random revision: one topic at a time, with its date. No repeats until every topic has been shown.
export function randomView(app,days,{esc,mix,points,fullDate,open}){
 const deck=mix(days.flatMap(d=>d.items.map((x,i)=>({d,x,i}))));
 if(!deck.length){app.innerHTML='<div class="empty"><h2>No topics yet</h2><p>Add a PDF first.</p></div>';return}
 let n=0;
 const draw=()=>{
  const {d,x,i}=deck[n];
  app.innerHTML=`<article class="card random"><div class="random-top"><span class="random-date">${fullDate(d.date)}</span><small>${n+1} of ${deck.length}</small></div><h1>${esc(x.title)}</h1>${points(x)}${x.extraPoints?.length?`<h3>My added points</h3><ul>${x.extraPoints.map(p=>`<li>${esc(p)}</li>`).join('')}</ul>`:''}</article>
  <div class="random-actions"><button id="r-prev" ${n?'':'disabled'}>Previous</button><button id="r-open">Open in edition</button><button class="primary" id="r-next">${n+1<deck.length?'Next random topic':'Shuffle again'}</button></div>`;
  app.scrollTop=0;
  app.querySelector('#r-prev').onclick=()=>{n--;draw()};
  app.querySelector('#r-open').onclick=()=>open(d,i+1);
  app.querySelector('#r-next').onclick=()=>{if(++n<deck.length)return draw();randomView(app,days,{esc,mix,points,fullDate,open})};
 };
 draw();
} 
