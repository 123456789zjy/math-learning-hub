// Run against the local preview with Playwright and Chrome installed.
// Set MATH_HUB_SCREENSHOTS to a private directory to save the comparison views.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const {chromium} = require('playwright');

const base = (process.env.MLH_PREVIEW_URL || 'http://127.0.0.1:4278').replace(/\/$/, '');
const evidence = process.env.MATH_HUB_SCREENSHOTS;

async function draw(page, selector, touch) {
  const rect = await page.locator(selector).boundingBox();
  const x = Math.round(rect.x + rect.width / 2);
  const y = Math.round(rect.y + rect.height / 2);
  if (!touch) {
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x + 32, y + 30, {steps: 8});
    return page.mouse.up();
  }
  const client = await page.context().newCDPSession(page);
  try {
    const events = ['touchStart', 'touchMove', 'touchMove', 'touchMove', 'touchEnd'];
    for (const [i, type] of events.entries()) {
      await client.send('Input.dispatchTouchEvent', {
        type, touchPoints: type === 'touchEnd' ? [] : [{x: x + 10 * i, y: y + 6 * i}]
      });
    }
  } finally {
    await client.detach();
  }
}

async function check(page, touch) {
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.setDefaultTimeout(5000);
  // Playwright otherwise also sees the inert copy inside the open shadow root.
  const live = selector => page.locator('css:light=' + selector);
  const tool = id => live('[data-board="' + id + '"]');
  const act = id => tool(id).click();
  const inkCount = () => live('.board-ink path').count();
  const saved = selector => page.evaluate(key => {
    const root = document.querySelector('.board-copy').shadowRoot;
    return Array.from(root.querySelectorAll(key), el => el.textContent.trim());
  }, selector);
  const digits = async () => (await saved('.place-card')).join('');
  const copy = live('.board-copy');
  const field = live('.foundation-model [data-parameter=number]');
  const open = async lesson => {
    await page.goto(base + '/labs/s1/chapter-' + lesson + '/');
    await act('present');
    await tool('pointer').waitFor();
    assert.equal(await tool('pointer').getAttribute('aria-pressed'), 'true');
  };

  await open('01/1.1-divisibility');
  const verdict = live('[data-model="verdict"]');
  await field.fill(touch ? '4108' : '4008');
  if (touch) await verdict.tap();
  else await verdict.click();
  assert.match(await live('.proof').innerText(), touch ? /4108 = 513 × 8 \+ 4/ : /4008 = 501 × 8/);
  await live('[data-model="reset"]').click();
  await act('pen');
  await draw(page, '[data-model="slot:0"]', touch);
  await draw(page, '[data-model="slot:1"]', touch);
  assert.equal(await inkCount(), 2);
  await act('undo');
  assert.equal(await inkCount(), 1);
  await act('clear');
  assert.equal(await inkCount(), 0);
  assert.equal(await field.inputValue(), '3216');
  assert.equal(await live('[data-model=undo]').isDisabled(), true);
  await draw(page, '[data-model="slot:2"]', touch);
  await act('pointer');
  assert.equal(await inkCount(), 1);
  await live('[data-model="slot:1"]').click();
  assert.equal(await inkCount(), 0);
  assert.equal(await tool('undo').isDisabled(), true);

  await act('freeze');
  assert.equal(await digits(), '3216');
  assert.ok(await copy.evaluate(el => el.inert && !el.shadowRoot.querySelector('#foundation-practice')));
  await live('[data-model="digit:1"]').click();
  assert.equal(await field.inputValue(), '3116');
  assert.equal(await digits(), '3216');
  for (const [lang, label] of [['bi', '操作 / Pointer'], ['en', 'Pointer'], ['zh', '操作']]) {
    await live('[data-foundation="lang:' + lang + '"]').click();
    await live('[data-board=pointer][aria-label="' + label + '"]').waitFor();
    assert.equal(await field.inputValue(), '3116');
    assert.equal(await digits(), '3216');
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
  }
  if (evidence) {
    fs.mkdirSync(evidence, {recursive: true});
    await page.screenshot({path: path.join(evidence, 'compare-board-' + page.viewportSize().width + '.png')});
  }
  await act('freeze');
  await copy.waitFor({state: 'detached'});
  await act('freeze');
  assert.equal(await digits(), '3216');
  await act('replace');
  assert.equal(await digits(), '3116');
  await act('remove');
  await copy.waitFor({state: 'detached'});
  await act('freeze');
  await act('present');
  await live('[data-foundation=practice]').click();
  assert.equal(await tool('present').isVisible(), false);
  assert.equal(await live('.board-copy, .board-ink').count(), 0);
  await live('[data-foundation=explore]').click();
  await act('present');
  assert.equal(await copy.count(), 0);

  await open('01/1.2-prime-factorization');
  const split = async count => {
    const dots = live('input[data-parameter="width"]');
    await dots.fill(String(count));
    await dots.blur();
    await live('[data-model=apply]').click();
  };
  await split(6);
  await act('freeze');
  assert.deepEqual(await saved('#tree button.branch'), ['6', '6']);
  await split(2);
  assert.deepEqual(await live('#tree button.branch').allTextContents(), ['2', '3', '6']);
  assert.deepEqual(await saved('#tree button.branch'), ['6', '6']);
  await live('[data-model=powers]').click();
  await copy.waitFor({state: 'detached'});

  await open('11/11.2-parallel-lines');
  assert.equal(await live('#practice').count(), 0);
  await page.getByRole('button', {name: '同位角', exact: true}).click();
  const diagram = live('#lab-model svg').first();
  const before = await diagram.innerHTML();
  await act('freeze');
  const frozen = () => copy.evaluate(el => el.shadowRoot.querySelector('svg').innerHTML);
  const initial = await frozen();
  await page.getByRole('button', {name: '內錯角', exact: true}).click();
  assert.notEqual(await diagram.innerHTML(), before);
  assert.equal(await frozen(), initial);
  await live('.lab-header .languages button').nth(1).click();
  await live('[data-board=pointer][aria-label=Pointer]').waitFor();
  assert.equal(await frozen(), initial);
  await act('present');
  assert.equal(await copy.count(), 0);
  assert.equal(await live('#practice').count(), 1);
  assert.deepEqual(errors, []);
}

async function run() {
  const browser = await chromium.launch({channel: 'chrome'});
  try {
    for (const [width, height] of [[1440, 900], [1024, 768], [768, 1024], [390, 844]]) {
      const hasTouch = width !== 1440;
      const page = await browser.newPage({viewport: {width, height}, hasTouch});
      await check(page, hasTouch);
      await page.close();
      console.log('Teacher projection passed', width, height, hasTouch ? 'emulated touch' : 'mouse');
    }
  } finally {
    await browser.close();
  }
}

run().catch(error => {console.error(error); process.exitCode = 1;});
