const assert=require('node:assert/strict');
const test=require('node:test');
const M=require('../labs/s1/chapter-04/4.2-applications/receipts.js');

function checkFrame(s){
  const {short,long,total}=M.amounts(s);
  for(const reverse of [false,true]){
    for(const [part,rest] of [['long','short'],['short','long']]){
      for(const slots of [[part,'plus',rest,'total'],['total','minus',part,rest]]){
        assert.ok(M.valid({...s,slots,reverse}));
      }
      assert.ok(!M.valid({...s,slots:[part,'plus',part,'total'],reverse}));
      assert.ok(!M.valid({...s,slots:[part,'minus','total',rest],reverse}));
      assert.ok(!M.valid({...s,slots:[part,'plus','gap','total'],reverse}));
    }
  }
  assert.equal(short+long,total);
}

test('Two choices of x give the same requested length across all 420 pairs',()=>{
  for(const id of ['diff','ratio']){
    const diff=id==='diff';
    for(let n=1;n<=20;n++)for(let k=diff?1:2;k<=(diff?12:10);k++){
      for(const role of ['short','long']){
        const s={...M.fresh(id),role,short:n,qty:n,gap:k,a:k};
        const small=role==='short';
        s.tokens=['x',diff?(small?'plus':'minus'):(small?'times':'divide'),diff?'gap':'rate'];
        checkFrame(s);
        const {total,wanted}=M.amounts(s);
        assert.equal(diff?(total-k)/2:total/(k+1),n);
        assert.equal(total-wanted,n);
        assert.equal(diff?wanted-n:wanted/n,k);
        assert.ok(!M.relation({...s,tokens:['x',small?'minus':'plus',diff?'gap':'rate']}));
      }
    }
  }
  assert.equal(M.amounts(M.fresh('diff-test')).wanted,13);
  assert.equal(M.amounts(M.fresh('ratio-test')).wanted,6);
});

test('Charges including zero change, with swapped sides and removal of either part',()=>{
  for(const id of ['fee','cash','pay']){
    const cash=id==='cash';
    for(let a=2;a<=(cash?8:10);a++)for(let b=cash?0:1;b<=(cash?20:12);b++)for(let qty=1;qty<=(cash?50:20);qty++){
      const s={...M.fresh(id),role:cash?'price':id==='pay'?'hours':'people',tokens:['x','times','rate'],a,b,qty};
      checkFrame(s);
      const {wanted,total}=M.amounts(s);
      assert.equal((total-b)/a,qty);
      assert.equal(total-a*wanted,b);
      assert.ok(!M.relation({...s,tokens:['pooled','times','x']}));
      assert.ok(!M.valid({...s,slots:['long','plus','zero','total']}));
    }
  }
  const fee=M.fresh('fee');
  assert.equal(M.trialCost({...fee,perUnit:true}),7);
  assert.equal(M.trialCost({...fee,trial:2}),9);
  assert.equal(M.trialCost({...fee,trial:2,perUnit:true}),14);
  assert.equal(M.amounts({...fee,qty:-1}).wanted,7.5);
});
