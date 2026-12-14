const test = require('node:test');
const assert = require('node:assert/strict');
const M = require('../labs/s1/chapter-02/2.2-directed-add-subtract/counters.js');

test('Whole counters agree with a unit walk for every integer pair and both operations', () => {
  for(let a=-6;a<=6;a++)for(let b=-6;b<=6;b++)for(const op of ['+','−']){
    for(const spare of [0,1,3]){
      let s=M.create(2,2*a,op,2*b);
      const needed=op==='−'?Math.max(0,Math.abs(b)-s.tokens.filter(v=>v===Math.sign(b)).length):0;
      for(let i=0;i<needed+spare;i++){
        s=M.move(s,'pair');assert.equal(M.net(s),a);assert.equal(s.steps,0);
      }
      let current=a;
      for(let i=0;i<Math.abs(b);i++){
        const previous=s;
        if(op==='−'){
          assert.equal(M.move(s,'take',s.tokens.indexOf(-Math.sign(b))),'sign');
          s=M.move(s,'take',s.tokens.indexOf(Math.sign(b)));
          current+=b<0?1:-1;
        }else{
          s=M.move(s,'add');current+=b<0?-1:1;
        }
        assert.equal(M.net(s),current);
        assert.equal(s.steps,i+1);assert.equal(previous.steps,i);
      }
      assert.equal(M.end(s),2*current);
      assert.equal(M.move(s,op==='−'?'take':'add',0),'complete');
      while(s.tokens.includes(1)&&s.tokens.includes(-1)){
        s=M.move(s,'cancel',s.tokens.indexOf(-1),s.tokens.indexOf(1));
        assert.equal(M.net(s),current);
      }
      assert.equal(s.tokens.length,Math.abs(current));
    }
  }
});

test('Touching the prediction does not alter the problem or counters, including exact fractions',()=>{
  for(const q of [2,6,10])for(let a=-6*q;a<=6*q;a++)for(let b=-6*q;b<=6*q;b++)for(const op of ['+','−']){
    const s=M.create(q,a,op,b);
    const set=M.relocate(s,'flag',-1);
    assert.deepEqual(set,{...s,flag:-1});
    assert.equal(M.end(set)===a+(op==='−'?-b:b),true);
    assert.deepEqual(M.relocate(set,'b',M.end(set)),set);
    if(a%q||b%q)assert.equal(M.move(set,'pair'),'units');
  }
  assert.equal(M.end(M.create(6,-3,'−',-4)),1);
  assert.equal(M.end(M.create(10,-15,'−',-8)),-7);
});
