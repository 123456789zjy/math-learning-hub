const assert = require('node:assert/strict');
const {browser} = require('./browser-s1-upper.cjs');

const parallelLab = '/labs/s1/chapter-11/11.2-parallel-lines/';
const transversal = '[data-lab-point="transversal"]';

async function checkZoomAndKeyboard(view, width, height, touch) {
  await view.size(width, height, touch);
  await view.navigate(parallelLab);
  await view.action('preset', 'corresponding');
  await view.action('show');
  for (let i = 0; i < 3; i++) await view.action('zoom', 1);

  const pan = () => view.evalJS('document.querySelector(".upper-diagram-viewport").scrollLeft');
  await view.evalJS(`document.querySelector(${JSON.stringify(transversal)}).scrollIntoView({block:'center', inline:'center'})`);
  const beforePan = await pan();
  assert.ok(beforePan > 0);
  const position = () => view.evalJS(`document.querySelector(${JSON.stringify(transversal)}).dataset.x`);
  const before = await position();
  await view.drag(transversal, [-29, 17], touch);
  assert.notEqual(await position(), before, `${width} px direct drag after zoom and pan`);
  assert.ok(Math.abs(await pan() - beforePan) < 2, `${width} px preserves pan during redraw`);
  await view.action('language', 'bi');
  assert.ok(Math.abs(await pan() - beforePan) < 2, `${width} px preserves pan through language switch`);
  assert.equal(await view.evalJS('document.querySelectorAll("[data-parallel-measure]").length'), 2);
  assert.equal(await view.evalJS('document.documentElement.scrollWidth'), width);
  await view.action('reset');
  assert.equal(await view.evalJS('!!document.querySelector(".upper-diagram-viewport")'), false);

  await view.evalJS('document.querySelector("[data-lab-action=teacher]").focus()');
  const enter = {key:'Enter', code:'Enter', windowsVirtualKeyCode:13, nativeVirtualKeyCode:13};
  for (const active of ['true', 'false']) {
    await view.send('Input.dispatchKeyEvent', {type:'keyDown', text:'\r', ...enter});
    await view.send('Input.dispatchKeyEvent', {type:'keyUp', ...enter});
    assert.equal(await view.evalJS('document.activeElement.dataset.labAction'), 'teacher');
    assert.equal(await view.evalJS('document.activeElement.getAttribute("aria-pressed")'), active);
  }
}

async function checkAnswerGates(view) {
  const action = key => view.click(`[data-foundation="${key}"]`);
  for (const route of ['01/1.3-hcf-lcm', '03/3.2-formulas', '04/4.1-equations']) {
    await view.navigate(`/labs/s1/chapter-${route}/`);
    await action('practice');
    if(route.startsWith('04/')){
      // Foundation now mixes root and classification questions with numerical
      // answers. An unanswered yes/no item also needs a blank-response gate.
      if(await view.evalJS('!!document.querySelector("[data-foundation=\\"pick:true\\"]")')){
        await action('check');
        assert.ok(await view.evalJS('document.querySelector("#foundation-message").textContent'));
        assert.equal(await view.evalJS('!!document.querySelector("#foundation-feedback")'),false);
      }
      await action('level:1');
    }
    for (const response of ['', '  ']) {
      await view.input('#foundation-answer', response);
      await action('check');
      assert.ok(await view.evalJS('document.querySelector("#foundation-message").textContent'));
      assert.equal(await view.evalJS('!!document.querySelector("#foundation-feedback")'), false);
      assert.equal(await view.evalJS('document.activeElement.id'), 'foundation-answer');
    }
  }
}

async function main() {
  const view = await browser();
  try {
    for (const [width, height, touch] of [[390,844,true],[768,1024,true],[1024,768,true],[1440,1000,false]]) {
      await checkZoomAndKeyboard(view,width,height,touch);
    }
    await checkAnswerGates(view);
    assert.deepEqual(view.errors, []);
    console.log('Zoomed drag, pan, keyboard focus, language retention and blank-answer gates passed.');
  } finally {
    await view.close();
  }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
