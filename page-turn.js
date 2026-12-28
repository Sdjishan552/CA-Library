// Page turn: the page swings open on its left edge like a book leaf, while the page beneath
// rises to meet the reader. It animates the real pages, so nothing reloads or redraws.
// sheet = the leaf that swings. forward: it opens away; otherwise it swings back in.
// Returns a function that finishes the turn at once.
export function curl(book,sheet,forward,done){
 const under=[...book.querySelectorAll(':scope>.page')].find(p=>p!==sheet);
 const timing={duration:650,easing:'cubic-bezier(.45,.05,.3,1)',fill:'both',direction:forward?'normal':'reverse'};
 sheet.classList.add('turning');
 const moves=[sheet.animate([
  {transform:'rotateY(0deg)',filter:'brightness(1)',opacity:1},
  {transform:'rotateY(52deg)',filter:'brightness(.93)',opacity:1,offset:.7},
  {transform:'rotateY(92deg)',filter:'brightness(.84)',opacity:0}
 ],timing)];
 if(under)moves.push(under.animate([
  {transform:'scale(.97)',filter:'brightness(.88)'},
  {transform:'scale(1)',filter:'brightness(1)'}
 ],timing));
 let finished=false;
 const finish=()=>{
  if(finished)return;finished=true;
  moves.forEach(m=>m.cancel());sheet.classList.remove('turning');done();
 };
 moves[0].onfinish=finish;
 return finish;
}