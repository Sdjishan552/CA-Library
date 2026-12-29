// Mock test: AI-written exam questions from your saved notes (Gemini via Firebase AI Logic, no API key in the app).
import D from './rivers-data.js';
import {AI_MODEL} from './config.js';
const L=s=>s.split(',');
const POOLS={
 state:L('Andhra Pradesh,Arunachal Pradesh,Assam,Bihar,Chhattisgarh,Goa,Gujarat,Haryana,Himachal Pradesh,Jharkhand,Karnataka,Kerala,Madhya Pradesh,Maharashtra,Manipur,Meghalaya,Mizoram,Nagaland,Odisha,Punjab,Rajasthan,Sikkim,Tamil Nadu,Telangana,Tripura,Uttar Pradesh,Uttarakhand,West Bengal'),
 city:L('New Delhi,Mumbai,Kolkata,Chennai,Bengaluru,Hyderabad,Ahmedabad,Pune,Jaipur,Lucknow,Gurugram,Bhopal,Patna,Guwahati,Shillong,Kochi,Indore,Nagpur,Varanasi,Visakhapatnam,Surat,Chandigarh,Bhubaneswar,Singur'),
 country:L('Sri Lanka,Nepal,Bhutan,Bangladesh,China,Japan,Russia,Germany,France,Italy,Brazil,Canada,Australia,Indonesia,Vietnam,Singapore,Maldives,Mauritius,Egypt,Kenya,South Africa,United States,United Kingdom,Saudi Arabia'),
 org:L('RBI,SEBI,ISRO,DRDO,NITI Aayog,NABARD,SIDBI,IRDAI,UPSC,NHAI,BEL,HAL,BHEL,IMF,WHO,UNESCO,UNICEF,WTO,FAO,ILO'),
 person:L('Arindam Bagchi,Vinay Kwatra,Ruchira Kamboj,Taranjit Sandhu,Azim Premji,Ratan Tata,Sudha Murty,Kailash Satyarthi,Catherine Pollard,Amina Mohammed,Antonio Guterres,Sanjay Malhotra,Shaktikanta Das,Ajay Seth,Tuhin Kanta Pandey,V Narayanan')
};
const MONTHS=L('January,February,March,April,May,June,July,August,September,October,November,December');
const mix=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.random()*(i+1)|0;[a[i],a[j]]=[a[j],a[i]]}return a};
const re=s=>s.replace(/[.*+?^${}()|[\]\\]/g,'\\$&');

function numberOptions(ans,kind){
 const m=ans.match(/\d[\d,]*(\.\d+)?/),raw=m[0],n=+raw.replace(/,/g,''),dec=m[1]?m[1].length-1:0;
 const step=Math.max(1,10**(String(Math.round(n)).length-2));
 let values;
 if(kind==='year')values=[-3,-2,-1,1,2,3].map(k=>n+k);
 else if(kind==='date')values=[-7,-4,-2,2,4,7].map(k=>n+k).filter(v=>v>0&&v<=28);
 else if(n<20)values=[-3,-2,-1,1,2,3,5].map(k=>n+k*(dec?.5:1));
 else values=[.5,.75,.8,1.2,1.25,1.5,2].map(f=>Math.round(n*f/step)*step);
 const show=v=>ans.replace(raw,raw.includes(',')?v.toLocaleString('en-IN'):v.toFixed(dec));
 return mix([...new Set(values.filter(v=>v>0&&v!==n&&(kind!=='percent'||v<=100)).map(show))]).slice(0,3);
}
function answers(text){
 const found=[],add=(a,kind)=>found.push({a,kind});
 const scan=(rx,kind)=>{for(const m of text.matchAll(rx)){add(m[0],kind);text=text.replace(m[0],' | ')}};
 scan(/(?:₹|Rs\.?)\s?\d[\d,]*(?:\.\d+)?(?:\s(?:lakh crore|crore|lakh|billion|million))?/g,'money');
 scan(/\d+(?:\.\d+)?\s?%/g,'percent');
 scan(new RegExp(`\\b\\d{1,2}\\s(?:${MONTHS.join('|')})\\b`,'g'),'date');
 scan(/\b(?:19|20)\d{2}\b/g,'year');
 for(const [kind,list] of Object.entries(POOLS))for(const name of list)if(new RegExp(`\\b${re(name)}\\b`,'i').test(text))add(text.match(new RegExp(`\\b${re(name)}\\b`,'i'))[0],kind);
 const who=text.match(/^([A-Z][a-z]+(?:\s[A-Z][a-z]+){1,2})\s(?:named|appointed|gets|to |takes|becomes|sworn)/);
 if(who&&!found.some(f=>f.a===who[1]))add(who[1],'person');
 scan(/\b\d[\d,]*(?:\.\d+)?\b/g,'number');
 return found;
}
export function makeQuiz(days,count=10){
 const out=[];
 for(const d of days)for(const item of d.items){
  const all=[item.title,...(item.points||[])].join(' ').toLowerCase(),mine=[];
  for(const line of mix([item.title,...(item.points||[])])){
   if(line.length<15||/^\s*:|:\s*\/|\/\s*\./.test(line))continue;
   for(const {a,kind} of mix(answers(line))){
    const wrong=POOLS[kind]?mix(POOLS[kind].filter(x=>!all.includes(x.toLowerCase()))).slice(0,3):numberOptions(a,kind);
    if(wrong.length<3)continue;
    const hide=t=>t.replace(new RegExp(re(a),'gi'),'_____');
    mine.push({q:hide(line),topic:line===item.title?'':hide(item.title),a,options:mix([a,...wrong]),date:d.date});
    break;
   }
  }
  out.push(...mine.slice(0,2));
 }
 return mix(out).slice(0,count);
}

