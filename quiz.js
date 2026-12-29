// Offline MCQ maker: wrong options are always the same kind as the answer.
import D from './rivers-data.js';
const L=s=>s.split(',');
const POOLS={
 state:L('Andhra Pradesh,Arunachal Pradesh,Assam,Bihar,Chhattisgarh,Goa,Gujarat,Haryana,Himachal Pradesh,Jharkhand,Karnataka,Kerala,Madhya Pradesh,Maharashtra,Manipur,Meghalaya,Mizoram,Nagaland,Odisha,Punjab,Rajasthan,Sikkim,Tamil Nadu,Telangana,Tripura,Uttar Pradesh,Uttarakhand,West Bengal'),
 city:L('New Delhi,Mumbai,Kolkata,Chennai,Bengaluru,Hyderabad,Ahmedabad,Pune,Jaipur,Lucknow,Gurugram,Bhopal,Patna,Guwahati,Shillong,Kochi,Indore,Nagpur,Varanasi,Visakhapatnam,Surat,Chandigarh,Bhubaneswar,Singur'),
 country:L('Sri Lanka,Nepal,Bhutan,Bangladesh,China,Japan,Russia,Germany,France,Italy,Brazil,Canada,Australia,Indonesia,Vietnam,Singapore,Maldives,Mauritius,Egypt,Kenya,South Africa,United States,United Kingdom,Saudi Arabia'),
 org:L('RBI,SEBI,ISRO,DRDO,NITI Aayog,NABARD,SIDBI,IRDAI,UPSC,NHAI,BEL,HAL,BHEL,IMF,WHO,UNESCO,UNICEF,WTO,FAO,ILO'),
 person:L('Arindam Bagchi,Vinay Kwatra,Ruchira Kamboj,Taranjit Sandhu,Azim Premji,Ratan Tata,Sudha Murty,Kailash Satyarthi,Catherine Pollard,Amina Mohammed,Antonio Guterres,Sanjay Malhotra,Shaktikanta Das,Ajay Seth,Tuhin Kanta Pandey,V Narayanan')
};
const riverQuiz=()=>{const all=[...D.in_.r,...D.wb.r],qs=[];
 for(const r of all)for(const [key,ask] of [['s','Where does this river rise: '],['e','Where does this river end: '],['t','Which are tributaries of the ']]){
  const wrong=mix([...new Set(all.map(x=>x[key]).filter(v=>v!==r[key]))]).slice(0,3);
  qs.push({q:ask+r.n+'?',topic:'',a:r[key],options:mix([r[key],...wrong])});
 }
 return mix(qs).slice(0,10);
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
export function quizView(app,days,esc){
 const months=[...new Set(days.map(d=>d.date.slice(0,7)))];
 const name=m=>MONTHS[+m.slice(5)-1]+' '+m.slice(0,4);
 app.innerHTML=`<header class="d-head"><div><h1>Mock test</h1><p>10 questions from your saved notes.</p></div></header><section class="card quiz"><p>Choose the months to be tested on.</p><select id="scope" class="field"><option value="">All months</option><option value="rivers">Rivers of India and West Bengal</option>${months.map(m=>`<option value="${m}">${name(m)}</option>`).join('')}</select><button class="primary" id="start">Start test</button></section>`;
 const box=app.querySelector('.quiz');
 box.querySelector('#start').onclick=()=>{
  const scope=box.querySelector('#scope').value,quiz=scope==='rivers'?riverQuiz():makeQuiz(days.filter(d=>d.date.startsWith(scope)));
  if(!quiz.length){box.querySelector('p').textContent='Not enough facts yet to make questions. Add more notes.';return}
  let i=0,score=0;const missed=[];
  const ask=()=>{
   const x=quiz[i];
   box.innerHTML=`<small>Question ${i+1} of ${quiz.length}</small>${x.topic?`<p>${esc(x.topic)}</p>`:''}<h2>${esc(x.q)}</h2>${x.options.map((o,k)=>`<button class="opt" data-k="${k}">${esc(o)}</button>`).join('')}<button class="primary" id="next" hidden>${i+1<quiz.length?'Next':'See score'}</button>`;
   box.querySelectorAll('.opt').forEach(b=>b.onclick=()=>{
    const right=x.options[b.dataset.k]===x.a;right?score++:missed.push(x);
    box.querySelectorAll('.opt').forEach(o=>{o.disabled=true;if(x.options[o.dataset.k]===x.a)o.classList.add('ok')});
    if(!right)b.classList.add('no');box.querySelector('#next').hidden=false;
   });
   box.querySelector('#next').onclick=()=>{if(++i<quiz.length)return ask();
    box.innerHTML=`<h2>You scored ${score} of ${quiz.length}</h2>${missed.map(m=>`<p>${esc(m.q)}<br><b>${esc(m.a)}</b></p>`).join('')}<button class="primary" id="again">New test</button>`;
    box.querySelector('#again').onclick=()=>quizView(app,days,esc);};
  };
  ask();
 };
}
