/* Run from a full clone with Playwright. Simulate a warm HTTP cache on a Home Screen launch. */
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {execFileSync}=require('node:child_process');
const root=path.resolve(__dirname,'..');
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.webmanifest':'application/manifest+json'};
const old=new Map();
for(const name of ['index.html','sw.js','style.css','js/app.js','js/storage.js']){
 old.set(name,execFileSync('git',['show','ac124cd5c8b58a457f31854f3b0468dfa12e3a87:'+name],{cwd:root}));
}
// Exercise the actual repair path with the first Waldgrün worker already
// active and the previous HTML/JS still in its offline package.
if(process.env.WORDLE_STALE_FOREST){
 old.set('sw.js',execFileSync('git',['show','f44c4518a8fa8f28417109fb282d93e0c28491e0:sw.js'],{cwd:root}));
}
let upgrade=false;
const server=http.createServer((req,res)=>{
 const name=new URL(req.url,'http://localhost').pathname.slice(1)||'index.html';
 const file=path.resolve(root,name),type=types[path.extname(name)];
 if(!file.startsWith(root+path.sep)||!type||!fs.existsSync(file)){res.writeHead(404);res.end();return;}
 res.writeHead(200,{'Content-Type':type,'Cache-Control':name==='sw.js'?'no-cache':'public, max-age=600'});
 res.end(!upgrade&&old.has(name)?old.get(name):fs.readFileSync(file));
});
(async()=>{
 let browser;
 try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const url='http://127.0.0.1:'+server.address().port+'/index.html';
  browser=await chromium.launch({executablePath:process.env.WORDLE_CHROMIUM_EXECUTABLE,headless:true});
  const context=await browser.newContext({hasTouch:true,viewport:{width:390,height:844}});
  const page=await context.newPage();
  page.setDefaultTimeout(10000);
  page.on('pageerror',err=>console.error(err.message));
  const sample=require('./helpers/forest-run.cjs')(1047);
  const action=name=>page.locator('[data-action="'+name+'"]').first().tap();
  await page.goto(url);
  await page.waitForFunction(()=>navigator.serviceWorker.controller);
  await page.evaluate(s=>localStorage.setItem('wordle-de:v2',JSON.stringify(s)),sample);
  await page.reload();
  assert.equal(await page.locator('.forest-home').count(),0);
  upgrade=true;
  await page.evaluate(async()=>{const reg=await navigator.serviceWorker.ready;await reg.update();});
  await page.waitForFunction(async()=>!!(await navigator.serviceWorker.ready).waiting);
  await page.reload();
  await page.waitForFunction(()=>document.querySelector('#toast').textContent.includes('Update'));
  await action('settings');
  await Promise.all([page.waitForEvent('load'),action('update')]);
  console.log('After Update laden',await page.evaluate(async()=>[await caches.keys(),globalThis.Deduction?.size,!!document.querySelector('.forest-home')]));
  assert.equal(await page.locator('.forest-home').count(),1);
  await context.setOffline(true);
  await page.reload();
  assert.equal(await page.locator('.run-count').innerText(),'1.047');
  assert.equal(await page.evaluate(()=>globalThis.Deduction.size),975);
  await action('survivor-resume');
  await page.locator('[data-survivor-current]').waitFor();
  assert.deepEqual(await page.evaluate(()=>JSON.parse(localStorage.getItem('wordle-de:v2')).sessions.forest),sample.sessions.forest);
  console.log('Offline restart and unchanged active run passed');
 }finally{await browser?.close();server.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
