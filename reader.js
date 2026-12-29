// Recall: blurs the answers on a topic page and leaves each point's heading to act as the question.
let on=false;try{on=localStorage.getItem('recall')==='1'}catch{}
const style=document.createElement('style');
style.textContent=`body.recall .book .ans:not(.shown){filter:blur(6px);user-select:none;cursor:pointer}
body.recall .book .ans:not(.shown) *{pointer-events:none}
.ans{display:block}[data-recall][aria-pressed=true]{background:#5b46c8!important;color:#fff!important}`;
document.head.append(style);
// Puts everything after a point's heading into one block. A point without a heading is all answer.
function mark(li){
 if(li.querySelector(':scope>.ans'))return;
 const ans=document.createElement('span');ans.className='ans';
 ans.append(...[...li.childNodes].filter(n=>n.nodeName!=='STRONG'));li.append(ans);
}
function apply(){
 document.body.classList.toggle('recall',on);
 document.querySelector('[data-recall]')?.setAttribute('aria-pressed',on);
 document.querySelectorAll('.book .note-points>li:not(.mine)').forEach(mark);
}
document.addEventListener('click',e=>{
 if(e.target.closest('[data-recall]')){
  on=!on;try{localStorage.setItem('recall',on?'1':'0')}catch{}
  document.querySelectorAll('.ans.shown').forEach(x=>x.classList.remove('shown'));return apply();
 }
 if(on)e.target.closest('.book .note-points>li:not(.mine)')?.querySelector(':scope>.ans')?.classList.add('shown');
});
new MutationObserver(()=>{
 const tools=document.querySelector('.reader-tools');
 if(!tools||!document.getElementById('bookmark'))return;
 if(!tools.querySelector('[data-recall]')){tools.insertAdjacentHTML('afterbegin','<button type="button" class="secondary" data-recall>Recall</button>');apply()}
 else if(document.querySelector('.book .note-points>li:not(.mine):not(:has(>.ans))'))apply();
}).observe(document.getElementById('app'),{childList:true,subtree:true});