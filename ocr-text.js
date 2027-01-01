// Turns the raw words read from a screenshot into clean titles and points.

// Removes video-banner text and stray slide numbers. "LIVE" is matched in capitals only,
// so an ordinary sentence containing "live" is not cut off.
export const cleanLines=raw=>String(raw||'').split(/\r?\n/).map(l=>l
 .replace(/LIVE CURRENT AFFAIRS BY.*?(?=LIVE AT|$)/i,' ')
 .replace(/LIVE AT\s+\d{1,2}:\d{2}(?:\s*[AP]M)?/i,' ')
 .replace(/\bLIVE\b.*$/,'')
 .replace(/^\d{1,3}(?:\s+\d{1,3})+\s*/,'')
 .replace(/\s+/g,' ')
 .replace(/^[\s.,;:|_~]+|[\s|_~=—–]+$/g,''))
 .filter(l=>/[\p{L}\p{N}]/u.test(l)&&!/^(?:\d{1,3}|Revision\s*\/?|Current Affairs|Important Days\s*\/?)$/i.test(l));

// Bullet signs, including the letters and symbols that text recognition often reads them as.
const BULLET=/^(?:[•●▪◦‣»*■□◆➤►✔✓¢©«°·-]|[eo](?=\s+[A-Z0-9₹“"]))\s*/;
// A line ending like this has not finished its sentence.
const UNFINISHED=/(?:[,&-]|\b(?:of|and|the|in|for|to|with|on|at|by|from|a|an))$/i;

// One point per line. Wrapped lines are joined back to the line above.
export function toPoints(lines){
 const bulleted=lines.filter(l=>BULLET.test(l)).length>1;
 return lines.reduce((out,line)=>{
  const marked=BULLET.test(line),text=line.replace(BULLET,'').trim(),prev=out.at(-1);
  if(!text)return out;
  const wrapped=prev!==undefined&&!marked&&(bulleted||/^[a-z]/.test(text)||UNFINISHED.test(prev));
  if(wrapped)out[out.length-1]=prev+(/\w-$/.test(prev)?'':' ')+text;
  else out.push(text);
  return out;
 },[]).join('\n');
}

// Compares lines by their letters and numbers only, so punctuation differences do not hide a repeat.
const key=s=>String(s).toLowerCase().replace(/[^\p{L}\p{M}\p{N}]+/gu,'');

// Leaves out text that is already in the box, which happens when the same slide is cropped twice.
export function onlyNew(existing,added,isTitle){
 if(isTitle){const k=key(added);return k.length>3&&key(existing).includes(k)?'':added}
 const have=new Set(String(existing).split('\n').map(key));
 return added.split('\n').filter(l=>{const k=key(l);if(k.length<4)return true;if(have.has(k))return false;have.add(k);return true}).join('\n');
}
