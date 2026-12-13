/* WORDLE DE — offline local modes and an optional online duel service. */
(()=>{'use strict';
const SV=WordleSurvivor,SVU=SurvivorUI,E=Engine,S=WordleStorage,D=DoubleWordle,U=DoubleUI,T=WordleTower,TU=TowerUI,R=WordleSpeedrun,RU=SpeedrunUI,H=WordleTheme,HU=ThemeUI,J=WordleDuel,JU=DuelUI,L=DuelLinks,W=WordRegistry.active(),V=WordRegistry,F=WordSelection,KEY=S.KEY,app=document.querySelector('#app'),modal=document.querySelector('#modal'),toastEl=document.querySelector('#toast');
let onlineController=null;
function openOnline(code=null){if(speedClock.running)pauseSpeed(false);clearTimeout(roundTimer);locked=false;if(modal.open)modal.close();onlineController?.dispose();view='online';app.classList.remove('double-wide','tower-fit','speed-fit','survivor-fit');app.classList.add('theme-fit');onlineController=WordleOnline.mount(app,{code,home(){onlineController=null;view='home';render();}});}
let historicalRound=null,resultIndex=0,imageURL=null,imageGeneration=0;
let state=S.fresh(),view='home',mode='classic',length=5,locked=false,filterMode='all',filterLength='all',memoryOnly=false,toastTimer,roundTimer,pendingUpdate,doubleId=null,towerId=null,swipeStart=null,speedId=null,speedFeedback='',lastSpeedCheckpoint=0,themeId=null,themeCategory='animals',themeLength=5,filterTheme='all',filterThemeLength='all',duelId=null,duelChallenge=null,duelCreated=false,duelLength=5,filterDoubleLength='all',survivorId=null,filterDuel='all',duelComparison=null;
const accepted=Object.fromEntries(Object.entries(W.accepted).map(([n,v])=>[n,new Set(v)]));
let browserStorage;try{browserStorage=globalThis.localStorage;}catch{}
// Device preference only. Restoring a run must not change this screen's size.
const scaleKey='wordle-de:ui-scale',scaleSteps=[85,90,95,100,105,110];
let uiScale=100;
try{
 const saved=Number(browserStorage?.getItem(scaleKey));
 if(scaleSteps.includes(saved))uiScale=saved;
}catch{}
function applyScale(){
 document.body.style.setProperty?.('--ui-scale',String(uiScale/100));
}
applyScale();
function scaleControl(){
 return `<section class="scale-control" aria-labelledby="scale-title">
  <div><strong id="scale-title">UI-Größe</strong>
   <button data-action="scale-reset" ${uiScale===100?'disabled':''}>Standard</button>
  </div>
  <div class="scale-steps">
   <button data-action="scale-down" aria-label="Oberfläche verkleinern" ${uiScale===scaleSteps[0]?'disabled':''}>−</button>
   <output aria-live="polite">${uiScale} %</output>
   <button data-action="scale-up" aria-label="Oberfläche vergrößern" ${uiScale===scaleSteps.at(-1)?'disabled':''}>+</button>
  </div>
 </section>`;
}
function changeScale(action){
 const index=scaleSteps.indexOf(uiScale);
 const next=action==='scale-reset'?100:scaleSteps[index+(action==='scale-up'?1:-1)];
 if(!next||next===uiScale)return;
 uiScale=next;
 applyScale();
 const control=app.querySelector('.scale-control');
 control.querySelector('output').textContent=uiScale+' %';
 control.querySelector('[data-action="scale-down"]').disabled=uiScale===scaleSteps[0];
 control.querySelector('[data-action="scale-up"]').disabled=uiScale===scaleSteps.at(-1);
 control.querySelector('[data-action="scale-reset"]').disabled=uiScale===100;
 try{
  browserStorage.setItem(scaleKey,String(uiScale));
 }catch{toast('UI-Größe gilt nur bis zum nächsten Start.');}
}
const loaded=S.load(browserStorage,W);state=loaded.state;memoryOnly=loaded.readOnly;
let protectedRaw=loaded.readOnly?loaded.raw:null,expectedV2;try{expectedV2=browserStorage.getItem(KEY);}catch{}
if(loaded.readOnly)setTimeout(()=>toast(loaded.error+' Vorhandene Daten bleiben geschützt; beide Backups sichern.'),400);
const date=()=>new Date().toISOString().slice(0,10),keyFor=m=>m==='daily'?'daily:'+date():m,game=()=>view==='result'&&historicalRound?historicalRound:state.games[keyFor(mode)],esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c])),fmt=n=>n===null?'–':n.toLocaleString('de-DE',{maximumFractionDigits:1,minimumFractionDigits:1}),maxTries=g=>g.length<6?6:7;
const puzzles=globalThis.Deduction,forest=globalThis.ForestUI,designs=globalThis.ForestDesigns;
let lastView;
function openPuzzle(){
 historicalRound=null;resultIndex=0;
 state.deduction=puzzles.draw(state.deduction);
 mode='deduction';view='game';save();render();
}
function puzzleInput(k){
 const s=state.deduction;
 if(!s||puzzles.status(s)!=='playing')return;
 if(k==='Enter'){
  const error=puzzles.submit(s);
  if(error)return toast(error);
  beep(puzzles.status(s)==='won');
 }else if(k==='Backspace')s.input=s.input.slice(0,-1);
 else{
  const c=E.normalize(k);
  if(!/^[A-ZÄÖÜẞ]$/.test(c)||s.input.length>=5)return;
  s.input+=c;
 }
 save();app.innerHTML=forest.puzzle(s);
}
const speedClock=R.createClock();
function save(){if(memoryOnly)return false;try{S.save(browserStorage,state,W,{expectedRaw:expectedV2});expectedV2=browserStorage.getItem(KEY);return true;}catch(error){memoryOnly=true;try{protectedRaw=browserStorage.getItem(KEY)!==expectedV2?browserStorage.getItem(KEY):browserStorage.getItem(S.LEGACY_KEY);}catch{}toast(error.message+' Bitte beide Stände als JSON sichern.');return false;}}
function toast(msg){clearTimeout(toastTimer);toastEl.textContent=msg;toastEl.classList.add('show');toastTimer=setTimeout(()=>toastEl.classList.remove('show'),3600);}
function theme(){designs.apply(document.body,state.survivorDesign);document.body.classList.toggle('light',state.settings.light);document.body.classList.toggle('reduced',state.settings.reduced);document.querySelector('meta[name="theme-color"]').content=state.settings.light?'#f0f6f0':'#071b16';}
function confirmBox(title,text,action,label='Bestätigen'){if(modal.open)return;document.querySelector('#modal-content').innerHTML=`<h2>${esc(title)}</h2><p>${esc(text)}</p><button class="primary" id="confirm-action">${esc(label)}</button><button id="cancel-action">Abbrechen</button>`;modal.showModal();document.querySelector('#confirm-action').onclick=()=>{modal.close();action();};document.querySelector('#cancel-action').onclick=()=>modal.close();}
function info(title,text){if(modal.open)return;document.querySelector('#modal-content').innerHTML=`<h2>${esc(title)}</h2><p>${esc(text)}</p><button class="primary" id="close-info">Verstanden</button>`;modal.showModal();document.querySelector('#close-info').onclick=()=>modal.close();}
function beep(win=false){if(!state.settings.sound)return;try{const C=window.AudioContext||window.webkitAudioContext,c=new C();c.resume();[win?523:320,win?659:440,win?784:380].forEach((f,i)=>{const o=c.createOscillator(),g=c.createGain();o.type='sine';o.frequency.value=f;g.gain.setValueAtTime(0,c.currentTime+i*.09);g.gain.linearRampToValueAtTime(.04,c.currentTime+i*.09+.01);g.gain.exponentialRampToValueAtTime(.001,c.currentTime+i*.09+.14);o.connect(g);g.connect(c.destination);o.start(c.currentTime+i*.09);o.stop(c.currentTime+i*.09+.15);});setTimeout(()=>c.close(),700);}catch{}}
function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
function draw(n,selectionMode=mode){const drawn=F.draw(state,n,['classic','random','streak','double','tower','speedrun','duel'].includes(selectionMode)?selectionMode:'classic');state.selection=drawn.selection;return drawn.target;}
function createRound(m,n){const previous=state.games[keyFor(m)];if(previous&&previous.status!=='playing'&&state.events.some(e=>e.id===previous.id)){state.roundResults=state.roundResults||{};state.roundResults[previous.id]=JSON.parse(JSON.stringify(previous));}const d=date(),daily=m==='daily'?E.daily(V.daily(),d):null,nlen=daily?.length||n;const id=globalThis.crypto?.randomUUID?.()||`${Date.now()}-${Math.random().toString(36).slice(2)}`;state.games[keyFor(m)]={id,mode:m,wordVersion:m==='daily'?'de-1':V.current,length:nlen,target:daily?.target||draw(nlen),guesses:[],input:'',status:'playing',hard:state.settings.hard,date:d,started:Date.now()};save();}
function start(m){if(m==='deduction')return openPuzzle();historicalRound=null;resultIndex=0;if(m==='survivor')return openSurvivor();if(m==='online')return openOnline();if(m==='duel')return openDuel();if(m==='theme')return openTheme();if(m==='speedrun')return openSpeed();if(m==='tower')return openTower();if(m==='double')return startDouble();if(locked)return;mode=m;const g=game();if(m==='daily'&&state.daily[date()]){if(g){view='result';render();}else toast('Heute bereits abgeschlossen. Morgen wartet ein neues Wort.');return;}if(g?.status==='playing'){if(m==='classic')length=g.length;view='game';render();return;}if(m==='daily'&&g){view='result';render();return;}createRound(m,m==='classic'?length:4+Math.floor(Math.random()*4));view='game';render();}
function record(g,win,abandoned=false){if(state.events.some(e=>e.id===g.id))return;g.status=win?'won':'lost';g.input='';state.events.push({id:g.id,mode:g.mode,length:g.length,guesses:g.guesses.length,win,abandoned,date:g.mode==='daily'?g.date:date(),wordVersion:g.wordVersion||'de-1'});state.roundResults=state.roundResults||{};state.roundResults[g.id]=JSON.parse(JSON.stringify(g));if(g.mode==='daily')state.daily[g.date]=g.id;if(g.mode==='streak'){state.streak.current=win?state.streak.current+1:0;state.streak.best=Math.max(state.streak.best,state.streak.current);}save();}
function next(){if(historicalRound){historicalRound=null;start(mode);return;}historicalRound=null;resultIndex=0;if(locked)return;if(mode==='survivor')return launchSurvivor();if(mode==='duel')return openDuel();if(mode==='theme'){const s=themeGame();themeCategory=s.categoryId;themeLength=s.rounds[0].length;return launchTheme();}if(mode==='speedrun')return openSpeed();if(mode==='tower')return openTower();if(mode==='double')return startDouble(true);if(mode==='daily'){view='home';render();return;}createRound(mode,mode==='classic'?length:4+Math.floor(Math.random()*4));view='game';render();}
function reportWords(){const session=mode==='survivor'?survivorGame():mode==='double'?doubleGame():mode==='tower'?towerGame():mode==='speedrun'?speedGame():mode==='theme'?themeGame():mode==='duel'?duelGame():null;if(session)return (mode==='tower'?session.rounds.slice(0,T.progress(session).reached):session.rounds).map(r=>({word:r.target,wordVersion:session.wordVersion}));const g=game();return g?[{word:g.target,wordVersion:g.wordVersion||'de-1'}]:[];}
function resultSource(){return mode==='survivor'?survivorGame():mode==='double'?doubleGame():mode==='tower'?towerGame():mode==='speedrun'?speedGame():mode==='theme'?themeGame():mode==='duel'?duelGame():game();}
function render(){
 if(view==='online')return;
 if(lastView!==view)window.scrollTo?.(0,0);
 lastView=view;
 renderScreen();if(view==='stats'){const rows=[...Object.values(state.games).filter(g=>g.status!=='playing'&&!state.roundResults?.[g.id]),...Object.values(state.roundResults||{}),...Object.values(state.sessions).filter(s=>s.status!=='playing')].filter(s=>filterMode==='all'||s.mode===filterMode).filter(s=>filterMode!=='double'||filterDoubleLength==='all'||s.rounds[0].length===Number(filterDoubleLength)).sort((a,b)=>b.started-a.started).slice(0,20);if(rows.length)app.innerHTML+='<section class="panel"><h3>Gespeicherte Ergebnisse</h3>'+rows.map(s=>'<button class="secondary" data-action="result-history" data-id="'+esc(s.id)+'">'+esc(WordleResults.model(s).title)+' · '+(s.status==='won'?'Gelöst':'Abgeschlossen')+'</button>').join('')+'</section>';}if(view==='result'&&reportWords().length){const m=WordleResults.model(resultSource(),state);resultIndex=Math.min(resultIndex,m.boards.length-1);const panel=WordleResults.html(m,resultIndex);app.innerHTML=app.innerHTML.replace('<button class="primary wide" data-action="next">',panel+'<button class="primary wide" data-action="next">');app.innerHTML+='<button class="wide quiet" data-action="report-word">⚑ Wortqualität melden</button>';}}
