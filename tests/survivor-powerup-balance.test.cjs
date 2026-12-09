/* Survivor power-up balance: new draws vs preserved 3/5/7-win session histories. */
const assert=require('node:assert/strict');
const SV=require('../js/survivor.js'),S=require('../js/storage.js'),V=require('../data/word-registry.js');
const W=V.active(),clone=x=>JSON.parse(JSON.stringify(x));
function fresh(id='balance'){return SV.create({id,started:0,length:4,target:'AUTO'},W);}
function chooseTarget(s){return W.solutions[4].find(w=>w!==s.rounds.at(-1).target);}
function advance(s){return SV.advance(s,{length:4,target:chooseTarget(s)},W,()=>.2);}
function win(s,random=()=>.5){return SV.submit(s,SV.active(s).target,1,W,random);}
function lose(s){const r=SV.active(s);for(const w of W.accepted[r.length].filter(w=>w!==r.target).slice(0,r.attemptLimit))s=SV.submit(s,w,1,W);return s;}
function winsToMilestone(s,random=()=>.5){for(let i=0;i<SV.upgradeEvery(s);i++){s=win(s,random);if(i+1<SV.upgradeEvery(s))s=advance(s);}assert.equal(SV.stage(s),'upgrade');return s;}
function legacy(s){const c=clone(s);delete c.upgradePolicyStartRound;return c;}
function migrateSession(session){
 const state=S.migrate(S.fresh(),W);
 state.sessions[session.id]=session;
 return S.importBackup(S.exportBackup(state,W),W).sessions[session.id];
}
function sameRun(before,after){
 for(const key of ['id','started','status','wordVersion','survivorVersion','rounds','roundEnds','attempts','input','upgrades'])
  assert.deepEqual(after[key],before[key],key+' must remain unchanged');
 assert.deepEqual(SV.metrics(after),SV.metrics(before),'computed hearts/score/shields/upgrades must remain unchanged');
}
function test(name,fn){fn();console.log('✓ '+name);}

test('New sessions keep 7-win milestones but never offer another shield',()=>{
 const run=winsToMilestone(fresh(),()=>.1);
 assert.equal(run.upgradePolicyStartRound,1);
 assert.deepEqual(new Set(run.upgrades[0].offered),new Set(['extra','hint']));
 assert.equal(run.upgrades[0].offered.includes('shield'),false);
 assert.equal(run.upgrades[0].offered.includes('heal'),false);
});

test('Healing is offered at every eligible upgrade, independent of random rolls',()=>{
 const base=advance(lose(fresh()));assert.equal(SV.metrics(base).hearts,2);
 for(const roll of [0,1/3-1e-8,1/3,.99]){
  const s=winsToMilestone(base,()=>roll);
  assert.deepEqual(new Set(s.upgrades.at(-1).offered),new Set(['extra','hint','heal']),'RNG='+roll);
  assert.equal(s.upgrades.at(-1).offered.includes('shield'),false);
  const healed=SV.chooseUpgrade(s,'heal',s.rounds.length,W);
  assert.equal(SV.metrics(healed).hearts,3);
 }
});
test('Existing active runs with a pending 1/3-era offer receive healing without losing progress',()=>{
 const base=advance(lose(fresh('pending-one-third')));
 const pending=winsToMilestone(base,()=>.9);
 const previous=clone(pending);
 previous.upgrades.at(-1).offered=previous.upgrades.at(-1).offered.filter(x=>x!=='heal');
 SV.validate(previous,W); // Valid earlier persisted 1/3-era offer.
 const restored=migrateSession(previous);
 assert.deepEqual(new Set(restored.upgrades.at(-1).offered),new Set(['extra','hint','heal']));
 for(const key of ['id','started','status','wordVersion','survivorVersion','rounds','roundEnds','attempts','input'])
  assert.deepEqual(restored[key],previous[key],key+' changed');
 assert.deepEqual(SV.metrics(restored),SV.metrics(previous),'health, score, charges and played words changed');
 assert.deepEqual(migrateSession(restored),restored,'must not add healing twice');
 const healed=SV.chooseUpgrade(restored,'heal',restored.rounds.length,W);
 assert.equal(SV.metrics(healed).hearts,3);
});

