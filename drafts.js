// Unsaved news (screenshots and any typed text) is kept in this browser until you save or delete it.
let opening;
const open=()=>opening??=new Promise((resolve,reject)=>{
 const r=indexedDB.open('ca-drafts',1);
 r.onupgradeneeded=()=>r.result.createObjectStore('drafts',{keyPath:'id'});
 r.onsuccess=()=>resolve(r.result);r.onerror=()=>reject(r.error);
}).catch(e=>{opening=null;throw e});
const run=async(mode,work)=>{
 const db=await open();
 return new Promise((resolve,reject)=>{
  const t=db.transaction('drafts',mode),request=work(t.objectStore('drafts'));
  t.oncomplete=()=>resolve(request.result);t.onabort=t.onerror=()=>reject(t.error);
 });
};
export const allDrafts=async()=>(await run('readonly',s=>s.getAll())).sort((a,b)=>a.id-b.id);
export const putDraft=d=>run('readwrite',s=>s.put(d));
export const removeDraft=id=>run('readwrite',s=>s.delete(id));
