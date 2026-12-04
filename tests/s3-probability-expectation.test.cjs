const assert=require('node:assert/strict'),test=require('node:test');
require('../assets/shared/math-renderer');require('../assets/shared/number-engine');require('../assets/s1-planar-geometry');
const {batch,wheel,expected,oneBatch,practice}=require('../assets/s3-expectation');
test('each batch produces integer successes, plan edits reset empirical evidence, pins survive',()=>{
 let s={...batch.initial(),seed:537};for(let i=0;i<40;i++)s=oneBatch(s);assert.equal(s.batches,40);assert.equal(s.histogram.reduce((a,x)=>a+x,0),40);
 assert.equal(s.histogram.reduce((a,x,k)=>a+x*k,0),s.successes);
 s=batch.act(s,'pin');s=batch.act(s,'trials',0);assert.equal(s.batches,0);assert.equal(s.pin.batches,40);s=oneBatch(s);assert.equal(s.last,0);
 s=batch.act(s,'trials',7);s.tokens=s.tokens.map(()=>true);s=oneBatch(s);assert.equal(s.last,7);
 const t=wheel.initial();assert.deepEqual(expected(t),[1n,1n]);assert.deepEqual(expected(wheel.act(t,'pay',2)),[0n,1n]);
 assert.deepEqual(wheel.act(wheel.act({...t,edit:1},'scope','all'),'pay',-2).scores,[8,-2,-2,-2,-2,-2]);
 assert.equal(wheel.act(t,'fee','1/3').fee,'1/3');assert.equal(wheel.act(t,'fee','-2').feeError,true);
});
test('6,000 expected counts, multivalued payoffs and fair prices independently recovered from the questions',()=>{
 for(let l=0;l<3;l++)for(let v=0;v<2;v++)for(let seed=0;seed<1000;seed++){
  let s=seed*71;const q=practice(()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/2**32),l,v),m=q.prompt[1],a=m.match(/-?\d+/g).map(Number);let ans;
  if(l===0&&!v){const [x,d,n]=a;ans=[x*n+'/'+d,x*n%d?'N':'Y'];}
  if(l===0&&v){const [d,x,n]=a;ans=[x*n+'/'+d,'R'];}
  if(l===1){const [x,a1,y,a2,z,a3,n]=a,sum=x*a1+y*a2+z*a3,den=x+y+z;ans=[sum+'/'+den,sum*n+'/'+den];}
  if(l===2){const [w,x,l,f,c]=a,den=w+f+1;ans=[(den*c-x+l*f)+'/'+w,c];}
  assert.ok(q.grade(ans),m+' '+ans);ans.forEach((_,j)=>{const bad=ans.slice();bad[j]='';assert.ok(!q.grade(bad));});
 }
});
