const assert=require('node:assert/strict');
const {mkdirSync}=require('node:fs');
const {chromium,webkit}=require('playwright');
const dir='.school-bank/teacher-sequence/42-reverse';
const origin=process.env.MLH_PREVIEW_URL||'http://127.0.0.1:4278';
async function classroom(browser,name,width,height){
  const touch=width!==1440;
  const context=await browser.newContext({viewport:{width,height},hasTouch:touch});
  const page=await context.newPage();
  const cdp=touch&&name==='chrome'?await context.newCDPSession(page):null;
  page.setDefaultTimeout(3500);
  const errors=[];
  page.on('pageerror',e=>{errors.push(e.message);console.error(e);});
  await page.goto(origin+'/labs/s1/chapter-04/4.2-applications/');
  await page.evaluate(()=>document.fonts.ready);
  const find=selector=>page.locator('css:light='+selector);
  const button=id=>find('[data-rev="'+id+'"]');
  const menu=id=>find('[data-rev-field="'+id+'"]');
  const act=async(...ids)=>{for(const id of ids)await button(id).click();};
  const set=async(key,n)=>menu(key).selectOption(String(n));
  const kind=id=>set('kind',id);
  const text=async selector=>(await find(selector).textContent()).replace(/\s+/g,'');
  const answer=async expected=>assert((await text('.rev42-answer')).includes(expected),await text('.rev42-answer'));
  const change=id=>find('[data-model="'+id+'"]').click();
  const lang=id=>find('[data-foundation="lang:'+id+'"]').click();
  const shot=async slug=>{
    const overflow=await page.evaluate(()=>document.documentElement.scrollWidth-window.innerWidth);
    assert(overflow<=1,slug+' overflow '+overflow);
    await find('.rev42').screenshot({path:dir+'/'+name+'-'+width+'-'+slug+'.png'});
  };
  const centre=async el=>{
    const b=await el.boundingBox();
    return {x:b.x+b.width/2,y:b.y+b.height/2};
  };
  async function drag(from,to,cancel=false){
    const node=button(from);
    await node.evaluate(e=>e.scrollIntoView({block:'center',behavior:'instant'}));
    const a=await centre(node),b=typeof to==='string'?await centre(button(to)):{x:a.x+to,y:a.y};
    if(cdp){
      const send=(type,point)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:point?[point]:[]});
      await send('touchStart',a);await send('touchMove',b);await send(cancel?'touchCancel':'touchEnd');
    }else{
      await page.mouse.move(a.x,a.y);await page.mouse.down();await page.mouse.move(b.x,b.y,{steps:7});
      if(cancel)await page.keyboard.press('Escape');
      await page.mouse.up();
    }
  }
  await change('formulas');
  assert.equal(await find('.rev42-answer,.rev42-calcs').count(),0);
  await shot('start');
  await menu('known').fill('5');
  await drag('put:x','slot:x');
  await act('toggle:answer');
  await answer('y=11');
  await drag('seek','slot:x');
  assert.equal(await find('.rev42-answer').count(),0);
  await drag('put:y','slot:x');
  assert.equal(await find('.rev42-warning').count(),1);
  await act('put:y','op:0');
  assert.equal(await find('.rev42-warning').count(),1);
  await drag('whole','back');
  assert((await text('.rev42-calcs')).includes('5+4=9'));
  await act('op:0','toggle:answer');
  await answer('x=3');
  await shot('inverse');
  await kind('temp');
  await act('toggle:answer');
  await answer('C=−10°C');
  await drag('temp',65,true);
  assert.equal(await menu('heat').inputValue(),'14');
  await drag('temp',65);
  assert(Number(await menu('heat').inputValue())>32);
  await act('undo');await answer('C=−10°C');
  await set('heat',32);await answer('C=0°C');
  await set('heat',77);await answer('C=25°C');await shot('temperature');
  await kind('para');
  await act('put:h','put:A');
  await drag('op:2','back');
  assert((await text('.rev42-calcs')).includes('90÷6=15'));
  await act('toggle:answer');await answer('x=7cm');
  const drawing=()=>find('.rev42-outline').getAttribute('d'),before=await drawing();
  await drag('slide',-55);assert.notEqual(await drawing(),before);
  await answer('x=7cm');await shot('base');
  await act('undo');assert.equal(await drawing(),before);
  await act('redo');assert.notEqual(await drawing(),before);
  for(const [example,expected] of [['base','b=15cm'],['triangle','h=6cm'],['rect','l=12cm'],['circle','r≈14cm'],['profit','n=8']]){
    await kind(example);await act('toggle:answer');await answer(expected);
    if(example==='circle'){
      await act('toggle:steps');
      assert.match(await text('.rev42-calcs'),/44r≈88×7=616r≈616÷44=14/);
      await answer('2π×14≈88cm');
    }
  }
  await change('events');await shot('story');
  await drag('event:1','place:1');
  assert.equal(await button('link:1').count(),1);
  await act('event:0','toggle:answer');await answer('x=18');
  await drag('link:1','link:0');await answer('x=15');
  await act('toggle:trial');assert((await text('.rev42-warning')).includes('15'));
  await act('metres');assert((await text('.rev42-trial')).includes('7.5m'));
  await shot('order');
  await lang('en');await answer('x=15m');
  await lang('bi');await answer('x=15m');
  await shot('both');
  await lang('zh');
  await change('formulas');await answer('n=8');
  await change('events');await answer('x=15m');
  await act('reset');
  assert.equal(await find('.rev42-answer,.rev42-trial,.rev42-calcs').count(),0);
  for(const [name,normal,reversed] of [['add',3,2],['take',5,6]]){
    await kind(name);await act('toggle:answer');await answer('x='+normal);
    await act('swap');await answer('x='+reversed);
    if(name==='add'){
      await act('swap');await set('shift',12);
      assert.match(await text('.rev42-warning'),/x=−2.*負數/);
      await act('metres');
      assert.match(await text('.rev42-warning'),/x=−2.*長度都不可能/);
      await set('end',16);await answer('x=2m');
    }
  }
  await kind('score');await lang('en');
  assert.equal(await button('toggle:wrong').innerText(),'Deduct only once?');
  await lang('zh');await act('toggle:wrong','toggle:answer','toggle:sub');
  await answer('x=9');await answer('共答11');await shot('score');
  await set('wron',1);
  assert((await text('.rev42')).includes('只有一道錯題'));
  await kind('age');await lang('bi');
  assert.match(await button('toggle:wrong').innerText(),/Add years first/);
  await lang('zh');await act('toggle:wrong','toggle:steps','toggle:answer');await answer('x=9');
  await shot('age');
  await find('[data-board=present]').click();
  await find('[data-board=pointer]').waitFor();
  await kind('half');await act('toggle:sub','toggle:answer');await answer('x=18');
  await shot('presentation');
  assert.deepEqual(errors,[]);
  await context.close();console.log(name,width+'x'+height,'passed');
}
(async()=>{
  mkdirSync(dir,{recursive:true});
  for(const [engine,name,sizes] of [[chromium,'chrome',[[1024,768],[390,844],[768,1024],[1440,900]]],[webkit,'webkit',[[1024,768]]]]){
    const browser=await engine.launch(engine===chromium?{channel:'chrome'}:{});
    try{for(const [width,height] of sizes)await classroom(browser,name,width,height);}
    finally{await browser.close();}
  }
})().catch(error=>{console.error(error);process.exitCode=1;});
