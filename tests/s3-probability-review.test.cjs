const assert=require('node:assert/strict');
require('../assets/shared/math-renderer');require('../assets/shared/number-engine');require('../assets/s1-planar-geometry');
const mock=require('../assets/s3-probability-review');
function solve(i,s){
 const a=s.match(/[-−]?\d+/g).map(x=>Number(x.replace('−','-')));
 if(i===0){const [x,y,z,w]=a,diff=x/(x+y)-z/(z+w);return [Math.abs(diff)<1e-12?'E':diff>0?'A':'B',w];}
 if(i===1){const [lo,hi]=a,set=[2,3,5,7,11,13,17,19].filter(n=>n>=lo&&n<=hi);return [set.reverse().join(','),set.length+'/'+(hi-lo+1)];}
 if(i===2){const [,n,d]=a,all=Array.from({length:n},(_,j)=>j+1);return [all.filter(x=>x%2===0&&x%d===0).length,all.filter(x=>x%2===0||x%d===0).length+'/'+n];}
 if(i===3){const [b,,d,x]=a;return [d-b,(d-b+x)+'/'+(d+x)];}
 if(i===4){const [n,k]=a,counts=Array.from({length:2**n},(_,j)=>j.toString(2).replaceAll('0','').length);return [counts.filter(x=>x===k).length+'/'+counts.length,counts.filter(x=>x>0).length+'/'+counts.length];}
 if(i===5){const pairs=a.flatMap((x,j)=>a.slice(j+1).map(y=>x+y));return [pairs.length,pairs.filter(x=>x%2).length+'/'+pairs.length];}
 if(i===6){const [n,p]=a;return [p*n+'/100',p===100||p===0?'Y':'N'];}
 const [w,h,z,l,f,v]=a;return [(w*h+z*l-f*v)+'/'+(w+z+f)];
}
if(require.main===module||process.env.NODE_TEST_CONTEXT)require('node:test')('8,000 original chapter probability problems independently enumerated from visible mechanisms',()=>{
 for(let k=0;k<1000;k++){let seed=k*417;mock(()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/2**32)).forEach(({q},i)=>{
  const a=solve(i,q.prompt[1]);assert.ok(q.grade(a),q.prompt[1]+' '+a);a.forEach((_,j)=>{const bad=a.slice();bad[j]='';assert.equal(q.grade(bad),false);});
 });}
});
module.exports=solve;
