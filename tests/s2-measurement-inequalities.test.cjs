const test=require('node:test'),assert=require('node:assert/strict');
require('../assets/shared/math-renderer');require('../assets/s1-planar-geometry');
const ch6=require('../assets/s2-measurement'),ch8=require('../assets/s2-simple-inequalities');
test('each positive half-up reading contains the true value in its exact half-open interval',()=>{
  for(const step of [10,20,50,100])for(let v=700;v<=1000;v++){
    const m=ch6.models.measure(v,step);
    assert.ok(m-step/2<=v && v<m+step/2);
    assert.equal(m%step,0);
  }
  assert.deepEqual([830,836,849,850].map(n=>ch6.models.measure(n,20)),[840,840,840,860]);
});
test('threshold membership and integer context at both ends and equality',()=>{
  for(let b=-8;b<=8;b++)for(const x of [b-.5,b,b+.5])for(let i=0;i<4;i++){
    assert.equal(ch8.models.accept(i,x,b),[x<b,x<=b,x>b,x>=b][i]);
  }
  const [activity]=ch8.sections[0].modules;
  const ints=activity.act({...activity.initial(),bound:-3,x:-1.5},'domain');
  assert.equal(ints.bound,0);assert.equal(ints.x,0);assert.equal(activity.act(ints,'x',3.9).x,4);
});
test('error and inequality exercise answers are deducible from stated givens',()=>{
  let state=317;const random=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/2**32);
  const numbers=s=>s.replaceAll('−','-').match(/-?\d+(?:\.\d+)?/g).map(Number);
  for(let i=0;i<105;i++)for(let d=0;d<3;d++){
    const e=ch6.sections[1].generate(random,d);const [a,b]=numbers(e.prompt[1]);
    const expected=d===0?Math.abs(a-b):d===1?b/2:3*(a+b/2);assert.ok(e.grade(expected.toFixed(6)));
    const q=ch6.sections[2].generate(random,d);const [x,y]=numbers(q.prompt[1]);
    const percent=d===0?100*Math.abs(x-y)/y:d===1?Number((50*y/x).toFixed(3)):x*y/100;
    assert.ok(q.grade(percent.toFixed(6)));
    const p=ch8.sections[1].generate(random,d);
    const m=p.prompt[1].replaceAll('−','-').match(/^(-?\d*)x \+ (\d+) ([<>≤≥]) (-?\d+).*to (-?\d+)/);
    const slope=Number(m[1]||1),add=Number(m[2]),rhs=Number(m[4]),bound=Number(m[5]),symbols=['<','≤','>','≥'];
    for(const val of [bound-1,bound,bound+1])assert.equal(ch8.models.accept(symbols.indexOf(p.answer),val,bound),ch8.models.accept(symbols.indexOf(m[3]),slope*val+add,rhs));
  }
});
