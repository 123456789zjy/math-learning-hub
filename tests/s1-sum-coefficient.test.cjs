const {test}=require('node:test');
const assert=require('node:assert/strict');
const {initial,single,pair,accepts}=require('../labs/s1/chapter-06/6.2-addition-and-subtraction/coefficient');

test('6.2f. Every order, outer sign and unknown sign has exactly one integer solution',()=>{
  for(const [i,answer] of [9,4,7,7].entries())assert.equal(single(initial('coefficient',i)).answer,answer);
  const s=initial();
  for(const flag of [false,true])for(const front of [false,true])for(const minus of [false,true]){
    Object.assign(s,{second:flag,subtract:minus,negative:front});
    for(let known=-9;known<=9;known++)if(known)for(let target=-12;target<=12;target++){
      const works=[];
      Object.assign(s,{known,target});
      for(let guess=-30;guess<=30;guess++){
        const value=front?-guess:guess;
        const [left,right]=flag?[known,value]:[value,known];
        const sum=minus?left-right:left+right;
        if(sum===target)works.push(guess);
        assert.equal(single({...s,guess}).actual,sum);
      }
      assert.deepEqual(works,[single(s).answer]);
    }
  }
});
test('6.2g. Substituting p and q recovers both entire polynomials, even when a coefficient cancels',()=>{
  const values=[-3,-2,0,1,2,3];
  for(const linear of [false,true])for(const linearB of [-2,2])
  for(let constantB=-9;constantB<=9;constantB++)if(constantB)
  for(let cube=-9;cube<=9;cube++)if(cube){
    const r=pair({linear,linearB,constantB,cube});
    assert.deepEqual(r.left,[1,3,-2,5]);
    assert.deepEqual(r.right,[constantB,linearB,1,'p']);
    assert.equal(r.result[3],cube);assert.equal(r.result[linear?1:0],'q');
    for(const x of values){
      const a=5*x**3-2*x**2+3*x+1;
      const b=r.p*x**3+x**2+linearB*x+constantB;
      const result=r.result.reduce((sum,n,i)=>sum+(n==='q'?r.q:n)*x**i,0);
      assert.equal(a-b,result);
    }
  }
});
test('6.2f. Disallow invalid givens, permit zero as target or trial',()=>{
  for(const [key,low,high] of [['known',-9,9],['other',1,9],['target',-12,12],['guess',-30,30],['cube',-9,9],['constantB',-9,9]]){
    for(const n of [low,high])assert.ok(accepts(key,n));
    for(const n of [low-1,high+1,1.5,NaN,null,Infinity])assert.ok(!accepts(key,n));
    assert.equal(accepts(key,0),['target','guess'].includes(key));
  }
});
