// River atlas: India and West Bengal. Explore, tour, quiz and length comparison.
import {openLayer,closeLayer} from './back.js';
import D,{INFO} from './atlas-info.js';
const K=Math.cos(22*Math.PI/180)*20,XY=([x,y],h=0)=>[(x-67)*K,(38-y)*20-h];
const PATHS=new WeakMap();
const d=l=>{let t=PATHS.get(l);if(!t){t='M'+l.map(p=>XY(p).map(n=>n.toFixed(1))).join('L');PATHS.set(l,t)}return t};
const HIGH={Ladakh:10,Sikkim:9,'Jammu & Kashmir':8,'Himachal Pradesh':8,Uttarakhand:8,'Arunachal Pradesh':7,Nagaland:4,Manipur:4,Mizoram:4,Meghalaya:4,Karnataka:2.5,'Madhya Pradesh':2.5,Chhattisgarh:2.5,Jharkhand:2.5,Telangana:2.5,Maharashtra:2.5,Darjeeling:9,Kalimpong:9,Purulia:3,Alipurduar:2.5};
const FILL=['#f3dfb0','#cfe5c8','#f4cfc4','#d9d2ee','#c9e3e6','#efe3a9'];
const COL={'Ganga system':'#1668d6','Indus system':'#7048e8','Brahmaputra':'#d6336c','East-flowing':'#0b8a8f','West-flowing':'#d9480f','North Bengal':'#7048e8','Western tributaries':'#d9480f','Independent':'#0b8a8f'};
const grp=(r,wb)=>wb?r.g:/Ganga|Yamuna|Chambal|Betwa|Ken|Banas|Son|Ghaghara|Gandak|Kosi/.test(r.n)?'Ganga system':/Indus|Jhelum|Chenab|Ravi|Beas|Satluj/.test(r.n)?'Indus system':r.n==='Brahmaputra'?r.n:r.g==='West'?'West-flowing':'East-flowing';
const inside=([x,y],ring)=>{let c=false;for(let i=0,j=ring.length-1;i<ring.length;j=i++){const [a,b]=ring[i],[e,f]=ring[j];if(b>y!==f>y&&x<(e-a)*(y-b)/(f-b)+a)c=!c}return c};
const memo=new Map();
const at=(set,p)=>{const k=(set===D.states?'s':'d')+p;if(!memo.has(k))memo.set(k,Object.keys(set).find(n=>set[n].some(r=>inside(p,r)))||'');return memo.get(k)};
const km=r=>+(r.km.match(/[\d,]+/)?.[0].replace(/,/g,'')||0);
const PT={NP:['National parks','#2b8a3e'],WLS:['Sanctuaries','#e8a200'],DAM:['Dams','#343a40'],FALL:['Waterfalls','#0c8599'],CONF:['Confluences','#c2255c']};
const CSS=`.at{max-width:1300px;margin:0 auto;color:#202944}.at button{min-height:36px;padding:5px 12px;margin:0;box-shadow:none;background:#fff;color:#26346e;border:1px solid #dfe3f0;border-radius:10px;font-size:.85rem}.at button.on{background:#5b46c8;color:#fff}
.at-top{display:flex;flex-wrap:wrap;gap:12px;align-items:center;padding:10px 14px;border-radius:14px;background:linear-gradient(90deg,#eeeaff,#e3f7f3)}.at-top h1{margin:0 auto 0 0;font-size:1.4rem}
.at-main{display:grid;grid-template-columns:minmax(0,1fr) 300px;gap:10px;margin-top:10px}.at-map{position:relative;height:72vh;min-height:420px;overflow:hidden;border-radius:14px;background:linear-gradient(#cfe6f2,#a9d0e6);touch-action:none}
.at-map svg{width:100%;height:100%;cursor:grab}.st:hover{filter:brightness(1.08)}.rv{cursor:pointer}.rv:hover{opacity:1}.rv:hover .ln{stroke-width:5px!important}.at-tip{position:absolute;pointer-events:none;max-width:240px;padding:7px 11px;border-radius:10px;background:#1d2350;color:#fff;font-size:.8rem;line-height:1.4}.at-tip[hidden]{display:none}.at-lay,.at-ctl,.at-rel,.at-tour,.at-tip{z-index:2}.at-map svg.moving image,.at-map svg.moving text{display:none}@media(pointer:coarse){.at-lay summary{padding:6px 2px}.at-lay label{padding:9px 0;font-size:1rem}.at-lay input{width:22px;height:22px}.at-ctl button{min-width:44px;min-height:44px}}.at-ctl{position:absolute;right:10px;top:10px;display:grid;gap:6px}.at-lay{position:absolute;left:10px;top:10px;background:#fff;border-radius:10px;padding:7px 12px;font-size:.85rem}.at-lay label{display:flex;gap:8px;font-weight:500}.at-lay input{width:auto;min-height:0;margin:0}
.at-rel{position:absolute;right:10px;bottom:10px;display:flex;gap:6px;background:#fff;border-radius:99px;padding:3px 10px;font-size:.75rem}.at-rel input{width:80px;min-height:0;margin:0;padding:0}
.at-tour{position:absolute;left:10px;right:10px;bottom:48px;padding:10px 14px;border-radius:14px;background:#1d2350ee;color:#fff}.at-tour[hidden]{display:none}.at-tour input[type=range]{display:block;width:100%}.at-tour em{font-size:.8rem;font-style:normal}.at .at-tour{position:static;margin-top:8px;padding:8px 12px;display:flex;flex-wrap:wrap;align-items:center;gap:4px 10px;background:#1d2350}.at .at-tour[hidden]{display:none}.at .at-tour span{float:none!important;margin-right:auto}.at .at-tour .at-prof{width:100%;order:1}.at .at-tour input[type=range]{flex:1;width:auto;min-width:120px;margin:0;order:2}.at .at-tour button{order:3;min-height:30px;padding:3px 10px}
@media(min-width:800px){.at-main:has(.at-tour:not([hidden])) .at-map{height:calc(72vh - 110px);min-height:300px}}.at-prof svg.p{width:100%;height:28px;transform:none;cursor:default}.at-key{position:absolute;left:10px;bottom:10px;width:220px;padding:5px 9px;border-radius:9px;background:#fffd;font-size:.7rem;display:flex;flex-wrap:wrap;justify-content:space-between;z-index:2}.at-key i{width:100%;height:8px;border-radius:5px;background:linear-gradient(90deg,#9ac482,#e5de9b,#c69e66,#927464,#fafafa)}.at-tour{bottom:8px!important}.at-tour input{min-height:0;margin:8px 0;padding:0}
.at-side{height:72vh;min-height:420px;overflow:auto;background:#fff;border:1px solid #e2e6ef;border-radius:14px;padding:10px}.at .at-row{display:flex;width:100%;gap:8px;align-items:center;border:0;border-bottom:1px solid #eef0f5;border-radius:0;text-align:left}.at-row span{margin-left:auto;color:#65708a}.at-row i{width:9px;height:9px;border-radius:50%}
.at-side dt{margin-top:10px;font-size:.75rem;font-weight:700;color:#65708a}.at-side dd{margin:0}.at-note{padding:10px;border-left:4px solid #ffb500;background:#fff8e5}.at-bar{height:6px;border-radius:9px}
.at text{paint-order:stroke;stroke:#fff;stroke-linejoin:round;pointer-events:none;font-weight:600}
@media(max-width:799px){.at-main{grid-template-columns:1fr}.at-map{height:52vh;min-height:320px}.at-side{height:auto;min-height:0;max-height:none}.at-tour{left:8px;right:8px}}`;

