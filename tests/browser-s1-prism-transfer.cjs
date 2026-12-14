// Real controls on the integrated 5.2 route. The geometry oracle is tested
// separately in s1-prism-transfer.test.cjs. Screenshots are local only.
const assert=require('node:assert/strict'),fs=require('node:fs');
const {chromium,webkit}=require('playwright');
require('../assets/geometry-renderer');
require('../assets/polygon-geometry');
require('../assets/prism-model');
require('../labs/s1/chapter-05/5.2-prisms/transfer');
const Q=PrismTransfer;
const origin=process.env.MLH_PREVIEW_URL||'http://127.0.0.1:4278';
const results='.school-bank/teacher-sequence/52-transfer/';
const rng=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
async function run(browser,engine,width,height) {
  const p=await browser.newPage({viewport:{width,height},hasTouch:width<1400});
  const errors=[];
  const el=s=>p.locator('css:light='+s);
  const act=k=>el('[data-action="'+k+'"]').click();
  const button=(k,v)=>el('[data-assess-'+k+(v===undefined?'':'="'+v+'"')+']');
  const svg=el('[data-pt-solid="0"]');
  const render=()=>svg.innerHTML();
  const submit=button('check');
  const capture=async tag=>{
    await p.evaluate(()=>window.scrollTo(0,0));
    await p.screenshot({path:results+engine+'-'+width+'-'+tag+'.png',fullPage:true});
  };
  p.setDefaultTimeout(3600);
  p.on('pageerror',e=>errors.push(e.message));
  try {
    await p.goto(origin+'/labs/s1/chapter-05/5.2-prisms/');
    await act('zh');await act('tab5');
    await p.evaluate(()=>document.fonts.ready);
    let seed=5217;
    for(const [type,[level]] of Object.entries(Q.types)){
      await button('level',level).click();
      let q;
      do{q=Q.make(type,rng(++seed));}while(
        type==='bases'&&q.expectedAnswer.length<3||
        type==='heightLine'&&(q.expectedAnswer.length!==2||!q.camera.roll)||
        type==='classification'&&!q.givenMeasurements.regular);
      // Give this selection its own seed, independent of the rest of the site.
      await p.evaluate(({seed,type})=>{
        const original=Math.random;
        Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
        const select=document.querySelector('[data-assess-type]');
        select.value=type;select.dispatchEvent(new Event('change',{bubbles:true}));
        Math.random=original;
      },{seed,type});
      const before=await render();
      assert(before.includes('polygon'));
      assert.doesNotMatch(before,/NaN|Infinity|undefined/);
      assert.equal(await el('.pt-practice output').count(),0);
      assert(await submit.isDisabled());
      await svg.focus();await p.keyboard.press('ArrowRight');
      assert.notEqual(await render(),before);
      await p.keyboard.press('Home');
      assert.equal(await render(),before);
      await svg.scrollIntoViewIfNeeded();
      const box=await svg.boundingBox();
      await p.mouse.move(box.x+box.width/2,box.y+box.height/2);
      await p.mouse.down();await p.mouse.move(box.x+box.width/2+40,box.y+box.height/2+25,{steps:5});await p.mouse.up();
      assert.notEqual(await render(),before);
      assert(await submit.isDisabled());
      await el('[data-pt-reset]').click();
      assert.equal(await render(),before);
      if(width===1024||width===390)await capture(type);
      const ans=q.expectedAnswer.at(-1);
      if(type==='name')await button('answer').fill(ans);
      else if(type==='bases'){
        const face=svg.locator('[data-face]').last();
        const index=await face.getAttribute('data-face');
        await face.click();
        assert.equal(await button('face',index).getAttribute('aria-pressed'),'true');
        await button('face',index).click();
        for(const label of ans.split('+')){
          const b=button('face',q.diagramLabels.indexOf(label));
          await b.focus();await p.keyboard.press('Enter');
        }
      }else if(type==='heightLine'){
        const mark=svg.locator('[data-segment="'+ans+'"] circle');
        if(width<1400)await mark.tap();else await mark.click();
        assert.equal(await button('option',ans).getAttribute('aria-pressed'),'true');
      }else if(type==='whichPrism'){
        const solid=el('[data-pt-solid="'+('ABC'.indexOf(ans))+'"]');
        if(width<1400)await solid.tap();else await solid.click();
        assert.equal(await button('option',ans).getAttribute('aria-pressed'),'true');
      }else await button('option',ans).click();
      await button('rotate').click();
      const current=await render();
      await act('bi');
      assert.equal(await render(),current);
      if(type==='name')assert.equal(await button('answer').inputValue(),ans);
      assert(await submit.isEnabled());await submit.click();
      assert.equal(await el('output.good').count(),1,type+' '+await el('.pt-practice output').innerText());
      const score=await el('[data-pt-score]').innerText();
      await act('en');await act('tab0');await act('tab5');await act('bi');
      assert.equal(await el('[data-pt-score]').innerText(),score);
      assert.equal(await el('output.good').count(),1);
      assert(await submit.isDisabled());
      assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth>innerWidth+1),false);
      await act('zh');await button('next').click();
      assert.equal(await el('.pt-practice output').count(),0);
      assert(await submit.isDisabled());
      if(type==='name'){
        await button('answer').fill('13');await submit.click();
        assert.equal(await el('output.wrong').count(),1);
      }
    }
    assert.match(await el('[data-pt-score]').innerText(),/8 \/ 9/);
    assert.deepEqual(errors,[]);
    console.log(engine,width,'all eight types, rotation, draft, feedback, language and score OK');
  } finally {
    if(errors.length)console.error(errors);
    await p.close();
  }
}
(async()=>{
  fs.mkdirSync(results,{recursive:true});
  for(const [kind,options,label] of [[chromium,{channel:'chrome'},'chrome'],[webkit,{},'webkit']]){
    const b=await kind.launch(options);
    try{
      for(const [w,h] of [[1024,768],[390,844],[768,1024],[1440,900]])await run(b,label,w,h);
    }finally{await b.close();}
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
