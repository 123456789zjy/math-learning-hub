const assert=require('node:assert/strict'),fs=require('node:fs');
const {chromium,webkit}=require('playwright');
const dir=process.env.MATH_HUB_SCREENSHOTS;
if(dir)fs.mkdirSync(dir,{recursive:true});
async function run(page,engine,width,height){
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  page.setDefaultTimeout(4500);
  await page.goto((process.env.MLH_PREVIEW_URL||'http://127.0.0.1:4278')+'/labs/s1/chapter-06/6.1-polynomials/');
  const el=selector=>page.locator(selector).first();
  const btn=k=>el('[data-action="'+k+'"]');
  const act=async(...keys)=>{for(const k of keys)await btn(k).click()};
  const num=(key,n)=>el('[data-field="'+key+'"]').selectOption(String(n));
  const object=k=>el('[data-object="'+k+'"]');
  const target=k=>el('[data-receiver="'+k+'"]');
  const text=selector=>el(selector).textContent();
  const snapshot=async name=>{
    const checks=await page.evaluate(()=>{
      const box=document.querySelector('.bench61');
      const small=[...box.querySelectorAll('button,select')].filter(el=>el.offsetWidth&&
        (el.offsetWidth<44||el.offsetHeight<44)).map(el=>el.outerHTML.slice(0,140));
      const clips=[...box.querySelectorAll('.f61-line,.f61-live,.f61-test,.f61-tally,.f61-ticks,.f61-step,.f61-source')].filter(el=>el.clientWidth&&el.scrollWidth>el.clientWidth+3).map(el=>el.className);
      return {clips,overflow:document.documentElement.scrollWidth>innerWidth+1,small,bottom:Math.round(box.getBoundingClientRect().bottom+scrollY)};
    });
    if(dir)await page.screenshot({path:dir+'/'+engine+'-'+width+'-'+name+'.png',fullPage:true});
    assert.deepEqual(checks.clips,[],name+' clipped '+JSON.stringify(checks.clips));
    assert.deepEqual(checks.small,[],name+' targets '+JSON.stringify(checks.small));
    assert.equal(checks.overflow,false,'overflow '+name);
    return checks.bottom;
  };
  async function drag(src,dst,anchor=.5){
    const a=object(src),b=target(dst);
    await b.scrollIntoViewIfNeeded();await a.scrollIntoViewIfNeeded();
    const r=await a.boundingBox(),s=await b.boundingBox();
    const x=r.x+r.width*anchor,y=r.y+r.height/2;
    await page.mouse.move(x,y);await page.mouse.down();
    await page.mouse.move(s.x+s.width/2,s.y+s.height/2,{steps:10});await page.mouse.up();
  }
  await act('language:zh');
  await page.evaluate(()=>document.fonts.ready);
  assert.equal(await text('[data-current-term]'),'−4x2y3');
  assert.equal(await page.locator('[data-degree]').count(),0);
  assert.equal(await page.locator('.f61-token').count(),0);
  const open=await snapshot('open');
  await drag('part:x','group:x');
  assert.equal(await page.locator('.f61-token').count(),2);
  await act('pin-mono','mono-degree');
  assert.equal(await text('[data-degree]'),'次數 = 2 + 3 = 5');
  await num('mono-sign',1);await num('mono-num',1);
  assert.equal(await text('[data-current-term]'),'x2y3');
  await act('part:coefficient');assert.equal(await text('[data-inspection]'),'係數 = 1');
  await act('unpack');
  if(width===1024){
    const a=await object('take:x:1').boundingBox(),b=await target('group:y').boundingBox();
    await page.mouse.move(a.x+a.width/2,a.y+a.height/2);
    await page.mouse.down();await page.mouse.move(b.x+b.width/2,b.y+b.height/2,{steps:6});
    await page.keyboard.press('Escape');await page.mouse.up();
    assert.equal(await page.locator('.drag-ghost').count(),0);
    assert.equal(await text('[data-current-term]'),'x2y3');
  }
  await drag('take:x:1','group:y');
  assert.equal(await text('[data-current-term]'),'xy4');
  const proof=await snapshot('equal');
  assert.deepEqual(await page.locator('[data-degree]').allTextContents(),['次數 = 2 + 3 = 5','次數 = 1 + 4 = 5']);
  await drag('take:x:1','bin');
  assert.equal(await text('[data-current-term]'),'y4');
  await act('undo-mono');assert.equal(await text('[data-current-term]'),'xy4');
  await act('redo-mono');assert.equal(await text('[data-current-term]'),'y4');
  await drag('give:x','whole');assert.equal(await text('[data-current-term]'),'xy4');
  await num('mono-y',5);
  await drag('take:x:1','group:y');assert.equal(await text('[data-current-term]'),'xy5');
  assert.match(await text('.f61-error'),/五/);
  await act('undo-mono');assert.equal(await text('[data-current-term]'),'xy4');
  await num('mono-x',0);await num('mono-y',0);await num('mono-sign',-1);
  assert.equal(await text('[data-current-term]'),'−1');
  await act('language:en');assert.deepEqual(await page.locator('[data-degree]').allTextContents(),['Degree = 2 + 3 = 5','Degree = 0']);
  await num('mono-num',8);await num('mono-den',2);
  assert.equal(await text('[data-current-term]'),'−82');
  await snapshot('constant');
  await num('mono-x',5);await num('mono-y',5);await act('language:bi');await snapshot('all');
  await act('language:en','reset-mono','unpack');
  await btn('exchange:y').focus();await page.keyboard.press('Enter');
  assert.equal(await text('[data-current-term]'),'−4x3y2');
  await act('undo-mono');
  if(engine==='chrome'&&width===1024){
    const cd=await page.context().newCDPSession(page);
    await object('take:x:1').scrollIntoViewIfNeeded();
    const a=await object('take:x:1').boundingBox(),b=await target('group:y').boundingBox();
    const touch=(type,r)=>cd.send('Input.dispatchTouchEvent',{type,touchPoints:r?[{id:2,x:r.x+r.width/2,y:r.y+r.height/2}]:[]});
    await touch('touchStart',a);await touch('touchMove',b);await touch('touchCancel');
    assert.equal(await text('[data-current-term]'),'−4x2y3');
    assert.equal(await page.locator('.drag-ghost').count(),0);
    await touch('touchStart',a);await touch('touchMove',b);await touch('touchEnd');
    assert.equal(await text('[data-current-term]'),'−4xy4');
    await act('undo-mono');await cd.detach();
  }
  await act('tab:1');
  assert.equal(await text('[data-current-class]'),'−82');
  assert.equal(await page.locator('.f61-why').count(),0);
  assert.doesNotMatch(await text('.f61-bins'),/One-term polynomial/);
  const classification=await snapshot('class');
  await drag('class','category:many',.16);
  assert.match(await text('.f61-bins'),/One-term polynomial/);
  assert.match(await text('.f61-why'),/Look again.*−4.*one term/);
  await drag('class','category:one',.16);
  assert.match(await text('.f61-why'),/That fits/);
  await drag('piece','top');assert.match(await text('[data-current-class]'),/−8y2/);
  assert.match(await text('.f61-why'),/Coefficient = −4/);
  assert.doesNotMatch(await text('.f61-why'),/fits/);
  await drag('attached','bottom');
  assert.equal(await text('[data-current-class]'),'−8y');
  assert.match(await text('.f61-why'),/denominator/);
  await act('join:sum');
  assert.notEqual(await text('.f61-error'),'');
  assert.equal(await text('[data-current-class]'),'−8y');
  await act('category:neither');
  assert.match(await text('.f61-why'),/That fits/);
  await snapshot('variable');
  await act('place:off','join:sum');
  assert.match(await text('.f61-why'),/two-term/);
  await act('join:product');assert.match(await text('.f61-why'),/one term/);
  await act('undo-class');assert.match(await text('.f61-why'),/two-term/);
  await act('transfer');assert.equal(await page.locator('.f61-why').count(),0);
  await act('criteria','language:bi');assert.match(await text('.f61-why'),/−13/);
  await snapshot('transfer');
  await act('flip');assert.match(await text('.f61-why'),/denominator/);await snapshot('flip');
  await act('new-class');assert.equal(await page.locator('.f61-why').count(),0);
  await act('language:zh','reset-class','tab:0');
  assert.equal(await text('[data-current-term]'),'−4x2y3');
  assert.deepEqual(errors,[]);
  console.log(engine,width,height,{open,proof,classification});
}
(async()=>{
  for(const engine of ['chrome','webkit']){
    const browser=engine==='chrome'?await chromium.launch({channel:'chrome'}):await webkit.launch();
    try{
      console.log(browser.version());
      for(const [width,height] of [[1024,768],[390,844],[768,1024],[1440,900]]){
        const page=await browser.newPage({viewport:{width,height},hasTouch:width<1400});
        await run(page,engine,width,height);
        await page.close();
      }
    }finally{await browser.close();}
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
