const assert=require('node:assert/strict');
require('../assets/algebra');
require('../labs/s1/chapter-06/6.1-polynomials/questions');
const A=Algebra,Q=PolynomialQuestions;
let seed=614;
const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
for(const type of Object.keys(Q.templates)){
  for(let i=0;i<100;i++){
    const q=Q.generate(type,random);
    assert(Q.mathematical(q)&&Q.pedagogical(q));
    assert(!Q.pedagogical({...q,level:3}));
    if(q.mode==='construct'){
      for(let x=1;x<q.target;x++)assert(Q.grade(q,A.term(q.coefficient,x,q.target-x)));
      assert(!Q.grade(q,A.term(q.coefficient,q.target,0)));
    }else if(q.mode==='number'){
      const h=q.terms[q.highlight];
      assert(Q.grade(q,h?h.n+'/'+h.d:String(q.answer)));
      assert(!Q.grade(q,String(q.answer+1)));
    }else{
      assert(Q.grade(q,q.answer));
      if(q.mode==='order'){
        assert(!Q.grade(q,q.answer.slice().reverse()));
        assert(!Q.grade(q,Array(q.answer.length).fill(q.answer[0])));
        if(type==='mixedOrder'){
          const answer=q.answer.slice();
          const j=answer.findIndex((n,k)=>k&&q.terms[n][q.axis]===q.terms[answer[k-1]][q.axis]);
          assert(j>0);
          [answer[j],answer[j-1]]=[answer[j-1],answer[j]];
          assert(Q.grade(q,answer));
        }
      }
    }
  }
}
assert.deepEqual(A.parseTerm('−1/3x^2y^3'),A.term(-1,2,3,3));
for(const source of ['x^-1','x^0','x^6','x+x','xx','1/0x','Math.pow(2,3)','alert(1)'])assert.equal(A.parseTerm(source),null);
assert.equal(A.display(A.term(-1,1)),'−<i>x</i>');
assert.equal(A.degree(A.term(-8)),0);
assert.equal(A.degree(A.term(-1,2,3)),5);
assert.equal(A.polynomialDegree([A.term(1,5),A.term(-1,5),A.term(1,0,2)]),2);
assert.equal(A.polynomialDegree([A.term(1,5),A.term(-1,5)]),null);
assert.match(A.display(A.term(1,2),false,{x:-3}),/\(−3\)<sup>2<\/sup>/);
assert.equal(A.evaluate([A.term(-1,2),A.term(3)],{x:-2,y:0}),-1);
assert.deepEqual(A.rationalValue([A.term(1,2,0,3),A.term(-1,0,0,2)],{x:-2,y:0}),[5,6]);

// Reproduce the reported −8/2 in both classification prompts.
function negativeFraction(type) {
  // Initial term count and three terms, then category and coefficient sign.
  const draws=[...Array(12).fill(0),.8,.25];
  return Q.generate(type,()=>draws.shift()??0);
}
const asPolynomial=negativeFraction('polynomial');
assert.deepEqual(asPolynomial.terms,[A.term(-8,0,0,2)]);
assert.deepEqual(negativeFraction('monomial').terms,asPolynomial.terms);
assert(Q.grade(asPolynomial,true));
assert(Q.grade(negativeFraction('monomial'),true));
assert.match(asPolynomial.explain[0],/單項式本身也是多項式/);
assert.match(asPolynomial.explain[1],/polynomial with one term/);
console.log('13 templates × 100 seeded cases = 1,300; parser, fractions, cancellation, exponents, sign, ordering ties and classification regression passed.');
