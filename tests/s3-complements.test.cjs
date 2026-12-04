const test=require('node:test'),assert=require('node:assert/strict');
require('../assets/shared/math-renderer');const G=require('../assets/s1-planar-geometry'),N=require('../assets/shared/number-engine');
const {main,comparison,pairData,practice}=require('../assets/s3-complementary-angles');
test('changing vertex swaps two legs and preserves all three complementary identities',()=>{
 for(let n=10;n<=160;n++){
  const s=main.act(main.initial(),'height',n/10);
  for(const [left,right,a,b] of [[['FP','OP'],['FP','OP'],'sin','cos'],[['OF','OP'],['OF','OP'],'cos','sin'],[['FP','OF'],['OF','FP'],'tan','tan']]){
   const g=pairData({...s,O:left,P:right});
   assert.equal(g.a,a);assert.equal(g.b,b);
   if(a==='tan'){
    assert.ok(Math.abs(g.x*g.y-1)<1e-11);
    assert.equal(Math.abs(g.x-g.y)<1e-11,n===90);
   }else assert.equal(g.x,g.y);
  }
 }
 let s=comparison.initial();s=comparison.act(s,'theta',42);assert.equal(s.phi,48);
 s=comparison.act(s,'linked');s=comparison.act(s,'phi',47);assert.notEqual(s.theta+s.phi,90);
 s=comparison.act(s,'linked');assert.equal(s.theta+s.phi,90);
});
test('solve all six complementary-angle exercise variants from visible data',()=>{
 let seed=174;const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
 for(let n=0;n<200;n++)for(let level=0;level<=2;level++)for(const alt of [0,1]){
  const q=practice(rng,level,alt),text=q.prompt[1];let r;
  if(level===0){
    const m=text.match(/Angle ([A-Z]) is 90° and angle ([A-Z]) is (\d+)°\. (sin|cos) . equals (sin|cos) ([A-Z])/);
    r=[90-Number(m[3]),m[4]==='sin'?m[6]+m[1]:m[1]+m[2]];
  }else if(level===1){r=[text.startsWith('Evaluate cos')?'sin':'cos',1];}
  else if(alt){r=[90-Number(text.match(/tan (\d+)°/)[1]),'reciprocal'];}
  else{
    const [,b,h]=text.match(/= (\d+) ÷ (\d+)/).map(Number),a=Math.sqrt(h*h-b*b);
    r=[b+'/'+a,(a*a-b*b)+'/'+(a*b)];
  }
  assert.match(q.figure({svg:x=>x}),/<polygon/);assert.ok(q.grade(r),text+' '+r);assert.ok(!q.grade([r[0],'']));
 }
});
