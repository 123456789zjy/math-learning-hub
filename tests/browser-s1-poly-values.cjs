// S1 6.1 substitution. Run against the review server with Playwright available.
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs');
const base=process.env.MLH_PREVIEW_URL||'http://127.0.0.1:4278';
const dir=process.env.MATH_HUB_SCREENSHOTS;
if(dir)fs.mkdirSync(dir,{recursive:true});
async function run(p,engine,w,h){
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(4500);
  const el=q=>p.locator('css:light='+q).first();
  const control=k=>el('[data-action="'+k+'"]'), act=k=>control(k).click();
  const content=selector=>el(selector).textContent();
  const sub=()=>content('[data-substitution]'),total=()=>content('[data-eval-result]');
  const values=()=>p.locator('css:light=[data-term-values] .math').allTextContents();
  const field=(k,v)=>el('[data-field="eval-'+k+'"]').selectOption(String(v));
  const input=k=>el('[data-value-axis='+k+']');
  const snapshot=async tag=>{
    assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),'page overflow '+tag);
    const crowded=await p.evaluate(()=>[...document.querySelectorAll('.value-cell')].filter(c=>
      c.scrollWidth>c.clientWidth+2).map(c=>[c.textContent,c.clientWidth,c.scrollWidth]));
    assert.deepEqual(crowded,[],'term overflow '+tag+' '+JSON.stringify(crowded));
    if(dir)await p.screenshot({path:dir+'/'+engine+'-'+w+'-'+tag+'.png',fullPage:true});
  };
  const touch=engine==='chrome'&&w<1400;
  const session=touch?await p.context().newCDPSession(p):null;
  const event=(type,pt)=>session.send('Input.dispatchTouchEvent',{type,touchPoints:pt?[{...pt,id:1}]:[]});
  async function gesture(source,dest,cancel=false){
    await source.scrollIntoViewIfNeeded();await dest.scrollIntoViewIfNeeded();
    const center=async item=>{const r=await item.boundingBox();return {x:r.x+r.width/2,y:r.y+r.height/2};};
    const a=await center(source),b=await center(dest);
    assert(a.y>0&&a.y<h&&b.y>0&&b.y<h);
    if(touch){
      await event('touchStart',a);
      for(let i=1;i<=6;i++)await event('touchMove',{x:a.x+(b.x-a.x)*i/6,y:a.y+(b.y-a.y)*i/6});
      await event(cancel?'touchCancel':'touchEnd');
    }else{
      await p.mouse.move(a.x,a.y);await p.mouse.down();await p.mouse.move(b.x,b.y,{steps:8});
      if(cancel)await p.keyboard.press('Escape');
      await p.mouse.up();
    }
  }
  await p.goto(base+'/labs/s1/chapter-06/6.1-polynomials/');
  await act('language:zh');await act('tab:4');await p.evaluate(()=>document.fonts.ready);
  assert.equal(await sub(),'');assert.equal(await total(),'');await snapshot('open');
  const source=k=>el('[data-object="'+k+'"]'),to=k=>el('[data-receiver="'+k+'"]');
  await gesture(source('x'),to('x'),true);
  assert.equal(await sub(),'');assert.ok(await control('undo-eval').isDisabled());
  await gesture(source('x'),to('y'));
  assert.equal(await sub(),'');assert.match(await content('[data-value-warning]'),/相同/);
  assert.ok(await control('undo-eval').isDisabled());
  await gesture(source('x'),to('x'));
  assert.equal(((await sub()).match(/\(−2\)/g)||[]).length,2);
  assert.match(await sub(),/y/);assert.equal(await total(),'');await snapshot('partial');
  await act('undo-eval');assert.equal(await sub(),'');await act('redo-eval');
  await source('y').press('Enter');assert.match(await sub(),/\(1\)/);
  await act('each-value');
  assert.deepEqual(await values(),['8','+ 2','+ 3']);assert.equal(await total(),'');
  await act('sum-value');assert.match(await total(),/13/);
  await act('pin-values');await act('opposite:x');
  assert.deepEqual(await values(),['8','−2','+ 3']);
  assert.match(await total(),/9.*13/);await snapshot('twos');
  if(w>=1024){const r=await el('[data-eval-result]').boundingBox();assert.ok(r.y+r.height<h);}
  await act('language:bi');await act('tab:0');await act('tab:4');assert.match(await total(),/Polynomial value.*9.*13/);
  await input('x').press('ArrowLeft');await input('x').press('ArrowLeft');
  assert.match(await total(),/= 3.*13/);await snapshot('zero');
  await act('opposite:x');assert.match(await content('[data-value-warning]'),/zero/i);
  await act('reset-eval');assert.equal(await sub(),'');assert.equal(await total(),'');
  await act('eval-term:1');assert.deepEqual(await values(),['+ 2']);assert.match(await sub(),/−\(−2\) × \(1\)/);
  assert.equal(await total(),'');await snapshot('single');
  await act('clear-values');await act('show-value');assert.match(await sub(),/\(−2\)/);assert.equal(await total(),'');
  await act('show-value');assert.match(await total(),/13/);
  await el('.value-editor summary').click();await act('value-example:1');await act('show-value');await act('show-value');
  assert.match(await sub(),/−\(−3\)2/);assert.deepEqual(await values(),['−9','−3','−2']);assert.match(await total(),/−14/);
  await field('sign',1);assert.deepEqual(await values(),['9','−3','−2']);
  await field('x',0);assert.match(await content('[data-value-invalid]'),/indices/);assert.equal(await el('[data-field=eval-x]').inputValue(),'2');
  await field('x',5);await field('y',5);await field('num',9);await field('den',5);await field('sign',-1);
  await input('y').press('Home');await act('pin-values');await act('opposite:x');await snapshot('extreme');
  await act('value-example:2');await act('show-value');await act('show-value');
  assert.deepEqual(await values(),['8','+ 2','−2']);assert.match(await total(),/= 8/);
  await act('value-example:3');await act('show-value');await act('show-value');
  assert.deepEqual(await el('[data-eval-result] .frac').locator('span').allTextContents(),['5','6']);
  await snapshot('fraction');
  await act('language:en');await act('reset-eval');
  await input('x').scrollIntoViewIfNeeded();
  const rect=await input('x').boundingBox();
  const pt=f=>({x:rect.x+rect.width*f,y:rect.y+rect.height/2});
  async function slide(cancel){
    const a=pt(.17),b=pt(.98);
    if(touch){
      await event('touchStart',a);for(let i=0;i<9;i++)await event('touchMove',pt(.17+.1*i));
      await event(cancel?'touchCancel':'touchEnd');
    }else{
      await p.mouse.move(a.x,a.y);await p.mouse.down();await p.mouse.move(b.x,b.y,{steps:8});
      if(cancel)await p.keyboard.press('Escape');await p.mouse.up();
    }
  }
  await slide(true);assert.equal(await input('x').inputValue(),'-2');
  await slide(false);assert.equal(await input('x').inputValue(),'3');
  await act('undo-eval');assert.equal(await input('x').inputValue(),'-2');
  await act('redo-eval');assert.equal(await input('x').inputValue(),'3');
  await act('reset-eval');await el('[data-board=present]').click();await el('[data-board=pointer]').waitFor();
  await act('show-value');await act('show-value');await act('pin-values');await act('opposite:x');
  assert.match(await total(),/Polynomial value.*9.*13/);await snapshot('projected');
  await el('[data-board=present]').click();assert.match(await total(),/9.*13/);
  assert.deepEqual(errors,[]);
  console.log(engine,w,'P61e passed');
}
(async()=>{
  for(const engine of ['chrome','webkit']){
    const b=engine==='chrome'?await chromium.launch({channel:'chrome'}):await webkit.launch();
    console.log(engine,b.version());
    try{for(const [width,height] of [[1024,768],[390,844],[768,1024],[1440,900]]){
      const p=await b.newPage({viewport:{width,height},hasTouch:width<1400});
      await run(p,engine,width,height);await p.close();
    }}finally{await b.close();}
  }
})().catch(err=>{console.error(err);process.exitCode=1;});
