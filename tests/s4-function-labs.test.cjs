const test = require('node:test');
const assert = require('node:assert/strict');
for (const dependency of ['shared/math-renderer','shared/number-engine','s1-planar-geometry','s3-coordinate-tools','s3-coordinate-distance','s4-line-tools']) require('../assets/'+dependency);
const T=global.S4LineTools;
const first=require('../assets/s4-function-concepts');
const second=require('../assets/s4-function-notation');
const third=require('../assets/s4-function-graphs');
test('finite relation validates every input and treats identical ordered pairs as one',()=>{
  const b=first.relation;
  let s=b.initial();
  assert.equal(first.result(s,'2'),'one');
  s=b.act(b.act(s,'draft','(2, 4)'),'add');
  assert.equal(s.points.length,3);
  s=b.act(b.act(s,'draft','(2, 3)'),'add');
  assert.equal(first.result(s,'2'),'conflict');
  s=b.act(s,'remove');
  s=b.act(b.act(s,'pick','2'),'remove');
  assert.equal(first.result(s,'2'),'missing');
  assert.equal(first.result(s,'1'),'outside');
  s=b.act(s,'domain','-2,0,1,2');
  assert.equal(first.result(s,'1'),'missing');
});
test('inside and outside polynomial operations agree with independent numerical substitution',()=>{
  for(let a=-2;a<=2;a++) for(let b=-2;b<=2;b++) for(let c=-2;c<=2;c++){
    const f=x=>a*x*x+b*x+c;
    for(const k of [-2,0,1,2]) for(const d of [-1,0,1]) for(const pos of ['in','out']){
      const coeff=second.expansion({a,b,c,k,d},pos).map(T.val);
      for(const t of [-3,-.5,0,1,2])assert.equal(coeff[0]*t*t+coeff[1]*t+coeff[2],pos==='in'?f(k*t+d):k*f(t)+d);
    }
  }
});
test('targets require exact unordered roots, simplify radicals and distinguish nearby rational guesses',()=>{
  assert.ok(second.rootSetOK('2+2sqrt(2),2-2sqrt(2)',['2 − √8','2 + √8']));
  assert.ok(second.rootSetOK('4,0',[0,4]));
  assert.ok(!second.rootSetOK('0,4.000000001',[0,4]));
  assert.ok(!second.rootSetOK('0,0',[0,4]));
  assert.ok(second.rootSetOK('none',[]));
  assert.ok(second.rootSetOK('2+√4',[4]));
});
test('open fencing interval and polynomial family at zero leading coefficient',()=>{
  for(let L=4;L<=20;L+=2)for(let target=0;target<=50;target+=.5){
    const actual=third.depths(L,target);
    assert.equal(actual.length,target<=0||target>L*L/8?0:target===L*L/8?1:2);
    for(const x of actual){assert.ok(x>0&&x<L/2);assert.ok(Math.abs(x*(L-2*x)-target)<1e-9);}
  }
  assert.equal(third.family([0,0,0,0]),'zero');
  assert.equal(third.family([0,0,0,2]),'constant');
  assert.equal(third.family([0,0,2,0]),'linear');
  assert.equal(third.family([0,2,0,0]),'quadratic');
  assert.equal(third.family([2,0,0,0]),'cubic');
  for(const x of [-1,0,1])assert.equal(T.val(third.value([1,0,0,0],x)),x);
  assert.equal(T.str(third.value([1,0,0,0],'1/2')),'1/8');
});
test('all eighteen practice generators emit gradeable variants with a unique displayed solution or explicit set',()=>{
  let seed=893729;
  const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
  for(const lab of [first,second,third])lab.banks.forEach((families,level)=>families.forEach(family=>{
    const prompts=new Set();
    for(let i=0;i<128;i++){
      const q=lab.practice(rng,level,family);
      assert.ok(q.grade(q.answer.map(String)),family+': '+q.answer);
      assert.ok(!q.grade(q.answer.map(()=>'')));
      prompts.add(q.prompt[1]);
    }
    assert.ok(prompts.size>=8,family);
  }));
});
