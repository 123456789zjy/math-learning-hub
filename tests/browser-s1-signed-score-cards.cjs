const assert=require('node:assert/strict');
const {browser}=require('./browser-s1-upper.cjs');

async function run(){
  const page=await browser();
  const action=k=>page.click('[data-model="'+k+'"]');
  const parameter=(key,value)=>page.input('[data-parameter="'+key+'"]',value);
  const read=selector=>page.evalJS('document.querySelector('+JSON.stringify(selector)+').innerText');
  try{
    for(const width of [390,1024,1440]){
      await page.size(width,850,width<500);
      await page.navigate('/labs/s1/chapter-02/2.3-directed-multiply-divide/');
      await page.click('[data-foundation="lang:en"]');
      assert(!(await page.evalJS('!!document.querySelector(".foundation-model .info")')));
      await action('predict-score:1');
      const source='[data-model="score:2"]';
      await page.evalJS('document.querySelector('+JSON.stringify(source)+').scrollIntoView({block:"center",behavior:"instant"})');
      const delta=await page.evalJS('(()=>{const center=s=>{const r=document.querySelector(s).getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]};const a=center(\'[data-model="score:2"]\'),b=center(\'[data-model="score-target"]\');return b.map((v,i)=>v-a[i]);})()');
      await page.drag(source,delta,width<500);
      assert.match(await read('[data-score-tally]'),/1 \/ 2.*−9.*−6/);
      await page.click('[data-foundation="lang:bi"]');
      await action('score:0');await action('score-target');
      assert.match(await read('[data-score-tally]'),/2 \/ 2.*−9.*−3/);
      assert.match(await read('[data-score-prediction]'),/matches/);
      await action('undo');assert.match(await read('[data-score-tally]'),/1 \/ 2/);
      await action('redo');await action('reveal');
      assert.match(await read('.foundation-model .info'),/6/);
      await parameter('op','÷');await parameter('dividend',5);await parameter('a',-2);
      await parameter('trialNumerator',-5);await parameter('trialDenominator',2);
      await action('test-quotient');
      assert.match(await read('[data-score-check]'),/= 5 = 5/);
      await action('reveal');assert((await read('.foundation-model .info')).includes('−'));
      await parameter('a',0);await action('reveal');assert.match(await read('.foundation-model .info'),/None produces/);
      await parameter('dividend',0);await action('reveal');assert.match(await read('.foundation-model .info'),/no unique/);
      await parameter('a',4);await action('reveal');assert.match(await read('.foundation-model .info'),/0/);
      await action('reset');assert.match(await read('[data-score-tally]'),/0 \/ 2/);
      assert(!(await page.evalJS('document.documentElement.scrollWidth>innerWidth')));
      assert.deepEqual(page.errors,[]);
    }
    console.log('Score card drag, undo, translation, fractional division and zero cases passed at 390, 1024 and 1440 px.');
  }finally{await page.close();}
}
run().catch(error=>{console.error(error);process.exitCode=1;});
