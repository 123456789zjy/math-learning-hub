const test=require('node:test'),assert=require('node:assert/strict');
for(const a of ['shared/math-renderer','shared/number-engine','s1-planar-geometry','s3-coordinate-tools','s3-coordinate-distance','s4-line-tools','s5-variations','s5-variation-practice'])require('../assets/'+a);
const ch=FormLabs.s5[15],V=S5VariationModel,ui={t:(z,e)=>e,visible:()=>true,svg:s=>s,math:s=>s,button:()=>'',range:()=>'',select:()=>'',reveal:()=>''},near=(a,b)=>assert.ok(Math.abs(a-b)<1e-7);
let seed=1515;const rng=()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/2**32);
test('observations and domain constraints',()=>{
 const d=V.direct.initial();near(V.directValue(d,4)/V.directValue(d,2),4);assert.match(V.direct.render({...d,x:0},ui),/use another observation/);
 for(const m of [V.direct,V.inverse,V.joint,V.partial])assert.doesNotMatch(m.render(m.initial(),ui),/NaN|Infinity/);
 near(V.jointFactor('x2/y',4,4)/V.jointFactor('x2/y',2,2),2);
 assert.equal(V.independent([1,2],[3,1]),true);assert.equal(V.independent([1,2],[2,4]),false);
 assert.match(V.partial.render(V.partial.initial(),ui),/dependent/);assert.match(V.partial.render({...V.partial.initial(),x:3,y:1},ui),/a = 2/);
});
test('180 seeded items per section/level checked using independent observations and scale factors',()=>{
 for(const s of ch.sections)for(let l=0;l<3;l++)for(let i=0;i<180;i++){
  const q=s.generate(rng,l),p=q.params;let ans;
  if('intercept'in p)ans=['no',p.intercept];else if(s.number<=2){const sign=p.inv?-1:1;ans=[l?p.y1*(p.goal/p.s)**(sign*p.p):p.y1/p.s**(sign*p.p)];if(l===2)ans.push(ans[0]/p.y1);}
  else if(s.number===3){ans=[l?p.z1*p.m**p.p*p.my**(p.inv?-1:1):p.z1/p.x**p.p*p.y**(p.inv?1:-1)];if(l===2)ans.push(ans[0]/p.z1);}
  else{const det=p.x1*p.y2-p.x2*p.y1;assert.notEqual(det,0);ans=[(p.first*p.y2-p.second*p.y1)/det,(p.x1*p.second-p.x2*p.first)/det];if(l===2)ans.push(ans[0]*(p.x1+2)+ans[1]*(p.y1+1));}
  assert.ok(q.grade(ans.map(a=>String(typeof a==='number'?Math.round(a*1e8)/1e8:a))),JSON.stringify(q));assert.ok(!q.grade(q.fields.map(()=>'')));
 }
 assert.equal(ch.chapterMock(rng).length,8);
});

test('dragging a displayed rectangle edge retains its true width across both fit regimes',()=>{
 for(const k of [8,24,40])for(let x=1;x<=8;x+=.25){
  const s={...V.inverse.initial(),k,x},screen=55+x*180/Math.max(8,k/x);
  near(V.inverse.move(s,'input',[screen,0]).x,x);
 }
});
