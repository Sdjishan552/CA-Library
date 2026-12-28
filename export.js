// Export notes for a chosen date range: copy or download as JSON or Excel (CSV).
export const pick=(days,from,to)=>days.filter(d=>d.date>=from&&d.date<=to);

export const toJSON=days=>JSON.stringify(days.map(d=>({date:d.date,topics:d.items.map(x=>({
 title:x.title,points:x.points||[],...(x.extraPoints?.length?{myPoints:x.extraPoints}:{})
}))})),null,1);

// Excel: one row per topic. A leading space stops text such as "=..." running as a formula.
const cell=v=>{v=String(v??'');if(/^[=+\-@]/.test(v))v=' '+v;return `"${v.replace(/"/g,'""')}"`};
const table=days=>[['Date','Topic no','Topic','Points','My points'],
 ...days.flatMap(d=>d.items.map((x,i)=>[d.date,i+1,x.title,(x.points||[]).join('\n'),(x.extraPoints||[]).join('\n')]))];
export const toCSV=days=>table(days).map(r=>r.map(cell).join(',')).join('\r\n');
// Tab-separated, so a paste into Excel or Google Sheets fills separate columns.
export const toTSV=days=>table(days).map(r=>r.map(cell).join('\t')).join('\n');

function save(name,text,type){
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([text],{type}));a.download=name;
 document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}

export function exportView(app,days,toast){
 if(!days.length){app.innerHTML='<header class="d-head"><div><h1>Export notes</h1><p>Choose the dates, then copy or download.</p></div></header><div class="empty"><h2>Nothing to export yet</h2><p>Add a PDF first.</p></div>';return}
 const first=days[0].date,last=days[days.length-1].date,monthStart=last.slice(0,8)+'01';
 app.innerHTML=`<header class="d-head"><div><h1>Export notes</h1><p>Choose the dates, then copy or download.</p></div></header><section class="card export">
 <div class="range"><label>From<input type="date" class="field" id="from" value="${monthStart<first?first:monthStart}"></label><label>To<input type="date" class="field" id="to" value="${last}"></label></div>
 <p id="count" role="status"></p>
 <h3>JSON (best for AI)</h3><div class="export-actions"><button class="primary" data-act="copy-json">Copy JSON</button><button data-act="file-json">Download .json</button></div>
 <h3>Excel</h3><div class="export-actions"><button data-act="copy-table">Copy for Excel</button><button data-act="file-csv">Download .csv</button></div></section>`;
 const box=app.querySelector('.export'),from=box.querySelector('#from'),to=box.querySelector('#to');
 const chosen=()=>pick(days,from.value,to.value);
 const update=()=>{
  const list=chosen(),topics=list.reduce((t,d)=>t+d.items.length,0);
  box.querySelector('#count').textContent=!from.value||!to.value?'Choose both dates.':from.value>to.value?'“From” date is after “To” date.':`${list.length} ${list.length===1?'day':'days'}, ${topics} ${topics===1?'topic':'topics'} selected.`;
  box.querySelectorAll('[data-act]').forEach(b=>b.disabled=!topics);
 };
 from.oninput=to.oninput=update;update();
 box.onclick=async e=>{
  const act=e.target.closest('[data-act]')?.dataset.act;if(!act)return;
  const list=chosen(),name=`ca-notes_${from.value}_to_${to.value}`;
  if(act==='file-json')return save(name+'.json',toJSON(list),'application/json');
  // The first character (BOM) makes Excel read ₹ and other symbols correctly.
  if(act==='file-csv')return save(name+'.csv','\ufeff'+toCSV(list),'text/csv;charset=utf-8');
  try{await navigator.clipboard.writeText(act==='copy-json'?toJSON(list):toTSV(list));toast('Copied. Now paste it where you need it.')}
  catch{toast('Could not copy. Use the download button.')}
 };
}
