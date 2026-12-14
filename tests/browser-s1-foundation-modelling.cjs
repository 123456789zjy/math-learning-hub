const assert = require('node:assert/strict');
const {browser} = require('./browser-s1-upper.cjs');

async function run() {
  const w = await browser();
  const root = '.foundation-model ';
  const selector = code => root+'[data-model="'+code+'"]';
  const click = code => w.click(selector(code));
  const field = (name,value) => w.input(root+'[data-parameter="'+name+'"]',String(value));
  const content = () => w.evalJS("document.querySelector('.foundation-model').innerText");
  const place = async (card,zone) => {await click(card); await click(zone);};
  const net = async () => Number((await w.evalJS("document.querySelector('[data-counter-net]').textContent")).split(' = ')[1].replace('−','-'));
  const count = async sign => w.evalJS("Array.from(document.querySelectorAll('.foundation-model [data-model^=\"take:\"]')).filter(n=>n.textContent==="+JSON.stringify(sign)+").length");
  const take = async sign => {
    const id=await w.evalJS("Array.from(document.querySelectorAll('.foundation-model [data-model^=\"take:\"]')).find(n=>n.textContent==="+JSON.stringify(sign)+").dataset.model");
    await place(id,'remove-counter');
  };
  const tokens = async sign => {
    for(const token of ['x',sign,'gap'])await place('ribtoken:'+token,'ribexpr');
  };
  const equation = async arr => {
    for(const [i,t] of arr.entries())await place('ribterm:'+t,'eqslot:'+i);
  };
  try {
    for(const [width,height] of [[390,844],[768,1024],[1024,768],[1440,960]]){
      await w.size(width,height,width<1400);
      await w.navigate('/labs/s1/chapter-01/1.3-hcf-lcm/');
      await w.click('[data-foundation="lang:en"]');
      await field('a',1);await click('reveal');assert.match(await content(),/1 has no prime factors/);
      await field('count',2);await field('a',7);await field('b',11);
      await field('view','matching');await w.input('[data-candidate]','154');await click('check-common');
      assert.match(await content(),/Every input passes/);await click('keep-candidate');
      await click('optimal');assert.match(await content(),/L.C.M. = 77/);
      await field('mode','hcf');await click('optimal');assert.match(await content(),/H.C.F. = 1/);
      await w.navigate('/labs/s1/chapter-02/2.2-directed-add-subtract/');
      await w.click('[data-foundation="lang:en"]');
      for(const a of [2,-1,-2]){
        await field('a',a);
        assert.equal(await net(),a);
        const missing=3-await count('−1');
        for(let i=0;i<missing+1;i++)await click('zero-pair');
        assert.equal(await net(),a);
        await take('+1'); assert.equal(await net(),a);
        for(let i=1;i<=3;i++){await take('−1');assert.equal(await net(),a+i);}
        await take('−1'); assert.equal(await net(),a+3);
        assert.equal(await w.evalJS("Number(document.querySelector('[data-counter-position]').dataset.counterPosition)"),a+3);
        if(a===2&&width===1024)await w.snap('foundation-2-2-subtract-by-removing',true);
      }
      await field('a',0);await field('b',0);assert.equal(await net(),0);
      await field('b',0.5);assert.match(await content(),/half integers/);
      await field('b',-2);await field('op','+');await click('add-operand');assert.equal(await net(),-1);
      await w.navigate('/labs/s1/chapter-04/4.2-applications/');
      const buildTerm=async parts=>{
        for(const t of parts)await place('ribtoken:'+t,'ribexpr');
      };
      await place('setx','ribbon:people');
      await buildTerm(['pooled','times','x']);assert.match(await content(),/every person/);
      await click('ribback');await click('ribback');await click('ribback');
      await buildTerm(['rate','times','x']);await equation(['zero','plus','long','total']);
      assert.match(await content(),/one-time fee is missing/);
      await place('ribterm:short','eqslot:0');await click('swap-equation');
      await w.input('[data-ribbon-answer]','7');await click('ribanswer');assert.match(await content(),/quantity is correct/);
      await field('qty',10);await w.input('[data-ribbon-answer]','10');await click('ribanswer');assert.match(await content(),/quantity is correct/);
      if(width===1024)await w.snap('foundation-4-2-fixed-fee-built',true);
      await click('ribbons');await field('mode',2);await field('a',3);await field('qty',7);
      await place('setx','ribbon:short');await buildTerm(['x','plus','rate']);assert.match(await content(),/6 or 12/);
      await click('ribback');await click('ribback');await place('ribtoken:times','ribexpr');await place('ribtoken:rate','ribexpr');
      await equation(['short','plus','long','total']);await w.input('[data-ribbon-answer]','21');await click('ribanswer');assert.match(await content(),/quantity is correct/);
      await place('setx','ribbon:long');await buildTerm(['x','divide','rate']);
      assert.ok(await w.evalJS("!!document.querySelector('[data-model=ribexpr] .frac')"));
      await equation(['long','plus','short','total']);await click('swap-equation');await w.input('[data-ribbon-answer]','21');await click('ribanswer');assert.match(await content(),/quantity is correct/);
      if(width===1024)await w.snap('foundation-4-2-ratio-long-as-x',true);
      await click('ratio-challenge');await place('setx','ribbon:long');await buildTerm(['x','divide','rate']);await equation(['long','plus','short','total']);
      await w.input('[data-ribbon-answer]','6');await click('ribanswer');assert.match(await content(),/quantity is correct/);
      await field('mode',1);
      assert.ok(!(await content()).includes('= 14 cm'));
      if(width===1024)await w.snap('foundation-4-2-initial',true);
      const delta=await w.evalJS(`(()=>{
        const from=document.querySelector('[data-model="setx"]');
        from.scrollIntoView({block:'center',behavior:'instant'});
        const rect=el=>{const r=el.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2];};
        const a=rect(from),b=rect(document.querySelector('[data-model="ribbon:short"]'));
        return [b[0]-a[0],b[1]-a[1]];
      })()`);
      await w.drag(selector('setx'),delta,width<1400);
      await tokens('minus');
      assert.match(await content(),/other length is 4/);
      if(width===1024)await w.snap('foundation-4-2-wrong-sign',true);
      await click('ribback');await click('ribback');await place('ribtoken:plus','ribexpr');await place('ribtoken:gap','ribexpr');
      await equation(['short','plus','short','total']);assert.match(await content(),/omit the extra/);
      await place('ribterm:long','eqslot:2');assert.match(await content(),/represents both/);
      await click('reveal');await click('reveal');assert.match(await content(),/14 cm/);
      if(width===1024)await w.snap('foundation-4-2-short-x',true);
      await place('setx','ribbon:long');await tokens('minus');await click('swap-equation');
      await equation(['long','plus','long','total']);assert.match(await content(),/twice/);
      await place('ribterm:short','eqslot:0');assert.match(await content(),/represents both/);
      if(width===1024)await w.snap('foundation-4-2-long-x',true);
      await w.click('[data-foundation="practice"]');await w.click('[data-foundation="transfer"]');
      await place('setx','ribbon:long');await tokens('minus');await equation(['short','plus','long','total']);
      await w.input('[data-ribbon-answer]','18');await click('ribanswer');assert.match(await content(),/which ribbon/);
      await w.input('[data-ribbon-answer]','13');
      await w.click('[data-foundation="lang:zh"]');
      assert.equal(await w.evalJS("document.querySelector('[data-ribbon-answer]').value"),'13');
      await w.click('[data-foundation="lang:en"]');await click('ribanswer');assert.match(await content(),/length is correct/);
      if(width===1024)await w.snap('foundation-4-2-transfer',true);
      await w.click('[data-foundation="lang:bi"]');assert.match(await content(),/13/);
      await click('transfer');await click('reset');await click('transfer');assert.equal(await w.evalJS("document.querySelector('[data-ribbon-answer]').value"),'13');
      assert.equal(await w.evalJS('document.documentElement.scrollWidth>innerWidth+1'),false);
      console.log(width,'px: signed counter operations, both definitions of x, invalid and equivalent equations, transfer and preservation passed');
    }
    assert.deepEqual(w.errors,[]);
  }finally{await w.close();}
}
run().catch(error=>{console.error(error);process.exitCode=1;});
