const assert=require('node:assert/strict'),fs=require('node:fs/promises');
const {chromium,webkit}=require('playwright');
const site=process.env.MLH_PREVIEW_URL||'http://127.0.0.1:4263',root=site+'/labs/s3/chapter-05/';
const slugs=['5.1-quadrilateral-basics','5.2-parallelogram-properties','5.3-parallelogram-conditions','5.4-rhombuses-rectangles-squares','5.5-parallelogram-proofs','5.6-midpoint-intercept-theorems'];
const act=(p,k,id)=>p.locator('[data-lab-action="'+k+'"]'+(id===undefined?'':'[data-value="'+id+'"]'));
const ctrl=(p,k)=>p.locator('select[data-lab-control="'+k+'"]');
const num=(p,k)=>p.locator('input[type=number][data-lab-control="'+k+'"]');
const review=(p,k)=>p.locator('[data-review-action="'+k+'"]');
async function set(p,k,val){await num(p,k).fill(String(val));await num(p,k).press('Tab');}
async function readMock(p){
 await p.goto(root+'review/');await act(p,'language','en').click();await review(p,'mock-start').click();
 for(let i=0;i<6;i++){
  assert.equal(await p.locator('.review-mock-position').innerText(),(i+1)+' / 6');
  const box=p.locator('.review-mock-question'),labels=await box.locator('svg text').allTextContents();
  const prompt=await box.innerText(),inputs=p.locator('[data-review-mock-input]');
  let response;
  if(i===0)response=[labels[2]+labels[1],labels[3]+labels[1]+','+labels[2]+labels[0]];
  if(i===1){const m=prompt.match(/PT = ([\d.]+) cm and QS = ([\d.]+) cm/);response=[2*m[1],m[2]/2];}
  if(i===2){const m=prompt.match(/AB = (\d+) cm\s+DC = (\d+) cm/);response=[m[1]-m[2],m[1]];}
  if(i===3){const m=prompt.match(/diagonals of ([\d.]+) cm and ([\d.]+) cm/);response=[4*Math.hypot(m[1]/2,m[2]/2)];}
  if(i===4){const m=prompt.match(/KL = (\d+) cm and LX = NY = (\d+) cm/);response=[m[1]-m[2],'YM'];}
  if(i===5){const m=prompt.match(/RV = ([\d.]+) cm and ST = ([\d.]+) cm/);response=[2*m[1],m[2]/2];}
  for(let j=0;j<response.length;j++)await inputs.nth(j).fill(String(response[j]));
  await review(p,'mock-submit').click();
 }
 assert.match(await p.locator('.review-panel').innerText(),/Correct:\s*6 \/ 6/);
}
async function paths(p){
 for(const slug of slugs){
  await p.goto(site+'/forms/s3.html');
  await p.locator('.knowledge-link[href$="'+slug+'/"]').click();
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
   await paths(p);await proof(p);await readMock(p);assert.deepEqual(errors,[]);
   console.log(width+' × '+height+' passed: six direct entries, two proofs, midpoint and intercepts, six mock submissions.');
  }finally{await browser.close();}
 }
})().catch(err=>{console.error(err);process.exitCode=1;});
