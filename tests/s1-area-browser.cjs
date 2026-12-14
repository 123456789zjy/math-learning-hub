// Live teacher operations. Start scripts/serve-school-review.py on loopback first.
const assert=require('node:assert/strict');
const {chromium,webkit}=require('playwright');
const route='http://127.0.0.1:'+(process.env.MATH_HUB_PORT||4278)+'/labs/s1/chapter-05/5.1-polygons-and-areas/';
const image='.school-bank/teacher-sequence/51-area/';
async function inspect(browser,width,height,touch){
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch});
  const errors=[];
  p.setDefaultTimeout(3000);
  p.on('pageerror',e=>errors.push(e.message));
  await p.goto(route);
  const action=k=>p.locator('[data-do="'+k+'"]').first().click();
  const input=k=>p.locator('.area51 [data-key="'+k+'"]');
  const shape=k=>input('shape').selectOption(k);
  const num=async(k,n)=>{await input(k).fill(String(n));await input(k).press('Tab')};
  const slide=t=>input('t').evaluate((node,v)=>{node.value=v;node.dispatchEvent(new Event('input',{bubbles:true}));node.dispatchEvent(new Event('change',{bubbles:true}))},t);
  const capture=async name=>{
    await p.evaluate(()=>{window.scrollTo(0,0);return document.fonts.ready});
    await p.screenshot({fullPage:true,path:image+width+'-'+name+'.png'});
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),name+' overflowed');
  };
  const out=()=>p.locator('.area51 > output').innerText();
  const at=async key=>p.locator('[data-action51="'+key+'"]').first().evaluate(node=>{
    const r=node.getBoundingClientRect();
    return [r.x+r.width/2,r.y+r.height/2]
  });
  const origin=async()=>p.locator('.area51 > svg polygon').first().evaluate(el=>{
    const m=el.getScreenCTM();
    return [...el.points].map(q=>{const {x,y}=q.matrixTransform(m);return [x,y]})
  });
  const drag=async (points,asTouch=false)=>{
    if(asTouch){
      const cdp=await p.context().newCDPSession(p);
      const dispatch=(type,touchPoints)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints});
      for(const [i,[x,y]] of points.entries())await dispatch(i?'touchMove':'touchStart',[{x,y}]);
      await dispatch('touchEnd',[]);await cdp.detach();
    }else{
      for(const [i,[x,y]] of points.entries()){
        await p.mouse.move(x,y,{steps:i?4:1});
        if(!i)await p.mouse.down();
      }
      await p.mouse.up();
    }
  };
  const centre=(a,b)=>a.map((x,i)=>(x+b[i])/2);
  await action('tab1');await action('zh');await capture('start');
  assert.doesNotMatch(await out(),/cm²/);
  const size=await p.locator('.area51 svg polygon').first().boundingBox();
  if(width>=1024)assert.ok(size.width>=240);
  await action('lock');
  const top=await at('apex');
  await drag([top,[top[0]+40,top[1]+35]],touch&&width!==768);
  assert.equal(await input('h').inputValue(),'4');
  assert.notEqual(await input('s').inputValue(),'2');
  const prev=await input('s').inputValue(),pos=await at('apex');
  await p.mouse.move(...pos);await p.mouse.down();await p.mouse.move(pos[0]-50,pos[1]);
  await p.keyboard.press('Escape');await p.mouse.up();
  assert.equal(await input('s').inputValue(),prev);
  await action('undo');assert.equal(await input('s').inputValue(),'2');
  await action('redo');assert.notEqual(await input('s').inputValue(),'2');
  await action('reset');assert.equal(await input('s').inputValue(),'2');
  await action('trial');
  let from=await at('foot'),vertices=await origin();
  await drag([from,[vertices[2][0],from[1]]],touch&&width!==768);
  assert.match(await out(),/垂線/);
  await action('trial');
  await num('h',3);await num('s',4);
  await action('edge1');await action('measure');await action('guides');await action('reveal');
  await capture('altitude');assert.match(await out(),/4.8 cm/);assert.match(await out(),/12 cm²/);
  await action('flat');await action('trial');await capture('flat');
  await action('trial');await action('rightCut');await action('destination');await slide(.5);
  await capture('mid');await slide(1);
  await capture('joined');assert.match(await out(),/24 cm²/);
  await action('rightCut');
  let [x,y]=await at('rotate');
  let [a,b,c]=await origin(),[u,v]=centre(b,c);
  const arc=Array.from({length:21},(_,i)=>{
    const t=i*Math.PI/20;
    return [u+(x-u)*Math.cos(t)+(y-v)*Math.sin(t),v-(x-u)*Math.sin(t)+(y-v)*Math.cos(t)]
  });
  await drag(arc,touch&&width!==768);
  assert.equal(await input('t').inputValue(),'1');
  assert.match(await out(),/兩份剛好/);
  assert.doesNotMatch(await out(),/示範/);
  await capture('manual');
  await action('undo');
  assert.equal(await input('t').inputValue(),'0');
  await action('play');await p.waitForTimeout(120);await action('play');
  const paused=await input('t').inputValue();
  assert.ok(Number(paused)>0&&Number(paused)<1);
  await action('en');assert.equal(await input('t').inputValue(),paused);await action('zh');
  await action('whole');await action('leftCut');await action('turn');
  assert.doesNotMatch(await out(),/兩份剛好/);
  const centroid=async selector=>p.locator(selector).evaluate(el=>{
    const d=[...el.points].map(q=>q.matrixTransform(el.getScreenCTM()));
    return [d.reduce((n,v)=>n+v.x/d.length,0),d.reduce((n,v)=>n+v.y/d.length,0)]
  });
  await action('destination');
  const start=await centroid('.area51 .a51-copy'),dest=await centroid('.area51 .a51-target');
  await drag([start,dest],touch&&width!==768);
  assert.match(await out(),/兩份剛好/);
  await capture('manual-left');
  await shape('parallelogram');
  await action('guides');await action('measure');await action('reveal');
  await action('leftCut');await action('destination');await slide(.3);await capture('shear');
  await slide(1);await capture('left');await action('rightCut');await slide(1);await capture('right');
  await action('whole');
  await num('s',-2);await action('leftCut');
  const pieceCentre=async()=>p.locator('circle[data-piece=left]').evaluate(el=>{const r=el.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]});
  await capture('left-negative');
  const startPiece=await pieceCentre();
  await drag([startPiece,[startPiece[0]+40,startPiece[1]]],touch&&width!==768);
  assert.ok(Number(await input('t').inputValue())>0);
  await p.locator('polygon[data-piece=left]').press('End');
  assert.match(await out(),/長方形/);
  await p.locator('polygon[data-piece=left]').press('Home');
  await num('s',0);assert.match(await out(),/已是長方形/);
  await num('s',10);assert.match(await out(),/偏移超過/);
  await shape('trapezium');await num('s',-1);await num('h',3);await num('a',4);
  await action('leftCut');await slide(1);await action('measure');await action('reveal');
  await capture('trap');assert.match(await out(),/18 cm²/);assert.match(await out(),/36 cm²/);
  await action('bi');await capture('trap-bi');
  await action('en');await action('whole');
  await num('b',10);await num('h',7);await num('s',10);await num('a',10);
  const view=()=>p.locator('.area51 > svg').getAttribute('viewBox'),fixed=await view();
  for(const t of [.25,.5,.75,1]){
    await slide(t);
    assert.equal(await view(),fixed);
    assert.ok(await p.locator('.area51 polygon').evaluateAll(nodes=>nodes.every(el=>{
      const {x,y,width,height}=el.getBBox(),r=el.ownerSVGElement.viewBox.baseVal;
      return x>=r.x&&x+width<=r.x+r.width&&y>=r.y&&y+height<=r.y+r.height;
    })));
  }
  await action('reveal');await capture('limit');assert.match(await out(),/70 cm²/);
  await action('bi');
  await shape('compare');await action('measure');await action('reveal');await action('perimeter');await capture('compare');
  await action('en');await shape('triangle');await action('reset');
  await num('b',2);await num('h',1);await num('s',10);
  await action('edge2');await action('measure');await action('guides');
  await capture('tiny');
  assert.match(await p.locator('[data-alt-detail]').textContent(),/0.199 cm/);
  assert.deepEqual(errors,[]);
  console.log(width,'passed');
  await p.close();
}
(async()=>{
  for(const [driver,sizes] of [[chromium,[[1024,768],[390,844],[1440,900]]],[webkit,[[768,1024]]]]){
    const b=await driver.launch(driver===chromium?{channel:'chrome'}:{});
    try{for(const [w,h] of sizes)await inspect(b,w,h,w<1100)}
    finally{await b.close()}
  }
})().catch(e=>{console.error(e);process.exitCode=1});
