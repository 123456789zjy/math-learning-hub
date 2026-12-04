const assert=require('node:assert/strict'),test=require('node:test');
require('../assets/shared/math-renderer');require('../assets/shared/number-engine');require('../assets/s1-planar-geometry');
const {chance,spaceBoard,draw,outcomes,favours,classify,compare,counts,chancePractice,spacePractice}=require('../assets/s3-chance');
test('moving actual identities changes the population without replacement of their labels; draws replace the tile',()=>{
 let s=chance.initial(),a=s.tiles[0];assert.equal(s.tiles.length,16);s=chance.act(s,'drop',a.id+'|B');assert.equal(s.tiles.find(x=>x.id===a.id).bag,'B');assert.equal(s.tiles.length,16);
 s=chance.act(s,'case','empty');assert.equal(classify(counts([])),'empty');assert.deepEqual(draw(s,()=>0),s);
 assert.equal(compare({n:2,stars:1},{n:8,stars:4}),0);assert.equal(compare({n:3,stars:2},{n:8,stars:3}),1);
 s=chance.initial();const d=draw(s,()=>0);assert.equal(d.trials[0].id,'A1');assert.deepEqual(d.tiles,s.tiles);
 s=chance.act(s,'drop','event-A|possible');assert.equal(s.placement.A,'possible');
 let t=spaceBoard.initial();assert.equal(outcomes(t).filter(x=>favours(x,'leaf')).length,3);
 t=spaceBoard.act(t,'symbol','leaf');assert.equal(outcomes(t).filter(x=>favours(x,'leaf')).length,4);
 t=spaceBoard.act(t,'drop','E1|space');t=spaceBoard.act(t,'drop','E1|space');assert.deepEqual(t.space,['E1']);
 t=spaceBoard.act(t,'kind','integers');assert.deepEqual(outcomes(t).filter(x=>favours(x,'prime')).map(o=>o.value),[2,3,5,7]);
});
const nums=text=>(text.match(/-?\d+/g)||[]).map(Number);
function solve(section,l,v,msg){
 let a=nums(msg);
 if(section===1){
  if(!l){const [x,y]=a,n=msg.includes('drawing a star')?x:y;return [n===0?'impossible':n===x+y?'certain':'possible',n];}
  if(l===1){const [s,c,t,d]=a,which=s*d-t*c;return [which>0?'A':which<0?'B':'equal','share'];}
  return [2,a[1]-2];
 }
 if(!l){const [lo,hi]=a,b=Array.from({length:hi-lo+1},(_,i)=>i+lo).filter(n=>msg.includes('every negative')?n<0:n%2===0);return [b.reverse().join(','),b.length+'/'+(hi-lo+1)];}
 if(l===1&&!v){const [,w]=msg.match(/positions in (\w+)/),[,c]=msg.match(/position of (\w)/),ids=[...w].flatMap((v,i)=>v===c?[i+1]:[]);return [ids.join(' '),ids.length+'/'+w.length];}
 if(l===1){const [lo,hi]=a,len=hi-lo+1,ns=Array.from({length:len},(_,i)=>i+lo).filter(n=>[2,3,5,7,11,13,17,19].includes(n));return [ns.join(','),(len-ns.length)+'/'+len];}
 const [n,k]=a,small=n/(k+1),sr=msg.includes('A moon must')?small:k*small;return [sr,n-sr,sr+'/'+n];
}
test('12,000 genuine chance comparisons and exact sample-space constructions scored from visible givens',()=>{
 for(const [i,gen] of [chancePractice,spacePractice].entries())for(let l=0;l<3;l++)for(let v=0;v<2;v++)for(let seed=0;seed<1000;seed++){
  let s=seed*137;const q=gen(()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/2**32),l,v),ans=solve(i+1,l,v,q.prompt[1]);assert.ok(q.grade(ans),q.prompt[1]+' '+ans);
  ans.forEach((_,i)=>{const bad=ans.slice();bad[i]='';assert.ok(!q.grade(bad));});
 }
});
