'use strict';
const {chromium,webkit}=require('playwright');
const fs=require('node:fs'),assert=require('node:assert/strict');
const dir=process.env.MATH_HUB_SCREENSHOTS;
if(dir)fs.mkdirSync(dir,{recursive:true});
const address=(process.env.MLH_PREVIEW_URL||'http://127.0.0.1:4278')+'/labs/s1/chapter-06/6.3-multiplication/';
async function run(p,engine,width){
  const issues=[];
  p.setDefaultTimeout(3500);p.on('pageerror',e=>issues.push(e.message));
  await p.goto(address);
  const el=sel=>p.locator(sel).first(),field=key=>el('[data-path-input="'+key+'"]');
  const button=key=>el('[data-path="'+key+'"], [data-action="'+key+'"]');
  const click=async(...keys)=>{for(const key of keys)await button(key).click();};
  const read=sel=>el(sel).evaluate(e=>e.textContent.replace(/\s+/g,''));
  const snap=async state=>{
    await p.evaluate(()=>scrollTo(0,0));
    if(dir)await p.screenshot({path:dir+'/'+engine+'-'+width+'-'+state+'.png',fullPage:true});
    assert.doesNotMatch(await read('.bench63'),/NaN|undefined/);
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),state);
  };
  const type=async(key,n,accepted=n)=>{
    const f=field(key);
    await f.focus();await f.selectText();await f.pressSequentially(String(n));await f.press('Tab');
    assert.equal(await f.inputValue(),String(accepted));
  };
  const drag=async(from,to,cancel=false)=>{
    await button(from).scrollIntoViewIfNeeded();
    const a=await button(from).boundingBox(),b=await button(to).boundingBox();
    await p.mouse.move(a.x+a.width/2,a.y+a.height/2);await p.mouse.down();
    await p.mouse.move(b.x+b.width/2,b.y+b.height/2,{steps:6});
    if(cancel)await p.keyboard.press('Escape');
    await p.mouse.up();
  };
  await click('language:zh','scene:mixed');
  await p.evaluate(()=>document.fonts.ready);
  await el('[data-board=present]').click();
  await snap('start');
  if(engine==='chrome'&&width===1024){
    const cd=await p.context().newCDPSession(p);
    const point=async id=>{const b=await button(id).boundingBox();return {x:b.x+b.width/2,y:b.y+b.height/2};};
    const fire=(type,at)=>cd.send('Input.dispatchTouchEvent',{type,touchPoints:at?[at]:[]});
    for(const action of ['touchCancel','touchEnd']){
      await fire('touchStart',await point('left'));
      await fire('touchMove',await point('tray'));await fire(action);
      assert.equal(await button('undo').isDisabled(),action==='touchCancel');
    }
    await click('undo');
  }
  await drag('right','tray',true);
  assert.equal(await el('.board-presenting').count(),1);
  assert.ok(await button('undo').isDisabled());
  await click('both');assert.match(await read('[data-path-error]'),/負負/);
  await drag('right','tray');assert.equal(await read('.p63-tray'),'=x(3x−1)−[x2−2x−8]');
  await snap('right');
  await click('spread','expand-left','final','trace');
  assert.match(await read('[data-mixed-final]'),/=2x2\+x\+8$/);
  assert.equal(await read('[data-mixed-trace]'),'−[2×(−4)]=8');
  await click('switch');assert.match(await read('[data-mixed-final]'),/=4x2−3x−8$/);
  await click('mask','undo');assert.equal(await el('[data-mixed-final]').count(),0);
  await click('reset');await drag('sign','first');
  assert.equal(await read('.p63-tray'),'=x(3x−1)+(−x−2)(x−4)');
  await click('expand-right','expand-left','final');
  assert.match(await read('[data-mixed-final]'),/=2x2\+x\+8$/);
  await type('d',-12,-4);await type('d',-1);
  assert.match(await read('[data-mixed-final]'),/=2x2−2x\+2$/);
  await snap('moved');
  await click('example','outer','tray');assert.equal(await read('.p63-tray'),'=−12x2+3x(x−2)');
  await click('expand-right','spread','final');assert.match(await read('[data-mixed-final]'),/=−9x2−6x$/);
  await click('reset','expand-right','spread','apply-outer','final');
  assert.match(await read('[data-mixed-final]'),/=−9x2−6x$/);
  await click('example','final');assert.match(await read('[data-mixed-final]'),/=−3x2\+14$/);
  await click('scene:coefficient');await snap('single');
  assert.equal(await p.locator('[data-column]').count(),1);
  assert.equal(await el('[data-column="1"]').count(),1);
  await drag('cell-0-1','col-1');
  await click('cell-1-1');assert.match(await read('[data-path-error]'),/常數項/);
  await button('cell-1-0').press('Enter');assert.equal(await read('[data-path-equation]'),'−3k−2=−14');
  await type('trial',-4);assert.match(await read('[data-path-trial]'),/10≠−14/);
  await click('solve-1');assert.match(await read('[data-path-solution]'),/=4$/);
  await click('flip','language:bi');assert.match(await read('[data-path-solution]'),/=−4$/);
  await type('target',-2);assert.match(await read('[data-path-solution]'),/=0$/);
  await type('target',12,-2);await snap('trial');
  await click('undo');assert.equal(await field('target').inputValue(),'-14');
  await click('variant','solve-1');assert.match(await read('[data-path-solution]'),/=3$/);
  await click('variant','dual','col-3');assert.match(await read('[data-column="3"]'),/knownvalues/);
  await click('reset');await type('trial',-2);
  assert.match(await read('[data-column="2"] [data-path-trial]'),/10≠−2/);
  assert.match(await read('[data-column="1"] [data-path-trial]'),/14≠−2/);
  assert.equal(await el('[data-column="0"]').count(),0);
  await click('reset','col-0','solve-0');assert.equal(await read('[data-path-solution]'),'q=8');
  await click('col-2','solve-2');assert.match(await read('[data-column="2"] [data-path-solution]'),/=2$/);
  await type('trial',-2);assert.match(await read('[data-column="2"] [data-path-trial]'),/10≠−2/);
  await type('constant',3);assert.match(await read('[data-path-given]'),/−2x2\+x\+q/);
  await type('trialQ',12);assert.match(await read('[data-column="0"]'),/q=12/);
  await snap('both');
  await click('mask','language:en','scene:mixed','scene:coefficient');
  assert.equal(await el('[data-path-solution]').count(),0);
  assert.equal(await field('trial').inputValue(),'-2');
  await click('variant','col-3','solve-3','col-2','solve-2');
  assert.equal(await read('[data-column="3"] [data-path-solution]'),'q=2');
  assert.match(await read('[data-column="2"] [data-path-solution]'),/=3$/);
  await snap('third-power');assert.deepEqual(issues,[]);
  console.log(engine,width,'P63g–i passed');
}
(async()=>{
  for(const engine of ['chrome','webkit']){
    const browser=engine==='chrome'?await chromium.launch({channel:'chrome'}):await webkit.launch();
    try{
      for(const [width,height] of [[1024,768],[390,844],[768,1024],[1440,900]]){
        const p=await browser.newPage({viewport:{width,height},hasTouch:width<1440});
        await run(p,engine,width);await p.close();
      }
    }finally{await browser.close();}
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
