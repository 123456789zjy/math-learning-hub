const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs');
const url=(process.env.MLH_PREVIEW_URL||'http://127.0.0.1:4278')+'/labs/s1/chapter-06/6.2-addition-and-subtraction/';
const dir=process.env.MATH_HUB_SCREENSHOTS;
if(dir)fs.mkdirSync(dir,{recursive:true});
async function inspect(p,engine,width){
  const errors=[];
  p.on('pageerror',e=>errors.push(e.message));
  p.setDefaultTimeout(4000);
  await p.goto(url);
  const el=q=>p.locator('css:light='+q).first();
  const btn=k=>el('[data-action="'+k+'"]');
  const act=async(...keys)=>{for(const k of keys)await btn(k).click()};
  const term=i=>'object:term:'+i;
  const pile=i=>'object:pile:'+i;
  const text=async q=>(await el(q).textContent()).replace(/\s/g,'');
  const active=()=>text('[data-sg-active]');
  const expression=()=>text('.sg-equation');
  const example=i=>el('[data-sg-example]').selectOption(String(i));
  const edit=(i,n)=>el('[data-sg-edit="'+i+'"]').selectOption(String(n));
  const shot=async name=>{
    const check=await p.evaluate(()=>({
      extra:document.documentElement.scrollWidth-innerWidth,
      small:[...document.querySelectorAll('.sg-lab :is(button,select)')].filter(el=>{
        const {height,width}=el.getBoundingClientRect();
        return height<43.9||width<43.9;
      }).map(el=>el.outerHTML),
      bad:/NaN|undefined|\*\*/.test(document.querySelector('.sg-lab').innerText)
    }));
    assert.ok(check.extra<2,name);assert.deepEqual(check.small,[]);assert.ok(!check.bad);
    if(dir)await p.screenshot({path:dir+'/'+engine+'-'+width+'-'+name+'.png',fullPage:true});
  };
  const drag=async(from,to,escape=false,touch=false)=>{
    const center=async k=>{
      const r=await btn(k).boundingBox();
      return [r.x+r.width/2,r.y+r.height/2];
    };
    const a=await center(from),b=await center(to);
    if(touch){
      const c=await p.context().newCDPSession(p);
      const event=(type,q)=>c.send('Input.dispatchTouchEvent',{type,touchPoints:q?[{x:q[0],y:q[1]}]:[]});
      await event('touchStart',a);await event('touchMove',b);
      await el('.drag-ghost').waitFor();await event(escape?'touchCancel':'touchEnd');await c.detach();
    }else{
      await p.mouse.move(...a);await p.mouse.down();await p.mouse.move(...b,{steps:8});
      await el('.drag-ghost').waitFor();
      if(escape)await p.keyboard.press('Escape');
      await p.mouse.up();
    }
    await el('.drag-ghost').waitFor({state:'detached'});
  };
  await act('language:zh');
  await el('[data-board=present]').click();
  await p.evaluate(()=>document.fonts.ready);
  await shot('open');assert.equal(await el('.algebra-result').count(),0);
  const start=await active();
  await drag(term(0),term(3));
  assert.equal(await active(),start);assert.equal(await p.locator('.sg-diff').count(),1);
  await shot('unlike');
  await drag(term(0),term(1),true);
  assert.ok(await btn('undo').isDisabled());
  assert.ok(await p.evaluate(()=>document.body.classList.contains('board-presenting')));
  if(engine==='chrome'&&width===1024){
    await drag(term(0),term(1),true,true);assert.ok(await btn('undo').isDisabled());
    await drag(term(0),term(1),false,true);
  }else await drag(term(0),term(1));
  assert.equal(await expression(),'−2x+2x=0');
  assert.equal(await p.locator('del.sg-chip').count(),4);
  await shot('cancel');await act('undo');assert.equal(await active(),start);
  await act('redo');await drag(term(0),term(1));
  assert.match(await active(),/^\+5x2/);
  assert.equal(await p.locator('del.sg-chip').count(),0);
  await act('hide');assert.equal(await el('.algebra-result').count(),0);
  await act('undo','redo');assert.doesNotMatch(await active(),/5x/);
  await act('hide','scene:group');await shot('group');
  await drag(term(2),term(0));assert.equal(await p.locator('.sg-diff').count(),2);
  await act('release');
  await btn(term(1)).press('Enter');await btn(term(0)).press('Space');
  assert.equal(await el('[data-sg-subtotal]').count(),0);
  await shot('like');await act('hide');
  assert.equal(await expression(),'3x2y−2yx2=x2y');
  await act(pile(0));await edit(0,5);assert.equal(await expression(),'5x2y−2yx2=3x2y');
  await act('swap:0:x');assert.equal(await el('[data-sg-subtotal]').count(),0);
  assert.match(await text('.sg-reason'),/移出/);
  await act('undo');assert.equal(await expression(),'5x2y−2yx2=3x2y');
  await act('reset');await drag(term(0),'receiver:new-pile');
  await drag(term(0),'receiver:new-pile');
  await drag(pile(1),pile(0));assert.equal(await btn(pile(0)).getAttribute('data-members'),'0,1');
  await act(term(1),term(2),'hide');assert.match(await text('.sg-lab'),/7−5=2/);
  await example(1);await act(term(0),term(2));
  assert.match(await text('.sg-reason'),/分母/);
  await act(term(1),term(0),pile(0));
  assert.equal(await el('[data-sg-subtotal]').count(),0);
  await edit(0,-9);await el('[data-sg-den]').selectOption('6');
  await act('language:bi');await shot('fraction');
  assert.match(await text('.sg-reason'),/Liketerms/);
  await example(2);await act(term(0),term(2));assert.equal(await p.locator('.sg-diff').count(),1);
  await act(term(2),'letter:2',term(0));assert.match(await text('.sg-reason'),/Liketerms/);
  await shot('abc');
  await example(3);await act(term(0),term(1),term(0),pile(0),'hide');
  assert.equal(await expression(),'−2x+2x+2x=2x');
  await shot('triple');await act('hide');
  assert.doesNotMatch(await text('.sg-lab'),/=/);
  await act('scene:combine');assert.match(await active(),/^\+5x2/);
  await act('language:en','reset',term(1));await edit(1,-3);await act(term(0));
  assert.match(await active(),/^−x\+/);await shot('edit');
  await example(1);await act(term(0),term(1));assert.equal(await active(),'−2x2+2x2');
  await act('undo',term(1),term(2));assert.equal(await active(),'+4x2−4x2');
  await shot('path');await act(term(0),term(1));assert.equal(await active(),'0');
  await act('hide');assert.equal(await active(),'?');await act('hide','origin:1');
  await edit(1,-5);assert.equal(await active(),'+x2');await shot('returned');
  await example(2);await edit(2,2);await act(term(0),term(1),term(0),term(1));
  assert.equal(await active(),'0');await shot('transfer');
  assert.deepEqual(errors,[]);
  console.log(engine,width,'P62a and P62b OK');
}
(async()=>{
  for(const engine of ['chrome','webkit']){
    const b=engine==='chrome'?await chromium.launch({channel:'chrome'}):await webkit.launch();
    try{
      for(const [width,height] of [[1024,768],[390,844],[768,1024],[1440,900]]){
        const p=await b.newPage({viewport:{width,height},hasTouch:width<=1024});
        await inspect(p,engine,width);await p.close();
      }
    }finally{await b.close()}
  }
})().catch(e=>{console.error(e);process.exitCode=1});
