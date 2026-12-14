const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const base=process.env.MLH_PREVIEW_URL||'http://127.0.0.1:4278';
const folder=process.env.MATH_HUB_SCREENSHOTS;
if(folder)fs.mkdirSync(folder,{recursive:true});

async function run(browser,engine,width,height){
  const p=await browser.newPage({viewport:{width,height},hasTouch:width<1400});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(4500);
  const loc=k=>p.locator('#cut54-'+k).first();
  const act=k=>p.locator('button[data-action="'+k+'"]').first().click();
  const cmd=k=>p.locator('[data-cut-cmd="'+k+'"]').first().click();
  const lang=k=>p.locator('[data-language="'+k+'"]').first().click();
  const area=()=>loc('area').innerText();
  async function set(k,v){
    await loc(k).fill(String(v));await loc(k).blur();
  }
  async function shot(name){
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    assert.deepEqual(errors,[]);
    if(folder)await p.screenshot({path:path.join(folder,engine+width+'-'+name+'.png'),fullPage:true});
  }
  async function drag(svg,grip,x,y,cancel=false){
    await loc(svg).evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
    const {a,b,u}=await p.evaluate(([svg,grip])=>new Promise(resolve=>requestAnimationFrame(()=>{
      const root=document.querySelector('#cut54-'+svg);
      const r=root.querySelector('[data-cut-grip="'+grip+'"]').getBoundingClientRect();
      const u=root.querySelector('polygon').getBoundingClientRect().width/12;
      resolve({a:r.x+r.width/2,b:r.y+r.height/2,u});
    })),[svg,grip]);
    if(svg==='plan'){x*=u;y*=u;}
    if(engine==='chrome'&&width===1024){
      const cdp=await p.context().newCDPSession(p);
      const send=(type,t)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:t==null?[]:
        [{x:a+t*x,y:b+t*y,id:1,radiusX:3,radiusY:3,force:.7}]});
      await send('touchStart',0);
      for(let t=1;t<=8;t++)await send('touchMove',t/8);
      await send(cancel?'touchCancel':'touchEnd');await cdp.detach();
    }else{
      await p.mouse.move(a,b);await p.mouse.down();
      await p.mouse.move(a+x,b+y,{steps:8});await p.mouse.up();
    }
  }
  await p.goto(base+'/labs/s1/chapter-05/5.4-surface-area/');
  await lang('zh');await act('tab4');await p.evaluate(()=>document.fonts.ready);
  assert.equal(await loc('area').textContent(),'');
  assert.equal(await loc('fee').textContent(),'');
  await shot('start');
  if(engine==='chrome'&&width===1024){
    await drag('plan','corner',-2,3,true);
    assert.equal(await loc('chip').locator('polygon').count(),0);
  }
  await drag('plan','corner',-2,3);
  assert.equal(await loc('width').inputValue(),'2');
  assert.equal(await loc('depth').inputValue(),'3');
  assert.ok(await loc('chip').locator('polygon').count()>0);
  await act('undo');assert.equal(await loc('chip').locator('polygon').count(),0);
  await act('redo');await cmd('walk');
  assert.match(await area(),/380 cm²/);await shot('corner');
  const bars=()=>loc('change').locator('.cut54-track span').evaluateAll(els=>els.map(el=>el.getBoundingClientRect().width));
  assert.equal((await bars())[1],0);
  await cmd('whole');await drag('plan','groove',0,4);
  assert.equal(await loc('depth').inputValue(),'4');
  assert.match(await area(),/340 cm²/);
  const [lossAtFive,gainAtFive]=await bars();
  await cmd('measure');await cmd('highlight');
  assert.equal(await loc('block').locator('[data-right-angle]').count(),1);
  await loc('block').evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
  const centre=await loc('block').locator('[data-face="3"]').evaluate(el=>{
    const [p,q,r,t]=Array.from(el.points);
    return new DOMPoint((3*p.x+3*q.x+r.x+t.x)/8,(3*p.y+3*q.y+r.y+t.y)/8)
      .matrixTransform(el.getScreenCTM()).toJSON();
  });
  await p.mouse.click(centre.x,centre.y);
  assert.match(await loc('pick').innerText(),/新露面.*30 cm²/);
  await loc('plan').press('Escape');
  await loc('plan').press('ArrowRight');await loc('plan').press('ArrowRight');
  assert.match(await loc('pick').innerText(),/新露面.*30 cm²/);
  await cmd('replace');await loc('paint').locator('summary').click();
  await p.waitForFunction(()=>document.querySelector('#cut54-fee').textContent.includes('$1360.00'));
  await shot('groove');
  await set('count',101);assert.equal(await loc('count').inputValue(),'80');
  assert.match(await loc('fee').innerText(),/1360.00/);
  await set('price',.009);assert.equal(await loc('price').inputValue(),'0.05');
  await set('h',18);assert.match(await area(),/912 cm².*\n.*一樣多/);
  const [decrease,increase]=await bars();
  assert.ok(decrease>0&&increase===decrease);
  await set('h',20);assert.match(await area(),/992 cm²/);assert.match(await area(),/1\s?000 cm²/);
  const [loss,gain]=await bars();assert.ok(gain>loss);
  assert.equal(lossAtFive,loss);
  assert.ok(Math.abs(gainAtFive*4-gain)<.1);
  await lang('en');assert.match(await area(),/More by 8/);await shot('tall');
  await lang('bi');assert.equal(await loc('h').inputValue(),'20');
  assert.match(await loc('fee').innerText(),/4000.00/);await shot('bi');
  await cmd('open');assert.match(await area(),/940 cm²/);
  await cmd('side');assert.equal(await loc('block').locator('[data-right-angle]').count(),1);
  await shot('open-side');
  await act('reset');await lang('zh');
  await drag('block','corner',0,-50);
  assert.ok(await loc('chip').locator('polygon').count()>0);
  await cmd('groove');await cmd('replace');await cmd('measure');await cmd('highlight');
  await loc('block').press('ArrowLeft');
  assert.match(await area(),/340 cm²/);await shot('rotated');
  await cmd('open');await shot('open');
  await set('floor',.5);await set('depth',7.5);
  await cmd('walk');assert.match(await area(),/≈/);
  await cmd('in');await shot('extreme');
  await act('reset');assert.equal(await loc('area').textContent(),'');
  assert.deepEqual(errors,[]);
  await p.close();console.log(engine,width,'passed');
}
(async()=>{
  await Promise.all(['chrome','webkit'].map(async engine=>{
    const b=engine==='chrome'?await chromium.launch({channel:'chrome'}):await webkit.launch();
    try{for(const [w,h]of [[1024,768],[390,844],[768,1024],[1440,900]])await run(b,engine,w,h);}
    finally{await b.close();}
  }));
})().catch(e=>{console.error(e);process.exitCode=1;});
