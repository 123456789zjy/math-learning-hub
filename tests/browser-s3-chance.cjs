const {chromium,webkit}=require('playwright'),assert=require('node:assert/strict'),solve=require('./s3-probability-review.test.cjs');
const site=(process.env.MLH_PREVIEW_URL||'http://127.0.0.1:4263')+'/labs/s3/chapter-11/';
const btn=(p,k,v)=>p.locator('[data-lab-action="'+k+'"]'+(v===undefined?'':'[data-value="'+v+'"]'));
const sel=(p,k,v)=>p.locator('select[data-lab-control="'+k+'"]').selectOption(String(v));
(async()=>{for(const [engine,w,h] of [[chromium,390,844],[webkit,768,1024],[webkit,1024,768],[chromium,1440,900]]){
 const b=await engine.launch(engine===chromium?{channel:'chrome'}:{});try{
  const p=await b.newPage({viewport:{width:w,height:h},hasTouch:w<1440}),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(site+'11.1-chance/');await btn(p,'language','en').click();const main=p.locator('#lab-model');
  assert.equal(await main.locator('[data-lab-result]').count(),0);await btn(p,'case','equal').click();await btn(p,'reveal','compare').click();assert.match(await main.innerText(),/same share/);
  await btn(p,'pick','A1').click();await btn(p,'transfer','B').click();assert.equal(await main.locator('fieldset[data-receiver=B] [data-object=A1]').count(),1);
  await btn(p,'place','impossible').click();await btn(p,'reveal','test').click();assert.match(await main.innerText(),/prediction agrees/);await btn(p,'draw').click();await btn(p,'reveal','history').click();assert.match(await main.innerText(),/Recent draws/);
  await p.goto(site+'11.2-idea-of-probability/');await sel(p,'symbol','leaf');await btn(p,'reveal','chance').click();
  assert.match(await main.locator('[data-probability=chance]').innerText(),/2|4/);
  await sel(p,'kind','integers');await sel(p,'tray','favourites');for(const n of [2,3,5,7])await btn(p,'toggle','n'+n).click();await btn(p,'reveal','event').click();assert.match(await main.innerText(),/exactly the favourable/);
  await p.goto(site+'11.5-expectation/');await btn(p,'run').click();await btn(p,'reveal','history').click();assert.match(await main.innerText(),/last batch produced/);await btn(p,'reveal','expected').click();assert.equal(await main.locator('[data-expectation=expected] .frac').count(),2);
  await btn(p,'playback').click();await p.waitForFunction(()=>Number(document.querySelector('#lab-model').textContent.match(/Completed batches: (\d+)/)?.[1])>=4);
  await btn(p,'playback').click();await btn(p,'module',1).click();await btn(p,'sector',0).click();await btn(p,'reveal','group').click();assert.match(await main.locator('[data-expectation=group]').innerText(),/8/);
  const fee=main.locator('[data-lab-control=fee]');await fee.fill('1');await fee.press('Tab');await btn(p,'reveal','net').click();assert.match(await main.innerText(),/Zero expected net/);await btn(p,'language','bi').click();
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));await btn(p,'reset').click();assert.equal(await main.locator('[data-lab-result]').count(),0);
  await p.goto(site+'review/');await btn(p,'language','en').click();await p.locator('[data-review-action=mock-start]').click();
  for(let i=0;i<8;i++){const q=p.locator('.review-mock-question'),a=solve(i,await q.locator('h3').innerText());for(const [j,v] of a.entries())await q.locator('input[data-review-mock-input]').nth(j).fill(String(v));await p.locator('[data-review-action=mock-submit]').click();}
  assert.match(await p.locator('.review-panel').innerText(),/Correct:\s*8 \/ 8/);assert.deepEqual(errors,[]);console.log(w+' × '+h+' pouches, outcomes, expectation, wheel and 8/8 mock');
 }finally{await b.close();}
}})().catch(e=>{console.error(e);process.exitCode=1;});
