const test=require('node:test'),assert=require('node:assert/strict');
require('../assets/shared/math-renderer.js');
const G=require('../assets/s1-planar-geometry.js');
require('../assets/shared/number-engine.js');
const {criteria,families,factsPoints,sufficient,familyPoints,familyProperties,exactRoot,sameRelation}=require('../assets/s3-parallelogram-tests.js');
const [m]=criteria.modules,[f]=families.modules;
const minus=(a,b)=>a.map((v,i)=>v-b[i]),distance=(a,b)=>Math.hypot(...minus(a,b));
const det=(a,b)=>a[0]*b[1]-a[1]*b[0],dot=(a,b)=>a[0]*b[0]+a[1]*b[1];
const eq=(a,b)=>Math.abs(a-b)<1e-7,check=(a,b)=>assert.ok(eq(a,b),a+' ≠ '+b);
function geometry(p){
  const edges=p.map((q,i)=>minus(p[(i+1)%4],q)),lens=edges.map(e=>Math.hypot(...e));
  const parallel=[0,1].map(i=>Math.abs(det(edges[i],edges[i+2]))<1e-7),angles=edges.map((e,i)=>Math.acos(-dot(e,edges[(i+3)%4])/(lens[i]*lens[(i+3)%4]))*180/Math.PI);
  const ac=minus(p[2],p[0]),bd=minus(p[3],p[1]),convex=edges.every((e,i)=>det(e,edges[(i+1)%4])>.01);
  return {lens,parallel,angles,convex,ac:Math.hypot(...ac),bd:Math.hypot(...bd),perp:eq(dot(ac,bd),0)};
}
test('five criteria preserve their independent givens and distinguish accidental exact examples from proof',()=>{
 for(const [kind,values,both] of [['bisect',[.32,1,1.35,2,2.35],1],['angles',[.45,1,1.3,2.1],1],['sides',[-18,0,11,20],0],['parallel',[3,5,8,10],8]]){
   let s=m.act(m.initial(),'case',kind);
   for(const val of values){s=m.act(s,'dial',val);const p=factsPoints(s),g=geometry(p);
     assert.ok(g.convex);assert.equal(g.parallel.every(Boolean),val===both);assert.equal(sufficient(s),false);
     if(kind==='sides')check(g.lens[0],g.lens[2]);if(kind==='angles')check(g.angles[0],g.angles[2]);
     if(kind==='bisect'){check(distance(p[0],[0,0]),distance(p[2],[0,0]));check(distance(p[3],[0,0])/distance(p[1],[0,0]),val);}
     if(kind==='parallel')assert.ok(g.parallel[0]);
     const view=G.frame(...s.frame);p.forEach(t=>{const [x,y]=view.point(t);assert.ok(x>20&&x<400&&y>20&&y<280);});
   }
   s=m.act(s,'lock');assert.ok(sufficient(s));assert.ok(geometry(factsPoints(s)).parallel.every(Boolean));assert.equal(m.act(s,'dial',1.2),s);
   s=m.act(s,'lock');assert.ok(!sufficient(s));assert.ok(geometry(factsPoints(s)).parallel.every(Boolean));
 }
 for(const para of [0,1])for(const equal of [0,1])for(const offset of [.4,1,2,3.15]){
   let s=m.act(m.initial(),'case','mixed');
   s=m.act(m.act(m.act(s,'parallelPair',para),'equalPair',equal),'dial',offset);
   const g=geometry(factsPoints(s));assert.ok(g.convex&&g.parallel[para]);check(g.lens[equal],g.lens[equal+2]);
   assert.equal(g.parallel.every(Boolean),equal===para);assert.equal(sufficient(s),equal===para);
 }
});
test('rotations, independent locks and both draggable adjacent endpoints preserve the generated parallelogram',()=>{
 for(const ab of [2,5,6,8])for(const ad of [2,4,5,8])for(const theta of [30,53,90,125,150])for(const tilt of [-35,0,78,143]){
   let s=f.act(f.act(f.act(f.act(f.initial(),'ab',ab),'ad',ad),'theta',theta),'rotate',tilt);
   for(const locks of [[],['equal'],['right'],['equal','right'],['right','equal']]){
     const t=locks.reduce((acc,key)=>f.act(acc,key),s),p=familyPoints(t),g=geometry(p),diag=familyProperties(p);
     assert.ok(g.convex&&g.parallel.every(Boolean));check(g.ac,diag.ac);check(g.bd,diag.bd);assert.equal(g.perp,diag.perp);
     assert.equal(g.perp,locks.includes('equal')||ab===ad);assert.equal(eq(g.ac,g.bd),locks.includes('right')||theta===90);
     assert.equal(diag.bisects,g.perp);
     for(const [i,letter] of [[1,'B'],[3,'D']]){
       const xy=G.frame(...t.frame).point(p[i]),moved=f.move(t,letter,[xy[0]+3,xy[1]-4]),after=geometry(familyPoints(moved));
       assert.ok(after.convex&&after.parallel.every(Boolean));
       if(t.equal)check(after.lens[0],after.lens[1]);if(t.right)check(after.angles[0],90);
     }
   }
 }
 const rectangle=f.act(f.act(f.act(f.initial(),'ab',6),'ad',4),'right'),r=geometry(familyPoints(rectangle));
 check(r.ac,Math.sqrt(52));check(r.bd,r.ac);assert.equal(r.perp,false);
 const rhomb=f.act(f.act(f.act(f.initial(),'ab',5),'theta',Math.atan2(4,3)*180/Math.PI),'equal'),h=geometry(familyPoints(rhomb));
 check(h.ac,Math.sqrt(80));check(h.bd,Math.sqrt(20));assert.ok(h.perp);
});
test('unlocked midpoint drag and both square handles respond to an actual displacement',()=>{
 let s=m.initial(),view=G.frame(...s.frame);
 s=m.move(s,'D',view.point([1,2]));check(s.dial,1);assert.equal(sufficient(s),false);
 for(const letter of ['B','D']){
  const t=f.act(f.act(f.initial(),'equal'),'right'),v=G.frame(...t.frame),p=familyPoints(t)[letter==='B'?1:3];
  const dest=G.rotate(G.mul(p,.9),5),shift=f.move(t,letter,v.point(dest)),pts=familyPoints(shift);
  assert.notEqual(shift,t);check(distance(pts[0],pts[1]),distance(pts[0],pts[3]));check(geometry(pts).angles[0],90);
 }
});
test('exact square lengths accept equivalent surds, while approximations and malformed mathematics fail',()=>{
 for(const value of ['7√2','7 sqrt(2)','sqrt(98)','14/sqrt(2)','(sqrt(196/2))','√2×7','14√2/2','7*sqrt(2) cm'])assert.ok(exactRoot(value,98),value);
 for(const value of ['-7√2','9.899494936612','7√2+','0','-sqrt(98)','1/0','7^^√2','sqrt(98))','√(−98)','7 2'])assert.equal(exactRoot(value,98),false,value);
 assert.ok(sameRelation('RO = OP','PO=OR'));assert.equal(sameRelation('BAD=CDA','BAD=CAD'),false);
});
function random(n){return ()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/4294967296);}
const rng=random(8354);
test('6,000 criteria tasks reconstructed using the names and numbers in the prompt',()=>{
 for(const [level,kinds] of [['midpoint','opposite-sides'],['angles','angles-inverse'],['construct','bisect-counterexample']].entries()){
  for(const kind of kinds)for(let i=0;i<1000;i++){
    const q=criteria.generate(rng,level,kind),t=q.prompt[1],n=t.match(/\b(ABCD|EFGH|PQRS|JKLM)\b/)[1],[a,b,c,d]=n;let values;
    if(kind==='midpoint')values=d+'O=O'+b;
    else if(kind==='opposite-sides')values=c+b+'='+d+a;
    else if(kind.startsWith('angles')){const nums=[...t.matchAll(/= (\d+)°/g)].map(m=>+m[1]);values=kind==='angles-inverse'?[180-nums[0],c,d]:[nums[1]===nums[3]?'Yes':'No',c,nums[1]===nums[3]?d:'none'];}
    else if(kind==='bisect-counterexample'){const h=Number(t.match(/and [A-Z]O = (\d+)/)[1]);values=[h+2,d+'O=O'+b];assert.ok(!q.grade([h,values[1]]));}
    else{
      const width=Number(t.match(/[A-Z]\((\d+),0\), [A-Z]\(x/)[1]);values=[-2,width+2,d+a+' ∥ '+c+b];
      for(const extra of [a+b+'='+d+c,'∠'+a+'=∠'+c,a+'O='+c+'O','∠'+a+'=90°',b+a+'⊥'+d+a])assert.ok(q.grade([1,width-1,extra]),extra);
      assert.ok(!q.grade([0,width,values[2]]));assert.ok(!q.grade([1,width-1,a+d+'='+b+c]));
    }
    assert.ok(q.grade(values),kind+': '+JSON.stringify(values));assert.ok(!q.grade('garbage'));
    assert.ok(q.diagnose('garbage')[1]);assert.ok(q.prompt[0]&&q.solution[0]);
  }
 }
});
test('6,000 family tasks independently solved from public givens',()=>{
 for(const [level,kinds] of [['half-angle','half-diagonal'],['rhombus','trapezium'],['square','rhombus-inverse']].entries()){
  for(const kind of kinds)for(let i=0;i<1000;i++){
    const q=families.generate(rng,level,kind),t=q.prompt[1],n=t.match(/\b(ABCD|EFGH|PQRS|JKLM)\b/)[1],[a,b,c,d]=n;
    const nums=[...t.matchAll(/(\d+)\s*(cm|°)/g)].map(m=>+m[1]);let values;
    if(kind.startsWith('half-'))values=nums[0]/2;
    else if(kind==='square')values=['sqrt('+nums[0]**2+'/2)',nums[0]**2/2];
    else if(kind==='trapezium')values=[nums[0],180-nums[0],180-nums[0],d+a+'='+c+b];
    else if(kind==='rhombus')values=[Math.hypot(nums[0],nums[1])/2,nums[0]*nums[1]/2];
    else{const [side,diag]=nums,other=2*Math.sqrt(side**2-(diag/2)**2);values=[other,diag*other/2];}
    assert.ok(q.grade(values),kind+': '+JSON.stringify(values));assert.ok(!q.grade('garbage'));assert.ok(q.diagnose('garbage')[0]);
  }
 }
});