export function riversView(app,key,focus){
 // A river or place opened here closes on Back before the atlas itself does
 let layered=false;
 const detail=open=>{if(open&&!layered){layered=true;openLayer(()=>{layered=false;choose(null)})}else if(!open&&layered){layered=false;closeLayer()}};
 const phone=globalThis.matchMedia?.('(pointer:coarse)').matches||globalThis.innerWidth<800;
 const wb=key==='wb',set=wb?D.wb:D.in_,land=wb?D.districts:D.states;
 const groups=[...new Set(set.r.map(r=>grp(r,wb)))];
 app.innerHTML=`<style>${CSS}</style><div class="at"><div class="at-top"><h1>River atlas</h1>
 <span><button data-m="in" class="${wb?'':'on'}">India</button> <button data-m="wb" class="${wb?'on':''}">West Bengal</button></span>
 <span><button data-tab="explore">Explore</button> <button data-tab="quiz">Quiz</button> <button data-tab="len">Lengths</button></span></div>
 <div class="at-main"><div class="at-col"><div class="at-map"><svg role="img" aria-label="River map"></svg>
 <div class="at-tip" hidden></div><details class="at-lay"><summary>Layers</summary>${Object.entries(PT).map(([k,[n]])=>`<label><input type="checkbox" value="${k}">${n}</label>`).join('')}<label><input type="checkbox" value="names" checked>Names</label><label><input type="checkbox" value="terrain" checked>Terrain</label></details>
 <div class="at-ctl"><button data-c="in" aria-label="Zoom in">+</button><button data-c="out" aria-label="Zoom out">−</button><button data-c="3d" aria-label="3D view">3D</button><button data-c="rot" aria-label="Rotate">⟳</button><button data-c="home" aria-label="Reset view">⌂</button></div>
 <label class="at-rel">Relief<input type="range" min="0" max="3" step=".25" value="${phone?0:1.5}"></label>
 <small style="position:absolute;right:10px;bottom:44px;font-size:.65rem;color:#555">West Bengal river lines © OpenStreetMap contributors</small>
 <div class="at-key">Height (m)<i></i><span>0</span><span>300</span><span>1,000</span><span>3,500</span><span>6,000+</span></div></div>
 <div class="at-tour" hidden><b></b> <span style="float:right;color:#ffd15e"></span><div class="at-prof"></div><em></em><input type="range" max="1000" aria-label="Position on river"><button data-c="play">Pause</button> <button data-c="speed">1×</button> <button data-c="end">End tour</button></div></div><aside class="at-side"></aside></div></div>`;
 const q=s=>app.querySelector(s),svg=q('svg'),side=q('.at-side'),tour=q('.at-tour');
 const all=Object.values(land).flat(2).map(p=>XY(p)),xs=all.map(p=>p[0]),ys=all.map(p=>p[1]),m=wb?10:25;
 const full=[Math.min(...xs)-m,Math.min(...ys)-m,Math.max(...xs)-Math.min(...xs)+2*m,Math.max(...ys)-Math.min(...ys)+2*m];
 let v=[...full],tab='explore',sel=null,group='',find='',tilt=true,spin=0,relief=phone?0:1.5,on=new Set(['names','terrain']),target=0,score=0,tries=0,t=0,speed=1,playing=false,last=0;
 const height=()=>0;
 const size=()=>v[2]/full[2]*full[3]/55;
 const label=(p,s,txt,c)=>`<text x="${p[0]}" y="${p[1]}" text-anchor="middle" font-size="${s}" stroke-width="${s/4}" fill="${c}">${txt}</text>`;
 const C=[full[0]+full[2]/2,full[1]+full[3]/2];
 const matrix=()=>`translate(${C[0]} ${C[1]}) scale(1 ${tilt?.85:1}) rotate(${spin}) translate(${-C[0]} ${-C[1]})`;
 const turned=([x,y])=>{const a=spin*Math.PI/180,dx=x-C[0],dy=y-C[1];return [C[0]+dx*Math.cos(a)-dy*Math.sin(a),C[1]+(dx*Math.sin(a)+dy*Math.cos(a))*(tilt?.85:1)]};
 const lean=()=>svg.querySelector('#w')?.setAttribute('transform',matrix());
 const view=()=>svg.setAttribute('viewBox',v.join(' '));
 // Illustrative hill shading: [longitude, latitude, radius in degrees]
 const HILLS=[[75,35,2.4],[77,34,2.4],[78,32.3,1.8],[79.5,30.6,1.4],[88.4,27.6,.9],[92.5,27.9,1.2],[94.5,28.4,1.5],[96.3,28,1.3],[94.3,25.6,1.2],[93,23.6,1.1],[91.3,25.5,.9],[73.8,19,.8],[74.3,16.5,.8],[75.5,13.6,1],[76.7,11.5,1],[77.2,9.8,.8],[79,14.5,.8],[83,18.6,1.2],[73.6,24.8,1],[78,22.4,1.4],[81.5,22.5,1.2],[85,23.3,1]];
 const shp=(g,fill,extra='')=>`<path d="${g.map(r=>d(r)+'Z').join('')}" fill="${fill}" ${extra} vector-effect="non-scaling-stroke"`;
 function draw(){
  const s=size(),base=wb?Object.values(land).flat():D.outline;
  const taken=[],name=(p,sz,txt,c)=>{const w=txt.length*sz*.55;if(taken.some(([x,y,a,b])=>Math.abs(x-p[0])<(a+w)/2&&Math.abs(y-p[1])<(b+sz)/2))return'';taken.push([p[0],p[1],w,sz]);return label(p,sz,txt,c)};
  let h=`<defs><radialGradient id="hill"><stop offset="0" stop-color="#6b4a2b" stop-opacity=".75"/><stop offset=".55" stop-color="#a8854f" stop-opacity=".4"/><stop offset="1" stop-color="#a8854f" stop-opacity="0"/></radialGradient><clipPath id="land"><path d="${base.map(r=>d(r)+'Z').join('')}"/></clipPath></defs>`;
  for(const [n,g] of Object.entries(D.world))h+=shp(g,'#e9e6dc','stroke="#bbb4a2" stroke-width=".8"')+`><title>${n}</title></path>`;
  if(wb)for(const g of Object.values(D.states))h+=shp(g,'#ded9ca','stroke="#aaa28c" stroke-width=".8"')+'/>';
  for(let k=Math.round(relief*4);k>0;k--)h+=shp(base,'#8c7355',`transform="translate(0 ${k*s*.09})"`)+'/>';
  const hit=sel===null?[]:set.r[sel].st;
  Object.entries(land).forEach(([n,g],i)=>h+=shp(g,!wb&&tab!=='quiz'&&hit.includes(n)?'#ffe08a':FILL[i%6],'class="st" stroke="#8a8270" stroke-width=".7"')+` data-tip="${n}"/>`);
  if(on.has('terrain')){const [x,y]=XY([67,38]);h+=`<g clip-path="url(#land)" style="pointer-events:none"><image href="${D.terrain}" x="${x}" y="${y}" width="${31*K}" height="640" preserveAspectRatio="none" opacity=".86"/></g>`;
   Object.entries(land).forEach(([n,g])=>h+=shp(g,'none',`stroke="${!wb&&tab!=='quiz'&&hit.includes(n)?'#fff3b0':'#6f6754'}" stroke-width="${!wb&&tab!=='quiz'&&hit.includes(n)?2:.7}" style="pointer-events:none"`)+'/>')}
  set.r.forEach((r,i)=>{
   if(group&&grp(r,wb)!==group)return;
   const own=sel===i&&tab!=='quiz',path=(own?r.main.map(m=>m[1]):r.l).map(l=>d(l,0)).join(''),a=sel===i&&tab!=='quiz',info=tab==='quiz'?'':`${r.n}, ${r.km} km|${r.s} to ${r.e}`;
   h+=`<g class="rv" data-i="${i}" data-tip="${info}" fill="none" stroke-linecap="round" stroke-linejoin="round" opacity="${sel===null||a?1:.35}">${a?`<path d="${path}" stroke="#fff" stroke-width="8" vector-effect="non-scaling-stroke"/>`:''}<path class="ln" d="${path}" stroke="${COL[grp(r,wb)]}" style="stroke-width:${a?4:2}px" ${r.x?'stroke-dasharray="7 3"':''} vector-effect="non-scaling-stroke"/><path d="${path}" stroke="transparent" stroke-width="14" vector-effect="non-scaling-stroke"/></g>`;
  });
  if(on.has('names')&&tab!=='quiz'){
   set.r.forEach(r=>{if(group&&grp(r,wb)!==group)return;const l=r.main[0][1],p=l[l.length>>1];h+=name(XY(p),s*1.2,r.n,COL[grp(r,wb)])});
   for(const [n,g] of Object.entries(land)){if(!g.length)continue;const r=g.reduce((a,b)=>b.length>a.length?b:a),c=[0,1].map(k=>(Math.min(...r.map(p=>p[k]))+Math.max(...r.map(p=>p[k])))/2);h+=name(XY(c),s,n,'#4a4436')}
   for(const [n,x,y] of [['PAKISTAN',69,29],['CHINA',85,33],['NEPAL',84,28.3],['BHUTAN',90.4,27.5],['BANGLADESH',89.8,23.8],['MYANMAR',95.5,21.5],['Arabian Sea',68,16],['Bay of Bengal',89,16]])h+=name(XY([x,y]),s,n,'#77725f');
  }
  const px=Math.max(v[2]/(svg.clientWidth||800),v[3]/(svg.clientHeight||500)),dot=px*(phone?10:8);
  set.p.forEach((p,i)=>{if(!on.has(p[1]))return;const [x,y]=XY([p[2],p[3]]);h+=`<circle data-k="${i}" data-tip="${p[0]}|${PT[p[1]][0]}" cx="${x}" cy="${y}" r="${dot}" fill="${PT[p[1]][1]}" stroke="#fff" stroke-width="${px*2.5}" style="cursor:pointer"/>`});
  if(sel!==null&&tab!=='quiz'){const m=set.r[sel].main[0][1];[[m[0],'#1c9a5b'],[m[m.length-1],'#d6293e']].forEach(([p,c])=>{const [x,y]=XY(p);h+=`<circle cx="${x}" cy="${y}" r="${s*.5}" fill="${c}" stroke="#fff" stroke-width="${s/6}"/>`})}
  if(tab==='quiz'&&reveal!==null)h+=`<path d="${set.r[reveal].main[0][1].length?d(set.r[reveal].main[0][1],0):''}" fill="none" stroke="#ffb500" stroke-width="7" opacity=".85" vector-effect="non-scaling-stroke" style="pointer-events:none"/>`;
  svg.innerHTML=`<g id="w" transform="${matrix()}">`+h+'<g class="boat" style="pointer-events:none"></g></g>';view();
 }
 function panel(){
  app.querySelectorAll('[data-tab]').forEach(b=>b.classList.toggle('on',b.dataset.tab===tab));
  const row=(r,i,extra='')=>`<button class="at-row" data-r="${i}"><i style="background:${COL[grp(r,wb)]}"></i>${r.n}<span>${km(r).toLocaleString("en-IN")} km</span></button>${extra}`;
  if(tab==='quiz'){side.innerHTML=`<h2>Tap this river</h2><h2>${set.r[target].n}</h2><p class="at-note" aria-live="polite">Score ${score} of ${tries}</p>`;return}
  if(tab==='len'){const max=Math.max(...set.r.map(km));side.innerHTML='<h2>Longest first</h2><small>Total lengths, as listed</small>'+set.r.map((r,i)=>[r,i]).sort((a,b)=>km(b[0])-km(a[0])).map(([r,i])=>row(r,i,`<div class="at-bar" style="width:${km(r)/max*100}%;background:${COL[grp(r,wb)]}"></div>`)).join('');return}
  if(sel!==null){
   const r=set.r[sel],order=[...new Set(r.l.flat().map(p=>at(land,p)).filter(Boolean))];
   side.innerHTML=`<button data-r="">← All rivers</button><h2 style="color:${COL[grp(r,wb)]}">${r.n}</h2><button class="on" data-c="sail" style="width:100%">▶ Sail from source to mouth</button><dl>${[['Starts',r.s],['Ends',r.e],['Length (km)',r.km],['States',r.st.join(', ')],['Tributaries',r.t],[(wb?'Districts':'States')+' along the mapped line, in order',order.join(' → ')]].map(([a,b])=>`<dt>${a}</dt><dd>${b}</dd>`).join('')}</dl><p class="at-note">${r.note}</p>${r.x?'<small>Dashed line: approximate course.</small>':''}`;return}
  side.innerHTML=`<input class="field" placeholder="Search river, state, park" value="${find}"><div>${['',...groups].map(g=>`<button data-g="${g}" class="${g===group?'on':''}">${g||'All rivers'}</button>`).join(' ')}</div><div class="at-list"></div>`;
  const list=()=>{const f=find.toLowerCase();side.querySelector('.at-list').innerHTML=set.r.map((r,i)=>(!group||grp(r,wb)===group)&&`${r.n} ${r.st}`.toLowerCase().includes(f)?row(r,i):'').join('')+(f?set.p.map((p,i)=>p[0].toLowerCase().includes(f)?`<button class="at-row" data-park="${i}">${p[0]}<span>${PT[p[1]][0]}</span></button>`:'').join(''):'')};
  side.querySelector('input').oninput=e=>{find=e.target.value;list()};list();
 }
 const end=()=>{playing=false;tour.hidden=true;q('.at-key').hidden=false;v=back?[...back]:v;draw()};
 const choose=(i,move,direct)=>{if(!direct)detail(i!==null);sel=i;playing=false;tour.hidden=true;q('.at-key').hidden=false;draw();panel();if(move&&i!==null)fit(i)};
 const park=(i,move,direct)=>{if(!direct)detail(true);const p=set.p[i];on.add(p[1]);q(`.at-lay input[value=${p[1]}]`).checked=true;sel=null;
  if(move){const [x,y]=turned(XY([p[2],p[3]]));v=[x-full[2]/8,y-full[3]/8,full[2]/4,full[3]/4]}
  draw();side.innerHTML=`<button data-r="">← All rivers</button><h2>${p[0]}</h2><p><b>${PT[p[1]][0]}</b></p><ul>${[p[4],...(INFO[p[0]]||[])].map(f=>`<li>${f}</li>`).join('')}</ul>`};
 let route=[],len=[],ele=[],prof,tz=1;
 const place=()=>{
  const want=t*len[len.length-1];let i=Math.max(1,len.findIndex(n=>n>=want));
  const k=(want-len[i-1])/(len[i]-len[i-1]||1),p=[0,1].map(n=>route[i-1][n]+(route[i][n]-route[i-1][n])*k),[x,y]=XY(p),z=size()*1.7;
  const w=full[2]/3.5*tz,hh=full[3]/3.5*tz;const [cx,cy]=turned([x,y]);v=[cx-w/2,cy-hh/2,w,hh];view();
  const flip=XY(route[i])[0]<XY(route[i-1])[0]?-1:1;
  svg.querySelector('.boat').innerHTML=`<path d="${d([...route.slice(0,i),p],0)}" fill="none" stroke="#ffb500" stroke-width="5" stroke-linecap="round" vector-effect="non-scaling-stroke"/><g transform="translate(${x} ${y}) scale(${z*flip/10} ${z/10})"><path d="M-12 0H13L8 7H-8Z" fill="#8a4b23" stroke="#fff"/><path d="M0-17V0H11Z" fill="#fff" stroke="#1d2350"/><path d="M-2-13V-1H-10Z" fill="#ffb500" stroke="#1d2350"/></g>`;
  const here=at(land,p)||at(D.states,p)||at(D.world,p);tour.querySelector('span').textContent=here?'Now in '+here:'At sea';tour.querySelector('input').value=t*1000;
  const m=Math.round(ele[i-1]+(ele[i]-ele[i-1])*k);
  tour.querySelector('em').textContent=`About ${m.toLocaleString('en-IN')} m: ${m>3000?'high mountains':m>1000?'mountains and hills':m>300?'plateau or foothills':m>50?'plains':'low plain or delta'}`;
  tour.querySelector('.p').innerHTML=`<path d="${prof()}" fill="#8fb4e8" opacity=".55"/><path d="M${t*1000} 0V60" stroke="#ffb500" stroke-width="3" vector-effect="non-scaling-stroke"/>`;
 };
 const step=now=>{if(!playing||!svg.isConnected)return;t=Math.min(1,t+(now-last)/30000*speed);last=now;place();if(t<1)requestAnimationFrame(step);else{playing=false;q('[data-c=play]').textContent='Replay'}};
 const play=()=>{playing=true;last=performance.now();q('[data-c=play]').textContent='Pause';requestAnimationFrame(step)};
 const start=j=>{if(tour.hidden)back=[...v];tz=1;route=set.r[sel].main[j][1];ele=set.r[sel].ele[j];q('.at-key').hidden=true;const top=Math.max(...ele,100);tour.querySelector('.at-prof').innerHTML=`<svg class="p" viewBox="0 0 1000 60" preserveAspectRatio="none" aria-label="Height from source to mouth"></svg>`;len=[0];for(let i=1;i<route.length;i++)len.push(len[i-1]+Math.hypot(route[i][0]-route[i-1][0],route[i][1]-route[i-1][1]));v=[0,0,full[2]/3.5,full[3]/3.5];draw();tour.hidden=false;prof=()=>{const n=len[len.length-1];return 'M0 60'+ele.map((e,i)=>`L${(len[i]/n*1000).toFixed(0)} ${(60-e/top*56).toFixed(0)}`).join('')+'L1000 60Z'};tour.querySelector('b').textContent=set.r[sel].n;t=0;place();play()};
 const sail=()=>{const m=set.r[sel].main;if(m.length<2)return start(0);playing=false;tour.hidden=true;side.innerHTML=`<button data-r="${sel}">← Back</button><h2>Where should we sail?</h2>${m.map((a,j)=>`<button class="at-row" data-way="${j}">${a[0]}</button>`).join('')}`};
 let timer,back,reveal=null,fly;
 const redraw=()=>{clearTimeout(timer);timer=setTimeout(()=>{if(svg.isConnected!==false){draw();if(!tour.hidden)place()}},140)};
 const clamp=()=>{for(const k of [0,1])v[k]=Math.max(full[k]-v[k+2]/2,Math.min(full[k]+full[k+2]-v[k+2]/2,v[k]))};
 const zoom=(f,c)=>{cancelAnimationFrame(fly);
  if(!tour.hidden){tz=Math.max(.3,Math.min(3,tz*f));place();return redraw()}
  const w=Math.max(full[2]/14,Math.min(full[2]*1.1,v[2]*f));f=w/v[2];const [x,y]=c||[v[0]+v[2]/2,v[1]+v[3]/2];
  v=[x-(x-v[0])*f,y-(y-v[1])*f,w,v[3]*f];clamp();view();redraw()};
 // Glide to a river picked from the list
 const fit=i=>{const p=set.r[i].main[0][1].map(q=>turned(XY(q))),xs=p.map(a=>a[0]),ys=p.map(a=>a[1]),x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
  const w=Math.min(full[2],Math.max((x1-x0)*1.4,(y1-y0)*1.4*full[2]/full[3],full[2]/5)),h=w*full[3]/full[2],to=[(x0+x1-w)/2,(y0+y1-h)/2,w,h],from=[...v],t0=performance.now();
  cancelAnimationFrame(fly);const go=now=>{const k=Math.max(0,Math.min(1,(now-t0)/450)),e=k*(2-k);v=from.map((a,n)=>a+(to[n]-a)*e);view();if(k<1)fly=requestAnimationFrame(go);else redraw()};fly=requestAnimationFrame(go)};
 const ask=()=>{target=Math.random()*set.r.length|0;sel=null;group=''};
 const act={in:()=>zoom(.7),out:()=>zoom(1.4),'3d':()=>{tilt=!tilt;lean()},rot:()=>{spin=(spin+30)%360;lean()},home:()=>{spin=0;tilt=true;end();v=[...full];draw()},sail,end,speed:e=>{speed=speed===2?.5:speed*2;e.textContent=speed+'×'},play:()=>{if(playing){playing=false;q('[data-c=play]').textContent='Play'}else{if(t>=1)t=0;play()}}};
 q('.at').onclick=e=>{
  const b=e.target.closest('button');if(!b)return;const k=b.dataset;
  if(k.m){detail(false);riversView(app,k.m)}else if(k.tab){tab=k.tab;if(tab==='quiz'){score=tries=0;ask()}choose(null)}
  else if(k.c)act[k.c](b);else if(k.r!==undefined){tab='explore';choose(k.r===''?null:+k.r,b.classList.contains('at-row'))}else if(k.g!==undefined){group=k.g;draw();panel()}else if(k.park)park(+k.park,true);else if(k.way){const j=+k.way;panel();start(j)}
 };
 q('.at-lay').onchange=e=>{e.target.checked?on.add(e.target.value):on.delete(e.target.value);draw()};
 q('.at-rel input').oninput=e=>{relief=+e.target.value;draw();if(!tour.hidden)place()};
 tour.querySelector('input').oninput=e=>{t=e.target.value/1000;playing=false;q('[data-c=play]').textContent='Play';place()};
 const F=new Map();let moved=0,gap=0,start0=[0,0],still,frame=0;
 const moving=()=>{if(!phone)return;svg.classList.add('moving');clearTimeout(still);still=setTimeout(()=>svg.classList.remove('moving'),180)};
 const point=e=>{const m=svg.getScreenCTM().inverse(),p=new DOMPoint(e.clientX,e.clientY).matrixTransform(m);return [p.x,p.y]};
 svg.onpointerdown=e=>{if(!F.size){moved=0;start0=[e.clientX,e.clientY]}cancelAnimationFrame(fly);F.set(e.pointerId,[e.clientX,e.clientY])};
 svg.onpointermove=e=>{const o=F.get(e.pointerId);if(!o)return;if(e.pointerType==='mouse'&&!e.buttons)return F.clear();
  const dx=e.clientX-o[0],dy=e.clientY-o[1];moved=Math.max(moved,Math.hypot(e.clientX-start0[0],e.clientY-start0[1]),F.size>1?99:0);if(moved<12)return;moving();F.set(e.pointerId,[e.clientX,e.clientY]);
  if(F.size===2){const [a,b]=[...F.values()],g=Math.hypot(a[0]-b[0],a[1]-b[1]);if(gap&&g)zoom(gap/g);gap=g;return}
  const k=Math.max(v[2]/svg.clientWidth,v[3]/svg.clientHeight);v[0]-=dx*k;v[1]-=dy*k;clamp();frame||=requestAnimationFrame(()=>{frame=0;view()})};
 svg.onpointerup=svg.onpointercancel=svg.onpointerleave=e=>{F.delete(e.pointerId);gap=0};
 svg.ondblclick=e=>zoom(.6,point(e));
 svg.onwheel=e=>{e.preventDefault();zoom(Math.exp(Math.max(-60,Math.min(60,e.deltaY))*.003),point(e))};
 svg.onclick=e=>{
  if(moved>=12)return;const r=e.target.closest('[data-i]');let p=null,best=phone?28:16;
  svg.querySelectorAll('circle[data-k]').forEach(c=>{const b=c.getBoundingClientRect(),far=Math.hypot(e.clientX-b.x-b.width/2,e.clientY-b.y-b.height/2);if(far<best){best=far;p=c}});
  if(p){park(+p.dataset.k);if(innerWidth<800)side.scrollIntoView({behavior:'smooth'});return}if(!r)return;const i=+r.dataset.i;
  if(tab!=='quiz'){tab='explore';return choose(i)}
  const ok=i===target,was=set.r[i].n;reveal=ok?null:target;const right=set.r[target].n;tries++;if(ok)score++;ask();draw();panel();side.querySelector('.at-note').textContent=`${ok?'Correct.':'That was '+was+'. '+right+' is now glowing.'} Score ${score} of ${tries}`;
 };
 const tip=q('.at-tip'),map=q('.at-map');
 map.onpointermove=e=>{const text=e.pointerType==='mouse'&&!e.buttons&&e.target.closest('svg [data-tip]')?.dataset.tip;tip.hidden=!text;if(!text)return;const [a,b]=text.split('|'),box=map.getBoundingClientRect();tip.innerHTML=`<b>${a}</b>${b?'<br>'+b:''}`;tip.style.left=Math.min(e.clientX-box.left+14,box.width-250)+'px';tip.style.top=e.clientY-box.top+14+'px'};
 map.onpointerleave=()=>tip.hidden=true;
 lean();draw();panel();
 if(focus){focus.t==='r'?choose(focus.i,true,true):park(focus.i,true,true)}
}
