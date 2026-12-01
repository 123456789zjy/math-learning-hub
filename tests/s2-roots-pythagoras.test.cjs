const assert=require('node:assert/strict'),test=require('node:test');
require('../assets/shared/math-renderer');const G=require('../assets/s1-planar-geometry');
const {models,sections}=require('../assets/s2-roots-pythagoras');
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,`${a} ≠ ${b}`);
test('all real preimages and principal root have valid signs and multiplicity',()=>{
  for(let exp=2;exp<=5;exp++)for(let i=-150;i<=150;i++){
    const target=i/4,r=models.roots(target,exp);
    assert.equal(r.length,target===0||exp%2===1?1:target<0?0:2);
    for(const x of r)near(x**exp,target);
  }
});
test('SSS triangles, right-angle converse and exterior squares obey actual geometry',()=>{
  for(let a=1;a<=15;a++)for(let b=1;b<=15;b++)for(let c=1;c<=15;c++){
    const s=models.sidesModel([a,b,c]),sorted=[a,b,c].sort((u,v)=>u-v);
    assert.equal(s.valid,sorted[0]+sorted[1]>sorted[2]);if(!s.valid)continue;
    for(const [i,expected] of [s.c,s.a,s.b].entries())near(G.norm(G.sub(s.p[i],s.p[(i+1)%3])),expected);
    assert.equal(s.residual===0,Math.abs(G.inner(s.p,2).span-90)<1e-8);
    const sq=models.outerSquare(s.p[0],s.p[1]);near(G.inner(sq.slice(0,3),1).span,90);
    near(G.norm(G.sub(sq[1],sq[2])),s.c);
  }
});
test('simplified radicals conserve squares, leaving a square-free radicand',()=>{
  for(let x=1;x<=1600;x++){const [m,n]=models.simplifyRoot(x);assert.equal(m*m*n,x);for(let j=2;j*j<=n;j++)assert.notEqual(n%(j*j),0);}
});
test('all six question families and difficulty levels independently checked for 250 samples each',()=>{
  let z=135;const r=()=>((z=(Math.imul(z,1664525)+1013904223)>>>0)/2**32);
  for(const [sec,section] of sections.entries())for(let l=0;l<3;l++)for(let i=0;i<250;i++){
    const q=section.generate(r,l),d=q.data;let expected;
    if(d.exp){
      const real=d.exp%2||d.target>=0,mag=Math.pow(Math.abs(d.target),1/d.exp);
      if(!real)expected=0;else if(!l)expected=d.target===0||d.exp%2?1:2;
      else expected=(d.exp%2?Math.sign(d.target):l===1?1:-1)*mag;
    }else if(d.kind==='exact'){expected=Math.hypot(...d.legs)/Math.sqrt(13);}
    else if(d.kind==='shared'){expected=d.h*d.h+d.ext*d.ext;}
    else if(d.triple){expected=d.kind==='altitude'?Math.sqrt(d.triple[2]**2-d.triple[0]**2):l?d.triple[1]:d.triple[2];}
    else if(d.rods){const [a,b,c]=d.rods;expected=!l?c:l===1?c*c-a*a-b*b:Math.sqrt(a*a+b*b);}
    else if(d.kind==='bounds'){const x=Math.sqrt(d.n);expected=!l?Number(Number.isInteger(x)):l===1?Math.floor(x):Math.floor(10*x)/10;}
    else if(sec===4)expected=l===1?d.a+d.sign*d.b:d.a;
    near(q.answer,expected);assert(q.grade(String(expected)));assert(!q.grade('bad'));
  }
});
