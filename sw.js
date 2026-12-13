/* Increment CACHE when changing the shipped offline assets. */
const ROOT=new URL('./',self.location.href);
const PREFIX='wordle-de-offline:'+ROOT.pathname+':';
const CACHE=PREFIX+'forest-deduction-20261213-b';
const ASSETS=['./','index.html','style.css','js/engine.js','js/sessions.js','js/double.js','js/double-ui.js','js/tower.js','js/tower-ui.js','js/speedrun.js','js/speedrun-ui.js','data/themes.js','js/theme.js','js/theme-ui.js','js/duel-links.js','js/duel.js','js/duel-ui.js','js/reports.js','js/sync.js','js/survivor.js','js/survivor-ui.js','data/deduction-1.js','js/deduction.js','js/designs.js','js/forest.js','js/storage.js','data/words.js','js/results.js','js/result-image.js','js/online-config.js','js/online-duel.js','js/app.js','data/words-de-1.js','data/words-de-2.js','data/words-de-2.1.js','data/words-de-2.2.js','data/words-de-2.3.js','data/words-de-2.4.js','data/words-de-2.5.js','data/words-de-2.6.js','data/accepted-additions.js','data/word-quality-de-2.2.js','data/word-quality-de-2.1.js','data/word-quality-de-2.js','data/word-quality.js','data/word-registry.js','js/selection.js','manifest.webmanifest','icons/icon-192.png','icons/icon-512.png','icons/maskable-512.png','icons/apple-touch-icon.png'].map(p=>new URL(p,ROOT).href);
self.addEventListener('install',event=>event.waitUntil((async()=>{const existed=(await caches.keys()).includes(CACHE);try{const cache=await caches.open(CACHE);
// A new CacheStorage name alone does not bypass a warm HTTP cache.
// Fetch one fresh release, retaining canonical URLs for offline lookups.
await cache.addAll(ASSETS.map(url=>new Request(url,{cache:'reload'})));
}catch(error){if(!existed)await caches.delete(CACHE);throw error;}})()));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith(PREFIX)&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener('message',event=>{if(event.data?.type==='SKIP_WAITING')event.waitUntil(self.skipWaiting());});
self.addEventListener('fetch',event=>{if(event.request.method!=='GET'||new URL(event.request.url).origin!==ROOT.origin||new URL(event.request.url).pathname.startsWith('/api/')||event.request.headers?.has('Authorization'))return;event.respondWith(caches.open(CACHE).then(async cache=>{const hit=await cache.match(event.request);if(hit)return hit;try{return await fetch(event.request);}catch(err){if(event.request.mode==='navigate'){const fallback=await cache.match(new URL('index.html',ROOT).href);if(fallback)return fallback;}throw err;}}));});
