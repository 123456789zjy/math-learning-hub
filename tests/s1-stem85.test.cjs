'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {initial,act,check,stem,leaf,stems,ordered,limits,tally,summary,value,section}=require('../labs/s1/chapter-08/8.5-stem-and-leaf/stem.js');
const drop=(s,from,to)=>act(s,'drop',from+'|'+to);
const row=(s,id,key)=>drop(s,'card:'+id,'row:'+key);
test('8.5a keep draft order, take one observation back, edit across rows',()=>{
  const first=initial('single');
  const draft=row(row(first,'a0','a:2'),'a4','a:2');
  assert.deepEqual(check(draft),[['a0','a4']]);
  const swap=drop(draft,'leaf:a4','leaf:a0');
  assert.deepEqual(check(swap),[]);
  assert.deepEqual(draft.placed,['a0','a4']);
  const twins=row(row(swap,'a1','a:3'),'a5','a:3');
  assert.equal(row(twins,'a1','a:3').placed.length,4);
  const back=drop(twins,'leaf:a1','tray');
  assert.deepEqual(back.placed,['a4','a0','a5']);
  assert.deepEqual(twins.placed,['a4','a0','a1','a5']);
  const changed=act(act(twins,'id','a0'),'value',32);
  assert.deepEqual(changed.placed,['a4','a1','a5']);
  assert.deepEqual(ordered(changed,'a').map(id=>value(changed,id)),[24,32,32,32,35,47]);
  assert.equal(act(changed,'value',60),changed);
  assert.equal(act(changed,'value',1.2),changed);
  const shifted=act(changed,'digits',3);
  assert.equal(shifted.limit,135);
  assert.deepEqual(act(shifted,'digits',2).a,changed.a);
  assert.deepEqual(shifted.placed,[]);
});
test('8.5b zero stems, zero leaves, empty rows and crossing 100',()=>{
  const s=initial('read');
  assert.deepEqual(stems(s),[0,1,2,3]);
  assert.equal(stem(6),0);assert.equal(leaf(10),0);
  assert.equal(summary(s).gap,28);
  const hundred=initial('read','hundred');
  const shifted=act(act(hundred,'id','a1'),'value',100);
  assert.deepEqual(stems(shifted),[9,10,11]);
  assert.equal(shifted.a.filter(n=>n===100).length,3);
  assert.equal(act(shifted,'value',89),shifted);
});
test('8.5c move strict threshold over duplicates and include both extremes',()=>{
  const s=initial('read');
  assert.equal(tally(s,'a').count,2);assert.equal(tally(act(s,'op','gt'),'a').count,2);
  assert.equal(tally(drop(s,'limit','boundary:19'),'a').count,4);
  assert.equal(tally(act(s,'limit',0),'a').count,0);
  assert.equal(tally(act(s,'limit',60),'a').count,6);
  assert.equal(tally(initial('read','hundred'),'a').count,4);
});
test('8.5d a correct stem does not excuse the wrong group',()=>{
  const s=initial('pair');
  assert.equal(row(s,'a0','b:2').message,'side');
  assert.equal(row(s,'a0','a:3').message,'stem');
  assert.deepEqual(row(s,'a0','b:2').placed,[]);
  assert.deepEqual(row(s,'a0','both:2').placed,['a0']);
  const valid=row(row(s,'a0','a:2'),'b1','b:2');
  assert.deepEqual(drop(valid,'leaf:a0','leaf:b1').placed,valid.placed);
  assert.equal(summary(s).gap,5);
  assert.equal(summary(act(act(s,'id','b3'),'value',47)).gap,0);
  assert.equal(tally(s,'a').count,2);assert.equal(tally(s,'b').count,4);
  const unequal=act(act(initial('pair','unequal'),'id','a1'),'value',34);
  assert.equal(tally(unequal,'a').count,4);assert.equal(tally(unequal,'b').count,3);
  assert.equal(tally(unequal,'a').total,6);assert.equal(tally(unequal,'b').total,4);
});
test('8.5 deterministic board invariants, 1200 samples, seed 850375',()=>{
  let seed=850375;
  const rnd=n=>((seed=(1664525*seed+1013904223)>>>0)%n);
  for(let i=0;i<1200;i++){
    const mode=['pair','single','read'][i%3];
    let s=section.modules.find(m=>m.initial().mode===mode).initial();
    if(i%2===1)s=mode==='read'?act(s,'sample','hundred'):act(s,'digits',3);
    const [lo,hi]=limits(s);
    for(const side of ['a','b'])for(let j=0;j<s[side].length;j++){
      const n=i%13===0?lo:lo+rnd(hi-lo+1);
      s=act(act(s,'id',side+j),'value',n);
      assert.equal(s[side][j],n);
    }
    const all=s.a.concat(s.b).sort((a,b)=>a-b);
    assert.equal(stems(s).length,Math.trunc(all.at(-1)/10)-Math.trunc(all[0]/10)+1);
    const limit=lo+rnd(hi-lo+2);
    s=act(act(s,'limit',limit),'op',rnd(2)?'lt':'gt');
    for(const side of s.pair?['a','b']:['a']){
      const refs=s[side].slice().sort((a,b)=>a-b);
      const readings=ordered(s,side).map(id=>value(s,id));
      assert.deepEqual(readings,refs);
      assert.equal(tally(s,side).count,refs.reduce((k,v)=>k+Number(s.pair?v>=limit:s.op==='gt'?v>limit:v<limit),0));
      for(const n of readings){
        const text=String(n).padStart(2,'0');
        assert.equal(stem(n),Number(text.slice(0,-1)));
        assert.equal(leaf(n),Number(text.at(-1)));
      }
    }
  }
});
