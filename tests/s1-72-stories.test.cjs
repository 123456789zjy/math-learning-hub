const test = require('node:test');
const assert = require('node:assert/strict');
const series = require('../labs/s1/chapter-07/7.2-applications-of-linear-equations/sequence.js');
const grouping = require('../labs/s1/chapter-07/7.2-applications-of-linear-equations/grouping.js');
const {transfer,amounts} = require('../labs/s1/chapter-07/7.2-applications-of-linear-equations/timeflow.js');

test('7.2a fixed sums, gaps and parity, including negative and impossible targets',()=>{
  for(const n of [2,3])for(const kind of ['odd','even','all'])for(let total=-90;total<=510;total++){
    const start=series.act({...series.initial(),total,n},'series',kind);
    const expected=kind==='all'?1:2;
    const state=series.act(start,'drop','unknown|p'+(n-1));
    assert.equal(state.anchor,n-1);
    assert.equal(state.total,total);
    const {valid,values}=series.sequence(state);
    assert.equal(values.reduce((a,b)=>a+b),n*total);
    assert.deepEqual(series.sequence(start).values,values);
    for(let j=1;j<n;j++)assert.equal(values[j]-values[j-1],n*expected);
    const first=total/n-expected*(n-1)/2;
    assert.equal(valid,Number.isInteger(first)&&(kind==='all'||(kind==='even')===(first%2===0)));
  }
});
test('7.2b either unknown in the two consecutive number comparisons',()=>{
  const ui={t:(_,en)=>en,visible:key=>key==='numbers',button:()=>'',reveal:()=>'',range:()=>'',math:h=>h};
  for(let d=2;d<=40;d++)for(const flip of [true,false])for(const anchor of [0,1]){
    const s={...series.initial(),scene:'change',flip,delta:d,anchor};
    const correct=Array.from({length:81},(_,i)=>i).find(i=>flip?i+1-d===i/2:i+d===2*(i+1));
    const html=series.render(s,ui);
    assert(html.includes('<i>x</i> = '+(correct+anchor)));
    assert(html.includes((flip?'Larger number ':'Smaller number ')+(correct+Number(flip))));
  }
});
test('7.2c trial grouping and perimeter with repeated or reordered rods',()=>{
  for(let trial=-15;trial<=15;trial++)for(let factor=2;factor<=6;factor++)for(let constant=1;constant<=12;constant++){
    const {whole,part,root:[n,d]}=grouping.model({trial,factor,constant,rod:1});
    assert.equal(factor*(constant*d+2*n),-20*d);
    assert.equal(whole-part,2*trial*(factor-1));
  }
  let s=grouping.act(grouping.initial(),'scene','perimeter');
  for(const i of [1,1,2,0])s=grouping.act(s,'drop','rod'+i+'|tray');
  assert.deepEqual(s.order,[1,2,0]);
  for(let rod=1;rod<=15;rod++){
    const m=grouping.model({...s,rod});
    assert.equal(m.total,5*rod+4);
    assert.equal(m.possible,rod>2);
  }
});
test('7.2i reverse trials fix equal final quantities, money accepts individual cents',()=>{
  const inverse=transfer.act(transfer.initial(),'backwards');
  const moved=transfer.act(inverse,'drop','pack|B');
  const early=amounts(moved);
  assert.deepEqual(early.before,[30,6]);
  assert.deepEqual(early.after,[18,18]);
  const match=amounts(transfer.act(moved,'finalTrial',20));
  assert.deepEqual(match.before,[32,8]);
  assert.deepEqual(match.after,[20,20]);
  const money=transfer.act({...transfer.act(moved,'scene','money'),moved:true,ratio:6},'trialB',4.8);
  assert.deepEqual(amounts(money).after,[16.8,16.8]);
  for(let cents=1;cents<30000;cents+=13){
    const state=transfer.act({...money,backwards:true},'finalTrial',12+cents/100);
    const {before,after}=amounts(state);
    assert.equal(before[1],cents/100);
    assert.deepEqual(after,[(1200+cents)/100,(1200+cents)/100]);
  }
});
