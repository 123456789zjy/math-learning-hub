// Standalone Playwright test. Synthetic ids and an intercepted origin keep
// all test strokes separate from a user's real bank and device storage.
const { chromium, webkit } = require('playwright');
const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');

async function test(engine, options) {
  const browser = await engine.launch(options);
  try {
    const page = await browser.newPage({ viewport: { width: 1024, height: 768 }, hasTouch: true });
    const errors = [];
    page.setDefaultTimeout(3500);
    page.on('pageerror', e => errors.push(e.message));
    await page.route('**/*', route => {
      const url = new URL(route.request().url());
      if (url.pathname === '/') return route.fulfill({ contentType: 'text/html',
        body: '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' +
          ['lab', 's1-upper-lab', 'chapter-review', 'review-ink'].map(f => '<link rel="stylesheet" href="/' + f + '.css">').join('') +
          '<main class="review-bank" style="margin:auto;width:min(500px,100% - 44px)"><div id="host"></div></main>' +
          '<script src="/lab-shell.js"></script><script src="/review-ink.js"></script>' });
      const file = path.join(__dirname, '../assets/shared', url.pathname);
      return fs.existsSync(file) ? route.fulfill({ path: file }) : route.abort();
    });
    await page.goto('https://review.test/');
    const mount = (mode='work', id='example-1', lang='zh') => page.evaluate(async ({mode,id,lang}) => {
      window.pad?.destroy();
      window.pad = ReviewInk.mount(document.querySelector('#host'), { id, mode, lang,
        onError: () => window.failed = true, onChange: ink => window.ink = ink });
      await window.pad.ready;
      return window.pad.hasInk();
    }, {mode,id,lang});
    const click = name => page.locator('[data-ink="' + name + '"]').click();
    const strokes = (layer='work') => page.locator('[data-ink-layer="' + layer + '"] path')
      .evaluateAll(paths => paths.map(p => p.getAttribute('d')));
    const bounds = () => page.locator('.review-ink-scroll').boundingBox();
    const draw = async (offset = 0) => {
      const {x,y} = await bounds();
      await page.mouse.move(x + 40, y + 40 + offset);
      await page.mouse.down();
      await page.mouse.move(x + 190, y + 80 + offset, { steps: 8 });
      await page.mouse.up();
    };
    assert.equal(await mount(), false);
    await draw();
    const original = await strokes();
    assert.equal(original.length, 1);
    assert.equal(await page.evaluate(() => window.ink), true);
    assert.equal(await mount('marking', 'example-1', 'en'), true);
    await draw(80);
    assert.equal((await strokes('marking')).length, 1);
    await click('erase');
    await draw();
    assert.deepEqual(await strokes(), original);
    assert.equal((await strokes('marking')).length, 1);
    await draw(80);
    assert.equal((await strokes('marking')).length, 0);
    await click('undo');
    await click('original');
    await draw();
    assert.deepEqual(await strokes(), original);
    assert.equal(await page.locator('[data-ink-layer=marking]').isVisible(), false);
    await mount('marking', 'example-1', 'zh');
    assert.equal(await page.locator('[data-ink-layer=marking]').isVisible(), false);
    await click('corrections');
    assert.equal(await page.locator('[data-ink=erase]').getAttribute('aria-pressed'), 'true');
    await click('options');
    await click('clear');
    assert.equal((await strokes('marking')).length, 0);
    assert.deepEqual(await strokes(), original);
    await click('undo');
    await click('redo');
    await click('undo');
    const corrections = await strokes('marking');
    assert.equal(corrections.length, 1);
    assert.equal(await mount('work', 'past-1', 'both'), false);
    assert.deepEqual(await strokes(), []);
    await page.reload();
    assert.equal(await mount('work'), true);
    assert.deepEqual(await strokes(), original);
    assert.deepEqual(await strokes('marking'), []);
    assert.equal(await mount('marking', 'example-1', 'both'), true);
    assert.equal(await page.locator('[data-ink=pen]').getAttribute('aria-label'), '筆 / Pen');
    assert.deepEqual(await strokes('marking'), corrections);
    await click('options');
    for (const width of [320,390,768,1024,1440]) {
      await page.setViewportSize({width, height: 844});
      assert.deepEqual(await strokes(), original);
      assert.deepEqual(await strokes('marking'), corrections);
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      const cramped = await page.locator('[data-ink]').evaluateAll(list => list.filter(b => {
        const rect = b.getBoundingClientRect();
        return rect.width < 44 || rect.height < 44 || rect.left < 0 || rect.right > innerWidth;
      }).map(b => b.dataset.ink));
      assert.deepEqual(cramped, []);
      if (process.env.INK_CAPTURES) await page.locator('.review-ink').screenshot({
        path: path.join(process.env.INK_CAPTURES, engine.name() + '-ink-tools-' + width + '.png')
      });
    }
    await click('grid');
    await click('options');
    await click('larger');
    assert.equal(await page.locator('.review-ink-zoom').textContent(), '125%');
    await click('smaller');
    await click('extend');
    assert(await page.locator('.review-ink-scroll').evaluate(el => el.scrollTop > 0));
    await mount('work', 'pen-test');
    if (process.env.INK_CAPTURES) await page.locator('.review-ink').screenshot({
      path: path.join(process.env.INK_CAPTURES, engine.name() + '-ink-work.png')
    });
    await click('hand');
    await draw();
    assert.deepEqual(await strokes(), []);
    await click('pen');
    await click('pencil');
    const {x,y} = await bounds();
    await page.touchscreen.tap(x + 80, y + 80);
    assert.deepEqual(await strokes(), []);
    if (engine === chromium) {
      const cdp = await page.context().newCDPSession(page);
      for (const type of ['mousePressed','mouseMoved','mouseReleased']) {
        await cdp.send('Input.dispatchMouseEvent', {type, x:x + (type === 'mousePressed' ? 40 : 90), y:y + 40,
          pointerType:'pen', button:'left', buttons:type === 'mouseReleased' ? 0 : 1 });
      }
      assert.equal((await strokes()).length, 1);
      await click('undo');
      await click('pencil');
      for (const end of ['touchCancel','touchEnd']) {
        for (const type of ['touchStart','touchMove',end]) await cdp.send('Input.dispatchTouchEvent',
          { type, touchPoints:type === end ? [] : [{x:x + (type === 'touchStart' ? 40 : 90), y:y + 40}] });
        assert.equal((await strokes()).length, end === 'touchCancel' ? 0 : 1);
      }
    } else {
      await click('pencil');
      await page.touchscreen.tap(x + 80, y + 80);
      assert.equal((await strokes()).length, 1);
    }
    await page.mouse.move(x + 50, y + 100);
    await page.mouse.down();
    await page.keyboard.press('Escape');
    await page.mouse.up();
    assert.equal((await strokes()).length, 1);
    await page.keyboard.press('Control+z');
    assert.equal((await strokes()).length, 0);
    await page.keyboard.press('Control+Shift+z');
    assert.equal((await strokes()).length, 1);
    await click('options');
    await click('colour2');
    await click('width2');
    await mount('work', 'pen-test', 'en');
    assert(await page.locator('[data-ink=colour2]').isVisible());
    assert.equal(await page.locator('[data-ink=colour2]').getAttribute('aria-pressed'), 'true');
    assert.equal(await page.locator('[data-ink=width2]').getAttribute('aria-pressed'), 'true');
    for (let i = 0; i < 18; i++) await mount('work', 'other-' + i);
    assert.equal(await mount('work', 'pen-test'), true);
    assert.equal((await strokes()).length, 1);
    assert.equal(await page.evaluate(() => !!window.failed), false);
    await page.addInitScript(() => Object.defineProperty(window, 'indexedDB', {value: null}));
    await page.reload();
    await mount();
    assert.equal(await page.evaluate(() => !!window.failed), true);
    await draw();
    assert.equal(await mount(), true);
    assert.deepEqual(errors, []);
    console.log(engine.name(), browser.version(), 'ink regression passed');
  } finally { await browser.close(); }
}
(async () => {
  await test(chromium, process.env.CHROME_CHANNEL ? { channel:process.env.CHROME_CHANNEL } : {});
  if (process.env.TEST_WEBKIT) await test(webkit);
})().catch(err => { console.error(err); process.exitCode = 1; });
