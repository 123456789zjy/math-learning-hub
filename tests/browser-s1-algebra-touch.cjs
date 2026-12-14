// Run with Playwright and a local review server. CDP sends real browser touch
// events, including native touch-action negotiation and implicit capture.
const { chromium } = require('playwright');
const assert = require('node:assert/strict');
const origin = process.env.MLH_PREVIEW_URL || 'http://127.0.0.1:4278';

async function check(browser, width, height) {
  const touch = width !== 1440;
  const context = await browser.newContext({ viewport: { width, height }, hasTouch: touch });
  const page = await context.newPage();
  const cdp = await context.newCDPSession(page);
  const errors = [];
  page.setDefaultTimeout(4500);
  page.on('pageerror', e => errors.push(e.message));
  // Ignore the inert pinned copy's shadow tree for actions.
  const live = sel => page.locator('css:light=' + sel);
  const control = key => live('[data-model="' + key + '"]').first();
  const tool = key => live('[data-board="' + key + '"]');
  const act = async (...keys) => { for (const k of keys) await control(k).click(); };
  const input = key => live('[data-parameter="' + key + '"]');
  const label = async sel => (await live(sel).textContent()).replace(/\s+/g, '');
  const open = async slug => {
    await page.goto(origin + '/labs/s1/chapter-03/' + slug + '/');
    await page.evaluate(() => document.fonts.ready);
    await tool('present').click();
    await tool('pointer').waitFor();
  };
  const centre = async element => {
    const b = await element.boundingBox();
    assert(b);
    return { x: b.x + b.width / 2, y: b.y + b.height / 2 };
  };
  const send = (type, pt) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pt ? [pt] : [] });

  // Either drag onto a target or move by a displacement in CSS pixels.
  async function drag(start, destination, cancel = false) {
    await start.scrollIntoViewIfNeeded();
    if (destination.boundingBox) await destination.scrollIntoViewIfNeeded();
    const a = await centre(start);
    const b = destination.boundingBox ? await centre(destination) :
      { x: a.x + destination.x, y: a.y + destination.y };
    for (const p of [a, b]) assert(p.x > 0 && p.x < width && p.y > 0 && p.y < height);
    if (touch) {
      await send('touchStart', a);
      for (let i = 1; i <= 6; i++) {
        await send('touchMove', { x: a.x + (b.x - a.x) * i / 6, y: a.y + (b.y - a.y) * i / 6 });
      }
      await send(cancel ? 'touchCancel' : 'touchEnd');
    } else {
      await page.mouse.move(a.x, a.y);
      await page.mouse.down();
      await page.mouse.move(b.x, b.y, { steps: 6 });
      if (cancel) await page.keyboard.press('Escape');
      await page.mouse.up();
    }
    assert(await tool('pointer').isVisible(), 'Escape during a drag must not exit projection');
  }

  async function verifyFirstGesture(source, target) {
    await drag(source, target, true);
    assert(await control('undo').isDisabled(), 'no history after a cancelled drag');
    await tool('pen').click();
    await drag(source, { x: 20, y: 12 });
    assert.equal(await live('.board-ink path').count(), 1);
    await tool('undo').click();
    assert.equal(await live('.board-ink path').count(), 0);
    await drag(source, { x: 20, y: 12 });
    await tool('pointer').click();
    await drag(source, target);
    assert.equal(await live('.board-ink path').count(), 0, 'stale annotation');
    await act('undo');
    assert(await control('undo').isDisabled(), 'one history entry per gesture');
    await act('redo');
  }

  try {
    await open('3.1-introduction-to-algebra');
    assert.equal(await label('#total'), '');
    await verifyFirstGesture(live('[data-grab=extra]').first(), live('[data-receiver=bundle]'));
    await act('numeric', 'reveal');
    assert.match(await label('#total'), /17g$/);
    await tool('freeze').click();
    await act('each');
    assert.match(await label('#total'), /27g$/);
    const before = await live('.board-copy').evaluate(el => el.shadowRoot.querySelector('#total').textContent);
    assert.match(before.replace(/\s+/g, ''), /17g$/);
    await act('words');
    await live('.board-reference').waitFor({ state: 'detached' });

    await open('3.2-formulas');
    await verifyFirstGesture(control('card:a'), live('[data-receiver=a]').last());
    assert.equal(await label('.sub-work'), 'y=2×(−2)2+3×(−2)+5');
    await act('reveal');
    assert.equal(await label('.substitution .info'), 'y=7');
    await input('a').fill('2');
    assert.equal(await label('.substitution .info'), 'y=19');

    await open('3.3-sequences');
    await control('copy').focus();
    await page.keyboard.press('Enter');
    await act('turn');
    // The SVG root must retain the gesture even when a finger moves farther
    // than the default pan threshold. A mouse-only drag will miss this failure.
    const pair = live('[data-pair]');
    const unit = await pair.evaluate(el => el.getScreenCTM().a);
    const shift = { x: -5 * unit, y: 0 };
    const rectangle = live('.sq-pair > rect');
    await drag(pair, shift, true);
    assert.equal(await rectangle.count(), 0);
    await drag(pair, shift);
    assert.equal(await rectangle.count(), 1, 'the two triangles must fill the rectangle');
    await act('undo');
    assert.equal(await rectangle.count(), 0);
    await act('redo', 'reveal', 'reveal');
    assert.match(await label('#rule'), /=10$/);
    await act('build');
    await input('kind').selectOption('square');
    await input('position').fill('3');
    await drag(control('strip:row'), control('growth:0,0'));
    await drag(control('strip:col'), control('growth:0,0'));
    const total = '[data-demo-details=growth] output';
    assert.match(await label(total), /7.*已砌/);
    await act('growth:0,0', 'growth:4,4');
    assert.match(await label(total), /7.*位置/);
    await act('chain');
    await drag(control('rule:add'), control('destination'));
    await act('reveal', 'reveal');
    assert.match(await label('.sq-evidence'), /=6/);
    await act('rule:times');
    assert.match(await label('.sq-evidence'), /=8/);
    await act('terms');
    await drag(control('mark:1'), control('mark:4'));
    assert.equal(await input('index').inputValue(), '4');
    assert.deepEqual(errors, []);
    console.log('PASS', width, height, touch ? 'CDP touch and touchCancel' : 'mouse and Escape', 'S1 3.1–3.3');
  } finally {
    await context.close();
  }
}

(async () => {
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    for (const [w, h] of [[1024, 768], [390, 844], [768, 1024], [1440, 900]]) await check(browser, w, h);
  } finally {
    await browser.close();
  }
})().catch(e => { console.error(e); process.exitCode = 1; });
