const {chromium, webkit} = require('playwright');
const assert = require('node:assert/strict'), fs = require('node:fs');
const dir = process.env.MATH_HUB_SCREENSHOTS;
if (dir) fs.mkdirSync(dir,{recursive:true});
const route = (process.env.MLH_PREVIEW_URL || 'http://127.0.0.1:4278') + '/labs/s1/chapter-07/7.1-solving-more-complicated-linear-equations/';

async function visit(browser,name,width,height) {
  const p = await browser.newPage({viewport:{width,height},hasTouch:width<1400});
  const errors = [];
  p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(2800);
  await p.goto(route);
  await p.evaluate(()=>document.fonts.ready);
  const el = sel=>p.locator('css:light='+sel).first();
  const read = (sel='.upper-equation')=>el(sel).evaluate(e=>e.textContent.replace(/\s/g,''));
  const act = (key,id)=>el('[data-lab-action="'+key+'"]'+(id==null?'':'[data-value="'+id+'"]')).click();
  const reveal = key=>act('reveal',key);
  const form = i=>el('[data-lab-control=form]').selectOption(String(i));
  const obj = key=>el('[data-object="'+key+'"]');
  const times = txt=>el('[data-lab-control=multiplier]').fill(txt);
  const shot = async key=>{
    const clip = await p.evaluate(()=>[...document.querySelectorAll('.eq-tray,.eq-group,.eq-numerator')].filter(e=>e.scrollWidth>e.clientWidth+2).map(e=>e.className));
    assert.deepEqual(clip,[],name+' '+width+' '+key+' clipped '+clip);
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),key+' overflow');
    if (dir) await p.screenshot({path:dir+'/'+name+'-'+width+'-'+key+'.png',fullPage:true});
  };
  const move = async (a,b)=>{
    await obj(a).press('Enter');
    await obj(b).press('Space');
  };
  const hold = async (a,b,cancel=false)=>{
    const tray = el('.upper-equation');
    await tray.scrollIntoViewIfNeeded();
    const u = await obj(a).boundingBox(),v = await obj(b).boundingBox();
    const x = u.x+u.width/2,y = u.y+u.height/2;
    if(name==='chrome' && width===768 && !cancel) {
      const session=await p.context().newCDPSession(p);
      const fire=(type,touchPoints)=>session.send('Input.dispatchTouchEvent',{type,touchPoints});
      await fire('touchStart',[{x,y}]);
      await fire('touchMove',[{x:v.x+v.width/2,y:v.y+v.height/2}]);
      await fire('touchEnd',[]);
      await session.detach();
    } else {
      await p.mouse.move(x,y);
      await p.mouse.down();
      await p.mouse.move(v.x+v.width/2,v.y+v.height/2,{steps:5});
      if (cancel) await p.keyboard.press('Escape');
      await p.mouse.up();
    }
    assert.equal(await p.locator('.drag-ghost').count(),0);
  };
  await act('language','zh');
  await shot('open');
  assert.equal(await read(),'7x−2x+3=3x+11');
  await hold('0:1','0:0');
  assert.equal(await read(),'5x+3=3x+11');
  await reveal('reason');
  assert.match(await read('.eq-evidence'),/\(7−2\)x=5x/);
  await move('0:1','0:0');
  await reveal('unlike');
  assert.match(await read('.eq-error'),/8=8.*3≠0/);
  await act('undo');
  assert.equal(await read(),'7x−2x+3=3x+11');
  await act('redo');
  await move('1:0','0:0');
  await shot('both');
  assert.equal(await read(),'5x+3−3x=11');
  assert.equal(await p.locator('s').count(),2);
  await move('0:2','0:0'); await move('0:1','1:0'); await move('1:1','1:0');
  await times('2'); await act('divide');
  assert.equal(await read(),'x=4');
  await act('undo'); await act('redo');
  await act('reset');
  assert.equal(await read(),'7x−2x+3=3x+11');
  await form(1);
  await hold('0:0:0','0:0:i0');
  assert.equal(await read(),'−2x−2(−4)+3x=15');
  await shot('partial');
  await hold('0:1:0','0:1');
  assert.equal(await read(),'−2x+8+3x=15');
  await act('language','bi');
  await form(4); await shot('nested');
  await hold('0:0:0','0:0:i1:i1');
  assert.ok(await el('.eq-error').isVisible());
  await move('0:0:i1:0','0:0:i1');
  assert.equal(await read(),'3(x−2x+6)=−6');
  await act('undo'); await times('3'); await act('divide');
  await reveal('equation-solution');
  assert.match(await read('.eq-checks'),/x=8/);
  await form(2); await reveal('eq-omission');
  await shot('integers');
  await times('2'); await act('multiply'); await reveal('reason');
  assert.match(await read('.eq-evidence'),/denominatorsremain/);
  await act('undo'); await times('12'); await act('multiply');
  assert.equal(await read(),'6(x+3)+12=8x+48');
  await form(10); await act('clear');
  assert.equal(await read(),'3(x+1)−4(2x−3)=2(x−1)');
  await shot('three');
  await form(3); await reveal('trial');
  const input=el('[data-lab-control=trial]');
  await input.pressSequentially('-2');
  assert.match(await read('.eq-try'),/\(−2\)/);
  await input.fill('0'); assert.match(await read('.eq-try'),/72≠43/);
  await input.fill('1/0'); assert.equal(await p.locator('.eq-checks').count(),0);
  await input.fill(''); assert.equal(await p.locator('.eq-checks').count(),0);
  await reveal('trial');
  await act('teacher');
  await act('clear'); await reveal('equation-solution');
  await shot('verify');
  assert.match(await read('.eq-checks'),/115=115.*665=665/);
  await reveal('equation-solution'); await act('undo');
  await hold('0:0:0','0:0',true);
  assert.ok(await p.locator('.board-presenting').count());
  assert.equal(await p.locator('.eq-selection').count(),0);
  assert.equal(await p.locator('.eq-checks').count(),0);
  await act('teacher');
  await form(6);
  await reveal('equation-solution');
  assert.match(await read('.eq-checks'),/p=12=0.5/);
  await reveal('edit-inputs');
  await el('[data-lab-control="n:0:0"]').selectOption('3');
  assert.ok(await el('.eq-inline-error').count());
  await el('[data-lab-control="n:0:0"]').selectOption('4');
  assert.equal(await read(),'4p+1=3p+2');
  assert.equal(await p.locator('.eq-checks').count(),0);
  await act('reset');
  for (let i=0;i<13;i++) {
    await form(i);
    await act('fresh');
    await reveal('equation-solution');
    assert.ok(await el('.eq-checks').isVisible());
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'fresh '+i);
  }
  assert.deepEqual(errors,[]);
  await p.close();
  console.log(name,width,'E71a–g passed');
}
(async()=>{
  for(const [name,engine,options] of [['chrome',chromium,{channel:'chrome'}],['webkit',webkit,{}]]) {
    const b=await engine.launch(options);
    try {
      for (const [w,h] of [[1024,768],[390,844],[768,1024],[1440,900]]) await visit(b,name,w,h);
    } finally { await b.close(); }
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
