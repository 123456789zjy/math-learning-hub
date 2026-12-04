const test=require('node:test'),assert=require('node:assert/strict');
require('../assets/shared/math-renderer');const G=require('../assets/s1-planar-geometry');require('../assets/shared/number-engine');
const T=require('../assets/s3-coordinate-tools');require('../assets/s3-coordinate-distance');require('../assets/polygon-geometry');
const {lines,quadrilateral,orthocentre,relation,altitudeLine,practice}=require('../assets/s3-coordinate-relations');
test('distinct, perpendicular, coincident, axes and no-line cases and exact alternative coordinate constructions',()=>{
 let s=lines.initial();for(const point of [[2,-1],[-6,-5],[0,-2]])assert.equal(relation(s.A,s.B,s.C,point),'parallel');
 s=lines.act(s,'rule','perpendicular');assert.equal(relation(s.A,s.B,s.C,s.D),'perpendicular');
 for(const [key,kind] of [['axes','perpendicular'],['vertical','parallel'],['same','coincident'],['collapse','undefined']]){
  const q=lines.act(s,'preset',key);assert.equal(relation(q.A,q.B,q.C,q.D),kind);
 }
 assert.equal(T.isSecondPoint('1/3,2/3',[0,0],[1,2]),true);assert.equal(T.isSecondPoint('0,0',[0,0],[1,2]),false);
 assert.equal(T.isSecondPoint('1,2.0000000000000000001',[0,0],[1,2]),false);
});
test('either order of opposite-pair evidence, one broken premise, and the orthocentre of a reconfigured triangle',()=>{
 let s=quadrilateral.initial();for(const e of ['DA','BC'])s=quadrilateral.act(s,'pick',e);s=quadrilateral.act(s,'claim');assert.deepEqual(s.proof,['two']);
 for(const e of ['CD','AB'])s=quadrilateral.act(s,'pick',e);s=quadrilateral.act(s,'claim');assert.deepEqual(new Set(s.proof),new Set(['one','two']));
 s=quadrilateral.act(s,'break-one');assert.equal(relation(s.A,s.B,s.C,s.D),'parallel');assert.notEqual(relation(s.B,s.C,s.A,s.D),'parallel');
 for(const [m,h] of [[orthocentre.initial(),[0,4.5]],[orthocentre.act(orthocentre.initial(),'pose','moved'),[1,3]]]){
  const ls=['O','U','V'].map(k=>altitudeLine(m,k));
  ls.forEach(l=>assert.ok(Math.abs(G.cross(G.sub(h,l.a),l.v))<1e-8));
  assert.deepEqual(G.intersectLines(ls[0],ls[1]),h);
 }
});
function pairs(s){return [...s.matchAll(/\(([-−\d.]+), ([-−\d.]+)\)/g)].map(m=>m.slice(1).map(v=>+v.replace('−','-')));}
test('6,000 visible coordinate prompts give valid alternate, exact constructions and evidence',()=>{
 for(let level=0;level<3;level++)for(let v=0;v<2;v++)for(let i=0;i<1000;i++){
  let seed=i*329+184;const q=practice(()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/2**32),level,v),msg=q.prompt[1],pts=pairs(msg);let r;
  if(level===0&&!v){const [a,b,c]=pts,d=G.sub(b,a);r=[G.add(c,G.mul(d,-2)).join(','),G.add(c,G.mul([-d[1],d[0]],3)).join(',')];}
  else if(level===0){const [p]=pts,d=msg.includes('x =')?[0,1]:[1,0];r=[G.add(p,d).join(','),G.add(p,[-d[1],d[0]]).join(',')];}
  else if(level===1){const [a,b,c]=pts,dy=+msg.match(/D = \(k, ([-−\d]+)\)/)[1].replace('−','-')-c[1],d=G.sub(b,a),vec=v?d:[-d[1],d[0]];r=[vec[1]+'/'+vec[0],c[0]+dy*vec[0]/vec[1]];}
  else if(!v){const [p0,p1,p2]=pts,a=G.sub(p1,p0),b=G.sub(p2,p1),a2=G.dot(a,a),b2=G.dot(b,b);r=[a[1]+'/'+a[0],b[1]+'/'+b[0],a2,b2,G.dot(a,b)!==0?'para':a2===b2?'square':'rect'];}
  else{const [,u,w]=pts,n1=[-u[1],u[0]],n2=[-w[1],w[0]],den=G.cross(n1,n2),t=G.cross(G.sub(u,w),n2);
   const coord=w.map((c,j)=>(c*den+t*n1[j])+'/'+den);
   r=[n1[1]+'/'+n1[0],n2[1]+'/'+n2[0],coord.join(',')];}
  assert.ok(q.grade(r),msg+' '+JSON.stringify(r));
  r.forEach((_,j)=>{const bad=r.slice();bad[j]='?';assert.equal(q.grade(bad),false);});
 }
});
