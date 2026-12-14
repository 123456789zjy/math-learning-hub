const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const dir='.school-bank/teacher-sequence/51-cut/';
fs.mkdirSync(dir,{recursive:true});
const link='http://127.0.0.1:'+(process.env.MATH_HUB_PORT||4278)+'/labs/s1/chapter-05/5.1-polygons-and-areas/';
async function check(browser,width,height,touch,name) {
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch});
  p.setDefaultTimeout(4000);
  const errors=[];
  p.on('pageerror',e=>{errors.push(e);console.log(e)});
  const screenshot=async tag=>{
    await p.evaluate(()=>window.scrollTo(0,0));
    await p.screenshot({path:dir+name+'-'+width+'-'+tag+'.png',fullPage:true});
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
  };
  const click=async selector=>touch?p.locator(selector).tap():p.locator(selector).click();
  const tab=key=>click('[data-do='+key+']');
  const cmd=key=>click('[data-cut='+key+']');
  const parts=()=>p.locator('.cut-piece').count();
  const vals=()=>p.locator('.cut51 output').textContent();
  const select=kind=>p.selectOption('.cut51 [data-key=kind]',kind);
  const point=async(x,y)=>{
    await p.locator('.cut51>svg').scrollIntoViewIfNeeded();
    return p.evaluate(([x,y])=>{
      const svg=document.querySelector('.cut51>svg');
      const points=svg.querySelector('[data-part="0"]').points;
      const all=[...svg.querySelectorAll('.cut-piece')].flatMap(el=>[...el.points]);
      const minX=Math.min(...all.map(q=>q.x)),maxX=Math.max(...all.map(q=>q.x)),maxY=Math.max(...all.map(q=>q.y));
      const scale=(maxX-minX)/+document.querySelector('.cut51 [data-key=b]').value;
      const v=new DOMPoint(minX+x*scale,maxY-y*scale).matrixTransform(svg.getScreenCTM());
      return [v.x,v.y];
    },[x,y]);
  };
  const tap=async(x,y)=>{
    const coords=await point(x,y);
    if(touch)await p.touchscreen.tap(...coords);
    else await p.mouse.click(...coords);
  };
  const drag=async(a,b,escape=false)=>{
    const start=await point(...a),end=await point(...b);
    await p.mouse.move(...start); await p.mouse.down(); await p.mouse.move(...end,{steps:10});
    if(escape)await p.keyboard.press('Escape');
    await p.mouse.up();
  };
  await p.goto(link);
  await tab('zh');await tab('tab2');
  await p.evaluate(()=>document.fonts.ready);
  await screenshot('initial');
  assert.equal(await parts(),1);
  if(touch){await tap(2,2);await tap(0,2);}else await drag([2,2],[0,2]);
  assert.equal(await parts(),2);
  await cmd('reveal');
  assert.match(await vals(),/16 \+ 4 = 20|4 \+ 16 = 20/);
  await tap(0,4);await tap(2,4);
  assert.match(await vals(),/保留原圖/);
  assert.equal(await parts(),2);
  await screenshot('invalid');
  await cmd('p0');await cmd('separate');await cmd('perimeter');
  assert.match(await vals(),/24 \+ 2 × 2 = 28 cm/);
  await screenshot('separate');
  await cmd('save');await tap(2,2);await tap(2,0);await cmd('reveal');
  assert.match(await vals(),/8 \+ 12 = 20|12 \+ 8 = 20/);
  assert.match(await vals(),/16 \+ 4 = 20|4 \+ 16 = 20/);
  await screenshot('compare');
  await tab('bi');assert.equal(await parts(),2);
  await cmd('swap');await cmd('undo');await cmd('redo');
  assert.equal(await parts(),2);
  await tab('en');await screenshot('english');
  await select('T');
  await tap(2,2);await tap(6,2);await cmd('reveal');
  assert.match(await vals(),/16 \+ 8 = 24|8 \+ 16 = 24/);
  await tap(4,2);await tap(4,4);
  assert.equal(await parts(),3);
  assert.match(await vals(),/8 \+ 8 \+ 8 = 24/);
  await screenshot('three');
  await cmd('undo');assert.equal(await parts(),2);await cmd('redo');assert.equal(await parts(),3);
  await select('flat');
  await p.fill('.cut51 [data-key=h]','5');
  await tap(0,3);await tap(8,3);await cmd('reveal');
  assert.match(await vals(),/12 \+ 24 = 36|24 \+ 12 = 36/);
  await cmd('p0');await screenshot('flat');
  await tab('tab3');await tab('reveal');
  assert.match(await p.locator('.work>output').textContent(),/12 \+ 24 = 36|24 \+ 12 = 36/);
  await tab('tab2');assert.equal(await parts(),2);
  await cmd('reset');
  await cmd('edit');
  await drag([2,2],[3,3]);
  assert.equal(await p.inputValue('[data-key=x]'),'3');
  await cmd('undo');await drag([2,2],[0,2],true);assert.equal(await parts(),1);
  await p.locator('.cut51>svg').focus();await p.keyboard.press('ArrowRight');await p.keyboard.press('Enter');
  for(let i=0;i<12;i++)await p.keyboard.press('ArrowRight');
  await p.keyboard.press('Enter');
  assert.equal(await parts(),2);
  await cmd('reset');
  if(touch&&name==='Chrome'){
    const cdp=await p.context().newCDPSession(p);
    await p.evaluate(()=>{
      window.events=[];
      for(const kind of ['pointerdown','pointermove','pointerup','pointercancel','lostpointercapture'])document.addEventListener(kind,e=>window.events.push([kind,e.clientX,e.clientY,e.target.tagName,e.target.getAttribute('class'),window.scrollY]),true)
    });
    const [ax,ay]=await point(2,2),[bx,by]=await point(2,0);
    const finger=(type,t)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:t==null?[]:[{x:ax+(bx-ax)*t,y:ay+(by-ay)*t}]});
    await finger('touchStart',0);await finger('touchMove',.6);await finger('touchCancel');
    assert.equal(await parts(),1);
    await finger('touchStart',0);await finger('touchMove',.6);await finger('touchMove',1);await finger('touchEnd');
    if(await parts()!==2)console.log(await p.evaluate(()=>window.events),await vals());
    assert.equal(await parts(),2);
  }
  await select('flat');await p.fill('.cut51 [data-key=b]','4');await p.fill('.cut51 [data-key=h]','8');
  await cmd('edit');await p.fill('.cut51 [data-key=x]','1.75');await cmd('out');await cmd('out');await cmd('out');
  await screenshot('narrow');
  await p.fill('.cut51 [data-key=b]','10');await p.fill('.cut51 [data-key=h]','3');
  await p.fill('.cut51 [data-key=x]','0.625');await cmd('normal');await cmd('in');
  await screenshot('wide');
  assert.deepEqual(errors,[]);await p.close();console.log(name,width,'passed');
}
(async()=>{
  for(const [type,options,name] of [[chromium,{channel:'chrome'},'Chrome'],[webkit,{},'WebKit']]){
    const b=await type.launch(options);
    try{
      for(const [w,h,t] of [[1024,768,true],[390,844,true],[768,1024,true],[1440,900,false]])await check(b,w,h,t,name);
    }finally{await b.close();}
  }
})().catch(e=>{console.error(e);process.exitCode=1;});
