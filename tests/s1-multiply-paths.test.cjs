'use strict';
const {test}=require('node:test');
const check=require('node:assert/strict');
for(const f of ['algebra','polynomial-operations'])require('../assets/'+f);
require('../labs/s1/chapter-06/6.3-multiplication/paths');
const {initial,model,accepts,mixedModel,mixedStep}=ProductPaths;
const integers=n=>Array.from({length:2*n+1},(_,i)=>i-n);
const nonzero=n=>integers(n).filter(Boolean);

test('P63g. Mixed products agree at seven substituted values, for both operation signs',()=>{
  for(const i of [0,1,2])for(const sign of [-1,1])for(const d of nonzero(9)){
    const s={...initial('mixed',i),sign,d},m=mixedModel(s);
    for(const x of integers(3)){
      const expected=[x*(3*x-1)+sign*(x+2)*(x+d),-3*(4*x*x+sign*x*(x+d)),2+sign*3*(x+2)*(x+d)];
      check.equal(Algebra.evaluate(m.result,{x}),expected[i]||0);
    }
    for(const outer of [false,true])for(const right of [false,true])for(const moved of [null,'first','second']){
      const step=mixedStep({...s,outer,right,moved},m);
      check.doesNotMatch(step,/NaN|undefined|\+\s*−/);
    }
  }
});
test('P63h. Match exactly the admissible targets, including the zero solution',()=>{
  for(const sample of [0,1])for(const flip of [-1,1])for(const target of integers(50)){
    const s={...initial('coefficient',sample),flip,target};
    const answers=integers(12).filter(n=>3*flip*n-2===target);
    check.equal(accepts('target',target,s),answers.length===1);
    if(answers.length)check.equal(model(s).solution,answers[0]);
  }
});
test('P63i. Independently evaluate both products, all four columns and every trial value',()=>{
  for(const sample of [2,3])for(const constant of nonzero(6))for(const known of nonzero(6)){
    const s={...initial('coefficient',sample),constant,known};
    const m=model(s);
    check.equal(m.columns.length,4);
    check.equal(m.cells.length,6);
    check.equal(m.columns.filter(c=>c.letter==='q').length,1);
    check.equal(m.columns.filter(c=>c.letter==='p').length,2);
    for(const p of integers(9))for(const x of integers(2)){
      const expected=sample===2?(x*x-p*x+constant)*(known*x+4):(known*x+1)*(x*x+p*x+constant);
      check.equal(m.columns.reduce((a,c)=>a+c.value(p)*x**c.power,0),expected||0);
      if(p===m.solution)check.equal(m.columns.reduce((a,c)=>a+c.target*x**c.power,0),expected||0);
    }
    for(const col of m.columns.filter(c=>c.letter==='p')){
      check.deepEqual(integers(9).filter(n=>col.value(n)===col.target),[m.solution]);
    }
  }
});
