const test=require('node:test'),assert=require('node:assert/strict');
require('../assets/shared/math-renderer');require('../assets/shared/number-engine');require('../assets/s1-planar-geometry');
const chapterMock=require('../assets/s3-trig-review');
const ui={svg:b=>b,math:x=>x,t:(z,e)=>e};
test('eight chapter-review transfers solved from their public data, including alternate proofs and counterexamples',()=>{
 let seed=163;const rng=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
 for(let n=0;n<180;n++)for(const [i,{q}] of chapterMock(rng).entries()){
  const text=q.prompt[1],nums=Array.from(text.matchAll(/\b\d+/g),m=>Number(m[0]));let answer;
  if(i===0){const [a,b,c,d]=nums;answer=[a/b>c/d?'X':'Y','2/3','↑'];}
  if(i===1){const [h,adj]=nums,opp=Math.sqrt(h*h-adj*adj);answer=[opp,opp+'/'+h,opp+'/'+adj];}
  if(i===2)answer=[30,nums[0]/2+'√3','√3/3'];
  if(i===3){const [a,b]=nums;answer=[(b*b-a*a)+'/'+(b*b),(b*b-a*a)+'/'+(a*a)];}
  if(i===4)answer=[90-nums[0],'R','I'];
  if(i===5)answer=[0,1,'E','R'];
  if(i===6){
   const [adj,opp,h]=Array.from(text.matchAll(/= (\d+)/g),m=>Number(m[1]));
   assert.ok(q.grade(['A',(adj+opp)+'/'+h]));answer=['X','sqrt(2)'];
  }
  if(i===7){
   const labels=Array.from(q.figure(ui).matchAll(/<li>([^<]+)<\/li>/g),m=>m[1]);
   const order=['positivity','denominator using','numerator by','Cancel'].map(word=>labels.findIndex(text=>text.includes(word))+1);
   answer=[order.join(' ')];
   assert.equal(q.grade([[...order].reverse().join(' ')]),false);
  }
  assert.ok(q.grade(answer),text+' '+answer);assert.ok(!q.grade([...answer.slice(0,-1),'']));
 }
});
