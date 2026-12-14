const {test}=require('node:test');
const assert=require('node:assert/strict');
const I=require('../labs/s1/chapter-05/5.4-surface-area/inverse');
const m=I.model;

test('P54d · remove a paper once, put it back and identify which divider to use',()=>{
  const s=I.initial();
  assert.equal(m(s).T,200);
  assert.ok(I.take(s,'A',true));
  assert.equal(m(s).remainder,172);
  assert.equal(I.take(s,'A',true),false);
  assert.ok(I.take(s,'B',true));
  assert.equal(m(s).remainder,144);
  assert.deepEqual(I.reasoning(m(s)),['7 × 4 = 28 cm²','200 − 2 × 28 = 144 cm²','2 × (7 + 5) = 24 cm','144 ÷ 24 = 6 cm']);
  assert.ok(I.take(s,'D',true));assert.equal(m(s).remainder,null);
  assert.ok(I.take(s,'D',false));assert.equal(m(s).remainder,144);
  assert.equal(I.take(s,'G',true),false);
  assert.ok(I.setGiven(s,224));assert.equal(m(s).unknown,7);
  for(const t of [0,12,225,241,Infinity,NaN,null,'224'])assert.equal(I.setGiven(s,t),false);
  assert.equal(m(s).unknown,7);
  const box=I.initial('box');
  assert.equal(m(box).T,148);
  assert.equal(I.reasoning(m(box)).at(-1),'100 ÷ 20 = 5 cm');
  const tri=I.initial('triangle');
  assert.equal(m(tri).T,96);
  assert.equal(I.reasoning(m(tri)).at(-1),'12 − 3 − 4 = 5 cm');
  I.take(tri,'D',true);
  assert.equal(I.reasoning(m(tri)).at(-1),'63 ÷ 7 − 4 = 5 cm');
  for(const f of 'BAE')I.take(tri,f,true);
  assert.equal(m(tri).remainder,35);
  assert.equal(I.reasoning(m(tri)).at(-1),'35 ÷ 7 = 5 cm');
  tri.trial=11;assert.equal(m(tri).unknown,5);assert.equal(m(tri).T,96);
  for(const height of [2.5,0,-2,10,Infinity,NaN,undefined,'7',4.25])assert.throws(()=>m({...tri,height}),RangeError);
});

test('P54d · all 182 dimensions and all 9,984 paper subsets. Independent areas and unknowns from visible edges',()=>{
  let count=0;
  for(const [kind,variants] of Object.entries(I.examples))for(const [j,[a,b]] of variants.entries()){
    const tri=kind==='triangle',para=kind==='parallel';
    const widths=tri?[[5,3,4],[10,6,8],[13,5,12],[7.5,4.5,6]][j]:[a,para?5:b,a,para?5:b];
    const base=tri?a*b/2:a*b,sum=widths.reduce((r,w)=>r+w,0);
    for(let h=3;h<=9;h+=.5){
      const areas=[base,base,...widths.map(w=>w*h)];
      const T=areas.reduce((r,n)=>r+n,0);
      const s=I.initial(kind,j);
      assert.ok(I.setGiven(s,tri?h:T));
      const g=m(s);
      assert.equal(g.T,T);assert.equal(g.unknown,tri?(T-2*base)/h-a-b:(T-2*base)/sum);
      assert.equal(g.P,sum);
      for(let mask=0;mask<1<<areas.length;mask++){
        s.removed=Array.from('ABCDEF').filter((_,n)=>mask&(1<<n));
        const deduction=areas.reduce((r,n,i)=>r+((1<<i)&mask?n:0),0);
        const legal=tri?!(mask&4):mask<4;
        const state=m(s);
        assert.equal(state.canSubtract,legal);
        assert.equal(state.remainder,legal?T-deduction:null);
        assert.equal(I.reasoning(state).at(-1).split(' = ').at(-1),g.unknown+' cm');
        count++;
      }
    }
  }
  assert.equal(count,9984);
});
