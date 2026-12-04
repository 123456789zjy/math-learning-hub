const test=require('node:test'),assert=require('node:assert/strict');
require('../assets/shared/math-renderer');const N=require('../assets/shared/number-engine'), G=require('../assets/s1-planar-geometry');
const {squareLab,ratioLab,sqData,squareScene,ratioData,similarScene,exercise}=require('../assets/s3-trig-reconstruction');
test('Pythagorean square geometry has perpendicular equal edges and positive missing lengths',()=>{
 for(const target of ['a','b','c'])for(let first=1;first<=24;first++)for(let second=1;second<=24;second++){
  if(target!=='c'&&first>=second)continue;
  const s={...squareLab.initial(),target,first,second},d=sqData(s),{squares}=squareScene(s);
  assert.ok(Math.abs(d.len.a**2+d.len.b**2-d.len.c**2)<1e-9);
  for(const [key,vertices] of Object.entries(squares)){
    const deltas=vertices.map((p,i)=>G.sub(vertices[(i+1)%4],p));
    assert.ok(deltas.every((v,i)=>Math.abs(G.norm(v)-d.len[key])<1e-9&&Math.abs(G.dot(v,deltas[(i+1)%4]))<1e-8));
  }
 }
 const s=squareLab.initial();assert.equal(sqData(s).squared,256);
 assert.equal(sqData(squareLab.act(s,'target','c')).squared,145);
 assert.deepEqual(squareLab.act(s,'first',22).first,s.first);
});
test('integer ratio givens make similar triangles at all allowed common scales',()=>{
 for(const fn of ['sin','cos','tan'])for(let n=1;n<=12;n++)for(let d=1;d<=12;d++)for(const k of [.5,1.5,3]){
  if(fn!=='tan'&&n>=d)continue;
  const s={...ratioLab.initial(),fn,n,d,k},g=ratioData(s),{p,v}=similarScene(s);
  const ratio=fn==='sin'?p.P[1]/G.norm(p.P):fn==='cos'?p.F[0]/G.norm(p.P):p.P[1]/p.F[0];
  assert.ok(Math.abs(ratio-n/d)<1e-9);
  assert.ok(Math.abs(G.norm(p.P)-k*Math.sqrt(g.squares.c))<1e-9);
  assert.equal(ratioLab.move(s,'factor',v.point(G.mul(p.P,2/k))).k,2);
 }
});
test('new exact practice is independently reconstructed from visible values',()=>{
 let seed=415;const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
 for(let i=0;i<200;i++)for(let level=0;level<3;level++)for(const alt of [true,false]){
  const q=exercise(rng,level,alt),t=q.prompt[1],nums=Array.from(t.matchAll(/\b\d+/g),m=>Number(m[0]));
  let answer;
  const [a,b]=nums;
  if(level===0){const x=Math.sqrt(b*b-a*a);answer=[String(x),x+'/'+(alt?b:a)];}
  if(level===1){
    const r=b*b-a*a;
    answer=['sqrt('+r+')/'+b,alt?a+'/sqrt('+r+')':'sqrt('+r+')/'+a];
    if(!Number.isInteger(Math.sqrt(r)))assert.equal(q.grade([String(Math.sqrt(r)/b),answer[1]]),false);
  }
  if(level===2){const sum=a*a+b*b;answer=[a*a+'/'+sum,((a*a-b*b)*b)+'/'+(sum*a)];}
  assert.match(q.figure({svg:x=>x}),/<polygon/);assert.ok(q.grade(answer),t+' '+answer);
  assert.equal(q.grade([answer[0],'']),false);
 }
 assert.ok(N.matchesPositiveRoot('2√10/7',N.frac(40,49)));
 assert.ok(N.matchesPositiveRoot('√13/13',N.frac(1,13)));
 assert.equal(N.matchesPositiveRoot('0.2774',N.frac(1,13)),false);
});
