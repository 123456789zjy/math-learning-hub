const assert=require('node:assert/strict');
for(const file of ['algebra','polynomial-operations','polynomial-validator','chapter-six-questions'])require('../assets/'+file);
const M=PolynomialOperations,V=PolynomialValidator,Q=ChapterSixQuestions;
const {T: t,leaf: l,sum:s,subtract:d,product:p,square:sq}=M;
const x=(n,degree=1)=>t(n,degree);
const fixed=[
  [d(l(x(3,2)),l(x(5,2))),'-2x^2'],
  [s(l(t(3,1,1)),l(...M.parseExpanded('2yx'))),'5xy'],
  [s(l(t(1,2,1)),l(t(1,1,2))),'x^2y + xy^2'],
  [d(l(x(5)),l(x(5))),'0'],
  [d(l(x(3,2),x(2),t(-4)),l(x(1,2),x(-5),t(3))),'2x^2 + 7x - 7'],
  [p(l(x(-3)),l(x(2,2),x(-4),t(5))),'-6x^3 + 12x^2 - 15x'],
  [p(l(x(2),t(3)),l(x(1),t(-4))),'2x^2 - 5x - 12'],
  [sq(l(x(2),t(3,0,1))),'4x^2 + 12xy + 9y^2'],
  [d(l(x(2)),d(l(x(3),t(-2)),l(x(5),t(1)))),'4x + 3']
];
for(const [node,answer] of fixed){
  const expected=M.parseExpanded(answer);
  assert(V.equivalent(node,expected));
  assert.deepEqual(M.simplify(M.raw(node)),M.simplify(expected));
}
assert.equal(Algebra.polynomialDegree(M.simplify(M.raw(fixed[3][0]))),null);
assert.equal(Algebra.evaluate(l(x(1,2)).terms,{x:-3,y:0}),9);
assert.equal(Algebra.evaluate(l(x(-1,2)).terms,{x:-3,y:0}),-9);
assert.equal(Algebra.evaluate(l(x(1,2)).terms,{x:3,y:0}),9); // x := −(−3) for (−x)².
assert.equal(M.combine(t(1,2,1),t(1,1,2)),null);
for(const text of ['(x+1)^2','x+x','2xy−yx','x^0','x^-1','0x','x*y','x²++2','2 3x','1/0','x² + -2']){
  assert.equal(M.parseExpanded(text),null,text);
}
assert(V.equivalent(p(l(t(1,1)),l(t(1,0,1))),M.parseExpanded('yx')));
assert.equal(V.coefficientEquation(l(x(2)),l(x(2)),2,1,0),null);
assert.equal(V.coefficientEquation(l(x(0)),l(x(2)),3,1,0),null);
let seed=20261126;
const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
for(const type of Object.keys(Q.types)){
  for(let i=0;i<100;i++){
    const q=Q.generate(type,random);
    assert(Q.verify(q)&&Q.scope(q));
    assert(!Q.scope({...q,section:4}));
    if(q.mode==='expression'){
      const answer=q.answer.slice().reverse().map(({n,x,y},i)=>{
        const factor=(axis,k)=>k?axis+(k>1?'^'+k:''):'';
        return (n<0?'-':i?'+':'')+Math.abs(n)+factor('y',y)+factor('x',x);
      }).join('')||'0';
      assert(Q.grade(q,answer),type+' '+answer);
      assert(!Q.grade(q,'('+answer+')'));
      assert(!Q.verify({...q,answer:q.answer.concat(x(1,12))}));
    }else{
      const answer=q.mode==='number'?String(q.answer):q.answer;
      assert(Q.grade(q,answer));
      assert(!Q.grade(q,q.mode==='number'?String(q.answer+1):!q.answer));
    }
  }
}
console.log('14 templates × 100 seeded cases; 9 worked regression identities; independent BigInt coefficient verification passed.');
