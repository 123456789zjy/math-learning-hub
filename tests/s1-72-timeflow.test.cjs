const test=require('node:test');
const assert=require('node:assert/strict');
const {age,ageSolution,scale,transfer,amounts,solveTransfer}=require('../labs/s1/chapter-07/7.2-applications-of-linear-equations/timeflow.js');
test('7.2h moving a year changes both ages, choosing x never changes the solution',()=>{
  const pair=age.initial();
  for(let t=-8;t<=12;t++){
    const {origin,step}=scale(pair);
    const s=age.move(pair,'time',[origin+t*step]);
    assert.equal(s.time,t);
    assert.equal((s.older+t)-(s.younger+t),18);
    assert(s.younger+t>0);
  }
  const solo=age.act(pair,'scene','solo');
  for(let p=1;p<=8;p++)for(let f=1;f<=20;f++)for(let k=2;k<=5;k++){
    for(const [anchor,year] of [['past',-p],['now',0],['future',f]]){
      const s=age.act({...solo,past:p,future:f,factor:k},'drop','unknown|'+anchor);
      const {present,chosen,d}=ageSolution(s);
      assert.equal(present+f*d,k*(present-p*d));
      assert.equal(chosen-year*d,present);
      assert(present-p*d>0);
    }
  }
  const {origin,step}=scale(solo);
  const changed=age.move(solo,'future',[origin+9*step]);
  const q=ageSolution(changed);
  assert.equal(q.present/q.d,9);
  assert.equal(ageSolution(solo).present/q.d,8);
});
test('7.2i transfers cannot create or lose counters or debit uninvolved boxes',()=>{
  const two=transfer.initial();
  const three=transfer.act(two,'scene','three');
  for(const [s,expected] of [[two,[20,20]],[three,[28,20,14]]]){
    const start={...s,trialB:8};
    const wrong=transfer.act(start,'drop','pack|C');
    assert.equal(wrong.moved,false);
    const moved=transfer.act(start,'drop','pack|B');
    assert.deepEqual(amounts(moved).after,expected);
    const restored=transfer.act(moved,'drop','pack|A');
    assert.deepEqual(amounts(restored),amounts(start));
    const short=amounts({...moved,trialB:1});
    assert.equal(short.enough,false);
    assert.deepEqual(short.before,short.after);
  }
  const total=row=>row.reduce((a,b)=>a+b,0);
  for(let ratio=2;ratio<=7;ratio++)for(let pack=1;pack<=80;pack++)for(let after=1;after<=3;after++){
    for(const scene of ['two','three','money']){
      const s={...three,scene,ratio,pack,after,extra:81-pack,moved:true};
      const {possible,b}=solveTransfer(s);
      if(possible){
        const t=amounts(s,b);
        assert(t.enough);
        assert(Math.abs(total(t.before)-total(t.after))<1e-9);
        if(scene==='three'){
          assert.equal(t.before[2],t.after[2]);
          assert.equal(t.after[0],after*t.after[2]);
        }else assert(Math.abs(t.after[0]-t.after[1])<1e-9);
      }else{
        assert.equal(b,null);
        if(scene!=='money')for(let trial=1;trial<=320;trial++){
          const left=trial*ratio-pack;
          assert.notEqual(left,scene==='three'?(trial+s.extra)*after:trial+pack);
        }
      }
    }
  }
});