// ---- Rivers: wrong options come from the same river group first ----
const riverQuiz=count=>{const all=[...D.in_.r,...D.wb.r],qs=[];
 for(const r of all)for(const [key,ask] of [['s','Where does this river rise: '],['e','Where does this river end: '],['t','Which are tributaries of the ']]){
  if(!r[key])continue;
  const others=list=>mix([...new Set(list.map(x=>x[key]).filter(v=>v&&v!==r[key]))]);
  const wrong=[...new Set([...others(all.filter(x=>x.g===r.g)),...others(all)])].slice(0,3);
  if(wrong.length===3)qs.push({q:ask+r.n+'?',options:mix([r[key],...wrong]),a:r[key],why:''});
 }
 return mix(qs).slice(0,count);
};

// ---- AI question maker ----
const SDK='https://www.gstatic.com/firebasejs/13.5.1/firebase-';
const MODELS=[...new Set(['gemini-helium',AI_MODEL,'gemini-3.5-flash-lite'])]; // best free model first
const PER_TOPIC=3,BATCH=6;

const SETTER=`You are a senior question setter for Indian competitive exams (UPSC, WBCS, SSC, banking).
Write multiple-choice questions from the NOTES. Write up to ${PER_TOPIC} questions per topic, each testing a different fact.

Truth:
- The correct answer must be fully supported by that topic's notes. The notes may be newer than your knowledge: never "correct" them.
- Never invent a fact for the correct answer. If a topic is too thin for a fair question, write none for it.

Wrong options (most important):
- A well-prepared candidate must have to think between at least three options.
- Same category, same field, same level of detail as the answer: rival organisations, ministries, neighbouring states, people holding similar posts, sister schemes, earlier editions of the same index or summit.
- Numbers, ranks and dates must be close and in the same format (for 37th: 35th, 39th, 41st, not 2nd or 150th).
- All four options must have similar length and grammar. The answer must not stand out.
- No joke, absurd or obviously unrelated options. No "All of the above" or "None of the above".
- No wrong option may also be true.

Question styles, mixed: direct but precise; "Consider the following statements" (put each statement on its own line, options like "1 only", "2 only", "Both 1 and 2", "Neither 1 nor 2"; a false statement changes one small detail); "Which of the following is NOT correct"; match the pairs; application or static-GK link where the answer still comes from the notes.

Each question must make sense on its own. Name the event, scheme or body. Never say "according to the notes/passage". Do not give the answer away in the question.
"why": one or two sentences giving the correct fact. Do not mention option numbers.`;

const CHECKER=`You are a strict exam moderator. For each question, solve it yourself using the NOTES for the topic.
Set "answer" to the position (0-3) of the correct option. Set "ok" to false if any of these is true: two options could be correct; none is correct; the notes do not support the answer; the question is unclear; the answer is obvious without studying (odd option out, given away by wording, or silly wrong options). The notes are the truth even if they differ from your knowledge.`;

const wait=ms=>new Promise(r=>setTimeout(r,ms));
let sdk;
function load(){
 return sdk??=Promise.all(['app','ai','firestore','auth'].map(n=>import(SDK+n+'.js'))).catch(e=>{sdk=null;throw e});
}

