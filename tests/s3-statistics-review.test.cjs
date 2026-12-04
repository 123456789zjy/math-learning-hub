const assert=require('node:assert/strict');
require('../assets/shared/math-renderer');require('../assets/shared/number-engine');require('../assets/s1-planar-geometry');
require('../assets/s3-statistics-data');
const mock=require('../assets/s3-statistics-review');
const numbers=text=>(text.match(/[-−]?\d+(?:\.\d+)?/g)||[]).map(x=>Number(x.replace('−','-')));
function solve(i,text){
 const a=numbers(text),sum=x=>x.reduce((t,b)=>t+b,0);
 if(i===0){const sorted=a.slice().sort((x,y)=>x-y);return [sum(a)+'/'+a.length,(sorted[2]+sorted[3])/2,sorted[1]];}
 if(i===1){const [n,m,v]=a;return [n*m-(n-1)*v];}
 if(i===2){const [x,y,z,f,g,h]=a;const data=[...Array(f).fill(x),...Array(g).fill(y),...Array(h).fill(z)];return [(data[data.length/2-1]+data[data.length/2])/2,sum(data)+'/'+data.length];}
 if(i===3){const counts=a.slice(6),n=sum(counts),doubleMean=counts.reduce((t,f,k)=>t+f*(a[2*k]+a[2*k+1]),0);return ['ABC'[counts.indexOf(Math.max(...counts))],doubleMean+'/'+(2*n),'Y'];}
 if(i===4){const half=a.at(-1)/2;return [a[2]+(half-a[3])*(a[4]-a[2])/(a[5]-a[3])];}
 if(i===5){const [a0,b0,a1,b1,k]=a;return [(a1+b1-a0-b0)/2,k*(a1-a0)+(b1-b0)];}
 if(i===6){const [s1,s2,s3,w1,w2,m]=a;return [(m*(w1+w2)-s1*w1-s2*w2)+'/'+(s3-m)];}
 const [x,y,z,w,k]=a;return [k*(x+y+z+w)/4,k*(y+z)/2,k*[x,y,z,w].find((n,i,all)=>all.indexOf(n)<i),(x+y+z+w*k)/4];
}
if(require.main===module||process.env.NODE_TEST_CONTEXT)require('node:test')('8,000 unshown statistical review answers calculated independently from visible givens',()=>{
 for(let k=0;k<1000;k++){let seed=k*341;mock(()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/2**32)).forEach(({q},i)=>{
  const a=solve(i,q.prompt[1]);assert.ok(q.grade(a),q.prompt[1]+' '+a);a.forEach((_,j)=>{const bad=a.slice();bad[j]='';assert.equal(q.grade(bad),false);});
 });}
});
module.exports=solve;
