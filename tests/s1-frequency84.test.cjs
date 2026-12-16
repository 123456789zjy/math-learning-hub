const test=require('node:test');
const assert=require('node:assert/strict');
const {section,initial,act,frequency,selection,recordChange,restore}=
  require('../labs/s1/chapter-08/8.4-organizing-data/frequency.js');
const {build}=require('../labs/s1/chapter-08/8.4-organizing-data/practice.js');
function rng(seed){
  return ()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
}
const counts=(s,full=true)=>frequency(s,full).map(r=>r.count);
const clip=(s,a,b)=>act(act(act(s,'mode','span'),'drop','pin0|row'+a),'drop','pin1|row'+b);
test('S84a–b count identities exactly once, trace the strict and inclusive cases',()=>{
  const start=initial(false);
  assert.deepEqual(counts(start),[1,1,2,1,3,1,1,0,0,0]);
  assert.equal(selection(start),null);
  let s=start;
  for(const i of [1,6,8])s=act(s,'drop','v'+i+'|row4');
  assert.equal(counts(s,false)[4],3);
  assert.equal(recordChange(start,s),true);
  for(const [drop,type] of [['v1|row4','repeat'],['v0|row0','wrong']]){
    const after=act(s,'drop',drop);
    assert.equal(after.message.type,type);
    assert.deepEqual(after.done,s.done);
    assert.equal(recordChange(s,after),false);
  }
  assert.equal(act(s,'drop','v4|row0').done.length,4);
  assert.equal(selection(clip(s,9,3)).total,6);
  assert.equal(selection(clip(s,2,9)).total,8);
  assert.equal(selection(clip(s,0,1)).total,2);
  assert.equal(selection(clip(s,0,2)).total,4);
  assert.equal(selection(clip(s,2,2)).total,2);
  assert.equal(selection(clip(s,7,9)).total,0);
  assert.equal(selection(clip(s,9,0)).total,10);
  let equal=s;
  for(let i=0;i<10;i++)equal=act(act(equal,'idx',i),'value',0);
  assert.equal(counts(equal)[0],10);
  assert.deepEqual(section.modules[0].reset(),start);
});
test('S84c–d boundary crossing, unchanged table counterexample and regrouping',()=>{
  const s=initial(true);
  assert.deepEqual(counts(s),[2,2,3,2,1]);
  const a=act(s,'drop','v7|row0');
  const b=act(a,'value',2);
  assert.equal(b.done.length,0);
  assert.deepEqual(counts(b),[1,3,3,2,1]);
  assert.deepEqual(restore(a,b).done,[7]);
  assert.deepEqual(counts(act(act(a,'idx',2),'value',4.9)),counts(a));
  const selected=clip(a,1,2);
  assert.deepEqual(selection(selected),{a:1,b:2,name:'2.0–5.9',counts:[2,3],total:5});
  const wide=act(selected,'width',50);
  assert.equal(selection(wide),null);
  assert.deepEqual(counts(wide),[6,4]);
  assert.deepEqual(counts(wide,false),[1,0]);
  for(const invalid of [NaN,1.95,-1,'',10])assert.equal(act(a,'value',invalid),a);
  const score=act(a,'dataset','score');
  assert.equal(act(score,'width',5).width,5);
  const changed=act(act(score,'idx',7),'value',20);
  const time=act(changed,'dataset','time');
  assert.deepEqual(time.data,s.data);
  assert.deepEqual(time.done,[7]);
  assert.equal(act(time,'dataset','score').data[7],20);
});
test('S84a–d 1,200 datasets × all applicable widths, direct comparison oracle',()=>{
  const r=rng(84084);
  for(let i=0;i<1200;i++){
    const s=i%3===2?act(initial(true),'dataset','score'):initial(Boolean(i%3));
    const max=s.kind==='hits'?10:100;
    s.data=Array.from({length:10},()=>Math.floor(r()*max));
    s.data[0]=0;s.data[1]=max-1;
    s.done=s.data.flatMap((_,j)=>r()<.5?[j]:[]);
    for(const width of (s.kind==='hits'?[1]:s.kind==='time'?[10,20,25,50]:[5,10,20])){
      const z=act(s,'width',width);
      assert.equal(z.width,width);
      for(const full of [true,false]){
        const raw=z.data.filter((n,j)=>full||z.done.includes(j));
        const expected=[];
        for(let x=0;x<max;x+=width)expected.push(raw.filter(n=>n>=x&&n<x+width).length);
        assert.deepEqual(counts(z,full),expected);
      }
      const a=Math.floor(r()*max/width),b=Math.floor(r()*max/width);
      assert.equal(selection(clip(z,a,b)).total,z.data.filter(v=>v>=Math.min(a,b)*width&&v<(Math.max(a,b)+1)*width).length);
    }
  }
});
test('S84e 300 independent answers per family, invalid and equivalent notation, diagnostics',()=>{
  const r=rng(8442),ui={t:(_,en)=>en,math:s=>s};
  for(const kind of ['one','group','threshold','percentage']){
    for(let i=0;i<300;i++){
      const q=build(r,kind),{d,lo,hi}=q.facts;
      assert.equal(q.facts.kind,kind);
      let n=0;
      for(let j=lo;j<=hi;j++)for(const value of d)if(value===j)++n;
      const pct=kind==='percentage',answer=pct?n*100/d.length:n;
      assert.equal(q.answer,String(answer));
      assert.equal(q.grade(String(answer)),true);
      assert.equal(q.grade(answer*3+'/3'),true);
      assert.equal(q.grade(answer+'%'),pct);
      for(const invalid of ['',answer+1,'0/0','NaN','<script>'])assert.equal(q.grade(invalid),false);
      assert(q.solutionHtml(ui).includes('= '+answer));
      assert(q.diagnose('1000')[1]);
      if(kind==='one')assert.equal(q.diagnose('1000')[1].includes('absent'),answer===0);
      if(pct){
        assert(d.includes(lo)&&d.includes(hi)&&d.includes(hi+1));
        assert(!q.grade(String(n)));
      }else if(kind==='threshold'){
        const cutoff=Number(q.prompt[1].match(/at least (\d+)/)[1]);
        assert.ok(d.includes(cutoff-1)&&d.includes(cutoff)&&d.includes(39));
        assert.equal(d.filter(v=>v>=cutoff).length,answer);
        assert.ok(answer>0&&answer<d.length);
        assert.ok(lo+q.facts.width<=hi);
      }
    }
  }
});
