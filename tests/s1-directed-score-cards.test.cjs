const test=require('node:test');
const assert=require('node:assert/strict');
const {handModel}=require('../labs/s1/chapter-02/2.3-directed-multiply-divide/app.js');
test('every transferred card changes the score by its actual value and direction',()=>{
  for(let a=-6;a<=6;a++)for(let k=-6;k<=6;k++){
    const removed=k<0;
    const initialCount=removed?Math.abs(k)+1:1;
    let expected=initialCount*a;
    const moved=[];
    for(let step=0;step<=Math.abs(k);step++){
      const m=handModel(a,k,moved);
      assert.equal(m.initialScore,initialCount*a);
      assert.equal(m.score,expected);
      assert.equal(m.change,expected-m.initialScore);
      assert.equal(m.hand.length+(removed?0:1),initialCount+(removed?-step:step));
      assert.equal(new Set([...m.hand,...m.reserve]).size,Math.abs(k)+(removed?1:0));
      if(step<Math.abs(k)){moved.push(removed?Math.abs(k)-step:step);expected+=removed?-a:a;}
    }
  }
});
