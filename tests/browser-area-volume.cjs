const assert = require('node:assert/strict');
const {browser} = require('./browser-s1-upper.cjs');

const chapters = [
  ['s2', '13', ['13.1-arc-lengths', '13.2-areas-of-sectors', '13.3-circular-cylinders',
    '13.4-volumes-of-circular-cylinders', '13.5-total-surface-areas-of-right-circular-cylinders']],
  ['s3', '04', ['4.1-pyramids', '4.2-circular-cones', '4.3-spheres', '4.4-similar-figures']]
];
const displays = [[390, 844, true], [768, 1024, true], [1024, 768, true], [1440, 1000, false]];
const selectedChapters = process.argv.length > 2 ? chapters.filter(([form]) => process.argv.includes(form)) : chapters;

async function main() {
  const w = await browser();
  const stats = {sectionViews: 0, modules: 0, questionViews: 0, reviewViews: 0, orbitChecks: 0};
  const count = selector => w.evalJS('document.querySelectorAll(' + JSON.stringify(selector) + ').length');
  const html = selector => w.evalJS('document.querySelector(' + JSON.stringify(selector) + ')?.innerHTML');
  const style = selector => w.evalJS('document.querySelector(' + JSON.stringify(selector) + ')?.textContent');
  async function fit(context) {
    const metrics = await w.evalJS(`[innerWidth, document.documentElement.scrollWidth,
      [...document.querySelectorAll('svg.upper-diagram')].filter(el =>
        el.getBoundingClientRect().right > innerWidth + 1).map(el => el.getAttribute('aria-label'))]`);
    assert.ok(metrics[1] <= metrics[0] + 1 && !metrics[2].length, context + ' – ' + JSON.stringify(metrics));
    assert.ok(!(await html('#lab-model'))?.match(/(?:NaN|Infinity)/), context);
  }
  async function fitDrawings(context) {
    const clipped = await w.evalJS(`Array.from(document.querySelectorAll('#lab-model svg.upper-diagram'), svg => {
      const box = svg.getBBox(), view = svg.viewBox.baseVal;
      return [svg.getAttribute('aria-label'), box.x, box.y, box.x + box.width, box.y + box.height, view.width, view.height];
    }).filter(([,x,y,right,bottom,width,height]) => x < -1 || y < -1 || right > width + 1 || bottom > height + 1)`);
    assert.deepEqual(clipped, [], context + ' geometry fits its own drawing viewport');
  }
  async function extremeInputs(context) {
    const controls = await w.evalJS(`Array.from(document.querySelectorAll('#lab-model [type=number][data-lab-control]'),
      node => [node.dataset.labControl, node.min, node.max])`);
    for (const end of [1,2]) {
      for (const [key, min, max] of controls) {
        await w.input('[type=number][data-lab-control="' + key + '"]', end === 1 ? min : max);
      }
      await fitDrawings(context);
    }
  }
  async function keyed(selector, key) {
    await w.evalJS(`document.querySelector(${JSON.stringify(selector)}).focus({preventScroll:true})`);
    await w.send('Input.dispatchKeyEvent', {type: 'keyDown', key});
    await w.send('Input.dispatchKeyEvent', {type: 'keyUp', key});
  }
  async function seededAnswers(form, section, levels, seed) {
    return w.evalJS(`(() => {
      const random = () => {
        let seed = ${seed};
        return () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);
      };
      const roll = random();
      const all = AreaVolumeLabs[${JSON.stringify(form)}].sections;
      const entries = ${section === null ? 'all' : '[all[' + section + ']]'};
      const questions = entries.flatMap(entry => ${JSON.stringify(levels)}.map(level => entry.generate(roll, level)));
      Math.random = random();
      return questions.map(q => q.options ? {option: q.options.findIndex(option => q.grade(option))} : {number: String(q.answer)});
    })()`);
  }
  async function exercisePractice(context, form, section) {
    await w.action('practice-open');
    for (const level of [0, 1, 2]) {
      const [correct] = await seededAnswers(form, section, [level], 654321 + level);
      await w.action('level', level);
      assert.ok(await count('#practice svg'), context + ' practice diagram');
      assert.equal(await count('#practice .upper-correct, #practice .upper-incorrect'), 0);
      const before = await style('#practice > p');
      await w.action('submit');
      assert.ok((await style('[data-practice-message]')).trim(), context + ' blank response');
      await w.action('hint');
      assert.ok((await style('#practice .lab-caption')).trim(), context + ' hint');
      await w.action('language', 'en');
      assert.equal(await w.evalJS('document.documentElement.lang'), 'en');
      await w.action('language', 'zh');
      await w.action('language', 'bi');
      assert.equal(await style('#practice > p'), before, context + ' retains the current question');
      if (correct.option !== undefined) {
        assert.ok(correct.option >= 0, context + ' has a gradeable option');
        await w.action('option', correct.option);
      } else await w.input('[data-upper-answer]', correct.number);
      await w.action('submit');
      assert.equal(await count('#practice .upper-correct'), 1, context + ' correct answer is accepted');
      const feedback = await style('#practice .upper-correct, #practice .upper-incorrect');
      await w.action('teacher');
      assert.equal(await count('#practice'), 0);
      assert.equal(await w.evalJS('getComputedStyle(document.querySelector(".chapter-nav")).display'), 'none');
      await fit(context + ' presentation mode');
      await w.action('teacher');
      assert.equal(await style('#practice .upper-correct, #practice .upper-incorrect'), feedback);
      await fit(context + ' practice ' + level);
      stats.questionViews++;
    }
  }
  async function exerciseOrbit(context, touch) {
    const orbit = '[data-lab-orbit]';
    const initial = await html(orbit);
    await w.drag(orbit, [76, 35], touch);
    assert.notEqual(await html(orbit), initial, context + ' drag rotates');
    await w.action('undo');
    assert.equal(await html(orbit), initial, context + ' undo restores view');
    await w.action('redo');
    assert.notEqual(await html(orbit), initial, context + ' redo rotates');
    await keyed(orbit, 'Home');
    assert.equal(await html(orbit), initial, context + ' Home restores the standard camera');
    await keyed(orbit, 'ArrowRight');
    assert.notEqual(await html(orbit), initial, context + ' keyboard rotates');
    await w.action('reset');
    assert.equal(await html(orbit), initial, context + ' reset restores view');
    stats.orbitChecks++;
  }
  async function exerciseClassroom(form, index, context, touch) {
    const number = key => '[type=number][data-lab-control=' + key + ']';
    const read = selector => w.evalJS(`document.querySelector(${JSON.stringify(selector)}).value`);
    const result = () => w.evalJS('[...document.querySelectorAll("#lab-model [data-lab-result]")].at(-1)?.textContent');
    if (form === 's2' && index === 0) {
      await w.input(number('r'), '5');
      await w.input(number('angle'), '120');
      await w.action('reveal', 'measure');
      assert.match(await result(), /10\.5 cm/);
      await w.input(number('angle'), '240');
      assert.match(await result(), /20\.9 cm/);
      await w.action('undo');
      assert.equal(await read(number('angle')), '120');
      assert.match(await result(), /10\.5 cm/);
      if (touch) await w.snap('13.1-angle-arc-reveal');
      await w.action('reset');
      assert.equal(await count('#lab-model [data-lab-result]'), 0, context + ' resets reveal');
    } else if (form === 's2' && index === 1) {
      await w.action('module', 1);
      await w.action('reveal', 'ring-angle');
      assert.match(await style('#lab-model svg'), /θ = 90°/);
      await w.action('reveal', 'ring-area');
      assert.equal(await count('.annular-parts figure'), 3);
      assert.match(await result(), /49π4.*−.*9π4.*10π cm².*31\.4 cm²/);
      await w.input(number('angle'), '270');
      assert.match(await result(), /30π cm².*94\.2 cm²/);
      await w.action('reset');
      await w.input('select[data-lab-control=angle-source]', 'arc');
      await w.action('reveal', 'ring-area');
      assert.doesNotMatch(await result(), /31\.4 cm²/);
      await w.action('reveal', 'ring-angle');
      assert.match(await style('#lab-model'), /7π2.*14π.*360° = 90°/);
      await w.input(number('r'), '5');
      assert.match(await style('#lab-model svg'), /θ = 126°/);
      if (touch) await w.snap('13.2-annular-outer-minus-inner');
      await fitDrawings(context + ' annular sector');
      await w.action('reset');
      await w.action('module', 0);
    } else if (form === 's2' && index === 4) {
      await w.action('layout', 'rim');
      const closed = await html('#lab-model .upper-diagram');
      await w.input(number('unroll'), '100');
      assert.notEqual(await html('#lab-model .upper-diagram'), closed, context + ' unrolls the rim');
      await w.action('layout', 'solid');
      await w.input(number('unfold'), '100');
      await w.action('camera', 'front');
      await w.action('reveal', 'measure');
      await w.action('reveal', 'area');
      assert.match(await result(), /96π cm²/);
      if (touch) await w.snap('13.5-net-area-reveal');
      await fit(context + ' net revealed');
      await w.action('reset');
    } else if (form === 's3' && index === 0) {
      await w.action('reveal', 'height');
      await w.action('reveal', 'elevation');
      await w.action('reveal', 'volume');
      assert.match(await result(), /48 cm³/);
      assert.equal(await count('#lab-model [data-right-angle]'), 1, context + ' projected foot mark');
      await w.input(number('x'), '6');
      assert.match(await style('#lab-model'), /outside the base/);
      assert.match(await result(), /48 cm³/);
      await w.drag('[data-lab-point=apex]', [-48, 0], touch);
      assert.ok(Number(await read(number('x'))) < 6, context + ' draggable apex changes position');
      assert.match(await result(), /48 cm³/);
      if (touch) await w.snap('4.1-pyramid-height-reveal');
      await fit(context + ' pyramid and side view');
      await w.action('reset');
    } else if (form === 's3' && index === 1) {
      await w.action('reveal', 'measure');
      assert.equal(await count('#lab-model [data-right-angle]'), 1, context + ' cone height is marked perpendicular');
      await w.action('reset');
    } else if (form === 's3' && index === 3) {
      await w.input('select[data-lab-control=kind]', 'solid');
      await w.input(number('k'), '2');
      await w.action('reveal', 'measures');
      const ratio = await result();
      assert.match(ratio, /²?\s*= 4/);
      assert.match(ratio, /³?\s*= 8/);
      if (touch) await w.snap('4.4-solid-ratios-reveal');
      await fit(context + ' similar solids');
      await w.action('reset');
    }
  }
  async function checkReview(route, form, total, width) {
    await w.navigate(route + 'review/');
    assert.ok((await style('.lab-title')).startsWith(form.toUpperCase()));
    assert.equal(await count('[data-review-action="tab-past"], [data-review-action="mock-past"]'), 0);
    const answers = await seededAnswers(form, null, [1,2], 923488);
    await w.review('mock-start');
    for (let i = 1; i <= total; i++) {
      assert.equal(await style('.review-mock-position'), i + ' / ' + total);
      assert.ok(await count('.review-mock-question svg'), route + ' review diagram ' + i);
      await fit(route + ' review ' + i);
      if (i === 1) {
        const before = await style('.review-mock-question h3');
        await w.action('language', 'en');
        await w.action('language', 'bi');
        assert.equal(await style('.review-mock-question h3'), before);
        await w.review('mock-submit');
        assert.equal(await style('.review-mock-position'), '1 / ' + total);
        if (width === 1024) await w.snap(form + '-area-volume-review');
      }
      const answer = answers[i - 1];
      if (answer.option !== undefined) {
        assert.ok(answer.option >= 0, route + ' has a gradeable review option');
        await w.review('mock-option-' + answer.option);
      } else await w.input('[data-review-mock-input]', answer.number);
      await w.review('mock-submit');
    }
    assert.equal(await count('.review-mock-result'), total);
    assert.ok((await style('.review-panel')).includes(total + ' / ' + total), route + ' scores each correct answer');
    await fit(route + ' review results');
    stats.reviewViews++;
  }
  try {
    for (const [width, height, mobile] of displays) {
      await w.size(width, height, mobile);
      await w.navigate('/index.html', 'document.querySelector("#form-grid .section-live") !== null');
      for (const [form, number, sections] of selectedChapters) {
        assert.equal(await count('#panel-' + form + ' .section-live[href*="/chapter-' + number + '/"]'), sections.length + 1);
      }
      for (const [form, number, sections] of selectedChapters) {
        const route = '/labs/' + form + '/chapter-' + number + '/';
        await w.navigate('/forms/' + form + '.html', 'document.querySelector(".knowledge-link") !== null');
        assert.equal(await count('.knowledge-link[href*="/chapter-' + number + '/"]'), sections.length + 1);
        for (const [index, section] of sections.entries()) {
          const context = section + ' at ' + width;
          await w.navigate(route + section + '/');
          await w.action('language', 'bi');
          assert.ok((await style('.lab-title')).startsWith(form.toUpperCase() + ' ' + Number(number) + '.'));
          assert.equal(await count('.chapter-nav a'), sections.length + 1);
          assert.equal(await count('.chapter-nav a[aria-current=page]'), 1);
          assert.equal(await count('#lab-model [data-lab-result]'), 0, context + ' starts before formula reveal');
          const modules = await count('[data-lab-action=module]');
          for (let i = 0; i < modules; i++) {
            await w.action('module', i);
            assert.ok(await count('#lab-model svg'), context + ' model ' + i);
            await fit(context + ' model ' + i);
            const reveals = await w.evalJS('Array.from(document.querySelectorAll("#lab-model [data-lab-action=reveal]"), el => el.dataset.value)');
            if (width === 1024) {
              for (const reveal of reveals) await w.action('reveal', reveal);
              await extremeInputs(context + ' model ' + i);
              await w.action('reset');
            } else if (reveals[0]) {
              await w.action('reveal', reveals[0]);
              await fit(context + ' revealed model ' + i);
              await w.action('reveal', reveals[0]);
              await fit(context + ' hidden model ' + i);
            }
            if (i === 0 && (width === 1440 || width === 1024 || width === 390 && index === 0)) {
              await w.snap(section + '-' + width);
            }
            stats.modules++;
          }
          await w.action('module', 0);
          if (await count('[data-lab-orbit]') && [1024,1440].includes(width)) await exerciseOrbit(context, mobile);
          if (form === 's2' && index === 0 && [390,1440].includes(width)) {
            const angle = '[type=number][data-lab-control=angle]';
            const previous = await w.evalJS(`document.querySelector('${angle}').value`);
            await w.drag('[data-lab-point=angle]', [55, 40], mobile);
            assert.notEqual(await w.evalJS(`document.querySelector('${angle}').value`), previous, context + ' sector handle drag');
          }
          if ([1024,1440].includes(width)) await exerciseClassroom(form, index, context, mobile);
          await exercisePractice(context, form, index);
          stats.sectionViews++;
        }
        await checkReview(route, form, sections.length * 2, width);
      }
    }
    assert.deepEqual(w.errors, []);
    console.log(JSON.stringify(stats));
  } finally {
    await w.close();
  }
}

main().catch(error => {console.error(error); process.exitCode = 1;});
