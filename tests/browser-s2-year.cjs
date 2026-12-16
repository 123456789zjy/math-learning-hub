const assert = require('node:assert/strict');
const {browser} = require('./browser-s1-upper.cjs');

async function main() {
  const page = await browser();
  let sections = 0, modules = 0, reviews = 0;
  try {
    await page.navigate('/forms/s2.html', 'document.querySelectorAll(".chapter-card").length === 13');
    const routes = await page.evalJS('Array.from(document.querySelectorAll(".chapter-list a[href]"), a => new URL(a.href).pathname)');
    for (const route of routes) {
      if (route.endsWith('/review/')) {
        await page.navigate(route);
        await page.wait('!!document.querySelector("[data-review-action=tools-toggle]")');
        await page.review('tab-past');
        await page.wait('document.querySelector(".review-record img")?.naturalWidth>0');
        assert.match(await page.evalJS('document.querySelector(".review-difficulty").dataset.difficulty'),/^[1-5]$/,route);
        await page.review('tools-toggle');
        assert.equal(await page.evalJS('document.querySelectorAll("[data-review-action*=mock]").length'),0,route);
        reviews++;
        continue;
      }
      if (route.includes('8.2-solving')) {
        await page.navigate(route,'!!document.querySelector("#meaningLine svg, #meaningLine path, #meaningLine line")');
        sections++;
        continue;
      }
      for (const [width,height,lang] of [[1280,800,'zh'],[1024,768,'en'],[390,844,'bi']]) {
        await page.size(width,height,width===390);
        await page.navigate(route);
        await page.action('language',lang);
        const count = await page.evalJS('document.querySelectorAll(".module-tabs button").length');
        assert.ok(count>0,route);
        for (let i=0; i<count; i++) {
          await page.action('module',i);
          assert.ok(await page.evalJS('document.documentElement.scrollWidth <= innerWidth + 1'),route+' overflow at '+width);
          await page.action('reset');
        }
        if(width===1280) modules+=count;
        await page.action('practice-open');
        for(let level=0;level<3;level++) {
          await page.action('level',level);
          await page.action('new');
          assert.ok(await page.evalJS('!!document.querySelector("#practice input, #practice [data-lab-action=option]")'),route);
        }
      }
      sections++;
    }
    assert.equal(sections,45);
    assert.equal(reviews,13);
    assert.deepEqual(page.errors,[]);
    console.log({sections,modules,reviews});
  } finally {await page.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
