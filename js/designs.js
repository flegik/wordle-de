/* Styles are earned from canonical run history, never from a mutable award counter. */
(function(root){
'use strict';
const STEP=500;
const names=['Waldgrün','Salbei','Jade','Mitternacht','Bernstein','Lavendel','Nordsee','Rubin','Moos','Kupfer','Gletscher','Flieder','Koralle'];
const hues=[157,92,162,220,36,262,192,344,114,21,202,282,5];
function best(state){
 let record=0;
 for(const e of state.sessionEvents)if(e.mode==='survivor')record=Math.max(record,e.solved);
 for(const s of Object.values(state.sessions)){
  if(s.mode==='survivor'&&s.status==='playing'){
   const solved=s.roundEnds.reduce((n,r)=>n+Number(r.reason==='won'),0);
   record=Math.max(record,solved);
  }
 }
 return record;
}
function allowed(state,index){
 return Number.isSafeInteger(index)&&index>=0&&(index===0||index*STEP<=best(state));
}
function design(index){
 const variant=index%names.length,series=Math.floor(index/names.length);
 const name=names[variant]+(series?' '+(series+1):'');
 const hue=(hues[variant]+series*47)%360;
 const saturation=[61,20,78,43,51,43,62,54,31,45,38,39,48][variant];
 const radius=[8,6,12,3,7,10,5,9,13,4,11,6,8][variant];
 return {name,vars:`--hue:${hue};--sat:${saturation}%;--round:${radius}px`};
}
function apply(body,index=0){
 body.dataset.design=String(index);
 for(const pair of design(index).vars.split(';')){
  const [key,value]=pair.split(':');
  body.style.setProperty?.(key,value);
 }
}
const format=n=>n.toLocaleString('de-DE');
function gallery(state){
 const solved=best(state),unlocked=Math.floor(solved/STEP),current=state.survivorDesign||0;
 const cards=Array.from({length:Math.min(201,Math.max(4,unlocked+2))},(_,i)=>{
  const d=design(i),selected=i===current,locked=i>unlocked;
  return `<button class="skin" style="${d.vars}" data-action="pick-design" data-index="${i}" aria-pressed="${selected}" ${locked?'disabled':''}>
   <span class="swatch" aria-hidden="true"><i></i><i></i><i></i><i></i><i></i></span>
   <span><strong>${d.name}</strong><small>${i?format(i*STEP)+' Wörter':'Standard'}</small></span>
   <small>${selected?'✓ Aktiv':locked?'Gesperrt':'Wählen'}</small></button>`;
 }).join('');
 return `<section class="panel designs"><h3>Survivor-Designs</h3>
  <p>Alle 500 gelösten Wörter in einem Run schaltest du ein Design für die App frei. Es bleibt auch nach dem Run verfügbar.</p>
  <strong>${format(solved)} Wörter im besten Run</strong>
  ${unlocked<200?`<progress value="${solved%STEP}" max="500" aria-label="Fortschritt zum nächsten Design"></progress><small>Noch ${format(STEP-solved%STEP)} bis ${design(unlocked+1).name}</small>`:''}
  <div class="skin-list">${cards}</div></section>`;
}
const api={STEP,best,allowed,design,apply,gallery};
root.ForestDesigns=api;
if(typeof module!=='undefined')module.exports=api;
})(globalThis);