function resultImage(){if(view!=='result'||modal.open)return;const model=WordleResults.model(resultSource(),state);document.querySelector('#modal-content').innerHTML='<h2>Dein Ergebnis als Bild</h2><label class="setting"><span>Enthält die Lösung / Spoiler<small>Zeigt eingegebene Buchstaben und Lösungswörter.</small></span><input type="checkbox" id="image-spoiler"></label><p id="image-status" role="status">Bild wird erstellt …</p><img id="image-preview" class="image-preview" alt="Vorschau deiner Ergebnisgrafik"><button class="primary" id="image-share" disabled>Bild teilen</button><button id="image-save" disabled>PNG speichern</button><p class="mini">Falls Teilen nicht verfügbar ist: PNG speichern oder die Vorschau lange drücken und „Bild sichern“ wählen. Danach kannst du es in deiner gewünschten App teilen.</p><button id="image-close">Schließen</button>';modal.showModal();let file;
 async function prepare(){const token=++imageGeneration;document.querySelector('#image-share').disabled=true;document.querySelector('#image-save').disabled=true;try{const blob=await WordleResultImage.create(model,{index:resultIndex,spoiler:document.querySelector('#image-spoiler').checked});if(token!==imageGeneration||!modal.open)return;if(imageURL)URL.revokeObjectURL(imageURL);imageURL=URL.createObjectURL(blob);file=new File([blob],'wordle-de-'+model.mode+'.png',{type:'image/png'});document.querySelector('#image-preview').src=imageURL;document.querySelector('#image-save').disabled=false;const possible=WordleResultImage.canShare(file);document.querySelector('#image-share').disabled=!possible;document.querySelector('#image-status').textContent=possible?'Bild fertig. Du kannst es jetzt teilen.':'Bild fertig. Speichere es als PNG oder über die Vorschau.';}catch(error){document.querySelector('#image-status').textContent=error.message;}}
 document.querySelector('#image-spoiler').onchange=prepare;document.querySelector('#image-share').onclick=()=>{if(!file||!WordleResultImage.canShare(file))return;try{navigator.share({files:[file],title:'WORDLE DE'}).catch(error=>{if(error.name!=='AbortError')document.querySelector('#image-status').textContent='Teilen nicht möglich. Bitte PNG speichern.';});}catch{document.querySelector('#image-status').textContent='Teilen nicht möglich. Bitte PNG speichern.';}};document.querySelector('#image-save').onclick=()=>{if(!file)return;const a=document.createElement('a');a.href=imageURL;a.download=file.name;document.body.append(a);a.click();a.remove();};document.querySelector('#image-close').onclick=()=>{modal.close();imageGeneration++;if(imageURL)URL.revokeObjectURL(imageURL);imageURL=null;};prepare();}

