const checkChapterPapers=require('./check-chapter-papers.cjs');
const assert = require('node:assert/strict');
const {chromium, webkit} = require('playwright');
const base = process.env.MLH_PREVIEW_URL || 'http://127.0.0.1:4263';
const paths = ['3.1-percentage-changes','3.2-growth-decay','3.3-simple-interest','3.4-compound-interest'];
const lang = (page,value) => page.locator('[data-lab-action="language"][data-value="'+value+'"]');
async function simpleInterest(page) {
  await page.goto(base+'/labs/s3/chapter-03/3.3-simple-interest/');
  await lang(page,'en').click();
  const act=(key,value)=>page.locator('[data-lab-action="'+key+'"]'+(value===undefined?'':'[data-value="'+value+'"]'));
  const marker=()=>page.locator('[data-lab-point="months"]');
  await page.locator('[data-object="current"]').dragTo(page.locator('[data-receiver="interest-slot"]'));
  await act('reveal','basis').click();
  assert.match(await page.locator('[data-simple="basis"]').innerText(),/63.00[\s\S]*60.00/);
  await marker().press('ArrowLeft');
  assert.equal(await marker().getAttribute('aria-valuenow'),'23');
  await act('undo').click();
  assert.equal(await marker().getAttribute('aria-valuenow'),'24');
  await act('module','1').click();
  assert.equal(await page.locator('[data-simple]').count(),0);
  await page.locator('[data-object="matured"]').dragTo(page.locator('[data-receiver="new-principal"]'));
  await act('reveal','second').click();
  assert.match(await page.locator('[data-simple="second"]').innerText(),/1,080.00[\s\S]*54.00[\s\S]*1,134.00/);
  await act('teacher').click();
  assert.equal(await page.locator('[data-lab-point="secondMonths"]').count(),1);
  await act('reset').click();
  assert.equal(await page.locator('[data-simple]').count(),0);
}
async function lessons(page) {
  for (const path of paths) {
    await page.goto(base+'/forms/s3.html#ch-3');
    await page.locator('.section-live[href$="'+path+'/"]').click();
    assert.equal(new URL(page.url()).pathname,'/labs/s3/chapter-03/'+path+'/');
    assert.match(await page.locator('h1').innerText(),new RegExp(path.slice(0,3).replace('.','\\.')));
    assert.equal(await page.locator('.chapter-nav a').count(),5);
    await lang(page,'en').click();
    const stage = page.locator('#lab-model');
    assert.ok((await stage.innerText()).trim());
    assert.ok(await stage.locator('svg').count());
    assert.ok(await stage.locator('[data-lab-point], [data-object], [draggable="true"], [data-lab-drag]').count());
    await page.locator('[data-lab-action="practice-open"]').click();
    assert.ok((await page.locator('#practice > p').first().textContent()).trim());
    for (const locale of ['zh','bi']) {
      await lang(page,locale).click();
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    }
  }
}
(async () => {
  for(const [engine,width,height] of [[chromium,390,844],[webkit,768,1024],[webkit,1024,768],[chromium,1440,900]]) {
    const browser = await engine.launch(engine===chromium?{channel:'chrome'}:{});
    try {
      const page = await browser.newPage({viewport:{width,height}});
      const errors=[];
      page.on('pageerror',error=>errors.push(error.message));
      page.on('response',response=>{if(response.status()>=400)errors.push(response.url());});
      await checkChapterPapers(page,base+'/labs/s3/chapter-03/');
      if(!process.argv.includes('--review-only') && !process.argv.includes('--mock-only')) {
        await simpleInterest(page);
        if(!process.argv.includes('--interest-only')) await lessons(page);
      }
      assert.deepEqual(errors,[]);
      console.log(width+' × '+height+' '+engine.name()+': school past papers and preserved bilingual draft.');
    } finally { await browser.close(); }
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
