const assert = require('node:assert/strict');
const {browser} = require('./browser-s1-upper.cjs');

const route = '/labs/s2/chapter-13/13.4-volumes-of-circular-cylinders/';
const block = '[data-lab-point="block"]';
const dimensions = [
  [390, 844, true], [768, 1024, true], [1024, 768, true], [1440, 1000, false]
];
const closeTo = (actual, expected) => assert.ok(Math.abs(actual - expected) < .015, `${actual} ≠ ${expected}`);

async function main() {
  const web = await browser();
  const level = () => web.evalJS('Number(document.querySelector("[data-water-level]").dataset.waterLevel)');
  const wet = () => web.evalJS('Number(document.querySelector("[data-wet-depth]").dataset.wetDepth)');
  async function dragTo(x, bottom, isTouch) {
    const delta = await web.evalJS(`(() => {
      const handle = document.querySelector(${JSON.stringify(block)});
      const map = handle.ownerSVGElement.getScreenCTM();
      const start = new DOMPoint(Number(handle.dataset.x), Number(handle.dataset.y)).matrixTransform(map);
      const target = new DOMPoint(280 + 18 * ${x}, 307 - 18 * (${bottom} + 1.5)).matrixTransform(map);
      return [target.x - start.x, target.y - start.y];
    })()`);
    await web.drag(block, delta, isTouch);
  }
  try {
    for (const [width, height, touch] of dimensions) {
      await web.size(width, height, touch);
      await web.navigate(route);
      await web.action('language', 'bi');
      await web.action('module', 2);
      assert.equal(await level(), 6);
      assert.equal(await web.evalJS('document.querySelectorAll("#lab-model [data-lab-result]").length'), 0);
      if (width === 1024) await web.snap('13.4-water-displacement-opening');
      await dragTo(0, 10.6, touch);
      assert.equal(await level(), 6);
      await dragTo(0, 5.5, touch);
      const baseArea = 16 * Math.PI;
      const partial = 8 / (baseArea - 16);
      closeTo(await level(), 6 + partial);
      closeTo(await wet(), .5 + partial);
      await web.action('reveal', 'result');
      assert.equal(await web.evalJS('document.querySelectorAll("#lab-model [data-lab-result]").length'), 2);
      if (width === 1024) await web.snap('13.4-water-displacement-partial');
      await web.action('language', 'zh');
      closeTo(await level(), 6 + partial);
      await web.action('language', 'bi');
      await dragTo(0, 0, touch);
      closeTo(await level(), 6 + 48 / baseArea);
      assert.equal(await wet(), 3);
      await web.snap('13.4-water-displacement-drag-' + width);
      await web.action('undo');
      closeTo(await level(), 6 + partial);
      await web.action('redo');
      closeTo(await level(), 6 + 48 / baseArea);
      await web.input('input[type=number][data-lab-control="r"]', '6');
      closeTo(await level(), 6 + 48 / (36 * Math.PI));
      const drawing = await web.evalJS(`(() => {
        const svg = document.querySelector('#lab-model svg');
        const b = svg.getBBox(), frame = svg.viewBox.baseVal;
        return [b.x, b.y, b.x + b.width, b.y + b.height, frame.width, frame.height];
      })()`);
      assert.ok(drawing[0] >= 0 && drawing[1] >= 0 && drawing[2] <= drawing[4] && drawing[3] <= drawing[5]);
      await dragTo(0, 11, touch);
      assert.equal(await level(), 6);
      await web.action('reset');
      assert.equal(await level(), 6);
      assert.equal(await web.evalJS('Number(document.querySelector("[data-lab-point=block]").dataset.x)'), 424);
      await web.evalJS('document.querySelector("[data-lab-point=block]").focus({preventScroll:true})');
      await web.send('Input.dispatchKeyEvent', {type: 'keyDown', key: 'ArrowLeft'});
      await web.send('Input.dispatchKeyEvent', {type: 'keyUp', key: 'ArrowLeft'});
      assert.equal(await web.evalJS('Number(document.querySelector("[data-lab-point=block]").dataset.x)'), 415);
      assert.ok(await web.evalJS('document.documentElement.scrollWidth <= innerWidth + 1'));
    }
    assert.deepEqual(web.errors, []);
    console.log('Water displacement passed mouse, touch, reset, undo and redo at all four widths.');
  } finally {
    await web.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
