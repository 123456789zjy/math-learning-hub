const assert=require('node:assert/strict');
const A=require('../assets/s1-chapter-13');
const P=require('../assets/s1-chapter-14');
let seed=20481127;
function rng(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32;}
const asNumber=answer=>String(answer).includes('/')?String(answer).split('/').map(Number).reduce((a,b)=>a/b):Number(answer);
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-10,a+' ≠ '+b);

assert.equal(A.decimal('0.00010').first,4);
assert.equal(A.rounded('0.000012345','significant',3),'0.0000123');
assert.equal(A.rounded('75.003','significant',3),'75.0');
assert.equal(A.rounded('9.995','significant',3),'10.0');
assert.equal(A.rounded('99.95','significant',3),'100');
assert.equal(A.rounded('0.009995','significant',3),'0.0100');
assert.equal(A.rounded('1.005','decimal',2),'1.01');
assert.equal(A.rounded('−2.675','decimal',2),'−2.68'.replace('−','-'));
assert.equal(A.rounded('0.000','significant',3),null);
assert.equal(A.rounded('0.000','decimal',3),'0.000');
assert.equal(A.estimate(550,'nearest'),6);
assert.equal(A.estimate(500,'up'),5);
assert.equal(A.estimate(500,'down'),5);
assert.equal(A.estimate(-507,'up'),-5);
assert.equal(A.estimate(-507,'down'),-6);
assert(A.hasPrecision('.750','0.750','significant',3));
assert(!A.hasPrecision('75','75.0','significant',3));
assert(!A.hasPrecision('75.00','75.0','significant',3));
assert(!A.hasPrecision('1.010','1.01','decimal',2));
assert.deepEqual(P.speed(1000,100,'km/h'),[36n,1n]);
assert.deepEqual(P.speed(125,10,'m/min'),[750n,1n]);
assert.equal(P.unitRate(10,0),null);
assert.equal(P.simplify([4,0]),null);
assert.equal(P.scaledLength(4,1,0),null);
assert.deepEqual(P.simplify([15,45,60]),[1,3,4]);
assert.deepEqual(P.join([2,3],[4,5]).ratio,[8,12,15]);
assert.deepEqual(P.join([2,3],[4,5],0).ratio,[12,8,15]);
assert.deepEqual(P.join([2,3],[4,5],2).ratio,[8,15,12]);
assert.equal(P.relation('inverse',0,20),null);
assert.deepEqual(P.relation('direct',0,20),[0n,1n]);
assert.deepEqual(P.percentage('inverse',-20),[25n,1n]);
assert.deepEqual(P.percentage('inverse',60),[-75n,2n]);
assert.equal(P.percentage('inverse',-100),null);

let cases=0;
for(const [section,templates] of A.templates.entries())for(const [type,make] of templates.entries())for(let i=0;i<100;i++){
  const q=make(rng),v=q.values;
  if(section===0&&type<=1){
    // Inputs have three decimal places, so integer thousandths provide an independent oracle.
    const [whole,fraction]=v.source.split('.');
    const source=Number(whole)*1000+Number(fraction);
    assert.equal(q.answer,(Math.floor((source+5)/10)/100).toFixed(2));
    assert(q.grade(q.answer));
    assert(!q.grade(q.answer+'0'));
  }else if(section===0&&type<4){
    assert.equal(q.answer,v.input.length-v.input.search(/[1-9]/));
  }else if(section===0){
    assert.equal(q.answer,'0.'+'0'.repeat(v.zeros-1)+'1'+'0'.repeat(v.precision-1));
    assert(q.grade(q.answer));
    assert(!q.grade(q.answer.slice(0,-1)));
  }else if(type<3){
    const expected=v.values.map(n=>type===0?Math.floor(n/100+0.5):type===1?Math.ceil(n/100):Math.floor(n/100)).reduce((a,b)=>a+b);
    assert.equal(q.answer,expected);
  }else{
    const upper=v.amounts.map(n=>Math.ceil(n/100)).reduce((a,b)=>a+b);
    assert.equal(q.answer,upper<=v.budget?'Can confirm':'Cannot confirm');
  }
  cases++;
}
for(const [section,templates] of P.templates.entries())for(const [type,make] of templates.entries())for(let i=0;i<100;i++){
  const q=make(rng),v=q.values;
  assert(q.grade(q.answer));
  if(section===0){
    const expected=[()=>v.d/v.t,()=>v.speedMps*3600/1000,()=>v.amount+7,()=>v.hk*v.exchange][type]();
    close(asNumber(q.answer),expected);
  }else if(section===1&&type<3){
    const terms=q.answer.split(':').map(Number);
    assert(terms.every(x=>Number.isInteger(x)&&x>0));
    for(let d=2;d<=Math.min(...terms);d++)assert(!terms.every(x=>x%d===0));
    assert.equal(terms[0]*(type===1?v.a+v.b:v.b),terms[1]*v.a);
    if(type===2)assert.equal(terms[1]*v.d,terms[2]*v.c);
    assert(!q.grade(terms.map(t=>2*t).join(':')));
  }else if(section===1){
    const givenParts=[v.a+v.b+v.c,v.a,v.b-v.a][type-3];
    assert.equal(Number(q.answer)*givenParts,v.amount*v.c);
  }else if(section===2){
    if(type===0){
      const [x,y]=q.answer.split(':').map(Number);assert.equal(x,1);assert.equal(y*v.drawn,v.actual*100);
    }else if(type===1)assert.equal(asNumber(q.answer)/v.factor,v.drawn);
    else assert.equal(asNumber(q.answer)/v.cost,(v.a*v.k)*(v.b*v.k));
  }else if(type<2){
    const expected=type===0?v.k*v.newX:v.k/v.newX;
    close(asNumber(q.answer),expected);
  }else{
    const multiplier=1+v.change/100,answer=1+asNumber(q.answer)/100;
    if(v.kind==='direct')close(answer,multiplier);else close(answer*multiplier,1);
  }
  cases++;
}
assert.equal(cases,2600);
for(const chapter of [13,14])for(const section of globalThis.S1Labs[chapter].sections){
  const prompts=Array.from({length:3},(_,level)=>section.generate(()=>.27,level).prompt[1]);
  assert.equal(new Set(prompts).size,3,section.path);
}
console.log('26 templates × 100 seeded cases; precision strings, independent rounding, units, ratios, scale and proportion verified.');
