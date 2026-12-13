const assert=require('node:assert/strict');
const V=require('../data/word-registry'),E=require('../js/engine'),S=require('../js/storage');
const SV=require('../js/survivor'),D=require('../js/deduction'),A=require('../js/designs');
const harness=require('./helpers/app-harness.cjs'),run=require('./helpers/forest-run.cjs');
const words=V.active(),accepted=V.packages['de-2.6'].accepted[5];
const boot=state=>harness(new Map([[S.KEY,JSON.stringify(state)]]));
const backup=state=>S.importBackup(S.exportBackup(state,words),words);
const guess=(s,w)=>{s.input=w;return D.submit(s);};
const wrong=s=>accepted.filter(w=>w!==s.target&&!D.clues(s).includes(w)).slice(0,2);

// Independently intersect feedback for every clue against the entire guess list.
const codes=new Map();
function matches(hint,target){
 if(!codes.has(hint))codes.set(hint,accepted.map(w=>E.evaluate(hint,w).join('')));
 const table=codes.get(hint),wanted=E.evaluate(hint,target).join('');
 return i=>table[i]===wanted;
}
assert.equal(D.size,975);
let s=D.draw(null,()=>0);
const seen=new Set();
for(let i=0;i<D.size;i++){
 assert(!seen.has(s.target));seen.add(s.target);
 const clues=D.clues(s);
 assert.equal(new Set(clues).size,3);
 const checks=clues.map(h=>matches(h,s.target));
 const count=[0,0,0],solutions=[];
 for(let j=0;j<accepted.length;j++){
  const a=checks[0](j),b=checks[1](j),c=checks[2](j);
  if(a&&b&&c)solutions.push(accepted[j]);
  if(a&&b)count[0]++;
  if(b&&c)count[1]++;
  if(a&&c)count[2]++;
 }
 assert.deepEqual(solutions,[s.target]);assert(count.every(n=>n>1));
 assert.equal(guess(s,s.target),undefined);D.validate(s);
 const last=s.target;
 s=D.draw(s,()=>0);assert.notEqual(s.target,last);
}
D.validate(s);
assert.equal(s.seen.length,1);
assert.deepEqual(D.stats(s),{first:D.size,second:0,lost:0,total:D.size});
console.log('✓ 975 unique puzzles, ambiguous pairs and repeat-free cycle');

for(const invalid of ['','XXXXX',D.clues(s)[0]])assert(guess(s,invalid));
assert.equal(s.guesses.length,0);
const [bad]=wrong(s);
guess(s,bad);assert(guess(s,bad));assert.equal(s.guesses.length,1);
guess(s,s.target);D.submit(s);assert.equal(s.second,1);D.validate(s);
s=D.draw(s);
for(const w of wrong(s))guess(s,w);
D.submit(s);assert.equal(D.status(s),'lost');assert.equal(s.lost,1);D.validate(s);
for(const invalid of [{input:'A'},{version:2},{seen:[]},{first:-1},{lost:0},{target:'XXXXX'},{guesses:[s.target,bad]}]){
 assert.throws(()=>D.validate({...s,...invalid}));
}

const initial=run(499),h=boot(initial);
h.click('start',{mode:'deduction'});
const target=h.state().deduction.target;
assert.equal((h.html().match(/class="tile /g)||[]).length,25);
assert(!h.html().includes(target));
h.type(target.slice(0,2));h.click('home');
const restored=boot(backup(h.state()));
restored.click('start',{mode:'deduction'});
assert.equal(restored.state().deduction.input,target.slice(0,2));
restored.type(target.slice(2));restored.enter();restored.enter();
assert.equal(restored.state().deduction.first,1);
assert.deepEqual(restored.state().sessions,initial.sessions);
restored.click('deduction-stats');assert.match(restored.html(),/Rätselstatistik/);
restored.click('start',{mode:'deduction'});
assert.notEqual(restored.state().deduction.target,target);
console.log('✓ input checks, wins, loss, local resume, separate stats and backup');

assert(!A.allowed(initial,1));
assert.throws(()=>backup({...initial,survivorDesign:1}));
h.click('survivor-resume');
h.type(initial.sessions.forest.rounds.at(-1).target);h.enter();
assert.match(h.get('#toast').textContent,/Salbei freigeschaltet/);
h.flush();
const earned=h.state();assert.equal(A.best(earned),500);
h.click('home');h.click('settings');
h.click('pick-design',{index:'2'});assert.equal(h.state().survivorDesign,undefined);
h.click('pick-design',{index:'1'});assert.equal(h.state().survivorDesign,1);
assert.equal(h.context.document.body.dataset.design,'1');
const finished=S.recordSession(h.state(),SV.abandon(earned.sessions.forest,Date.now(),words),'2026-12-13',words);
assert.equal(A.best(finished),500);
const back=boot(backup(finished));assert.equal(back.context.document.body.dataset.design,'1');
back.click('settings');back.click('pick-design',{index:'0'});
assert.equal(back.context.document.body.dataset.design,'0');
const legacy=run(1500);
assert(A.allowed(legacy,3));assert(!A.allowed(legacy,4));
assert.equal(backup({...legacy,survivorDesign:3}).survivorDesign,3);
assert.match(A.gallery(legacy),/Mitternacht/);
console.log('✓ old runs, live threshold, settings, validation and permanent rewards');

const scaleKey='wordle-de:ui-scale';
const store=new Map([[scaleKey,'-1'],[S.KEY,JSON.stringify(initial)]]);
const device=harness(store);
const original=store.get(S.KEY);
device.click('settings');
assert.match(device.html(),/>100 %<\/output>/);
for(let i=0;i<6;i++)device.click('scale-down');
assert.equal(store.get(scaleKey),'85');
const restart=harness(store);
restart.click('settings');
assert.match(restart.html(),/>85 %<\/output>/);
for(let i=0;i<7;i++)restart.click('scale-up');
assert.equal(store.get(scaleKey),'110');
restart.click('scale-reset');
assert.equal(store.get(scaleKey),'100');
assert.equal(store.get(S.KEY),original);
console.log('✓ UI scale bounds, persistence, invalid value fallback, reset and untouched save');
