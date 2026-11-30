const assert = require('node:assert/strict');
const {browser} = require('./browser-s1-upper.cjs');

const base = '/labs/s1/chapter-05/';
const mark = '[data-right-angle]';
const heightLine = '#triangle line[stroke="#a7520e"]';

async function main() {
  const w = await browser();
  const click = key => w.click('[data-action="' + key + '"]');
  const count = selector => w.evalJS('document.querySelectorAll(' + JSON.stringify(selector) + ').length');
  const marker = selector => w.evalJS('document.querySelector(' + JSON.stringify(selector + ' ' + mark) + ')?.outerHTML');
  const assertVisible = async (selector, expected) => assert.equal(await count(selector + ' ' + mark), expected, selector);
  const snapshot = async (selector, name) => {
    if (!process.env.MATH_HUB_SCREENSHOTS) return;
    await w.evalJS('document.querySelector(' + JSON.stringify(selector) + ').scrollIntoView({block:"center",behavior:"instant"})');
    await w.snap(name);
  };
  try {
    for (const [width, height] of [[390, 844], [1024, 768]]) {
      await w.size(width, height, true);
      await w.navigate(base + '5.2-prisms/', 'Boolean(document.querySelector("#main-view polygon"))');
      await click('tab3');
      await assertVisible('#main-view', 0);
      await w.input('[data-key=s]', '3');
      await click('display-height');
      await assertVisible('#main-view', 1);
      const isometric = await marker('#main-view');
      await snapshot('#main-view', 's1-prism-height-' + width);
      await click('side');
      await assertVisible('#main-view', 1);
      assert.notEqual(await marker('#main-view'), isometric);
      assert.match(await marker('#main-view'), /⊥/);
      await click('bi');
      await assertVisible('#main-view', 1);
      await click('display-height');
      await assertVisible('#main-view', 0);

      await w.navigate(base + '5.3-volume-of-prisms/', 'Boolean(document.querySelector("#stack polygon"))');
      await w.click('[data-panel=b]');
      await assertVisible('#reference', 0);
      await click('comparison-height');
      await assertVisible('#reference', 1);
      await assertVisible('#compare', 1);
      await w.input('#base-shape', 'triangle');
      await assertVisible('#compare', 1);
      await w.click('[data-panel=c]');
      await assertVisible('#triangle', 0);
      await click('toggle-t');
      await assertVisible('#triangle', 1);
      assert.equal(await count(heightLine), 0);
      await click('toggle-h');
      await assertVisible('#triangle', 2);
      assert.ok(await w.evalJS(`(() => {
        const line = document.querySelector(${JSON.stringify(heightLine)});
        return Math.hypot(line.x1.baseVal.value - line.x2.baseVal.value,
          line.y1.baseVal.value - line.y2.baseVal.value) > 20;
      })()`), 'the prism-height line joins the two different base planes');
      await snapshot('#triangle', 's1-two-heights-' + width);
      const before = await marker('#triangle');
      await w.drag('#triangle', [35, 12], true);
      assert.notEqual(await marker('#triangle'), before);
      await assertVisible('#triangle', 2);
      await w.click('[data-panel=d]');
      await assertVisible('#source-tank', 0);
      await click('liquid-depth');
      await assertVisible('#source-tank', 1);
      await assertVisible('#target-tank', 0);
      await w.input('[data-param="d.progress"][type=range]', '50');
      await assertVisible('#target-tank', 1);

      await w.navigate(base + '5.4-surface-area/', 'Boolean(document.querySelector("#main-view polygon"))');
      await click('tab1');
      await w.input('[data-key=t]', '100');
      await assertVisible('#main-view', 0);
      await click('display-measureNet');
      await assertVisible('#main-view', 1);
      await snapshot('#main-view', 's1-net-height-' + width);
      await click('display-measureNet');
      await assertVisible('#main-view', 0);
      const results = await w.evalJS(`(() => {
        const cases = ['heightLine','cubes','triangleVolume','trapeziumVolume','inverseVolume','transfer',
          'side','surface','inverseSurface','open','composite','cost','compare'];
        const template = document.createElement('template');
        return cases.map(type => {
          const figure = ChapterAssessmentUI.diagram(ChapterAssessment.make(type), 'en').images;
          template.innerHTML = figure;
          return [type, template.content.querySelectorAll(${JSON.stringify(mark)}).length];
        });
      })()`);
      for (const [type, number] of results) assert.equal(number, type === 'compare' ? 2 : 1, type);
      console.log(`S1 height annotations passed at ${width}×${height}`);
    }
    assert.deepEqual(w.errors, []);
  } finally {
    await w.close();
  }
}

main().catch(err => {
  console.error(err);
  process.exitCode = 1;
});
