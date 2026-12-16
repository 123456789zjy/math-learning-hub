const assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright');
const url=(process.env.MLH_BASE_URL||'http://127.0.0.1:4697')+'/labs/s1/chapter-08/8.2-two-data-sets/';
const folder=process.env.MLH_SCREENSHOTS||'.school-bank/teacher-sequence/82-candidate/'+(process.env.WEBKIT?'webkit':'chrome');
(async()=>{
 const browser=await (process.env.WEBKIT?webkit.launch():chromium.launch({channel:'chrome'}));
 try{
 console.log(browser.version());
 for(const [width,height] of [[1024,768],[390,844],[768,1024],[1440,900]]){
  const p=await browser.newPage({viewport:{width,height},hasTouch:width<1400}), errors=[];
  p.setDefaultTimeout(3600);
  p.on('pageerror',e=>errors.push(String(e)));
  await p.goto(url);await p.evaluate(()=>document.fonts.ready);
  const action=(k,v)=>p.locator('[data-lab-action="'+k+'"]'+(v==null?'':'[data-value="'+v+'"]')).first();
  const act=(k,v)=>width<1400?action(k,v).tap():action(k,v).click();
  const reveal=k=>act('reveal',k);
  const model=()=>p.locator('#lab-model').textContent();
  const snap=async tag=>{
    await p.screenshot({path:folder+'/'+width+'-'+tag+'.png',fullPage:true});
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth)<=width+1,tag);
    assert.deepEqual(errors,[]);
  };
  const drag=async(k,dx,dy,beforeRelease)=>{
    const handle=p.locator('[data-lab-point="'+k+'"]').first();
    await handle.evaluate(node=>{
      node.scrollIntoView({block:'center',behavior:'instant'});
      return new Promise(done=>requestAnimationFrame(()=>requestAnimationFrame(()=>done())));
    });
    const [x,y,scale]=await handle.evaluate(e=>{
      const m=e.ownerSVGElement.getScreenCTM();
      const t=new DOMPoint(+e.dataset.x,+e.dataset.y).matrixTransform(m);
      return [t.x,t.y,m.a];
    });
    await p.mouse.move(x,y);await p.mouse.down();
    await p.mouse.move(x+dx*scale,y+dy*scale,{steps:10});
    if(beforeRelease)await beforeRelease();
    await p.mouse.up();
  };
  const number=k=>p.locator('input[type=number][data-lab-control="'+k+'"]');
  await snap('open');
  assert.doesNotMatch(await model(),/ × |24 人/);
  await act('teacher');await snap('show');
  if(width===1024)assert.ok(await action('reveal','axes').evaluate(e=>e.getBoundingClientRect().bottom+scrollY)<768);
  await act('language','en');
  await reveal('axes');await drag('ruler',-149,0);
  assert.match(await model(),/30 visitors.*50%/);await snap('wrong');
  await act('scale');assert.match(await model(),/60 visitors.*50%/);
  await act('readAxis','right');await reveal('derived-count');assert.match(await model(),/48 × 50% = 24/);await snap('right');
  await reveal('axes');await drag('split',208,0);
  assert.equal(await action('split').getAttribute('aria-pressed'),'true');
  await snap('split');await act('split');await act('scale');
  await reveal('axes');await act('readAxis','right');await reveal('edit-inputs');
  for(const key of ['line1','bar1']){
    const box=await p.locator('[data-lab-point="'+key+'"]').boundingBox();
    assert.ok(box.width>=44 && box.height>=44,key+' '+width+' '+box.width);
  }
  assert.equal(await p.locator('[data-lab-point=ruler]').count(),0);
  // Live movement must be visible but reversible without resetting the projection.
  for(const how of ['Escape','language','outside']){
    await drag('line1',0,-39,async()=>{
      assert.equal(await number('line').inputValue(),'64.6');
      if(how==='Escape')await p.keyboard.press('Escape');
      if(how==='language')await action('language','zh').evaluate(b=>b.click());
      if(how==='outside')await p.mouse.move(1,1);
    });
    assert.equal(await number('line').inputValue(),'50',how+' should restore the original rate');
    assert.equal(await action('teacher').getAttribute('aria-pressed'),'true',how);
    if(how==='language')await act('language','en');
    assert.match(await model(),/48 × 50% = 24/);
  }
  await drag('line1',0,-39);
  assert.match(await model(),/64.6%/);await snap('drag');
  await act('undo');assert.match(await model(),/48 × 50% = 24/);
  await number('bar').fill('0');await number('bar').press('Tab');
  assert.match(await model(),/undefined/);await snap('zero');
  const line=await p.locator('svg path[stroke-width="3"]').first().getAttribute('d');
  assert.equal(line.match(/M/g).length,2);
  await act('undo');await snap('restored');await reveal('axes');
  await act('conceal');
  assert.equal(await number('line').isVisible(),false);
  await drag('line1',0,-39);await snap('concealed');
  assert.doesNotMatch(await p.locator('#lab-model').innerText(),/64.6%|24 holders|31 holders/);
  await act('conceal');assert.equal(await number('line').inputValue(),'64.6');
  await act('undo');assert.equal(await number('line').inputValue(),'50');
  if(width===1024){
    await p.locator('[data-board=freeze]').click();
    await p.waitForSelector('.board-copy');
    const chart=await p.evaluate(()=>{
      window.scrollTo({top:0,behavior:'instant'});
      return document.querySelector('#lab-model .dual82 svg').getBoundingClientRect().toJSON();
    });
    assert.ok(chart.width>470,'pin width '+chart.width);
    await snap('pin');
    await p.locator('[data-board=remove]').click();
  }
  await drag('month',96,0);assert.match(await model(),/75.8%/);
  await reveal('total');assert.match(await model(),/204 visits/);
  await act('all');await act('include',0);await act('include',2);assert.match(await model(),/61 visits/);
  await act('language','bi');await snap('bi');await act('reset');await snap('reset');
  await act('language','en');await act('module',1);
  await reveal('pair');await reveal('counter');await reveal('edit-inputs');
  await drag('line2',0,33.25);
  assert.match(await model(),/260 > \$240/);await snap('counter');
  await act('scale');await snap('broken');
  await number('line').fill('260');await number('line').press('Tab');
  assert.match(await model(),/260 = \$260/);
  await drag('pin0',-96,0);assert.match(await model(),/A and C/);
  await act('language','bi');await snap('shop-bi');
  console.log('passed',width);await p.close();
 }
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
