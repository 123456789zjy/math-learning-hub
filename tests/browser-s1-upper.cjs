const fs=require('node:fs');
const assert=require('node:assert/strict');
const PORT=Number(process.env.MATH_HUB_PORT)||4210, DEBUG=Number(process.env.CHROME_DEBUG_PORT)||9227;
function endpoint(port, suffix) {return 'http://127.0.0.1:'+port+suffix;}
const sleep = ms => new Promise(resolve=>setTimeout(resolve,ms));
async function checkPaths(paths,status=200) {
  const entries=Array.from(paths);
  for(let offset=0;offset<entries.length;offset+=4){
    await Promise.all(entries.slice(offset,offset+4).map(async path=>{
      const response=await fetch(endpoint(PORT,path),{method:'HEAD'});
      assert.equal(response.status,status,path);
    }));
  }
}

async function browser() {
  const target = await (await fetch(endpoint(DEBUG,'/json/new?about:blank'), {method:'PUT'})).json();
  const socket = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve,reject)=>{socket.onopen=resolve;socket.onerror=reject;});
  let id=0;
  const pending=new Map(), errors=[];
  socket.onmessage=({data})=>{
    const event=JSON.parse(data);
    if (event.method==='Runtime.exceptionThrown')errors.push(event.params.exceptionDetails.exception?.description||event.params.exceptionDetails.text);
    const waiter=pending.get(event.id);
    if (!waiter)return;
    pending.delete(event.id);
    if(event.error)waiter.reject(Error(event.error.message));else waiter.resolve(event.result);
  };
  const send = (method,params={}) => new Promise((resolve,reject)=>{
    const key=++id;
    pending.set(key,{resolve,reject});
    socket.send(JSON.stringify({id:key,method,params}));
  });
  const evalJS=async expression=>{
    const res=await send('Runtime.evaluate',{expression,returnByValue:true});
    if(res.exceptionDetails)throw Error(res.exceptionDetails.exception?.description||res.exceptionDetails.text);
    return res.result.value;
  };
  const wait = async (expression, attempts=45) => {
    for(let i=0;i<attempts;i++){if(await evalJS(expression).catch(()=>false))return;await sleep(35);}
    throw Error('Timed out: '+expression+' '+errors.slice(-2).join(' '));
  };
  const navigate = async (route, ready='!!document.querySelector(".lab-title")')=>{
    const url=endpoint(PORT,route);
    await send('Page.navigate',{url});
    await wait('location.href==='+JSON.stringify(url)+' && document.readyState==="complete" && ('+ready+')');
    await send('Runtime.evaluate',{expression:'document.fonts.ready',awaitPromise:true});
  };
  const click=(selector) => evalJS('(document.querySelector('+JSON.stringify(selector)+')||(()=>{throw Error('+JSON.stringify(selector)+')})()).click()');
  const action=(key,value)=>click('[data-lab-action="'+key+'"]'+(value===undefined?'':'[data-value="'+value+'"]'));
  const review=key=>click('[data-review-action="'+key+'"]');
  const size=(width,height,mobile)=>send('Emulation.setDeviceMetricsOverride',{width,height,deviceScaleFactor:1,mobile,screenWidth:width,screenHeight:height});
  const input=async (selector,value)=>evalJS('(()=>{const n=document.querySelector('+JSON.stringify(selector)+');n.value='+JSON.stringify(value)+'; n.dispatchEvent(new Event("input",{bubbles:true}));n.dispatchEvent(new Event("change",{bubbles:true}));})()');
  const drag=async (selector, delta, touch=false)=>{
    await evalJS('document.querySelector('+JSON.stringify(selector)+').scrollIntoView({block:"center",behavior:"instant"})');
    await sleep(25);
    const [x,y]=await evalJS('(()=>{const r=document.querySelector('+JSON.stringify(selector)+').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2];})()');
    if(touch){
      await send('Emulation.setTouchEmulationEnabled',{enabled:true,maxTouchPoints:1});
      await send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:[{x,y}]});
      for(let i=1;i<=4;i++){
        await send('Input.dispatchTouchEvent',{type:'touchMove',touchPoints:[{x:x+i*delta[0]/4,y:y+i*delta[1]/4}]});
        await sleep(20);
      }
      await send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]});
      await send('Emulation.setTouchEmulationEnabled',{enabled:false});
    }else{
      await send('Input.dispatchMouseEvent',{type:'mousePressed',x,y,button:'left',buttons:1,clickCount:1});
      for(let i=1;i<=4;i++){
        await send('Input.dispatchMouseEvent',{type:'mouseMoved',x:x+i*delta[0]/4,y:y+i*delta[1]/4,buttons:1});
        await sleep(20);
      }
      await send('Input.dispatchMouseEvent',{type:'mouseReleased',x:x+delta[0],y:y+delta[1],button:'left',buttons:0,clickCount:1});
    }
  };
  const snap=async (name,privateMaterial=false)=>{
    const {data}=await send('Page.captureScreenshot',{format:'png'});
    const directory=privateMaterial?'.school-bank/browser-evidence':process.env.MATH_HUB_SCREENSHOTS||'.school-bank/browser-evidence';
    fs.mkdirSync(directory,{recursive:true});
    fs.writeFileSync(directory+'/'+name+'.png',Buffer.from(data,'base64'));
  };
  async function close() {
    socket.close();
    await fetch(endpoint(DEBUG,'/json/close/'+target.id)).catch(()=>{});
  }
  await send('Page.enable');
  await send('Runtime.enable');
  await send('Network.enable');
  await send('Network.setCacheDisabled',{cacheDisabled:true});
  return {socket,send,evalJS,wait,navigate,click,action,review,size,input,drag,snap,errors,close};
}

