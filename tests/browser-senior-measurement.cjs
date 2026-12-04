/* Run against the local review server with Playwright and Chrome. */
const assert = require('node:assert/strict');
const {chromium} = require('playwright');

const base = process.env.MLH_PREVIEW_URL || 'http://127.0.0.1:4263';
const routes = [
  [3, '4.1', '/labs/s3/chapter-04/4.1-pyramids/', 'cube-dissection'],
  [3, '4.2', '/labs/s3/chapter-04/4.2-circular-cones/', 'cone-transfer'],
  [4, '12.1', '/labs/s4/chapter-12/12.1-triangle-area/'],
  [5, '29.2', '/labs/s5/chapter-29/29.2-spatial-angle/'],
  [6, '31.1', '/labs/s6/chapter-31/31.1-area-ratios/']
];

async function checkEntry(page, [form, section, path, fragment]) {
  await page.goto(base + '/forms/s' + form + '.html');
  const link = page.locator('.knowledge-link[href$="' + path.slice(1) + '"]');
  assert.equal(await link.locator('b').textContent(), section);
  await link.click();
  assert.equal(new URL(page.url()).pathname, path);
  if (fragment) await page.goto(base + path + '#' + fragment);
  assert.match(await page.locator('h1').textContent(), new RegExp('S' + form + ' ' + section.replace('.', '\\.') + ' ·'));
  const active = page.locator('[data-lab-action="module"][aria-pressed="true"]');
  const index = await active.getAttribute('data-value');
  assert.ok(await page.locator('#lab-model svg').count() > 0);
  await page.locator('[data-lab-action="practice-open"]').click();
  const prompt = page.locator('#practice > p').first();
  const before = await prompt.textContent();
  const answer = page.locator('#practice [data-upper-answer]').first();
  const typed = await answer.count() > 0;
  if (typed) await answer.fill('3');
  await page.locator('[data-lab-action="language"][data-value="bi"]').click();
  assert.equal(await active.getAttribute('data-value'), index);
  assert.ok((await prompt.textContent()).includes(before));
  if (typed) assert.equal(await answer.inputValue(), '3');
  await page.locator('[data-lab-action="teacher"]').click();
  await page.locator('[data-lab-action="teacher"]').click();
  assert.ok((await prompt.textContent()).includes(before));
  if (typed) assert.equal(await answer.inputValue(), '3');
  assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1));
}

async function checkPause(page, path, moduleName) {
  await page.goto(base + path);
  await page.locator('[data-lab-action="language"][data-value="en"]').click();
  await page.getByRole('button', {name: moduleName, exact: true}).click();
  const play = page.locator('[data-lab-action="playback"]');
  const progress = page.locator('input[type="number"][data-lab-control="unfold"]');
  await play.click();
  await page.waitForFunction(() => +document.querySelector('input[type="number"][data-lab-control="unfold"]').value >= 4);
  await play.click({delay: 200});
  const stopped = Number(await progress.inputValue());
  assert.ok(stopped > 0 && stopped < 100);
  await page.waitForTimeout(250);
  assert.equal(Number(await progress.inputValue()), stopped);
}

async function checkTwoCuts(page) {
  await page.goto(base + routes[4][2] + '#practice');
  await page.locator('[data-lab-action="language"][data-value="en"]').click();
  await page.locator('[data-lab-action="level"][data-value="2"]').click();
  const fields = page.locator('#practice [data-upper-answer]');
  assert.equal(await fields.count(), 2);
  const prompt = page.locator('#practice > p').first();
  assert.match(await prompt.textContent(), /36 cm²/);
  assert.ok(await prompt.locator('.frac').count() >= 2);
  await fields.nth(0).fill('2/8');
  await page.locator('[data-lab-action="submit"]').click();
  assert.match(await page.locator('[data-practice-message]').textContent(), /each answer/);
  assert.ok(await fields.nth(1).evaluate(node => node === document.activeElement));
  await page.locator('[data-lab-action="language"][data-value="bi"]').click();
  assert.equal(await fields.nth(0).inputValue(), '2/8');
  await fields.nth(1).fill('0.5');
  await fields.nth(1).press('Enter');
  assert.match(await page.locator('#practice .upper-correct').textContent(), /Correct/);
  assert.ok(await page.locator('#practice .upper-correct .frac').count() > 0);
}

async function main() {
  const browser = await chromium.launch({channel: 'chrome'});
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', e => errors.push(e.message));
    page.on('response', response => { if (response.status() >= 400) errors.push(response.status() + ' ' + response.url()); });
    for (const [width, height] of [[390,844],[768,1024],[1024,768],[1440,900]]) {
      await page.setViewportSize({width,height});
      for (const route of routes) await checkEntry(page, route);
    }
    await checkTwoCuts(page);
    await checkPause(page, routes[0][2], 'Net of a right pyramid');
    await checkPause(page, '/labs/s2/chapter-13/13.5-total-surface-areas-of-right-circular-cylinders/', 'Curved surface and net');
    assert.deepEqual(errors, []);
    console.log('Verified 20 grade-to-lesson journeys, two named fraction responses, and held-click pause on both nets.');
  } finally {
    await browser.close();
  }
}
main().catch(err => {console.error(err);process.exitCode = 1;});
