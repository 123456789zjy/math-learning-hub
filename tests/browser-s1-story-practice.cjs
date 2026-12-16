'use strict';
const {chromium, webkit} = require('playwright');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {practice,levels} = require('../labs/s1/chapter-07/7.2-applications-of-linear-equations/practice.js');
const preview = process.env.MLH_PREVIEW_URL || 'http://127.0.0.1:4278';
const dir = process.env.MATH_HUB_SCREENSHOTS;
const samples = [];
if (dir) fs.mkdirSync(dir,{recursive:true});

function seeded(seed) {
  return () => (seed = Math.imul(seed,1664525) + 1013904223 >>> 0) / 2 ** 32;
}
async function exercise(p, browser, width) {
  const errors = [];
  p.on('pageerror',e => errors.push(e.message));
  p.setDefaultTimeout(4500);
  const mobile = width < 1400;
  const press = locator => mobile ? locator.tap() : locator.click();
  const act = (key,id) => press(p.locator('[data-lab-action="' + key + '"]' + (id == null ? '' : '[data-value="' + id + '"]')).first());
  const area = p.locator('#practice');
  const piece = id => area.locator('[data-piece="' + id + '"]');
  const choose = id => press(piece(id));
  const text = () => area.locator('[data-practice-score]').innerText();
  const capture = async name => {
    assert.ok(await area.evaluate(el => el.scrollWidth <= el.clientWidth + 1), 'practice overflow ' + width + ' ' + name);
    if (dir) await area.screenshot({path:dir + '/' + browser + '-' + width + '-' + name + '.png'});
  };
  const drag = async (id,to,cancel) => {
    const source = piece(id), dest = piece(to);
    await source.evaluate(el => el.scrollIntoView({block:'center'}));
    const a = await source.boundingBox(), b = await dest.boundingBox();
    await p.mouse.move(a.x+a.width/2,a.y+a.height/2);
    await p.mouse.down();
    await p.mouse.move(b.x+b.width/2,b.y+b.height/2,{steps:5});
    assert.equal(await p.locator('.drag-ghost').count(),1);
    if (cancel==='Escape') await p.keyboard.press('Escape');
    if (cancel==='language') await p.locator('[data-lab-action="language"][data-value="zh"]').press('Enter');
    await p.mouse.up();
    assert.equal(await p.locator('.drag-ghost').count(),0);
  };
  await p.goto(preview+'/labs/s1/chapter-07/7.2-applications-of-linear-equations/');
  await p.evaluate(() => document.fonts.ready);
  await act('language','bi');
  await act('practice-open');
  await act('submit');
  assert.ok(await area.locator('[data-practice-message]').innerText());
  assert.match(await text(), /0 \/ 0/);
  let attempts = 0;
  for (let level=0; level<3; level++) {
    const seen = new Set();
    for (let s=0; seen.size<levels[level].length && s<100; s++) {
      const seed = 720000 + s * 785683;
      const q = practice(seeded(seed),level);
      if (seen.has(q.kind)) continue;
      seen.add(q.kind);
      await p.evaluate(seed => {
        Math.random = () => (seed = Math.imul(seed,1664525) + 1013904223 >>> 0) / 2 ** 32;
      },seed);
      await act('level', level);
      assert.equal(await area.locator('[data-story-kind]').getAttribute('data-story-kind'),q.kind);
      assert.ok((await area.innerText()).includes(q.prompt[0]));
      assert.equal(await area.locator('.story72-work').count(),0);
      await act('hint');
      assert.ok((await area.locator('[data-practice-hint]').innerText()).includes(q.hint[0]));
      const input = area.locator('#upper-answer');
      if (q.kind==='unit') {
        await act('option',q.options.findIndex(opt=>!q.grade(opt)));
      } else if (q.kind==='possible') {
        await area.locator('[data-field="0"]').fill('3/2');
        await press(area.locator('[data-field="1"][value="yes"]'));
      } else if (q.kind==='model') {
        await capture('model-empty');
        const before=await text();
        await choose('sign');
        await act('submit');
        assert.equal(await text(),before);
        assert.ok(await area.locator('[data-practice-message]').innerText());
        await choose('sign');
        await choose('A');
        await drag('ax','slot0','Escape');
        assert.equal(await piece('slot0').innerText(),'□');
        await drag('ax','slot0','language');
        assert.equal(await piece('slot0').innerText(),'□');
        await act('language','bi');
        await drag('ax','slot0');
        assert.match(await piece('slot0').innerText(),/x/);
        await choose('undo');
        assert.equal(await piece('slot0').innerText(),'□');
        await choose('redo');
        assert.match(await piece('slot0').innerText(),/x/);
        await choose('count'); await choose('slot1');
        await choose('total'); await choose('slot2');
      } else await input.fill('99');
      await act('submit');
      attempts++;
      const failure = area.locator('.upper-incorrect');
      assert.ok((await failure.innerText()).length>30,q.kind);
      if (q.kind==='receipt') assert.match(await failure.innerText(),new RegExp('−' + (99-q.givens.n)));
      if (q.kind==='model') assert.match(await failure.innerText(),/same|cost/);
      await capture(q.kind+'-diagnosis');
      const before = [await area.innerText(),await text()];
      await act('language','zh'); await act('language','en'); await act('language','bi');
      assert.deepEqual([await area.innerText(),await text()],before);
      assert.equal(await area.locator('.story72-work').count(),0);
      await act('solution'); assert.equal(await area.locator('.story72-work').count(),1);
      await act('solution'); await act('retry');
      if (q.kind==='unit') {
        await act('option',q.options.findIndex(q.grade));
      } else if (q.kind==='possible') {
        await area.locator('[data-field="0"]').fill(q.answer[0]);
        await press(area.locator('[data-field="1"][value="'+q.answer[1]+'"]'));
      } else if (q.kind==='model') {
        assert.match(await piece('slot0').innerText(),/x/);
        await choose('clear');
        assert.equal(await piece('slot0').innerText(),'□');
        await choose('B');
        await choose('sign');
        await choose('reverse');
        await choose('total'); await choose('slot0');
        await piece('ac').press('Space'); await piece('slot1').press('Enter');
        await drag('bx','slot2');
        await act('language','en'); await act('language','bi');
        assert.equal(await piece('B').getAttribute('aria-pressed'),'true');
        await capture('model-swapped');
      } else {
        assert.equal(await input.inputValue(),'99');
        await input.fill(q.answer);
      }
      await act('submit');
      assert.equal(await area.locator('.upper-correct').count(),1,q.kind);
      assert.ok((await text()).endsWith('0 / ' + attempts));
      const solution = await area.locator('.story72-work').innerText();
      assert.doesNotMatch(solution,/undefined|NaN|\+\s*−/);
      if (q.kind==='model') assert.match(solution,/counts B/);
      if (browser==='chrome' && !mobile) samples.push({seed,kind:q.kind,prompt:q.prompt,solution});
      await capture(q.kind+'-solved');
    }
    assert.equal(seen.size,levels[level].length);
  }
  assert.deepEqual(errors,[]);
  console.log(browser,width,attempts,'stories + retries, solutions and bilingual retention');
}

(async () => {
  for (const name of ['chrome','webkit']) {
    const browser = name==='chrome' ? await chromium.launch({channel:'chrome'}) : await webkit.launch();
    try {
      console.log(name,browser.version());
      for (const [width,height] of [[1440,900],[390,844],[1024,768],[768,1024]]) {
        const page = await browser.newPage({viewport:{width,height},hasTouch:width<1400});
        await exercise(page,name,width);
        await page.close();
      }
      if (dir && samples.length) fs.writeFileSync(dir+'/browser-samples.json',JSON.stringify(samples,null,2));
    } finally { await browser.close(); }
  }
})().catch(e=>{console.error(e); process.exitCode=1;});
