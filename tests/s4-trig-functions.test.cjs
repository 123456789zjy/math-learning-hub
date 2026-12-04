const test=require('node:test'),assert=require('node:assert/strict');
for(const a of ['shared/math-renderer','shared/number-engine','s1-planar-geometry','s3-coordinate-tools','s3-coordinate-distance','s4-line-tools','s4-trig-circle','s4-trig-graphs','s4-trig-functions'])require('../assets/'+a);
const Q=globalThis.S4TrigCircle,H=globalThis.S4TrigGraphs,ch=globalThis.FormLabs.s4[6],deg=Math.PI/180,near=(a,b,err=1e-7)=>assert.ok(Math.abs(a-b)<err,a+' versus '+b);
const ui={t:(z,e)=>e,visible:()=>false,svg:s=>s,math:s=>s,button:()=>'',range:()=>'',select:()=>'',reveal:()=>''};
let seed=1024;const rng=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/2**32);
test('signed rotation, coordinate ratios, and quadrant boundaries',()=>{
 assert.equal(Q.rot.act(Q.rot.initial(),'turn',360).a,392);
 for(const n of [-330,30,390])near(Q.unit(n)[0],Math.sqrt(3)/2);
 for(const [a,z] of [[-90,'−y'],[180,'−x'],[360,'+x'],[-1,'IV']])assert.equal(Q.zone(a),z);
 for(const a of [-270,-90,90,270]){assert.equal(Q.trig('tan',a),null);for(const offset of [-1e-8,1e-8])assert.ok(Number.isFinite(Q.trig('tan',a+offset)));}
 for(const [f,expected] of [['cos','-3/5'],['sin','4/5'],['tan','-4/3']])assert.equal(Q.coord(f,-3,4,ui),expected);
 assert.equal(Q.ratios.act(Q.ratios.initial(),'point','0,0').error,true);
 for(const a of [-810,-360,-179,-90,-12.3,0,67,90,163,390])for(let i=0;i<Q.ops.length;i++){
  const [sign,offset]=Q.ops[i],p=Q.unit(a),actual=Q.unit(sign*a+offset);
  Q.mapped(i).forEach((v,j)=>near((v[0]==='−'?-1:1)*p[v.includes('cos')?0:1],actual[j]));}
});
test('analytic solutions retain exact axes, tangencies, poles and interval inclusivity',()=>{
 assert.deepEqual(H.solve('sin',0,[0,360,true]),[0,180,360]);assert.deepEqual(H.solve('sin',0,[0,360,false]),[0,180]);
 assert.deepEqual(H.solve('sum',1,[0,360,true]),[0,90,360]);assert.deepEqual(H.solve('sum',Math.SQRT2,[0,360,true]),[45]);
 assert.deepEqual(H.solve('cos',1.2,[-180,180,true]),[]);assert.deepEqual(H.solve('tan',1,[0,360,true]),[45,225]);
 for(let i=0;i<1000;i++){
   const f=['sin','cos','tan','sum'][i%4],t=(Math.floor(rng()*57)-28)/23,d=H.domains[Math.floor(rng()*4)],roots=H.solve(f,t,d);
   const val=x=>f==='sum'?Math.cos(x*deg)+Math.sin(x*deg):Math[f](x*deg);
   roots.forEach(x=>{near(val(x),t);assert.ok(x>=d[0]&&x<=d[1]&&(d[2]||x!==d[1]));});
   // Independently count roots on strictly monotone arcs. Tangent poles divide arcs but never solve.
   const cuts=[d[0],d[1]];for(let x=d[0]+1;x<d[1];x++){
     if(f==='sum'?(x-45)%180===0:f==='cos'?x%180===0:(x-90)%180===0)cuts.push(x);}
   cuts.sort((a,b)=>a-b);let count=0;
   const pole=x=>f==='tan'&&(x-90)%180===0;
   cuts.forEach((a,j)=>{if(!pole(a)&&(a<d[1]||d[2])&&Math.abs(val(a)-t)<1e-10)count++;
     if(j){const left=val(cuts[j-1]+1e-6),right=val(a-1e-6);if((t-left)*(t-right)<0&&Math.abs(t-val(cuts[j-1]))>1e-10&&Math.abs(t-val(a))>1e-10)count++;}});
   assert.equal(roots.length,count,JSON.stringify({f,t,d,roots}));
 }
});
test('all teaching modules render in initial and revealed states',()=>{
 for(const s of ch.sections)for(const m of s.modules)for(const vis of [false,true]){
  const html=m.render(m.initial(),{...ui,visible:()=>vis});assert.doesNotMatch(html,/NaN|Infinity|undefined px/);assert.match(html,/<(path|line)/);
 }
});
test('100 seeded items per section and difficulty, displayed answers satisfy marking',()=>{
 for(const s of ch.sections)for(let l=0;l<3;l++)for(let i=0;i<100;i++){
  const q=s.generate(rng,l);if(q.figure)assert.match(q.figure(ui),/<(path|line)/);
  assert.ok(q.grade(q.answer.map(String)),JSON.stringify([s.number,l,q.answer]));assert.ok(!q.grade(q.fields.map(()=>'')));assert.ok(!q.grade(q.fields.map(()=>'hello')));
 }
 assert.equal(ch.chapterMock(rng).length,6);
});
