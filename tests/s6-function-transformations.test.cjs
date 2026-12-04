const test=require('node:test'), assert=require('node:assert/strict');
for(const asset of ['shared/math-renderer','shared/number-engine','s1-planar-geometry','s3-coordinate-tools','s3-coordinate-distance','s4-line-tools'])require('../assets/'+asset);
const F=require('../assets/s6-function-transformations');
test('substitute every mapped abscissa into the transformed argument and compare its value',()=>{
  for(const family of ['piece','square','cube','line','constant','sin','cos','tan'])
    for(const xorder of ['after','before'])for(const yorder of ['after','before'])
      for(const a of [-2,0,1.5])for(const b of [-2,.5,3])for(const u of [-2,-1,0,1,4]){
        const s={...F.initial(3),a,b,h:-2,k:3,xorder,yorder,family};
        const v=F.source(s,u),[x,y]=F.map(s,u,v);
        const argument=xorder==='after'?b*(x-s.h):b*x-s.h;
        const actual=yorder==='after'?a*F.source(s,argument)+s.k:a*(F.source(s,argument)+s.k);
        assert.ok(Math.abs(u-argument)<1e-12);assert.ok(Math.abs(y-actual)<1e-10);
      }
});
test('poles and restricted domains are not connected',()=>{
  const s={...F.initial(3),family:'tan'};
  assert.ok(Number.isNaN(F.source(s,90)));assert.ok(F.graphParts(s,true,F.chart(s)).split('M').length>4);
  assert.ok(Number.isNaN(F.source({...s,family:'piece'},4.01)));
});
test('original generated tasks assess submitted coordinates, domain, multiplier and range',()=>{
  let seed=481;const rng=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/2**32);
  for(let section=1;section<=3;section++)for(let level=0;level<3;level++)for(let i=0;i<100;i++){
    const q=F.practice(section,rng,level);
    assert.ok(q.grade(q.answer.map(String)));assert.ok(!q.grade(q.answer.map((v,j)=>String(v+(j===0?1:0)))));
  }
});