function reportWord(){if(view!=='result'||modal.open)return;const words=reportWords();document.querySelector('#modal-content').innerHTML=`<h2>Wortqualität melden</h2><p>Die Meldung bleibt auf deinem Gerät. Sie entfernt kein Wort und wird nicht automatisch gesendet.</p><label>Wort<select id="report-word">${words.map((r,i)=>`<option value="${i}">${esc(r.word)} · ${esc(r.wordVersion)}</option>`).join('')}</select></label><label>Grund<select id="report-reason">${Object.entries(WordReports.reasons).map(([k,t])=>`<option value="${k}">${esc(t)}</option>`).join('')}</select></label><label>Notiz (optional)<textarea id="report-note" maxlength="240" placeholder="Keine persönlichen Daten eintragen"></textarea></label><button class="primary" id="report-save">Lokal speichern</button><button id="report-cancel">Abbrechen</button>`;modal.showModal();document.querySelector('#report-cancel').onclick=()=>modal.close();document.querySelector('#report-save').onclick=()=>{try{const r=words[+document.querySelector('#report-word').value];if(!r)throw Error('Wort wählen.');state=WordReports.add(state,{...r,id:globalThis.crypto?.randomUUID?.()||Date.now()+'-'+Math.random().toString(36).slice(2),mode,reason:document.querySelector('#report-reason').value,note:document.querySelector('#report-note').value});save();modal.close();toast('Meldung lokal gespeichert. Export in den Einstellungen.');}catch(error){toast(error.message);}};}
function renderScreen(){theme();app.classList.toggle('survivor-fit',false);app.classList.toggle('tower-fit',false);app.classList.toggle('speed-fit',false);app.classList.toggle('theme-fit',false);

 if(mode==='deduction'&&view==='game'){
  app.classList.toggle('double-wide',false);
  if(state.deduction){app.innerHTML=forest.puzzle(state.deduction);return;}
  view='home';
 }
 if(mode==='survivor'&&['game','result','survivor-between','survivor-upgrade'].includes(view)){
 const s=survivorGame();if(s){const stage=SV.stage(s);view=stage==='word'?'game':stage==='result'?'result':'survivor-'+stage;app.classList.toggle('double-wide',false);app.classList.toggle('survivor-fit',view==='game');if(view==='game')renderSurvivorGame();else app.innerHTML=stage==='result'?SVU.result(s,state.sessionEvents):SVU.between(s);return;}view='home';}
 if(view==='survivor-start'){app.classList.toggle('double-wide',false);app.innerHTML=SVU.start(runningSurvivor(),state.sessionEvents);return;}
 if(mode==='duel'&&['game','result'].includes(view)){const s=duelGame();if(s){view=s.status==='playing'?'game':'result';app.classList.toggle('double-wide',false);app.classList.toggle('theme-fit',view==='game');if(view==='game')renderDuelGame();else app.innerHTML=JU.result(s,state.sessionEvents,fmt,duelComparison);return;}view='duel-hub';}
 if(view.startsWith('duel-')){app.classList.toggle('double-wide',false);if(view==='duel-hub')app.innerHTML=JU.hub(state);else if(view==='duel-random')app.innerHTML=JU.random(duelLength);else if(view==='duel-wish')app.innerHTML=JU.wish();else if(view==='duel-invite'){try{app.innerHTML=JU.invitation(pendingDuel(),state,duelCreated);}catch{app.innerHTML=JU.invalid();}}else app.innerHTML=JU.invalid();return;}
 if(mode==='theme'&&['game','result'].includes(view)){const s=themeGame();if(s){view=s.status==='playing'?'game':'result';app.classList.toggle('double-wide',false);app.classList.toggle('theme-fit',view==='game');if(view==='game')renderThemeGame();else app.innerHTML=HU.result(s,state.sessionEvents,fmt);return;}view='home';}
 if(view==='theme-start'){app.classList.toggle('double-wide',false);app.innerHTML=HU.start(themeCategory,themeLength,runningTheme());return;}
 if(mode==='speedrun'&&['game','result','speed-paused'].includes(view)){
  const s=speedGame();if(s){view=s.status!=='playing'?'result':speedClock.running?'game':'speed-paused';app.classList.toggle('double-wide',false);app.classList.toggle('speed-fit',view==='game');app.innerHTML=view==='game'?RU.game(s,R.remaining(s,speedClock.elapsed(s)),undefined,speedFeedback):view==='result'?RU.result(s,state.sessionEvents,fmt):RU.paused(s);if(view==='game')followSpeedRow();return;}view='home';
 }
 if(view==='speed-start'){app.classList.toggle('double-wide',false);app.innerHTML=RU.start(runningSpeed(),state.sessionEvents);return;}

 if(mode==='tower'&&['game','result','tower-transition'].includes(view)){
  const t=towerGame();if(t){view=t.status!=='playing'?'result':t.pendingTransition?'tower-transition':'game';app.classList.toggle('double-wide',false);app.classList.toggle('tower-fit',view==='game');if(view==='game')renderTowerGame();else app.innerHTML=view==='tower-transition'?TU.transition(t):TU.result(t,state.sessionEvents,fmt);return;}view='home';
 }
 if(view==='tower-start'){app.classList.toggle('double-wide',false);app.innerHTML=TU.start(runningTower(),state.sessionEvents);return;}
 app.classList.toggle('double-wide',mode==='double'&&view==='game');if(mode==='double'&&(view==='game'||view==='result')){const d=doubleGame();if(!d)view='home';else if(view==='game'&&d.status!=='playing')view='result';if(d){app.classList.toggle('double-wide',view==='game');if(view==='game')renderDouble();else app.innerHTML=U.result(d,state.sessionEvents,fmt);return;}}if(view==='game'&&!game()){view='home';toast('Neuer UTC-Tag: Das neue Tagesrätsel ist bereit.');}if(view==='result'&&!game())view='home';const back=`<button class="icon-btn" data-action="home" aria-label="Zur Startseite">‹</button>`;
if(view==='home'){
 const resume=Object.values(state.games).find(g=>g.status==='playing'&&(g.mode!=='daily'||g.date===date()));
 app.innerHTML=(memoryOnly?'<p class="mini danger">Temporärer Speicher – bitte regelmäßig exportieren.</p>':'')+
  forest.home(state,runningSurvivor(),resume,date())+
  `<section class="forest-catalog" id="all-modes" tabindex="-1"><h2>Alle Modi</h2>${resume&&runningSurvivor()?`<button class="wide primary" data-action="resume" data-mode="${resume.mode}">Runde fortsetzen · ${resume.length} Buchstaben</button>`:''}<h2 class="menu-section">KLASSIKER</h2><button class="mode-card" data-action="start" data-mode="deduction"><span><strong>Rätselmodus</strong><small>Drei Vorgaben · zwei Versuche</small></span><span class="arrow">›</span></button><button class="mode-card" data-action="classic"><span class="mode-icon">▦</span><span><strong>Klassischer Modus</strong><small>Deine Wortlänge. Dein Tempo.</small></span><span class="arrow">›</span></button><button class="mode-card" data-action="start" data-mode="random"><span class="mode-icon">⇄</span><span><strong>Zufallsmodus</strong><small>4–7 Buchstaben · jedes Mal neu</small></span><span class="arrow">›</span></button><button class="mode-card" data-action="start" data-mode="daily"><span class="mode-icon">▣</span><span><strong>Tagesrätsel</strong><small>${state.daily[date()]?'Heute abgeschlossen · Ergebnis ansehen':'Ein Wort für alle · täglich um 00:00 UTC'}</small></span><span class="arrow">›</span></button><h2 class="menu-section">ARCADE</h2><button class="mode-card survivor-menu" data-action="start" data-mode="survivor"><span class="mode-icon">❦</span><span><strong>Wordle Survivor</strong><small>${runningSurvivor()?'Dein Run wartet · Fortschritt gespeichert':'Drei Herzen. Neue Wörter. Dein Rekord.'}</small></span><span class="arrow">›</span></button><button class="mode-card" data-action="start" data-mode="streak"><span class="mode-icon">♨</span><span><strong>Streak-Modus</strong><small>${state.streak.current?'Aktuelle Serie: '+state.streak.current:'Wie viele schaffst du in Folge?'} · Rekord ${state.streak.best}</small></span><span class="arrow">›</span></button><button class="mode-card" data-action="start" data-mode="double"><span class="mode-icon">▦▦</span><span><strong>Doppeltes Wordle</strong><small>${Object.values(state.sessions).some(d=>d.mode==='double'&&d.status==='playing')?'Session fortsetzen · Fortschritt gespeichert':'Zwei Wörter · 4–7 Buchstaben · ein Tipp'}</small></span><span class="arrow">›</span></button><button class="mode-card" data-action="start" data-mode="tower"><span class="mode-icon">♜</span><span><strong>Wordle Tower</strong><small>${runningTower()?'Tower fortsetzen · Fortschritt gespeichert':'Vier Etagen. Zwanzig Versuche. Ein Ziel.'}</small></span><span class="arrow">›</span></button><button class="mode-card" data-action="start" data-mode="speedrun"><span class="mode-icon">ϟ</span><span><strong>Speedrun</strong><small>${runningSpeed()?'Speedrun fortsetzen · Zeit gespeichert':'180 Sekunden. Wie viele Wörter schaffst du?'}</small></span><span class="arrow">›</span></button><h2 class="menu-section">ENTDECKEN & FREUNDE</h2><button class="mode-card" data-action="start" data-mode="online"><span class="mode-icon">⚔</span><span><strong>Online-Duell</strong><small>Zwei Spieler · Ergebnisse automatisch vergleichen</small></span><span class="arrow">›</span></button><button class="mode-card" data-action="start" data-mode="theme"><span class="mode-icon">🌿</span><span><strong>Themen-Wordle</strong><small>Wähle dein Thema. Finde das Wort.</small></span><span class="arrow">›</span></button><button class="mode-card" data-action="start" data-mode="duel"><span class="mode-icon">⚔️</span><span><strong>Wort-Duell</strong><small>Fordere deine Freunde heraus!</small></span><span class="arrow">›</span></button><button class="secondary" data-action="home-top">Zurück nach oben</button></section>`;
}
else if(view==='choose'){app.innerHTML=`<header>${back}<span class="eyebrow">KLASSISCH</span><span></span></header><section class="hero"><div class="logo" aria-hidden="true"><i></i><i></i><i></i><i></i></div><h2>Wie lang darf’s sein?</h2><p>Wähle deine nächste Herausforderung.</p></section><div class="lengths">${[4,5,6,7].map(n=>`<button data-action="length" data-n="${n}" class="${length===n?'selected':''}" aria-pressed="${length===n}">${n}</button>`).join('')}</div><p class="mini">BUCHSTABEN</p><button class="primary wide" data-action="launch-classic">${state.games.classic?.status==='playing'?'Laufende Runde fortsetzen':'Spiel starten'}</button><div class="panel"><h3>Ein bisschen Spielraum</h3><p>6 Versuche bei 4–5 Buchstaben.<br>7 Versuche bei 6–7 Buchstaben.</p><span class="badge">${W.solutions[length].length} mögliche Lösungswörter</span></div>`;}
else if(view==='game')renderGame();
else if(view==='result')renderResult();
else if(view==='stats')renderStats(back);
else if(view==='settings'){app.innerHTML=`<header>${back}<strong>Einstellungen</strong><span></span></header><div class="panel"><h3>Dein Spielgefühl</h3>${scaleControl()}${[['light','Helles Design','Dunkel ist der Standard.'],['reduced','Animationen reduzieren','Deine Systemeinstellung wird ebenfalls beachtet.'],['sound','Sanfte Spielklänge','Lokal erzeugt, ohne Audiodownloads.'],['hard','Hard Mode','Grüne Positionen, gelbe Positionen und bekannte Buchstabenmengen sind bindend. Gilt ab der nächsten Runde.']].map(([k,title,desc])=>`<label class="setting"><span>${title}<small>${desc}</small></span><input type="checkbox" data-setting="${k}" ${state.settings[k]?'checked':''}></label>`).join('')}</div>${designs.gallery(state)}<div class="panel"><h3>Deine Daten</h3>${protectedRaw!==null?'<p class="danger">Speicherkonflikt oder ungültige Daten. Dein eigener Stand bleibt erhalten; Originaldaten werden nicht überschrieben.</p><button class="secondary" data-action="recover">↓ Geschützte Originaldaten sichern</button>':''}<button class="secondary" data-action="export">↓ Backup exportieren</button><button class="secondary" data-action="export-reports">Wortmeldungen exportieren</button><button class="secondary" data-action="import">↑ Backup importieren</button><button class="secondary danger" data-action="reset">Statistik zurücksetzen</button><p class="mini">Nur auf diesem Gerät und in diesem Browser gespeichert. Ein JSON-Backup sichert auch Runden und Wortpools.</p></div><div class="panel"><h3>Auf den Homescreen</h3><p>iPhone: in Safari öffnen → Teilen → „Zum Home-Bildschirm“.<br>Android: Browsermenü → „App installieren“ oder „Zum Startbildschirm hinzufügen“.</p><p class="mini" id="offline-status">${location.protocol==='file:'?'Dateimodus: Spielen möglich, PWA erfordert HTTPS oder localhost.':'Offline-Bereitschaft wird geprüft …'}</p>${pendingUpdate?'<button class="secondary" data-action="update">Update laden</button>':''}<p class="mini">WORDLE DE · Wortliste ${W.version}<br>${Object.values(W.solutions).flat().length.toLocaleString('de-DE')} Lösungen · ${Object.values(W.accepted).flat().length.toLocaleString('de-DE')} Eingaben</p></div>`;offlineStatus();}
}
function renderGame(){const g=game(),colors={};g.guesses.forEach(w=>E.letters(w).forEach((c,i)=>colors[c]=Math.max(colors[c]||0,E.evaluate(w,g.target)[i])));const names=['absent','present','correct'];app.innerHTML=`<section class="game"><header><button class="icon-btn" data-action="home" aria-label="Runde pausieren">‹</button><div class="game-top"><strong>${g.length} Buchstaben ${g.hard?'· Hard':''}</strong><small>${{classic:'Klassisch',random:'Zufall',daily:'Tagesrätsel',streak:'Streak · Serie '+state.streak.current}[g.mode]} · Versuch ${Math.min(g.guesses.length+1,maxTries(g))}/${maxTries(g)}</small></div><button class="icon-btn" data-action="game-menu" aria-label="Spielmenü">⋯</button></header><div class="board-wrap"><div class="board" style="--n:${g.length};--rows:${maxTries(g)}" role="group" aria-label="Wortraster">${Array.from({length:maxTries(g)},(_,row)=>{const guess=g.guesses[row],word=guess||((row===g.guesses.length)?g.input:''),r=guess?E.evaluate(guess,g.target):null;return `<div class="row" data-row="${row}">${Array.from({length:g.length},(_,i)=>`<div class="tile ${r?names[r[i]]:(word[i]?'filled':'')}" style="--i:${i}" aria-label="${word[i]||'Leer'}${r?', '+['grau','gelb','grün'][r[i]]:''}">${word[i]||''}</div>`).join('')}</div>`;}).join('')}</div></div><div class="hint">${g.status==='playing'?'Ä, Ö, Ü und ẞ zählen jeweils als ein Buchstabe.':g.status==='won'?'Wunderbar gelöst!':'Das Wort war '+g.target}</div>${U.keyboard(colors)}</section>`;}
function renderResult(){const g=game(),win=g.status==='won',previous=E.summary(state.events.filter(e=>e.id!==g.id&&e.length===g.length&&e.mode===g.mode)),all=E.summary(state.events),dailyDone=g.mode==='daily';app.innerHTML=`<header><button class="icon-btn" data-action="home" aria-label="Zur Startseite">‹</button><span class="eyebrow">${dailyDone?g.date+' · UTC':'DEIN ERGEBNIS'}</span><button class="icon-btn" data-action="stats" aria-label="Statistiken">▥</button></header><section class="result"><div class="result-icon">${win?'🏆':'🌿'}</div><h1>${win?['Stark!','Wortgefühl!','Geschafft!'][g.guesses.length%3]:'Neues Wort, neues Glück.'}</h1><p>${win?`In ${g.guesses.length} von ${maxTries(g)} Versuchen gelöst.`:state.events.find(e=>e.id===g.id)?.abandoned?'Diese Runde wurde abgebrochen.':`Diesmal hat es nicht gereicht · ${g.guesses.length} Versuche.`}</p><div class="solution">${g.target}</div></section><div class="panel"><h3>Dein persönlicher Vergleich</h3><div class="compare"><span>Bisheriger Schnitt · ${g.length} Buchstaben</span><strong>${fmt(previous.avg)}</strong></div><div class="compare"><span>Dieses Wort</span><strong>${win?g.guesses.length:'Nicht gelöst'}</strong></div><p>${win&&previous.avg!==null?(g.guesses.length<previous.avg?'Besser als dein bisheriger Schnitt. Schön gespielt!':'Jedes Wort ist eine neue Herausforderung.'):'Dein nächster Wortmoment wartet schon.'}</p><div class="compare"><span>${g.mode==='streak'?'Streak-Serie':'Aktuelle Siegesserie'}</span><strong>${g.mode==='streak'?state.streak.current:all.current} 🔥</strong></div>${g.mode==='streak'?`<div class="compare"><span>Streak-Rekord</span><strong>${state.streak.best}</strong></div>`:''}</div><button class="primary wide" data-action="next">${dailyDone?'Zur Startseite':g.mode==='streak'&&win?'Serie fortsetzen':'Nächstes Wort'}</button><button class="secondary" data-action="share">↑ Ergebnis teilen</button>${dailyDone?`<p class="mini" id="countdown">Nächstes Tagesrätsel um 00:00 UTC.</p>`:''}`;updateCountdown();}
function modeFilter(){return `<select id="filter-mode" aria-label="Statistik nach Modus">${[['all','Klassiker · alle'],['deduction','Rätselmodus'],['survivor','Wordle Survivor'],['double','Doppeltes Wordle'],['tower','Wordle Tower'],['speedrun','Speedrun'],['theme','Themen-Wordle'],['duel','Wort-Duell'],['classic','Klassisch'],['random','Zufall'],['daily','Tagesrätsel'],['streak','Streak']].map(([v,t])=>`<option value="${v}" ${filterMode===v?'selected':''}>${t}</option>`).join('')}</select>`;}
function renderStats(back){
 if(filterMode==='deduction'){
  app.innerHTML=`<header>${back}<strong>Rätselstatistik</strong><span></span></header><div class="filters">${modeFilter()}</div>${forest.stats(state.deduction)}`;
  return;
 }
 if(filterMode==='survivor'){app.innerHTML=`<header>${back}<strong>Survivor-Statistik</strong><span></span></header><div class="filters">${modeFilter()}</div>${SVU.stats(state.sessionEvents,runningSurvivor())}`;return;}if(filterMode==='duel'){app.innerHTML=`<header>${back}<strong>Duellstatistik</strong><span></span></header><div class="filters">${modeFilter()}</div>${JU.stats(state.sessionEvents,filterDuel,fmt)}`;return;}if(filterMode==='theme'){app.innerHTML=`<header>${back}<strong>Themenstatistik</strong><span></span></header><div class="filters">${modeFilter()}</div>${HU.stats(state.sessionEvents,filterTheme,filterThemeLength,fmt)}`;return;}if(filterMode==='double'||filterMode==='tower'||filterMode==='speedrun'){app.innerHTML=`<header>${back}<strong>${filterMode==='speedrun'?'Speedrun':filterMode==='tower'?'Tower':'Doppel'}-Statistik</strong><span></span></header><div class="filters">${modeFilter()}</div>${filterMode==='speedrun'?RU.stats(state.sessionEvents,fmt,filterDoubleLength):filterMode==='tower'?TU.stats(state.sessionEvents,fmt,filterDoubleLength):U.stats(state.sessionEvents,fmt,filterDoubleLength)}`;return;}const events=state.events.filter(e=>(filterMode==='all'||e.mode===filterMode)&&(filterLength==='all'||e.length===+filterLength)),s=E.summary(events);app.innerHTML=`<header>${back}<strong>Deine Statistiken</strong><span></span></header><div class="filters">${modeFilter()}<select id="filter-length" aria-label="Statistik nach Wortlänge">${[['all','Alle Längen'],...[4,5,6,7].map(n=>[n,n+' Buchstaben'])].map(([v,t])=>`<option value="${v}" ${filterLength===String(v)?'selected':''}>${t}</option>`).join('')}</select></div><div class="metrics">${[['Gespielte Wörter',s.played],['Gewonnen',s.wins],['Verloren',s.losses],['Gewinnquote',s.rate+' %'],['Ø Versuche · Siege',fmt(s.avg)],['Beste Siegesserie',s.best],['Aktuelle Serie',s.current],['Rateversuche',s.attempts]].map(([t,n])=>`<div class="metric"><small>${t}</small><strong>${n}</strong></div>`).join('')}</div><div class="panel"><h3>Dein Schnitt pro Wortlänge</h3>${[4,5,6,7].map(n=>{const a=E.summary(state.events.filter(e=>e.length===n&&(filterMode==='all'||e.mode===filterMode)));return `<div class="compare"><span>${n} Buchstaben <small>· ${a.wins} Siege</small></span><strong>Ø ${fmt(a.avg)}</strong></div>`;}).join('')}</div><div class="panel"><h3>Versuche bis zum Erfolg</h3>${s.dist.map((v,i)=>`<div class="barrow"><span>${i+1}</span><div class="track"><div class="bar" style="width:${v/Math.max(1,...s.dist)*100}%"></div></div><span>${v}</span></div>`).join('')}</div><p class="mini">Nur abgeschlossene Runden. ${s.abandoned} Abbrüche sind als Niederlagen enthalten. Der Durchschnitt zählt ausschließlich Siege. Serien gelten innerhalb des gewählten Filters.</p>`;}