async function main() {
  require('../assets/shared/number-engine.js');
  require('../assets/shared/math-renderer.js');
  require('../assets/polygon-geometry.js');
  require('../assets/s1-planar-geometry.js');
  const requested=process.argv.slice(2).map(Number), chapters=requested.length?requested:[7,8,9,10,11,12,13,14];
  for(const ch of chapters)require('../assets/s1-chapter-'+String(ch).padStart(2,'0')+'.js');
  const w=await browser();
  const dir=n=>'/labs/s1/chapter-'+String(n).padStart(2,'0')+'/';
  const overflows=[];
  const checkWidth=async (route,view,stage)=>{
    const measurement=await w.evalJS(`[document.documentElement.scrollWidth,innerWidth,[...document.querySelectorAll("#lab-model > *,#practice > *, .review-panel > *")].filter(n=>n.getBoundingClientRect().right>innerWidth+1).map(n=>n.className)]`);
    if(measurement[0]>measurement[1]+1 || measurement[2].length)overflows.push({route,view,stage,measurement});
  };
  let pages=0,modules=0,reviewed=0,privateViews=0;
  const privateBank=await (await fetch(endpoint(PORT,'/__school_review/bank'))).json();
  const records=[...privateBank.notes,...privateBank.past].filter(record=>chapters.includes(record.chapter));
  assert.ok(records.length);
  const paths=new Set(records.flatMap(item=>[...(item.images||[]),...(item.solutionImages||[])]));
  await checkPaths(Array.from(paths,path=>'/__school_review/media/'+path));
  assert.equal((await fetch(endpoint(PORT,'/.school-bank/notes.json'))).status,404);
  assert.equal((await fetch(endpoint(PORT,'/__school_review/media/example-unlisted.png'))).status,404);
  let legacyReviews=0;
  try {
    await w.size(1440,1000,false);
    await w.navigate('/index.html','document.querySelectorAll("#panel-s1 .quick-chapter").length===14');
    const homeLinks=await w.evalJS('Array.from(document.querySelectorAll("#panel-s1 .section-live"),node=>new URL(node.href).pathname)');
    await w.navigate('/forms/s1.html','document.querySelectorAll(".chapter-card .knowledge-points").length===14');
    const formLinks=await w.evalJS('Array.from(document.querySelectorAll(".knowledge-points a"),node=>new URL(node.href).pathname)');
    const curriculumLinks=[...new Set([...homeLinks,...formLinks])];
    assert.deepEqual(new Set(homeLinks),new Set(formLinks));
    assert.equal(curriculumLinks.filter(path=>path.includes('/review/')).length,14);
    await checkPaths(curriculumLinks);
    for(let ch=1;ch<=6;ch++){
      await w.navigate(dir(ch)+'review/');
      await w.wait('document.querySelector(".review-record img")?.naturalWidth>0');
      await w.review('tab-past');
      await w.wait('document.querySelector(".review-record img")?.naturalWidth>0');
      legacyReviews++;
    }
    for(const [width,height,mobile] of [[390,844,true],[768,1024,true],[1024,768,true],[1440,1000,false]]){
      await w.size(width,height,mobile);
      for(const ch of chapters){
        const chapter=globalThis.S1Labs[ch];
        for(const [index,section] of chapter.sections.entries()){
          const route=dir(ch)+section.path+'/';
          await w.navigate(route);
          pages++;
          assert.ok((await w.evalJS('document.querySelector("#lab-model").textContent')).trim(),route);
          await w.action('language','bi');
          assert.equal(await w.evalJS('localStorage.getItem("mathLabLanguage")'),'bi');
          for(let i=0;i<section.modules.length;i++){
            await w.action('module',i);
            await checkWidth(route,width,'module '+i);
            if(width===1440&&i===0&&index===0)await w.snap('chapter-'+ch+'-desktop');
            if(width===390&&i===0&&index===0&&[7,8,10,14].includes(ch))await w.snap('chapter-'+ch+'-phone');
            modules++;
          }
          await w.action('practice-open');
          await w.action('level',2);
          await checkWidth(route,width,'practice');
          const before=await w.evalJS('document.querySelector("#practice p")?.textContent');
          assert.ok(before,route);
          await w.action('language','en');
          await w.action('language','bi');
          assert.equal(await w.evalJS('document.querySelector("#practice p").textContent'),before);
          if(ch===7&&index===1&&width===390){
            await w.action('module',3);
            const time='[type=number][data-lab-control=time]';
            const before=await w.evalJS('document.querySelector('+JSON.stringify(time)+').value');
            await w.drag('[data-lab-point=time]',[46,0],true);
            const after=await w.evalJS('document.querySelector('+JSON.stringify(time)+').value');
            assert.notEqual(after,before,'touch drag should update years');
            await w.action('undo');
            assert.equal(await w.evalJS('document.querySelector('+JSON.stringify(time)+').value'),before);
            await w.action('redo');
            assert.equal(await w.evalJS('document.querySelector('+JSON.stringify(time)+').value'),after);
          }
          if(ch===7&&index===0&&width===1440){
            await w.input('[data-lab-control=form]','3');
            const get=()=>w.evalJS('document.querySelector(".upper-equation").textContent');
            const before=await get();
            const delta=await w.evalJS(`(()=>{const a=document.querySelector('[data-object="0:0:0"]').getBoundingClientRect(),b=document.querySelector('[data-receiver="0:0"]').getBoundingClientRect();return [b.x+b.width/2-a.x-a.width/2,b.y+b.height/2-a.y-a.height/2]})()`);
            await w.drag('[data-object="0:0:0"]',delta);
            assert.notEqual(await get(),before,'mouse drag should expand');
            await w.action('undo');
            assert.equal(await get(),before);
            await w.action('clear');
            await w.action('reset');
            assert.equal(await get(),before);
          }
        }
        const route=dir(ch)+'review/';
        await w.navigate(route);
        reviewed++;
        await w.wait('document.querySelector(".review-record img")?.naturalWidth>0');
        assert.equal(await w.evalJS('document.querySelector("#review-filters").hidden'),true);
        assert.equal(await w.evalJS('document.querySelector("#review-jump").hidden'),true);
        assert.equal(await w.evalJS('document.querySelector("#review-question-info").hidden'),true);
        await checkWidth(route,width,'notes');
        await w.review('tab-past');
        await w.wait('document.querySelector(".review-record img")?.naturalWidth>0');
        assert.equal(await w.evalJS('document.querySelector("#review-filters").hidden'),true);
        await checkWidth(route,width,'past');
        privateViews+=2;
        if(ch===9){
          const current=()=>w.evalJS('document.querySelector("[data-review-item]").dataset.reviewItem');
          const active=await current();
          await w.review('filters-toggle');
          const year=records.find(row=>row.id===active).academicYear;
          await w.input('[data-review-filter=year]',year);
          assert.equal(await current(),active,'live filters preserve the active question');
          await w.review('clear');
          await w.review('filters-toggle');
          await w.review('jump-toggle');
          const wanted=await w.evalJS('document.querySelector("li:last-child [data-review-action=jump-item]").dataset.questionId');
          await w.click('[data-question-id="'+wanted+'"]');
          assert.equal(await current(),wanted);
          assert.equal(await w.evalJS('document.querySelector("#review-jump").hidden'),true);
          await w.review('save');
          assert.equal(await w.evalJS('document.querySelector("[data-review-action=save]").getAttribute("aria-pressed")'),'true');
          await w.review('tools-toggle');
          await w.review('teacher');
          assert.equal(await current(),wanted);
          assert.equal(await w.evalJS('document.querySelector("[data-review-action=filters-toggle]")===null'),true);
          await w.review('reveal');
          await w.wait('document.querySelector(".review-solution img")?.naturalWidth>0');
          await w.click('[data-language=en]');
          assert.equal(await current(),wanted);
          await w.wait('document.querySelector(".review-solution img")?.naturalWidth>0');
          await w.snap('chapter-9-teacher-review-'+width,true);
          await w.review('teacher');
          assert.equal(await current(),wanted);
          const selected=await w.evalJS('document.querySelector("[data-review-action=save]").getAttribute("aria-pressed")');
          if(selected==='true')await w.review('save');
        }
        await w.review('tools-toggle');
        await w.review('tab-topics');
        await checkWidth(route,width,'topics');
        await w.review('tools-toggle');
        assert.equal(await w.evalJS('document.querySelectorAll("[data-review-action*=mock]").length'),0);
        await w.review('tab-past');
        await w.wait('!!document.querySelector(".review-difficulty")');
        const before=await w.evalJS('document.querySelector("[data-review-item]").dataset.reviewItem');
        await w.click('[data-language=zh]');
        assert.equal(await w.evalJS('document.querySelector("[data-review-item]").dataset.reviewItem'),before);
        await checkWidth(route,width,'past after language change');
      }
      console.log('Viewport',width,'checked',chapters.join(','));
    }
    console.log(JSON.stringify({pages,modules,reviewed,privateViews,privateMedia:paths.size,curriculumLinks:curriculumLinks.length,legacyReviews,overflows,errors:w.errors},null,2));
    assert.equal(w.errors.length,0);
    assert.equal(overflows.length,0);
  } finally {await w.close();}
}
if(require.main===module)main().catch(error=>{console.error(error);process.exitCode=1;});
module.exports={browser};
