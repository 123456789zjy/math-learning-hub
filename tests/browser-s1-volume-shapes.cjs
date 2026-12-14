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
  const act=k=>p.locator('button[data-action="'+k+'"]').first().click();
  const choose=(k,v)=>p.locator('[data-key="'+k+'"]').selectOption(v);
  const lang=k=>p.locator('[data-language="'+k+'"]').first().click();
  const field=k=>p.locator('#c-'+k+'-number');
  async function set(k,v){
    await field(k).fill(String(v));await field(k).blur();
  }
  const txt=()=>p.locator('#shape-note').innerText();
  async function shot(name){
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1));
    assert.deepEqual(errors,[]);
    if(folder)await p.screenshot({path:path.join(folder,engine+width+'-'+name+'.png'),fullPage:true});
  }
  async function drag(k,dx,dy){
    await p.locator('#triangle').evaluate(el=>el.scrollIntoView({behavior:'instant',block:'center'}));
    // The resize observer replaces the SVG children as the layout settles.
    const {x,y,width:w,height:h}=await p.evaluate(key=>new Promise(resolve=>requestAnimationFrame(()=>
      resolve(document.querySelector('#triangle [data-drag="'+key+'"]').getBoundingClientRect().toJSON())
    )),k);
    assert.ok(w>0&&h>0);
    await p.mouse.move(x+w/2,y+h/2);await p.mouse.down();
    await p.mouse.move(x+w/2+dx,y+h/2+dy,{steps:6});await p.mouse.up();
  }
  await p.goto(base+'/labs/s1/chapter-05/5.3-volume-of-prisms/');
  await lang('zh');await p.locator('[data-panel=c]').click();
  await p.evaluate(()=>document.fonts.ready);
  const marks=p.locator('#triangle [data-right-angle]');
  assert.equal(await marks.count(),0);
  await shot('entry');
  await act('toggle-t');await act('toggle-h');assert.equal(await marks.count(),2);
  await act('area');await act('reveal');
  await drag('altitude',-38,17);assert.ok(+await field('altitude').inputValue()<5);
  assert.equal(await field('height').inputValue(),'7');
  await act('undo');assert.equal(await field('altitude').inputValue(),'5');
  await drag('height',0,44);assert.ok(+await field('height').inputValue()<7);
  assert.equal(await field('altitude').inputValue(),'5');
  await act('undo');
  await set('base',6);await set('height',4);await act('equal-heights');
  assert.match(await txt(),/48 cm/);assert.match(await txt(),/碰巧/);
  await set('height',6);assert.match(await txt(),/72 cm/);
  assert.match(await p.locator('#mistake-result').innerText(),/48 cm/);
  await act('lay');await act('double');await shot('two-heights');
  await act('home');await choose('kind','step');await act('area');await act('reveal');
  for(const id of ['across','down','fill']){
    await act('cut-'+id);assert.equal(await p.locator('[data-seam]').count(),4);
    await drag('spread',32,-15);
    assert.ok(+await field('spread').inputValue()>50);
    assert.match(await txt(),/96 cm/);
    await act('undo');assert.equal(await field('spread').inputValue(),'50');
    assert.match(await txt(),/96 cm/);await shot('step-'+id);
  }
  await p.locator('#extra-shape summary').click();await set('cut',6);
  assert.equal(await field('cut').inputValue(),'2');assert.match(await txt(),/切口/);
  for(const [k,goal] of [['corner',108],['house',84],['parallel',72],['trapezium',72]]){
    await choose('kind',k);
    if(k==='corner'||k==='house')await act(k==='corner'?'cut-fill':'cut-roof');
    if(k==='house'){
      await set('spread',100);
      assert.equal(await p.locator('#shape-alert').isVisible(),false);
    }
    await act('area');await act('reveal');assert.match(await txt(),new RegExp(goal+' cm'));await shot(k);
  }
  await set('base',5);await set('top',7);await set('altitude',4);await set('height',5);
  await act('inverse');await choose('unknown','top');
  const target=p.locator('#shape-given');
  assert.match(await target.innerText(),/120 cm/);
  assert.doesNotMatch(await target.innerText(),/7/);
  await drag('trial',48,0);
  assert.ok(+await field('trial').inputValue()>3);
  await set('trial',6);await lang('en');await shot('trial');
  assert.equal(await field('trial').inputValue(),'6');
  assert.match(await target.innerText(),/120 cm/);
  await act('back');await act('check');assert.match(await txt(),/7 cm/);
  await choose('unknown','altitude');await act('lay');await lang('bi');await act('back');
  assert.match(await txt(),/4 cm/);await shot('inverse');
  await act('inverse');assert.equal(await field('top').inputValue(),'7');
  await act('reset-c');assert.equal(await marks.count(),0);assert.equal(await field('base').inputValue(),'8');
  await shot('reset');await p.close();console.log(engine,width,'passed');
}
(async()=>{
  await Promise.all(['chrome','webkit'].map(async engine=>{
    const b=engine==='chrome'?await chromium.launch({channel:'chrome'}):await webkit.launch();
    try{for(const [w,h]of [[1024,768],[390,844],[768,1024],[1440,900]])await run(b,engine,w,h);}
    finally{await b.close();}
  }));
})().catch(e=>{console.error(e);process.exitCode=1;});