function input(k){if(view!=='game'||locked||modal.open)return;if(mode==='deduction')return puzzleInput(k);if(mode==='survivor')return survivorInput(k);if(mode==='duel')return duelInput(k);if(mode==='theme')return themeInput(k);if(mode==='speedrun')return speedInput(k);if(mode==='tower')return towerInput(k);if(mode==='double')return doubleInput(k);const g=game();if(!g||g.status!=='playing'){render();return;}if(k==='Backspace'){g.input=E.letters(g.input).slice(0,-1).join('');save();renderGame();return;}if(k==='Enter'){submit(g);return;}const c=E.normalize(k);if(/^[A-ZÄÖÜẞ]$/.test(c)&&E.letters(g.input).length<g.length){g.input+=c;save();renderGame();}}
function invalid(msg){toast(msg);const r=app.querySelector(`[data-row="${game().guesses.length}"]`);r?.classList.add('shake');setTimeout(()=>r?.classList.remove('shake'),300);}
function submit(g){if(E.letters(g.input).length!==g.length)return invalid(`${g.length} Buchstaben bitte.`);if(!V.resolve(g.wordVersion||'de-1').accepted[g.length].includes(g.input))return invalid('Dieses Wort steht nicht in der Wortliste.');if(g.guesses.includes(g.input))return invalid('Dieses Wort hast du schon versucht.');if(g.hard){const err=E.hardError(g.input,g.guesses,g.target);if(err)return invalid(err);}locked=true;g.guesses.push(g.input);g.input='';const won=g.guesses.at(-1)===g.target,done=won||g.guesses.length===maxTries(g);if(done)record(g,won);else save();renderGame();const row=app.querySelector(`[data-row="${g.guesses.length-1}"]`);row?.querySelectorAll('.tile').forEach(t=>t.classList.add('flip'));beep(won);const delay=state.settings.reduced||matchMedia('(prefers-reduced-motion: reduce)').matches?80:350+g.length*45;clearTimeout(roundTimer);roundTimer=setTimeout(()=>{if(won){row?.classList.add('win');if(g.mode==='streak')toast(`🔥 ${state.streak.current} in Folge – weiter so!`);}roundTimer=setTimeout(()=>{locked=false;if(done){view='result';render();}},won&&!reduced()?300:80);},delay);}
function gameMenu(){if(mode==='survivor')return survivorMenu();if(mode==='duel')return duelMenu();if(mode==='theme')return themeMenu();if(mode==='speedrun')return pauseSpeed();if(mode==='tower')return towerMenu();if(mode==='double')return doubleMenu();if(locked)return;const g=game();if(!g)return;document.querySelector('#modal-content').innerHTML=`<h2>Kurze Pause?</h2><p>Deine Runde wird automatisch gespeichert. Ein Abbruch zählt als Niederlage.</p><button class="primary" id="continue">Weiterspielen</button><button id="pause">Pausieren & Startseite</button><button class="danger" id="abandon">Runde abbrechen</button>`;modal.showModal();document.querySelector('#continue').onclick=()=>modal.close();document.querySelector('#pause').onclick=()=>{modal.close();view='home';render();};document.querySelector('#abandon').onclick=()=>{modal.close();confirmBox('Runde abbrechen?','Das zählt als Niederlage und beendet die zugehörige Siegesserie.',()=>{record(g,false,true);view='result';render();},'Runde abbrechen');};}
async function share(){if(mode==='survivor')return shareText(SV.share(survivorGame()));if(mode==='duel')return shareText(J.share(duelGame(),W));if(mode==='theme')return shareText(H.share(themeGame(),W));if(mode==='speedrun')return shareText(R.share(speedGame(),state.sessionEvents));if(mode==='tower')return shareText(T.share(towerGame()));if(mode==='double')return shareText(D.share(doubleGame()));const g=game(),grid=g.guesses.map(w=>E.evaluate(w,g.target).map(n=>['⬛','🟨','🟩'][n]).join('')).join('\n'),text=`WORDLE DE · ${g.mode==='daily'?g.date+' (UTC)':{classic:'Klassisch',random:'Zufall',streak:'Streak'}[g.mode]}\n${g.length} Buchstaben · ${g.status==='won'?g.guesses.length:'X'}/${maxTries(g)}${g.hard?' · Hard':''}\n\n${grid}`;return shareText(text);}
async function shareText(text){
 if(navigator.share){try{await navigator.share({text});return;}catch(e){if(e.name==='AbortError')return;}}
 if(navigator.clipboard&&isSecureContext){try{await navigator.clipboard.writeText(text);toast('Ergebnis kopiert.');return;}catch{}}
 document.querySelector('#modal-content').innerHTML='<h2>Ergebnis kopieren</h2><p>Text markieren und kopieren:</p><textarea readonly style="width:100%;min-height:220px"></textarea><button id="close-share">Schließen</button>';modal.querySelector('textarea').value=text;modal.showModal();modal.querySelector('textarea').select();document.querySelector('#close-share').onclick=()=>modal.close();}
