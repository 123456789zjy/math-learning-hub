const test=require('node:test'),assert=require('node:assert/strict');
require('../assets/shared/math-renderer');const G=require('../assets/s1-planar-geometry');require('../assets/shared/number-engine');require('../assets/s3-coordinate-tools');
const mock=require('../assets/s3-coordinate-review');
function readPoints(s){return [...s.matchAll(/\(([-−\d.]+), ([-−\d.]+)\)/g)].map(m=>m.slice(1).map(v=>Number(v.replace('−','-'))));}
function solve(i,msg){
 const pts=readPoints(msg),[a,b,c]=pts;
 if(!i){return [[a[0],b[1]].join(','),Math.round(Math.hypot(a[0]-b[0],a[1]-b[1]))];}
 if(i===1){const ab=G.sub(b,a),bc=G.sub(c,b),ac=G.sub(c,a);return [G.dot(ab,ab)+G.dot(bc,bc),G.dot(ac,ac),Math.abs(G.cross(ab,bc))/2];}
 if(i===2){const d=G.sub(b,a),n=a[1]*d[0]-d[1]*a[0];return [G.cross(d,G.sub(c,a))===0?'Y':'N',(-n)+'/'+d[1],n+'/'+d[0]];}
 if(i===3){const [,v,h]=msg.match(/slope (\d+) ÷ (\d+)/),d=[+v,-h];return [G.add(a,G.mul(d,2)).join(','),(a[1]*v+h*a[0])+'/'+v];}
 if(i===4){const mid=G.midpoint(a,c),d=G.sub(G.add(a,c),b),ab=G.sub(b,a),bc=G.sub(c,b);return [mid.join(','),d.join(','),G.dot(ab,ab)===G.dot(bc,bc)?'S':'R'];}
 if(i===5){const n=a[1],d=-b[1];return [n+'/'+d,[(a[0]*d+b[0]*n)+'/'+(d+n),0].join(',')];}
 if(i===6)return [a.map((x,j)=>(2*x+b[j])+'/3').join(','),a.map((x,j)=>(x+2*b[j])+'/3').join(',')];
 const [,x,y]=msg.match(/x = ([-\d]+) and y = ([-\d]+)/);return [[x,y].join(','),'T','N'];
}
if(require.main===module||process.env.NODE_TEST_CONTEXT)test('8,000 coordinate mock items solved from visible data and alternative constructions',()=>{
 for(let i=1;i<=1000;i++){
  let seed=i*381;const tasks=mock(()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/2**32));
  tasks.forEach(({q},n)=>{const ans=solve(n,q.prompt[1]);assert.ok(q.grade(ans),q.prompt[1]+' '+ans);ans.forEach((_,j)=>{const bad=ans.slice();bad[j]='';assert.equal(q.grade(bad),false);});});
 }
});
module.exports=solve;
