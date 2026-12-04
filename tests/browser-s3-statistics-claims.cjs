const {chromium,webkit}=require('playwright'),assert=require('node:assert/strict'),solve=require('./s3-statistics-review.test.cjs');
const site=(process.env.MLH_PREVIEW_URL||'http://127.0.0.1:4263')+'/labs/s3/chapter-10/';
const btn=(p,k,v)=>p.locator('button[data-lab-action="'+k+'"]'+(v===undefined?'':'[data-value="'+v+'"]'));
const pick=(p,k,v)=>p.locator('select[data-lab-control="'+k+'"]').selectOption(v);
async function n(p,k,v){const e=p.locator('input[type=number][data-lab-control="'+k+'"]');await e.fill(String(v));await e.press('Tab');}
(async()=>{for(const [e,w,h] of [[chromium,390,844],[webkit,768,1024],[webkit,1024,768],[chromium,1440,900]]){
 const browser=await e.launch(e===chromium?{channel:'chrome'}:{});try{
  const p=await browser.newPage({viewport:{width:w,height:h}}),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(site+'10.3-uses-and-abuses/');await btn(p,'language','en').click();const main=p.locator('#lab-model');assert.equal(await main.locator('[data-lab-result]').count(),0);
  await btn(p,'reveal','measure').click();assert.match(await main.innerText(),/Choose a measure to test/);
  await btn(p,'pin').click();await n(p,'time',64);await pick(p,'stat','mean');assert.match(await main.locator('[data-claim=measure]').innerText(),/10 → 20/);
  await btn(p,'extra').click();await pick(p,'stat','median');assert.match(await main.locator('[data-claim=measure]').innerText(),/9 → 9.5/);
  await btn(p,'module',1).click();await btn(p,'reveal','comparison').click();assert.match(await main.innerText(),/\$9 → \$8.5/);await pick(p,'unit','visit');assert.match(await main.innerText(),/\$5 → \$5.7/);
  await n(p,'count0',0);await n(p,'count1',0);assert.match(await main.innerText(),/— → \$5.7/);
  await btn(p,'module',2).click();await btn(p,'reveal','basket').click();assert.match(await main.innerText(),/\$16 → \$9/);await pick(p,'sample','matched');assert.match(await main.innerText(),/\$8 → \$9/);
  await btn(p,'language','bi').click();assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await btn(p,'reset').click();assert.equal(await main.locator('[data-lab-result]').count(),0);
  await p.goto(site+'review/');await btn(p,'language','en').click();await p.locator('[data-review-action=mock-start]').click();
  for(let i=0;i<8;i++){const q=p.locator('.review-mock-question'),r=solve(i,await q.locator('h3').innerText());for(const [j,v] of r.entries())await q.locator('input[data-review-mock-input]').nth(j).fill(String(v));await p.locator('[data-review-action=mock-submit]').click();}
  assert.match(await p.locator('.review-panel').innerText(),/Correct:\s*8 \/ 8/);assert.deepEqual(errors,[]);console.log(w+' × '+h+' three claims, eight unseen statistical problems passed');
 }finally{await browser.close();}
}})().catch(e=>{console.error(e);process.exitCode=1;});