// Survivor uses the existing storage lease, keyboard, backup and result pipeline.
function survivorGame(){return state.sessions[survivorId];}
function runningSurvivor(){return Object.values(state.sessions).find(s=>s.mode==='survivor'&&s.status==='playing');}
function openSurvivor(){if(locked)return;mode='survivor';view='survivor-start';render();}
function survivorWord(s){const dict=s?V.resolve(s.wordVersion):W,n=SV.chooseLength(s?SV.metrics(s).solved:0);
 if(dict.version===V.current){const d=F.draw({selection:state.survivorSelection,bags:{},last:{}},n,'survivor');state.survivorSelection=d.selection;return {length:n,target:d.target};}
 return {length:n,target:F.historicalTarget(s,n)};
}
function launchSurvivor(){if(locked||modal.open)return;if(runningSurvivor())return resumeSurvivor();const config=survivorWord(),id=globalThis.crypto?.randomUUID?.()||Date.now()+'-'+Math.random().toString(36).slice(2);const s=SV.create({id,started:Date.now(),...config},W);state.sessions[id]=s;survivorId=id;mode='survivor';view='game';save();render();}
function resumeSurvivor(){historicalRound=null;resultIndex=0;const s=runningSurvivor();if(!s)return openSurvivor();survivorId=s.id;mode='survivor';view='game';render();}
function advanceSurvivor(){const s=survivorGame();if(locked||!s||SV.stage(s)!=='between')return;const next=SV.advance(s,survivorWord(s),V.resolve(s.wordVersion));storeSession(next);view='game';render();}
function pickSurvivor(id,after){const s=survivorGame();if(locked||!s||SV.stage(s)!=='upgrade')return;try{storeSession(SV.chooseUpgrade(s,id,after,V.resolve(s.wordVersion)));render();}catch(e){toast(e.message);}}
function renderSurvivorGame(){app.innerHTML=SVU.game(survivorGame());const area=app.querySelector('.survivor-history'),row=app.querySelector('[data-survivor-current]');if(area?.getBoundingClientRect&&row?.getBoundingClientRect){const a=area.getBoundingClientRect(),r=row.getBoundingClientRect();if(r.bottom>a.bottom-4)area.scrollTop+=r.bottom-a.bottom+4;else if(r.top<a.top+4)area.scrollTop-=a.top-r.top+4;}}
function survivorInput(k){const s=survivorGame();if(!s||SV.stage(s)!=='word')return;const r=SV.active(s);
 if(k==='Enter'){const err=SV.error(s,s.input,V.resolve(s.wordVersion));if(err){toast(err);app.querySelector('[data-survivor-current]')?.classList.add('shake');return;}locked=true;try{const next=SV.submit(s,s.input,Date.now(),V.resolve(s.wordVersion));const solved=next.roundEnds.length>s.roundEnds.length&&next.roundEnds.at(-1).reason==='won'?SV.metrics(next).solved:0;
 const reward=solved&&solved%designs.STEP===0&&solved>designs.best(state);
 storeSession(next);
 if(reward)toast(designs.design(solved/designs.STEP).name+' freigeschaltet! In den Einstellungen auswählen.');
 renderSurvivorGame();app.querySelectorAll(`[data-survivor-row="${r.guesses.length}"] .tile`).forEach(t=>t.classList.add('flip'));beep(SV.active(next).status==='won');clearTimeout(roundTimer);roundTimer=setTimeout(()=>{locked=false;render();},reduced()?80:350+r.length*30);}catch(e){locked=false;toast(e.message);}return;}
 if(k==='Backspace')s.input=E.letters(s.input).slice(0,-1).join('');else{const c=E.normalize(k);if(!/^[A-ZÄÖÜẞ]$/.test(c)||E.letters(s.input).length>=r.length)return;s.input+=c;}save();renderSurvivorGame();
}
function survivorMenu(){const s=survivorGame();if(locked||modal.open||!s||s.status!=='playing')return;document.querySelector('#modal-content').innerHTML='<h2>Dein Run wartet auf dich.</h2><p>Herzen, Upgrades und Eingabe bleiben erhalten. Nur ausdrücklich Beenden schließt den Run ab.</p><button class="primary" id="continue">Weiterspielen</button><button id="pause">Pausieren & Hauptmenü</button><button class="danger" id="abandon">Run beenden</button>';modal.showModal();document.querySelector('#continue').onclick=()=>modal.close();document.querySelector('#pause').onclick=()=>{modal.close();view='home';render();};document.querySelector('#abandon').onclick=()=>{modal.close();confirmBox('Run wirklich beenden?','Deine bisherigen Punkte zählen. Dieser Run kann danach nicht fortgesetzt werden.',()=>{const current=survivorGame();if(current?.status==='playing'){storeSession(SV.abandon(current,Date.now(),V.resolve(current.wordVersion)));view='result';render();}},'Run beenden');};}
// Session controller: the classic round controller above remains independent.
function doubleGame(){return state.sessions[doubleId];}
function reduced(){return state.settings.reduced||matchMedia('(prefers-reduced-motion: reduce)').matches;}
function startDouble(again=false){
 if(locked||modal.open)return;
 const running=Object.values(state.sessions).find(d=>d.mode==='double'&&d.status==='playing');
 if(running){doubleId=running.id;mode='double';view='game';render();return;}
 let choice=again?(doubleGame()?.doubleLengthChoice??doubleGame()?.rounds[0].length??state.doubleLengthChoice??5):(state.doubleLengthChoice??5);
 const launch=()=>{if(Object.values(state.sessions).some(d=>d.mode==='double'&&d.status==='playing')){startDouble();return;}
  const n=D.chooseLength(choice),id=globalThis.crypto?.randomUUID?.()||`${Date.now()}-${Math.random().toString(36).slice(2)}`;
  const session=D.create({id,targets:[draw(n,'double'),draw(n,'double')],started:Date.now(),choice},W);
  state.doubleLengthChoice=choice;state.sessions[id]=session;doubleId=id;mode='double';view='game';save();render();};
 if(again){launch();return;}
 info('Zwei Wörter. Ein Tipp.','Wähle deine Wortlänge. Beide Wörter haben dieselbe Länge. Hard Mode wird hier nicht angewendet; deine globale Einstellung bleibt erhalten.');
 const content=document.querySelector('#modal-content');
 content.innerHTML='<h2>Doppeltes Wordle</h2><p>Zwei verschiedene Wörter. Ein gemeinsamer Tipp.</p><div class="double-lengths" role="group" aria-label="Doppel-Wortlänge">'+[4,5,6,7,'random'].map(n=>'<button data-double-choice="'+n+'" aria-pressed="'+(n===choice)+'" class="'+(n===choice?'selected':'')+'">'+(n==='random'?'Zufall':n+' Buchstaben')+'</button>').join('')+'</div><p id="double-rules"></p><p class="mini">Hard Mode wird hier nicht angewendet; deine globale Einstellung bleibt erhalten.</p><button class="primary" id="close-info">Doppel-Runde starten</button><button id="double-cancel">Zurück</button>';
 const rules=()=>{document.querySelector('#double-rules').textContent=choice==='random'?'Pro Runde gleichwahrscheinlich 4–7 Buchstaben. Gemeinsam 7 / 8 / 9 / 10 Versuche.':choice+' Buchstaben · '+D.limit(choice)+' gemeinsame Versuche.';};rules();
 content.onclick=e=>{const button=e.target.closest('[data-double-choice]');if(!button)return;choice=button.dataset.doubleChoice==='random'?'random':Number(button.dataset.doubleChoice);if(choice!=='random'&&![4,5,6,7].includes(choice))return;content.querySelectorAll('[data-double-choice]').forEach(b=>{const selected=b.dataset.doubleChoice===String(choice);b.classList.toggle('selected',selected);b.setAttribute('aria-pressed',String(selected));});rules();};
 document.querySelector('#close-info').onclick=()=>{modal.close();content.onclick=null;launch();};
 document.querySelector('#double-cancel').onclick=()=>{content.onclick=null;modal.close();};
}
function renderDouble(selection){
 app.innerHTML=U.game(doubleGame(),selection);
 const area=app.querySelector('.double-boards'),id=selection||U.active(doubleGame()),index=Sessions.roundView(doubleGame(),id).guesses.length;
 const row=app.querySelector(`[data-board="${id}"] [data-row="${Math.min(index,doubleGame().attemptBudget-1)}"]`);
 if(area?.getBoundingClientRect&&row?.getBoundingClientRect){const a=area.getBoundingClientRect(),r=row.getBoundingClientRect();if(r.bottom>a.bottom-4)area.scrollTop+=r.bottom-a.bottom+4;else if(r.top<a.top+4)area.scrollTop-=a.top-r.top+4;}
}
function storeSession(session){
 if(session.status==='playing')state.sessions[session.id]=session;
 else state=S.recordSession(state,session,date(),W);
 save();
}
function selectDouble(id){const s=doubleGame();if(locked||!s||!s.rounds.some(r=>r.id===id))return;s.activeRoundId=id;save();renderDouble();}
function doubleInvalid(msg){toast(msg);const s=doubleGame();app.querySelectorAll(`[data-round="${U.active(s)}"][data-row="${Sessions.roundView(s,U.active(s)).guesses.length}"]`).forEach(r=>{r.classList.add('shake');setTimeout(()=>r.classList.remove('shake'),300);});}
function doubleInput(k){
 const s=doubleGame();if(!s||s.status!=='playing'){render();return;}
 const open=D.views(s).find(r=>r.status==='playing');if(open&&Sessions.roundView(s,U.active(s)).status==='won'){s.activeRoundId=open.id;save();renderDouble();}
 if(k==='Enter'){
  const err=D.error(s,s.input||'',W);if(err)return doubleInvalid(err);
  locked=true;const before=D.views(s),session=D.submit(s,s.input,Date.now(),W),newly=D.views(session).filter((r,i)=>r.status==='won'&&before[i].status!=='won');
  storeSession(session);renderDouble(U.active(s));
  session.attempts.at(-1).roundIds.forEach(id=>{const index=Sessions.roundView(session,id).guesses.length-1;app.querySelectorAll(`[data-round="${id}"][data-row="${index}"] .tile`).forEach(t=>t.classList.add('flip'));app.querySelectorAll(`[data-mini-round="${id}"][data-mini-row="${index}"] span`).forEach((t,i)=>{t.style.setProperty('--i',i);t.classList.add('flip');});});
  beep(newly.length>0);clearTimeout(roundTimer);roundTimer=setTimeout(()=>{
   newly.forEach(r=>app.querySelector(`[data-board="${r.id}"] .board`)?.classList.add('win'));
   if(newly.length&&session.status==='playing')toast('Ein Wort geschafft! Jetzt das zweite.');
   roundTimer=setTimeout(()=>{locked=false;if(session.status!=='playing')view='result';render();},newly.length&&!reduced()?300:80);
  },reduced()?40:575);return;
 }
 if(k==='Backspace')s.input=E.letters(s.input||'').slice(0,-1).join('');
 else{const c=E.normalize(k);if(!/^[A-ZÄÖÜẞ]$/.test(c)||E.letters(s.input||'').length>=s.rounds[0].length)return;s.input=(s.input||'')+c;}
 save();renderDouble();
}
function doubleMenu(){
 const s=doubleGame();if(locked||!s||s.status!=='playing'||modal.open)return;
 document.querySelector('#modal-content').innerHTML='<h2>Eine kleine Pause?</h2><p>Beide Wörter, Hinweise und Eingabe bleiben gespeichert. Ein bestätigter Abbruch zählt als verlorene Doppel-Session.</p><button class="primary" id="continue">Weiterspielen</button><button id="pause">Pausieren & Startseite</button><button class="danger" id="abandon">Session abbrechen</button>';
 modal.showModal();document.querySelector('#continue').onclick=()=>modal.close();document.querySelector('#pause').onclick=()=>{modal.close();view='home';render();};
 document.querySelector('#abandon').onclick=()=>{modal.close();confirmBox('Doppel-Session abbrechen?','Dies zählt einmal als Niederlage. Schon gelöste Einzelwörter bleiben in der Doppel-Statistik erhalten.',()=>{const current=doubleGame();if(current?.status==='playing'){storeSession(D.abandon(current,Date.now(),W));view='result';render();}},'Session abbrechen');};
}
app.addEventListener('pointerdown',e=>{if(mode==='double'&&view==='game'&&!locked&&e.target.closest('[data-swipe]'))swipeStart={x:e.clientX,y:e.clientY};else swipeStart=null;});
app.addEventListener('pointerup',e=>{if(!swipeStart)return;const deltaX=e.clientX-swipeStart.x,deltaY=e.clientY-swipeStart.y;swipeStart=null;if(locked||mode!=='double'||view!=='game')return;if(Math.abs(deltaX)>45&&Math.abs(deltaX)>Math.abs(deltaY)*1.5){const s=doubleGame();selectDouble(s.rounds.find(r=>r.id!==U.active(s)).id);}});
app.addEventListener('pointercancel',()=>{swipeStart=null;});
// Tower uses the same state, word bags, animations and share/persistence services.
function towerGame(){return state.sessions[towerId];}
function runningTower(){return Object.values(state.sessions).find(s=>s.mode==='tower'&&s.status==='playing');}
function openTower(){if(locked||modal.open)return;mode='tower';view='tower-start';render();}
function launchTower(){
 if(locked||modal.open)return;
 let s=runningTower();if(!s){const id=globalThis.crypto?.randomUUID?.()||`${Date.now()}-${Math.random().toString(36).slice(2)}`;s=T.create({id,targets:[4,5,6,7].map(n=>draw(n,'tower')),started:Date.now()},W);state.sessions[id]=s;save();}
 towerId=s.id;mode='tower';view='game';render();
}
function followTowerRow(){
 const area=app.querySelector('.tower-history'),row=app.querySelector('[data-current-row]');
 if(!area||!row?.getBoundingClientRect)return;
 const a=area.getBoundingClientRect(),r=row.getBoundingClientRect();
 if(r.bottom>a.bottom-8)area.scrollTop+=r.bottom-a.bottom+8;
 else if(r.top<a.top+4)area.scrollTop-=a.top-r.top+4;
}
function renderTowerGame(index){app.innerHTML=TU.game(towerGame(),index);followTowerRow();}
function advanceTower(){const s=towerGame();if(locked||!s||s.status!=='playing'||!s.pendingTransition)return;storeSession(T.advance(s,W));view='game';render();}
function towerInvalid(message){toast(message);const r=app.querySelector('[data-current-row]');r?.classList.add('shake');setTimeout(()=>r?.classList.remove('shake'),300);}
function towerInput(k){
 const s=towerGame();if(!s||s.status!=='playing'||s.pendingTransition){render();return;}
 const p=T.progress(s),n=p.active.length;
 if(k==='Enter'){
  const err=T.error(s,s.input||'',W);if(err)return towerInvalid(err);
  locked=true;const next=T.submit(s,s.input,Date.now(),W),solved=next.attempts.at(-1).word===p.active.target;
  storeSession(next);renderTowerGame(p.index);
  const row=app.querySelector(`[data-tower-row="${p.active.guesses.length}"]`);row?.querySelectorAll('.tile').forEach(tile=>tile.classList.add('flip'));
  beep(solved);clearTimeout(roundTimer);roundTimer=setTimeout(()=>{if(solved)row?.classList.add('win');roundTimer=setTimeout(()=>{locked=false;render();},solved&&!reduced()?350:60);},reduced()?40:350+n*45);return;
 }
 if(k==='Backspace')s.input=E.letters(s.input||'').slice(0,-1).join('');
 else{const c=E.normalize(k);if(!/^[A-ZÄÖÜẞ]$/.test(c)||E.letters(s.input||'').length>=n)return;s.input=(s.input||'')+c;}
 save();renderTowerGame();
}
function towerMenu(){
 const s=towerGame();if(locked||modal.open||!s||s.status!=='playing')return;
 document.querySelector('#modal-content').innerHTML='<h2>Aufstieg pausieren?</h2><p>Etage, Hinweise, Übergang und Restbudget bleiben gespeichert. Ein bestätigter Abbruch zählt als verlorener Tower.</p><button class="primary" id="continue">Weiterspielen</button><button id="pause">Pausieren & Hauptmenü</button><button class="danger" id="abandon">Tower abbrechen</button>';
 modal.showModal();document.querySelector('#continue').onclick=()=>modal.close();document.querySelector('#pause').onclick=()=>{modal.close();view='home';render();};document.querySelector('#abandon').onclick=()=>{modal.close();confirmBox('Tower abbrechen?','Dies zählt einmal als Niederlage. Deine erreichte Etage und abgeschlossene Wörter bleiben in der Tower-Statistik erhalten.',()=>{const current=towerGame();if(current?.status==='playing'){storeSession(T.abandon(current,Date.now(),W));view='result';render();}},'Tower abbrechen');};
}
/* Phase 4 controller: monotone foreground time, durable resume checkpoints. */
function followSpeedRow(){
 const area=app.querySelector('.speed-board-wrap'),row=app.querySelector('[data-speed-current]');if(!area||!row?.getBoundingClientRect)return;const a=area.getBoundingClientRect(),r=row.getBoundingClientRect();if(r.bottom>a.bottom-4)area.scrollTop+=r.bottom-a.bottom+4;else if(r.top<a.top+4)area.scrollTop-=a.top-r.top+4;
}
function speedGame(){return state.sessions[speedId];}
function runningSpeed(){return Object.values(state.sessions).find(s=>s.mode==='speedrun'&&s.speedrunVersion===1&&s.status==='playing');}
function speedChoice(session){
 const length=R.chooseLength();
 const target=session&&session.wordVersion!==V.current?F.historicalTarget(session,length):draw(length,'speedrun');
 return {length,target};
}
function openSpeed(){if(locked||modal.open)return;mode='speedrun';view='speed-start';render();}
function launchSpeed(){
 if(locked||modal.open)return;
 let s=runningSpeed();if(!s){const choice=speedChoice();s=R.create({id:globalThis.crypto?.randomUUID?.()||`${Date.now()}-${Math.random()}`,started:Date.now(),...choice},W);storeSession(s);}
 speedId=s.id;speedFeedback='';mode='speedrun';resumeSpeed();
}
function resumeSpeed(){const s=speedGame();if(!s||s.status!=='playing'||document.visibilityState==='hidden'||modal.open)return;speedClock.stop();speedClock.resume(s);lastSpeedCheckpoint=performance.now();view='game';render();}
function endSpeed(ms){const s=speedGame();if(!s||s.status!=='playing')return;speedClock.stop();clearTimeout(roundTimer);locked=false;storeSession(R.expire(s,ms,Date.now(),W));view='result';render();}
function checkpointSpeed(){
 const s=speedGame();if(!s||!speedClock.running)return s;
 const next=speedClock.checkpoint(s);if(R.remaining(next)===0){endSpeed(next.activeMs);return null;}
 state.sessions[s.id]=next;lastSpeedCheckpoint=performance.now();save();return next;
}
function pauseSpeed(show=true){
 const s=speedGame();if(!s||s.status!=='playing')return;
 if(speedClock.running){const next=speedClock.pause(s);if(R.remaining(next)===0){endSpeed(next.activeMs);return;}state.sessions[s.id]=next;save();}
 clearTimeout(roundTimer);locked=false;if(show){view='speed-paused';render();}
}
function paintSpeedTime(){
 const s=speedGame();if(!s||!speedClock.running)return;
 if(document.visibilityState==='hidden'||view!=='game'||mode!=='speedrun'){pauseSpeed();return;}
 const ms=speedClock.elapsed(s),left=R.remaining(s,ms);if(left===0){endSpeed(ms);return;}
 const timer=app.querySelector('#speed-time'),bar=app.querySelector('#speed-progress'),box=app.querySelector('.speed-timer');
 if(timer)timer.textContent=RU.time(left);if(bar)bar.style.width=left/R.BUDGET*100+'%';box?.classList.toggle('warning',left<30000&&left>=10000);box?.classList.toggle('urgent',left<10000);
 if(performance.now()-lastSpeedCheckpoint>=500)checkpointSpeed();
}
function speedInvalid(msg){speedFeedback=msg;const feedback=app.querySelector('#speed-feedback');if(feedback)feedback.textContent=msg;const s=speedGame();const row=app.querySelector(`[data-speed-row="${R.active(s).guesses.length}"]`);row?.classList.add('shake');setTimeout(()=>row?.classList.remove('shake'),160);}
function speedInput(k){
 if(!speedClock.running)return;if(document.visibilityState==='hidden'){pauseSpeed();return;}
 // Capture and commit time BEFORE processing a guess or starting an animation.
 const s=checkpointSpeed();if(!s)return;
 const r=R.active(s);
 if(k==='Enter'){
  const err=R.error(s,s.input,W);if(err)return speedInvalid(err);
  locked=true;const old=r.id,next=R.submit(s,s.input,s.activeMs,Date.now(),W,()=>speedChoice(s));
  storeSession(next);const changed=R.active(next).id!==old;
  if(changed){const end=next.roundEnds.at(-1);speedFeedback=end.reason==='won'?`+${R.POINTS[r.length]} Punkte · ${r.target} gelöst!`:`Das Wort war ${r.target} · weiter geht’s!`;beep(end.reason==='won');}
  // Show the evaluated row briefly, then the already persisted next word.
  app.innerHTML=RU.game(next,R.remaining(next,speedClock.elapsed(next)),changed?Sessions.roundView(next,old):undefined,speedFeedback);followSpeedRow();
  app.querySelector(`[data-speed-row="${r.guesses.length}"]`)?.querySelectorAll('.tile').forEach(t=>t.classList.add('flip'));
  clearTimeout(roundTimer);roundTimer=setTimeout(()=>{locked=false;render();},reduced()?30:200);return;
 }
 if(k==='Backspace')s.input=E.letters(s.input).slice(0,-1).join('');
 else{const c=E.normalize(k);if(!/^[A-ZÄÖÜẞ]$/.test(c)||E.letters(s.input).length>=r.length)return;s.input+=c;}
 save();app.innerHTML=RU.game(s,R.remaining(s,speedClock.elapsed(s)),undefined,speedFeedback);followSpeedRow();
}
function skipSpeed(){
 if(locked||!speedClock.running||modal.open)return;if(document.visibilityState==='hidden'){pauseSpeed();return;}
 const s=checkpointSpeed();if(!s)return;locked=true;
 const next=R.skip(s,s.activeMs,Date.now(),W,()=>speedChoice(s));storeSession(next);
 if(next.status!=='playing'){speedClock.stop();locked=false;view='result';render();return;}
 speedFeedback='Übersprungen · −10 Sekunden';render();clearTimeout(roundTimer);roundTimer=setTimeout(()=>{locked=false;},180);
}
function abandonSpeed(){
 pauseSpeed();const s=speedGame();if(!s||s.status!=='playing')return;
 confirmBox('Speedrun abbrechen?','Der Run wird einmal als Abbruch erfasst. Tatsächlich erspielte Punkte bleiben erhalten.',()=>{const current=speedGame();if(current?.status==='playing'){speedClock.stop();storeSession(R.abandon(current,current.activeMs,Date.now(),W));view='result';render();}},'Run abbrechen');
}
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'&&speedClock.running)pauseSpeed();});
window.addEventListener('pagehide',()=>{if(speedClock.running)pauseSpeed();});
setInterval(paintSpeedTime,100);

