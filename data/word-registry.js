/* Resolve the exact historical dictionary. Unknown versions never fall back. */
(function(root){
'use strict';
if(typeof require==='function'){
  for(const name of ['1','2','2.1','2.2','2.3','2.4','2.5','2.6'])require('./words-de-'+name+'.js');
}
const A=root.AcceptedAdditions||(typeof require==='function'?require('./accepted-additions.js'):null);
const delta=root.WordDelta26;
const list=key=>delta[key].join(' ').split(' ');
const additions=[...list('corpus'),...list('editorial')];
const exclude=new Set(list('exclude')),retire=new Set(list('retire'));
const byLength=(words,n)=>words.filter(w=>w.length===Number(n));
const current='de-2.6',previous=root.WORDS_DE_25;
const targets=[...list('solutionsA'),...list('solutionsB')];
const active={version:current,accepted:{},solutions:{}};
for(const n of Object.keys(previous.solutions)){
  active.solutions[n]=previous.solutions[n].filter(w=>!retire.has(w)).concat(byLength(targets,n));
  active.accepted[n]=previous.accepted[n].filter(w=>!exclude.has(w)).concat(byLength(additions,n));
}
const packages={'de-1':root.WORDS,'de-2':root.WORDS_DE_2,'de-2.1':root.WORDS_DE_21,
  'de-2.2':root.WORDS_DE_22,'de-2.3':root.WORDS_DE_23,'de-2.4':root.WORDS_DE_24,
  'de-2.5':previous,[current]:active};
// Old games keep all their original guesses and targets. Extend only the local
// input view, once per package, without changing the online worker's contract.
const cache=new WeakMap();
function resolve(version,explicit){
  if(!Object.hasOwn(packages,version))throw Error('Unbekannte Wortversion; Originaldaten bleiben erhalten.');
  const raw=explicit?.version===version?explicit:packages[version];
  if(raw===active||cache.has(raw))return cache.get(raw)||active;
  const words=A.apply(raw),accepted={};
  for(const [n,original] of Object.entries(words.accepted)){
    const seen=new Set(original);
    accepted[n]=original.concat(byLength(additions,n).filter(w=>!seen.has(w)));
  }
  const view={...words,accepted};
  cache.set(raw,view);
  cache.set(view,view);
  return view;
}
const api={current,resolve,active:()=>active,daily:()=>resolve('de-1'),packages};
root.WordRegistry=api;if(typeof module!=='undefined')module.exports=api;
})(globalThis);
