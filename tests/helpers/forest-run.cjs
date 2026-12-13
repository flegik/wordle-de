/* Real Survivor contract, deterministic play history without a browser. */
const V=require('../../data/word-registry'),SV=require('../../js/survivor');
const S=require('../../js/storage'),F=require('../../js/selection');
module.exports=function run(solved){
 const words=V.active(),targets=[...F.pools(6).A,...F.pools(6).B];
 const s=SV.create({id:'forest',started:0,length:6,target:targets[0]},words);
 s.rounds=[];
 for(let i=1;i<=solved+1;i++){
  const id='word-'+i,target=targets[i-1];
  s.rounds.push({id,target,length:6,hard:false,attemptLimit:i>7&&(i-1)%7<3?8:7});
  if(i>solved)break;
  s.attempts.push({word:target,roundIds:[id]});
  s.roundEnds.push({roundId:id,attemptIndex:i,reason:'won'});
  if(i%7===0)s.upgrades.push({afterRound:i,offered:['extra','hint'],picked:'extra'});
 }
 SV.validate(s,words);
 const state=S.fresh();state.sessions[s.id]=s;
 return state;
};
