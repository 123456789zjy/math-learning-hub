const test=require('node:test'),assert=require('node:assert/strict');
require('../assets/shared/math-renderer.js');
const G=require('../assets/s1-planar-geometry.js');
require('../assets/shared/number-engine.js');
const {section,centre,construction,intersect,residual,values,position,triangleType,shownRadius,radiusEnd,briefTest,at,twoVertices}=require('../assets/s3-triangle-centres.js');
const [board]=section.modules;
function seed(n){return ()=>((n=(Math.imul(1664525,n)+1013904223)>>>0)/4294967296);}
const rng=seed(602),near=(a,b)=>assert.ok(Math.abs(a-b)<1e-8,a+' differs from '+b);
const point=(p,w)=>{near(p[0],w[0]);near(p[1],w[1]);};
const distance=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
function lineDistance(p,a,b){return Math.abs((b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]))/distance(a,b);}
function average(p){return p.reduce((s,q)=>s.map((x,i)=>x+q[i]/p.length),[0,0]);}
function independent(p){
 const [[x,y],B,C]=p,ab=distance(p[0],B),ac=distance(p[0],C),averageV=average(p);
 const o=[4,(x*x+y*y-8*x)/(2*y)],h=[x,x*(8-x)/y],perimeter=ab+ac+8;
 return {O:o,H:h,G:averageV,I:[(8*x+8*ab)/perimeter,8*y/perimeter]};
}
test('Four centres in 1,204 triangles: independent coordinates, six starting orders, third-line incidence and centre properties',()=>{
 const triangles=Array.from({length:1200},()=>[[rng()*14-3,rng()*7+2],[0,0],[8,0]]);
 triangles.push([[0,6],[0,0],[8,0]],[[2,4],[0,0],[8,0]],[[-2,4],[0,0],[8,0]],[[4,4*Math.sqrt(3)],[0,0],[8,0]]);
 for(const p of triangles){
  const calc=independent(p);
  for(const k of ['G','I','O','H']){
   const ls=p.map((_,i)=>construction(p,k,i));
   for(const [i,j] of [[0,1],[1,0],[0,2],[2,0],[1,2],[2,1]]){
    const x=centre(p,k,[i,j]),third=3-i-j;point(x,calc[k]);near(residual(x,ls[third]),0);
    assert.equal(centre(p,k,[i,i]),null);assert.equal(intersect(ls[i],ls[i]),null);
   }
   assert.ok(briefTest(p,calc[k],{G:'median',I:'edges',H:'altitude',O:'corners'}[k]).meets);
   if(k==='G'||k==='I')assert.equal(position(p,calc[k]),'inside');
  }
  const rs=p.map(q=>distance(q,calc.O)),ins=p.map((_,i)=>lineDistance(calc.I,p[(i+1)%3],p[(i+2)%3]));
  near(rs[0],rs[1]);near(rs[1],rs[2]);near(ins[0],ins[1]);near(ins[1],ins[2]);
  for(const [i,a] of p.entries()){const mid=average([p[(i+1)%3],p[(i+2)%3]]);near(distance(calc.G,a),2*distance(calc.G,mid));}
 }
});
test('acute, right, obtuse, equilateral fixtures, outside access and a deliberately wrong circle',()=>{
 let s=board.initial();const pick=(state,ids)=>ids.reduce((a,i)=>board.act(a,'member',i),state);
 for(const [preset,k,e,loc] of [['acute','O',[4,.5],'inside'],['acute','H',[2,3],'inside'],['acute','G',[10/3,4/3],'inside'],
  ['right','O',[4,3],'boundary'],['right','I',[2,2],'inside'],['right','H',[0,0],'vertex'],['right','G',[8/3,2],'inside'],
  ['obtuse','O',[4,4.5],'outside'],['obtuse','H',[-2,-5],'outside']]){
   s=board.act(board.act(board.initial(),'preset',preset),'family',k);s=board.act(pick(s,[2,0]),'place');const p=at(s),x=centre(p,k,s.picked);
   point(x,e);assert.equal(position(p,x),loc);const [sx,sy]=G.frame(...s.view).point(x);assert.ok(sx>14&&sx<426&&sy>14&&sy<328);
 }
 s=board.act(board.act(board.initial(),'preset','right'),'family','I');s=board.act(pick(s,[1,2]),'place');s=board.act(s,'circle');s=board.act(s,'radius-snap',1);
 const x=centre(at(s),'I'),rv=shownRadius(s,at(s),x);near(rv,Math.sqrt(8));assert.equal(values(at(s),x,'corners').filter(r=>Math.abs(r-rv)<1e-8).length,1);
 s=board.act(s,'goal','edges');assert.ok(s.circle);near(shownRadius(s,at(s),x),rv);s=board.act(s,'radius-snap',0);near(shownRadius(s,at(s),x),2);
 s=board.act(s,'preset','obtuse');const p2=at(s),i2=centre(p2,'I'),end=radiusEnd(s,p2,i2);
 near(end[1],0);near(end[0],i2[0]);
 s=board.act(s,'goal','corners');s=board.act(s,'radius-snap',0);s=board.act(s,'preset','right');point(radiusEnd(s,at(s),centre(at(s),'I')),s.a);
 assert.equal(briefTest(at(s),centre(at(s),'I'),'median').meets,false);
 s=board.act(s,'preset','equilateral');for(const k of ['H','I','O']){point(centre(at(s),k),centre(at(s),'G'));for(const goal of ['corners','edges','median','altitude'])assert.ok(briefTest(at(s),centre(at(s),k),goal).meets);}
});
test('the class constructs two distinct members, with independent check, drags, invalid movement and reset',()=>{
 let s=board.initial();assert.equal(s.placed,false);s=board.act(s,'member',0);s=board.act(s,'member',0);assert.deepEqual(s.picked,[0]);
 assert.equal(board.act(s,'place').placed,false);s=board.act(s,'member',2);assert.deepEqual(s.picked,[0,2]);s=board.act(s,'place');assert.ok(s.placed);
 s=board.act(s,'circle');const q=centre(at(s),'O');let view=G.frame(...s.view);s=board.move(s,'R',view.point(G.add(q,[2.5,0])));near(shownRadius(s,at(s),q),2.5);
 const before=s.a;s=board.move(s,'A',view.point([3,0.5]));point(s.a,before);s=board.move(s,'A',view.point([-2,4]));point(s.a,[-2,4]);
 s=board.act(s,'remove');assert.equal(s.placed,false);assert.equal(s.circle,false);assert.deepEqual(s.picked,[0]);
 assert.equal(triangleType([[0,6],[0,0],[8,0]]).right,1);assert.equal(triangleType([[-2,4],[0,0],[8,0]]).type,'obtuse');
});
test('7,000 fresh questions are solved from visible distances and labels, including vertex order and wrong-family diagnoses',()=>{
 const levels=[['vertex-locus','side-locus'],['split','reverse','right-roles'],['beacon','stage']];
 for(const [level,kinds] of levels.entries())for(const kind of kinds)for(let i=0;i<1000;i++){
  const q=section.generate(rng,level,kind),p=q.prompt[1],n=p.match(/△([A-Z]{3})/)[1],[a,b,c]=n;
  let response;
  if(kind.endsWith('locus'))response=kind==='vertex-locus'?['外心','vertices']:['in-center','三邊'];
  else if(kind==='split'||kind==='reverse'){const length=Number(p.match(/ = (\d+) cm/)[1]);response=kind==='split'?[2*length/3,length/3]:[length/2,length*1.5];}
  else{
    const [u,v]=[...p.matchAll(/= (\d+) m/g)].map(m=>Number(m[1])),w=Math.hypot(u,v);
    if(kind==='right-roles')response=['T',a,w/2];
    if(kind==='beacon'){
      response=['T',w/2,'兩條內角平分線',c+','+b,'垂直距離'];
      for(const pair of [a+','+b,b+','+a,'∠'+a+b+c+' and ∠'+b+a+c]){response[3]=pair;assert.ok(q.grade(response));}
      assert.ok(!q.grade(['T',w/2,'angle bisectors',a+','+a,'perpendicular']));
    }
    if(kind==='stage')response=['內心','perpendicular distance',u*v/(u+v+w)];
  }
  assert.ok(q.grade(response),p+' '+JSON.stringify(response));assert.equal(q.grade('incorrect'),false);assert.ok(q.figure&&q.solution[0]&&q.diagnose(['outside','outside'])[1]);
 }
 assert.ok(!twoVertices('XYZ,ABC','ABC'));
});
