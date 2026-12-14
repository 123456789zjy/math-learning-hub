const {chromium,webkit}=require('playwright'), assert=require('node:assert/strict');
const origin=process.env.MLH_PREVIEW_URL||'http://127.0.0.1:4278';
const url=origin+'/labs/s1/chapter-05/5.1-polygons-and-areas/';
async function test(browser,width,height,engine){
  const p=await browser.newPage({viewport:{width,height},hasTouch:true});
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(4500);
  const el=css=>p.locator(css), act=async(...keys)=>{for(const k of keys)await el('[data-do='+k+']').click()};
  const data=k=>el('[data-key="'+k+'"]');
  const fill=async(k,value)=>{await data(k).fill(String(value));await data(k).press('Tab')};
  const out=()=>el('.work > output').innerText();
  const shot=async name=>{
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    if(!process.env.BOUNDARY_SHOTS)return;
    await p.evaluate(()=>window.scrollTo(0,0));
    await p.screenshot({path:process.env.BOUNDARY_SHOTS+'/'+engine+width+'-'+name+'.png',fullPage:true});
  };
  const drag=async(id,x,y,abort=false)=>{
    const dot=el('[data-b51='+id+']');
    await dot.scrollIntoViewIfNeeded();
    const r=await dot.boundingBox();
    await p.mouse.move(r.x+r.width/2,r.y+r.height/2);
    await p.mouse.down();await p.mouse.move(r.x+r.width/2+x,r.y+r.height/2+y,{steps:8});
    if(abort)await p.keyboard.press('Escape');
    await p.mouse.up();
  };
  const coords=()=>el('.work svg polygon').evaluate(e=>e.getAttribute('points').split(' ').map(s=>s.split(',').map(Number)));
  try{
    await p.goto(url);await p.evaluate(()=>document.fonts.ready);
    await act('zh');assert.equal(await el('.work > svg text').count(),0);await shot('entry');
    await act('labels');assert.equal(await el('.work > svg text').count(),5);await act('labels','zoomIn');
    const k=await el('.work > svg > g').first().evaluate(e=>Math.abs(e.getScreenCTM().d)),first=await coords();
    await drag('p0',.6*k,.5*k,true);
    assert.deepEqual(await coords(),first);
    await drag('p0',.6*k,.5*k);
    const moved=await coords();
    assert.ok(Math.abs(moved[0][0]-first[0][0]-.6)<.03);
    assert.ok(Math.abs(moved[0][1]-first[0][1]+.5)<.03);
    await el('[data-b51=p0]').press('ArrowDown');
    assert.equal((await coords())[0][1],moved[0][1]-.25);
    await act('undo','undo');assert.deepEqual(await coords(),first);
    await act('redo');assert.deepEqual(await coords(),moved);
    await act('reset');
    await fill('n',3);await data('example').selectOption('concave');
    assert.equal(await data('n').inputValue(),'4');
    await el('[data-b51=p1]').tap();
    assert.equal(await el('[data-b51-angle]').count(),1);
    await act('reveal');assert.match(await out(),/凹/);
    await data('example').selectOption('crossed');assert.match(await out(),/交叉/);
    for(const kind of ['open','curve']){
      await data('example').selectOption(kind);
      assert.equal(await el('.work svg polygon').count(),0);
      await act('restore');assert.match(await out(),/正多邊形/);
      await act('undo');assert.equal(await el('.work svg polygon').count(),0);
    }
    await act('predictRegular','marks','arcs','measures');
    assert.match(await out(),/65°.*115°/);assert.equal(await el('[data-b51-tick]').count(),4);
    await shot('equal-sides');
    await fill('angle',90);assert.match(await out(),/正多邊形/);
    await act('rotate','en');assert.match(await out(),/Regular polygon/);
    await act('fixAngles');await fill('width',6);
    assert.match(await out(),/Unequal sides.*Equal angles/);
    await act('grid','perimeter','area','tiles','all','rope');assert.match(await out(),/14 cm.*\n.*12 cm²/);
    await data('lock').selectOption('perimeter');await fill('w',6);
    assert.equal(await data('h').inputValue(),'1');
    assert.match(await out(),/6 cm²/);assert.match(await out(),/14 cm/);
    await act('reset','area');await data('lock').selectOption('area');await fill('w',7);
    assert.match(await out(),/12 cm²/);await fill('w',6);assert.equal(await data('h').inputValue(),'2');
    await act('perimeter','bi');assert.match(await out(),/16 cm/);
    await data('lock').selectOption('free');await fill('w',3.5);await fill('h',2.5);
    await act('tiles','all','rope');assert.match(await out(),/8.75 cm²/);
    await shot('partial');
    await act('reset','tiles');await drag('tile',64,-48);
    assert.doesNotMatch(await out(),/1 × 1 cm² = 1 cm²/);
    await act('zh','reset');await drag('size',45,0);
    assert.ok(+await data('w').inputValue()>4);
    await act('undo');assert.equal(await data('w').inputValue(),'4');
    await act('boundary');assert.equal(await data('width').inputValue(),'6');
    assert.deepEqual(errors,[]);
    console.log(engine,width,'passed');
  }finally{await p.close()}
}
(async()=>{
 for(const [engine,driver,options] of [['chrome',chromium,{channel:'chrome'}],['webkit',webkit,{}]]){
   const browser=await driver.launch(options);
   try{for(const [w,h] of [[1024,768],[390,844],[768,1024],[1440,900]])await test(browser,w,h,engine)}
   finally{await browser.close()}
 }
})().catch(e=>{console.error(e);process.exitCode=1});
