const test=require('node:test'),assert=require('node:assert/strict');
require('../assets/shared/math-renderer.js');require('../assets/s1-planar-geometry.js');
const L=require('../assets/s3-triangle-lines.js'),[vertex,side]=L.section.modules;
const [median,altitude,bisector,perp]=['median','altitude','angle','perp'];
const dx=(a,b)=>[a[0]-b[0],a[1]-b[1]],len=(a,b)=>Math.hypot(...dx(a,b));
const dot=(a,b)=>a[0]*b[0]+a[1]*b[1],det=(a,b)=>a[0]*b[1]-a[1]*b[0],close=(a,b)=>Math.abs(a-b)<1e-7;
const ui={t:(a,b)=>b,svg:h=>'<svg>'+h+'</svg>',select:()=>'',range:()=>'',button:()=>'',reveal:()=>'',visible:()=>false};
function actual(q,s){
  const i=s.vertex,a=s.p[i],b=s.p[(i+1)%3],c=s.p[(i+2)%3],t=q.anchor,m=close(len(b,t),len(t,c));
  const incident=close(det(dx(a,t),q.dir),0),right=close(dot(dx(c,b),q.dir),0);
  function getAngle(x,y){return Math.atan2(Math.abs(det(x,y)),dot(x,y));}
  const ab=dx(b,a),ac=dx(c,a),at=dx(t,a),half=close(getAngle(ab,at),getAngle(at,ac));
  return [incident&&m&&median,incident&&right&&altitude,incident&&half&&bisector,m&&right&&perp].filter(Boolean);
}
const model=(s)=>L.classify(s.p,s.vertex,L.candidate(s)).modelRoles;
test('13–14–15 exact constructions; exterior altitude, side altitude, 6.5 perpendicular line and all four coincident roles',()=>{
  let s=vertex.initial();
  for(const [kind,x] of [[median,7],[altitude,5],[bisector,6.5]]){
    const v=vertex.act(s,'snap',kind);assert.ok(close(L.candidate(v).anchor[0],x));assert.deepEqual(model(v),[kind]);
  }
  let t=side.act(side.initial(),'snap','right');t=side.act(t,'t',6.5/14);assert.deepEqual(model(t),[]);
  t=side.act(t,'t',.5);assert.deepEqual(model(t),[perp]);
  t=side.act(t,'angle',89.9999);assert.deepEqual(model(t),[]);
  for(const m of [side,vertex]){
    const s=m.act(m.act(m.initial(),'preset','axis'),'snap',m===side?perp:median);
    assert.deepEqual(model(s),[median,altitude,bisector,perp]);
    const newTriangle=m.act(s,'preset','scalene');assert.equal(newTriangle.lock,s.lock);assert.deepEqual(model(newTriangle),[s.lock]);
  }
  s=vertex.act(vertex.act(s,'snap',altitude),'preset','obtuse');
  assert.deepEqual(L.candidate(s).anchor,[-2,0]);assert.deepEqual(model(s),[altitude]);assert.ok(L.classify(s.p,0,L.candidate(s)).external);
  s=vertex.act(s,'preset','right');assert.deepEqual(L.candidate(s).anchor,[0,0]);
  assert.match(vertex.render(s,ui),/B = T/);
});
test('direct drag, independent side anchor and heading, release, other vertices, a rejected degeneracy retains last triangle',()=>{
  const s=vertex.initial(),T=vertex.move(s,'T',L.transform(s).point([7,0]));assert.deepEqual(model(T),[median]);
  let q=vertex.act(T,'snap',altitude);q=vertex.move(q,'A',L.transform(q).point([-2,8]));assert.deepEqual(L.candidate(q).anchor,[-2,0]);
  const bad=vertex.move(q,'A',L.transform(q).point([0,0]));assert.deepEqual(bad.p,q.p);assert.equal(bad.notice,'limit');
  const free=vertex.act(q,'release');assert.equal(free.lock,'');assert.deepEqual(L.candidate(free).anchor,[-2,0]);
  const v=vertex.act(vertex.act(q,'target',altitude),'trial');assert.match(vertex.render(v,ui),/Construction verified/);
  const broken=vertex.act(vertex.act(v,'t',.5),'trial');assert.match(vertex.render(broken,ui),/extension/);
  let t=side.initial();t=side.move(t,'T',L.transform(t).point([7,0]));assert.deepEqual(model(t),[]);
  t=side.move(t,'heading',L.transform(t).point([7,5]));assert.deepEqual(model(t),[perp]);
  for(const i of [1,2]){const newSide=side.act(t,'vertex',i);assert.equal(newSide.vertex,i);assert.notEqual(newSide.member,i);}
});
test('independent angle, incidence, right-angle and midpoint checks across 3,000 displaced triangles and selected sides',()=>{
  let r=seeded(9102);
  for(let j=0;j<3000;j++){
    const sideTool=j%2===0,m=sideTool?side:vertex,i=j%3;
    let s={...m.initial(),vertex:i,member:(i+1)%3,p:[[-4+21*r(),2+12*r()],[0,0],[14,0]],turn:-90+180*r()};
    for(const k of [median,altitude,bisector,perp]){
      const q=L.construction(s.p,i,k);const result=L.classify(s.p,i,q).modelRoles;assert.ok(result.includes(k));assert.deepEqual(result,actual(q,s));
      const v=L.transform({...s,lock:k});for(const point of [...s.p,q.anchor]){
        const [x,y]=v.point(point);assert.ok(x>=18&&x<=402&&y>=18&&y<=296);
        const back=v.world([x,y]);assert.ok(len(back,point)<1e-7);
      }
    }
    const free={...s,t:-.3+1.6*r(),angle:180*r()},q=L.candidate(free);assert.deepEqual(L.classify(s.p,i,q).modelRoles,actual(q,s));
  }
});
function seeded(seed){return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);}
function solve(q){
  const en=q.prompt[1],opt=re=>q.options.find(w=>re.test(w[1]));
  switch(q.family){
    case 'missing':return opt(/right angle/i);
    case 'side-anchor':return opt(/equal length ticks/i);
    case 'marks':return /marked angles/.test(en)?opt(/angle bisector/i):/base segments/.test(en)?opt(/^median$/i):opt(/^altitude$/i);
    case 'coincide':return 'P, A, M, H';
    case 'exterior':{
      const vertices=en.match(/^([A-Z]{3})/)[1],a=vertices[0],nodes=Object.fromEntries([...en.matchAll(/\b([A-Z]) (?:is )?at (-?\d+(?:\.\d+)?)/g)].map(m=>[m[1],Number(m[2])]));
      const foot=Number(en.match(/position (-?\d+)/)[1]),mid=(nodes[vertices[2]]+nodes[vertices[1]])/2;
      const given=v=>Object.keys(nodes).find(k=>nodes[k]===v);
      return [given(foot)+a,given(mid)+a];
    }
    case 'relative':{
      const [_,b,c,len]=en.match(/^([A-Z])([A-Z]) = (\d+)/),a=en.match(/Keep vertex ([A-Z])/)[1];return ['△M'+a+b,'△'+b+c+a,+len/4,3*len/4];
    }
  }
}
for(const [level,kinds] of L.practiceKinds.entries())for(const family of kinds){
  test(family+' • 1,000 variants independently solved from the learner’s prompt and labelled options',()=>{
    const rng=seeded(215);const variants=new Set();
    for(let i=0;i<1000;i++){
      const q=L.generate(rng,level,family,i===0),sol=solve(q);assert.ok(q.grade(sol),q.prompt[1]+' '+JSON.stringify(sol));assert.ok(!q.grade('missing'));
      if(q.options)assert.equal(q.options.filter(o=>q.grade(o)).length,1);
      assert.ok(q.figure(ui).includes('<polygon'));variants.add(q.prompt[1]+q.figure(ui));
    }
    assert.ok(variants.size>30);
  });
}
test('multivalid relative medians and actual misconceptions: direction, incidence, exterior and midpoint',()=>{
  const rng=seeded(1),q=L.generate(rng,2,'relative',true);
  for(const valid of ['BM','MB','ABM','△BMA','A / MB'])for(const invalid of ['BC','CM','MN','NC','ABC'])assert.ok(q.grade([valid,invalid,'4 cm','12']),valid+' '+invalid);
  assert.ok(!q.grade(['BM','MB',4,12]));assert.match(q.diagnose(['BM','MB',4,12])[1],/different base/);
  assert.match(q.diagnose(['BM','BC',8,8])[1],/Halve/);
  const ext=L.generate(rng,1,'exterior',true);
  assert.ok(!ext.grade(['BH','AM']));assert.match(ext.diagnose(['BH','AM'])[1],/vertex A/);
  assert.match(ext.diagnose(['AM','AH'])[1],/extension/);assert.match(ext.diagnose(['AH','AC'])[1],/midpoint/);
  const coincident=L.generate(rng,2,'coincide',true);assert.ok(!coincident.grade('P,M,H'));assert.ok(!coincident.grade('AH,MP'));
  const pb=L.generate(rng,0,'missing',true);assert.match(pb.diagnose(pb.options.find(w=>/passes through/.test(w[1])))[1],/miss the opposite vertex/);
});
