const test=require('node:test'),assert=require('node:assert/strict');
require('../assets/shared/math-renderer');const G=require('../assets/s1-planar-geometry');require('../assets/shared/number-engine');
const T=require('../assets/s3-coordinate-tools');
require('../assets/s3-coordinate-distance');
const {midpoint,quad,divider,crossing,reflect,practice,view}=require('../assets/s3-division');
test('coordinate parser accepts signed exact fractions; line clipping handles vertical and collapsed lines',()=>{
 assert.deepEqual(T.parsePair('（−1/2， 7）'),[-.5,7]);assert.equal(T.parsePair('1/0,5'),null);
 assert.ok(T.samePair('2/6, -1',[[1,3],-1]));assert.ok(!T.samePair('.33333333, -1',[[1,3],-1]));
 const box={xmin:-2,xmax:2,ymin:-1,ymax:1};
 assert.deepEqual(T.clipLine([0,3],[0,4],box),[[0,-1],[0,1]]);
 assert.deepEqual(T.clipLine([10,0],[10,1],box),null);assert.deepEqual(T.clipLine([1,1],[1,1],box),null);
});
test('midpoint inverse and diagonal reconstruction use the supplied points',()=>{
 let s=midpoint.initial();s=midpoint.act(s,'pin-half');s=midpoint.move(s,'B',view.point([8,5]));assert.deepEqual(G.lerp(s.A,s.B,s.t),[2,3]);
 s=midpoint.act(s,'mode','inverse');assert.deepEqual(s.M,[2,3]);assert.deepEqual(reflect(s.A,s.M),[8,5]);
 s=midpoint.move(s,'B',view.point([8,5]));assert.deepEqual(G.midpoint(s.A,s.B),s.M);
 const q=quad.initial();const d=reflect(q.B,G.midpoint(q.A,q.C));assert.deepEqual(d,[-1,6]);
 assert.deepEqual(G.midpoint(q.B,d),G.midpoint(q.A,q.C));
});
test('divider reversals, trisections, axis crossings, and endpoint cases',()=>{
 let s=divider.act(divider.initial(),'set-ratio'),pt=o=>G.lerp(o.A,o.B,o.t).map(x=>G.round(x,10));
 assert.deepEqual(pt(s),[0,2]);assert.deepEqual(pt(divider.act(s,'reverse','same-rule')),[3,4]);assert.deepEqual(pt(divider.act(s,'reverse','same-point')),[0,2]);
 s=divider.act(s,'vertical');s=divider.act(s,'brief','thirds');s=divider.act(s,'third');assert.deepEqual(pt(s),[2,2]);s=divider.act(s,'stage','Q');s=divider.act(s,'third');assert.deepEqual(G.lerp(s.A,s.B,s.q).map(x=>G.round(x,10)),[2,-3]);
 const cases=[[[2,1],[2,3],'y','none'],[[0,1],[0,3],'y','whole'],[[2,1],[0,0],'y','endpoint'],[[2,1],[2,1],'x','point'],[[-5,-6],[7,3],'x','inside']];
 for(const [a,b,axis,kind] of cases)assert.equal(crossing(a,b,axis).kind,kind);
 assert.deepEqual(crossing([-5,-6],[7,3],'x').point.map(x=>G.round(x,10)),[3,0]);
});
function integerPoint(text){return [...text.matchAll(/\(([-−\d.]+), ([-−\d.]+)\)/g)].map(m=>m.slice(1).map(v=>Number(v.replace('−','-'))));}
const fmt=q=>'('+q.join(',')+')';
const coord=(n,d)=>n+'/'+d;
test('six original division families independently reconstructed from six thousand prompts',()=>{
 for(let l=0;l<3;l++)for(let v=0;v<2;v++)for(let k=0;k<1000;k++){
  let seed=k*391;const q=practice(()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/2**32),l,v),msg=q.prompt[1];
  const [A,B,C]=integerPoint(msg);let ans;
  if(!l&&!v)ans=[fmt(A.map((x,j)=>(x+B[j])/2)),Number(msg.match(/Add (-?\d+)/)[1])/2];
  else if(!l)ans=[fmt(A.map((x,j)=>2*B[j]-x)),B[0]-A[0]];
  else if(l===1&&!v){
   const [,r0,s0]=msg.match(/AP ∶ PB = (\d+) ∶ (\d+)/),r=+r0,s=+s0;
   ans=[r+'/'+(r+s),fmt(A.map((x,j)=>coord(x*r+(B[j]-x)*(r+s),r)))];
  }else if(l===1){
   assert.notEqual((B[0]-A[0])*(C[1]-B[1])-(B[1]-A[1])*(C[0]-B[0]),0);
   ans=[fmt(A.map((x,j)=>(x+C[j])/2)),fmt(A.map((x,j)=>x+C[j]-B[j]))];
  }else if(!v){
   const j=msg.includes('the x-axis')?1:0,r=-A[j],s=B[j],sum=r+s;
   ans=[r+'/'+s,fmt(A.map((x,i)=>coord(s*x+r*B[i],sum))),j?'y':'x'];
  }else ans=[fmt(A.map((x,j)=>coord(x+2*B[j],3))),fmt(A.map((x,j)=>coord(2*x+B[j],3)))];
  assert.ok(q.grade(ans),msg+' '+ans);ans.forEach((_,j)=>{const bad=ans.slice();bad[j]='';assert.ok(!q.grade(bad));});
 }
});
