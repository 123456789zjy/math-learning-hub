const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs');
const base=process.env.MLH_PREVIEW_URL||'http://127.0.0.1:4278';
const dir=process.env.MATH_HUB_SCREENSHOTS;
if(dir)fs.mkdirSync(dir,{recursive:true});
async function run(p,engine,w,h){
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));p.setDefaultTimeout(4500);
  await p.addInitScript(()=>{
    let seed=146113;
    Math.random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
  });
  await p.goto(base+'/labs/s1/chapter-06/6.1-polynomials/');
  const el=q=>p.locator('css:light='+q).first();
  const button=k=>el('[data-action="'+k+'"]');
  const act=k=>button(k).click();
  const input=k=>el('[data-field="'+k+'"]');
  const tab=i=>act('tab:'+i);
  const shot=async tag=>{
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'overflow '+tag);
    if(dir)await p.screenshot({path:dir+'/'+engine+'-'+w+'-'+tag+'.png',fullPage:true});
  };
  await act('language:zh');await p.evaluate(()=>document.fonts.ready);
  await shot('open');
  const doAll=async(...keys)=>{for(const key of keys)await act(key);};
  const pressed=k=>button(k).getAttribute('aria-pressed');
  // The overlay belongs to the teacher, not the entry in the undo stack.
  await doAll('give:x','mono-degree','undo-mono');
  assert.match(await el('.f61-proof').innerText(),/= 5/);
  await doAll('mono-degree','redo-mono');
  assert.equal(await pressed('mono-degree'),'false');
  await doAll('reset-mono','tab:1','place:bottom','criteria');
  const hit=await el('[data-object=attached]').boundingBox();
  assert.ok(hit.width>=44&&hit.height>=44);
  await act('undo-class');assert.match(await el('.f61-why').innerText(),/常數/);
  await doAll('tab:2','inspect:0','term-details','degree','remove','degree','undo-terms');
  assert.equal(await pressed('degree'),'false');
  await doAll('tab:3','move:1','move:0','indices','show-order','test-order','undo-order');
  for(const key of ['indices','show-order','test-order'])assert.equal(await pressed(key),'true');
  assert.equal(await pressed('move:1'),'false');
  await doAll('tab:4','opposite:x','each-value','sum-value','undo-eval');
  assert.match(await el('[data-eval-result]').innerText(),/= 13/);
  await tab(5);
  const name=()=>input('type').inputValue();
  const text=()=>el('.question61').textContent();
  const feedback=()=>el('[data-verdict]').getAttribute('data-verdict');
  const score=()=>el('.lab-practice .tools61 > span.tag').last().textContent();
  await input('type').selectOption('count');
  const before=await text();
  const number=input('answer');
  for(const value of ['','3/0','2/00','a','5.5']){
    await number.fill(value);await act('submit');
    assert.ok(await el('[role=alert]').innerText());assert.equal(await el('[data-verdict]').count(),0);
  }
  const n=await p.locator('.question61 [data-signed]').count();
  await number.fill('1');await act('submit');assert.equal(await feedback(),'false');
  await number.fill(String(n));await number.press('Enter');assert.equal(await feedback(),'true');
  assert.match(await score(),/0 \/ 1/);await act('hint');
  await tab(0);await input('mono-sign').selectOption('1');await act('mono-degree');
  await el('[data-board=present]').click();
  await el('[data-board=freeze]').click();
  await input('mono-x').selectOption('3');
  await el('.board-reference').waitFor();
  await act('language:en');assert.equal(await input('mono-x').inputValue(),'3');
  await tab(5);assert.equal(await name(),'count');assert.equal(await text(),before);
  assert.equal(await feedback(),'true');assert.equal(await number.inputValue(),String(n));
  assert.equal(await button('hint').getAttribute('aria-pressed'),'true');
  await p.waitForFunction(()=>!document.body.classList.contains('board-presenting'));
  await act('language:bi');await shot('retained');
  for(const [level,list] of [
    ['0',['monomial','polynomial','coefficient','count','monoDegree','polyDegree']],
    ['1',['order','select','substitute']],['2',['construct','mixedOrder','mixedValue','diagnose']]
  ]){
    await act('level:'+level);
    for(const type of list){
      await input('type').selectOption(type);
      await act('new-q');assert.equal(await name(),type);
      assert.equal(await el('[data-verdict]').count(),0);
      if(type==='monomial'||type==='polynomial')await act('answer:true');
      else if(type==='select'||type==='diagnose')await act('pick:0');
      else if(type==='order'||type==='mixedOrder'){
        await act('qmove:0');await act('qmove:1');
        if(type==='mixedOrder'){
          await button('qmove:1').dragTo(button('qmove:0'));
          await act('submit');assert.equal(await feedback(),'false');
          assert.match(await el('[data-verdict]').innerText(),/Compare/);
        }
      }else if(type==='construct'){
        await input('draft-y').selectOption('0');await act('submit');assert.equal(await feedback(),'false');
        assert.match(await el('[data-verdict]').innerText(),/adjust.*y/);
      }else await number.fill('0');
      await act('submit');await el('[data-verdict]').waitFor();
      if(type==='order'&&w===1024){
        await act('qmove:0');await p.keyboard.press('Escape');
        assert.equal(await p.evaluate(()=>document.activeElement.dataset.action),'qmove:0');
        const trial=()=>el('.move61').innerText();
        const prior=await trial(),result=await feedback();
        const [a,b]=await Promise.all([0,1].map(i=>button('qmove:'+i).boundingBox()));
        await p.mouse.move(a.x+a.width/2,a.y+a.height/2);await p.mouse.down();
        await p.mouse.move(b.x+b.width/2,b.y+b.height/2,{steps:6});
        await el('.drag-ghost').waitFor();
        await p.keyboard.press('Escape');await p.mouse.up();
        assert.equal(await trial(),prior);assert.equal(await feedback(),result);
      }
      await shot(type);
      assert.doesNotMatch(await el('section').innerText(),/undefined|NaN|\*\*/);
      for(const text of await p.locator('section .math').allInnerTexts())assert.doesNotMatch(text,/\+\s*−/);
    }
  }
  await act('language:zh');await tab(0);await act('reset-mono');
  await tab(5);assert.equal(await name(),'diagnose');assert.match(await score(),/\/ 14/);
  const review=el('.chapter-nav a[href="../review/"]');
  await review.click();await p.waitForURL('**/chapter-06/review/');
  await el('main').waitFor();assert.deepEqual(errors,[]);
  console.log(engine,w,'projection, practice retention, 13 types and review OK');
}
(async()=>{
  for(const engine of ['chrome','webkit']){
    const browser=engine==='chrome'?await chromium.launch({channel:'chrome'}):await webkit.launch();
    try{
      for(const [width,height] of [[1024,768],[390,844],[768,1024],[1440,900]]){
        const page=await browser.newPage({viewport:{width,height},hasTouch:width<1400});
        await run(page,engine,width,height);await page.close();
      }
    }finally{await browser.close();}
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
