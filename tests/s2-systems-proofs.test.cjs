const test=require('node:test'),assert=require('node:assert/strict');
require('../assets/shared/math-renderer');require('../assets/s1-planar-geometry');
const mock=require('../assets/shared/review-mock'),systems=require('../assets/s2-linear-systems'),proof=require('../assets/s2-geometric-proofs');
test('clipping and solving include vertical, parallel, coincident and off-screen lines',()=>{
  assert.equal(systems.models.solution([1,1,2],[2,2,4]).kind,'all');
  assert.equal(systems.models.solution([1,1,2],[1,1,4]).kind,'none');
  assert.deepEqual(systems.models.solution([1,1,2],[2,1,14]),{kind:'one',x:12,y:-10});
  for(let x=-7;x<=7;x++)for(let y=-5;y<=5;y++)for(let a=-3;a<=3;a++)for(let b=-2;b<=2;b++){
    if(!a&&!b)continue;const l=[a,b,a*x+b*y],k=[-b,a,-b*x+a*y];const s=systems.models.solution(l,k);
    assert.equal(s.kind,'one');assert.equal(Math.abs(s.x-x)+Math.abs(s.y-y),0);
    for(const p of systems.models.clipped(l,6)){assert.ok(Math.abs(systems.models.residual(l,...p))<1e-9);assert.ok(p.every(v=>Math.abs(v)<=6.000000001));}
  }
});
test('original practice and mock share exactly one accepted option and classify perpendicular constructions',()=>{
  let seed=311;const rng=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/2**32);
  let forms=new Set();
  for(const ch of [systems,proof])for(const sec of ch.sections)for(let level=0;level<3;level++)for(let i=0;i<125;i++){
    const q=sec.generate(rng,level),it={source:'upper',q};forms.add(q.kind);
    if(q.options){assert.equal(q.options.filter(o=>mock.grade(it,o)).length,1);assert.ok(q.options.some(o=>(Array.isArray(o)?o:[o]).includes(q.answer)));}
    else{assert.ok(mock.grade(it,String(q.answer)));assert.ok(!mock.grade(it,String(q.answer+.25)));}
  }
  assert.ok(forms.size>=13);
  for(const x of [-2.5,-1,0,1.7])for(const h of [1,2.3,4.8]){
    const s={x,h};assert.equal(proof.models.foot({...s,mode:'median'}),0);assert.equal(proof.models.foot({...s,mode:'altitude'}),x);
    const f=proof.models.foot({...s,mode:'bisector'});assert.ok(Math.abs((f+3)/(3-f)-Math.hypot(x+3,h)/Math.hypot(x-3,h))<1e-9);
  }
});
