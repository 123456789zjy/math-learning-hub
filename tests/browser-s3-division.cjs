const {chromium,webkit}=require('playwright'),assert=require('node:assert/strict');
const origin=process.env.MLH_PREVIEW_URL||'http://127.0.0.1:4263';
const btn=(p,k,v)=>p.locator('button[data-lab-action="'+k+'"]'+(v===undefined?'':'[data-value="'+v+'"]'));
const select=(p,k,v)=>p.locator('select[data-lab-control="'+k+'"]').selectOption(v);
const scalar=async(p,k,v)=>{const n=p.locator('input[type=number][data-lab-control="'+k+'"]');await n.fill(String(v));await n.press('Tab');};
(async()=>{for(const [engine,w,h] of [[chromium,390,844],[webkit,768,1024],[webkit,1024,768],[chromium,1440,900]]){
 const b=await engine.launch(engine===chromium?{channel:'chrome'}:{});try{
  const p=await b.newPage({viewport:{width:w,height:h},hasTouch:w!==1440}),errors=[];p.on('pageerror',e=>errors.push(e.message));
  await p.goto(origin+'/labs/s3/chapter-09/9.4-point-of-division/');await btn(p,'language','en').click();
  const main=p.locator('#lab-model');assert.equal(await main.locator('[data-lab-result]').count(),0);
  await btn(p,'pin-half').click();await btn(p,'reveal','equal').click();assert.match(await main.locator('[data-division=equal]').innerText(),/equal length/);
  await select(p,'mode','inverse');await scalar(p,'cx',6);await scalar(p,'cy',5);
  assert.match(await main.locator('[data-division=equal]').innerText(),/equal length/);
  await btn(p,'module',1).click();await select(p,'diagonal','AB');assert.match(await main.innerText(),/neighbours/);await select(p,'diagonal','AC');await scalar(p,'cx',-1);await scalar(p,'cy',6);await btn(p,'reveal','test').click();assert.match(await main.locator('[data-division=test]').innerText(),/bisect/);
  await btn(p,'module',2).click();await btn(p,'set-ratio').click();await btn(p,'reveal','coordinates').click();
  const location=main.locator('[data-division=coordinates]');assert.match(await location.innerText(),/\(0, 2\)/);
  await btn(p,'reverse','same-rule').click();assert.match(await location.innerText(),/\(3, 4\)/);
  await select(p,'brief','axis');await select(p,'coordinate-axis','y');await btn(p,'crossing').click();await btn(p,'reveal','test').click();assert.match(await main.locator('[data-division=test]').innerText(),/internal crossing/);
  await btn(p,'language','bi').click();assert.match(await main.locator('[data-division=test]').innerText(),/內部交點/);assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  await btn(p,'reset').click();assert.equal(await main.locator('[data-lab-result]').count(),0);
  await btn(p,'language','en').click();await btn(p,'practice-open').click();const quiz=p.locator('#practice'),msg=await quiz.locator('p').first().innerText();
  const [A,B]=[...msg.matchAll(/\(([-−\d.]+), ([-−\d.]+)\)/g)].map(m=>m.slice(1).map(n=>Number(n.replace('−','-'))));
  await quiz.locator('input[data-field="0"]').fill(A.map((n,j)=>(n+B[j])/2).join(','));await quiz.locator('input[data-field="1"]').fill(String(Number(msg.match(/Add (-?\d+)/)[1])/2));await btn(p,'submit').click();
  assert.match(await quiz.locator('.upper-correct').innerText(),/Correct/);assert.deepEqual(errors,[]);console.log(w+' × '+h+' all three constructions and practice passed');
 }finally{await b.close();}
}})().catch(e=>{console.error(e);process.exitCode=1;});
