const assert=require('node:assert/strict');
const {browser}=require('./browser-s1-upper.cjs');

async function run(){
  const page=await browser();
  const click=id=>page.click('[data-action="'+id+'"]');
  const add=async i=>{await click('object:source:'+i);await click('receiver:contributors');};
  const set=(field,value)=>page.input('[data-coefficient="'+field+'"]',value);
  const text=()=>page.evalJS('document.querySelector("#lab").innerText');
  try{
    for(const [width,height] of [[390,844],[1024,768]]){
      await page.size(width,height,width===390);
      await page.navigate('/labs/s1/chapter-06/6.2-addition-and-subtraction/','!!document.querySelector("[data-action]")');
      await click('language:en');
      await click('scene:coefficient');
      assert.doesNotMatch(await text(),/p = 9/);
      await add(1);
      assert.match(await text(),/Compare the variable/);
      await add(0);await add(3);
      await set('guess',9);
      assert.match(await text(),/Matches target/);
      await set('other',5);await set('guess',9);
      assert.match(await text(),/Matches target/);
      await click('coeff-sign');await set('guess',1);
      assert.match(await text(),/Matches target/);
      await set('target',0);await set('guess',-4);
      assert.match(await text(),/Matches target/);
      await click('language:bi');
      assert.match(await text(),/符合目標/);
      await click('example');
      await add(3);await add(0);await set('guess',4);
      assert.match(await text(),/Matches target/);
      if(process.env.MATH_HUB_SCREENSHOTS)await page.snap('6-2-unknown-coefficient-'+width);
      await click('reset');
      assert.equal(await page.evalJS('!!document.querySelector("[data-coefficient=guess]")'),false);
      assert.ok(await page.evalJS('document.documentElement.scrollWidth<=innerWidth+1'));
    }
    assert.deepEqual(page.errors,[]);
  }finally{await page.close();}
}
run().catch(error=>{console.error(error);process.exitCode=1;});