// Sends one request and returns the parsed JSON. Falls back to the next model if one fails or is out of quota.
async function ask(system,prompt,shape,note){
 const [A,I]=await load(),S=I.Schema;
 const ai=I.getAI(A.getApp(),{backend:new I.GoogleAIBackend()});
 let last;
 for(const name of MODELS)for(let tries=0;tries<2;tries++){
  try{
   const model=I.getGenerativeModel(ai,{model:name,systemInstruction:system,generationConfig:{responseMimeType:'application/json',responseSchema:shape(S),thinkingConfig:{thinkingLevel:'HIGH'}}});
   return JSON.parse((await model.generateContent(prompt)).response.text());
  }catch(e){
   last=e;console.warn(name,e);
   const busy=/429|quota|exhaust|503|overload|unavailable/i.test(e.message||'');
   if(!busy||tries)break;
   note('The free AI limit is busy. Waiting 40 seconds…');await wait(40000);
  }
 }
 throw last;
}

const questionShape=S=>S.array({items:S.object({properties:{topic:S.integer(),q:S.string(),options:S.array({items:S.string()}),answer:S.integer(),why:S.string()}})});
const checkShape=S=>S.array({items:S.object({properties:{n:S.integer(),answer:S.integer(),ok:S.boolean()}})});

// Rejects badly formed or give-away questions before they reach the checker.
export function sound(x){
 if(!x||typeof x.q!=='string'||!Array.isArray(x.options)||x.options.length!==4)return false;
 if(!Number.isInteger(x.answer)||x.answer<0||x.answer>3)return false;
 const o=x.options.map(s=>String(s).trim()),low=o.map(s=>s.toLowerCase());
 if(low.some(s=>!s)||new Set(low).size!==4||low.some(s=>/\b(all|none) of (the )?(above|these)\b/.test(s)))return false;
 if(/according to the (notes|passage|text)|in the (notes|passage)/i.test(x.q))return false;
 const right=o[x.answer],longest=Math.max(...o.filter((_,i)=>i!==x.answer).map(s=>s.length));
 if(right.length>25&&right.length>longest*1.6)return false;
 // the answer printed in the question (statement and pair questions repeat terms on purpose)
 if(!/\n|statement|following|match/i.test(x.q)&&right.length>3&&x.q.toLowerCase().includes(right.toLowerCase()))return false;
 return true;
}

const hash=s=>{let h=5381;for(let i=0;i<s.length;i++)h=(h*33^s.charCodeAt(i))>>>0;return h.toString(36)};
const noteText=t=>`${t.title}\n${t.points.map(p=>'- '+p).join('\n')}`;
export const topicsIn=(days,from,to)=>days.filter(d=>(!from||d.date>=from)&&(!to||d.date<=to)).flatMap(d=>d.items.map(x=>{
 const t={date:d.date,title:String(x.title||''),points:[...(x.points||[]),...(x.extraPoints||[])].map(String).filter(p=>p.trim())};
 t.key=hash(noteText(t));return t; // an edited topic gets a new key, so its questions are rewritten
}));

// Writes and checks questions for up to BATCH topics. Returns one list per topic.
async function generate(topics,note){
 const notes=topics.map((t,i)=>`TOPIC ${i} (news dated ${t.date})\n${noteText(t)}`).join('\n\n');
 note('Writing questions…');
 const made=(await ask(SETTER,'NOTES\n\n'+notes,questionShape,note)).filter(x=>sound(x)&&topics[x.topic]).map(x=>{
  const right=x.options[x.answer],options=mix(x.options);
  return {topic:x.topic,q:x.q.trim(),options,answer:options.indexOf(right),why:String(x.why||'')};
 });
 const out=topics.map(()=>[]);
 if(!made.length)return out;
 note('A second pass is solving them to remove weak ones…');
 const paper=made.map((x,n)=>`QUESTION ${n} (topic ${x.topic})\n${x.q}\n${x.options.map((o,i)=>`${i}) ${o}`).join('\n')}`).join('\n\n');
 const marks=await ask(CHECKER,`NOTES\n\n${notes}\n\nQUESTIONS\n\n${paper}`,checkShape,note);
 for(const m of marks){const x=made[m.n];if(x&&m.ok&&m.answer===x.answer)out[x.topic].push({id:hash(x.q),q:x.q,options:x.options,a:x.options[x.answer],why:x.why})}
 return out;
}

// ---- Question bank: saved in this browser, and in your library so other devices can reuse it ----
const read=(k)=>{try{return JSON.parse(localStorage.getItem(k))||{}}catch{return {}}};
const write=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){console.info(e)}};
const BANK='quiz-bank-v1',SEEN='quiz-seen-v1';
async function cloud(date){
 const [,,F,Au]=await load(),user=Au.getAuth().currentUser;
 return user&&{F,ref:F.doc(F.getFirestore(),'users',user.uid,'quizbank',date)};
}
async function loadBank(dates){
 const bank=read(BANK);
 await Promise.allSettled(dates.map(async date=>{const c=await cloud(date);if(!c)return;const s=await c.F.getDoc(c.ref);if(s.exists())Object.assign(bank,s.data())}));
 return bank;
}
function keep(bank,date,key,list){
 bank[key]=list;write(BANK,bank);
 cloud(date).then(c=>c&&c.F.setDoc(c.ref,{[key]:list},{merge:true})).catch(e=>console.info('Question bank stayed on this device.',e));
}

