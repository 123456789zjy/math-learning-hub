const test=require('node:test'),assert=require('node:assert/strict');
require('../assets/shared/math-renderer');require('../assets/s1-planar-geometry');require('../assets/shared/number-engine');
const {ramp,route,terrain,survey,measure,practice,rampView,routeView,mapView}=require('../assets/s3-gradient');
const close=(x,y)=>assert.ok(Math.abs(x-y)<1e-8);
test('pinned rise, run and true similarity, including zero geometry',()=>{
 let s=ramp.initial();s=ramp.act(s,'pin');s=ramp.move(s,'T',rampView.point([24,11]));
 assert.deepEqual(s.pin,[12,3]);assert.deepEqual([s.run,s.rise],[24,3]);close(measure(s.run,s.rise).gradient,1/8);
 s=ramp.act(ramp.initial(),'lock','ratio');s=ramp.move(s,'F',rampView.point([24,0]));assert.deepEqual([s.run,s.rise],[24,6]);
 s=ramp.act(s,'run',0);assert.equal(measure(s.run,s.rise).angle,null);
 s=ramp.act(s,'run',6);assert.deepEqual([s.run,s.rise],[6,1.5]);
 const v=measure(0,4);assert.equal(v.angle,90);assert.equal(v.gradient,null);
 assert.equal(measure(4,0).gradient,0);
 const j=route.move(route.initial(),'J',routeView.point([8,3]));assert.deepEqual(j,{x:8,y:3});
 close((j.y+(4-j.y))/(j.x+(16-j.x)),.25);
});
test('survey uses horizontal plan scale; a straight profile is based only on its endpoints',()=>{
 let s=terrain.initial();assert.equal(survey(s).rise,60);close(survey(s).run,240);
 s=terrain.move(s,'B',mapView.point([2.4,1.8]));close(survey(s).run,300);close(survey(s).gradient,.2);
 s=terrain.act(s,'levelB',120);close(survey(s).gradient,0);
 s=terrain.act(s,'yb',0);assert.equal(survey(s).gradient,null);
 for(let i=0;i<=55;i++)for(const sc of [5000,10000,12500,25000]){
  const s={...terrain.initial(),levelB:90+30*(i%6),scale:sc,ya:(i%4)/10,yb:(i%8)/10};
  const m=survey(s),d=Math.hypot((s.levelB-s.levelA)*.04,s.yb-s.ya)*sc/100;close(m.run,d);
  if(d)close(m.gradient,Math.abs(s.levelB-s.levelA)/d);
 }
});
function random(seed){return ()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/2**32);}
test('six thousand original ramp and mapping responses reconstructed from the pupil’s prompt',()=>{
 for(let level=0;level<3;level++)for(let variant=0;variant<2;variant++)for(let i=1;i<=1000;i++){
  const q=practice(random(i*7727),level,variant),match=[...q.prompt[1].matchAll(/\d+(?:\.\d+)?/g)].map(m=>+m[0]);let ans;
  if(level===0){const [run,rise]=match;ans=['rise-run',rise+'/'+run,run+'/'+rise];}
  else if(level===1&&!variant){const [path,rise,run]=match,k=path/Math.hypot(rise,run);ans=[Math.round(run*k),Math.round(rise*k)];}
  else if(level===1){const [rise1,run1,rise2,run2]=match;ans=[(rise1+rise2)+'/'+(run1+run2),rise1/run1>rise2/run2?'OJ':'JT'];}
  else{const [,sc,low,high,cm,other]=match,d=sc*cm/100,r=high-low;
   ans=[d,(r*100)+'/'+Math.round(d*100),(Math.atan(r/d)*180/Math.PI).toPrecision(3),other>d?'B':'A'];}
  assert.ok(q.grade(ans),q.prompt[1]+' '+ans);
  for(let j=0;j<ans.length;j++){const w=ans.slice();w[j]='';assert.equal(q.grade(w),false);}
 }
});
