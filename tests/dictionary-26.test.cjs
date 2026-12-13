/* Offline integration checks for the local de-2.6 release. */
const assert=require('node:assert/strict');
const fs=require('node:fs'),crypto=require('node:crypto');
const V=require('../data/word-registry'),F=require('../js/selection'),E=require('../js/engine');
const S=require('../js/storage'),SV=require('../js/survivor'),R=require('../js/speedrun');
const harness=require('./helpers/app-harness.cjs');
const now=V.active(),old=V.resolve('de-2.5'),raw=V.packages['de-2.5'];
const delta=global.WordDelta26,words=k=>delta[k].join(' ').split(' ');
const added=[...words('corpus'),...words('editorial')],retired=words('retire');
const prior={...global.WordQuality.classes,VORWAHL:'A','SÜDPOL':'A'};
const lengths=[4,5,6,7];
function check(name,test){test();console.log('✓ de-2.6 '+name);}
check('frozen bytes, cache and exact input/target/class deltas',()=>{
 for(const [v,hash] of [['2.4','9ffaa36bfe7fca9dc5e1267465e6d25d900cfbf899931d5c9f3b0da4ec59dd52'],
                        ['2.5','3b43a7f0a36d63a16721771631f2e53164151157ee55a5218d67d1cf82b58973']]){
  assert.equal(crypto.createHash('sha256').update(fs.readFileSync('data/words-de-'+v+'.js')).digest('hex'),hash);
 }
 for(const file of ['index.html','sw.js'])assert(fs.readFileSync(file,'utf8').includes('data/words-de-2.6.js'));
 assert.equal(now.version,'de-2.6');
 const all=k=>Object.values(now[k]).flat(),before=k=>Object.values(raw[k]).flat();
 const diff=(a,b)=>{const set=new Set(b);return a.filter(w=>!set.has(w)).sort();};
 assert.deepEqual(diff(all('accepted'),before('accepted')),added.slice().sort());
 assert.deepEqual(diff(before('accepted'),all('accepted')),words('exclude').sort());
 assert.deepEqual(diff(before('solutions'),all('solutions')),retired.slice().sort());
 assert.deepEqual(diff(all('solutions'),before('solutions')),[...words('solutionsA'),...words('solutionsB')].sort());
 for(const key of ['solutions','accepted'])for(const n of lengths){
  const pool=now[key][n];
  assert.equal(pool.length,new Set(pool).size);
  for(const w of pool){
   assert.match(w,/^[A-ZÄÖÜẞ]{4,7}$/u);
   assert.equal(E.normalize(w),w);
   assert.equal(E.letters(w).length,n);
  }
 }
 const classes={};
 for(const n of lengths)for(const [c,pool] of Object.entries(F.pools(n)))for(const w of pool){
  assert(!classes[w]);classes[w]=c;assert(now.accepted[n].includes(w));
 }
 for(const c of ['A','B','C']){
  assert.deepEqual(Object.keys(classes).filter(w=>classes[w]===c&&prior[w]&&prior[w]!==c).sort(),words(c).sort());
  if(c!=='C')for(const w of words('solutions'+c))assert.equal(classes[w],c);
 }
 for(const w of retired)assert(now.accepted[w.length].includes(w));
 for(const w of ['DROHUNG','HAFTUNG','EISBÄR','BEUGUNG','ZIRKUS','LÖSUNG'])assert.equal(classes[w],'A');
 for(const w of ['CIRCUS','HERPES','FRESSE','POPELN','MICH','HUHNS','HUNNI','MBIT','PESEL']){
  assert.equal(classes[w],undefined);assert.equal(now.accepted[w.length].includes(w),w!=='PESEL');
 }
 for(const w of ['IGEL','OTTER','DACHS','FUCHS','AMSEL','NUTZUNG','VORWAHL','SÜDPOL'])assert(classes[w]);
 for(const w of ['LEGAT','ZWINGE','MONARCH'])assert.equal(classes[w],'B');
});
check('historical inputs are strictly additive, Daily targets unchanged for 2025–2030',()=>{
 for(const [v,p] of Object.entries(V.packages)){
  const view=V.resolve(v);
  assert.strictEqual(V.resolve(v,view),view);
  assert.strictEqual(view.solutions,p.solutions);
  for(const n of lengths){
   const set=new Set(view.accepted[n]);
   assert.equal(set.size,view.accepted[n].length);
   for(const w of [...p.accepted[n],...added.filter(w=>w.length===n)])assert(set.has(w),v+' '+w);
  }
 }
 for(let ms=Date.UTC(2025,0,1);ms<Date.UTC(2031,0,1);ms+=86400000){
  const day=new Date(ms).toISOString().slice(0,10);
  assert.deepEqual(E.daily(V.daily(),day),E.daily(V.packages['de-1'],day));
 }
 assert.throws(()=>V.resolve('de-2.99'));
});
check('de-2.5 bag migration preserves consumption, cooldown, cycles and ordinary class changes',()=>{
 const state=S.fresh();
 const selection={version:1,wordVersion:'de-2.5',qualityVersion:'quality-6',lengths:{}};
 for(const n of lengths){
  const remaining={A:[],B:[],C:[]};
  for(const w of raw.solutions[n])remaining[prior[w]].push(w);
  const initial=Object.fromEntries(Object.entries(remaining).map(([c,ws])=>[c,ws.length]));
  const recent=[remaining.A.shift(),remaining.B.shift()];
  selection.lengths[n]={initial,remaining,recent,cycle:19};
 }
 state.selection=selection;
 state.survivorSelection=structuredClone(selection);
 for(const b of Object.values(state.survivorSelection.lengths)){b.initial.C=0;b.remaining.C=[];}
 const next=S.migrate(state,now);
 for(const key of ['selection','survivorSelection']){
  const sel=next[key];F.validate(sel);assert.equal(sel.qualityVersion,'quality-7');
  for(const n of lengths){
   const b=sel.lengths[n],before=state[key].lengths[n];
   assert.equal(b.cycle,19);assert.deepEqual(b.recent,before.recent);
   const p=F.pools(n),unspent=new Set(Object.values(before.remaining).flat());
   for(const c of ['A','B','C']){
    const expected=key==='survivorSelection'&&c==='C'?[]:p[c].filter(w=>unspent.has(w)||!raw.solutions[n].includes(w));
    assert.deepEqual([...b.remaining[c]].sort(),expected.sort());
   }
  }
 }
 assert(next.selection.lengths[5].remaining.B.includes('LEGAT'));
 assert.deepEqual(S.migrate(next,now),next);
 assert.deepEqual(S.importBackup(S.exportBackup(next,now),now),next);
 const bad=structuredClone(state);bad.selection.qualityVersion='quality-7';
 assert.throws(()=>S.migrate(bad,now));
});
check('LEGAT is drawn once per full Survivor cycle, no C and no repeat within 150 draws',()=>{
 let seed=365,random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 const state={bags:{},last:{}},p=F.pools(5),size=p.A.length+p.B.length,history=[];
 for(let cycle=1;cycle<=2;cycle++){
  const seen=new Set();
  for(let i=0;i<size;i++){
   const d=F.draw(state,5,'survivor',random);state.selection=d.selection;
   assert.equal(d.cycle,cycle);assert.notEqual(d.class,'C');
   assert(!history.slice(-150).includes(d.target));history.push(d.target);seen.add(d.target);
  }
  assert.equal(seen.size,size);assert(seen.has('LEGAT'));
 }
});
check('1,008 wins, 144 upgrades, old guesses, draft, CIRCUS, score, reload and backup',()=>{
 const s=SV.create({id:'marathon',started:0,length:6,target:'ZIRKUS'},old);
 const targets=raw.solutions[6].filter(w=>w!=='CIRCUS'&&prior[w]!=='C');
 s.rounds=[];
 for(let i=1;i<=1009;i++){
  const id='word-'+i,target=i===1009?'CIRCUS':targets[i-1];
  s.rounds.push({id,target,length:6,hard:false,attemptLimit:i>7&&(i-1)%7<3?8:7});
  if(i===1009)break;
  s.attempts.push({word:target,roundIds:[id]});
  s.roundEnds.push({roundId:id,attemptIndex:i,reason:'won'});
  if(i%7===0)s.upgrades.push({afterRound:i,offered:['extra','hint'],picked:'extra'});
 }
 s.attempts.push({word:'ZIRKUS',roundIds:['word-1009']});s.input='CI';
 const state=S.fresh();state.sessions[s.id]=s;
 SV.validate(s,old);
 const before=SV.metrics(s);assert.equal(before.solved,1008);assert.equal(before.upgradesChosen,144);
 const next=S.migrate(state,now),backup=S.importBackup(S.exportBackup(next,now),now);
 assert.deepEqual(backup.sessions[s.id],s);assert.deepEqual(SV.metrics(backup.sessions[s.id]),before);
 const h=harness(new Map([[S.KEY,JSON.stringify(state)]]));
 h.click('start',{mode:'survivor'});h.click('survivor-resume');
 assert.deepEqual(h.state().sessions[s.id],s);
 h.type('RCUS');h.enter();h.flush();
 assert.equal(SV.metrics(h.state().sessions[s.id]).solved,1009);
 h.click('survivor-next');
 const continued=h.state().sessions[s.id],r=continued.rounds.at(-1);
 assert.equal(continued.rounds.length,1010);
 assert(raw.solutions[r.length].includes(r.target)&&now.solutions[r.length].includes(r.target));
 assert(!F.pools(r.length).C.includes(r.target));
});
check('old sessions accept NFC, ß, new colloquial guesses and saved retired inputs',()=>{
 let s=SV.create({id:'circus',started:0,length:6,target:'CIRCUS'},old);
 for(const w of ['Eisba\u0308r','herpes','fresse','popeln'])s=SV.submit(s,w,1,now);
 assert.deepEqual(s.attempts.map(a=>a.word),['EISBÄR','HERPES','FRESSE','POPELN']);
 let other=SV.create({id:'football',started:0,length:7,target:'FENSTER'},old);
 other=SV.submit(other,'fußball',2,now);assert.equal(other.attempts[0].word,'FUẞBALL');
 const state=S.fresh();
 state.games.classic={id:'legacy',mode:'classic',wordVersion:'de-2.5',started:0,length:5,target:'LEGAT',input:'',guesses:['MITBÖ'],status:'playing',hard:false};
 assert.deepEqual(S.importBackup(S.exportBackup(state,now),now).games,state.games);
});
check('exhausted old pools keep cooldown, historical Speedrun submit and skip use compatible targets',()=>{
 const pool=F.pools(6),all=[...pool.A,...pool.B].filter(w=>raw.solutions[6].includes(w));
 const rounds=all.map(target=>({target,length:6}));
 const cycle=new Set();
 for(let i=0;i<200;i++){
  const target=F.historicalTarget({rounds,wordVersion:old.version},6,()=>0.99999);
  assert(!rounds.slice(-150).some(r=>r.target===target));
  cycle.add(target);rounds.push({target,length:6});
 }
 assert.equal(cycle.size,200);
 const s=R.create({id:'oldSpeed',started:0,length:6,target:'CIRCUS'},old);
 const state=S.fresh();state.sessions[s.id]=s;
 const h=harness(new Map([[S.KEY,JSON.stringify(state)]]));
 h.click('start',{mode:'speedrun'});h.click('speedrun-launch');h.type('CIRCUS');h.enter();h.flush();h.click('speedrun-skip');
 const next=h.state().sessions[s.id];assert.equal(next.rounds.length,3);R.validate(next,now);
 for(const r of next.rounds.slice(1))assert(now.solutions[r.length].includes(r.target)&&raw.solutions[r.length].includes(r.target));
});
