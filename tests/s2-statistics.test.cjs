const assert=require('node:assert/strict'),test=require('node:test');
require('../assets/shared/math-renderer');require('../assets/s1-planar-geometry');
const {models:{bins,cumulative,readCF,inverseCF},sections}=require('../assets/s2-statistics');
test('class midpoints, half-unit boundaries and conservation across raw observation edits',()=>{
  const m=sections[0].modules[0],s=m.initial();
  assert.deepEqual(bins(s.data,5).map(g=>g.f),[3,3,0,0]);
  assert.deepEqual(bins(m.act(s,'datum',15).data,5).map(g=>g.f),[2,4,0,0]);
  for(const w of [5,10])for(let d=10;d<=29;d++){
    const b=bins([d],w);assert.equal(b.filter(g=>g.f).length,1);
    const g=b.find(g=>g.f);assert(d>g.l&&d<g.r);assert.equal(g.mark,(g.l+g.r)/2);
  }
});
test('linear polygon and monotone interpolated curve recover inverse and plateau',()=>{
  for(const counts of [[2,4,0,2],[0,1,2,0],[4,0,0,0],[3,1,5,2]])for(const smooth of [true,false]){
    const arr=cumulative(counts);assert.deepEqual(arr.map((_,i)=>readCF(counts,10*i,smooth)),arr);
    for(let cf=0;cf<=arr.at(-1);cf+=.125){
      const [l,h]=inverseCF(counts,cf,smooth);
      for(const x of [l,(l+h)/2,h])assert(Math.abs(readCF(counts,x,smooth)-cf)<1e-8);
    }
  }
  assert.deepEqual(inverseCF([2,4,0,2],6,false),[20,30]);
  assert.deepEqual(inverseCF([2,4,0,2],4,false),[15,15]);
});
test('grouped practice answers computed independently for all difficulty levels',()=>{
  let seed=19;const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
  for(const sec of sections)for(let level=0;level<3;level++)for(let j=0;j<300;j++){
    const q=sec.generate(rng,level),{f,i,w,base,kind}=q.data;
    const expected={endpoint:f.reduce((a,b)=>a+b),difference:f[i],inverse:10*i+5,mark:base+i*w+(w-1)/2,count:f[i],missing:f[i]};
    assert.equal(q.answer,expected[kind]);assert(q.grade(String(expected[kind])));assert(!q.grade('-1'));
  }
});

test('saved histogram retains raw values so either common class width can be compared',()=>{
  const model=sections[0].modules[0];
  const frequencies=(values,width)=>bins(values,width).map(group=>group.f);
  const saved=model.act(model.initial(),'reference');
  const within=model.act(saved,'datum',13);
  assert.notDeepEqual(within.data,within.reference);
  assert.deepEqual(frequencies(within.data,5),frequencies(within.reference,5));
  const across=model.act(within,'datum',15);
  assert.deepEqual(frequencies(across.data,5),[2,4,0,0]);
  assert.deepEqual(frequencies(across.reference,5),[3,3,0,0]);
  const regrouped=model.act(across,'width',10);
  assert.deepEqual(frequencies(regrouped.data,10),frequencies(regrouped.reference,10));
  assert.equal(model.act(regrouped,'reference').reference,null);
});