// Builds a test: random topics from the range, least-asked questions first.
export async function buildTest(days,{from,to,count},note){
 const topics=mix(topicsIn(days,from,to));
 if(!topics.length)return {quiz:[],error:'No topics in these dates.'};
 note('Checking your saved questions…');
 const bank=await loadBank([...new Set(topics.map(t=>t.date))]),seen=read(SEEN);
 const quiz=[],used=new Set(),ready=[];let error='';
 const take=t=>{
  const best=mix((bank[t.key]||[]).filter(x=>!used.has(x.id))).sort((a,b)=>(seen[a.id]||0)-(seen[b.id]||0))[0];
  if(!best||quiz.length>=count)return false;
  used.add(best.id);quiz.push({...best,date:t.date,key:t.key});return true;
 };
 for(let i=0;i<topics.length&&quiz.length<count;i+=BATCH){
  const group=topics.slice(i,i+BATCH),fresh=group.filter(t=>!bank[t.key]);
  if(fresh.length&&!error){
   try{
    const lists=await generate(fresh,m=>note(`${m} (${quiz.length} of ${count} ready)`));
    fresh.forEach((t,k)=>keep(bank,t.date,t.key,lists[k]));
   }catch(e){console.error(e);error=e.message||String(e)}
  }
  for(const t of group){take(t);ready.push(t)}
 }
 // fewer topics than questions: take a second and third question from each
 for(let round=1;round<PER_TOPIC&&quiz.length<count;round++)ready.forEach(take);
 return {quiz:mix(quiz),error};
}

