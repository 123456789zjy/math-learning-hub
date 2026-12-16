const checkChapterPapers=require('./check-chapter-papers.cjs');
const assert=require('node:assert/strict'),fs=require('node:fs/promises');
const {chromium,webkit}=require('playwright');
const site=process.env.MLH_PREVIEW_URL||'http://127.0.0.1:4263',root=site+'/labs/s3/chapter-05/';
const slugs=['5.1-quadrilateral-basics','5.2-parallelogram-properties','5.3-parallelogram-conditions','5.4-rhombuses-rectangles-squares','5.5-parallelogram-proofs','5.6-midpoint-intercept-theorems'];
const act=(p,k,id)=>p.locator('[data-lab-action="'+k+'"]'+(id===undefined?'':'[data-value="'+id+'"]'));
const ctrl=(p,k)=>p.locator('select[data-lab-control="'+k+'"]');
const num=(p,k)=>p.locator('input[type=number][data-lab-control="'+k+'"]');
async function set(p,k,val){await num(p,k).fill(String(val));await num(p,k).press('Tab');}
async function paths(p){
 for(const slug of slugs){
  await p.goto(site+'/forms/s3.html#ch-5');
  await p.locator('.section-live[href$="'+slug+'/"]').click();
  assert.equal(await p.locator('.chapter-nav a').count(),7);
  assert.equal(await p.locator('#lab-model [data-lab-result]:visible').count(),0);
  assert.ok(await p.locator('#lab-model svg').count());
  await act(p,'practice-open').click();
  await act(p,'language','bi').click();
  assert.ok(await p.locator('#practice svg').count(),slug+' needs a geometry figure');
  assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),slug+' bilingual overflow');
 }
}
async function proof(p){
 await p.goto(root+slugs[4]);await act(p,'language','en').click();
 for(const [claim,reason] of [['parallel','collinear'],['rest','subtract'],['quad','pair'],['side','property'],['goal','property']]){
  await ctrl(p,'statement').selectOption(claim);await ctrl(p,'reason').selectOption(reason);await act(p,'prove').click();
 }
 assert.equal(await p.locator('#lab-model ol li').count(),5);
 await act(p,'linked').click();assert.equal(await p.locator('#lab-model ol li').count(),1);
 const f=p.locator('[data-lab-point="F"]'),svg=p.locator('#lab-model svg');
 await f.scrollIntoViewIfNeeded();
 const point=await f.boundingBox(),view=await svg.boundingBox();
 await p.mouse.move(point.x+point.width/2,point.y+point.height/2);await p.mouse.down();
 await p.mouse.move(point.x+point.width/2-view.width*108/450,point.y+point.height/2,{steps:12});await p.mouse.up();
 await act(p,'reveal','measure').click();
 assert.match(await p.locator('[data-proof="measure"]').innerText(),/5\.657/);
 await act(p,'undo').click();assert.match(await p.locator('[data-proof="measure"]').innerText(),/BF ≈ 4/);
 await p.goto(root+slugs[5]);await act(p,'language','en').click();
 await set(p,'m',50);await act(p,'parallel').click();await act(p,'reveal','theorem').click();
 assert.match(await p.locator('[data-proof="theorem"]').innerText(),/bisects AC/);
 await act(p,'module','1').click();await set(p,'height',3);
 await act(p,'reveal','left').click();await act(p,'reveal','right').click();await act(p,'reveal','rule').click();
 assert.match(await p.locator('[data-proof="left"]').innerText(),/AB ≈ 3.*BC ≈ 3/);
 assert.match(await p.locator('[data-proof="right"]').innerText(),/DE ≈ 5.*EF ≈ 5/);
 await set(p,'height',2);assert.match(await p.locator('[data-proof="rule"]').innerText(),/does not hold/);
 await act(p,'language','bi').click();
 if(process.env.MLH_EVIDENCE_DIR){await fs.mkdir(process.env.MLH_EVIDENCE_DIR,{recursive:true});await p.screenshot({path:process.env.MLH_EVIDENCE_DIR+'/rails-'+p.viewportSize().width+'.png'});}
}
(async()=>{
 for(const [engine,width,height] of [[chromium,390,844],[webkit,768,1024],[webkit,1024,768],[chromium,1440,900]]){
  const browser=await engine.launch(engine===chromium?{channel:'chrome'}:{});
  try{
   const p=await browser.newPage({viewport:{width,height}}),errors=[];
   p.on('pageerror',err=>errors.push(err.message));
   await paths(p);await proof(p);await checkChapterPapers(p,root);assert.deepEqual(errors,[]);
   console.log(width+' × '+height+' passed: six direct entries, two proofs, midpoint and intercepts, school past papers.');
  }finally{await browser.close();}
 }
})().catch(err=>{console.error(err);process.exitCode=1;});
