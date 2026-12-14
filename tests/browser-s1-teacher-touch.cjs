// Use real Chromium touch events. Setting hasTouch and calling dragTo still
// sends mouse events and misses implicit capture on a touched child element.
const assert = require('node:assert/strict');
const {chromium} = require('playwright');
const origin = process.env.MLH_PREVIEW_URL || 'http://127.0.0.1:4278';
const routes = [
  '01/1.3-hcf-lcm', '01/1.4-mixed-operations', '02/2.1-directed-numbers',
  '02/2.2-directed-add-subtract', '02/2.3-directed-multiply-divide'
];

async function run(browser, width, height, mouse = false) {
  const context = await browser.newContext({viewport:{width,height}, hasTouch:!mouse});
  const page = await context.newPage();
  page.setDefaultTimeout(4000);
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const cdp = await context.newCDPSession(page);
  const target = selector => page.locator('.foundation-model ' + selector).first();
  const button = name => target('[data-model="' + name + '"]');
  const present = page.locator('[data-board="present"]');
  const pinnedTool = page.locator('[data-board="freeze"]');
  const point = async (element, y = .5) => {
    const box = await element.boundingBox();
    assert.ok(box, 'mathematical object must be visible');
    return {x:box.x + box.width/2, y:box.y + box.height*y};
  };
  const touch = (type, p) => cdp.send('Input.dispatchTouchEvent', {type, touchPoints:p ? [p] : []});
  async function drag(source, receiver, cancel = false, y = .5) {
    await source.scrollIntoViewIfNeeded();
    await receiver.scrollIntoViewIfNeeded();
    const a = await point(source), b = await point(receiver,y);
    for (const p of [a,b]) {
      assert.ok(p.x > 0 && p.x < width && p.y > 0 && p.y < height, 'drag must fit the screen');
    }
    if (mouse) {
      await page.mouse.move(a.x,a.y);
      await page.mouse.down();
      await page.mouse.move(b.x,b.y,{steps:8});
      if (cancel) await page.keyboard.press('Escape');
      await page.mouse.up();
    } else {
      await touch('touchStart',a);
      for (let i = 1; i <= 8; i++) {
        await touch('touchMove',{x:a.x+(b.x-a.x)*i/8,y:a.y+(b.y-a.y)*i/8});
      }
      await touch(cancel ? 'touchCancel' : 'touchEnd');
    }
    assert.ok(await pinnedTool.isVisible(), 'cancelling a drag must keep projection active');
    assert.equal(await page.locator('.dc-ghost,.drag-ghost,.drag-source').count(),0,'capture released');
  }
  async function firstMove(from, to, y) {
    await drag(from,to,true,y);
    assert.ok(await button('undo').isDisabled(), 'an aborted gesture has no history');
    await drag(from,to,false,y);
    assert.ok(await button('undo').isEnabled(), 'one completed gesture must change the model');
    await button('undo').click();
    assert.ok(await button('undo').isDisabled(), 'one gesture must produce only one action');
    await button('redo').click();
  }
  const start = async i => {
    await page.goto(origin+'/labs/s1/chapter-'+routes[i]+'/');
    await page.evaluate(()=>document.fonts.ready);
    await present.click();
    await pinnedTool.waitFor();
    assert.equal(await page.locator('.foundation-model').count(),1);
  };
  try {
    await start(0);
    await firstMove(button('divide:2'),button('divide-row'));
    assert.match((await button('divide-row').innerText()).replace(/\s+/g,' '),/6 9 12/);

    await start(1);
    await firstMove(button('card:1'),button('card:2'));
    assert.match(await target('.op-expression').innerText(),/15/);

    await start(2);
    await firstMove(target('[data-line="reference"]'),target('[data-track="reference"]'),.8);
    assert.equal(await target('[data-line="reference"]').getAttribute('aria-valuenow'),'-3');
    assert.equal(await target('[data-line="floor"]').getAttribute('aria-valuenow'),'-2');

    await start(3);
    const supply = button('zero-pair'), tray = target('.dc-tray'), remove = button('remove-counter');
    const net = async () => Number((await target('[data-counter-net]').textContent()).split('=').pop());
    await firstMove(supply,tray);
    assert.equal(await page.locator('.dc-chip.minus').count(),1);
    await drag(supply,tray);
    await drag(supply,tray);
    assert.equal(await net(),2);
    await drag(target('.dc-chip.plus'),remove);
    assert.equal(await net(),2,'wrong sign must leave the counters in place');
    for (const n of [3,4,5]) {
      await drag(target('.dc-chip.minus'),remove);
      assert.equal(await net(),n,'each removed negative adds one');
    }
    await button('undo').click();
    assert.equal(await net(),4);
    await button('redo').click();
    assert.equal(await net(),5);

    await start(4);
    await firstMove(target('button.score-card'),target('.score-tray.receiver'));
    assert.match(await target('[data-score-tally]').textContent(),/1 \/ 2.*−6/);
    await target('[data-parameter="op"]').selectOption('power');
    await drag(button('sign'),button('place'));
    assert.ok(await target('.factor-lines').isVisible());
    assert.deepEqual(errors,[]);
    console.log('PASS',width,height,mouse?'mouse + Escape':'CDP touch + touchCancel',routes.length,'teacher lessons');
  } finally {
    await context.close();
  }
}

(async () => {
  const browser = await chromium.launch({channel:'chrome'});
  try {
    await run(browser,1024,768);
    await run(browser,768,1024);
    await run(browser,390,844);
    await run(browser,1440,900,true);
  } finally {
    await browser.close();
  }
})().catch(e=>{ console.error(e); process.exitCode=1; });
