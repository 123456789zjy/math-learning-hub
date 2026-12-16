const assert = require('node:assert/strict');
const {browser} = require('./browser-s1-upper.cjs');

const target = selector => 'document.querySelector('+JSON.stringify(selector)+')';
const rule = '[data-pie-rule]', reading = '[data-pie-reading]', focus = '[data-pie-focus]';
async function run(){
  const w=await browser();
  const open=async path=>{
    await w.navigate('/labs/s1/chapter-'+path+'/');
    await w.action('language','en');
  };
  const reveal=key=>w.action('reveal',key);
  const text=selector=>w.evalJS(target(selector)+'.textContent');
  const visible=selector=>w.evalJS('!!'+target(selector)+'?.getClientRects().length');
  const value=key=>'input[type=number][data-lab-control="'+key+'"]';
  const assertVisible=async (selector,shown=true)=>assert.equal(await visible(selector),shown,selector);
  const fits=async()=>assert.ok(await w.evalJS('document.documentElement.scrollWidth<=innerWidth+1'));
  const capture=async (width,name)=>{
    if(width!==1440||!process.env.MATH_HUB_SCREENSHOTS)return;
    await w.action('language','zh');
    await w.snap(name);
    await w.action('language','en');
  };

  try{
    for(const [width,height,mobile] of [[390,844,true],[768,1024,true],[1024,768,true],[1440,970,false]]){
      await w.size(width,height,mobile);

      await open('08/8.1-statistical-diagrams');
      await w.action('module',1);
      const sectors=()=>w.evalJS('Array.from(document.querySelectorAll(\'#lab-model path[d^="M201 158"]\'),p=>p.getAttribute("d"))');
      const before=await sectors();
      for(const section of [focus,reading,rule])await assertVisible(section,false);
      await reveal('focus');
      assert.equal(await w.evalJS(target(focus)+'.dataset.pieFocus'),'B');
      assert.deepEqual(await sectors(),before);
      await reveal('shares');
      assert.match(await text(reading),/B · 26\.67% · 96°/);
      await assertVisible(rule,false);
      await capture(width,'08-pie-after');
      await w.input(value('value'),'20');
      assert.notDeepEqual(await sectors(),before);
      assert.match(await text(reading),/31\.25% · 112\.5°/);
      await reveal('rule');
      assert.match(await text(rule),/× 360° = 112\.5°/);
      await w.input('select[data-lab-control=idx]','2');
      assert.equal(await w.evalJS(target(focus)+'.dataset.pieFocus'),'C');
      assert.equal(await w.evalJS('document.querySelectorAll("#lab-model [data-pie-focus]").length'),1);
      await w.action('teacher');
      await w.action('language','bi');
      await assertVisible(rule);
      await w.action('reset');
      for(const section of [focus,reading,rule])await assertVisible(section,false);
      await fits();

      await open('08/8.2-two-data-sets');
      assert.doesNotMatch(await text('#lab-model'),/Read bars on the left/);
      await reveal('axes');
      assert.match(await text('#lab-model'),/Read bars on the left/);
      assert.doesNotMatch(await text('#lab-model'),/48 × 50% = 24/);
      await reveal('derived-count');
      assert.match(await text('#lab-model'),/48 × 50% = 24/);

      await open('08/8.3-classifying-data');
      await w.action('module',1);
      await assertVisible('[data-classification-result]',false);
      await w.action('place','continuous');
      await assertVisible('[data-classification-result]',false);
      await reveal('classification');
      assert.match(await text('[data-classification-result]'),/Discrete data/);
      await w.action('item','1');
      await assertVisible('[data-classification-result]',false);
      await w.action('item','0');
      await assertVisible('[data-classification-result]',false);
      await reveal('classification');
      assert.match(await text('[data-classification-result]'),/Discrete data/);
      await reveal('classification');
      await assertVisible('[data-classification-result]',false);

      await open('08/8.5-stem-and-leaf');
      assert.doesNotMatch(await text('#lab-model'),/Key: 3/);
      await reveal('key');
      assert.match(await text('#lab-model'),/Key: 3 \| 2 means 32/);
      assert.doesNotMatch(await text('#lab-model'),/24, 28, 32, 32, 35, 47/);
      await reveal('complete');
      await reveal('decode');
      await reveal('place-value');
      await w.input(value('value'),'32');
      assert.match(await text('#lab-model'),/24, 32, 32, 32, 35, 47/);
      assert.match(await text('#lab-model'),/32 = 3 × 10 \+ 2/);
      await w.action('undo');
      assert.match(await text('#lab-model'),/24, 28, 32, 32, 35, 47/);

      await open('13/13.2-numerical-estimation');
      await assertVisible('[data-rounding-bounds]',false);
      await reveal('bounds');
      const guide=await w.evalJS(target('[data-rounding-bounds]')+'.getAttribute("d")');
      assert.match(await text('#lab-model'),/Adjacent multiples 12\.0 · 13\.0/);
      await w.input(value('amount'),'141');
      assert.notEqual(await w.evalJS(target('[data-rounding-bounds]')+'.getAttribute("d")'),guide);
      assert.doesNotMatch(await text('#lab-model'),/14\.1 ≈ 14\.0/);
      await reveal('result');
      assert.match(await text('#lab-model'),/14\.1 ≈ 14\.0/);

      await w.action('module',1);
      const estimate='[data-estimate]',exact='[data-estimate-exact]',comparison='[data-estimate-comparison]';
      for(const section of [estimate,exact,comparison])await assertVisible(section,false);
      await reveal('estimate');
      assert.match(await text(estimate),/13 \+ 5 \+ 10 = 28/);
      await assertVisible(exact,false);
      await assertVisible(comparison,false);
      await capture(width,'13-estimate-after');
      await reveal('comparison');
      assert.match(await text(comparison),/exceeds the budget/);
      await assertVisible(exact,false);
      await reveal('exact');
      assert.match(await text(exact),/27\.04/);
      await reveal('comparison');
      await assertVisible(comparison,false);
      await assertVisible(exact);
      await fits();

      await open('14/14.2-ratio');
      await assertVisible('[data-ratio-parts]',false);
      await reveal('parts');
      assert.match(await text('[data-ratio-parts]'),/A = 6 · B = 10/);
      await assertVisible('[data-ratio-comparison]',false);
      await capture(width,'14-ratio-after');
      await w.input(value('factor'),'3');
      assert.match(await text('[data-ratio-parts]'),/A = 9 · B = 15/);
      await reveal('comparison');
      assert.match(await text('[data-ratio-comparison]'),/3 : 5 = 9 : 15/);
      await w.input('select[data-lab-control=change]','add');
      assert.match(await text('[data-ratio-comparison]'),/3 : 5 ≠ 6 : 8/);

      await w.action('module',2);
      await assertVisible('[data-ratio-unit]',false);
      await reveal('unit');
      assert.match(await text('[data-ratio-unit]'),/90 ÷ 10 = 9/);
      await assertVisible('[data-ratio-shares]',false);
      await reveal('shares');
      assert.match(await text('[data-ratio-shares]'),/A = 27.*B = 45.*C = 18/);
      await w.input('select[data-lab-control=given]','difference');
      await w.input(value('b'),'3');
      assert.match(await text('#lab-model'),/incompatible with this ratio/);
      await assertVisible('[data-ratio-shares]',false);

      await open('14/14.4-proportion');
      const geometry='[data-proportion-guides]',evidence='[data-proportion-evidence]',result='[data-proportion-invariant]';
      for(const section of [geometry,evidence,result])await assertVisible(section,false);
      await reveal('guides');
      const original=await w.evalJS(target(geometry)+'.getAttribute("d")');
      await w.input(value('x'),'6');
      assert.notEqual(await w.evalJS(target(geometry)+'.getAttribute("d")'),original);
      await reveal('evidence');
      assert.match(await text(evidence),/y ÷ x888/);
      await assertVisible(result,false);
      await w.action('undo');
      assert.equal(await w.evalJS(target(geometry)+'.getAttribute("d")'),original);
      await assertVisible(evidence);
      await reveal('invariant');
      assert.match(await text(result),/quotient of the two quantities stays constant/);
      await w.input('select[data-lab-control=kind]','fee');
      assert.match(await text(result),/quotient changes with x/);
      await fits();
      console.log('Ch8, 13, 14 staged disclosures, live data, reset and history:',width,'px');
    }
    assert.deepEqual(w.errors,[]);
  }finally{await w.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1});
