import {chromium} from 'playwright';
import {writeFileSync,mkdirSync} from 'node:fs';
const dir='reports/evidence/T049'; mkdirSync(dir,{recursive:true});
const browser=await chromium.launch({channel:'chrome',headless:true,args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
console.log('Browser',browser.version());
const results={};
for(const [w,h] of [[390,844],[844,390],[1280,800]]){
 const context=await browser.newContext({viewport:{width:w,height:h},serviceWorkers:'block',hasTouch:w!==1280});
 const page=await context.newPage(); await page.goto('http://127.0.0.1:4191');
 await page.waitForFunction(()=>!!window.__game); await page.waitForTimeout(1600);
 await page.screenshot({path:`${dir}/home-${w}.jpg`,type:'jpeg',quality:65});
 results[w]=await page.evaluate(()=>({scripts:[...document.scripts].map(s=>s.src),text:document.body.innerText,buttons:[...document.querySelectorAll('button')].filter(e=>e.checkVisibility()).map(e=>({id:e.id,text:e.innerText,rect:e.getBoundingClientRect().toJSON()})),gameKeys:Object.keys(window.__game),stats:{draw:window.__pcApp.stats.drawCalls.total,tri:window.__pcApp.stats.frame.triangles}}));
 await context.close();
}
writeFileSync(`${dir}/initial.json`,JSON.stringify(results,null,2)); await browser.close(); console.log('Initial screenshots and DOM saved');
