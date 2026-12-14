const assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright');
const base='http://127.0.0.1:'+(process.env.MATH_HUB_PORT||4278)+'/labs/s1/chapter-04/4.2-applications/';

async function check(browser,name,width,height){
  const p=await browser.newPage({viewport:{width,height},hasTouch:width<1400});
  const errors=[];
  p.on('pageerror',e=>errors.push(String(e)));
  p.setDefaultTimeout(4000);
  const model=k=>p.locator('[data-model="'+k+'"]');
  const field=k=>p.locator('[data-parameter="'+k+'"]');
  const lang=k=>p.click('[data-foundation="lang:'+k+'"]');
  const click=k=>model(k).click();
  const put=async(a,b)=>{await click(a);await click(b);};
  async function drag(from,to){
    const target=p.locator(to);
    await model(from).evaluate(el=>el.scrollIntoView({block:'center'}));
    if(name==='chrome'&&width===1024){
      const cdp=await p.context().newCDPSession(p);
      const center=async e=>{const b=await e.boundingBox();return {x:b.x+b.width/2,y:b.y+b.height/2};};
      for(const [type,el] of [['touchStart',model(from)],['touchMove',target],['touchEnd',null]]){
        await cdp.send('Input.dispatchTouchEvent',{type,touchPoints:el?[await center(el)]:[]});
      }
      await cdp.detach();
    }else await model(from).dragTo(target);
  }
  async function shot(id){
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    await p.screenshot({path:'.school-bank/teacher-sequence/42/'+name+'-'+width+'-'+id+'.png',fullPage:true});
  }
  const content=()=>p.locator('.rc-workbench').innerText();
  await p.goto(base);
  await lang('zh');
  assert.equal(await p.locator('.foundation-model').count(),1);
  assert.equal(await p.locator('.rc-demo').count(),0);
  await shot('receipt');
  await drag('fixed','[data-receiver=each]');
  await field('trial').press('ArrowRight');
  assert.match(await content(),/\$14/);
  assert.match(await content(),/\$9/);
  await shot('trial');
  await click('undo');
  assert.equal(await field('trial').inputValue(),'1');
  await click('redo');await click('once');
  assert.equal(await p.locator('.rc-stack>span').count(),2);
  await click('trial');
  for(const [i,t] of ['total','minus','short','long'].entries())await put('ribterm:'+t,'eqslot:'+i);
  await put('setx','ribbon:people');
  for(const k of ['rate','times','x'])await put('ribtoken:'+k,'ribexpr');
  await click('swap-equation');
  await lang('en');
  assert.match(await content(),/represents both/);
  await shot('subtract');
  await field('qty').selectOption('-1');
  await click('solve');
  assert.equal(await p.locator('.rc-demo .frac').last().textContent(),'152');
  assert.match(await content(),/impossible/);
  await field('qty').selectOption('10');
  assert.match(await content(),/10 people/);
  await field('mode').selectOption('3');
  await drag('fixed','[data-model=paid]');
  assert.match(await content(),/80 − \$8/);
  await click('solve');assert.match(await content(),/24 dollars/);
  await field('b').press('Home');
  assert.match(await content(),/\$72/);
  await shot('cash');
  await click('ribbons');await lang('zh');
  await shot('bands');
  await drag('setx','[data-model="ribbon:short"]');
  await drag('span','[data-model="ribbon:long"]');
  assert.match(await model('ribexpr').innerText(),/x − 4/);
  await shot('mistake');
  await drag('span','[data-model="ribbon:short"]');
  await put('body:total','eqslot:0');
  await put('ribterm:minus','eqslot:1');
  await put('body:short','eqslot:2');
  await put('body:long','eqslot:3');
  await lang('en');assert.match(await content(),/represents both/);
  await click('solve');await put('setx','ribbon:long');
  assert.equal(await p.locator('.rc-demo').count(),0);
  await click('undo');assert.match(await content(),/14 cm/);
  await lang('bi');await shot('reversal');
  await field('gap').press('End');await field('short').selectOption('1');
  assert.match(await content(),/14 cm/);
  assert.ok((await model('body:short').boundingBox()).width>44);
  await field('short').selectOption('20');assert.match(await content(),/52 cm/);
  await click('transfer');
  assert.equal(await p.locator('.rc-demo').count(),0);
  await put('setx','ribbon:long');
  await put('span','ribbon:long');
  assert.equal(await p.locator('.rc-hint').innerText(),'');
  await shot('transfer');
  assert.deepEqual(errors,[]);
  await p.close();
  console.log(name,width,'passed');
}
(async()=>{
  for(const [name,engine,windows] of [['chrome',chromium,[[1024,768],[390,844],[768,1024],[1440,960]]],['webkit',webkit,[[1024,768]]]]){
    const browser=await engine.launch(name==='chrome'?{channel:'chrome'}:{});
    try{for(const [w,h] of windows)await check(browser,name,w,h);}
    finally{await browser.close();}
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
