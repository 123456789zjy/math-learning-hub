const test=require('node:test');
const assert=require('node:assert/strict');
require('../assets/shared/math-renderer');
require('../assets/s1-planar-geometry');
const {sections}=require('../assets/s2-identities');
const [identity,square,conj]=sections.map(section=>section.modules[0]);

test('identity examples, pinned substitutions, strips and cross-product controls',()=>{
  let s=identity.initial();
  s=identity.act(s,'pin'); s=identity.move(s,'x',[416,180]); assert.equal(s.x,2);
  s=identity.act(s,'m',6);assert.deepEqual(s.pins,[0]);
  let t=square.act(square.initial(),'sign','minus');
  for(const key of ['right','bottom','restore'])t=square.act(t,key);
  assert.equal(t.a*t.a-2*t.a*t.b+t.b*t.b,9);
  t=square.act(t,'bottom');assert.equal(t.restore,false);
  t=square.act(t,'b',12);assert.equal(t.b,t.a);
  let q=conj.initial();
  for(const i of [1,2])q=conj.act(q,'tile',i);
  assert.deepEqual(q.tiles,[1,2]);
  q=conj.act(q,'flip');assert.deepEqual(q.tiles,[]);
});

test('all practice levels independently recover requested coefficients from polynomial evaluations',()=>{
  let seed=39;
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/2**32);
  for(const [section,entry] of sections.entries())for(let level=0;level<3;level++)for(let i=0;i<110;i++){
    const q=entry.generate(random,level),{a,b,c,expr}=q.data;
    let expected;
    if(section===0){
      if(level===0){
        const x=Number(q.prompt[1].match(/x = (−?\d+)/)[1].replace('−','-'));
        const rhs=expr.split('R = ')[1].replaceAll('−','-').replaceAll(' ','');
        const match=rhs.match(/^(-?\d*)x([+-]\d+)?$/);
        const slope=match[1]==='-'?-1:Number(match[1]||1);
        expected=c*(a*x+b)-(slope*x+Number(match[2]||0));
      }else if(level===1)expected=c*(a+b)-c*b;
      else expected=((a+b)*(1+c)-(-a+b)*(-1+c))/2;
    }else if(section===1){
      const f=x=>(level===2?c:1)*(a*x+b)**2;
      expected=level===0?f(0):(f(1)-f(-1))/2;
    }else{
      const k=Math.abs(a),d=Math.abs(b);
      const reversed=expr.includes(' − '+(k===1?'':k)+'x)');
      const other=level===2&&!reversed?d+1:d;
      const f=x=>(k*x+d)*(reversed?d-k*x:k*x-other);
      expected=level===0?f(0):level===2&&!reversed?(f(1)-f(-1))/2:(f(1)+f(-1))/2-f(0);
    }
    assert.equal(q.answer,expected,expr);assert.ok(q.grade(String(expected)));assert.ok(!q.grade(String(expected+1)));
  }
});
test('L dissection preserves edges and area and fills the right-hand extension exactly',()=>{
  const model=require('../assets/s2-identities').models.squareDifference;
  const ar=p=>Math.abs(p.reduce((a,[x,y],i)=>{const [u,v]=p[(i+1)%p.length];return a+x*v-y*u;},0))/2;
  for(let a=1;a<=45;a++)for(let b=0;b<=a;b++){
    for(const t of [0,.2,.55,1]){
      const m=model(a,b,t),d=a-b;
      assert(Math.abs(ar(m.bottom)+ar(m.moving)-(a*a-b*b))<1e-8);
      m.moving.forEach(([x,y],i)=>{const [u,v]=m.moving[(i+1)%4];assert(Math.abs(Math.hypot(u-x,v-y)-(i%2?b:d))<1e-8);});
      if(t===1)assert.deepEqual(m.moving,[[a+b,0],[a+b,d],[a,d],[a,0]]);
    }
  }
});
