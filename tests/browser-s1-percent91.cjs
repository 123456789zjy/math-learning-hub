// BASE_URL=http://127.0.0.1:4697 node tests/browser-s1-percent91.cjs
const {chromium,webkit}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs');
const base=process.env.BASE_URL||'http://127.0.0.1:4697';
const out='.school-bank/teacher-sequence/91-candidate';
fs.mkdirSync(out,{recursive:true});
const report=[];
async function run(browser,engine,width,height){
  const touch=width<1200;
  const p=await browser.newPage({viewport:{width,height},hasTouch:touch});
  p.setDefaultTimeout(3300);
  const record={engine,version:browser.version(),width,height,touch,errors:[],captures:[]};
  report.push(record);
  const file=out+'/'+engine+'-'+width;
  p.on('pageerror',err=>record.errors.push(err.message));
  p.on('response',res=>{if(res.status()>=400&&!res.url().endsWith('favicon.ico'))record.errors.push(res.url())});
  const action=(key,id)=>p.locator('[data-lab-action="'+key+'"]'+(id==null?'':'[data-value="'+id+'"]')).first();
  const press=(key,id)=>touch?action(key,id).tap():action(key,id).click();
  const reveal=key=>press('reveal',key);
  const text=s=>p.locator(s).textContent();
  const control=k=>p.locator('input:not([type=range])[data-lab-control="'+k+'"]');
  const value=async(k,n)=>assert.equal(await control(k).inputValue(),String(n),k);
  const edit=async(k,n)=>{await control(k).fill(String(n));await control(k).press('Tab')};
  const select=k=>p.locator('select[data-lab-control=kind]').selectOption(k);
  const capture=async name=>{
    await p.evaluate(async()=>{await document.fonts.ready;window.scrollTo(0,0)});
    const sizes=await p.evaluate(()=>{
      const box=q=>{const b=document.querySelector(q)?.getBoundingClientRect();return b&&[b.width,b.height,b.bottom+scrollY].map(Math.round)};
      return {scrollWidth:document.documentElement.scrollWidth,grid:box('.p91-stage'),actions:box('.p91-tools .p91-row:last-of-type'),points:[...document.querySelectorAll('.p91 [data-lab-point]')].map(el=>[el.dataset.labPoint,el.getBoundingClientRect().height]),
        short:[...document.querySelectorAll('.p91 button,.p91 select,.p91 input')].filter(el=>el.offsetWidth<44||el.offsetHeight<44).map(e=>e.outerHTML.slice(0,100))};
    });
    record.captures.push({name,...sizes});
    await p.screenshot({path:file+'-'+name+'.png',fullPage:true});
    assert.equal(sizes.scrollWidth,width);
    assert.deepEqual(sizes.short,[]);
    assert.ok(sizes.points.every(([,h])=>h>=44),JSON.stringify(sizes.points));
  };
  async function point(key,start,end,cancel){
    const obj=p.locator('[data-lab-point="'+key+'"]');
    await obj.evaluate(e=>e.scrollIntoView({block:'center'}));
    const [a,b]=await obj.evaluate((e,pts)=>pts.map(([x,y])=>{
      const pt=new DOMPoint(x,y).matrixTransform(e.ownerSVGElement.getScreenCTM()); return [pt.x,pt.y];
    }),[start,end||start]);
    if(!end)return touch?p.touchscreen.tap(...a):p.mouse.click(...a);
    await p.mouse.move(...a);await p.mouse.down();await p.mouse.move(...b,{steps:5});
    if(cancel)await p.keyboard.press('Escape');
    await p.mouse.up();
  }
  const empty=async()=>assert.equal(await p.locator('#lab-model [data-lab-result]').count(),0);
  try{
    await p.goto(base+'/labs/s1/chapter-09/9.1-percentages-review/');
    await value('percent',75);await empty();await capture('open');await press('teacher');await capture('teacher');
    await point('boards',[136,226],[434,106],true);await value('percent',75);assert(await action('undo').isDisabled());
    await point('boards',[136,226],[434,106]);await value('percent',125);
    await press('undo');await value('percent',75);await press('redo');await value('percent',125);
    await point('boards',[40,54]);await value('percent',1);
    await reveal('detail');await point('fine',[570,42],[354,42]);await value('percent',0.6);
    await reveal('basis');await reveal('calculation');await capture('tiny');
    assert.match(await text('[data-p91-result=calculation]'),/0\.006/);
    await press('conceal');await empty();await press('conceal');
    await press('form','decimal');await edit('decimal',0.6);await press('form','percent');await value('percent',60);
    await press('form','fraction');await edit('fraction','9/8');await value('fraction','9/8');
    await edit('fraction','1/0');await value('fraction','9/8');assert(await p.locator('.p91-error').isVisible());
    await press('form','decimal');await edit('decimal',4.2);await reveal('detail');
    await capture('large');assert.match(await text('[data-p91-result=calculation]'),/420%/);
    assert.equal(await p.locator('[data-board-start="4000"]').getAttribute('data-tenths'),'200');
    await point('rail',[484,334],[246,334]);await value('decimal',2);
    await press('reset');await empty();await value('percent',75);
    await press('module',1);await empty();await capture('pair');
    await press('op','×');await reveal('work');await reveal('answer');
    assert.match(await text('[data-p91-result=answer]'),/16\.25%/);
    await press('op','÷');await edit('b',0);assert(await p.locator('.p91-error').isVisible());
    await select('remainder');await empty();await reveal('answer');await capture('remainder');
    assert.match(await text('[data-p91-result=answer]'),/55%/);
    await point('a',[198,52],[300,52]);await value('a',50);
    await select('signed');await empty();await reveal('answer');
    assert.match(await text('[data-p91-result=answer]'),/−320/);
    await select('bracket');await press('op','÷');await reveal('answer');
    assert.equal(await p.locator('[data-p91-result=answer] .frac span').last().textContent(),'3');
    await edit('p',100);assert(await p.locator('.p91-error').isVisible());await capture('undefined');
    await select('inverse');await empty();await value('trial','');await edit('trial',56.25);assert.match(await text('.p91-stage'),/70\.3125/);
    await edit('trial',60);await reveal('answer');await reveal('reverse');
    await reveal('work');await capture('inverse-all');
    if(width>=1024)assert(await p.locator('[data-p91-result=answer]').evaluate(el=>el.getBoundingClientRect().bottom<=innerHeight));
    await press('op','÷');assert.match(await text('.p91-stage'),/48/);
    assert.match(await text('[data-p91-result=answer]'),/93\.75/);await capture('inverse');
    await press('op','×');await press('sign','−');await edit('p',101);await edit('n',400);
    await edit('trial',-40000);assert.match(await text('.p91-stage'),/剛好到達目標/);
    await edit('trial',40001);await value('trial',40001);
    assert.equal(await control('trial').getAttribute('aria-invalid'),'true');
    assert.doesNotMatch(await text('.p91-stage'),/剛好到達目標/);
    await edit('trial',-40000);assert.match(await text('.p91-stage'),/剛好到達目標/);
    assert.equal(await p.locator('.p91-error').count(),0);
    await edit('p',70);await edit('trial','4000/3');assert.match(await text('.p91-stage'),/剛好到達目標/);
    await edit('trial','1/0');assert(await p.locator('.p91-error').isVisible());
    await press('module',2);await empty();await capture('shots');
    await reveal('normal');await reveal('rate');await edit('tb',15);
    assert.equal(await p.locator('[data-p91-share=a]').getAttribute('width'),await p.locator('[data-p91-share=b]').getAttribute('width'));
    await capture('equal');await edit('tb',16);assert.match(await text('[data-p91-result=rate]'),/56\.25%/);
    await point('a',[421.5,62]);await value('a',15);
    await press('teacher');await press('language','en');await value('a',15);await capture('english');
    await press('practice-open');await press('level',2);
    const q=p.locator('#practice .p91-formula').first(),input=p.locator('#upper-answer');
    const given=await q.textContent();
    await input.fill('99999');await press('language','bi');await capture('both');
    assert.equal(await input.inputValue(),'99999');assert.equal(await q.textContent(),given);
    await press('submit');await press('retry');assert.equal(await input.inputValue(),'99999');
    await press('submit');await press('solution');assert.match(await text('[data-practice-score]'),/0 \/ 1/);
    await press('new');assert.equal(await input.inputValue(),'');
    assert.deepEqual(record.errors,[]);record.pass=true;
  }catch(err){
    record.failure=err.stack;
    await p.screenshot({path:file+'-failure.png',fullPage:true}).catch(()=>{});
    console.error(engine,width,String(err).slice(0,360),record.errors);
    process.exitCode=1;
  }finally{await p.close()}
}
(async()=>{
  const quick=process.env.QUICK;
  for(const [engine,driver,options] of [['chrome',chromium,{channel:'chrome'}],['webkit',webkit,{}]]){
    if(quick&&engine==='webkit')continue;
    const b=await driver.launch(options);
    try{await Promise.all([[1024,768],[390,844],...(quick?[]:[[1440,900],[768,1024]])].map(size=>run(b,engine,...size)))}
    finally{await b.close();fs.writeFileSync(out+'/browser.json',JSON.stringify(report,null,2))}
  }
  console.log(report.map(r=>[r.engine,r.width,!!r.pass]));
})();
