import {chromium} from 'playwright';
import {writeFileSync} from 'node:fs';
const dir='reports/evidence/T049',origin='http://127.0.0.1:4191';
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
const out={};const save=()=>writeFileSync(`${dir}/supplement.json`,JSON.stringify(out,null,2));
async function open(w,h){const ctx=await browser.newContext({viewport:{width:w,height:h}});const page=await ctx.newPage();await page.addInitScript(()=>localStorage.setItem('lakhey-run.controls.v1','seen'));await page.goto(origin);await page.waitForFunction(()=>!!window.__game&&!!window.__pcApp.root.findByName('StreetArt_2'));return{ctx,page};}
async function shot(page,name){await page.screenshot({path:`${dir}/${name}.jpg`,quality:60,type:'jpeg',scale:'css'});}
try{
 // These checks permit service workers; the initial capture harness intentionally blocked them.
 const {ctx,page}=await open(390,844);
 await page.click('#btn-home-screen');out.homeMenu={open:await page.locator('#home-screen-dialog').evaluate(e=>e.open),text:await page.locator('#home-screen-dialog').innerText()};await shot(page,'home-shortcut-menu');await page.click('#home-screen-close');
 await page.click('#btn-play');await page.waitForTimeout(1800);
 await page.evaluate(()=>{const g=window.__game;g.getObstacleManager().checkCollisions=()=>null;window.audioCalls={};const sound=g.getSound();for(const method of Object.getOwnPropertyNames(Object.getPrototypeOf(sound)).filter(k=>k.startsWith('play'))){const original=sound[method].bind(sound);sound[method]=function(...args){window.audioCalls[method]=(window.audioCalls[method]||0)+1;return original(...args);};}
 const analyser=sound.ctx.createAnalyser();analyser.fftSize=2048;sound.masterGain.connect(analyser);window.audioProbe={analyser,buffer:new Float32Array(2048)};});
 async function measure(label,trigger){if(trigger)await page.evaluate(trigger);return page.evaluate(async label=>{const {analyser,buffer}=window.audioProbe;let peak=0,squares=0,n=0,over1=0;const begin=performance.now();while(performance.now()-begin<2200){analyser.getFloatTimeDomainData(buffer);for(const v of buffer){peak=Math.max(peak,Math.abs(v));squares+=v*v;n++;if(Math.abs(v)>1)over1++;}await new Promise(r=>setTimeout(r,20));}return {label,peak,rms:Math.sqrt(squares/n),samples:n,over1};},label);}
 out.audio=[];out.audio.push(await measure('normal run'));
 out.audio.push(await measure('Tease + blessing effects',()=>{const g=window.__game;g.triggerAction('TEASE','audit');g.getSound().playBlessingPickup();g.getSound().playCoinPickup(8);g.getSound().playMultiplierUp(3);}));
 out.audio.push(await measure('mute',()=>window.__game.toggleAudio()));
 await page.evaluate(()=>{window.__game.toggleAudio();window.__game.triggerAction('PAUSE','audit');});
 out.audio.push(await measure('paused, settled tails'));
 out.audioBus=await page.evaluate(()=>{const s=window.__game.getSound();return {master:s.masterGain.gain.value,music:s.musicBus.gain.value,effects:s.effectsBus.gain.value,playing:s.isMusicPlaying,counts:window.audioCalls};});
 await page.click('#btn-audio-toggle');await page.click('#btn-audio-toggle');out.pausedUnmute=await page.evaluate(()=>({state:window.__game.getState(),playing:window.__game.getSound().isMusicPlaying}));
 await page.click('#btn-settings');await page.locator('#setting-music').fill('0');await page.locator('#setting-music').dispatchEvent('input');await page.locator('#setting-effects').fill('0');await page.locator('#setting-effects').dispatchEvent('input');await page.waitForTimeout(200);out.zeroVolumes=await page.evaluate(()=>{const s=window.__game.getSound();return {music:s.musicBus.gain.value,effects:s.effectsBus.gain.value};});
 await page.click('#settings-done');
 out.offering=await page.evaluate(()=>{const g=window.__game;window.__pcApp.off('update');g.retry();for(let i=0;i<100;i++)g.update(1/60);g.getObstacleManager().reset();g.getObstacleManager().nextSpawnZ=-1e6;g.getBlessingManager().reset();g.getBlessingManager().spawnBlessing('SAMAY_BAJI_OFFERING',0,g.getPlayer().getZ()-0.3,0.55);g.update(1/60);return {callout:g.getActiveSkillCallout(),hud:document.querySelector('#run-feedback').innerText,timer:g.offeringDistractionTimer};});await shot(page,'offering-collected-390');
 await ctx.close();save();
 // Natural 21 m/s approach to the crossing, advanced by deterministic frame steps for capture.
 out.crossing={};
 for(const [w,h] of [[390,844],[844,390],[1280,800]]){
  const {ctx,page}=await open(w,h);await page.click('#btn-play');
  out.crossing[w]=await page.evaluate(()=>{const g=window.__game;window.__pcApp.off('update');for(let i=0;i<100;i++)g.update(1/60);g.setDebugDistance(1845);const m=g.getObstacleManager();m.reset();m.nextSpawnZ=-1e6;m.checkCollisions=()=>null;const z=g.getPlayer().getZ()-40;m.activatePuluKisi(z,1);let steps=0;while(g.getPlayer().getZ()-z>4&&steps++<300)g.update(1/60);return {speed:g.getPlayer().getSpeed(),ahead:g.getPlayer().getZ()-z,x:m.getActiveObstacles()[0].slideX,steps};});
  await page.evaluate(()=>new Promise(r=>requestAnimationFrame(()=>requestAnimationFrame(r))));await shot(page,`crossing-21mps-${w}`);await ctx.close();save();
 }
 // Same-origin iframe: actual navigation, focus, keyboard start, resize. No upload/deploy.
 const iframeContext=await browser.newContext({viewport:{width:1280,height:800}});const host=await iframeContext.newPage();
 await host.route(`${origin}/__audit_host`,r=>r.fulfill({contentType:'text/html',body:'<!doctype html><title>Audit host</title><iframe id="game" src="/" width="844" height="390" style="border:0" allow="autoplay; fullscreen"></iframe>'}));
 await host.goto(`${origin}/__audit_host`);const frame=host.frames().find(f=>f!==host.mainFrame());await frame.waitForFunction(()=>!!window.__game);await frame.click('#btn-play');await frame.click('#tutorial-skip');await frame.waitForTimeout(1700);out.iframe=await frame.evaluate(()=>({state:window.__game.getState(),size:[innerWidth,innerHeight],canvas:[document.querySelector('canvas').clientWidth,document.querySelector('canvas').clientHeight]}));
 await host.locator('iframe').evaluate(e=>{e.width='390';e.height='600';});await frame.waitForTimeout(200);out.iframe.resized=await frame.evaluate(()=>({size:[innerWidth,innerHeight],canvas:[document.querySelector('canvas').clientWidth,document.querySelector('canvas').clientHeight]}));await iframeContext.close();save();
}catch(e){out.failure=e.stack;save();throw e;}finally{save();await browser.close();}