test('Pre-update shield can be consumed in an existing running session, never offered again',()=>{
 let old=winsToMilestone(legacy(fresh('existing-800-plus')),()=>.1);
 assert(old.upgrades.at(-1).offered.includes('shield'));
 old=SV.chooseUpgrade(old,'shield',old.rounds.length,W);
 old=advance(old);old.input='A';
 const upgraded=migrateSession(old);
 sameRun(old,upgraded);
 assert.equal(upgraded.upgradePolicyStartRound,old.rounds.length+1);
 assert.equal(SV.metrics(upgraded).shield,1);
 assert.deepEqual(migrateSession(upgraded),upgraded,'idempotent reload');
 let current=win(upgraded);assert.equal(SV.metrics(current).shield,1);
 for(let i=0;i<6;i++){current=win(advance(current),()=>.1);}
 assert.equal(SV.stage(current),'upgrade');
 assert.equal(current.upgrades.at(-1).offered.includes('shield'),false);
 const saved=migrateSession(current);
 assert.deepEqual(SV.metrics(saved),SV.metrics(current));
 current=SV.chooseUpgrade(current,'extra',current.rounds.length,W);
 current=lose(advance(current));
 assert.equal(SV.metrics(current).hearts,3,'already earned shield protects the next loss exactly once');
 assert.equal(SV.metrics(current).shield,0);
});

test('Legacy pending offers stay untouched on update; new policy begins at next checkpoint',()=>{
 let old=winsToMilestone(legacy(fresh('pending-legacy')),()=>.1);
 const pending=clone(old.upgrades[0]);
 const updated=migrateSession(old);
 sameRun(old,updated);
 assert.equal(updated.upgradePolicyStartRound,old.rounds.length+1);
 assert.deepEqual(updated.upgrades[0],pending);
 assert.equal(SV.stage(updated),'upgrade');
 const picked=SV.chooseUpgrade(updated,'shield',updated.rounds.length,W);
 assert.equal(SV.metrics(picked).shield,1);
 let newer=advance(picked);
 for(let i=0;i<7;i++){newer=win(newer,()=>.8);if(i<6)newer=advance(newer);}
 assert.deepEqual(new Set(newer.upgrades.at(-1).offered),new Set(['extra','hint']));
});

test('Legacy 3/5 win contracts and finished records remain independently valid',()=>{
 for(const survivorVersion of [1,2,3]){
  let old=legacy(fresh('legacy-'+survivorVersion));old.survivorVersion=survivorVersion;
  old=winsToMilestone(old,()=>.1);
  const migrated=migrateSession(old);
  assert.equal(SV.upgradeEvery(migrated),survivorVersion===1?3:survivorVersion===2?5:7);
  sameRun(old,migrated);
  assert.equal(migrated.upgradePolicyStartRound,migrated.rounds.length+1);
 }
 let finished=legacy(fresh('finished'));finished=win(finished);
 finished=SV.abandon(finished,2,W);
 const state=S.migrate(S.fresh(),W);const recorded=S.recordSession(state,finished,'2026-11-29',W);
 const restored=S.importBackup(S.exportBackup(recorded,W),W);
 assert.deepEqual(restored,recorded);
 assert.equal(restored.sessions.finished.upgradePolicyStartRound,undefined);
});

test('New offers cannot be tampered into gifting new shields or heal at full health',()=>{
 const s=winsToMilestone(fresh(),()=>.1);
 for(const offered of [['shield','extra','hint'],['heal','extra','hint'],['extra','extra'],['hint']]){
  const tampered=clone(s);tampered.upgrades[0].offered=offered;
  assert.throws(()=>SV.validate(tampered,W));
 }
 const invalid=clone(s);invalid.upgradePolicyStartRound=0;
 assert.throws(()=>SV.validate(invalid,W));
});
console.log('Survivor live-run power-up balance and migration contract verified.');
