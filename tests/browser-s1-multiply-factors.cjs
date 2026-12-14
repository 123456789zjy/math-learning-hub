const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs');
const url=(process.env.MLH_PREVIEW_URL||'http://127.0.0.1:4278')+'/labs/s1/chapter-06/6.3-multiplication/';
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
  const txt=async q=>(await el(q).textContent()).replace(/\s/g,'');
  const pair=k=>'object:'+k;
  const choose=(k,n)=>el('[data-pf="'+k+'"]').selectOption(String(n));
  const shot=async name=>{
    const check=await p.evaluate(()=>({
      extra:document.documentElement.scrollWidth-innerWidth,
      small:[...document.querySelectorAll('.bench63 :is(button,select,input)')].filter(el=>{
        const {height,width}=el.getBoundingClientRect();
        return height<43.9||width<43.9;
      }).map(el=>el.outerHTML),
      bad:/NaN|undefined|\*\*/.test(document.querySelector('.bench63').innerText)
    }));
    assert.ok(check.extra<2,name);assert.deepEqual(check.small,[]);assert.ok(!check.bad);
    if(dir)await p.screenshot({path:dir+'/'+engine+'-'+width+'-'+name+'.png',fullPage:true});
  };
  const center=async loc=>{
    const r=await loc.boundingBox();
    return [r.x+r.width/2,r.y+r.height/2];
  };
  async function drag(from,to,escape=false,touch=false){
    await from.scrollIntoViewIfNeeded();
    const a=await center(from);
    const b=Array.isArray(to)?to.map((n,i)=>a[i]+n):await center(to);
    if(touch){
      const c=await p.context().newCDPSession(p);
      const event=(type,q)=>c.send('Input.dispatchTouchEvent',{type,touchPoints:q?[{x:q[0],y:q[1]}]:[]});
      await event('touchStart',a);await event('touchMove',b);
      await event(escape?'touchCancel':'touchEnd');await c.detach();
    }else{
      await p.mouse.move(...a);await p.mouse.down();await p.mouse.move(...b,{steps:8});
      if(escape)await p.keyboard.press('Escape');
      await p.mouse.up();
    }
  }
  await act('language:zh','scene:monomial');
  await el('[data-board=present]').click();
  await p.evaluate(()=>document.fonts.ready);
  assert.equal(await el('.pf-answer').count(),0);
  await act('open');
  const left=btn(pair('left:x')),right=btn(pair('top:x'));
  await drag(left,btn(pair('top:y')));assert.ok(await btn('undo').isDisabled());
  assert.equal(await el('.pf-note').count(),1);
  await drag(left,right,true);assert.ok(await btn('undo').isDisabled());
  const touch=engine==='chrome'&&width===1024;
  await drag(left,right,false,touch);
  assert.equal(await p.locator('.pf-dot').count(),3);
  assert.equal(await el('.pf-answer').count(),0);
  await shot('match');await act('undo','redo',pair('left:y'),pair('top:y'),'fill');
  assert.equal(await txt('.pf-answer'),'(−2x2y)×3xy2=−6x3y3');
  await act('hide','undo','redo');
  assert.doesNotMatch(await txt('.pf-model'),/−6/);assert.equal(await el('.pf-answer').count(),0);
  await act('hide','editor');await choose('term:1:n',-3);
  assert.match(await txt('.pf-model'),/\(−2\)×\(−3\)=6/);
  await shot('edit');await act('replace:1');assert.match(await txt('.pf-answer'),/=6x4y2/);
  await choose('example',1);await act('fill');assert.match(await txt('.pf-answer'),/=6x4/);
  await act('operation','fill');assert.match(await txt('.pf-answer'),/=5x2/);
  await act('case:3');
  await drag(btn(pair('top:0')),btn(pair('left:0')));
  assert.equal(await p.locator('.pf-dot').count(),7);assert.equal(await el('.pf-proof').count(),0);
  await act('reveal','reveal','reveal');await el('[data-pf-cut]').press('ArrowLeft');
  assert.equal(await p.locator('.pf-dot.pf-0').count(),2);
  assert.match(await txt('.pf-proof'),/2\+5=7/);
  await shot('rule');await act('undo');assert.equal(await p.locator('.pf-dot.pf-0').count(),3);
  await choose('base:0','a');assert.equal(await el('.pf-proof').count(),0);
  await choose('base:1','a');await act('join');assert.match(await txt('.pf-proof'),/a3×a4=a7/);
  await choose('base:1','b');await act('join');assert.match(await txt('.pf-note'),/底數寫法不同/);
  assert.doesNotMatch(await txt('.pf-note'),/≠/);
  await shot('unlike');
  await act('operation');await choose('base:1','a');
  assert.doesNotMatch(await txt('.pf-lab'),/≠/);
  assert.match(await txt('.pf-note'),/加號/);
  await choose('example',5);await act('join','reveal','reveal');
  assert.equal(await p.locator('.pf-dot').count(),25);assert.match(await txt('.pf-proof'),/3×324=325/);
  await act('operation','join');assert.equal(await el('.pf-proof').count(),0);await shot('addition');
  await act('scene:area');await shot('outline');assert.equal(await txt('[data-area-result]'),'');
  const divider=el('[data-divider]'),step=(await el('.pf-figure').boundingBox()).width*30/520;
  await drag(divider,[step*2,0],true,touch);assert.ok(await btn('undo').isDisabled());
  await act('area-reveal');assert.match(await txt('[data-area-result]'),/12\+15=27/);
  await drag(divider,[step*2,0],false,touch);assert.equal(await txt('[data-read=split]'),'6');
  assert.match(await txt('[data-area-result]'),/18\+9=27/);
  await act('area-reveal','language:bi');assert.match(await txt('.pf-proof'),/kx\+ky/);
  await shot('area');await act('area-reveal','undo');
  assert.equal(await txt('[data-area-result]'),'');assert.equal(await txt('[data-read=split]'),'4');
  await act('redo','area-reveal','area-reveal','right','apart');
  assert.match(await txt('.pf-proof'),/xk\+yk/);await shot('apart');
  await el('[data-area=width]').press('Home');assert.equal(await txt('[data-read=split]'),'2');
  await divider.press('ArrowLeft');assert.match(await txt('[data-area-result]'),/3\+6=9/);
  await act('language:en','example');assert.equal(await txt('[data-read=width]'),'8');
  await act('scene:monomial');assert.equal(await p.locator('.pf-dot').count(),25);
  await act('reset');assert.equal(await el('.pf-proof').count(),0);
  assert.deepEqual(errors,[]);console.log(engine,width,'P63a–c OK');
}
(async()=>{
  await Promise.all(['chrome','webkit'].map(async engine=>{
    const b=engine==='chrome'?await chromium.launch({channel:'chrome'}):await webkit.launch();
    try{
      for(const [width,height] of [[1024,768],[390,844],[768,1024],[1440,900]]){
        const p=await b.newPage({viewport:{width,height},hasTouch:width<=1024});
        await inspect(p,engine,width);await p.close();
      }
    }finally{await b.close()}
  }));
})().catch(e=>{console.error(e);process.exitCode=1});
