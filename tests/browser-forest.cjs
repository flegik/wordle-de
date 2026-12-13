/* Run with Playwright, serving this checkout only on a temporary loopback port. */
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs'),http=require('node:http');
const root=path.resolve(__dirname,'..'),screens=process.env.WORDLE_QA_DIR;
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.png':'image/png','.webmanifest':'application/manifest+json'};
const server=http.createServer((req,res)=>{
 const url=new URL(req.url,'http://localhost');
 const file=path.resolve(root,url.pathname.slice(1)||'index.html');
 if(!file.startsWith(root+path.sep)||!types[path.extname(file)]){res.writeHead(404);res.end();return;}
 fs.readFile(file,(e,data)=>{res.writeHead(e?404:200,{'Content-Type':types[path.extname(file)]});res.end(data);});
});
(async()=>{
 let browser;
 try{
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const origin='http://127.0.0.1:'+server.address().port,errors=[];
  browser=await chromium.launch({executablePath:process.env.WORDLE_CHROMIUM_EXECUTABLE,headless:true});
  const context=await browser.newContext({hasTouch:true,viewport:{width:390,height:844}});
  const page=await context.newPage();
  page.setDefaultTimeout(6000);
  page.on('pageerror',e=>errors.push(e.message));
  const screenshot=async name=>{if(screens)await page.screenshot({path:path.join(screens,name+'.png')});};
  const action=name=>page.locator('[data-action="'+name+'"]').first().tap();
  const current=()=>page.evaluate(()=>JSON.parse(localStorage.getItem('wordle-de:v2')));
  await page.goto(origin);
  await page.evaluate(async()=>{await navigator.serviceWorker.ready;});
  await screenshot('home');
  await action('settings');
  for(const [scale,actionName] of [[85,'scale-down'],[110,'scale-up'],[100,'scale-reset']]){
   const step=page.locator('[data-action="'+actionName+'"]');
   for(let i=0;i<5&&await step.isEnabled();i++)await step.tap();
   assert(await step.isDisabled());
   assert.equal(await page.locator('.scale-control output').innerText(),scale+' %');
   await screenshot('scale-'+scale);
   await page.reload();
   await page.locator('.forest-home').waitFor();
   assert.equal(await page.evaluate(()=>document.body.style.getPropertyValue('--ui-scale')),String(scale/100));
   await page.setViewportSize({width:320,height:568});
   assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'home width at '+scale);
   await screenshot('start-'+scale);
   await page.locator('.forest-home [data-mode="deduction"]').tap();
   for(const [width,height] of [[320,568],[360,640],[375,705],[390,844],[568,320],[812,375],[1280,800]]){
    await page.setViewportSize({width,height});
    const box=await page.evaluate(()=>[document.documentElement.scrollWidth-innerWidth,...['.keyboard','.tile','.key'].map((s,i)=>Math.round(document.querySelector(s).getBoundingClientRect()[['bottom','width','height'][i]]))]);
    assert(box[0]===0&&box[1]<=height+1&&box[2]>=32&&box[3]>=31,JSON.stringify({scale,width,box}));
    await screenshot('scaled-'+scale+'-'+width);
   }
   await page.setViewportSize({width:390,height:844});
   await action('home');
   await page.locator('.forest-play').tap();
   const keyboard=await page.locator('.keyboard').boundingBox();
   assert(keyboard.y+keyboard.height<=845);
   await action('home');
   await action('settings');
  }
  await action('home');
  await page.locator('.forest-home [data-mode="deduction"]').tap();
  assert.equal(await page.locator('.deduction .tile').count(),25);
  await screenshot('puzzle');
  for(const [width,height] of [[320,568],[360,640],[390,844],[430,932],[568,320],[812,375],[1280,800]]){
   await page.setViewportSize({width,height});
   const box=await page.evaluate(()=>({
    overflow:document.documentElement.scrollWidth>innerWidth,
    bottom:document.querySelector('.keyboard').getBoundingClientRect().bottom,
    tile:document.querySelector('.tile').getBoundingClientRect().width
   }));
   console.log(width,height,box);
   await screenshot('puzzle-'+width);
   assert(!box.overflow&&box.bottom<=height+1&&box.tile>=32);
  }
  await page.setViewportSize({width:390,height:844});
  const answer=(await current()).deduction.target;
  await page.locator('[data-key="Ä"]').tap();
  await context.setOffline(true);
  await page.reload();
  await page.locator('.forest-home [data-mode="deduction"]').tap();
  assert.equal((await current()).deduction.input,'Ä');
  await page.keyboard.press('Backspace');
  for(const c of answer)await page.locator('[data-key="'+c+'"]').tap();
  await page.keyboard.press('Enter');
  await page.locator('[data-action="deduction-next"]').waitFor();
  assert.equal((await current()).deduction.first,1);
  await screenshot('solved');
  await page.locator('[data-action="deduction-next"]').press('Enter');
  await page.locator('.deduction.playing').waitFor();
  assert.notEqual((await current()).deduction.target,answer);
  await action('home');
  await page.locator('.forest-play').tap();
  await action('home');
  await action('settings');
  assert.equal(await page.locator('.skin:disabled').count(),3);
  const sample=require('./helpers/forest-run.cjs')(1047);
  await page.evaluate(state=>localStorage.setItem('wordle-de:v2',JSON.stringify(state)),sample);
  await page.reload();
  await page.locator('.run-count').waitFor();
  assert.equal(await page.locator('.run-count').innerText(),'1.047');
  await screenshot('running');
  await action('survivor-resume');
  await page.locator('[data-survivor-current]').waitFor();
  assert.deepEqual((await current()).sessions.forest,sample.sessions.forest);
  await action('home');
  await action('settings');
  await page.locator('.designs').scrollIntoViewIfNeeded();
  await screenshot('designs');
  assert.equal(await page.locator('.skin:disabled').count(),1);
  await page.locator('.skin[data-index="2"]').tap();
  assert.equal((await current()).survivorDesign,2);
  await action('home');
  await screenshot('jade');
  await action('settings');
  await page.locator('[data-setting="light"]').check();
  await action('home');
  await screenshot('light');
  await action('all-modes');
  await page.locator('.forest-catalog [data-mode="tower"]').tap();
  await page.locator('[data-action="tower-launch"]').waitFor();
  assert.deepEqual(errors,[]);
  console.log('Offline reload, mobile puzzle, keyboard, home, designs and navigation passed.');
 }finally{await browser?.close();server.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
