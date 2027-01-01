// Lays out the points of a news page.
// Desktop: two columns. If everything fits without scrolling, the left column is filled first, then the right.
// If it is too long for both, the points are shared so that both columns are about the same height and the area scrolls.
// Phones and narrow areas (such as beside the notes panel): one column.
const ONE_COLUMN='(max-width:899px), (pointer:coarse) and (max-height:600px)';
const MIN_WIDTH=560;

// How many points go in the left column.
export function splitColumns(heights,available){
 let used=0,k=0;
 while(k<heights.length&&used+heights[k]<=available)used+=heights[k++];
 const total=heights.reduce((a,b)=>a+b,0);
 if(k===heights.length||(k>0&&total-used<=available))return k;
 // Too long for both: break where the two columns come closest to the same height.
 let left=0,best=1,gap=Infinity;
 for(let i=0;i<heights.length-1;i++){
  left+=heights[i];
  const difference=Math.abs(total-2*left);
  if(difference<gap){gap=difference;best=i+1}
 }
 return best;
}

const tall=el=>{const s=getComputedStyle(el);return el.offsetHeight+parseFloat(s.marginTop)+parseFloat(s.marginBottom)};
const list=(items=[],start=1)=>{const ol=document.createElement('ol');ol.className='note-points';ol.start=start;ol.append(...items);return ol};

export function layoutPoints(page){
 const content=page?.querySelector('.topic-content');
 if(!content||!content.clientWidth)return;
 // Moving a point while it is being edited would take the cursor away.
 if(content.contains(document.activeElement)&&document.activeElement.matches('textarea,input'))return;
 const wrapper=content.querySelector(':scope>.note-point-columns');
 const lists=[...(wrapper||content).querySelectorAll(':scope>.note-points')];
 const items=lists.flatMap(x=>[...x.children]);
 if(!items.length)return;
 if(items.length<2||content.clientWidth<MIN_WIDTH||matchMedia(ONE_COLUMN).matches){
  if(wrapper)wrapper.replaceWith(list(items));
  return;
 }
 const top=content.scrollTop;
 let columns=wrapper;
 if(!columns){columns=document.createElement('div');columns.className='note-point-columns';lists[0].before(columns);columns.append(...lists,list())}
 const [left,right]=columns.children;
 // offsetHeight is not distorted by the page-turn animation.
 const heights=items.map(tall),style=getComputedStyle(content);
 let available=content.clientHeight-parseFloat(style.paddingTop)-parseFloat(style.paddingBottom)-2;
 // Room taken by whatever sits below the points. An opened "Add point" form is not counted.
 for(const other of content.children)if(other!==columns)available-=tall(other.matches('details')?other.querySelector('summary'):other)+(other.matches('details')?parseFloat(getComputedStyle(other).marginTop):0);
 const k=splitColumns(heights,available);
 if(left.children.length!==k){left.append(...items.slice(0,k));right.append(...items.slice(k))}
 right.start=k+1;
 content.scrollTop=top;
}

// Lays the pages out again whenever the room changes: window size, zoom, notes panel, fonts arriving.
export function watchPoints(book){
 let frame=0;
 const run=()=>{cancelAnimationFrame(frame);frame=requestAnimationFrame(()=>book.querySelectorAll(':scope>.page').forEach(layoutPoints))};
 const observer=new ResizeObserver(run);observer.observe(book);
 document.fonts?.ready.then(run);
 return ()=>{observer.disconnect();cancelAnimationFrame(frame)};
}
