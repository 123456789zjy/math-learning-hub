// NODE_PATH pointing to Playwright, MLH_PREVIEW_URL to a running local review server.
// MLH_FULL_LIBRARY=1 runs each entry, otherwise test the first and last lesson and review per grade.
const {chromium, webkit} = require('playwright');
const assert = require('node:assert/strict');
const origin = process.env.MLH_PREVIEW_URL || 'http://127.0.0.1:4278';
const full = process.env.MLH_FULL_LIBRARY === '1';

async function audit(engine, width, height, lang, all) {
  const launch = engine === chromium ? {channel:'chrome'} : {};
  const browser = await engine.launch(launch);
  const errors = [], routes = [];
  const context=await browser.newContext({viewport:{width,height},hasTouch:width < 1400});
  await context.addInitScript(code => localStorage.setItem('mathLabLanguage',code), lang);
  function watch(page) {
    page.setDefaultTimeout(4500);
    page.on('pageerror',error=>errors.push(page.url()+' '+error.message));
  }
  async function fits(page) {
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth <= innerWidth + 1),page.url());
  }
  try {
    const page=await context.newPage();
    watch(page);
    await page.goto(origin+'/');
    const search=page.locator('#global-search');
    for (const [term,part] of [['S5 29.2','s5/chapter-29/29.2'],['平行線','s1/chapter-11/11.2'],['S1 prime','s1/chapter-01/1.2']]) {
      await search.fill(term);
      await page.locator('#results a[href*="'+part+'"]').first().waitFor();
      await fits(page);
    }
    await search.fill('unmatched-zz');
    assert.equal(await page.locator('#results a').count(),0);
    await page.locator('#clear').click();
    await page.locator('#unit-1 .section-live').first().click();
    await page.locator('.grade-back').click();
    await page.locator('#recent summary').click();
    assert.match(await page.locator('.history a').first().getAttribute('href'),/1\.1-divisibility/);
    for (let grade=1;grade<=6;grade++) {
      await page.locator('.grades a').nth(grade-1).click();
      await page.waitForURL('**/forms/s'+grade+'.html');
      const chapters=page.locator('.chapters a');
      if(width<=670) await page.locator('.directory select').selectOption({index:1});
      else await chapters.nth(1).click();
      await page.locator('.chapter-card').nth(1).waitFor({state:'visible'});
      await fits(page);
      const links=await page.locator('.chapter-card a').evaluateAll(nodes=>nodes.map(a=>({
        href:a.href, title:a.textContent, chapter:a.closest('article').id.slice(5)
      })));
      for (const link of links) {
        assert.doesNotMatch(link.title,/undefined|null/);
        if(all || link===links[0] || link===links.at(-2) || link===links.at(-1))routes.push({...link,grade});
      }
    }
    const seen = new Set(routes.map(r=>r.href));
    assert.equal(seen.size,all?328:18);
    const queue=routes.slice();
    const worker=async()=>{
      const p=await context.newPage();
      watch(p);
      while(queue.length){
        const {href,grade,chapter}=queue.shift();
        await p.goto(href);
        const review=href.endsWith('/review/');
        const back=await p.locator('.grade-back').getAttribute('href');
        assert.ok(back.endsWith('forms/s'+grade+'.html#ch-'+chapter), href+' -> '+back);
        assert.equal(await p.locator('.lab-title').count(),1,href);
        const open=p.locator('[data-board=present]');
        assert.equal(await open.count(),review?0:1,href);
        await fits(p);
        if(review) continue;
        await open.click();
        await p.locator('[data-board=freeze]').click();
        await p.waitForFunction(()=>document.querySelector('.board-copy')?.shadowRoot?.lastElementChild?.clientHeight>0,null,{timeout:3500});
        await fits(p);
        await open.click();
        await p.locator('.board-tools').waitFor({state:'detached'});
      }
      await p.close();
    };
    await Promise.all(Array.from({length:all?4:1},worker));
    assert.deepEqual(errors,[]);
    console.log(engine.name(),width,lang,routes.length,'routes including reviews',routes.filter(r=>r.href.endsWith('/review/')).length,'OK');
  }finally { await browser.close(); }
}
(async()=>{
  await audit(webkit,768,1024,'en',false);
  await audit(chromium,390,844,'both',false);
  await audit(chromium,1024,768,'zh',full);
})().catch(error=>{console.error(error);process.exitCode=1;});
