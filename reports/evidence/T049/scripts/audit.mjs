import {chromium} from 'playwright';
import {writeFileSync,mkdirSync,readFileSync,readdirSync,statSync} from 'node:fs';
import {gzipSync} from 'node:zlib';
const dir='reports/evidence/T049',origin='http://127.0.0.1:4191';
mkdirSync(dir,{recursive:true});
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-background-timer-throttling','--disable-renderer-backgrounding','--disable-backgrounding-occluded-windows']});
const out={browser:browser.version(),origin,mode:process.argv[2],notes:[]};
const save=()=>writeFileSync(`${dir}/${out.mode}.json`,JSON.stringify(out,null,2));
async function open(w=1280,h=800,{seen=true,sw=false,blockedStorage=false}={}){
 const ctx=await browser.newContext({viewport:{width:w,height:h},serviceWorkers:sw?'allow':'block',hasTouch:w!==1280});
 const page=await ctx.newPage(); const logs=[];
 page.on('console',m=>{if(['error','warning'].includes(m.type()))logs.push({type:m.type(),text:m.text()});});
 page.on('pageerror',e=>logs.push({type:'pageerror',text:e.message}));
 if(seen)await page.addInitScript(()=>localStorage.setItem('lakhey-run.controls.v1','seen'));
 if(blockedStorage)await page.addInitScript(()=>{Object.defineProperty(window,'localStorage',{get(){throw new DOMException('audit storage blocked','SecurityError');}});});
 await page.goto(origin,{waitUntil:'domcontentloaded'}); await page.waitForFunction(()=>!!window.__game);
 await page.waitForFunction(()=>!!window.__pcApp.root.findByName('StreetArt_2'),null,{timeout:60000});
 return {ctx,page,logs};
}
async function snap(page,name){await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));await page.screenshot({path:`${dir}/${name}.jpg`,type:'jpeg',quality:60,scale:'css'});console.log('Saved',name);save();}
async function ui(page){return page.evaluate(()=>{
 const visible=e=>e.checkVisibility({checkOpacity:true,checkVisibilityCSS:true})&&e.getBoundingClientRect().width>0&&e.getBoundingClientRect().height>0;
 const buttons=[...document.querySelectorAll('button,input,select,a')].filter(visible).map(e=>({id:e.id,text:e.innerText||e.getAttribute('aria-label')||e.type,disabled:e.disabled,rect:e.getBoundingClientRect().toJSON()}));
 const textLeaves=[...document.querySelectorAll('body *')].filter(e=>visible(e)&&e.children.length===0&&e.textContent.trim()&&!['STYLE','SCRIPT','OPTION'].includes(e.tagName)).map(e=>({id:e.id,text:e.textContent.trim(),rect:e.getBoundingClientRect().toJSON()}));
 return {state:window.__game.getState(),buttons,textLeaves,text:document.body.innerText,smallTargets:buttons.filter(e=>e.rect.width<44||e.rect.height<44),overflow:{scrollW:document.documentElement.scrollWidth,clientW:innerWidth,scrollH:document.documentElement.scrollHeight,clientH:innerHeight}};
 });}
async function controlled(page,distance=60){return page.evaluate(d=>{
 const g=window.__game,app=window.__pcApp;app.off('update');g.retry();for(let i=0;i<100;i++)g.update(1/60);
 const om=g.getObstacleManager();om.reset(42);om.nextSpawnZ=-1e6;g.getCollectibleManager().reset();g.getCollectibleManager().nextSpawnZ=-1e6;
 g.getBlessingManager().reset();g.setDebugDistance(d);om.reset(42);om.nextSpawnZ=-1e6;for(let i=0;i<2;i++)g.update(1/60);
 return {distance:g.getRunDistance(),speed:g.getPlayer().getSpeed()};
 },distance);}
