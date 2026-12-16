const checkChapterPapers=require('./check-chapter-papers.cjs');
const assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright');
const site=process.env.MLH_PREVIEW_URL||'http://127.0.0.1:4263';
const route=site+'/labs/s3/chapter-02/';
const button=(page,key,val)=>page.locator('[data-lab-action="'+key+'"]'+(val===undefined?'':'[data-value="'+val+'"]'));
const fs=require('node:fs/promises');
const evidence=process.env.MLH_EVIDENCE_DIR;
const paths=['2.1-positive-indices','2.2-zero-negative-indices','2.3-scientific-notation','2.4-numeral-systems','2.5-base-conversion'];
async function chapterEntries(page){
  for(const path of paths){
    await page.goto(site+'/forms/s3.html#ch-2');
    await page.locator('.section-live[href$="'+path+'/"]').click();
    assert.equal(new URL(page.url()).pathname,'/labs/s3/chapter-02/'+path+'/');
    assert.ok((await page.locator('h1').textContent()).includes(path.slice(0,3)));
    assert.equal(await page.locator('.chapter-nav a').count(),6);
    const reveals=page.locator('#lab-model [data-lab-action="reveal"]');
    assert.ok(await reveals.count());
    assert.equal(await page.locator('#lab-model [data-lab-result]:visible').count(),0);
    await button(page,'practice-open').click();
    assert.ok((await page.locator('#practice > p').first().textContent()).trim());
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  }
  await page.goto(site+'/labs/s1/chapter-13/13.1-significant-figures/');
  assert.ok((await page.locator('#lab-model').textContent()).includes('0.07050')||await page.locator('#lab-model [data-lab-control]').count());
}

async function scientific(page){
  await page.goto(route+'2.3-scientific-notation/');
  await button(page,'language','en').click();
  assert.equal(await page.locator('[data-science]').count(),0);
  let slider=page.getByRole('slider',{name:'Decimal point position'});
  assert.equal(await slider.count(),1);
  const box=await slider.boundingBox();
  const view=await page.locator('#lab-model svg').boundingBox();
  const initial=Number(await slider.getAttribute('aria-valuenow'));
  const count=Number(await slider.getAttribute('aria-valuemax'));
  await page.mouse.move(box.x+box.width/2,box.y+box.height/2);
  await page.mouse.down();
  await page.mouse.move(box.x+box.width/2+view.width*394/450/count*5,box.y+box.height/2,{steps:16});
  await page.mouse.up();
  assert.equal(Number(await slider.getAttribute('aria-valuenow')),initial+5);
  await button(page,'reveal','value').click();
  await button(page,'reveal','standard').click();
  assert.match(await page.locator('[data-science="value"]').textContent(),/agrees/);
  await slider.press('ArrowRight');
  assert.match(await page.locator('[data-science="standard"]').textContent(),/outside/);
  await page.locator('select[data-lab-control="mode"]').selectOption('free');
  const exp=page.locator('input[type=number][data-lab-control="exponent"]');
  await exp.fill('-5');
  await exp.press('Tab');
  assert.match(await page.locator('[data-science="value"]').textContent(),/changed/);
  await button(page,'undo').click();
  assert.match(await page.locator('[data-science="value"]').textContent(),/agrees/);
  await page.locator('select[data-lab-control="preset"]').selectOption('999.6');
  await button(page,'reveal','round').click();
  assert.match(await page.locator('[data-science="round"]').textContent(),/1.00 × 103/);
  const raw=page.locator('[data-lab-control="raw"]');
  await raw.fill('-0.004');
  await button(page,'reveal','standard').click();
  assert.match(await page.locator('[data-science="standard"]').textContent(),/−4 × 10−3/);
  await button(page,'practice-open').click();
  await page.locator('#practice [data-upper-answer]').first().fill('0.103');
  await button(page,'language','bi').click();
  assert.equal(await page.locator('#practice [data-upper-answer]').first().inputValue(),'0.103');
  assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  if(evidence)await page.screenshot({path:evidence+'/scientific-'+page.viewportSize().width+'.png'});
}
(async()=>{
  if(evidence)await fs.mkdir(evidence,{recursive:true});
  for(const [kind,width,height] of [[chromium,390,844],[webkit,768,1024],[webkit,1024,768],[chromium,1440,900]]){
    const browser=await kind.launch(kind===chromium?{channel:'chrome'}:{});
    try{
      const page=await browser.newPage({viewport:{width,height}});
      const errors=[];page.on('pageerror',err=>errors.push(err.message));
      page.on('response',resp=>{if(resp.status()>=400)errors.push(resp.status()+' '+resp.url());});
      await chapterEntries(page);await scientific(page);await checkChapterPapers(page,route);
      assert.deepEqual(errors,[]);console.log(width+' × '+height+' — decimal drag, carry, draft preservation and school past papers passed.');
    }finally{await browser.close();}
  }
})().catch(err=>{console.error(err);process.exitCode=1;});
