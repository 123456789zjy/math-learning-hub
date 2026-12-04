const {chromium,webkit}=require('playwright'),assert=require('node:assert/strict');
const origin=process.env.MLH_PREVIEW_URL||'http://127.0.0.1:4263';
const act=(p,k)=>p.locator('[data-review-action="'+k+'"]');
const lang=(p,k)=>p.locator('[data-lab-action=language][data-value="'+k+'"]').click();
function answer(i,question){
 const n=[...question.matchAll(/\d+(?:\.\d+)?/g)].map(m=>+m[0]),ang=(y,x)=>(Math.atan2(y,x)*180/Math.PI).toFixed(1);
 if(!i){const [r,d,t]=n;return [r+'/'+d,Math.atan(r/d)*180/Math.PI>t?'A':'B'];}
 if(i===1){const [d,r,e,s]=n;return [r+s,(r+s)+'/'+(d+e),ang(r+s,d+e)];}
 if(i===2){const [low,high,cm,,scale]=n,d=cm*scale/100;return [d,(high-low)+'/'+Math.round(d)];}
 if(i===3){const [eye,d,o,a]=n;return [eye+d*o/a,ang(o,a)+'°'];}
 if(i===4){const [gap,eye]=n;return [gap*2,gap+eye];}
 if(i===5){const b=n[0],q=Math.floor(b/90);return [['N'+b+'E','S'+(180-b)+'E','S'+(b-180)+'W','N'+(360-b)+'W'][q],String((b+180)%360).padStart(3,'0')];}
 const [d,w,e]=n;return [d/(w-e),'E'];
}
(async()=>{for(const [engine,w,h] of [[chromium,390,844],[webkit,768,1024],[webkit,1024,768],[chromium,1440,900]]){
 const b=await engine.launch(engine===chromium?{channel:'chrome'}:{});try{
  const p=await b.newPage({viewport:{width:w,height:h}});await p.goto(origin+'/labs/s3/chapter-08/review/');await lang(p,'en');await act(p,'mock-start').click();
  for(let i=0;i<7;i++){
   const q=p.locator('.review-mock-question'),msg=await q.locator('h3').innerText(),response=answer(i,msg);
   for(const [j,v] of response.entries())await q.locator('input[data-review-mock-input]').nth(j).fill(String(v));
   if(i%2===0){await lang(p,'bi');assert.equal(await q.locator('input').first().inputValue(),String(response[0]));await lang(p,'en');}
   await act(p,'mock-submit').click();
  }
  assert.match(await p.locator('.review-panel').innerText(),/Correct:\s*7 \/ 7/);console.log(w+' × '+h+' seven original tasks, full marks');
 }finally{await b.close();}
}})().catch(e=>{console.error(e);process.exitCode=1;});
