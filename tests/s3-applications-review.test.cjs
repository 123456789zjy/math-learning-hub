const test=require('node:test'),assert=require('node:assert/strict');
require('../assets/shared/math-renderer');require('../assets/s1-planar-geometry');require('../assets/shared/number-engine');
const mock=require('../assets/s3-applications-review');
const nums=s=>Array.from(s.matchAll(/\d+(?:\.\d+)?/g),m=>Number(m[0]));
const angle=(y,x)=>(Math.atan(y/x)*180/Math.PI).toFixed(1);
test('seven chapter 8 mock questions solved from their visible measurements, including compulsory north bearings',()=>{
 const keys=new Set();
 for(let n=1;n<=1000;n++){
  let seed=n*331;const set=mock(()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/2**32));
  assert.equal(set.length,7);const giv=set.map(i=>nums(i.q.prompt[1]));
  const [r,d,other]=giv[0],[x1,y1,x2,y2]=giv[1],[low,high,cm,,scale]=giv[2],[eye,dist,a,b]=giv[3];
  const [gap,h]=giv[4],[bearing]=giv[5],[base,w,e]=giv[6],idx=Math.floor(bearing/90);
  const reverse=(bearing+180)%360,compass=['N'+bearing+'E','S'+(180-bearing)+'E','S'+(bearing-180)+'W','N'+(360-bearing)+'W'][idx];
  const run=cm*scale/100;keys.add(idx);
  const answers=[
   [r+'/'+d,Math.atan(r/d)>other*Math.PI/180?'A':'B'],
   [y1+y2,(y1+y2)+'/'+(x1+x2),angle(y1+y2,x1+x2)],
   [run,(high-low)+'/'+Math.round(run)],[eye+dist*a/b,angle(a,b)],
   [gap*2,h+gap],[compass,String(reverse).padStart(3,'0')+'°'],[base/(w-e),'E']];
  set.forEach(({q},i)=>{
   assert.ok(q.grade(answers[i]),q.prompt[1]+' '+answers[i]);
   answers[i].forEach((_,j)=>{const wrong=answers[i].slice();wrong[j]='?';assert.equal(q.grade(wrong),false);});
  });
  if(reverse<100)assert.equal(set[5].q.grade([compass,String(reverse)]),false);
 }
 assert.equal(keys.size,4);
});
