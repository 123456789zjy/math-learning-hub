const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const base=process.env.MLH_PREVIEW_URL||'http://127.0.0.1:4278';
const out=process.env.MATH_HUB_SCREENSHOTS;
if(out)fs.mkdirSync(out,{recursive:true});

async function run(p,engine,width){
  const errors=[];
  p.setDefaultTimeout(4000);
  p.on('pageerror',e=>errors.push(e.message));
  await p.goto(base+'/labs/s1/chapter-06/6.2-addition-and-subtraction/');
  const el=q=>p.locator('css:light='+q).first();
  const act=k=>el('[data-action="'+k+'"]');
  const click=async(...keys)=>{for(const k of keys)await act(k).click();};
  const read=async q=>(await el(q).textContent()).replace(/\s/g,'');
  const step=()=>read('[data-br-step]');
  const path=()=>read('[data-br-path]');
  const answer=()=>read('[data-br-answer] .math');
  const edit=(id,n)=>el('[data-br-value="'+id+'"]').selectOption(String(n));
  const hidden=async q=>assert.equal(await el(q).count(),0,q);
  const snap=async tag=>{
    const over=await p.evaluate(()=>{
      const overflows=[...document.querySelectorAll('.br62 *')].filter(t=>t.clientWidth&&t.scrollWidth>t.clientWidth+2);
      return [document.documentElement.scrollWidth>innerWidth+1,...overflows.map(t=>[t.className,t.innerText])];
    });
    assert.deepEqual(over,[false],tag);
    await p.evaluate(()=>window.scrollTo(0,0));
    if(out)await p.screenshot({path:out+'/'+engine+'-'+width+'-'+tag+'.png',fullPage:true});
  };
  const pos=async locator=>{
    const r=await locator.boundingBox();return {x:r.x+r.width/2,y:r.y+r.height/2};
  };
  async function drag(item,target,cancel=''){
    const a=await pos(el('[data-object="'+item+'"]')),b=await pos(el('[data-receiver="'+target+'"]'));
    if(cancel==='touch'){
      const cdp=await p.context().newCDPSession(p);
      const fire=(type,points)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points});
      await fire('touchStart',[a]);await fire('touchMove',[b]);
      await el('.drag-ghost').waitFor();
      await fire('touchCancel',[]);await cdp.detach();
    }else{
      await p.mouse.move(a.x,a.y);await p.mouse.down();
      await p.mouse.move(b.x,b.y,{steps:8});
      await el('.drag-ghost').waitFor();
      if(cancel)await p.keyboard.press('Escape');
      await p.mouse.up();
    }
    await hidden('.drag-ghost');
  }
  await click('language:zh','scene:addition');
  await el('[data-board=present]').click();
  await p.evaluate(()=>document.fonts.ready);
  await hidden('[data-br-step]');await hidden('[data-br-answer]');await hidden('[data-br-path]');
  await snap('start');
  await drag('bracket-term:0:1','slot:1,0','esc');
  if(engine==='chrome'&&width===1024)await drag('bracket-term:0:1','slot:1,0','touch');
  assert.ok(await p.evaluate(()=>document.body.classList.contains('board-presenting')));
  assert.ok(await act('undo').isDisabled());
  await drag('bracket-term:0:1','slot:2,0');
  assert.ok(await act('undo').isDisabled());
  assert.match(await read('[role=alert]'),/應放入x欄/);await snap('wrong');
  await drag('bracket-term:0:1','slot:1,0');
  assert.equal(await step(),'=2x2+3x−4−3x+(x2+2)');
  assert.match(await path(),/\+\(−3x\)=−3x/);
  await click('hide');assert.equal(await answer(),'3x2−2');
  await click('br-outer','br-check');assert.equal(await answer(),'x2+6x−6');
  assert.match(await read('[data-br-check]'),/−4−\(2\)=−6/);
  assert.match(await path(),/−\(−3x\)=\+3x/);
  await snap('opposite');
  await click('br-edit');await edit('0:2',-2);
  assert.equal(await answer(),'x2+6x−2');
  await click('hide','undo');await hidden('[data-br-answer]');
  await click('redo','hide');assert.equal(await answer(),'x2+6x−2');
  await click('scene:subtract','example','br-open','br-collect','hide');
  assert.equal(await answer(),'4x2−3xy+3y2');
  await click('br-axis','br-check');assert.equal(await answer(),'3y2−3xy+4x2');
  assert.match(await read('[data-br-check]'),/6−\(−4\)=10/);
  await snap('ordered');await click('hide');await hidden('.br-collected');
  await click('scene:addition');assert.equal(await answer(),'x2+6x−2');
  await click('scene:nested');
  for(const id of ['object:bracket-term:1:1','manual']){
    await act(id).press('Enter');await p.keyboard.press('Escape');
    assert.equal(await p.evaluate(()=>document.activeElement.dataset.action),id);
    assert.ok(await act('undo').isDisabled());
  }
  await p.evaluate(()=>window.scrollTo(0,0));
  await drag('bracket-term:1:1','slot:0,0');
  assert.equal(await step(),'=2x2+3x−4−1−[x2−3x+2−(−2x)]');
  assert.match(await path(),/−\(−1\)=\+1外−\(1\)=−1/);
  if(width===1024)assert.ok(await el('[data-br-path]').evaluate(e=>e.getBoundingClientRect().bottom<innerHeight));
  await snap('partial');
  await click('undo');await hidden('[data-br-step]');
  await click('br-inner-open');assert.equal(await step(),'=2x2+3x−4−[x2−3x+2+2x+1]');
  await act('object:bracket-term:0:1').press('Enter');
  await act('receiver:slot:1,0').press('Enter');
  assert.match(await path(),/−\(−3x\)=\+3x/);
  assert.doesNotMatch(await path(),/內/);
  await click('language:bi','hide');assert.equal(await answer(),'x2+4x−7');
  await snap('inner');
  await click('br-inner');assert.equal(await answer(),'x2+8x−5');
  await click('language:en','reset');
  await hidden('[data-br-answer]');await hidden('[data-br-step]');
  await click('manual','object:bracket-term:1:1','receiver:bracket-zone');
  assert.match(await path(),/Inner−\(−1\)=\+1Outer−\(1\)=−1/);
  await click('br-open','br-collect');
  assert.equal(await step(),'=x2+4x−7');
  await click('hide','br-check');assert.equal(await answer(),'x2+4x−7');
  await snap('solved');
  await click('reset');
  await drag('bracket:all','bracket-zone');await click('hide');
  assert.equal(await answer(),'x2+4x−7');
  await click('reset','manual','receiver:bracket-zone','hide');
  assert.equal(await answer(),'x2+4x−7');
  await click('example','example','br-open','br-collect','hide','language:bi','br-edit');
  for(const id of await p.locator('.br62 [data-br-value]').evaluateAll(els=>els.map(e=>e.dataset.brValue)))await edit(id,-9);
  await snap('extreme');
  await click('example','hide');assert.equal(await answer(),'6x+3');
  await click('scene:subtract','example','example','br-edit','br-first','br-outer','hide');
  assert.equal(await answer(),'−x−3y');
  await click('example','br-open','br-collect');assert.equal(await step(),'=0');
  await click('language:zh','hide');assert.equal(await answer(),'0');
  await snap('zero');
  assert.deepEqual(errors,[]);
  console.log(engine,width,'P62c–e passed');
}
(async()=>{
  for(const engine of ['chrome','webkit']){
    const browser=engine==='chrome'?await chromium.launch({channel:'chrome'}):await webkit.launch();
    try{
      for(const [width,height] of [[1024,768],[390,844],[768,1024],[1440,900]]){
        const p=await browser.newPage({viewport:{width,height},hasTouch:width<1400});
        await run(p,engine,width);await p.close();
      }
    }finally{await browser.close();}
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