/* Phase 5: one theme round uses the existing session storage, keyboard and rules. */
function themeGame(){return state.sessions[themeId];}
function runningTheme(){return Object.values(state.sessions).find(s=>s.mode==='theme'&&s.themeContract===1&&s.status==='playing');}
function openTheme(){if(locked||modal.open)return;mode='theme';view='theme-start';render();}
function resumeTheme(){const s=runningTheme();if(!s)return;themeId=s.id;themeCategory=s.categoryId;themeLength=s.rounds[0].length;mode='theme';view='game';render();}
function launchTheme(){
 if(locked||modal.open)return;const running=runningTheme();
 if(running){if(running.categoryId===themeCategory&&running.rounds[0].length===themeLength)return resumeTheme();return confirmBox('Neue Themenrunde starten?','Die laufende Themenrunde wird als bestätigter Abbruch und Niederlage erfasst. Ihre bisherigen Ergebnisse bleiben erhalten.',()=>{storeSession(H.abandon(running,Date.now(),W));launchTheme();},'Neue Runde starten');}
 const selection=H.draw(state,themeCategory,themeLength,V.daily());state.themeBags=selection.themeBags;state.themeLast=selection.themeLast;
 const s=H.create({id:globalThis.crypto?.randomUUID?.()||`${Date.now()}-${Math.random()}`,categoryId:themeCategory,length:themeLength,target:selection.target,started:Date.now(),hard:state.settings.hard},V.daily());themeId=s.id;storeSession(s);mode='theme';view='game';render();
}
function followThemeRow(){const area=app.querySelector('.theme-history'),row=app.querySelector('[data-theme-current]');if(!area||!row?.getBoundingClientRect)return;const a=area.getBoundingClientRect(),r=row.getBoundingClientRect();if(r.bottom>a.bottom-4)area.scrollTop+=r.bottom-a.bottom+4;else if(r.top<a.top+4)area.scrollTop-=a.top-r.top+4;}
function renderThemeGame(){app.innerHTML=HU.game(themeGame());followThemeRow();}
function themeInput(k){
 const s=themeGame();if(!s||s.status!=='playing'){render();return;}const r=Sessions.roundView(s,'word');
 if(k==='Enter'){const err=H.error(s,s.input,W);if(err){toast(err);const row=app.querySelector(`[data-theme-row="${r.guesses.length}"]`);row?.classList.add('shake');setTimeout(()=>row?.classList.remove('shake'),300);return;}
  locked=true;const next=H.submit(s,s.input,Date.now(),W);storeSession(next);renderThemeGame();const row=app.querySelector(`[data-theme-row="${r.guesses.length}"]`);row?.querySelectorAll('.tile').forEach(t=>t.classList.add('flip'));beep(next.status==='won');clearTimeout(roundTimer);roundTimer=setTimeout(()=>{locked=false;view=next.status==='playing'?'game':'result';render();},reduced()?40:350+r.length*45);return;
 }
 if(k==='Backspace')s.input=E.letters(s.input).slice(0,-1).join('');else{const c=E.normalize(k);if(!/^[A-ZÄÖÜẞ]$/.test(c)||E.letters(s.input).length>=r.length)return;s.input+=c;}
 save();renderThemeGame();
}
function themeMenu(){const s=themeGame();if(locked||modal.open||!s||s.status!=='playing')return;document.querySelector('#modal-content').innerHTML='<h2>Eine kleine Pause?</h2><p>Kategorie, Lösung und Eingabe bleiben gespeichert. Ein bestätigter Abbruch zählt als verlorene Themenrunde.</p><button class="primary" id="continue">Weiterspielen</button><button id="pause">Pausieren & Hauptmenü</button><button class="danger" id="abandon">Themenrunde abbrechen</button>';modal.showModal();document.querySelector('#continue').onclick=()=>modal.close();document.querySelector('#pause').onclick=()=>{modal.close();view='home';render();};document.querySelector('#abandon').onclick=()=>{modal.close();confirmBox('Themenrunde abbrechen?','Die Runde zählt einmal als Niederlage. Andere Modi bleiben erhalten.',()=>{const current=themeGame();if(current?.status==='playing'){storeSession(H.abandon(current,Date.now(),W));view='result';render();}},'Runde abbrechen');};}

