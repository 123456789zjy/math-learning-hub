// BASE_URL=http://127.0.0.1:4697 node tests/browser-s1-ratio92.cjs
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs');
const base=process.env.BASE_URL||'http://127.0.0.1:4697';
const out='.school-bank/teacher-sequence/92-candidate';
fs.mkdirSync(out,{recursive:true});
const report=[];
async function run(browser,engine,width,height){
  const touch=width<1200;
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch});
  p.setDefaultTimeout(6000);
  const record={engine,version:browser.version(),width,height,touch,errors:[],captures:[]};
  report.push(record);
  const file=out+'/'+engine+'-'+width;
  p.on('pageerror',err=>record.errors.push(err.message));
  p.on('response',res=>{if(res.status()>=400&&!res.url().endsWith('favicon.ico'))record.errors.push(res.url())});
  const action=(key,id)=>p.locator('[data-lab-action="'+key+'"]'+(id==null?'':'[data-value="'+id+'"]')).first();
  const press=(key,id)=>touch?action(key,id).tap():action(key,id).click();
  const reveal=id=>press('reveal',id);
  const ctl=k=>p.locator('[type="number"][data-lab-control="'+k+'"]');
  const value=async(k,n)=>assert.equal(await ctl(k).inputValue(),String(n));
  const edit=async(k,n)=>{const input=ctl(k);await input.fill(String(n));await input.press('Tab');await value(k,n)};
  const point=k=>p.locator('[data-lab-point="'+k+'"]');
  const results=()=>p.locator('#lab-model .p92-output').allTextContents().then(lines=>lines.join(' '));
  const clean=async()=>assert.equal(await p.locator('#lab-model [data-lab-result]').count(),0);
  const capture=async name=>{
    await p.evaluate(async()=>{await document.fonts.ready;window.scrollTo(0,0)});
    const sizes=await p.evaluate(()=>{
      const box=q=>{const b=document.querySelector(q)?.getBoundingClientRect();return b&&[b.width,b.height,b.bottom+scrollY].map(Math.round)};
      return {scrollWidth:document.documentElement.scrollWidth,stage:box('.p92-stage'),controls:box('.p92 aside'),result:box('.p92-output:last-child'),
        short:[...document.querySelectorAll('.p92 button,.p92 [data-lab-point],.p92 input')].filter(el=>{
          const {width,height}=el.getBoundingClientRect();return width<43.99||height<43.99;
        }).map(e=>e.outerHTML.slice(0,100))};
    });
    record.captures.push({name,...sizes});
    await p.screenshot({path:file+'-'+name+'.png',fullPage:true});
    assert.equal(sizes.scrollWidth,width);
    assert.deepEqual(sizes.short,[]);
    if(width>=1024&&name!=='practice'){
      assert(sizes.stage[2]<=height,name+' diagram '+sizes.stage[2]);
      assert(sizes.controls[2]<=height,name+' controls '+sizes.controls[2]);
    }
  };
  const drag=async(k,n,max=200,cancel=false)=>{
    await point(k).evaluate(el=>el.scrollIntoView({block:'center'}));
    const [a,b]=await point(k).evaluate((el,x)=>{
      const map=el.ownerSVGElement.getScreenCTM(),y=Number(el.dataset.y);
      return [Number(el.dataset.x),x].map(z=>{const pt=new DOMPoint(z,y).matrixTransform(map);return [pt.x,pt.y]});
    },60+480*n/max);
    await p.mouse.move(...a);await p.mouse.down();
    await p.mouse.move(...b,{steps:5});if(cancel)await p.keyboard.press('Escape');await p.mouse.up();
  };
  try{
    await p.goto(base+'/labs/s1/chapter-09/9.2-percentage-problems/');
    await press('language','zh');await clean();await press('teacher');await capture('start');
    if(width>=1024){
      const board=key=>p.locator('[data-board="'+key+'"]').click();
      await board('pen');await drag('part',110);await value('part',45);assert(await p.locator('.board-ink path').count()>0);
      await board('clear');await board('pointer');await board('freeze');
      await p.waitForSelector('.board-copy');assert.equal(await p.locator('.board-copy .p92-output').count(),0);
      await board('remove');
    }
    await drag('part',70,200,true);await value('part',45);assert(await action('undo').isDisabled());
    await drag('base',90);assert(Math.abs(Number(await ctl('base').inputValue())-90)<1);
    await press('undo');await value('base',120);assert(await action('undo').isDisabled());
    await press('redo');await press('undo');await reveal('basis');await reveal('calculation');
    assert.match(await results(),/37\.5%/);await capture('fraction');await press('language','bi');await capture('fraction-bi');await press('language','zh');
    await edit('base',80);assert.match(await results(),/56.25%/);await edit('part',60);assert.match(await results(),/75%/);
    await press('undo');await press('undo');assert.match(await results(),/37.5%/);
    await press('mode','whole');await clean();await value('p',37.5);await value('part',45);
    assert.equal(await ctl('base').count(),0);assert.doesNotMatch(await p.locator('#lab-model').innerText(),/120/);
    await capture('whole');await reveal('basis');await reveal('calculation');assert.match(await results(),/120 cm/);
    await press('mode','part');await clean();await value('base',120);await value('p',37.5);
    await press('mode','rate');await edit('base',0);await reveal('calculation');assert.match(await results(),/沒有定義/);
    await press('mode','whole');await press('example');await edit('p',0);await reveal('calculation');assert.match(await results(),/沒有解/);
    await edit('part',0);assert.match(await results(),/唯一/);await press('reset');await clean();
    await press('module',1);await clean();await reveal('basis');await reveal('calculation');
    assert.match(await results(),/150%/);await press('kind','gap');assert.match(await results(),/50%/);
    await press('ref','b');assert.match(await results(),/33 13%/);await capture('comparison');
    await point('b').press('ArrowRight');await value('b',121);await press('undo');await value('b',120);
    await edit('b',80);assert.match(await results(),/等長，相差\s*0 cm/);
    await press('mode','findA');await clean();await reveal('calculation');assert.match(await results(),/90 ÷ 75% = 120 cm/);
    await edit('givenB',0);assert.match(await results(),/沒有符合的正數基準量/);
    await edit('p',100);assert.match(await results(),/唯一/);
    await press('module',2);await clean();
    // Tap through the large grip at each short segment's actual centre.
    for(const [team,what] of [['a','rest'],['b','hats']]){
      const band=action('pickSegment',team+'-'+what);
      await band.evaluate(el=>el.scrollIntoView({block:'center',behavior:'instant'}));
      const {x,y,width:w,height:h}=await band.boundingBox();
      if(touch)await p.touchscreen.tap(x+w/2,y+h/2);
      else await p.mouse.click(x+w/2,y+h/2);
      assert.equal(await action('scope',team).getAttribute('aria-pressed'),'true');
      assert.equal(await action('what',what).getAttribute('aria-pressed'),'true');
      await value('hatA',30);await value('hatB',15);
    }
    await drag('p',20,100);await value('hatA',20);
    await press('undo');await value('hatA',30);
    assert.equal(await action('scope','b').getAttribute('aria-pressed'),'true');
    await press('scope','all');await reveal('basis');await reveal('calculation');
    assert.match(await results(),/45%/);await capture('groups');await press('language','bi');await capture('groups-bi');await press('language','zh');await edit('b',40);assert.match(await results(),/50%/);
    await press('scope','a');await press('what','rest');await press('mode','part');await clean();
    await reveal('calculation');assert.match(await results(),/= 10/);await press('scope','all');await capture('part-groups');
    await drag('p',32,100);await value('p',80);await press('undo');await value('p',75);
    await press('module',3);await clean();await reveal('basis');await reveal('calculation');await reveal('piece');
    assert.match(await results(),/42 cm/);await edit('first',30);assert.match(await results(),/36 cm/);
    await capture('fabric');await drag('last',80,100);await value('last',80);assert.match(await results(),/240 cm/);
    await press('language','bi');await value('last',80);await capture('bi');
    await press('conceal');await clean();await press('conceal');assert.match(await results(),/240 cm/);
    await edit('last',100);assert.match(await results(),/no solution/i);await edit('length',0);assert.match(await results(),/unique/i);
    await drag('first',100,100);await value('first',100);await point('first').press('ArrowLeft');await value('first',99);
    await press('reset');await clean();await press('teacher');await press('practice-open');
    const input=p.locator('#upper-answer');
    await input.fill('99999');await press('language','en');assert.equal(await input.inputValue(),'99999');
    await press('submit');await press('retry');await press('submit');await press('solution');await capture('practice');
    assert.match(await p.locator('[data-practice-score]').textContent(),/0 \/ 1/);
    await press('language','zh');assert.match(await p.locator('[data-practice-score]').textContent(),/0 \/ 1/);
    assert.equal(await input.inputValue(),'99999');assert(await p.locator('#practice .p92-output').isVisible());
    await press('level',2);await press('hint');assert(await p.locator('[data-practice-hint]').isVisible());
    await p.locator('.chapter-nav a').last().click();await p.waitForURL(/chapter-09\/review/);
    assert.deepEqual(record.errors,[]);record.pass=true;
  }catch(err){
    record.failure=err.stack;
    await p.screenshot({path:file+'-failure.png',fullPage:true}).catch(()=>{});
    console.error(engine,width,String(err).slice(0,360));
    process.exitCode=1;
  }finally{await p.close()}
}
(async()=>{
  for(const [engine,driver,options] of [['chrome',chromium,{channel:'chrome'}],['webkit',webkit,{}]]){
    if(process.env.ENGINE&&process.env.ENGINE!==engine)continue;
    const b=await driver.launch(options);
    try{await Promise.all([[1024,768],[1440,900],[390,844],[768,1024]].map(size=>run(b,engine,...size)))}
    finally{await b.close();fs.writeFileSync(out+'/browser.json',JSON.stringify(report,null,2))}
  }
  console.log(report.map(r=>[r.engine,r.width,!!r.pass]));
})();
