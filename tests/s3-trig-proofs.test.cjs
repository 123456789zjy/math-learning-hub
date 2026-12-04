const test=require('node:test'),assert=require('node:assert/strict');
require('../assets/shared/math-renderer.js');require('../assets/s1-planar-geometry.js');require('../assets/shared/number-engine.js');
const P=require('../assets/s3-trig-proofs.js'),lab=P.section.modules[0],act=P.operate;
const leftSteps=[['r12','complement'],['r11','quotient'],['r1','product'],['r','combine'],['r1','pyth']];
const rightSteps=[['r1','expandOne'],['r','distribute'],['r1','splitSquare'],['r12','quotient'],['r11','complement']];
const scope=(s,path,rule)=>act(act(act(s,'node',path),'reason',rule),'apply');
function chain(s,side,steps){s=act(s,'side',side);for(const [node,rule] of steps){s=scope(s,node,rule);assert.equal(s.error,'');}return s;}
test('both independent starting directions, alternate initial order, and two advancing sides meeting at a common expression',()=>{
  for(const [name,steps] of [['left',leftSteps],['right',rightSteps],['left',[leftSteps[1],leftSteps[0],...leftSteps.slice(2)]]]){
    const s=chain(lab.initial(),name,steps);assert.ok(P.completed(s));assert.equal(s.history.length,5);assert.equal(s.history.every(x=>x.side===name),true);
  }
  let s=chain(lab.initial(),'left',leftSteps.slice(0,3));s=chain(s,'right',rightSteps.slice(0,2));assert.ok(P.completed(s));
  assert.deepEqual(s.left,['+',['/',['sq','s'],'c'],'c']);s=act(s,'undo-proof');assert.ok(!P.completed(s));assert.equal(s.side,'right');
  s=scope(s,'r','distribute');assert.ok(P.completed(s));
});
test('rejections leave both expressions and every established step intact; a numerical match cannot complete a proof',()=>{
  const s=chain(lab.initial(),'right',rightSteps.slice(0,1));assert.deepEqual(s.right,['/',['+',['sq','s'],['sq','c']],'c']);
  for(const [path,rule,err] of [['r','cancelPart','cancelPart'],['r','divideZero','divideZero'],['r','cancel','scope'],['r','example','example'],['r11','quotient','scope']]){
    const bad=scope(s,path,rule);assert.equal(bad.error,err);assert.deepEqual(bad.history,s.history);assert.deepEqual(bad.right,s.right);assert.ok(!P.completed(bad));
  }
  const initial=lab.initial(),bad=scope(act(initial,'side','left'),'r11','equalTan');assert.equal(bad.error,'equalTan');
  for(const h of [4,3,.5,8])assert.ok(!P.completed(act(act(initial,'claim','tan'),'pose',h)));
  const singular=['-','s','c'];assert.equal(P.positive(singular),false);assert.equal(P.applyRule(['/',singular,singular],'cancel'),null);
});
test('charge every legal rewrite against independent symbolic rational-function identities',()=>{
  const sq=x=>['sq',x],prod=(a,b)=>['*',a,b],plus=(a,b)=>['+',a,b],rat=(a,b)=>['/',a,b];
  const expressions=[...P.walk(P.startLeft),...P.walk(P.startRight)].map(n=>n.e);
  for(let i=0;i<3;i++)for(const kind of P.banks[i])for(let n=2;n<=5;n++)for(const q of [P.design(kind,n)]){
    expressions.push(q.start,q.end,...q.paths.flatMap(p=>p.map(([e])=>e)));
  }
  expressions.push(rat(prod('s','c'),plus('c','s')),rat(plus(sq('c'),sq('s')),'c'),rat('c',rat('s','t')));
  const counts={};
  for(const e of expressions)for(const rule of P.VALID){
    const next=P.applyRule(e,rule);if(!next)continue;
    counts[rule]=(counts[rule]||0)+1;assert.ok(equivalent(e,next),rule+' '+JSON.stringify(e));
  }
  assert.deepEqual(Object.keys(counts).sort(),P.VALID.slice().sort());
});
function trim(p){while(p.length>1&&p.at(-1)===0n)p.pop();return p;}
function plus(a,b,k=1n){return trim(Array.from({length:Math.max(a.length,b.length)},(_,i)=>(a[i]||0n)+k*(b[i]||0n)));}
function times(a,b){
  const p=Array(a.length+b.length-1).fill(0n);a.forEach((x,i)=>b.forEach((y,j)=>p[i+j]+=x*y));return trim(p);
}
// Rational parameter u strictly between 0 and 1 gives every acute angle.
// sin = 2u/(1+u²), cos = (1−u²)/(1+u²). Equality uses polynomial coefficients, no numerical samples.
const A=[0n,2n],B=[1n,0n,-1n],H=[1n,0n,1n],atoms={s:[A,H],c:[B,H],t:[A,B],S:[B,H],C:[A,H],T:[B,A]};
const rationals=new Map();
function rational(e){
  const key=JSON.stringify(e);if(rationals.has(key))return rationals.get(key);
  let answer;
  if(!Array.isArray(e))answer=atoms[e]||[[BigInt(e)],[1n]];
  else{
    const [a,b]=rational(e[1]);
    if(e[0]==='sq')answer=[times(a,a),times(b,b)];
    else{
      const [c,d]=rational(e[2]);
      switch(e[0]){
        case '+':case '-':answer=[plus(times(a,d),times(b,c),e[0]==='+'?1n:-1n),times(b,d)];break;
        case '*':answer=[times(a,c),times(b,d)];break;
        case '/':assert.ok(c.some(x=>x!==0n));answer=[times(a,d),times(b,c)];break;
      }
    }
  }
  rationals.set(key,answer);return answer;
}
function equivalent(e,f){const [a,b]=rational(e),[c,d]=rational(f);return plus(times(a,d),times(b,c),-1n).every(x=>x===0n);}
function seeded(seed){return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);}
const compact=e=>!Array.isArray(e)?e:e[0]==='+'||e[0]==='*'?e[0]+'('+linear(e,e[0]).sort().join(',')+')':e[0]+'('+e.slice(1).map(compact).join(',')+')';
const linear=(e,op)=>Array.isArray(e)&&e[0]===op?[...linear(e[1],op),...linear(e[2],op)]:[compact(e)];
function swaps(e,old,fresh){
  const out=compact(e)===compact(old)?[fresh]:[];
  if(Array.isArray(e))for(let i=1;i<e.length;i++)for(const x of swaps(e[i],old,fresh)){
    const q=e.slice();q[i]=x;out.push(q);
  }
  return out;
}
// Independent solver: search the actual before/after transformations advertised on the cards.
function solve(q){
  const seen=new Set([compact(q.start)]),queue=[[q.start,[]]];
  for(let i=0;i<queue.length;i++){
    const [expr,steps]=queue[i];
    if(compact(expr)===compact(q.end))return steps;
    for(const card of q.cards.filter(c=>c.next))for(const next of swaps(expr,card.source,card.next)){
      const id=compact(next);if(seen.has(id))continue;seen.add(id);queue.push([next,[...steps,card.code]]);
    }
  }
  throw Error('No solution from displayed cards');
}
for(const [level,pool] of P.banks.entries())for(const kind of pool){
  test(kind+' • 1,000 proof sets checked independently using exact polynomial arithmetic and their own displayed rewrites',()=>{
    const rng=seeded(7021);const variants=new Set(),memo=new Map();
    for(let i=0;i<1000;i++){
      const q=P.generate(rng,level,kind,i===0);assert.ok(equivalent(q.start,q.end));
      assert.ok(q.cards.filter(c=>c.next).every(c=>equivalent(c.source,c.next)));
      const id=compact(q.start);
      let order=memo.get(id);
      if(!order){const solution=solve(q);order=solution.map(code=>{const c=q.cards.find(w=>w.code===code);return c.rule+'|'+compact(c.source);});memo.set(id,order);}
      const proof=order.map(k=>q.cards.find(c=>c.rule+'|'+compact(c.source)===k).code).join(' ');
      const submit=p=>q.requiresDomain?[p,'positive']:[p];
      assert.ok(q.grade(submit(proof)),q.prompt[1]+' '+proof);assert.ok(order.length>=3);
      for(const alternative of q.alternatives)assert.ok(q.grade(submit(alternative)));
      if(q.requiresDomain){assert.ok(!q.grade([proof,'sample']));assert.match(q.diagnose([proof,'sample'])[1],/every acute angle/);}
      const partial=q.answer[0].split(' ').slice(0,-1).join(' ');
      assert.ok(!q.grade([partial]));assert.match(q.diagnose([partial])[1],/Valid steps completed/);
      assert.ok(!q.grade([P.text(q.end)]));assert.ok(!q.grade(['0.75']));
      assert.ok(!q.grade([q.cards.find(c=>!c.next).code]));
      variants.add(q.prompt[1]);
    }
    assert.ok(variants.size>=10);
  });
}
