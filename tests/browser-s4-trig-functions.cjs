const {webkit,chromium}=require('playwright'),assert=require('node:assert/strict');
(async()=>{await Promise.all([[chromium,390,844],[webkit,1024,768],[chromium,1440,900]].map(async([engine,width,height])=>{
 const b=await engine.launch(engine===chromium?{channel:'chrome'}:{});try{
 const p=await b.newPage({viewport:{width,height}}),errors=[];p.on('pageerror',e=>errors.push(e.message));await p.route(/^https:/,r=>r.abort());p.setDefaultTimeout(6500);
 const root=(process.env.MLH_PREVIEW_URL||'http://127.0.0.1:4264')+'/labs/s4/chapter-06/',open=async path=>p.goto(root+path+'/',{waitUntil:'domcontentloaded'});
 const button=(k,v)=>p.locator('button[data-lab-action="'+k+'"]'+(v===undefined?'':'[data-value="'+v+'"]')).first(),click=(k,v)=>button(k,v).click(),rv=k=>click('reveal',k),ev=k=>p.locator('[data-line-evidence="'+k+'"]').first().innerText();
 const set=(k,v)=>p.locator('select[data-lab-control="'+k+'"]').selectOption(v),fill=async(k,v)=>{const el=p.locator('input:not([type=range])[data-lab-control="'+k+'"]');await el.fill(String(v));await el.press('Tab');};
 const bw=async()=>assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=window.innerWidth+1),'horizontal overflow');
 const drag=async(key,dx,dy)=>{const el=p.locator('#lab-model [data-lab-point="'+key+'"]').first();await el.scrollIntoViewIfNeeded();const [x,y]=await el.evaluate(n=>{const p=new DOMPoint(+n.dataset.x,+n.dataset.y).matrixTransform(n.ownerSVGElement.getScreenCTM());return [p.x,p.y]});await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+dx,y+dy,{steps:6});await p.mouse.up();};
 const practice=async()=>{await click('practice-open');await click('level','2');await click('hint');await click('new');await click('language','bi');await bw();await click('language','en');};
 await open('6.1-rotation-and-quadrants');await click('language','en');await rv('angle');await fill('a',390);assert.match(await ev('angle'),/390/);await rv('zone');assert.match(await ev('zone'),/I/);await drag('ray',-18,-8);await click('undo');assert.match(await ev('angle'),/390/);await practice();
 await open('6.2-coordinate-ratios');await fill('point','0, -3');await rv('tan');assert.match(await ev('tan'),/undefined/);await fill('point','-3, 4');await rv('cos');assert.match(await ev('cos'),/3/);await practice();
 await open('6.3-reduction-identities');await click('module','1');await set('op','5');await fill('a',90);await set('fn','tan');await rv('rule');await rv('test');assert.match(await ev('test'),/0/);await practice();
 await open('6.4-trigonometric-graphs');await set('fn','tan');await rv('value');await fill('a',90);assert.match(await ev('value'),/undefined/);await rv('curve');await rv('domain');await drag('cursor',20,0);assert.doesNotMatch(await ev('value'),/undefined/);await click('module','1');await set('kind','3');await rv('ext');assert.match(await ev('ext'),/0.25/);await practice();
 await open('6.5-graphical-solutions');await set('fn','sum');await fill('ruler',1);await rv('dots');await rv('read');assert.match(await ev('read'),/360/);await set('d','1');assert.doesNotMatch(await ev('read'),/360/);await click('add');await drag('guess0',-10,0);await practice();
 await open('6.6-algebraic-solutions');await click('module','1');await rv('roots');assert.match(await ev('roots'),/360/);await set('op','divide');assert.doesNotMatch(await ev('roots'),/360/);await practice();
 await open('review');assert.ok(await p.locator('button').count()>2);assert.deepEqual(errors,[]);console.log(width,engine.name(),'passed');
 }finally{await b.close();}
}));})().catch(e=>{console.error(e);process.exitCode=1});
