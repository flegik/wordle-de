/* Waldgrün home, independent puzzle view and optional Survivor rewards. */
(function(root){
'use strict';
const SV=root.WordleSurvivor,D=root.Deduction,E=root.Engine;
const number=n=>n.toLocaleString('de-DE');
const icons={
 stats:'M4 20V10h3v10zM11 20V4h3v16zM18 20v-7h3v7z',
 settings:'M9.5 3l.6-1h3.8l.6 2 2 .9 2-.8 2.5 2.6-.9 2 1 1.9 1.4.4v3l-1.8.6-.9 2 .8 1.9-2.6 2.4-2-.9-1.8.8-.5 1.7h-3.5l-.6-1.8-2-.8-1.9.9-2.5-2.6.9-1.9-1-2-1.6-.5v-3.4l1.8-.6.9-2-.9-1.8L6.5 4l1.8.8L9.5 4Z M15.5 12a3.5 3.5 0 1 1-7 0 3.5 3.5 0 0 1 7 0',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 0 1 20 0M9 9a3 3 0 1 1 4.5 2.6Q12 12.5 12 14M12 17v.2',
 down:'M6 9l6 6 6-6',right:'M9 5l7 7-7 7',
 heart:'M12 21 3.8 13C-2 6.7 6.7-.5 12 6 17.3-.5 26 6.7 20.2 13Z',
 search:'M18 10a8 8 0 1 1-16 0 8 8 0 0 1 16 0M16 16l6 6',
 calendar:'M3 5h18v16H3zM3 10h18M8 3v4m8-4v4M8 15h2m4 0h2',
 grid:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z'
};
function icon(id,fill=false){
 return `<svg aria-hidden="true" width="22" height="22" viewBox="0 0 24 24" fill="${fill?'currentColor':'none'}" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${icons[id]}"/></svg>`;
}
const shortcut=(action,label)=>`<button class="forest-icon" data-action="${action}" aria-label="${label}">${icon(action)}</button>`;
function home(state,run,resume,day){
 const m=run?SV.metrics(run):null;
 const hearts=Array.from({length:3},(_,i)=>icon('heart',i<(m?.hearts??3))).join('');
 const puzzle=state.deduction&&D.status(state.deduction)==='playing';
 const label=run?'Weiterspielen':'Survivor spielen';
 const classic=resume&&!run&&resume.mode!=='daily';
 const heading=classic?({classic:'Klassisch',random:'Zufall',streak:'Streak'})[resume.mode]:'Survivor';
 const action=classic?'resume':run?'survivor-resume':'survivor-launch';
 const links=[
  ['start','deduction','search','Rätselmodus',puzzle?'Fortsetzen':''],
  ['all-modes','','grid','Alle Modi','']
 ];
 return `<section class="forest-home">
  <header><span class="forest-title">WORDLE DE</span>
  <button class="forest-icon" data-action="start" data-mode="daily" aria-label="Tagesrätsel${state.daily[day]?' ansehen':state.games['daily:'+day]?' fortsetzen':''}">${icon('calendar')}</button>${shortcut('help','Spielregeln')}${shortcut('stats','Statistiken')}${shortcut('settings','Einstellungen')}</header>
  ${root.WORDLE_TEST_VERSION?'<small class="mini">TESTVERSION</small>':''}
  <div class="forest-focus">
    ${m?`<h1 class="run-label">Survivor</h1><strong class="run-count">${number(m.solved)}</strong><span>${m.solved===1?'Wort gelöst':'Wörter gelöst'}</span>`:
    `<h1>${heading}</h1><span>${classic?resume.length+' Buchstaben':'Drei Herzen. Wie weit kommst du?'}</span>`}
    ${classic?'':`<div class="forest-hearts" aria-label="${m?.hearts??3} von 3 Herzen">${hearts}</div>`}
  </div>
  <button class="primary wide forest-play" data-action="${action}"${classic?` data-mode="${resume.mode}"`: ''}>${classic?'Weiterspielen':label}</button>
  <nav aria-label="Schnellstart">${links.map(([a,mode,symbol,title,hint])=>`<button data-action="${a}" data-mode="${mode}">${icon(symbol)}${title}<small>${hint}</small>${icon(mode?'right':'down')}</button>`).join('')}</nav>
 </section>`;
}
function puzzle(s){
 const playing=D.status(s)==='playing',won=D.status(s)==='won';
 const colors={},labels=['Grau','Gelb','Grün'],names=['absent','present','correct'];
 const rows=[...D.clues(s),...s.guesses];
 const grid=Array.from({length:5},(_,i)=>{
  const word=rows[i],active=playing&&i===rows.length;
  const values=word?E.evaluate(word,s.target):null;
  const letters=word||(active?s.input:'');
  const cells=Array.from({length:5},(_,j)=>{
   const letter=letters[j]||'';
   if(values)colors[letter]=Math.max(colors[letter]??0,values[j]);
   const kind=values?names[values[j]]:letter?'filled':'';
   return `<span class="tile ${kind}" aria-label="${letter||'Leer'}${values?', '+labels[values[j]]:''}">${letter}</span>`;
  }).join('');
  return `<div class="row ${active?'current':''}" role="group" aria-label="${i<3?'Vorgabe '+(i+1):'Versuch '+(i-2)}">${cells}</div>`;
 }).join('');
 const note=playing?(s.guesses.length?'Noch 1 Versuch':'2 Versuche übrig'):won?'Gelöst im '+s.guesses.length+'. Versuch':'Die Lösung war';
 return `<section class="deduction ${playing?'playing':'finished'}">
  <header><button class="forest-icon" data-action="home" aria-label="Zur Startseite">‹</button><h1>Rätselmodus</h1><button class="forest-icon" data-action="deduction-help" aria-label="Rätselregeln">${icon('help')}</button></header>
  <div class="puzzle-zone"><div class="board" style="--n:5">${grid}</div></div>
  <div class="puzzle-note" role="status">${note}${playing?'':`<strong>${s.target}</strong>`}</div>
  ${playing?root.DoubleUI.keyboard(colors):`<button class="primary wide" data-action="deduction-next">Nächstes Rätsel</button>
    <div class="footer"><button data-action="deduction-stats">Statistik</button><button data-action="home">Startseite</button></div>`}
 </section>`;
}
function stats(s){
 const t=D.stats(s);
 return `<div class="metrics">${[['Gespielt',t.total],['Gelöst',t.first+t.second],['Im ersten Versuch',t.first],['Im zweiten Versuch',t.second]].map(([label,n])=>`<div class="metric"><small>${label}</small><strong>${number(n)}</strong></div>`).join('')}</div>
 <button class="wide secondary" data-action="start" data-mode="deduction">${s&&D.status(s)==='playing'?'Rätsel fortsetzen':'Neues Rätsel'}</button>`;
}
root.ForestUI={home,puzzle,stats};
})(globalThis);
