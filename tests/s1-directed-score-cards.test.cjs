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

const {trial,negativePower}=require('../labs/s1/chapter-02/2.3-directed-multiply-divide/app.js');
test('trial products hit the target without rounding, independently of uniqueness',()=>{
  for(let a=-6;a<=6;a++)for(let n=-36;n<=36;n++)for(let b=1;b<=6;b++){
    const predicted=(a*n)/b;
    for(const d of [-36,-5,0,5,36,Math.trunc(predicted)]){
      if(Math.abs(d)>36)continue;
      const result=trial(a,n,b,d);
      assert.equal(result.unique,a!==0);
      assert.equal(result.hit,d===predicted);
      assert.equal(result.n/result.den,predicted);
    }
  }
});
test('a sign belongs either to every factor or to the power as a whole',()=>{
  for(let a=1;a<=6;a++)for(let e=1;e<=5;e++)for(const inside of [true,false]){
    let acc=inside?1:-1;
    for(let j=0;j<e;j++)acc*=inside?-a:a;
    assert.equal(negativePower(a,e,inside),acc);
  }
});
