const checkChapterPapers=require('./check-chapter-papers.cjs');
const {chromium,webkit}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs/promises');
const base=process.env.MLH_PREVIEW_URL||'http://127.0.0.1:4263',root=base+'/labs/s3/chapter-07/';
const btn=(p,k,v)=>p.locator('button[data-lab-action="'+k+'"]'+(v===undefined?'':'[data-value="'+v+'"]'));
async function run(p){
 await p.goto(root+'7.5-complementary-angles/');await btn(p,'language','en').click();assert.equal(await p.locator('#lab-model [data-lab-result]').count(),0);
 await btn(p,'build','FP').click();await btn(p,'build','OF').click();await btn(p,'viewpoint','P').click();
 await btn(p,'build','OF').click();await btn(p,'build','FP').click();await btn(p,'reveal','match').click();
 const result=p.locator('[data-complement="match"]');assert.match(await result.innerText(),/product is always 1/);
 await btn(p,'height','9').click();assert.match(await result.innerText(),/Both angles are 45/);
 await btn(p,'height','12').click();await btn(p,'language','bi').click();
 assert.match(await result.innerText(),/two quotients differ/);await btn(p,'module','1').click();
 await btn(p,'linked').click();const n=p.locator('input[type=number][data-lab-control="phi"]');await n.fill('57');await n.press('Tab');
 await btn(p,'reveal','total').click();await btn(p,'reveal','check').click();assert.match(await p.locator('[data-complement="total"]').innerText(),/89°/);
 assert.match(await p.locator('[data-complement="check"]').innerText(),/not complementary/);
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
 if(process.env.MLH_EVIDENCE_DIR){await fs.mkdir(process.env.MLH_EVIDENCE_DIR,{recursive:true});await p.screenshot({path:process.env.MLH_EVIDENCE_DIR+'/complements-'+p.viewportSize().width+'.png',fullPage:true});}
 await checkChapterPapers(p,root);
}
(async()=>{for(const [engine,width,height] of [[chromium,390,844],[webkit,768,1024],[webkit,1024,768],[chromium,1440,900]]){
 const b=await engine.launch(engine===chromium?{channel:'chrome'}:{});try{
 const p=await b.newPage({viewport:{width,height}}),errors=[];p.on('pageerror',e=>errors.push(e.message));await run(p);assert.deepEqual(errors,[]);
 console.log(width+' × '+height+' passed: same-side ratios, reciprocal tangent, counterexample, school past papers.');
 }finally{await b.close();}
}})().catch(e=>{console.error(e);process.exitCode=1;});
