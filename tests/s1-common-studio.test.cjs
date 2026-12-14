const assert = require('node:assert/strict');
const M = require('../labs/s1/chapter-01/1.3-hcf-lcm/common-model.js');

const start = [12,18,24];
assert.deepEqual(M.division(start,[2,2],false).row,[3,9,6]);
assert.deepEqual(M.division(start,[2,2,3],false).row,[1,3,2]);
assert.equal(M.division(start,[2,2,3],false).left,12);
assert.throws(()=>M.division(start,[2,2,3,3],false));
assert.equal(M.division(start,[3,2,2],false).result,72);
assert.equal(M.division(start,[3,2],true).result,6);
assert(!M.trial([6,9,12],2,true).valid);
assert(!M.trial([6,9,12],1,true).valid);
assert(!M.trial([12,24],4,true).valid);
assert.deepEqual(M.witnesses(start,36,false).map(t=>t.r),[0,0,12]);
assert.deepEqual(M.witnesses(start,72,false).map(t=>t.q),[6,4,3]);
assert.deepEqual(M.witnesses([12,18,30],90,false).map(t=>t.r),[6,0,0]);
assert.deepEqual(M.witnesses([12,18,30],12,true).map(t=>t.r),[0,6,6]);
assert.equal(M.inventory([12,18,30],360,false).find(t=>t.p===2).needed,2);
assert.equal(M.timeline([1,1]).first,1);
assert.equal(M.timeline([7,11]).first,77);
assert.equal(M.timeline([8,12,15]).first,120);

let seed=121314;
const random=max=>1+((seed=Math.imul(seed,1664525)+1013904223>>>0)%max);
for(let i=0;i<1500;i++){
  const ns=Array.from({length:2+i%2},()=>random(100));
  const candidate=random(2000000);
  for(const hcf of [false,true]){
    // Search only multiples of the largest number or factors of the smallest one.
    let expected=hcf?Math.min(...ns):Math.max(...ns);
    while(!ns.every(n=>hcf?n%expected===0:expected%n===0))
      expected+=hcf?-1:Math.max(...ns);
    const factors=M.inventory(ns,candidate,hcf);
    assert.equal(factors.reduce((v,c)=>v*c.p**c.needed,1),expected);
    assert.equal(factors.reduce((v,c)=>v*c.p**c.current,1),candidate);
    for(const direction of [1,-1]){
      let ladder=M.division(ns,[],hcf);
      const path=[];
      while(ladder.next){
        const choices=M.primes.filter(p=>M.trial(ladder.row,p,hcf).valid);
        path.push(direction===1?choices[0]:choices.at(-1));
        ladder=M.division(ns,path,hcf);
        assert(path.length<20);
      }
      assert.equal(ladder.result,expected);
      ladder.row.forEach((v,k)=>{
        const removed=ladder.steps.reduce((m,t)=>m*(t.remainders[k]===0?t.p:1),1);
        assert.equal(removed*v,ns[k]);
      });
    }
    M.witnesses(ns,candidate,hcf).forEach(({a,b,r,q,n})=>{
      assert.equal(a,hcf?n:candidate); assert.equal(a,b*q+r); assert(r>=0&&r<b);
    });
    if(!hcf){
      assert.equal(M.timeline(ns).first,expected);
      assert(M.timeline(ns).end>expected);
    }
  }
}
console.log('1,500 sets × 2 goals × 2 division orders checked against independent enumeration.');