try{
if(out.mode==='capture'){
 out.viewports={};
 for(const [w,h] of [[390,844],[844,390],[1280,800]]){
  console.log('Capture',w,h);const {ctx,page,logs}=await open(w,h,{seen:false});const r={};out.viewports[w]=r;
  await snap(page,`home-${w}`);r.home=await ui(page);
  const start=Date.now();await page.click('#btn-play');await snap(page,`tutorial-${w}`);r.tutorial=await ui(page);
  r.tutorialSteps=[];
  for(let step=0;step<4;step++){r.tutorialSteps.push(await page.locator('#controls-tutorial').innerText());if(w===390&&step>0)await snap(page,`tutorial-step${step+1}-${w}`);await page.click('#tutorial-next');}
  r.tutorialAutomationMs=Date.now()-start;
  await snap(page,`first-run-${w}`);r.run=await ui(page);
  if(w===390){
   r.firstThreeRuns=[];
   for(let i=0;i<3;i++){
    const t=Date.now();await page.waitForFunction(()=>window.__game.getState()==='GAME_OVER',null,{timeout:60000});
    const death=await page.evaluate(()=>({data:window.__game.pendingGameOverData,cause:document.querySelector('#gameover-cause').textContent}));
    const before=Date.now();await page.click('#btn-modal-retry');await page.waitForFunction(()=>window.__game.getState()==='RUNNING');
    r.firstThreeRuns.push({...death,waitUntilResultsMs:before-t,retryClickToRunningMs:Date.now()-before});
   }
  }
  await controlled(page,60);await snap(page,`biome-durbar-${w}`);
  await controlled(page,190);await snap(page,`biome-river-${w}`);
  await controlled(page,330);await snap(page,`biome-hill-${w}`);
  const hazards=['LOW_BARRIER','TALL_BLOCK','ROLLING_MATKA','SLIDING_GATE','OVERHEAD_BEAM','GHAT_STEPS','BRIDGE_ROPE','PRAYER_FLAG_GALE','PULU_KISI_CROSSING'];
  r.hazards={};
  for(const type of hazards){
   await controlled(page,['GHAT_STEPS','BRIDGE_ROPE'].includes(type)?190:type==='PRAYER_FLAG_GALE'?330:60);
   r.hazards[type]=await page.evaluate(type=>{const g=window.__game,m=g.getObstacleManager(),p=g.getPlayer(),z=p.getZ()-9;
    if(type==='SLIDING_GATE')m.activateSlidingGate(0,z,1);else if(type==='PULU_KISI_CROSSING'){m.activatePuluKisi(z,1);m.update(0.016,p.getZ(),21);}else m.activateStandardObstacle(type,0,z);
    return m.getActiveObstacles().map(o=>({type:o.type,bounds:o.bounds,z:o.z,slideX:o.slideX}));},type);
   await snap(page,`hazard-${type.toLowerCase()}-${w}`);
  }
  await controlled(page,60);r.blessing=await page.evaluate(()=>{const g=window.__game,p=g.getPlayer();g.getBlessingManager().spawnBlessing('SEL_ROTI_SHIELD',0,p.getZ()-0.3,0.75);g.update(1/60);return {active:g.isPrasadShieldActive(),callout:g.getActiveSkillCallout()};});
  await snap(page,`blessing-${w}`);r.blessingUI=await ui(page);
  await controlled(page,60);await page.evaluate(()=>{window.__game.triggerAction('TEASE','audit');window.__game.update(1/60);});await snap(page,`tease-${w}`);r.tease=await ui(page);
  await page.evaluate(()=>window.__game.triggerAction('PAUSE','audit'));await snap(page,`pause-${w}`);r.pause=await ui(page);
  await page.click('#btn-settings');await snap(page,`settings-${w}`);r.settings=await ui(page);await page.click('#settings-done');
  await controlled(page,60);await page.evaluate(()=>{const g=window.__game;g.getObstacleManager().activateStandardObstacle('TALL_BLOCK',0,g.getPlayer().getZ()-0.2);for(let i=0;i<180;i++)g.update(1/60);});
  await snap(page,`results-${w}`);r.results=await ui(page);
  // A real invite URL reaches the otherwise hidden race entry on static hosting.
  await page.goto(`${origin}/?race=ABC234`);await page.waitForSelector('#race-dialog[open]');await snap(page,`race-no-server-${w}`);
  await page.click('#race-create');await page.waitForTimeout(1000);await snap(page,`race-error-${w}`);r.race=await ui(page);r.logs=logs;
  save();await ctx.close();
 }
}
if(out.mode==='load'){
 out.loads=[];
 for(let i=0;i<3;i++){
  const ctx=await browser.newContext({viewport:{width:1280,height:800},serviceWorkers:'allow'}),page=await ctx.newPage();
  const client=await ctx.newCDPSession(page);await client.send('Network.enable');await client.send('Network.setCacheDisabled',{cacheDisabled:true});
  const transfers=[];let pending=[];
  ctx.on('requestfinished',req=>pending.push((async()=>{try{const sizes=await req.sizes(),res=await req.response();transfers.push({url:req.url().replace(origin,''),worker:!!req.serviceWorker(),status:res.status(),encoding:(await res.allHeaders())['content-encoding']||'identity',...sizes});}catch{}})()));
  await page.goto(origin,{waitUntil:'domcontentloaded'});await page.waitForFunction(()=>!!window.__game&&document.querySelector('#startup-panel').hidden);
  const ready=await page.evaluate(()=>performance.now());await page.evaluate(()=>navigator.serviceWorker.ready);await page.waitForLoadState('networkidle');await page.waitForTimeout(1200);await Promise.all(pending);
  out.loads.push({readyMs:ready,transfers,bodyBytes:transfers.reduce((s,r)=>s+r.responseBodySize,0),wireResponseBytes:transfers.reduce((s,r)=>s+r.responseBodySize+r.responseHeadersSize,0)});
  console.log('Cold load',i+1,ready.toFixed(1));save();await ctx.close();
 }
 out.js=readdirSync('dist/assets').filter(f=>f.endsWith('.js')).map(file=>({file,bytes:statSync(`dist/assets/${file}`).size,gzipBytes:gzipSync(readFileSync(`dist/assets/${file}`)).length}));save();
}
if(out.mode==='performance'){
 out.runs=[];
 for(const rate of [1,4]){
  const {ctx,page,logs}=await open();await page.click('#btn-play');await page.waitForTimeout(2000);
  await page.evaluate(()=>{const g=window.__game;g.getObstacleManager().checkCollisions=()=>null;g.setDebugDistance(1845);});
  const cdp=await ctx.newCDPSession(page);await cdp.send('Emulation.setCPUThrottlingRate',{rate});
  await page.evaluate(()=>{
   const app=window.__pcApp,gl=app.graphicsDevice.gl;
   window.auditTri=0;window.auditLastTri=0;
   const triangles=(mode,count)=>mode===4?count/3:mode===5||mode===6?Math.max(0,count-2):0;
   for(const name of ['drawElements','drawArrays','drawElementsInstanced','drawArraysInstanced']){const original=gl[name].bind(gl);gl[name]=function(...args){const count=name.includes('Elements')?args[1]:args[2],instances=name.endsWith('Instanced')?args.at(-1):1;window.auditTri+=triangles(args[0],count)*instances;return original(...args);};}
   app.on('prerender',()=>{window.auditTri=0;});app.on('postrender',()=>{window.auditLastTri=window.auditTri;});
   window.auditFrames=[];window.auditEvents=[];window.auditSampling=true;
   let last=performance.now(),biome=window.__game.getCurrentBiome().type;
   const sample=t=>{if(!window.auditSampling)return;const app=window.__pcApp,g=window.__game,b=g.getCurrentBiome().type;window.auditFrames.push({t,dt:t-last,biome:b,draw:app.stats.drawCalls.total,tri:window.auditLastTri,distance:g.getRunDistance()});if(b!==biome){window.auditEvents.push({type:'biome',t,biome:b});biome=b;}last=t;requestAnimationFrame(sample);};requestAnimationFrame(sample);
  });
  console.log('Performance sampling',rate,'x');
  await page.waitForTimeout(30000);console.log('Performance halfway',rate);await page.waitForTimeout(30000);
  const data=await page.evaluate(()=>{window.auditSampling=false;return {frames:window.auditFrames,events:window.auditEvents,state:window.__game.getState(),distance:window.__game.getRunDistance()};});
  writeFileSync(`${dir}/frames-${rate}x.csv`,'t_ms,frame_ms,biome,draw_calls,triangles,distance_m\n'+data.frames.map(f=>[f.t.toFixed(2),f.dt.toFixed(2),f.biome,f.draw,f.tri,f.distance.toFixed(2)].join(',')).join('\n'));
  const summary=frames=>{const d=frames.map(f=>f.dt).sort((a,b)=>a-b);return {frames:d.length,avgMs:d.reduce((s,v)=>s+v,0)/d.length,p95Ms:d[Math.ceil(d.length*.95)-1],maxMs:d.at(-1),over50ms:d.filter(v=>v>50).length,drawAvg:frames.reduce((s,f)=>s+f.draw,0)/d.length,triAvg:frames.reduce((s,f)=>s+(f.tri||0),0)/d.length};};
  const biomes=Object.fromEntries([...new Set(data.frames.map(f=>f.biome))].map(b=>[b,summary(data.frames.filter(f=>f.biome===b))]));
  out.runs.push({rate,summary:summary(data.frames),biomes,events:data.events.map(e=>({...e,nearbyMaxFrameMs:Math.max(...data.frames.filter(f=>Math.abs(f.t-e.t)<500).map(f=>f.dt))})),state:data.state,distance:data.distance,logs});save();console.log('Performance done',rate,data.frames.length);await ctx.close();
 }
}
if(out.mode==='robustness'){
 const {ctx,page,logs}=await open(390,844,{sw:true});await page.click('#btn-play');await page.waitForTimeout(2000);
 await page.evaluate(()=>{window.__game.getObstacleManager().checkCollisions=()=>null;});
 const start=Date.now();console.log('Three-minute uninterrupted endurance start');
 for(let i=0;i<6;i++){await page.waitForTimeout(30000);console.log('Endurance seconds',Math.round((Date.now()-start)/1000));}
 out.endurance={wallMs:Date.now()-start,...await page.evaluate(()=>({distance:window.__game.getRunDistance(),state:window.__game.getState()})),logs:[...logs]};save();
 await page.setViewportSize({width:844,height:390});await snap(page,'rotate-landscape');out.rotate=await ui(page);
 await page.setViewportSize({width:390,height:844});await snap(page,'rotate-portrait');out.rotateBack=await ui(page);
 // CDP switches document visibility through tab activation, not a synthetic DOM event.
 const other=await ctx.newPage();await other.goto('about:blank');await other.bringToFront();await page.waitForTimeout(700);
 out.hidden=await page.evaluate(()=>({hidden:document.hidden,state:window.__game.getState(),distance:window.__game.getRunDistance()}));
 await page.bringToFront();await page.waitForTimeout(700);out.visible=await page.evaluate(()=>({hidden:document.hidden,state:window.__game.getState(),distance:window.__game.getRunDistance()}));
 await ctx.close();
 const blocked=await open(390,844,{seen:false,sw:true,blockedStorage:true});await blocked.page.click('#btn-play');await blocked.page.click('#tutorial-skip');await blocked.page.waitForTimeout(2000);
 await blocked.page.click('#btn-toggle-run');await blocked.page.click('#btn-settings');await blocked.page.locator('#setting-music').fill('35');await blocked.page.locator('#setting-music').dispatchEvent('input');
 out.storage={ui:await ui(blocked.page),logs:blocked.logs};await snap(blocked.page,'storage-blocked');await blocked.ctx.close();save();
}
}catch(e){out.failure=e.stack;save();throw e;}finally{save();await browser.close();}