// ---- Screen ----
// Seconds per question. Easy is about UPSC prelims pace (100 in 2 hours), tight is about SSC CGL pace (100 in 1 hour).
export const PACE={easy:72,tight:36};
const STATS='quiz-stats-v1';
const CSS=`.quiz h2{white-space:pre-line}.q-range{display:grid;grid-template-columns:1fr 1fr;gap:10px}.q-quick,.q-seg,.q-row{display:flex;gap:6px;flex-wrap:wrap;margin:8px 0}.q-quick button{padding:5px 12px;font-size:.85rem}.q-seg button{flex:1;min-width:130px}.quiz .q-seg button.on small{color:#fff}.quiz .q-seg button.on,.quiz .q-row button.on,.q-pal button.now{background:var(--accent);border-color:var(--accent);color:#fff}.q-drop{margin-left:8px;font-size:.8rem}
.q-bar{display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px}.q-time{font-weight:800;font-size:1.3rem;font-variant-numeric:tabular-nums}.q-time.low{color:#c0392b}.q-pal{display:flex;flex-wrap:wrap;gap:5px;margin:12px 0}.q-pal button{width:36px;height:36px;padding:0;font-size:.82rem}.q-pal .done{background:var(--tint)}.q-pal .flag{border:2px solid #e0a11b}.quiz .opt.picked{background:var(--tint);border-color:var(--accent)}
.q-hero{text-align:center;padding:8px 0}.q-ring{width:150px;height:150px}.q-tiles{display:grid;grid-template-columns:repeat(auto-fit,minmax(105px,1fr));gap:8px;margin:12px 0}.q-tiles div{border:1px solid var(--line);border-radius:12px;padding:8px;text-align:center;font-size:.8rem}.q-tiles strong{display:block;font-size:1.4rem;color:var(--ink)}
.q-rev{border-top:1px solid var(--line);padding:10px 0}.q-rev p{white-space:pre-line}.q-chart{width:100%;height:auto;display:block}.q-chart text{font-size:11px;fill:#5d628a}.q-key{display:flex;gap:14px;flex-wrap:wrap;font-size:.85rem}.q-key i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:5px}.quiz details table{width:100%;font-size:.85rem;text-align:left}`;
const iso=d=>`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const shortDate=s=>new Date(s+'T12:00').toLocaleDateString('en-IN',{day:'numeric',month:'short',year:'numeric'});
export const clock=s=>`${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;
const pct=(a,b)=>b?Math.round(a/b*100):0;

// ---- Practice record: kept in this browser and in your library ----
export async function loadStats(){
 const all=read(STATS);
 try{const c=await statsCloud();if(c){const s=await c.F.getDoc(c.ref);if(s.exists())Object.assign(all,s.data())}}catch(e){console.info(e)}
 write(STATS,all);
 return Object.values(all).sort((a,b)=>a.at-b.at);
}
async function statsCloud(){
 const [,,F,Au]=await load(),user=Au.getAuth().currentUser;
 return user&&{F,ref:F.doc(F.getFirestore(),'users',user.uid,'quizstats','history')};
}
function saveAttempt(a){
 const all=read(STATS),id=String(a.at);all[id]=a;write(STATS,all);
 statsCloud().then(c=>c&&c.F.setDoc(c.ref,{[id]:a},{merge:true})).catch(e=>console.info('Result stayed on this device.',e));
}

export function summary(list,now=new Date()){
 const sum=k=>list.reduce((n,a)=>n+a[k],0),right=sum('right'),wrong=sum('wrong'),skipped=sum('skipped'),total=sum('total');
 const days=new Set(list.map(a=>iso(new Date(a.at)))),d=new Date(now);let streak=0;
 if(!days.has(iso(d)))d.setDate(d.getDate()-1);
 while(days.has(iso(d))){streak++;d.setDate(d.getDate()-1)}
 const week=[...Array(7)].map((_,i)=>{const x=new Date(now);x.setDate(x.getDate()-6+i);return {label:x.toLocaleDateString('en-IN',{weekday:'short'}),value:list.filter(a=>iso(new Date(a.at))===iso(x)).reduce((n,a)=>n+a.right+a.wrong,0)}});
 const months={};
 for(const a of list)for(const [m,[r,t]] of Object.entries(a.months||{})){months[m]??=[0,0];months[m][0]+=r;months[m][1]+=t}
 return {tests:list.length,right,wrong,skipped,total,streak,week,accuracy:pct(right,right+wrong),best:Math.max(0,...list.map(a=>pct(a.right,a.total))),
  trend:list.slice(-20).map(a=>({label:new Date(a.at).toLocaleDateString('en-IN',{day:'numeric',month:'short'}),value:pct(a.right,a.total)})),
  months:Object.keys(months).sort().slice(-8).map(m=>({label:MONTHS[+m.slice(5)-1].slice(0,3)+' '+m.slice(2,4),value:pct(...months[m])}))};
}

// ---- Charts (plain SVG; hover a point or bar to see its value) ----
const OUTCOME=[['Correct','#0f7a58'],['Wrong','#c0392b'],['Skipped','#b9bdd0']];
function donut(values,centre,cls='q-ring'){
 const total=values.reduce((a,b)=>a+b,0)||1,C=2*Math.PI*48;let at=0;
 const arcs=values.map((v,i)=>{if(!v)return '';const len=v/total*C,arc=`<circle r="48" cx="60" cy="60" fill="none" stroke="${OUTCOME[i][1]}" stroke-width="16" stroke-dasharray="${Math.max(1,len-(v===total?0:2))} ${C}" stroke-dashoffset="${-at}" transform="rotate(-90 60 60)"><title>${OUTCOME[i][0]}: ${v}</title></circle>`;at+=len;return arc}).join('');
 return `<svg class="${cls}" viewBox="0 0 120 120" role="img" aria-label="${values.map((v,i)=>OUTCOME[i][0]+' '+v).join(', ')}">${arcs}<text x="60" y="67" text-anchor="middle" style="font-size:22px;font-weight:800;fill:#14213d">${centre}</text></svg>`;
}
const key=values=>`<div class="q-key">${OUTCOME.map(([n,c],i)=>`<span><i style="background:${c}"></i>${n}: ${values[i]}</span>`).join('')}</div>`;
function chart(points,type,unit,max){
 const W=560,H=180,L=34,B=22,T=14;max=max||Math.max(1,...points.map(p=>p.value));
 const step=(W-L)/points.length,x=i=>L+step*(i+.5),y=v=>T+(H-T-B)*(1-v/max);
 const grid=[0,.5,1].map(f=>`<line x1="${L}" x2="${W}" y1="${y(max*f)}" y2="${y(max*f)}" stroke="#e3e0f5"/><text x="${L-5}" y="${y(max*f)+4}" text-anchor="end">${Math.round(max*f)}${unit}</text>`).join('');
 const tip=p=>`<title>${p.label}: ${p.value}${unit}</title>`;
 const marks=type==='bar'
  ?points.map((p,i)=>{const w=Math.min(36,step-6),h=y(0)-y(p.value),r=Math.min(4,h);return `<path d="M${x(i)-w/2} ${y(0)}v${r-h}q0 ${-r} ${r} ${-r}h${w-2*r}q${r} 0 ${r} ${r}V${y(0)}Z" fill="#6a55d9">${tip(p)}</path>`}).join('')
  :`<polyline fill="none" stroke="#6a55d9" stroke-width="2" points="${points.map((p,i)=>x(i)+','+y(p.value)).join(' ')}"/>`+points.map((p,i)=>`<circle cx="${x(i)}" cy="${y(p.value)}" r="4.5" fill="#6a55d9" stroke="#fff" stroke-width="2">${tip(p)}</circle>`).join('');
 const every=Math.ceil(points.length/8);
 const labels=points.map((p,i)=>i%every?'':`<text x="${x(i)}" y="${H-6}" text-anchor="middle">${p.label}</text>`).join('');
 return `<svg class="q-chart" viewBox="0 0 ${W} ${H}" role="img">${grid}${marks}${labels}</svg><details><summary><small>Show numbers</small></summary><table>${points.map(p=>`<tr><td>${p.label}</td><td>${p.value}${unit}</td></tr>`).join('')}</table></details>`;
}

const cheer=p=>p>=90?['Outstanding work! 🏆','This is topper-level recall. Keep the streak alive.']
 :p>=75?['Great job! 🎯','You have a strong grip. A quick look at the misses will sharpen it further.']
 :p>=50?['Good effort! 💪','You are past halfway. Revise the misses and try them again.']
 :['Well done for showing up! 🌱','Every mistake here is one you can avoid in the exam. Review them and go again.'];

export function quizView(app,days,esc){
 const first=days[0]?.date||'',last=days.at(-1)?.date||'';
 app.innerHTML=`<style>${CSS}</style><header class="d-head"><div><h1>Mock test</h1><p>Exam-style questions from your saved notes.</p></div></header><section class="card quiz"></section>`;
 const box=app.querySelector('.quiz'),$=s=>box.querySelector(s),all=s=>[...box.querySelectorAll(s)];
 let mode='practice',pace='easy';
 const setup=()=>{
  box.innerHTML=`<div class="q-seg" data-group="mode"><button data-v="practice">Practice mode<br><small>No timer, answers at once</small></button><button data-v="exam">Exam mode<br><small>Timed, answers at the end</small></button></div>
  <div class="q-seg" data-group="pace"><button data-v="easy">Easy time<br><small>${PACE.easy} sec a question</small></button><button data-v="tight">Tight time<br><small>${PACE.tight} sec a question</small></button></div>
  <div class="q-quick"><button data-q="all">All</button><button data-q="7">Last 7 days</button><button data-q="30">Last 30 days</button><button data-q="month">This month</button></div>
  <div class="q-range"><label>From<input type="date" class="field" id="from" value="${first}"></label><label>To<input type="date" class="field" id="to" value="${last}"></label></div>
  <label>Questions<select id="count" class="field"><option>10</option><option selected>20</option><option>30</option><option>50</option></select></label>
  <label>Subject<select id="subject" class="field"><option value="news">Current affairs</option><option value="rivers">Rivers of India and West Bengal</option></select></label>
  <p id="info" role="status"></p><div class="q-row"><button class="primary" id="start">Start test</button><button id="progress">📊 My progress</button></div>`;
  const info=()=>{
   const n=topicsIn(days,$('#from').value,$('#to').value).length,count=+$('#count').value;
   $('#info').textContent=($('#subject').value==='rivers'?'Dates do not apply to rivers.':`${n} topics in these dates.`)+(mode==='exam'?` Time limit: ${clock(count*PACE[pace])}.`:'');
  };
  const choose=()=>{
   all('[data-group] button').forEach(b=>b.classList.toggle('on',b.dataset.v===(b.parentElement.dataset.group==='mode'?mode:pace)));
   $('[data-group=pace]').hidden=mode!=='exam';info();
  };
  all('[data-group] button').forEach(b=>b.onclick=()=>{if(b.parentElement.dataset.group==='mode')mode=b.dataset.v;else pace=b.dataset.v;choose()});
  all('[data-q]').forEach(b=>b.onclick=()=>{
   const q=b.dataset.q,now=new Date(),back=new Date(now);
   if(q==='all'){$('#from').value=first;$('#to').value=last}
   else{if(q==='month')back.setDate(1);else back.setDate(now.getDate()-(+q-1));$('#from').value=iso(back);$('#to').value=iso(now)}
   info();
  });
  $('#from').onchange=$('#to').onchange=$('#subject').onchange=$('#count').onchange=info;choose();
  $('#progress').onclick=progress;
  $('#start').onclick=async()=>{
   const from=$('#from').value,to=$('#to').value,count=+$('#count').value;
   if($('#subject').value==='rivers')return run(riverQuiz(count));
   if(from&&to&&from>to)return $('#info').textContent='"From" is after "To".';
   box.innerHTML='<div class="spin"></div><p id="info" role="status" style="text-align:center">Starting…</p>';
   let result;
   try{result=await buildTest(days,{from,to,count},m=>{if(box.isConnected&&$('#info'))$('#info').textContent=m})}
   catch(e){console.error(e);result={quiz:[],error:e.message}}
   if(!box.isConnected)return;
   const {quiz,error}=result;
   if(quiz.length===count)return run(quiz);
   box.innerHTML=`<p>${quiz.length?`Only ${quiz.length} good questions are available right now.`:'No questions could be made.'}</p>${error?`<p><small>${esc(error)}</small></p>`:''}${quiz.length?'<button class="primary" id="go">Start with these</button> ':''}<button id="again">Back</button>`;
   if(quiz.length)$('#go').onclick=()=>run(quiz);
   $('#again').onclick=setup;
  };
 };

 const run=quiz=>{
  const exam=mode==='exam',started=Date.now(),limit=quiz.length*PACE[pace],answers=quiz.map(()=>null),flags=new Set();
  let i=0,timer=0,finished=false;
  const spent=()=>Math.round((Date.now()-started)/1000);
  const tick=()=>{
   if(!box.isConnected||finished)return clearInterval(timer);
   const left=Math.max(0,limit-spent()),el=$('.q-time');
   if(el){el.textContent='⏱ '+clock(left);el.classList.toggle('low',left<=Math.max(30,limit*.1))}
   if(!left)finish(true);
  };
  const show=()=>{
   const x=quiz[i],picked=answers[i],right=x.options.indexOf(x.a),locked=!exam&&picked!==null;
   box.innerHTML=`<div class="q-bar"><small>Question ${i+1} of ${quiz.length}${x.date?' · '+shortDate(x.date):''}</small>${exam?'<span class="q-time" role="timer"></span>':''}</div><h2>${esc(x.q)}</h2>${x.options.map((o,k)=>`<button class="opt${exam&&picked===k?' picked':''}${locked&&k===right?' ok':''}${locked&&picked===k&&k!==right?' no':''}" data-k="${k}"${locked?' disabled':''}>${esc(o)}</button>`).join('')}${locked&&x.why?`<p>${esc(x.why)}</p>`:''}
   <div class="q-row">${exam?`<button id="prev"${i?'':' disabled'}>Previous</button><button id="flag"${flags.has(i)?' class="on"':''}>Mark for review</button><button id="clear">Clear</button><button id="next"${i+1<quiz.length?'':' disabled'}>Next</button><button class="primary" id="submit">Submit exam</button>`:`<button class="primary" id="next">${i+1<quiz.length?(locked?'Next':'Skip'):'See result'}</button>`}</div>
   ${exam?`<div class="q-pal">${quiz.map((_,n)=>`<button data-n="${n}" class="${n===i?'now':answers[n]!==null?'done':''}${flags.has(n)?' flag':''}" aria-label="Question ${n+1}">${n+1}</button>`).join('')}</div>`:''}`;
   all('.opt').forEach((b,k)=>b.onclick=()=>{answers[i]=k;show()});
   if(exam){
    $('#prev').onclick=()=>{i--;show()};
    $('#flag').onclick=()=>{flags.has(i)?flags.delete(i):flags.add(i);show()};
    $('#clear').onclick=()=>{answers[i]=null;show()};
    $('#submit').onclick=()=>{const open=answers.filter(a=>a===null).length;if(confirm(open?`${open} question(s) not answered. Submit anyway?`:'Submit your exam?'))finish(false)};
    all('[data-n]').forEach(b=>b.onclick=()=>{i=+b.dataset.n;show()});
    tick();
   }
   $('#next').onclick=()=>{if(i+1<quiz.length){i++;show()}else if(!exam)finish(false)};
  };
  const finish=timeUp=>{
   if(finished)return;finished=true;clearInterval(timer);
   const state=quiz.map((x,n)=>answers[n]===null?2:x.options[answers[n]]===x.a?0:1),count=[0,1,2].map(s=>state.filter(v=>v===s).length);
   const months={},seen=read(SEEN);
   quiz.forEach((x,n)=>{
    if(x.id&&state[n]!==2)seen[x.id]=(seen[x.id]||0)+1;
    if(x.date&&state[n]!==2){const m=x.date.slice(0,7);months[m]??=[0,0];months[m][1]++;if(!state[n])months[m][0]++}
   });
   write(SEEN,seen);
   const attempt={at:Date.now(),mode,pace:exam?pace:'',total:quiz.length,right:count[0],wrong:count[1],skipped:count[2],secs:exam?Math.min(limit,spent()):spent(),months};
   saveAttempt(attempt);
   result(quiz,answers,state,attempt,timeUp);
  };
  if(exam)timer=setInterval(tick,500);
  show();
 };

 const result=(quiz,answers,state,a,timeUp)=>{
  const score=pct(a.right,a.total),[title,line]=cheer(score),count=[a.right,a.wrong,a.skipped],missed=quiz.filter((_,n)=>state[n]);
  let only=missed.length>0;
  box.innerHTML=`<div class="q-hero">${timeUp?'<p><b>Time is up.</b> Your answers were submitted.</p>':''}<h2>${title}</h2><p>${line}</p>${donut(count,score+'%')}<p><b>${a.right} out of ${a.total}</b> correct</p></div>${key(count)}
  <div class="q-tiles"><div><strong>${clock(a.secs)}</strong>Time taken</div><div><strong>${Math.round(a.secs/a.total)}s</strong>Per question</div><div><strong>${pct(a.right,a.right+a.wrong)}%</strong>Accuracy</div><div><strong>${a.mode==='exam'?(a.pace==='tight'?'Tight':'Easy'):'Practice'}</strong>${a.mode==='exam'?'Exam time':'Mode'}</div></div>
  <div class="q-row">${missed.length?'<button class="primary" id="retry">Retry my mistakes</button>':''}<button id="again">New test</button><button id="progress">📊 My progress</button></div>
  <div class="q-row"><button data-f="1">To revise (${missed.length})</button><button data-f="">All questions</button></div><div id="review"></div>`;
  const review=()=>{
   all('[data-f]').forEach(b=>b.classList.toggle('on',!!b.dataset.f===only));
   $('#review').innerHTML=quiz.map((x,n)=>only&&!state[n]?'':`<div class="q-rev"><small>Q${n+1} · ${OUTCOME[state[n]][0]}</small><p>${esc(x.q)}</p>${state[n]===1?`<p style="color:#c0392b">Your answer: ${esc(x.options[answers[n]])}</p>`:''}<p style="color:#0f7a58"><b>Correct: ${esc(x.a)}</b></p>${x.why?`<small>${esc(x.why)}</small>`:''}${x.key?`<button class="quiet q-drop" data-drop="${n}">Remove bad question</button>`:''}</div>`).join('')||'<p>Nothing to revise. Superb!</p>';
   all('[data-drop]').forEach(b=>b.onclick=()=>{const x=quiz[+b.dataset.drop],bank=read(BANK);keep(bank,x.date,x.key,(bank[x.key]||[]).filter(y=>y.id!==x.id));b.textContent='Removed from future tests';b.disabled=true});
  };
  all('[data-f]').forEach(b=>b.onclick=()=>{only=!!b.dataset.f;review()});
  review();
  if(missed.length)$('#retry').onclick=()=>{mode='practice';run(mix(missed).map(x=>({...x,options:mix(x.options)})))};
  $('#again').onclick=setup;$('#progress').onclick=progress;
  box.scrollIntoView?.({block:'start'});
 };

 const progress=async()=>{
  box.innerHTML='<div class="spin"></div>';
  const list=await loadStats();
  if(!box.isConnected)return;
  if(!list.length){box.innerHTML='<h2>Your progress</h2><p>Finish one test and your graphs will appear here.</p><button id="again">Back</button>';$('#again').onclick=setup;return}
  const s=summary(list),count=[s.right,s.wrong,s.skipped];
  box.innerHTML=`<div class="q-bar"><h2>Your progress</h2><button id="again">Back</button></div>
  <div class="q-tiles"><div><strong>${s.tests}</strong>Tests</div><div><strong>${s.total}</strong>Questions</div><div><strong>${s.accuracy}%</strong>Accuracy</div><div><strong>${s.best}%</strong>Best score</div><div><strong>${s.streak}</strong>Day streak</div></div>
  <h3>Score in your last ${s.trend.length} test(s)</h3>${chart(s.trend,'line','%',100)}
  <h3>All your answers</h3><div class="q-hero">${donut(count,pct(s.right,s.total)+'%')}${key(count)}</div>
  <h3>Questions answered, last 7 days</h3>${chart(s.week,'bar','')}
  ${s.months.length?`<h3>Accuracy by news month</h3>${chart(s.months,'bar','%',100)}`:''}`;
  $('#again').onclick=setup;
 };
 setup();
}
