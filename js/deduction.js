/* Three observations, two attempts, one possible answer. Frozen edition 1. */
(function(root){
'use strict';
if(typeof require==='function')require('../data/deduction-1.js');
const E=root.Engine||(typeof require==='function'?require('./engine'):null);
const V=root.WordRegistry||(typeof require==='function'?require('../data/word-registry'):null);
const deck=root.DeductionDeck1,targets=Object.keys(deck);
const accepted=new Set(V.packages['de-2.6'].accepted[5]);
const status=s=>s.guesses.includes(s.target)?'won':s.guesses.length===2?'lost':'playing';
function draw(previous,random=Math.random){
 if(previous&&status(previous)==='playing')return previous;
 const seen=previous&&previous.seen.length<targets.length?previous.seen:[];
 const used=new Set(seen);
 const pool=targets.filter(w=>!used.has(w)&&w!==previous?.target);
 const target=pool[Math.floor(random()*pool.length)];
 return {version:1,target,seen:[...seen,target],input:'',guesses:[],
  first:previous?.first||0,second:previous?.second||0,lost:previous?.lost||0};
}
function submit(s){
 if(status(s)!=='playing')return;
 const word=s.input;
 if(word.length!==5)return 'Fünf Buchstaben bitte.';
 if(!accepted.has(word))return 'Dieses Wort steht nicht in der Wortliste.';
 if(deck[s.target].includes(word)||s.guesses.includes(word))return 'Dieses Wort steht bereits im Raster.';
 s.guesses.push(word);
 s.input='';
 if(word===s.target)s[s.guesses.length===1?'first':'second']++;
 else if(s.guesses.length===2)s.lost++;
}
function validate(s){
 if(s===undefined)return;
 const fail=()=>{throw Error('Ungültiger Spielstand im Rätselmodus.');};
 if(!s||s.version!==1||typeof s.target!=='string'||!Object.hasOwn(deck,s.target)||
    typeof s.input!=='string'||!/^[A-ZÄÖÜẞ]{0,5}$/u.test(s.input)||
    !Array.isArray(s.guesses)||s.guesses.length>2||new Set(s.guesses).size!==s.guesses.length||
    s.guesses.some(w=>!accepted.has(w)||deck[s.target].includes(w))||
    s.guesses.slice(0,-1).includes(s.target)||!Array.isArray(s.seen)||s.seen.length>targets.length||
    s.seen.at(-1)!==s.target||new Set(s.seen).size!==s.seen.length||
    s.seen.some(w=>typeof w!=='string'||!Object.hasOwn(deck,w))||
    ![s.first,s.second,s.lost].every(v=>Number.isSafeInteger(v)&&v>=0))fail();
 const done=status(s)!=='playing',total=s.first+s.second+s.lost;
 if(!Number.isSafeInteger(total)||(total-Number(done))%targets.length!==s.seen.length-1||
    (done&&(s.input||!s[status(s)==='lost'?'lost':s.guesses.length===1?'first':'second'])))fail();
}
function stats(s){
 const first=s?.first||0,second=s?.second||0,lost=s?.lost||0;
 return {first,second,lost,total:first+second+lost};
}
const api={draw,submit,validate,status,stats,clues:s=>deck[s.target],size:targets.length};
root.Deduction=api;
if(typeof module!=='undefined')module.exports=api;
})(globalThis);
