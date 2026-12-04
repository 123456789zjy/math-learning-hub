const test=require('node:test');
const assert=require('node:assert/strict');
for(const file of ['shared/math-renderer','s1-planar-geometry','shared/number-engine','s3-coordinate-tools','s3-coordinate-distance','s4-line-tools','s4-line-relations'])require('../assets/'+file);
const model=require('../assets/s4-line-intersections');
const T=global.S4LineTools,{lab,lines,elimination}=model;
const seed=n=>()=>((n=(Math.imul(n,1664525)+1013904223)>>>0)/2**32);
const ui={t:(_zh,en)=>en,math:x=>x,svg:x=>x,visible:()=>false,button:()=>'',select:()=>'',range:()=>'',reveal:()=>''};
function solve(l,r){
  const [a,b,c]=l,[d,e,f]=r,D=a*e-b*d;
  if(!D)return a*f===d*c&&b*f===e*c?'many':'none';
  return [(b*f-e*c)/D,(c*d-a*f)/D].map(x=>x||0);
}
test('intersections, exact proportionality, singular transitions and unscaled equations',()=>{
  let s=lab.initial();
  assert.deepEqual(elimination(s).map(T.str),['3','0','-6']);
  s=lab.act(s,'mode');assert.equal(T.intersection(...lines(s)).kind,'coincident');
  s=lab.act(s,'d','1');assert.equal(T.intersection(...lines(s)).kind,'parallel');
  s=lab.act(s,'near');assert.deepEqual(T.intersection(...lines(s)).point.map(T.str),['100','-195']);
  s=lab.act(s,'fit');assert.deepEqual(s.fit,['100','-195']);
  s=lab.act(s,'tilt','-2');s=lab.act(s,'mode');s=lab.act(s,'L','x=0');
  s=lab.act(s,'mode');assert.equal(s.error,'link');assert.equal(s.mode,'free');
  s=lab.act(s,'R','2x-2y-2=0');assert.deepEqual(s.R,['2','-2','-2']);
  const unchanged=lab.act(s,'L','0=1');assert.equal(unchanged.error,'line');assert.deepEqual(unchanged.L,s.L);
  for(const x of ['x=2','y=3','x+y=3','x=0'])for(const y of ['x=2','y=0','x+y=3','x=1']){
    const st=lab.act(lab.act(lab.initial(),'L',x),'R',y),[a,b]=lines(st).map(l=>l.map(T.val));
    const h=T.intersection(...lines(st)),z=solve(a,b);
    assert.deepEqual(h.point?h.point.map(T.val):model.count(h),z);
  }
  assert.doesNotMatch(lab.render(lab.initial(),ui),/data-line-evidence="(?:count|solution|row|residual)"/);
});
test('six families × 128 seeded questions solved from visible givens',()=>{
  for(let level=0;level<3;level++)for(let variant=0;variant<2;variant++)for(let i=0;i<128;i++){
    const item=model.practice(seed(i*31337),level,variant),s=item.prompt[1];
    const grab=t=>T.parseLine(t).map(T.val);
    let answer;
    if(!level&&!variant){
      const m=s.match(/solutions do (.*?) and (.*?) have/),a=solve(grab(m[1]),grab(m[2]));
      answer=[Array.isArray(a)?'one':a];
    }else if(!level){
      const m=s.match(/Test Q\(([^,]+), ([^)]+)\) in ① (.*?) and ② (.*?)\./);
      const matches=[grab(m[3]),grab(m[4])].map(([a,b,c])=>a*Number(m[1])+b*Number(m[2])+c===0);
      answer=[matches[0]?(matches[1]?'both':'first'):(matches[1]?'second':'neither')];
    }else if(level===1){
      const m=s.match(/intersection S of (.*?) and (.*?)\./),p=solve(grab(m[1]),grab(m[2]));
      answer=[p.join(',')];
      if(variant){const point=s.match(/and P\(([^,]+), ([^)]+)\)/),dx=Number(point[1])-p[0],dy=Number(point[2])-p[1];answer.push(dy+'*x-('+dx+')*y='+ (dy*p[0]-dx*p[1]));}
    }else{
      const m=s.match(/first line is (.*?) and the second is kx \+ (\d+)y/),[a,b,c]=grab(m[1]),k=Number(m[2])/b;
      answer=[String(k*a)];if(variant)answer.push(String(k*c));
    }
    assert.ok(item.grade(answer),JSON.stringify([s,answer]));assert.ok(!item.grade(answer.map(()=>'')));assert.ok(item.figure(ui));
  }
});
