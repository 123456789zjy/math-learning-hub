const test=require('node:test'),assert=require('node:assert/strict');
const N=global.SchoolNumbers=require('../assets/shared/number-engine.js');
const M=require('../labs/s1/chapter-04/4.1-equations/model.js');
const {frac:F,solve}=N;
const start=i=>M.original(M.starter(i));
test('every source, reverse equality, substitution at correct and incorrect values',()=>{
  [F(-3),F(3),F(5,2),F(0),F(-6),F(19),F(-1),F(24)].forEach((expected,i)=>{
    const e=start(i);
    assert.deepEqual(solve(e),expected);
    assert.deepEqual(solve(M.swap(e)),expected);
    const [l,r]=M.values(e,expected);
    assert.deepEqual(l,r);
    const [l2,r2]=M.values(e,F(1));
    assert.notDeepEqual(l2,r2);
  });
  assert.deepEqual(M.values(start(2),F(2)),[F(5),F(4)]);
  assert.deepEqual(M.values(start(2),F(5,2)),[F(9,2),F(9,2)]);
  assert.deepEqual(M.values(start(7),F(24)),[F(14),F(14)]);
});
test('both solution paths, negative and fractional terms, forbidden and oversized operations',()=>{
  const e=start(0);
  const shifted=M.move(e,1).after;
  assert.deepEqual(shifted,[F(2),F(0),F(0),F(-6)]);
  const divided=M.step(e,'÷',F(2)).after;
  assert.deepEqual(divided,[F(1),F(5,2),F(0),F(-1,2)]);
  assert.deepEqual(M.move(divided,1).after,M.step(shifted,'÷',F(2)).after);
  assert.deepEqual(M.move(start(1),2).after,[F(2),F(4),F(0),F(10)]);
  assert.deepEqual(M.move(start(2),0).after,[F(0),F(7),F(2),F(2)]);
  assert.equal(M.step(e,'÷',F(0)).issue,'division');
  assert.equal(M.step(e,'×',F(0)).issue,'erased');
  assert.equal(M.step(e,'×',F(300000)).issue,'large');
  for(const value of ['','1/0','−100.001','x','-'])assert.equal(M.input(value),null);
  assert.deepEqual(M.input('−2.5'),F(-5,2));
  assert.deepEqual(M.input('9/2'),F(9,2));
});
test('cross-products preserve a unique solution for signed operands and both variable moves',()=>{
  let checked=0;
  for(let a=-9;a<=9;a++)for(let c=-9;c<=9;c++){
    if(a===c)continue;
    const b=a*3,d=c+1;
    const e=[a,b,c,d].map(n=>F(n));
    for(const action of [...['+','−','×','÷'].map(op=>M.step(e,op,F(-3,2))),M.move(e,0),M.move(e,2)]){
      if(action.issue==='unchanged')continue;
      const [left,right]=M.values(action.after,F(d-b,a-c));
      assert.equal(left[0]*right[1],right[0]*left[1]);checked++;
    }
  }
  assert.ok(checked>1900);
});
test('a tilt is temporary, two gestures count as a single balanced row, different pathways agree',()=>{
  const start=M.scale(),left=M.weigh(start,2,0);
  assert.deepEqual(left.trial,[2,0]);assert.equal(left.history.length,0);
  assert.equal(M.divide(left,2).issue,'unequal');
  const both=M.weigh(left,0,2);
  assert.equal(both.history.length,1);
  assert.equal(M.divide(both,2).total,3);
  assert.equal(M.weigh(M.divide(start,2),1,1).total,3);
  assert.equal(M.divide(M.scale(2,1,3),2).issue,'pieces');
  assert.equal(M.divide(M.scale(3,6,4),3).total,6);
});
test('all 216 initial balances conserve the hidden mass',()=>{
  for(let a=1;a<=4;a++)for(let b=0;b<=8;b++)for(let mass=1;mass<=6;mass++){
    const p=M.scale(a,b,mass),q=M.weigh(p,b,b);
    assert.equal(q.total,a*mass);
    if(a>1)assert.equal(M.divide(q,a).total,mass);
    for(let k=2;k<=4;k++){
      const out=M.divide(p,k);
      if(a%k||b%k)assert.equal(out.issue,'pieces');
      else assert.equal(out.total-out.units,mass*out.bags);
    }
  }
});
