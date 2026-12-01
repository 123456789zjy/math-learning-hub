const test=require('node:test'),assert=require('node:assert/strict');
require('../assets/shared/math-renderer');require('../assets/s1-planar-geometry');require('../assets/algebra');require('../assets/polynomial-operations');
const {sections,models}=require('../assets/s2-factorization');
test('extraction distributes exactly, retains sign, blocks invalid choices and supports complete alternative paths',()=>{
  const m=sections[0].modules[0];let s=m.initial();
  for(const id of [0,1,2,3,4])s=m.act(s,'extract',id);
  assert.deepEqual([s.f.n,s.f.x,s.f.y],[-6,1,1]);
  assert.deepEqual(models.div(global.Algebra.term(12,2,1),s.f),global.Algebra.term(-2,1));
  assert.deepEqual(models.div(global.Algebra.term(-18,1,2),s.f),global.Algebra.term(3,0,1));
  const rejected=m.act(s,'drop','5|factor-tray');assert.notEqual(rejected.bad,-1);assert.deepEqual(rejected.f,s.f);
});
test('signed grouping accepts either primitive bracket order and rejects diagonal pairing',()=>{
  const m=sections[0].modules[2];
  for(const initial of [m.initial(),m.act(m.initial(),'variant')])for(let i=0;i<4;i++)for(let j=i+1;j<4;j++){
    const result=models.groupResult({...initial,picks:[i,j]});
    assert.equal(result.match,i+j!==3);
    if(result.match)for(const x of [-4,0,3])for(const y of [-2,0,5]){
      assert.equal(global.Algebra.evaluate(result.factors,{x,y})*global.Algebra.evaluate(result.residual[0],{x,y}),(initial.a*x+initial.b)*(initial.c*y+initial.d));
    }
  }
});
test('quadratic factor products validated from independent coefficients including inverse signs',()=>{
  const m=sections[1].modules[0];
  for(const mid of [-24,0,23,24])for(const tail of [-1,1])for(const aTry of [-3,0,3])for(const bTry of [-4,0,4])for(const sign1 of [-1,1])for(const sign2 of [-1,1]){
    const s={...m.initial(),mid,tail,aTry,bTry,sign1,sign2};
    const valid=aTry*aTry===9&&aTry*bTry*(sign1+sign2)===mid&&sign1*sign2*bTry*bTry===tail*16;
    assert.equal(!models.trial(s).mismatch,valid);
  }
});
test('practice with 300 seeded scenarios per section/difficulty',()=>{
  let seed=197;const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
  for(const sec of sections)for(let l=0;l<3;l++)for(let i=0;i<300;i++){
    const q=sec.generate(rng,l),d=q.data;
    const expect={quotient:3*d.sign,completeness:['Equivalent with a common factor remaining','Equivalent and complete','Not equivalent'][d.choice],opposite:-d.sign*d.b,conjugate:-d.b,'test-square':d.shift?'No':'Yes',compound:d.a*d.move-d.b};
    assert.equal(q.answer,expect[d.type]);
    if(q.grade){assert(q.grade(String(q.answer)));assert(!q.grade(String(q.answer+1)));}
  }
});