/* Phase 6: invitations never start a session until accepted. */
function duelGame(){return state.sessions[duelId];}
function openDuel(){mode='duel';view='duel-hub';duelComparison=null;render();}
function pendingDuel(){return duelChallenge|| (duelGame()?J.challenge(duelGame()):null);}
function showDuel(c,created=false){onlineController?.dispose();onlineController=null;try{J.resolve(state,c,W);duelChallenge=c;duelCreated=created;duelComparison=null;mode='duel';view='duel-invite';render();}catch{mode='duel';view='duel-invalid';render();}}
function incomingDuel(){if(globalThis.WordleOnline&&location.hash.startsWith('#online='))return incomingOnline();if(!location.hash.startsWith('#duel'))return;if(speedClock.running)pauseSpeed(false);clearTimeout(roundTimer);locked=false;if(modal.open)modal.close();try{showDuel(L.parse(location.hash,W));}catch{mode='duel';view='duel-invalid';render();}}
function createDuel(type){if(modal.open||locked||view!==(type==='wish'?'duel-wish':'duel-random'))return;try{const raw=type==='wish'?document.querySelector('#duel-word').value:draw(duelLength,'duel');if(type==='wish'){const err=L.wordError(raw,W);if(err){document.querySelector('#duel-word-error').textContent=err;toast(err);return;}}
 const c=L.create(type,raw,W);state=J.register(state,c,W);save();showDuel(c,true);
 }catch(error){toast(error.message);}}
function acceptDuel(){try{const c=pendingDuel();if(!c)return;state=J.accept(state,c,Date.now(),W);duelId=J.sessionId(c.id);save();view=duelGame().status==='playing'?'game':'result';mode='duel';duelComparison=null;render();}catch(error){toast(error.message);}}
function renderDuelGame(){app.innerHTML=JU.game(duelGame());followThemeRow();}
function duelInput(k){const s=duelGame();if(!s||s.status!=='playing'){render();return;}const r=Sessions.roundView(s,'word');if(k==='Enter'){const err=J.error(s,s.input,W);if(err){toast(err);const row=app.querySelector(`[data-theme-row="${r.guesses.length}"]`);row?.classList.add('shake');setTimeout(()=>row?.classList.remove('shake'),300);return;}
 locked=true;const next=J.submit(s,s.input,Date.now(),W);storeSession(next);renderDuelGame();const row=app.querySelector(`[data-theme-row="${r.guesses.length}"]`);row?.querySelectorAll('.tile').forEach(t=>t.classList.add('flip'));beep(next.status==='won');clearTimeout(roundTimer);roundTimer=setTimeout(()=>{locked=false;view=next.status==='playing'?'game':'result';render();},reduced()?40:350+r.length*45);return;}
 if(k==='Backspace')s.input=E.letters(s.input).slice(0,-1).join('');else{const c=E.normalize(k);if(!/^[A-ZÄÖÜẞ]$/.test(c)||E.letters(s.input).length>=r.length)return;s.input+=c;}save();renderDuelGame();}
function duelMenu(){const s=duelGame();if(locked||modal.open||!s||s.status!=='playing')return;document.querySelector('#modal-content').innerHTML='<h2>Duell pausieren?</h2><p>Challenge, Hinweise und Eingabe bleiben erhalten. Nach bestätigtem Abbruch kann dieselbe Challenge hier nicht erneut gewertet werden.</p><button class="primary" id="continue">Weiterspielen</button><button id="pause">Pausieren & Hauptmenü</button><button class="danger" id="abandon">Duell abbrechen</button>';modal.showModal();document.querySelector('#continue').onclick=()=>modal.close();document.querySelector('#pause').onclick=()=>{modal.close();view='home';render();};document.querySelector('#abandon').onclick=()=>{modal.close();confirmBox('Duell abbrechen?','Dies zählt einmal als nicht gelöste Herausforderung. Andere Herausforderungen bleiben erhalten.',()=>{const current=duelGame();if(current?.status==='playing'){storeSession(J.abandon(current,Date.now(),W));view='result';render();}},'Duell abbrechen');};}
async function duelLinkShare(copy=false){const c=pendingDuel();if(!c)return;try{J.resolve(state,c,W);if(!/^https?:$/.test(location.protocol))return info('Öffentlicher Link benötigt','Lokale Datei-Links sind für Freunde nicht erreichbar. Öffne diese Spielversion auf einem isolierten HTTPS-Testserver oder nach der gemeinsamen Veröffentlichung.');const url=L.link(c,location.href,W),text=c.type==='random'?`⚔️ Ich fordere dich bei WORDLE DE heraus!\nWir bekommen dasselbe deutsche Wort. Wer benötigt weniger Versuche?\nHier spielen: ${url}`:`⚔️ Ich habe ein deutsches Worträtsel für dich bei WORDLE DE!\nKannst du es knacken?\nHier spielen: ${url}`;
 if(copy){try{if(!navigator.clipboard||!isSecureContext)throw Error();await navigator.clipboard.writeText(url);toast('Link kopiert.');return;}catch{manualShare(url);return;}}return shareText(text);
 }catch(error){toast(error.message);}}
function manualShare(text){document.querySelector('#modal-content').innerHTML='<h2>Zum Kopieren</h2><textarea id="share-copy" rows="7" readonly aria-label="Link oder Ergebnis zum Kopieren"></textarea><button id="share-close" class="primary">Schließen</button>';const field=document.querySelector('#share-copy');field.value=text;modal.showModal();field.select();document.querySelector('#share-close').onclick=()=>modal.close();}
app.addEventListener('input',e=>{if(e.target.id==='duel-word'){document.querySelector('#duel-word-count').textContent=E.letters(e.target.value).length+' Buchstaben';document.querySelector('#duel-word-error').textContent=L.wordError(e.target.value,W)||'Gültiges Wort – Challenge kann erstellt werden.';}});
window.addEventListener('hashchange',incomingDuel);
function incomingOnline(){if(!location.hash.startsWith('#online='))return;const c=location.hash.slice(8);openOnline(WordleOnline.validCode(c)?c:null);}


