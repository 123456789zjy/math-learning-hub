const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs');
const root=process.env.MLH_PREVIEW_URL||'http://127.0.0.1:4278';
const images=process.env.MATH_HUB_SCREENSHOTS;
if(images)fs.mkdirSync(images,{recursive:true});
async function run(b,name,width,height){
  const p=await b.newPage({viewport:{width,height},hasTouch:width<1400});
  try{
    p.setDefaultTimeout(4500);
    const errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    const q=k=>p.locator('css:light='+k).first();
    const btn=k=>q('[data-iv="'+k+'"]');
    const act=k=>btn(k).click();
    const history=k=>q('[data-history="'+k+'"]').click();
    const lang=k=>q('[data-language="'+k+'"]').click();
    const kind=k=>q('#iv-kind').selectOption(k);
    const total=()=>q('#iv-total').innerText();
    const txt=()=>q('#iv-arithmetic').innerText();
    const work=()=>q('#iv-hint').innerText();
    const paper=id=>q('[data-inv-face="'+id+'"] .iv-piece');
    async function drag(el,dx,dy,cancel=false){
      await q('#iv-papers').scrollIntoViewIfNeeded();
      const r=await el.boundingBox(),x=r.x+r.width*.5,y=r.y+r.height*.5;
      if(cancel){
        const cdp=await p.context().newCDPSession(p);
        const move=(type,t)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:t===null?[]:
          [{x:x+t*dx,y:y+t*dy,radiusX:3,radiusY:3,id:1,force:.7}]});
        await move('touchStart',0);
        for(let j=1;j<=5;j++)await move('touchMove',j/5);
        assert.notEqual(await q('#iv-ruler').inputValue(),'2');
        await move('touchCancel',null);
        await cdp.detach();return;
      }
      await p.mouse.move(x,y);
      await p.mouse.down();await p.mouse.move(x+dx,y+dy,{steps:7});await p.mouse.up();
    }
    async function shot(tag){
      assert.deepEqual(errors,[]);
      const overflow=await p.evaluate(()=>document.documentElement.scrollWidth-innerWidth);
      assert.ok(overflow<2,'overflow '+overflow);
      if(images){
        await p.evaluate(()=>window.scrollTo(0,0));
        await p.screenshot({path:images+'/'+name+'-'+width+'-'+tag+'.png',fullPage:true});
      }
    }
    await p.goto(root+'/labs/s1/chapter-05/5.4-surface-area/');
    await lang('zh');await q('[data-action=tab6]').click();await p.evaluate(()=>document.fonts.ready);
    assert.equal(await total(),'200 cm²');
    assert.equal(await q('#iv-hint').isVisible(),false);
    assert.equal(await q('#iv-papers').textContent().then(t=>t.includes('6')),false);
    await shot('start');
    await drag(paper('A'),38,0);
    assert.match(await txt(),/172 cm/);
    await drag(paper('A'),38,0);
    assert.match(await txt(),/172 cm/);
    await drag(paper('A'),-34,0);
    assert.doesNotMatch(await txt(),/172 cm/);
    await act('ends');assert.match(await txt(),/144 cm/);
    assert.equal(await btn('ends').isDisabled(),true);
    await paper('E').click();assert.match(await txt(),/未知/);
    await history('undo');assert.match(await txt(),/144 cm/);
    await act('trial');
    const grip=q('[data-inv-grip]');
    if(name==='chrome'&&width<1400){
      await drag(grip,0,-74,true);
      assert.equal(await q('#iv-ruler').inputValue(),'2');
    }
    await drag(grip,0,-63);
    const value=await q('#iv-ruler').inputValue();
    assert.ok(+value>2);
    assert.equal(await total(),'200 cm²');
    await history('undo');assert.equal(await q('#iv-ruler').inputValue(),'2');
    await history('redo');assert.equal(await q('#iv-ruler').inputValue(),value);
    await act('work');assert.match(await work(),/144 ÷ 24 = 6 cm/);
    await act('trace');await shot('parallel');
    await q('#iv-given').press('ArrowRight');
    assert.equal(await total(),'212 cm²');assert.match(await work(),/156 ÷ 24 = 6.5 cm/);
    await act('work');await act('trace');await kind('triangle');
    assert.equal(await total(),'96 cm²');
    await act('ends');await act('work');
    assert.match(await work(),/12 − 3 − 4 = 5 cm/);
    await btn('D').press('Enter');
    assert.match(await work(),/63 ÷ 7 − 4 = 5 cm/);
    await act('E');assert.match(await txt(),/35 cm/);assert.match(await work(),/35 ÷ 7 = 5 cm/);
    const original=await paper('A').getAttribute('points');
    await act('trial');await drag(grip,78,0);assert.ok(+await q('#iv-ruler').inputValue()>2);
    assert.equal(await paper('A').getAttribute('points'),original);
    assert.equal(await total(),'96 cm²');
    await shot('triangle');
    await lang('en');assert.match(await work(),/35 ÷ 7 = 5 cm/);
    await lang('bi');assert.match(await txt(),/35 cm/);
    await act('example');await act('example');
    assert.equal(await total(),'270 cm²');
    await act('work');assert.match(await work(),/13 cm/);
    await shot('long-leg');
    await kind('box');await act('ends');
    assert.match(await txt(),/100 cm/);assert.equal(await total(),'148 cm²');
    await act('work');assert.match(await work(),/100 ÷ 20 = 5 cm/);
    await shot('box');
    await history('reset');
    assert.equal(await total(),'200 cm²');assert.equal(await q('#iv-hint').isVisible(),false);
    assert.deepEqual(errors,[]);
    console.log(name,width,'inverse OK');
  }finally{await p.close();}
}
async function test(name){
  const b=await (name==='chrome'?chromium.launch({channel:'chrome'}):webkit.launch());
  try{for(const [width,height] of [[1024,768],[390,844],[768,1024],[1440,900]])await run(b,name,width,height);}
  finally{await b.close();}
}
Promise.all(['chrome','webkit'].map(test)).catch(e=>{console.error(e);process.exitCode=1;});
