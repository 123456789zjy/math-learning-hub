const assert = require('node:assert/strict');
const {browser} = require('./browser-s1-upper.cjs');

async function run() {
  const w = await browser();
  const route = '/labs/s1/chapter-14/14.4-proportion/';
  const input = key => '[type=number][data-lab-control="'+key+'"]';
  const handle = 'circle[data-lab-point=changedWidth]';
  const outlines = () => w.evalJS(`Object.fromEntries(Array.from(
    document.querySelectorAll('[data-area-outline]'), rect =>
      [rect.dataset.areaOutline, ['x','y','width','height'].map(key => Number(rect.getAttribute(key)))]
  ))`);
  const close = (a,b) => assert.ok(Math.abs(a-b)<1e-8, a+' vs '+b);
  try {
    for (const [width,height,touch] of [[390,844,true],[768,1024,true],[1024,768,true],[1440,970,false]]) {
      await w.size(width,height,touch);
      await w.navigate(route);
      await w.action('module',1);
      await w.input(input('area'),24);
      await w.input(input('x'),4);
      for (const p of [0,25,-20,-50,100]) {
        await w.input(input('change'),p);
        const {original,changed} = await outlines();
        close(original[0],changed[0]);
        close(original[1]+original[3],changed[1]+changed[3]);
        close(original[2]/original[3],4/6);
        close(changed[2]/original[2],(100+p)/100);
        close(changed[3]/original[3],100/(100+p));
        close(original[2]*original[3],changed[2]*changed[3]);
        assert.ok(changed[0]+changed[2]<=576 && changed[1]>=0);
      }
      await w.input(input('change'),25);
      const before=await outlines();
      await w.action('reveal','percent');
      assert.match(await w.evalJS('document.querySelector("#lab-model").textContent'),/[−-]20%/);
      for (const lang of ['en','bi','zh']) {
        await w.action('language',lang);
        assert.deepEqual(await outlines(),before);
      }
      await w.drag(handle,[24,0],touch);
      assert.notDeepEqual((await outlines()).changed,before.changed);
      assert.deepEqual((await outlines()).original,before.original);
      await w.action('undo');
      assert.deepEqual(await outlines(),before);
      if(width===1024)await w.snap('s1-nov30-14-4-after');
      console.log(width,'px · preserved area, reference dimensions, drag, undo and languages');
    }
    assert.deepEqual(w.errors,[]);
  } finally {await w.close();}
}
run().catch(error=>{console.error(error);process.exitCode=1;});
