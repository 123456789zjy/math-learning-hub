const {chromium,webkit}=require('playwright'),assert=require('node:assert/strict');
const solveMock=require('./s3-coordinate-review.test.cjs');
const origin=process.env.MLH_PREVIEW_URL||'http://127.0.0.1:4263',chapter=origin+'/labs/s3/chapter-09/';
const btn=(p,k,v)=>p.locator('button[data-lab-action="'+k+'"]'+(v===undefined?'':'[data-value="'+v+'"]'));
const sel=(p,k,v)=>p.locator('select[data-lab-control="'+k+'"]').selectOption(String(v));
(async()=>{for(const [e,w,h] of [[chromium,390,844],[webkit,768,1024],[webkit,1024,768],[chromium,1440,900]]){
 const b=await e.launch(e===chromium?{channel:'chrome'}:{});try{
  const p=await b.newPage({viewport:{width:w,height:h}}),errors=[];p.on('pageerror',x=>errors.push(x.message));await p.goto(chapter+'9.3-parallel-perpendicular/');
  await btn(p,'language','en').click();const area=p.locator('#lab-model');assert.equal(await area.locator('[data-lab-result]').count(),0);
  await sel(p,'rule','parallel');await btn(p,'reveal','test').click();assert.match(await area.innerText(),/Distinct parallel/);
  await btn(p,'preset','same').click();assert.match(await area.innerText(),/Coincident lines/);await btn(p,'preset','axes').click();assert.match(await area.innerText(),/One slope is undefined/);
  await btn(p,'module',1).click();for(const e of ['DA','BC','CD','AB']){await btn(p,'pick',e).click();if(e==='BC'||e==='AB')await btn(p,'claim').click();}
  assert.match(await area.innerText(),/Both pairs/);await btn(p,'reveal','ledger').click();await btn(p,'break-one').click();assert.match(await area.innerText(),/Currently established opposite pairs: 1/);
  await btn(p,'module',2).click();for(const [v,side] of [['O','UV'],['V','OU']]){await sel(p,'vertex',v);await sel(p,'edge',side);await btn(p,'construct').click();}
  await btn(p,'reveal','intersection').click();assert.match(await area.innerText(),/\(0, 4.5\)/);await btn(p,'pose','moved').click();assert.match(await area.innerText(),/\(1, 3\)/);
  await btn(p,'language','bi').click();assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  await p.goto(chapter+'review/');await btn(p,'language','en').click();await p.locator('[data-review-action=mock-start]').click();
  for(let i=0;i<8;i++){const q=p.locator('.review-mock-question'),r=solveMock(i,await q.locator('h3').innerText());for(const [j,v] of r.entries())await q.locator('input[data-review-mock-input]').nth(j).fill(String(v));await p.locator('[data-review-action=mock-submit]').click();}
  assert.match(await p.locator('.review-panel').innerText(),/Correct:\s*8 \/ 8/);assert.deepEqual(errors,[]);console.log(w+' × '+h+' three line constructions and eight chapter problems passed');
 }finally{await b.close();}
}})().catch(e=>{console.error(e);process.exitCode=1;});
