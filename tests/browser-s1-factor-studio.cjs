// Start the local site and Chrome as in browser-s1-upper.cjs.
const assert = require('node:assert/strict');
const { browser } = require('./browser-s1-upper.cjs');

async function run() {
  const page = await browser();
  const model = key => '[data-model="' + key + '"]';
  const click = key => page.click(model(key));
  const language = code => page.click('[data-foundation="lang:' + code + '"]');
  const read = selector => page.evalJS('document.querySelector(' + JSON.stringify(selector) + ')?.textContent.trim()');
  const count = selector => page.evalJS('document.querySelectorAll(' + JSON.stringify(selector) + ').length');
  const leaves = () => page.evalJS('[...document.querySelectorAll("#tree button.branch")].map(node => +node.textContent)');
  const fits = async () => {
    const problems = await page.evalJS(`[...document.querySelectorAll('.factor-studio :is(button,input,.dot-evidence,.power-line)')]
      .filter(node=>node.getBoundingClientRect().right>innerWidth+1 || node.getBoundingClientRect().left < -1)
      .map(node=>node.outerHTML.slice(0,100))`);
    assert.deepEqual(problems, []);
  };
  const dragTo = async (key, target, touch) => {
    const difference = await page.evalJS(`(() => {
      const centre = selector => {
        const box = document.querySelector(selector).getBoundingClientRect();
        return [box.left+box.width/2, box.top+box.height/2];
      };
      const origin=centre('${model(key)}');
      return centre('${model(target)}').map((coord, i) => coord - origin[i]);
    })()`);
    await page.drag(model(key), difference, touch);
  };

  try {
    for (const [width,height,touch] of [[390,844,true],[768,1024,true],[1024,768,true],[1440,900,false]]) {
      await page.size(width,height,touch);
      await page.navigate('/labs/s1/chapter-01/1.2-prime-factorization/');
      await language('zh');
      assert.equal(await count('.bead'),36);
      assert.equal(await count('.bead.rem'),1);
      assert.equal(await count('#factors,#result,.saved-tree'),0);
      await fits();
      await click('apply');
      assert.match(await read('.factor-notice'), /還剩 1/);
      assert.deepEqual(await leaves(), [36]);
      await page.drag('[data-grip]', [-18,0], touch);
      assert.match(await read('.dot-evidence .math'), /36 = 4 × 9/);
      await click('undo');
      assert.equal(await count('.bead.rem'),1);
      await click('redo');
      await page.drag(model('apply'), [30, -65], touch);
      assert.deepEqual(await leaves(), [36]);
      await dragTo('apply', 'leaf:0', touch);
      assert.deepEqual(await leaves(), [4,9]);
      await click('leaf:1');
      assert.equal(await count('.bead'),9);
      await click('reveal');
      await dragTo('split:3', 'leaf:1', touch);
      assert.deepEqual(await leaves(), [4,3,3]);
      await click('split:2');
      assert.equal(await count('#result'),0);
      await click('result');
      assert.equal(await read('#result'), '36 = 22 × 32');
      assert.equal(await count('#result sup'),2);
      await click('pin-tree');
      const saved = await read('.saved-tree .factor-tree');
      await click('reveal');
      await click('split:6');
      await click('leaf:1');
      await dragTo('split:2', 'leaf:0',touch);
      assert.deepEqual(await leaves(), [6,6]);
      await click('split:2');
      assert.deepEqual(await leaves(), [6,2,3]);
      await click('compare-trees');
      assert.deepEqual(await page.evalJS('[...document.querySelectorAll(".pairing tbody tr")].map(row => row.textContent)'), ['221','321']);
      await click('undo');
      assert.deepEqual(await leaves(), [6,6]);
      await click('redo');
      await language('bi');
      await fits();
      await click('split:2');
      assert.deepEqual(await leaves(), [2,3,2,3]);
      assert.deepEqual(await page.evalJS('[...document.querySelectorAll(".pairing tbody tr")].map(row => row.textContent)'), ['222','322']);
      assert.equal(await read('.saved-tree .factor-tree'),saved);
      await language('en');
      await page.input('#number', 1);
      assert.equal(await count('.saved-tree,#factors,#result'),0);
      await click('reveal');
      assert.match(await read('#factors'),/Neither prime nor composite/);
      for (const number of [13,35,37,48]) {
        await page.input('#number', number);
        await click('reveal');
        assert.match(await read('#factors'),number===13 || number===37 ? /Prime/ : /Composite/);
      }
      await page.input('#width',1);
      await click('apply');
      assert.match(await read('.factor-notice'),/unchanged/);
      assert.deepEqual(await leaves(), [48]);
      for (let step = 0; step < 4; step++) await click('split:2');
      await click('result');
      assert.deepEqual(await leaves(),[2,2,2,2,3]);
      assert.equal(await read('#result sup'),'4');
      await click('powers');
      assert.equal(await count('.power-terms b'),6);
      assert.equal(await count('#power sup'),0);
      await click('more');
      await click('power-reveal');
      assert.equal(await read('#power sup'),'4');
      assert.doesNotMatch(await read('#power'),/81/);
      await click('power-reveal');
      assert.match(await read('#power'),/12[\s\S]*81/);
      await page.input('#base', 2);
      await page.input('#exponent', 2);
      assert.equal(await count('.power-form'), 2);
      assert.equal(await page.evalJS('Array.from(document.querySelectorAll(".power-form")).every(node=>node.textContent.endsWith(" = 4"))'),true);
      await click('more');
      assert.match(await read('#power'),/= 6[\s\S]*= 8/);
      await page.input('#exponent',1);
      assert.match(await read('#power'),/= 2[\s\S]*= 2/);
      await page.input('#exponent',6);
      await page.input('#base',9);
      await language('bi');
      await fits();
      assert.match(await read('#power'),/531441/);
      await click('factors');
      assert.deepEqual(await leaves(), [2,2,2,2,3]);
      await click('reset');
      assert.deepEqual(await leaves(), [36]);
      assert.equal(await count('.saved-tree,#factors,#result'),0);
    }

    // Exercise the complete range of integer row widths. Use repeated subtraction
    // to check both the displayed arithmetic and the real rendered arrangement.
    const cases = await page.evalJS(`(() => {
      const field = (id, value) => {
        const input = document.getElementById(id);
        input.value = value;
        input.dispatchEvent(new Event('change',{bubbles:true}));
      };
      let tested = 0;
      for (let n=1; n<=100; n++) {
        field('number',n);
        for (let w=1; w<=n; w++) {
          field('width',w);
          let rest=n,rows=0;
          while (rest>=w) { rest-=w; rows++; }
          const split = !!document.querySelector('[data-object=apply]');
          if (split !== (!rest && w>1 && rows>1) ||
            document.querySelectorAll('.bead').length!==n ||
            document.querySelectorAll('.bead.rem').length!==rest ||
            document.querySelector('.dot-evidence .math').textContent.trim() !==
              n+' = '+w+' × '+rows+(rest?' + '+rest:'')) return {n,w,rest,rows};
          tested++;
        }
      }
      return tested;
    })()`);
    assert.equal(cases,5050);
    assert.deepEqual(page.errors, []);
    console.log('S1 1.2 F1–F3 passed across 4 viewports, including '+cases+' arrangements.');
  } finally {
    await page.close();
  }
}

run().catch(error => {console.error(error);process.exitCode=1;});
