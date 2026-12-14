const test=require('node:test'),assert=require('node:assert/strict');
const D=require('../labs/s1/chapter-05/5.3-volume-of-prisms/liquid.js');
const M=require('../labs/s1/chapter-05/5.3-volume-of-prisms/model.js');

function area(points){
  // Independent trapezoidal strips to the z=0 axis.
  return Math.abs(points.reduce((a,[x,z],i)=>{
    const [x1,z1]=points[(i+1)%points.length];
    return a+(x1-x)*(z1+z)/2;
  },0));
}
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+' ≠ '+b);
test('P53f · receiver change preserves sent amount, shape swap preserves depth',()=>{
  const ctx=D.init(),read=()=>D.experiment(ctx.m,M);
  D.action(ctx,'pour-half');
  close(read().left,15);close(read().sourceDepth,2.5);close(read().targetDepth,1.5);
  D.change(ctx,'capacity',2);D.action(ctx,'pour-all');
  for(const [A,d,s] of [[10,2,10],[15,2,0],[20,1.5,0]]){
    D.change(ctx,'A',A);
    close(read().targetDepth,d);close(read().overflow,s);close(read().sent,30);
    const before=read().target.length;
    D.action(ctx,'pour-mould');
    assert.notEqual(read().target.length,before);close(area(read().target),A);
    close(read().targetDepth,d);close(read().overflow,s);
  }
  D.change(ctx,'prediction','1.5');D.action(ctx,'predict-transfer');assert.ok(ctx.r.checked);
  D.change(ctx,'depth',2);assert.ok(!ctx.r.checked);
  D.action(ctx,'pour-half');D.change(ctx,'prediction','0.6');
  const saved=structuredClone(ctx);
  D.action(ctx,'pour-reverse');close(area(read().source),9);close(area(read().target),12);
  for(let h=1;h<=12;h++){
    D.change(ctx,'depth',h);
    close(read().initial,9*h);close(read().targetDepth,9*h/12);close(read().overflow,0);
  }
  D.action(ctx,'pour-reverse');assert.deepEqual(ctx,saved);
});
test('P53f · 2,000 transfer and casting positions, seed 145306',()=>{
  const random=M.rng(145306),pick=n=>Math.floor(random()*n);
  for(let i=0;i<2000;i++){
    const m={a:1+pick(8),b:1+pick(8),depth:1+pick(12),A:4+pick(77),
      capacity:2+pick(14),progress:i%7?pick(1001)/10:i%2?0:100,mould:i%2===0};
    const v=D.experiment(m,M),a=area(v.source),b=area(v.target);
    close(a,m.a*m.b);close(b,m.A);
    const held=a*v.sourceDepth,received=b*v.targetDepth;
    close(held+received+v.overflow,m.depth*a);
    close(v.sent,v.initial*m.progress/100);
    close(held,v.left);close(received,v.received);
    close(v.sourceDepth,m.depth*(100-m.progress)/100);
    assert.ok(v.overflow>=0&&v.targetDepth<=m.capacity);
    if(v.overflow>0)close(v.targetDepth,m.capacity);
  }
});
