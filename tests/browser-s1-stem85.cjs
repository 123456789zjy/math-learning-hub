'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs');
const {chromium,webkit}=require('playwright');
const url=(process.env.MLH_BASE_URL||'http://127.0.0.1:4697')+'/labs/s1/chapter-08/8.5-stem-and-leaf/';
const folder=process.env.MLH_SCREENSHOTS||'.school-bank/teacher-sequence/85-candidate/'+(process.env.WEBKIT?'webkit':'chrome');
(async()=>{
 const browser=await (process.env.WEBKIT?webkit.launch():chromium.launch({channel:'chrome'}));
 fs.mkdirSync(folder,{recursive:true});
 const log={version:browser.version(),scenes:[]};
 try{
 for(const [width,height] of [[1024,768],[390,844],[768,1024],[1440,900]]){
  const p=await browser.newPage({viewport:{width,height},hasTouch:width<1400}),errors=[];
  p.setDefaultTimeout(4000);
  p.on('pageerror',e=>errors.push(String(e)));
  await p.goto(url);
  await p.waitForSelector('[data-stem-card=a0]');
  await p.evaluate(()=>document.fonts.ready);
  const find=s=>p.locator('#lab-model '+s).first();
  const action=(k,v)=>p.locator('[data-lab-action="'+k+'"]'+(v==null?'':'[data-value="'+v+'"]')).first();
  const press=x=>width<1400?x.tap():x.click();
  const act=(k,v)=>press(action(k,v)),reveal=k=>act('reveal',k);
  const model=()=>p.locator('#lab-model').innerText();
  const get=k=>find('[data-stem-result="'+k+'"]').textContent();
  const number=k=>find('input[type=number][data-lab-control="'+k+'"]');
  const edit=async(k,v)=>{await number(k).fill(String(v));await number(k).press('Tab');};
  const card=id=>find('[data-stem-card="'+id+'"]'),leaf=id=>find('[data-leaf="'+id+'"]');
  const letters=(side,row)=>p.locator('#lab-model [data-stem="'+row+'"] [data-side="'+side+'"] .s85-leaf').allTextContents();
  async function snap(tag){
    await p.evaluate(()=>scrollTo({top:0,behavior:'instant'}));
    const scene=await p.evaluate(()=>({
      width:innerWidth,height:innerHeight,doc:document.documentElement.scrollWidth,
      targets:[...document.querySelectorAll('#lab-model :is([data-object],button[data-leaf],.s85-stem,.s85-end,.s85-compact)')].filter(n=>n.getClientRects().length).map(n=>n.getBoundingClientRect()).map(r=>Math.min(r.width,r.height)),
      key:document.querySelector('[data-value="key"]').getBoundingClientRect().bottom+scrollY,
      text:document.querySelector('#lab-model').innerText
    }));
    log.scenes.push({...scene,tag});
    fs.writeFileSync(folder+'/check.json',JSON.stringify(log,null,2));
    await p.screenshot({path:folder+'/'+width+'-'+tag+'.png',fullPage:true});
    assert.ok(scene.doc<=width+1,tag+' overflow '+scene.doc+' > '+width);
    assert.ok(scene.targets.every(t=>t>=43.9),tag+' smallest control '+Math.min(...scene.targets));
    if(width===1024&&tag==='show')assert.ok(scene.key<768,'key control off-screen');
    assert.deepEqual(errors,[]);
  }
  const drag=async(a,b,interrupt)=>{
    await a.evaluate(node=>{
      const y=node.getBoundingClientRect().top+scrollY;
      window.scrollTo({top:y-(innerWidth<600?150:innerHeight/2),behavior:'instant'});
    });
    await p.waitForTimeout(35);
    const rect=async obj=>{
      const box=await obj.boundingBox();
      assert.ok(box,'missing drag target');
      const pt=[box.x+box.width/2,box.y+box.height/2];
      assert.ok(pt[1]>0&&pt[1]<height,'pointer outside viewport '+pt);
      return pt;
    };
    const from=await rect(a),to=b?await rect(b):[2,3];
    await p.mouse.move(...from);await p.mouse.down();
    await p.mouse.move(...to,{steps:7});
    if(interrupt)await interrupt();
    await p.mouse.up();
  };
  const row=(n,side='a')=>action('row',side+':'+n);
  await snap('open');assert.doesNotMatch(await model(),/表示 32| × |24, 28/);
  await act('teacher');await snap('show');
  await drag(card('a0'),row(3));await snap('wrong');
  assert.ok(await find('[data-stem-message=stem]').count());
  assert.equal(await leaf('a0').count(),0);
  for(const interrupt of [()=>p.keyboard.press('Escape'),()=>action('language','en').evaluate(el=>el.click()),
      ()=>card('a0').evaluate(el=>el.dispatchEvent(new PointerEvent('pointercancel',{bubbles:true}))) ]){
    await drag(card('a0'),row(2),interrupt);
    assert.equal(await leaf('a0').count(),0);
    assert.equal(await action('teacher').getAttribute('aria-pressed'),'true');
  }
  await drag(card('a0'),null);assert.equal(await leaf('a0').count(),0);
  await drag(card('a0'),row(2));assert.deepEqual(await letters('a',2),['8']);await snap('right');
  await press(card('a4'));await press(row(2));await reveal('check');assert.deepEqual(await letters('a',2),['8','4']);await snap('unsorted');
  await reveal('complete');assert.deepEqual(await letters('a',2),['4','8']);
  await reveal('decode');assert.match(await get('decode'),/24, 28, 32, 32, 35, 47/);
  await reveal('complete');assert.deepEqual(await letters('a',2),['8','4']);
  await drag(leaf('a4'),leaf('a0'));assert.deepEqual(await letters('a',2),['4','8']);
  await act('undo');assert.deepEqual(await letters('a',2),['8','4']);
  await act('redo');assert.deepEqual(await letters('a',2),['4','8']);
  await press(leaf('a4'));await press(leaf('a0'));assert.deepEqual(await letters('a',2),['8','4']);
  await act('undo');await reveal('key');assert.match(await get('key'),/Key: 3 \| 2 means 32/);
  await reveal('edit');
  for (const key of ['id','digits','destination']) {
    const box=await find('select[data-lab-control='+key+']').boundingBox();
    assert.ok(box && box.height>=44 && box.width>=44, key+' touch target '+JSON.stringify(box));
  }
  for(const id of ['a1','a5','a5']){
    await find('[data-lab-control=id]').selectOption(id);
    await find('[data-lab-control=destination]').selectOption('3');
  }
  assert.deepEqual(await letters('a',3),['2','2']);await snap('twice');
  await act('take');assert.deepEqual(await letters('a',3),['2']);await act('undo');
  await press(card('a0'));await reveal('place-value');await reveal('complete');await act('language','bi');await snap('full');
  await edit('value',32);assert.match(await get('place-value'),/32 = 3 × 10 \+ 2/);
  assert.match(await get('decode'),/24, 32, 32, 32, 35, 47/);await snap('edit');
  await act('conceal');assert.doesNotMatch(await model(),/ × |24, 32/);
  await act('conceal');await act('undo');assert.match(await get('decode'),/24, 28, 32, 32, 35, 47/);await snap('undo');
  await act('reset');await snap('reset');assert.equal(await leaf('a1').count(),0);
  await act('module','1');
  assert.match(await model(),/至少 35 分.*at least 35/);
  await drag(card('a0'),row(2,'b'));assert.ok(await find('[data-stem-message=side]').count());
  await snap('wrong-side');assert.equal(await leaf('a0').count(),0);
  await drag(card('a0'),row(2));assert.deepEqual(await letters('a',2),['8']);
  await reveal('complete');assert.deepEqual(await letters('a',3),['2','2','5']);
  const x=async id=>(await leaf(id).boundingBox()).x;
  const compact=action('magnify','a:3');
  if(await compact.isVisible()){
    const positions=await compact.locator('span').evaluateAll(nodes=>nodes.map(n=>n.getBoundingClientRect().x));
    assert.ok(positions[0]>positions[1] && positions[1]>positions[2]);
    await press(compact);assert.ok(await leaf('a2').isVisible());await press(compact);
  }else assert.ok(await x('a2')<await x('a1'));
  await reveal('split');assert.equal(await p.locator('#lab-model .s85-table').count(),2);
  await snap('split');await reveal('split');await reveal('extremes');
  assert.match(await get('extremes'),/47 − 42 = 5/);await reveal('boundary');await reveal('count');
  assert.match(await get('count'),/2 \/ 6.*4 \/ 6/);
  await reveal('share');await reveal('boundary');
  assert.equal(await find('[data-mark]').count(),0);
  await reveal('boundary');assert.match(await get('count'),/2 \/ 6.*4 \/ 6/);
  assert.match(await get('share'),/33.3%.*66.7%/s);
  await reveal('complete');await press(card('a3'));await press(row(4));
  assert.equal(await find('[data-mark],[data-extreme]').count(),0);await snap('draft-clean');
  await reveal('complete');assert.match(await get('share'),/33.3%.*66.7%/s);
  await press(card('b3'));await edit('value',47);assert.match(await get('extremes'),/47 − 47 = 0/);
  await act('sample','unequal');await reveal('complete');await reveal('boundary');await reveal('count');
  await press(card('a1'));await edit('value',34);assert.match(await get('count'),/4 \/ 6.*3 \/ 4/);await snap('unequal');
  await reveal('edit');await find('[data-lab-control=digits]').selectOption('3');await snap('side3');
  assert.equal(await number('limit').inputValue(),'135');
  assert.match(await model(),/至少 135 分.*at least 135/);
  await edit('limit',139);await reveal('complete');
  assert.match(await model(),/至少 139 分.*at least 139/);
  await act('module','2');await act('language','zh');await snap('blank');
  await act('inspect','2');await reveal('place-value');assert.match(await get('place-value'),/20–29.*沒有資料/);
  await press(leaf('a1'));assert.match(await get('place-value'),/10 = 1 × 10 \+ 0/);
  await reveal('size');assert.match(await get('size'),/1 \+ 3 \+ 0 \+ 2 = 6/);
  await reveal('extremes');assert.match(await get('extremes'),/34 − 6 = 28/);
  await press(leaf('a4'));await reveal('edit');await edit('value',20);assert.deepEqual(await letters('a',2),['0']);await snap('zero');
  await act('undo');assert.deepEqual(await letters('a',2),[]);
  await reveal('boundary');await reveal('share');await reveal('count');
  assert.match(await get('share'),/33.3%/);await act('op','gt');assert.match(await get('count'),/2 \/ 6/);
  await act('op','lt');await edit('limit',19);assert.match(await get('share'),/66.7%/);await snap('threshold');
  if(width===1024 || width===1440){
    await p.evaluate(()=>scrollTo(0,30));
    await drag(find('[data-object=limit]'),leaf('a2'));
    assert.equal(await number('limit').inputValue(),'18');
  }
  await act('sample','hundred');await reveal('edit');await press(leaf('a1'));await edit('value',100);
  assert.deepEqual(await letters('a',9),['6']);assert.deepEqual(await letters('a',10),['0','0','0','3']);
  await snap('hundred');await act('reset');
  await act('teacher');await act('practice-open');await snap('practice');
  await p.close();console.log('S1 8.5 classroom',width,height,'passed');
 }
 }finally{await browser.close();}
})().catch(err=>{console.error(err);process.exitCode=1;});
