// Makes the phone's Back button step back one screen, like a normal app. It exits only from Home.
let render=()=>{},busy=false,skip=false,layers=[];
const now=()=>history.state||{v:null,n:0};
export const onBack=fn=>render=fn;
// Call whenever a screen is shown.
export function record(screen){
 if(busy||skip)return;
 const cur=now();
 if(!history.state)return history.replaceState({...screen,n:0},'');
 if(screen.v!==cur.v)layers=[];
 // Going Home unwinds the whole trail, so the next Back leaves the app.
 if(screen.v==='library'&&cur.n>0){skip=true;return history.go(-cur.n)}
 const deeper=screen.v!==cur.v&&(cur.v==='library'||screen.v==='read'||cur.v==='read');
 history[deeper?'pushState':'replaceState']({...screen,n:cur.n+(deeper?1:0)},'');
}
export const topicShown=topic=>{if(history.state?.v==='read')history.replaceState({...history.state,topic},'')};
// Something opened on top of a screen (a river's details, a dialog): Back closes it first.
export function openLayer(close){layers.push(close);history.pushState({...now(),n:now().n+1},'')}
export function closeLayer(){if(layers.pop()){skip=true;history.back()}}
addEventListener('popstate',()=>{
 if(skip){skip=false;if(!now().v||now().v==='library')history.replaceState({v:'library',n:0},'');return}
 if(layers.length)return layers.pop()();
 if(!history.state)return;
 busy=true;try{render(history.state)}finally{busy=false}
});
