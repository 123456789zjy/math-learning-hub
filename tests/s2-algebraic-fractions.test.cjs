const {test}=require('node:test');
const assert=require('node:assert/strict');
require('../assets/shared/math-renderer');require('../assets/s1-planar-geometry');
const {sections,models}=require('../assets/s2-algebraic-fractions');
test('S2 5 practice is independently calculable on its original domains',()=>{
  let seed=2225;
  const rng=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/2**32);
  for(const section of sections)for(let level=0;level<3;level++)for(let i=0;i<250;i++){
    const q=section.generate(rng,level),{x,k,p,v,b}=q.data;
    const calculated={
      coefficient:(k*p*x*x)/(p*x)/x,domain:k,reverse:((k-x)*(x+v))/(x-k),
      multiplication:k*x/(x+b)*(x+b)/x,division:k*x/(x+b)/(x/(x+b)),
      add:k+p,subtract:k-p,forward:p*v+b,inverse:((p*v+b)-b)/p,
      'both-sides':(k*x+(p+k)*v-(p+k)*v)/(p+k-p)
    }[q.kind];
    assert.ok(Math.abs(q.answer-calculated)<1e-9);
    assert.ok(q.grade(String(q.answer)));assert.equal(q.grade(String(q.answer+1)),false);
  }
});
test('successive factor cancellations preserve exclusions and alternative subject paths agree',()=>{
  const m=sections[0].modules[0];
  let s=m.act(m.initial(),'mode','repeat');
  s=m.act(s,'factor');
  s=m.act(s,'drop','t0|d1');
  s=m.act(s,'drop','t1|d0');
  assert.deepEqual(s.gone,[0,1]);assert.deepEqual(s.taken,[1,0]);
  const f=models.fractionCase('repeat',3);assert.equal(f.div(f.root),0);
  for(let x=-6;x<=6;x++)if(x)assert.equal(f.num(x)/f.div(x),x+3);
  const lesson=sections[2].modules[0],start=lesson.initial();
  const a=lesson.act(lesson.act(start,'transform','fee'),'transform','divide');
  const b=lesson.act(lesson.act(start,'transform','divide'),'transform','feeRatio');
  assert.equal(a.step,2);assert.equal(b.step,2);assert.equal(models.subjectLesson(a).value,models.subjectLesson(b).value);
});
