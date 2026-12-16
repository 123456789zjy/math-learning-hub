// A single classroom discussion across 9.1, 9.2 and 9.3, on the real lesson pages.
const assert = require('node:assert/strict');
const { chromium, webkit } = require('playwright');
const base = (process.env.MLH_PREVIEW_URL || 'http://127.0.0.1:4697').replace(/\/$/, '');
const folder = process.env.MLH_SCREENSHOTS;

async function run(browser, engine, width, height) {
  const page = await browser.newPage({viewport:{width,height}, hasTouch:true});
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('response', response => { if (response.status() >= 400) errors.push(response.url()); });
  page.setDefaultTimeout(4500);
  const live = selector => page.locator('css:light=' + selector);
  const button = (action,value) => live('[data-lab-action="' + action + '"]' +
    (value == null ? '' : '[data-value="' + value + '"]'));
  const tap = (action,value) => button(action,value).tap();
  const tool = key => live('[data-board="' + key + '"]').tap();
  const number = key => live('input[type=number][data-lab-control="' + key + '"]');
  const set = async (key,value) => {
    await number(key).fill(String(value));
    await number(key).press('Tab');
    assert.equal(await number(key).inputValue(), String(value));
  };
  const text = async () => (await live('#lab-model').innerText()).replace(/\s+/g,'');
  const capture = async name => {
    // The projection toolbar rejoins the header on the frame after a language
    // or conceal action replaces the shell. Capture the settled teaching state.
    await live('.lab-header [data-board="freeze"]').waitFor({state:'attached'});
    assert.equal(await button('teacher').getAttribute('aria-pressed'),'true');
    await page.evaluate(() => window.scrollTo({top:0,behavior:'instant'}));
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1),name);
    if (folder) await page.screenshot({path:folder+'/'+engine+'-'+width+'-'+name+'.png'});
    assert.deepEqual(errors,[]);
  };
  const open = async slug => {
    await page.goto(base + '/labs/s1/chapter-09/' + slug + '/');
    await live('#lab-model svg').first().waitFor();
    await tap('language','zh');
    await tap('teacher');
    await page.evaluate(() => document.fonts.ready);
    assert.equal(await live('#lab-model [data-lab-result]:visible').count(),0);
    await capture('start-'+slug.slice(0,3));
  };
  const point = async (key,x,y) => {
    const hit = live('[data-lab-point="' + key + '"]');
    await hit.evaluate(el => el.scrollIntoView({block:'center',behavior:'instant'}));
    return hit.evaluate((el,[x,y]) => {
      const p = new DOMPoint(x,y).matrixTransform(el.getScreenCTM());
      return [p.x,p.y];
    },[x,y]);
  };
  const cell = n => point('boards',26+25*((n-1)%10)+12,44+25*Math.floor((n-1)/10)+12);
  const ticks = async n => {
    assert.equal(await number('percent').inputValue(),String(n/10));
    assert.equal(await live('[data-board-start="0"]').getAttribute('data-tenths'),String(n));
  };
  async function annotateGrid() {
    // The pen covers a tappable board. An ink stroke must never paint new cells.
    await tool('pen');
    const [x,y] = await cell(22);
    if (engine === 'chrome') {
      const client = await page.context().newCDPSession(page);
      try {
        for (const [i,type] of ['touchStart','touchMove','touchMove','touchEnd'].entries()) {
          await client.send('Input.dispatchTouchEvent',{
            type, touchPoints:type === 'touchEnd' ? [] : [{x:x+20*i,y:y+10*i}]
          });
        }
      } finally { await client.detach(); }
    } else {
      await page.mouse.move(x,y);
      await page.mouse.down();
      await page.mouse.move(x+40,y+20,{steps:5});
      await page.mouse.up();
    }
    assert.equal(await live('.board-ink path').count(),1);
    await ticks(750);
    await tool('undo');
    assert.equal(await live('.board-ink path').count(),0);
    await tool('pointer');
    await ticks(750);
  }
  try {
    await open('9.1-percentages-review');
    await tap('units',0);
    await page.touchscreen.tap(...await cell(75));
    await ticks(750);
    await tap('undo');
    await ticks(0);
    await tap('redo');
    await ticks(750);
    // A cancelled drag must neither replace the tapped value nor use an undo slot.
    await page.mouse.move(...await cell(75));
    await page.mouse.down();
    await page.mouse.move(...await cell(40),{steps:6});
    await ticks(400);
    await page.keyboard.press('Escape');
    await page.mouse.up();
    await ticks(750);
    await tap('undo');
    await ticks(0);
    await tap('redo');
    await tap('reveal','calculation');
    assert.match(await text(),/75%.*0\.75/);
    await capture('whole-9.1');
    await annotateGrid();
    await tap('conceal');
    await tap('units',0);
    await tap('reveal','detail');
    await page.touchscreen.tap(...await point('fine',354,45));
    await ticks(6);
    assert.doesNotMatch(await text(),/0\.006/);
    await tap('conceal');
    assert.match(await text(),/0\.6%.*0\.006/);
    await capture('tenths-9.1');
    await tool('freeze');
    const pinned = live('.board-copy');
    await pinned.waitFor();
    await tap('form','decimal');
    await set('decimal',0.6);
    assert.match(await text(),/60%/);
    assert.equal(await pinned.evaluate(card => card.shadowRoot
      .querySelector('[data-board-start="0"]').dataset.tenths),'6');
    assert.equal(await live('#lab-model .p91-given:visible').innerText(),'0.6');
    assert.equal(await pinned.evaluate(card => {
      const label = card.shadowRoot.querySelector('.p91-given');
      return label.getClientRects().length && label.innerText;
    }),'0.6%');
    await capture('compare-9.1');
    await tool('remove');

    await open('9.2-percentage-problems');
    await set('base',80);
    await set('part',60);
    assert.doesNotMatch(await text(),/75%/);
    await tap('reveal','basis');
    await tap('reveal','calculation');
    assert.match(await text(),/75%/);
    await capture('part-9.2');
    await tap('mode','whole');
    assert.equal(await number('p').inputValue(),'75');
    assert.equal(await number('part').inputValue(),'60');
    assert.equal(await number('base').count(),0);
    assert.doesNotMatch(await text(),/60÷75%=80cm/);
    await tap('reveal','calculation');
    assert.match(await text(),/60÷75%=80cm/);

    await open('9.3-percentage-change');
    assert.equal(await number('original').inputValue(),'80');
    await set('current',60);
    await tap('reveal','basis');
    assert.doesNotMatch(await text(),/25%/);
    await tap('reveal','calculation');
    assert.match(await text(),/60−80=−20.*−25%/);
    await capture('change-9.3');
    await tap('language','en');
    assert.match(await text(),/Decrease25%/);
    await tap('swap');
    assert.equal(await number('original').inputValue(),'60');
    assert.match(await text(),/80−60=\+20/);
    assert.doesNotMatch(await text(),/25%/);
    await tap('reset');
    assert.equal(await live('#lab-model [data-lab-result]:visible').count(),0);
    await capture('reset-9.3');
    console.log(engine,browser.version(),width,'75 cells → 60 of 80 → 25% decrease, tap/cancel/undo and reverse passed');
  } finally { await page.close(); }
}

(async () => {
  for (const [engine,launcher] of [['chrome',chromium],['webkit',webkit]]) {
    const browser = await launcher.launch(engine==='chrome' ? {channel:'chrome'} : {});
    try {
      for (const [width,height] of [[1024,768],[390,844]]) await run(browser,engine,width,height);
    } finally { await browser.close(); }
  }
})().catch(error => {console.error(error); process.exitCode=1;});
