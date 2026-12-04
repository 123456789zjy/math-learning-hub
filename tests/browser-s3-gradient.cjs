const {chromium,webkit}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs/promises');
const origin=process.env.MLH_PREVIEW_URL||'http://127.0.0.1:4263';
const action=(p,k,v)=>p.locator('button[data-lab-action="'+k+'"]'+(v===undefined?'':'[data-value="'+v+'"]'));
const ctl=(p,k,type)=>p.locator(type+'[data-lab-control="'+k+'"]');
async function number(p,k,v){const n=ctl(p,k,'input[type=number]');await n.fill(String(v));await n.press('Tab');}
async function testPage(page){
 await page.goto(origin+'/labs/s3/chapter-08/8.1-inclination-gradient/');await action(page,'language','en').click();
 const pane=page.locator('#lab-model');
 assert.equal(await pane.locator('[data-lab-result]').count(),0);
 await action(page,'pin').click();await number(page,'run',24);await action(page,'side','FT').click();await action(page,'side','OF').click();await action(page,'reveal','slope').click();
 assert.match(await pane.locator('[data-gradient=slope]').innerText(),/0.125/);
 await ctl(page,'lock','select').selectOption('free');await number(page,'run',0);await action(page,'reveal','angle').click();
 assert.match(await pane.locator('[data-gradient=angle]').innerText(),/90°/);await number(page,'rise',0);
 assert.match(await pane.locator('[data-gradient=angle]').innerText(),/coincide/);await action(page,'reset').click();assert.equal(await pane.locator('[data-lab-result]').count(),0);
 await action(page,'module','1').click();await number(page,'x',8);await action(page,'reveal','total').click();assert.match(await pane.locator('[data-gradient=total]').innerText(),/horizontal run/i);
 await action(page,'module','2').click();const pin=page.locator('g[data-lab-point=B]');
 await pin.focus();await pin.press('ArrowUp');await number(page,'yb',1.8);await action(page,'reveal','run').click();
 assert.match(await pane.locator('[data-gradient=run]').innerText(),/300 m/);await action(page,'reveal','profile').click();
 await ctl(page,'assign','select').selectOption('AF');await action(page,'ruler').click();await action(page,'reveal','gradient').click();
 assert.match(await pane.locator('[data-gradient=gradient]').innerText(),/11.31/);await action(page,'language','bi').click();
 assert.match(await pane.locator('[data-gradient=assignment]').innerText(),/水平距離/);assert.equal(await ctl(page,'yb','input[type=number]').inputValue(),'1.8');
 assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 const out=process.env.MLH_EVIDENCE_DIR;if(out){await fs.mkdir(out,{recursive:true});await pane.screenshot({path:out+'/gradient-'+page.viewportSize().width+'.png'});}
 await action(page,'teacher').click();await action(page,'teacher').click();await action(page,'practice-open').click();await action(page,'language','en').click();
 const quiz=page.locator('#practice');const text=await quiz.locator('p').first().innerText();
 const [run,rise]=[...text.matchAll(/\d+(?:\.\d+)?/g)].map(m=>+m[0]);
 await quiz.locator('input[value="rise-run"]').check();await quiz.locator('input[data-field="1"]').fill(rise+'/'+run);await quiz.locator('input[data-field="2"]').fill(run+'/'+rise);
 await action(page,'submit').click();assert.match(await quiz.locator('.upper-correct').innerText(),/Correct/);
}
(async()=>{for(const [engine,w,h] of [[chromium,390,844],[webkit,768,1024],[webkit,1024,768],[chromium,1440,900]]){
 const b=await engine.launch(engine===chromium?{channel:'chrome'}:{});try{const p=await b.newPage({viewport:{width:w,height:h},hasTouch:w!==1440});const errors=[];p.on('pageerror',e=>errors.push(e.message));await testPage(p);assert.deepEqual(errors,[]);console.log(w+' × '+h+' teaching and practice passed');}finally{await b.close();}
}})().catch(e=>{console.error(e);process.exitCode=1;});
