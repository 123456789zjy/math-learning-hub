const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict'), fs=require('node:fs/promises');
const root=process.env.MLH_PREVIEW_URL||'http://127.0.0.1:4263';
const btn=(p,k,v)=>p.locator('button[data-lab-action="'+k+'"]'+(v===undefined?'':'[data-value="'+v+'"]'));
const number=(p,key)=>p.locator('input[type=number][data-lab-control="'+key+'"]');
async function run(p){
  await p.goto(root+'/labs/s3/chapter-07/7.1-ratio-properties/');
  await btn(p,'language','en').click();
  assert.equal(await p.locator('[data-lab-result]').count(),0);
  await btn(p,'side','FP').click();await btn(p,'side','OP').click();await btn(p,'reveal','ratio').click();
  assert.match(await p.locator('[data-trig="ratio"]').innerText(),/0\.6.*Matches/s);
  await btn(p,'pin').click();
  await btn(p,'pose','rise').click();await btn(p,'reveal','compare').click();
  const rows=p.locator('[data-quantity="sin"] td');
  assert.equal(await rows.count(),2);assert.match(await rows.nth(1).innerText(),/0\.8/);
  const handle=p.locator('[data-lab-point="P"]');
  await handle.focus();await p.keyboard.press('ArrowLeft');assert.ok(+await number(p,'angle').inputValue()>53.13);
  const pinned=await rows.first().innerText();
  await btn(p,'language','bi').click();assert.ok((await rows.first().innerText()).includes('0.6'));
  const zoom=p.locator('[data-lab-point="scale"]');
  await zoom.scrollIntoViewIfNeeded();
  const box=await zoom.boundingBox();await p.mouse.move(box.x+box.width/2,box.y+box.height/2);await p.mouse.down();
  await p.mouse.move(box.x+box.width/2+15,box.y+box.height/2-18,{steps:8});await p.mouse.up();
  assert.ok(+await number(p,'h').inputValue()>10);
  assert.equal(await rows.count(),2);
  await btn(p,'reveal','rule').click();await btn(p,'practice-open').click();await btn(p,'level','1').click();
  const choice=p.locator('[data-upper-answer][type=radio][value="cos-down"]');
  await choice.check();await btn(p,'language','en').click();assert.ok(await choice.isChecked());
  assert.equal(await rows.first().innerText(),pinned);
  const nums=[...((await p.locator('#practice>p').first().innerText()).matchAll(/(\d+)°/g))].map(m=>Number(m[1]));
  await p.locator('[data-upper-answer][data-field="0"]').fill(String(Math.min(...nums)));
  await p.locator('[data-upper-answer][data-field="1"]').fill(String(Math.max(...nums)));
  await btn(p,'submit').click();assert.match(await p.locator('#practice .upper-correct').innerText(),/Correct/);
  await btn(p,'language','bi').click();const overflow=await p.evaluate(()=>[...document.querySelectorAll('body *')].filter(el=>el.getBoundingClientRect().right>innerWidth+1).map(el=>el.tagName+'.'+el.className).slice(0,12));
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),overflow.join(' '));
  if(process.env.MLH_EVIDENCE_DIR){await fs.mkdir(process.env.MLH_EVIDENCE_DIR,{recursive:true});await p.screenshot({path:process.env.MLH_EVIDENCE_DIR+'/ratios-'+p.viewportSize().width+'.png',fullPage:true});}
  await btn(p,'reset').click();assert.equal(await p.locator('#lab-model [data-lab-result]').count(),0);
}
(async()=>{for(const [engine,width,height] of [[chromium,390,844],[webkit,768,1024],[webkit,1024,768],[chromium,1440,900]]){
  const browser=await engine.launch(engine===chromium?{channel:'chrome'}:{});
  try{const page=await browser.newPage({viewport:{width,height}}),errors=[];page.on('pageerror',e=>errors.push(e.message));
    await run(page);assert.deepEqual(errors,[]);console.log(width+' × '+height+' ratio construction, pin, drag, bilingual practice and reset passed.');
  }finally{await browser.close();}
}})().catch(e=>{console.error(e);process.exitCode=1;});
