// Against the review server only. Set MATH_HUB_SCREENSHOTS to save local evidence.
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const base=process.env.MLH_PREVIEW_URL||'http://127.0.0.1:4278';
const folder=process.env.MATH_HUB_SCREENSHOTS;
if(folder)fs.mkdirSync(folder,{recursive:true});

async function investigate(browser,engine,width,height){
  const page=await browser.newPage({viewport:{width,height},hasTouch:width<1400});
  const errors=[];
  page.setDefaultTimeout(4500);
  page.on('pageerror',err=>errors.push(err.message));
  const one=selector=>page.locator('css:light='+selector).first();
  const button=key=>one('[data-action="'+key+'"]');
  const act=key=>button(key).click();
  const input=key=>one('[data-key="'+key+'"]');
  const choice=(key,value)=>input(key).selectOption(value);
  const read=()=>one('#read52').innerText();
  const set=async (key,value)=>input(key).evaluate((el,n)=>{
    el.value=n;
    for(const type of ['input','change'])el.dispatchEvent(new Event(type,{bubbles:true}));
  },value);
  const check=async tag=>{
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),true,'overflow '+tag);
    const bad=await page.evaluate(()=>Array.from(document.querySelectorAll('#views svg')).some(s=>/NaN|undefined|Infinity/.test(s.innerHTML)));
    assert.ok(!bad,'invalid SVG '+tag);
    assert.deepEqual(errors,[]);
    if(folder)await page.screenshot({path:path.join(folder,engine+'-'+width+'-'+tag+'.png'),fullPage:true});
  };
  const drag=async(selector,dx,dy,cancel=false)=>{
    await page.evaluate(()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(()=>resolve()))));
    const el=one(selector);
    await el.scrollIntoViewIfNeeded();
    const b=await el.boundingBox(),x=b.x+b.width/2,y=b.y+b.height/2;
    if(engine==='chrome'&&width<1400){
      const cdp=await page.context().newCDPSession(page);
      const move=(type,t=0)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:t<0?[]:[{x:x+dx*t,y:y+dy*t,id:1,radiusX:3,radiusY:3,force:.7}]});
      try{
        await move('touchStart');
        for(let i=1;i<=7;i++)await move('touchMove',i/7);
        await move(cancel?'touchCancel':'touchEnd',-1);
      }finally{await cdp.detach();}
    }else{
      await page.mouse.move(x,y);await page.mouse.down();
      await page.mouse.move(x+dx,y+dy,{steps:9});await page.mouse.up();
    }
  };
  await page.goto(base+'/labs/s1/chapter-05/5.2-prisms/');
  await page.evaluate(()=>document.fonts.ready);
  await act('zh');
  assert.equal(await page.locator('#main-view polygon').count(),1);
  assert.equal(await read(),'');
  await check('base');
  await drag('[data-drag=pull]',0,-68);
  assert.ok(+await input('pull').inputValue()>0);
  await act('undo');assert.equal(await input('pull').inputValue(),'0');
  await act('redo');assert.ok(+await input('pull').inputValue()>0);
  await act('stage-2');await act('display-correspondence');
  await set('h',4);await set('s',3);await set('pull',50);
  assert.match(await read(),/目前柱高 2 cm.*1.5 cm.*2.5 cm/);
  await check('half');await set('pull',100);await act('next-pair');
  assert.deepEqual(await page.locator('[data-prism-match]').allTextContents(),['B','B′']);
  await act('display-roles');await choice('kind','slot');await act('stage-3');
  await check('channel');
  await act('display-roles');await choice('kind','triangle');await act('stage-0');
  await drag('#main-view [data-base-vertex="0"]',28,-14);
  assert.equal(await input('kind').inputValue(),'custom');
  await act('stage-3');await act('bi');assert.equal(await input('kind').inputValue(),'custom');
  await act('undo');assert.equal(await input('kind').inputValue(),'custom');
  await act('zh');await act('tab1');
  assert.equal(await page.locator('[data-prism-section]').count(),0);
  await act('display-cut');await act('display-details');
  for(const [kind,expected] of Object.entries({pyramid:6,frustum:13.5,pinched:6,bend:24,equalEnds:13.5,axial:15})){
    await choice('solid',kind);await set('t',50);
    assert.ok((await read()).includes('B = '+expected+' cm²'),await read());
  }
  await choice('solid','pyramid');await set('w',10);await set('s',6);await set('t',100);
  assert.equal(await page.locator('#second-preview [data-section-point]').count(),1);
  assert.ok(await one('#base-preview').evaluate(svg=>{
    const p=svg.querySelector('[data-prism-section]').getBBox();
    return p.x>=0&&p.y>=0&&p.x+p.width<=svg.clientWidth+1&&p.y+p.height<=svg.clientHeight+1;
  }));
  await check('apex');
  await act('reset');await choice('solid','bend');await act('display-cut');
  await drag('#main-view [data-drag=t]',0,-30);
  assert.ok(+await input('t').inputValue()>50);
  await set('t',50);await act('display-path');await act('display-details');
  await check('bend');
  await act('play');await page.waitForTimeout(220);await act('play');
  const t=await input('t').inputValue();assert.ok(+t>50);await act('en');
  assert.equal(await input('t').inputValue(),t);
  await act('tab2');await choice('kind','rectangle');
  for(const [i,j,h] of [[0,1,5],[3,5,6],[2,4,4]]){
    await act('clear-pick');await act('face-'+j);await act('turn');await act('face-'+i);
    await act('validate');await act('display-height');
    assert.ok((await read()).includes('h = '+h+' cm'),await read());
    assert.equal(await page.locator('#main-view [data-right-angle]').count(),1);
  }
  await set('s',3);assert.ok((await read()).includes('h = 4 cm'));
  await act('bi');await check('alternate-base');
  await act('blind');await act('face-2');await act('face-4');await act('validate');
  assert.match(await read(),/original pair/);
  await act('clear-pick');await choice('kind','square');await set('s',0);await set('h',6);
  await act('face-0');await act('face-2');await act('validate');
  assert.match(await read(),/✓ 全等.*× 平行/);
  await act('zh');await act('tab3');
  await drag('[data-drag=s]',58,26);assert.ok(+await input('s').inputValue()>0);
  assert.equal(await input('h').inputValue(),'4');
  await set('s',3);await act('display-height');await act('display-details');
  assert.match(await read(),/h = 4 cm.*側棱 = 5 cm/);
  await act('display-side');await act('next-side');
  assert.match(await read(),/長方形/);
  await act('lay');await check('height');
  await act('side');assert.equal(await one('#main-view [data-right-angle]').textContent(),'⊥');
  await act('iso');
  if(width<1400&&engine==='chrome'){
    await drag('[data-drag=h]',0,36,true);
    assert.equal(await input('h').inputValue(),'4');
  }
  await drag('[data-drag=h]',0,36);assert.ok(+await input('h').inputValue()<4);
  await act('compare-alt');await act('display-altitude');await act('display-details');
  assert.match(await read(),/三角形的高 = 5 cm/);
  assert.equal(await page.locator('#main-view [data-right-angle]').count(),1);
  await act('display-prismH');assert.match(await read(),/h = 7 cm/);
  assert.equal(await page.locator('#main-view [data-right-angle]').count(),2);
  await check('two-heights');
  await set('s',2);await act('side');
  assert.match(await read(),/三角形的高 = 5 cm.*h = 7 cm.*A\/B/);
  assert.equal(await page.locator('#main-view text').filter({hasText:'A/B'}).count(),1);
  const signs=await page.locator('#main-view [data-right-angle]').evaluateAll(els=>els.map(el=>el.getBoundingClientRect().x));
  assert.ok(Math.abs(signs[0]-signs[1])>16);
  await check('two-heights-side');await act('iso');await set('s',0);
  await act('display-altitude');assert.doesNotMatch(await read(),/三角形的高/);
  await act('display-altitude');await act('tri-edge-1');
  assert.doesNotMatch(await read(),/三角形的高 = 5/);
  await act('tri-edge-0');await set('d',3);
  assert.match(await read(),/三角形的高 = 3 cm.*h = 7 cm/);
  await input('s').fill('3');await act('display-lateral');
  assert.equal(await button('display-lateral').getAttribute('aria-pressed'),'true');
  await act('tab4');await choice('kind','notch');await choice('feature','vertex');
  await act('display-hiddenStructure');
  assert.equal(await page.locator('[data-structure]').count(),12);
  await one('[data-structure] circle').click({force:true});
  assert.match(await read(),/1/);
  await choice('feature','edge');assert.equal(await page.locator('[data-structure]').count(),18);
  await choice('feature','vertex');assert.match(await read(),/1/);
  await act('display-details');await check('marks');
  await act('tab6');assert.equal(await read(),'');
  await act('display-details');assert.match(await read(),/正角柱/);
  await set('s',3);assert.match(await read(),/斜稜柱/);
  await act('straight');await act('display-regular');
  await drag('#base-preview [data-base-vertex="0"]',-24,12);
  assert.match(await read(),/非正|不是正/);
  await act('bent');assert.match(await read(),/非稜柱/);
  await check('classify');
  await act('tab3');await one('[data-board=present]').click();
  await one('[data-board=freeze]').click();
  await act('straight');await act('en');
  assert.equal(await input('s').inputValue(),'0');
  await check('project');
  await one('[data-board=present]').click();
  await act('tab5');await check('practice');
  await page.close();
}
(async()=>{
  for(const [type,engine] of [[chromium,'chrome'],[webkit,'webkit']]){
    const b=await type.launch(engine==='chrome'?{channel:'chrome'}:{});
    try{
      for(const [w,h] of [[1024,768],[390,844],[768,1024],[1440,900]]){
        await investigate(b,engine,w,h);
        console.log(engine,w,'×',h,'passed');
      }
    }finally{await b.close()}
  }
})().catch(e=>{console.error(e);process.exitCode=1});
