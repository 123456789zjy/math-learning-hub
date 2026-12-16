'use strict';
const assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright');
const {build,levels}=require('../labs/s1/chapter-08/8.2-two-data-sets/practice');
const url=(process.env.MLH_BASE_URL||'http://127.0.0.1:4697')+'/labs/s1/chapter-08/8.2-two-data-sets/';
(async()=>{
  const browser=await (process.env.WEBKIT?webkit.launch():chromium.launch({channel:'chrome'}));
  try{
    console.log(browser.version());
    for(const [width,height] of [[390,844],[768,1024],[1024,768],[1440,900]]){
      const touch=width<1400;
      const p=await browser.newPage({viewport:{width,height},hasTouch:touch});
      p.setDefaultTimeout(4000);
      const errors=[];
      p.on('pageerror',e=>errors.push(e.message));
      const click=node=>touch?node.tap():node.click();
      const act=(key,value)=>click(p.locator('[data-lab-action="'+key+'"]'+(value==null?'':'[data-value="'+value+'"]')).first());
      await p.goto(url);
      assert.deepEqual(errors,[]);
      await act('practice-open');
      const practice=p.locator('#practice');
      const score=()=>practice.locator('[data-practice-score]').innerText();
      const marker=i=>practice.locator('[data-mark="'+i+'"]');
      const button=i=>practice.locator('[data-practice-builder] button').nth(i);
      const check=async tag=>{
        assert.deepEqual(errors,[]);
        assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),tag+' overflow');
        assert.ok(await practice.evaluate(n=>n.scrollWidth<=n.clientWidth+1),tag+' practice overflow');
        if(process.env.MLH_SCREENSHOTS)await practice.screenshot({path:process.env.MLH_SCREENSHOTS+'/'+width+'-'+tag+'.png'});
      };
      let correct=0,attempted=0;
      for(let level=0;level<levels.length;level++){
        for(const [j,kind] of levels[level].entries()){
          const series=[(j+.5)/levels[level].length,...Array.from({length:40},(_,i)=>((i*31+17)%99)/100)];
          await p.evaluate(series=>{let index=0;Math.random=()=>series[index++%series.length]},series);
          const q=build(()=>series.splice(1,1)[0],kind);
          await act('level',level);
          assert.equal(await practice.locator('[data-point]').count(),5);
          assert.equal(await practice.locator('.math').count(),0);
          const initial=await score();
          await check(kind);
          const field=practice.locator('#upper-answer');
          if(kind==='pair'){
            const [a,b]=Array.from(q.answer,c=>'ABCDE'.indexOf(c));
            await click(marker(b));
            await act('submit');
            assert.equal(await score(),initial);
            assert.ok(await practice.locator('[data-practice-message]').innerText());
            await act('language','bi');
            assert.equal(await button(b).getAttribute('aria-pressed'),'true');
            await click(button(a));
            correct++;
          }else{
            await click(marker(1));
            await field.fill('999');
            await act('hint');
            await act('language','en');
            assert.equal(await field.inputValue(),'999');
            assert.equal(await button(1).getAttribute('aria-pressed'),'true');
            await act('submit');
            assert.equal(await practice.locator('.upper-incorrect').count(),1);
            await act('retry');
            await field.fill(q.answer);
          }
          await act('submit');
          assert.equal(await practice.locator('.upper-correct').count(),1,kind+' '+await practice.innerText());
          await act('language','zh');
          assert.equal(await practice.locator('.upper-correct').count(),1);
          assert.ok((await score()).endsWith(correct+' / '+(++attempted)));
          await check(kind+'-worked');
        }
      }
      await p.close();
      console.log('ok',width);
    }
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