function exportData(){if(speedClock.running)pauseSpeed(false);download(S.exportBackup(state,W),`wordle-de-backup-${date()}.json`,'application/json');}
function download(data,name,type){const url=URL.createObjectURL(new Blob([data],{type})),a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),5000);}
document.querySelector('#import-file').addEventListener('change',async ev=>{const file=ev.target.files[0];ev.target.value='';if(!file)return;if(file.size>20*1024*1024)return toast('Backup zu groß (maximal 20 MB).');try{const imported=S.importBackup(await file.text(),W);confirmBox('Backup übernehmen?',`${imported.events.length} Wortrunden und ${imported.sessionEvents.length} Arcade-Ergebnisse. Dein aktueller Stand wird vollständig überschrieben.`,()=>{clearTimeout(roundTimer);locked=false;speedClock.stop();state=imported;memoryOnly=false;protectedRaw=null;expectedV2=browserStorage.getItem(KEY);state.legacySource=browserStorage.getItem(S.LEGACY_KEY);save();view='home';render();toast('Backup übernommen.');},'Daten überschreiben');}catch(err){toast('Import abgelehnt: '+err.message);}});
app.addEventListener('click',e=>{if(view==='online')return;const b=e.target.closest('button');if(!b)return;if(locked&&!(mode==='speedrun'&&['home','game-menu'].includes(b.dataset.action)))return;if(b.dataset.key)return input(b.dataset.key);const a=b.dataset.action;if(speedClock.running&&!['speedrun-skip','game-menu'].includes(a))pauseSpeed(false);
 if(a==='all-modes'){
  const catalog=document.querySelector('#all-modes');
  catalog?.focus?.({preventScroll:true});catalog?.scrollIntoView?.({behavior:reduced()?'instant':'smooth'});return;
 }
 if(a==='home-top'){window.scrollTo?.(0,0);app.querySelector('.forest-icon')?.focus?.();return;}
 if(a==='deduction-help')return info('Rätselmodus','Drei Wörter sind bereits ausgewertet. Grün steht richtig, Gelb gehört an eine andere Stelle. Grau zeigt keinen weiteren Treffer. Genau ein Wort passt zu allen drei Zeilen. Du hast zwei Versuche. Ä, Ö, Ü und ẞ zählen einzeln.');
 if(a==='deduction-next'&&mode==='deduction'&&view==='game'&&puzzles.status(state.deduction)!=='playing')return openPuzzle();
 if(a==='deduction-stats'){filterMode='deduction';view='stats';render();return;}
 if(view==='settings'&&['scale-reset','scale-down','scale-up'].includes(a))return changeScale(a);
 if(a==='pick-design'&&view==='settings'){
  const index=Number(b.dataset.index);
  if(!designs.allowed(state,index))return;
  state.survivorDesign=index;save();render();return;
 }
 if(a==='survivor-launch')launchSurvivor();else if(a==='survivor-resume')resumeSurvivor();else if(a==='survivor-next')advanceSurvivor();else if(a==='survivor-upgrade')pickSurvivor(b.dataset.id,Number(b.dataset.after));else if(a==='survivor-stats'){filterMode='survivor';view='stats';render();}else if(a==='double-change-length'){startDouble();}else if(a==='duel-random'){view='duel-random';render();}else if(a==='duel-wish'){view='duel-wish';render();}else if(a==='duel-length'){const n=+b.dataset.n;if([4,5,6,7].includes(n)){duelLength=n;render();}}else if(a==='duel-create-random')createDuel('random');else if(a==='duel-create-wish')createDuel('wish');else if(a==='duel-accept')acceptDuel();else if(a==='duel-open'){const s=state.sessions[J.sessionId(b.dataset.id)],c=s&&J.hasContract(s)?J.challenge(s):state.duelChallenges?.[b.dataset.id];if(c)showDuel(c,!s);}else if(a==='duel-link-share')duelLinkShare();else if(a==='duel-link-copy')duelLinkShare(true);else if(a==='duel-stats'){filterMode='duel';view='stats';render();}else if(a==='duel-compare'){try{duelComparison=J.compare(duelGame(),document.querySelector('#duel-peer').value,W);render();}catch(error){toast(error.message);}}else if(a==='theme-choose')openTheme();else if(a==='theme-resume')resumeTheme();else if(a==='theme-launch')launchTheme();else if(a==='theme-category'){const c=H.category(undefined,b.dataset.id,W);themeCategory=c.id;if(!c.lengths.includes(themeLength))themeLength=c.lengths[0];render();}else if(a==='theme-length'){const n=+b.dataset.n;if(H.category(undefined,themeCategory,W).lengths.includes(n)){themeLength=n;render();}}else if(a==='theme-stats'){filterMode='theme';view='stats';render();}else if(a==='speedrun-launch')launchSpeed();else if(a==='speedrun-resume')resumeSpeed();else if(a==='speedrun-skip')skipSpeed();else if(a==='speedrun-abandon')abandonSpeed();else if(a==='speedrun-stats'){filterMode='speedrun';view='stats';render();}else if(a==='home'){view='home';render();}else if(a==='classic'){view='choose';render();}else if(a==='length'){length=+b.dataset.n;render();}else if(a==='launch-classic'){const g=state.games.classic;if(g?.status==='playing'&&g.length!==length)confirmBox('Andere Wortlänge starten?',`Die laufende ${g.length}-Buchstaben-Runde wird als Abbruch und Niederlage erfasst.`,()=>{record(g,false,true);start('classic');},'Neue Runde starten');else start('classic');}else if(a==='start'||a==='resume')start(b.dataset.mode);else if(a==='next')next();else if(a==='tower-launch')launchTower();else if(a==='tower-advance')advanceTower();else if(a==='tower-current')followTowerRow();else if(a==='tower-stats'){filterMode='tower';view='stats';render();}else if(a==='double-select')selectDouble(b.dataset.id);else if(a==='double-stats'){filterMode='double';view='stats';render();}else if(a==='stats'||a==='settings'){view=a;render();}else if(a==='game-menu')gameMenu();else if(a==='result-history'){const s=state.roundResults?.[b.dataset.id]||state.sessions[b.dataset.id]||Object.values(state.games).find(g=>g.id===b.dataset.id);if(s&&s.status!=='playing'){historicalRound=s.rounds?null:s;mode=s.mode;if(mode==='survivor')survivorId=s.id;if(mode==='double')doubleId=s.id;if(mode==='tower')towerId=s.id;if(mode==='speedrun')speedId=s.id;if(mode==='theme')themeId=s.id;if(mode==='duel')duelId=s.id;view='result';resultIndex=0;render();}}else if(a==='result-image')resultImage();else if(a==='share')share();else if(a==='report-word')reportWord();else if(a==='export-reports')download(JSON.stringify({schema:1,reports:state.wordReports||[]},null,2),'wordle-de-wortmeldungen.json','application/json');else if(a==='export')exportData();else if(a==='recover'&&protectedRaw!==null)download(protectedRaw,`wordle-de-original-${date()}.json`,'application/json');else if(a==='import')document.querySelector('#import-file').click();else if(a==='reset')confirmBox('Statistik zurücksetzen?','Alle Ergebnisse, Serien und laufenden Runden werden gelöscht. Einstellungen bleiben erhalten. Exportiere vorher ein Backup, wenn du sie behalten möchtest.',()=>{speedClock.stop();const settings=state.settings;state=S.fresh();state.settings=settings;state.legacySource=browserStorage.getItem(S.LEGACY_KEY);expectedV2=browserStorage.getItem(KEY);memoryOnly=false;protectedRaw=null;save();render();toast('Statistik zurückgesetzt.');},'Alles zurücksetzen');else if(a==='help')info('So spielst du','Errate ein deutsches Wort: Grün bedeutet richtige Position, Gelb bedeutet andere Position, Grau bedeutet kein verbleibendes Vorkommen. Bei doppelten Buchstaben wird jedes Vorkommen nur einmal gezählt. 4–5 Buchstaben: 6 Versuche; 6–7: 7 Versuche. Umlaute und ẞ sind eigene Buchstaben. Tagesrätsel wechseln um 00:00 UTC (in Deutschland 01:00 bzw. 02:00 Uhr).');else if(a==='update'){if(locked||speedClock.running||view==='game')return toast('Bitte zuerst pausieren.');if(!save())return toast('Update angehalten: Spielstand zuerst als JSON sichern.');pendingUpdate?.postMessage({type:'SKIP_WAITING'});}});
app.addEventListener('change',e=>{if(e.target.id==='filter-double-length'){filterDoubleLength=e.target.value;render();}else if(e.target.id==='result-round'){resultIndex=+e.target.value;render();}else if(e.target.dataset.setting){state.settings[e.target.dataset.setting]=e.target.checked;save();theme();}else if(e.target.id==='filter-duel'){filterDuel=e.target.value;render();}else if(e.target.id==='filter-theme'){filterTheme=e.target.value;render();}else if(e.target.id==='filter-theme-length'){filterThemeLength=e.target.value;render();}else if(e.target.id==='filter-mode'){filterMode=e.target.value;render();}else if(e.target.id==='filter-length'){filterLength=e.target.value;render();}});
document.addEventListener('keydown',e=>{
 if(e.ctrlKey||e.metaKey||e.altKey||e.isComposing||e.repeat||e.target.closest('input,textarea,select')||modal.open||view!=='game')return;
 if(mode==='deduction'&&e.key==='Enter'&&e.target.closest('button[data-action]'))return;
 if(e.key==='Enter'||e.key==='Backspace'||/^[a-zA-ZäöüÄÖÜßẞ]$/.test(e.key)){e.preventDefault();input(e.key);}
});
window.addEventListener('storage',e=>{if(![KEY,S.LEGACY_KEY].includes(e.key))return;if(e.key===KEY&&e.newValue===expectedV2&&!memoryOnly)return;speedClock.stop();clearTimeout(roundTimer);locked=false;memoryOnly=true;protectedRaw=e.newValue;try{if(e.key===KEY&&e.newValue){const incoming=S.migrate(JSON.parse(e.newValue),W);render();confirmBox('Anderen Spielstand übernehmen?','Dein eigener Stand bleibt bis zur Bestätigung erhalten. Bei unterschiedlichen Fortschritten zuerst beide Backups sichern.',()=>{try{if(browserStorage.getItem(KEY)!==e.newValue)throw Error('Der fremde Stand wurde erneut geändert. Vor Übernahme neu laden.');const raw=browserStorage.getItem(S.LEGACY_KEY);WordleSync.guardLegacy(incoming,raw);if(incoming.legacySource===undefined&&raw!==null&&!WordleSync.covered(incoming,JSON.parse(raw)))throw Error('Alte PWA enthält abweichende Fortschritte. Beide Backups sichern.');state=incoming;state.legacySource=raw;expectedV2=e.newValue;memoryOnly=false;protectedRaw=null;save();render();}catch(error){toast(error.message);}},'Spielstand übernehmen');return;}render();toast('Alte PWA oder anderer Tab hat Daten geändert. Beide Stände sichern und bewusst importieren.');}catch{render();toast('Ungültiger fremder Spielstand. Original und eigener Stand bleiben geschützt.');}});

function updateCountdown(){const el=document.querySelector('#countdown');if(!el)return;const now=new Date(),next=Date.UTC(now.getUTCFullYear(),now.getUTCMonth(),now.getUTCDate()+1),secs=Math.floor((next-now)/1000);el.textContent=`Neues Tagesrätsel in ${Math.floor(secs/3600)}:${String(Math.floor(secs%3600/60)).padStart(2,'0')}:${String(secs%60).padStart(2,'0')} · 00:00 UTC`;}
setInterval(()=>{updateCountdown();if(mode==='daily'&&(view==='game'||view==='result')&&!game()&&!locked)render();},1000);
async function offlineStatus(){const el=document.querySelector('#offline-status');if(!el)return;if(globalThis.WORDLE_STANDALONE){el.textContent='Einzeldatei zum Spielen. Für Installation und Offline-PWA bitte das ZIP-Projekt über HTTPS hosten.';return;}if(location.protocol==='file:')return;try{const reg=await navigator.serviceWorker?.getRegistration();el.textContent=reg?.active?'Offline-Paket installiert.':'Offline-Paket wird eingerichtet oder ist nicht verfügbar.';}catch{el.textContent='Offline-Status nicht verfügbar.';}}
if(!globalThis.WORDLE_STANDALONE&&'serviceWorker' in navigator&&/^https?:$/.test(location.protocol)){navigator.serviceWorker.register('./sw.js').then(reg=>{if(reg.waiting){pendingUpdate=reg.waiting;toast('Ein Update ist in den Einstellungen verfügbar.');}reg.addEventListener('updatefound',()=>{const worker=reg.installing;worker?.addEventListener('statechange',()=>{if(worker.state==='installed'){offlineStatus();if(navigator.serviceWorker.controller){pendingUpdate=worker;toast('Neues Update verfügbar. Lade es in den Einstellungen.');}}});});offlineStatus();}).catch(()=>toast('Offline-Paket konnte nicht installiert werden. Online kannst du weiterspielen.'));let refreshing=false;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(!refreshing&&pendingUpdate){if(locked||speedClock.running||view==='game'){toast('Update bereit. Pausiere und lade die App neu.');return;}if(!save()){toast('Neuladen angehalten: Spielstand zuerst als JSON sichern.');return;}refreshing=true;location.reload();}});}
render();incomingDuel();
})();
