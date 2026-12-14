// P51f.1 and P51h.1. Use a local review server and Playwright.
const assert = require('node:assert/strict');
const { chromium, webkit } = require('playwright');
const origin = process.env.MLH_PREVIEW_URL || 'http://127.0.0.1:4278';
const slug = '/labs/s1/chapter-05/5.1-polygons-and-areas/';

async function verify(browser, width, height) {
  const page = await browser.newPage({viewport:{width,height},hasTouch:width < 1400});
  const errors = [];
  page.setDefaultTimeout(4000);
  page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => {
    let seed=1451;
    Math.random=()=> (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32;
  });
  const el = selector => page.locator('css:light='+selector);
  const act = async (...keys) => {
    for (const k of keys) await el('[data-do="'+k+'"]').click();
  };
  const set = kind => el('[data-key=kind]').selectOption(kind);
  const gap = i => el('[data-fill="'+i+'"]');
  const output = () => el('.work > output').innerText();
  const equation = async expected => {
    const text = await output();
    assert(text.replace(/\s/g,'').includes(expected+'cm²'), text);
  };
  const noSuccess = async () => assert.doesNotMatch(await output(),/正確|\bcorrect\b|24\s*cm²/i);
  const size = locator => locator.evaluate(e=>e.getBoundingClientRect().height);
  const svg = el('.work > svg');
  const select = async i => {
    const button=gap(i);
    await button.focus();
    await page.keyboard.press('Enter');
    assert.equal(await button.getAttribute('aria-pressed'),'true');
  };
  try {
    await page.goto(origin+slug);
    await page.evaluate(()=>document.fonts.ready);
    await act('zh','tab3');
    await set('T');
    assert.equal(await el('[data-fill]').count(),0);
    assert.doesNotMatch(await output(),/cm²/);
    // A direct demonstration is possible without asking the class to try first.
    await act('reveal');
    assert.equal(await el('[data-demo-fill]').count(),2);
    assert.match(await output(),/示範/);
    await equation('32−4−4=24');
    await act('reveal','completion','minus');
    await noSuccess();
    await select(0);
    await act('minus');
    await equation('32−4=28');
    assert.match(await output(),/另一個缺口/);
    await noSuccess();
    assert.equal(await gap(1).getAttribute('aria-pressed'),'false');
    assert.ok(await gap(1).getAttribute('stroke-dasharray'));
    await act('reveal');
    await equation('32−4−4=24');
    assert.match(await output(),/示範/);
    assert.equal(await el('[data-demo-fill]').count(),2);
    await act('en','reveal');
    assert.equal(await el('[data-demo-fill]').count(),0);
    assert.equal(await gap(0).getAttribute('aria-pressed'),'true');
    await equation('32−4=28');
    await noSuccess();
    await gap(1).click();
    await equation('32−4−4=24');
    assert.match(await output(),/Correct/);
    await act('bi','plus');
    await equation('32+4+4=40');
    assert.match(await output(),/外框.*rectangle/i);
    await noSuccess();
    await act('minus');
    await gap(0).click();
    await equation('32−4=28');
    await noSuccess();
    await select(0);
    await equation('32−4−4=24');
    await el('[data-key=b]').fill('9');
    await noSuccess();
    await el('[data-key=b]').fill('8');
    for (const [kind,count,result] of [['roof',2,'32−4−4=24'],['L',1,'32−12=20']]) {
      await set(kind);
      await noSuccess();
      if (!await gap(0).isVisible()) await act('completion');
      for (let i=0;i<count;i++) await select(i);
      await act('minus');
      await equation(result);
      assert.match(await output(),/正確.*Correct/i);
      await act('guides');
      assert.equal(await el('[data-fit-size]').count(),count);
      assert.equal(await el('[data-fit-corner]').count(),kind==='roof'?2:0);
      for(let i=0;i<count;i++) {
        assert.equal(await el('[data-fit-size="'+i+'"] .math').textContent(),
          kind==='roof'?'4 × 2 ÷ 2 = 4 cm²':'6 × 2 = 12 cm²');
      }
      await act('guides');
    }
    await set('roof');
    await el('[data-key=b]').fill('4');await el('[data-key=h]').fill('3');
    await act('gap1','guides');
    assert.equal(await gap(1).getAttribute('aria-pressed'),'true');
    assert.equal(await gap(0).getAttribute('aria-pressed'),'false');
    assert.equal(await el('[data-fit-size="1"] .math').textContent(),'2 × 2 ÷ 2 = 2 cm²');
    for (const button of await el('.fit-options button').all()) {
      const {width,height}=await button.boundingBox();
      assert(width>=44 && height>=44);
    }
    await act('gap0','gap1','minus');
    assert.equal(await el('[data-fit-size]').count(),1);
    await equation('12−2=10');
    await act('zoomIn');
    const box=await svg.boundingBox();
    for(let i=0;i<2;i++){
      const b=await gap(i).boundingBox();
      assert(b.x>=box.x&&b.x+b.width<=box.x+box.width&&b.y>=box.y&&b.y+b.height<=box.y+box.height);
    }
    await act('reset');
    assert.equal(await el('[data-fill],[data-demo-fill]').count(),0);
    assert.doesNotMatch(await output(),/cm²/);

    // Application has a numeric trapezium item. Read the three visible lengths.
    const practiceSvg = el('#response .assessment-views svg');
    const labels = () => practiceSvg.locator('text').allTextContents();
    const answer = el('[data-assess-answer]');
    const value = key => el('[data-assess-'+key+']');
    const feedback = el('#response output');
    await act('zh','tab5');
    await el('[data-assess-level=application]').click();
    await page.evaluate(()=>window.scrollTo(0,0));
    assert.equal(await size(svg),0);
    assert(await size(practiceSvg)>0);
    for (const node of [el('[data-assess-level=application]'),el('#response h3'),practiceSvg]) {
      const box=await node.boundingBox();
      assert(box && box.y>=0 && box.y+box.height<=height+1,'practice first viewport '+JSON.stringify(box));
    }
    const measurements=await labels();
    assert.equal(measurements.length,3);
    const [bottom,top,altitude] = measurements.map(n=>parseFloat(n));
    const result = String((bottom+top)*altitude/2);
    await answer.fill(result);
    await act('en','tab3');
    assert(await size(svg)>0);
    await act('completion');
    await select(0);
    await act('tab5');
    assert.equal(await size(svg),0);
    assert.deepEqual(await labels(),measurements);
    assert.equal(await answer.inputValue(),result);
    assert.equal(await feedback.textContent(),'');
    await value('check').click();
    await act('bi','tab0','tab5');
    assert.equal(await size(svg),0);
    assert.deepEqual(await labels(),measurements);
    assert.equal(await answer.inputValue(),result);
    assert.match(await feedback.textContent(),/正確.*Correct/i);
    assert.match(await el('#response > .controls').first().innerText(),/Score\s*1\b/);
    await value('next').click();
    assert.equal(await answer.inputValue(),'');
    assert.equal(await feedback.textContent(),'');
    assert.match(await el('#response > .controls').first().innerText(),/Score\s*1\b/);
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    assert.deepEqual(errors,[]);
    console.log(browser.browserType().name(),width,height,'fitting and practice passed');
  } finally { await page.close(); }
}

(async () => {
  for (const [engine,sizes] of [[chromium,[[1024,768],[390,844],[1440,900]]],[webkit,[[768,1024]]]]) {
    const browser = await engine.launch(engine === chromium?{channel:'chrome'}:{});
    try { for (const [w,h] of sizes) await verify(browser,w,h); }
    finally { await browser.close(); }
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
