// WebKit native menus can render below their CSS min-height. Check the actual
// visible controls and allow an enlarged transparent hit area on a number card.
const {webkit} = require('playwright');
const assert = require('node:assert/strict');
const {readdirSync} = require('node:fs');
const {join} = require('node:path');
const origin = process.env.MLH_PREVIEW_URL || 'http://127.0.0.1:4278';

async function run() {
  const browser = await webkit.launch();
  try {
    for (const [width,height,language] of [[390,844,'both'],[768,1024,'en'],[1024,768,'zh']]) {
      const page = await browser.newPage({viewport:{width,height},hasTouch:true});
      await page.addInitScript(lang => localStorage.setItem('mathLabLanguage',lang), language);
      const errors = [];
      page.on('pageerror',e => errors.push(e.message));
      let total=0;
      for (let chapter=1; chapter<=4; chapter++) {
        const root = 'labs/s1/chapter-0' + chapter;
        const lessons = readdirSync(join(__dirname,'..',root)).filter(s => /^\d+\./.test(s));
        for (const slug of lessons) {
          await page.goto(origin + '/' + root + '/' + slug + '/');
          await page.evaluate(() => document.fonts.ready);
          for (const projection of [false,true]) {
            if (projection) await page.locator('[data-board="present"]').click();
            const {heights,overflow} = await page.evaluate(() => ({
              heights:[...document.querySelectorAll('#foundation-lessons select')].map(x=>x.offsetHeight).filter(Boolean),
              overflow:document.documentElement.scrollWidth - innerWidth
            }));
            assert(overflow <= 1, slug+' horizontal overflow '+overflow);
            assert(heights.every(h=>h>=44), slug+' rendered select heights '+heights);
            total+=heights.length;
          }
        }
      }
      assert.deepEqual(errors,[]);
      assert(total>0);
      console.log('WebKit',width,language,total,'native menus reached 44 px');
      await page.close();
    }
  } finally { await browser.close(); }
}
run().catch(e=>{ console.error(e);process.exitCode=1; });
