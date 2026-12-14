// Browser gestures for P61c and P61d. Run with a local preview and Playwright.
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs');
const base=process.env.MLH_PREVIEW_URL||'http://127.0.0.1:4278';
const dir=process.env.MATH_HUB_SCREENSHOTS;
if(dir)fs.mkdirSync(dir,{recursive:true});
async function inspect(p,engine,w,h){
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(4500);
  await p.goto(base+'/labs/s1/chapter-06/6.1-polynomials/');
  const el=sel=>p.locator('css:light='+sel).first();
  const btn=key=>el('[data-action="'+key+'"]');
  const click=async(...keys)=>{for(const k of keys)await btn(k).click();};
  const select=(key,v)=>el('[data-field="'+key+'"]').selectOption(String(v));
  const txt=async key=>(await el(key).textContent()).replace(/\s/g,'');
  const evidence=()=>txt('.term-result');
  const top=()=>p.locator('.inline-term').allTextContents();
  const order=()=>p.locator('.term-grid .term-card').allTextContents();
  async function capture(tag){
    const overflows=await p.evaluate(()=>Array.from(document.querySelectorAll('.bench61,.term-board,.term-column,.term-card,.term-best')).filter(el=>el.scrollWidth>el.clientWidth+2)
      .map(el=>[el.className,el.textContent,el.scrollWidth,el.clientWidth]));
    assert.deepEqual(overflows,[],tag+' widths '+JSON.stringify(overflows));
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    if(dir)await p.screenshot({path:dir+'/'+engine+'-'+w+'-'+tag+'.png',fullPage:true});
  }
  const cd=engine==='chrome'&&w===1024?await p.context().newCDPSession(p):null;
  async function drag(a,b,cancel=false){
    await btn(a).scrollIntoViewIfNeeded();
    await b.scrollIntoViewIfNeeded();
    const centre=async node=>{
      const {x,y,width,height}=await node.boundingBox();
      return {x:x+width/2,y:y+height/2};
    };
    const start=await centre(btn(a)),end=await centre(b);
    assert.ok(start.y>=0&&start.y<h&&end.y>=0&&end.y<h,JSON.stringify({a,start,end,w}));
    if(cd){
      const touch=(type,point)=>cd.send('Input.dispatchTouchEvent',{type,touchPoints:point?[point]:[]});
      await touch('touchStart',start);
      for(let k=1;k<=6;k++)await touch('touchMove',{x:start.x+(end.x-start.x)*k/6,y:start.y+(end.y-start.y)*k/6});
      await touch(cancel?'touchCancel':'touchEnd');
    }else{
      await p.mouse.move(start.x,start.y);await p.mouse.down();
      await p.mouse.move(end.x,end.y,{steps:6});
      if(cancel)await p.keyboard.press('Escape');
      await p.mouse.up();
    }
    assert.equal(await p.locator('.drag-ghost').count(),0);
  }
  await click('language:zh','tab:2');await p.evaluate(()=>document.fonts.ready);
  assert.deepEqual(await top(),['−x','+8','+x2y2','+6y']);
  assert.equal(await evidence(),'');await capture('open');
  await drag('inspect:0',el('.pull-lane'),true);assert.ok(await btn('undo-terms').isDisabled());
  await drag('inspect:0',el('.pull-lane'));assert.equal(await btn('card:0').textContent(),'−x');
  await click('term-details','degree');assert.match(await evidence(),/係數−1/);
  assert.match(await evidence(),/更多變數因子/);
  await capture('wrong');
  await click('inspect:2','degree');
  assert.match(await evidence(),/選對/);await capture('right');
  await click('degree','inspect:1');
  assert.doesNotMatch(await evidence(),/係數/);
  assert.match(await evidence(),/常數項/);
  await click('remove','degree');
  assert.equal((await top()).length,3);assert.match(await evidence(),/次數=4/);
  await click('restore','add');
  assert.equal(await p.locator('[data-max]').count(),2);await capture('twin');
  await drag('inspect:2',btn('remove'));assert.equal(await p.locator('[data-max]').count(),1);
  await click('remove');assert.match(await evidence(),/次數=1/);
  await click('undo-terms','redo-terms');assert.match(await evidence(),/次數=1/);
  await click('restore','restore','built');assert.match(await evidence(),/次數=5/);
  await click('built');assert.match(await txt('.wrong'),/更換一個因子/);
  await click('add','language:bi');assert.equal((await top()).length,7);await capture('seven');
  await click('language:en','reset-terms','term-details');assert.match(await evidence(),/Termcount/);
  await click('tab:3');assert.equal(await evidence(),'');
  await click('show-order','move:0','move:1');
  assert.match(await evidence(),/Onevalidarrangement/);assert.match(await txt('.term-check'),/Selectedindices/);
  await click('reset-order');assert.equal(await evidence(),'');
  await select('example','mixed');await click('indices');
  assert.deepEqual(await order(),['+2xy3','−5x2','+y4','−x']);
  await drag('move:2',btn('move:0'),true);assert.deepEqual(await order(),['+2xy3','−5x2','+y4','−x']);
  await drag('move:2',btn('move:0'));assert.deepEqual(await order(),['+y4','+2xy3','−5x2','−x']);
  assert.equal(await p.locator('[data-inversion]').count(),2);await capture('neighbors');
  await btn('move:3').press('ArrowLeft');assert.deepEqual(await order(),['+y4','+2xy3','−x','−5x2']);
  assert.equal(await p.locator('[data-inversion]').count(),0);
  await click('move:1','move:2');assert.match(await txt('.term-check'),/Inorder/);
  await click('test-order','show-order');assert.equal((await evidence()).match(/−21/g).length,2);
  await capture('ties');
  await select('axis','y');await click('language:bi');assert.match(await txt('.term-check'),/Selectedindices/);
  await capture('mixed');await select('dir',-1);
  await click('tab:2','inspect:0','later','tab:3');
  assert.deepEqual(await order(),['+y4','−x','+2xy3','−5x2']);
  await click('tab:2','remove','tab:3');assert.equal((await order()).length,3);
  assert.ok(await btn('undo-order').isDisabled());
  await select('example','single');await click('show-order');assert.match(await evidence(),/7−x/);
  await select('dir',-1);assert.match(await evidence(),/−x4\+3x2/);
  await capture('single');
  await click('tab:2','reset-terms','tab:0');
  await select('mono-num',9);await select('mono-den',5);await select('mono-y',5);
  for(const x of [3,4,5]){
    await click('tab:0');await select('mono-x',x);await click('tab:2','built');
  }
  await click('degree');await capture('seven-fractions');
  await click('tab:3','indices','show-order','test-order');
  await capture('order-fractions');
  if(cd)await cd.detach();
  assert.deepEqual(errors,[]);
  console.log(engine,w,h,'terms and order OK');
}
(async()=>{
  for(const engine of ['chrome','webkit']){
    const b=engine==='chrome'?await chromium.launch({channel:'chrome'}):await webkit.launch();
    try{for(const [width,height] of [[1024,768],[390,844],[768,1024],[1440,900]]){
      const p=await b.newPage({viewport:{width,height},hasTouch:width!==1440});
      await inspect(p,engine,width,height);await p.close();
    }}finally{await b.close();}
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
