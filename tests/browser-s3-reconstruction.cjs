const {chromium,webkit}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs/promises');
const root=process.env.MLH_PREVIEW_URL||'http://127.0.0.1:4263';
const button=(p,k,val)=>p.locator('button[data-lab-action="'+k+'"]'+(val===undefined?'':'[data-value="'+val+'"]'));
const select=(p,k)=>p.locator('select[data-lab-control="'+k+'"]');
const input=(p,k)=>p.locator('input[type=number][data-lab-control="'+k+'"]');
async function number(p,k,n){await input(p,k).fill(String(n));await input(p,k).press('Tab');}
async function run(p){
 await p.goto(root+'/labs/s3/chapter-07/7.2-pythagoras-ratios/');await button(p,'language','en').click();
 assert.equal(await p.locator('#lab-model [data-lab-result]').count(),0);
 await button(p,'side','a').click();await button(p,'side','c').click();await button(p,'op','sub').click();
 await button(p,'reveal','area').click();await number(p,'guess',16);assert.match(await p.locator('[data-reconstruction="area"]').innerText(),/Areas match/);
 await select(p,'target').selectOption('c');await button(p,'reveal','side').click();assert.match(await p.locator('[data-reconstruction="side"]').innerText(),/145/);
 const grip=p.locator('[data-lab-point="trial"]');await grip.focus();await p.keyboard.press('ArrowRight');assert.ok(+await input(p,'guess').inputValue()>6);
 await button(p,'module','1').click();await select(p,'family').selectOption('cos');await number(p,'d',9);await number(p,'n',4);
 await button(p,'put','a').click();await button(p,'put','c').click();await button(p,'build','b').click();await button(p,'build','a').click();
 await select(p,'target').selectOption('tan');await button(p,'build','b').click();await button(p,'build','a').click();
 await button(p,'reveal','quotient').click();assert.match(await p.locator('[data-reconstruction="quotient"]').innerText(),/65/);
 await button(p,'reveal','lengths').click();const factor=p.locator('[data-lab-point="factor"]');await factor.focus();await p.keyboard.press('ArrowRight');
 assert.ok(+await input(p,'k').inputValue()>1);await button(p,'language','bi').click();
 assert.equal(await select(p,'target').inputValue(),'tan');assert.match(await p.locator('[data-reconstruction="quotient"]').innerText(),/65/);
 await button(p,'practice-open').click();await button(p,'level','1').click();await button(p,'language','en').click();
 const prompt=await p.locator('#practice>p').first().innerText();const [,n,d]=prompt.match(/= (\d+) ÷ (\d+)/).map(Number),missing=d*d-n*n;
 const ans=['sqrt('+missing+')/'+d,'sqrt('+missing+')/'+n];for(let i=0;i<2;i++)await p.locator('[data-upper-answer]').nth(i).fill(ans[i]);
 await button(p,'submit').click();assert.equal(await p.locator('.upper-correct').count(),1);
 await button(p,'language','bi').click();assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 if(process.env.MLH_EVIDENCE_DIR){await fs.mkdir(process.env.MLH_EVIDENCE_DIR,{recursive:true});await p.screenshot({path:process.env.MLH_EVIDENCE_DIR+'/reconstruct-'+p.viewportSize().width+'.png',fullPage:true});}
}
(async()=>{for(const [engine,width,height] of [[chromium,390,844],[webkit,768,1024],[webkit,1024,768],[chromium,1440,900]]){
 const browser=await engine.launch(engine===chromium?{channel:'chrome'}:{});
 try{const p=await browser.newPage({viewport:{width,height}}),errors=[];p.on('pageerror',e=>errors.push(e.message));await run(p);assert.deepEqual(errors,[]);
 console.log(width+' × '+height+' passed: missing leg, hypotenuse, scale handle, exact ratio and practice.');}finally{await browser.close();}
}})().catch(e=>{console.error(e);process.exitCode=1;});
