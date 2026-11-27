const {test}=require('node:test');
const assert=require('node:assert/strict');
require('../assets/shared/math-renderer.js');
require('../assets/polygon-geometry.js');
const G=require('../assets/s1-planar-geometry.js');
const C10=require('../assets/s1-chapter-10.js'), C11=require('../assets/s1-chapter-11.js'), C12=require('../assets/s1-chapter-12.js');
const M=require('../assets/shared/review-mock.js');

function seed(initial){
  let s=initial;
  return ()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/2**32);
}
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,`${a} ≠ ${b}`);
const length=(p,q)=>Math.sqrt((p[0]-q[0])**2+(p[1]-q[1])**2);
const cosineAngle=(p,q,r)=>{
  const a=length(p,q),b=length(p,r),c=length(q,r);
  return 180/Math.PI*Math.acos(Math.max(-1,Math.min(1,(a*a+b*b-c*c)/(2*a*b))));
};
const polygonArea=pts=>Math.abs(pts.reduce((n,[x,y],i)=>{
  const [a,b]=pts[(i+1)%pts.length];
  return n+(x-a)*(y+b);
},0))/2;
const pointAnswer=text=>text.replace(/−/g,'-').replace(/[()]/g,'').split(',').map(Number);
function validateGrade(q){
  const alternatives=q.options||[q.answer,'wrong'];
  assert.equal(alternatives.filter(option=>M.grade({source:'upper',q},option)).length,1);
  const figure=typeof q.figure==='function'?q.figure({svg:G.svg,t:(zh,en)=>en}):q.figure;
  assert.ok(figure.startsWith('<svg'));
  assert.doesNotMatch(figure,/NaN|Infinity|undefined/);
  assert.ok(q.prompt.every(Boolean)&&q.solution.every(Boolean));
}
function perType(section,types,check,initial){
  const random=seed(initial), coverage=new Map(types.map(k=>[k,0]));
  for(let attempts=0;[...coverage.values()].some(n=>n<120);attempts++){
    assert.ok(attempts<10000,'insufficient variation');
    const q=section.generate(random,attempts%3);
    const type=check(q);
    validateGrade(q);
    assert.ok(coverage.has(type),type);
    coverage.set(type,coverage.get(type)+1);
  }
  return coverage;
}
test('Coordinate and congruence levels require distinct reasoning',()=>{
  for(let sample=0;sample<100;sample++){
    const drawn=(section,level)=>section.generate(seed(sample*104729+31),level);
    assert.deepEqual([0,1,2].map(level=>drawn(C10.sections[0],level).kind),['quadrant','point','intersection']);
    const [basic,application,challenge]=[0,1,2].map(level=>drawn(C10.sections[1],level));
    assert.ok(basic.case.a>=0&&basic.case.b>=0);
    assert.ok(application.case.a*application.case.b<0);
    assert.equal(challenge.kind,'inverse-distance');
    assert.equal(drawn(C10.sections[2],0).case.kind,'rectangle');
    assert.ok(['trapezium','triangle'].includes(drawn(C10.sections[2],1).case.kind));
    assert.equal(drawn(C10.sections[2],2).case.kind,'L');
    assert.equal(drawn(C10.sections[3],2).kind,'inverse-translation');
    assert.ok(['SSS','SAS'].includes(drawn(C12.sections[1],0).criterion));
    assert.ok(['ASA','AAS','RHS'].includes(drawn(C12.sections[1],1).criterion));
    assert.equal(drawn(C12.sections[1],2).kind,'shared-side-proof');
    assert.equal(drawn(C12.sections[2],0).options.length,2);
    assert.match(drawn(C12.sections[2],1).test,/^measure-/);
    assert.equal(drawn(C12.sections[2],2).options.length,4);
  }
});
test('Coordinate grids, all quadrants and origin, and recover a coordinate using the right axis',()=>{
  const origin=G.frame(320,180,24);
  for(const [p,name] of [[[1,1],'I'],[[-1,1],'II'],[[-1,-1],'III'],[[1,-1],'IV'],[[1,0],'x'],[[0,-1],'y'],[[0,0],'O']]){
    assert.equal(C10.quadrant(p),name);
    const pixel=origin.point(p);
    assert.deepEqual(origin.world(pixel),p);
  }
  assert.equal(length(origin.point([0,0]),origin.point([1,0])),length(origin.point([0,0]),origin.point([0,1])));
  perType(C10.sections[0],['point','quadrant','intersection'],q=>{
    if(q.kind==='quadrant'){
      const [x,y]=q.p, key=x===0?y===0?'Origin':'y-axis':y===0?'x-axis':y>0?x>0?'Quadrant I':'Quadrant II':x<0?'Quadrant III':'Quadrant IV';
      assert.equal(q.answer,key);
      if(x===0&&y===0)assert.ok(q.options.every(option=>!option[1].endsWith('-axis')));
    }else assert.deepEqual(pointAnswer(q.answer),q.p);
    return q.kind;
  },3120);
  perType(C10.sections[1],['horizontal-direct','vertical-direct','horizontal-reverse','vertical-reverse'],q=>{
    if(q.kind==='distance'){
      const s=q.case,[p,r]=C10.distancePoints(s);
      assert.equal(q.answer,length(p,r));
      assert.equal(p[s.mode==='horizontal'?1:0],r[s.mode==='horizontal'?1:0]);
      return s.mode+'-direct';
    }
    const [x,y]=pointAnswer(q.answer);
    assert.equal(length([x,y],q.p),q.amount);
    assert.equal(q.mode==='horizontal'?x-q.p[0]:y-q.p[1],q.amount*q.sign);
    return q.mode+'-reverse';
  },9077);
});

test('Coordinate polygon areas match independent edge integration and reflect/rotate without distortions',()=>{
  perType(C10.sections[2],['rectangle','triangle','trapezium','L'],q=>{
    close(q.answer,polygonArea(q.points));
    return q.case.kind;
  },5831);
  perType(C10.sections[3],['translation','reflection','rotation','inverse-translation'],q=>{
    const actual=pointAnswer(q.answer),s=q.case,p=q.p;
    if(q.kind==='inverse-translation'){
      assert.deepEqual(actual,[p[0]-s.dx,p[1]-s.dy]);
      assert.ok(s.dx!==0&&s.dy!==0);
      assert.match(q.figure,/>A′<\/text>/);
      assert.doesNotMatch(q.figure,/>A<\/text>/);
    }else if(q.kind==='translation'){
      assert.deepEqual([actual[0]-p[0],actual[1]-p[1]],[s.dx,s.dy]);
    }else if(q.kind==='reflection'){
      assert.deepEqual(C10.transformed(actual,s),p);
      const i=s.axis==='vertical'?0:1;
      close((actual[i]+p[i])/2,s.offset);
      close(actual[1-i],p[1-i]);
    }else{
      const steps=s.angle/90, sign=s.clockwise?-1:1;
      let expected=p;
      for(let i=0;i<steps;i++)expected=[-sign*expected[1],sign*expected[0]].map(n=>n||0);
      assert.deepEqual(actual,expected);
      close(length(p,[0,0]),length(actual,[0,0]));
    }
    return q.kind;
  },3206);
  assert.deepEqual(C10.transformed([3,-4],{kind:'rotation',angle:360}),[3,-4]);
  assert.deepEqual(C10.transformed([3,1],{kind:'rotation',angle:90,clockwise:true}),[1,-3]);
  assert.deepEqual(C10.transformed([3,1],{kind:'rotation',angle:90,clockwise:false}),[-1,3]);
});

test('Intersecting rays, alternate angles and the parallel hypothesis hold at geometric directions',()=>{
  const random=seed(30177), ray=()=>Math.floor(random()*360);
  for(let i=0;i<500;i++){
    const a=ray(),b=ray();
    if((a-b)%180===0)continue;
    const parts=C11.crossing(a,b), expected=cosineAngle([0,0],G.direction(parts[0].start),G.direction(b));
    const directionAgree=Math.min(expected,180-expected);
    close(Math.min(parts[0].span,parts[1].span),directionAgree);
    close(parts[0].span+parts[1].span,180);
    close(parts[0].span,parts[2].span);
    close(parts.reduce((n,p)=>n+p.span,0),360);
    if(new Set([a,b,i%360]).size===3)close(C11.sectors([a,b,i%360]).reduce((n,p)=>n+p.span,0),360);
  }
  const p=C11.sections[1].modules[0].initial(), parallel=C11.parallelGeometry(p), skew=C11.parallelGeometry({...p,lock:false,tilt:-14});
  assert.ok(parallel.parallel&&!skew.parallel);
  close(parallel.upper[0].span,parallel.lower[0].span);
  close(parallel.upper[2].span,parallel.lower[0].span);
  close(parallel.upper[2].span+parallel.lower[1].span,180);
  assert.notEqual(skew.upper[0].span,skew.lower[0].span);
  assert.notEqual(skew.upper[2].span+skew.lower[1].span,180);
  assert.equal(C11.angleRelation(parallel,'U2','L0'),'alternate');
  assert.equal(C11.angleRelation(parallel,'U2','L1'),'interior');
  perType(C11.sections[0],['adjacent','opposite','at-point','angle-type','intersection-chain'],q=>{
    if(q.kind==='intersection-chain'){
      const [a,b,c]=q.directions;
      assert.equal(q.a,b-a);
      assert.equal(q.b,c-b);
      const missing=180+a-c;
      assert.equal(q.unknown,missing);
      assert.ok(q.grade(missing+'°，'+missing+'°'));
      assert.equal(q.grade(String(missing)),false);
      return q.kind;
    }
    if(q.kind==='at-point'){
      assert.equal(q.answer+q.angles[0]+q.angles[1],360);
      close(G.turn(q.rays[1]-q.rays[0]),q.angles[0]);
      close(G.turn(q.rays[2]-q.rays[1]),q.angles[1]);
      return q.kind;
    }
    if(q.kind==='angle-type'){
      assert.equal(q.answer,q.value<90?'Acute angle':q.value===90?'Right angle':q.value<180?'Obtuse angle':q.value===180?'Straight angle':'Reflex angle');
      return q.kind;
    }
    assert.equal(q.answer,q.id===2?q.given:180-q.given);
    return q.id===2?'opposite':'adjacent';
  },1743);
});

test('Parallel-lines practice separates position, one-step measurement and a two-step chain',()=>{
  const random=seed(7683),section=C11.sections[1],figUI={svg:G.svg,t:(zh,en)=>en};
  const relation=(upper,lower)=>upper===lower?'corresponding':
    upper>=2&&lower<2?(upper%2===lower%2?'alternate':'interior'):'other';
  const labels={corresponding:'Corresponding angles',alternate:'Alternate angles',interior:'Interior angles on the same side'};
  const practiceKinds=['parallel-position','parallel-measure','parallel-chain'];
  for(let level=0;level<3;level++){
    const count={corresponding:0,alternate:0,interior:0},settings=new Set(),caseGeometry=new Set();
    for(let i=0;i<420;i++){
      const q=section.generate(random,level);
      validateGrade(q);
      assert.equal(q.kind,practiceKinds[level]);
      const [upper,lower]=q.picks.map(key=>Number(key[1])),relationship=relation(upper,lower);
      assert.equal(q.relation,relationship);
      count[relationship]++;
      settings.add(q.case.lock);
      caseGeometry.add(JSON.stringify([q.case.base,q.case.transversal,q.case.tilt]));
      const figure=q.figure(figUI);
      const displayedText=[...figure.matchAll(/<text[^>]*>([^<]*)<\/text>/g)].map(match=>match[1]);
      assert.equal((figure.match(/data-parallel-mark/g)||[]).length,q.case.lock?2:0);
      assert.ok(q.hint.every(Boolean)&&q.feedback.every(Boolean));
      if(level===0){
        assert.deepEqual(displayedText,[]);
        assert.equal(q.answer,labels[relationship]);
        assert.equal(new Set(q.options.flat()).size,6);
        assert.equal(q.options.filter(option=>q.grade(option)).length,1);
        continue;
      }
      const acuteOrObtuse=q.case.transversal-q.case.base;
      const fromUpper=upper%2===0?acuteOrObtuse:180-acuteOrObtuse;
      const fromLower=lower%2===0?acuteOrObtuse:180-acuteOrObtuse;
      assert.equal(fromLower,relationship==='interior'?180-fromUpper:fromUpper);
      if(level===1){
        assert.equal(q.given,fromUpper);
        assert.equal(q.answer,fromLower);
        assert.deepEqual(displayedText,[''+fromUpper+'°','x']);
        assert.ok(q.grade(fromLower+'°'));
      }else{
        assert.equal(q.givenKey[0],'U');
        assert.notEqual(Number(q.givenKey[1])%2,upper%2);
        assert.equal(q.given,180-fromUpper);
        assert.equal(q.intermediate,fromUpper);
        assert.equal(q.x,fromLower);
        assert.deepEqual([...displayedText].sort(),[(180-fromUpper)+'°','x','y'].sort());
        assert.ok(q.grade(fromUpper+'°， '+fromLower+'°'));
        assert.equal(q.grade(String(fromLower)),false,'the intermediate calculation is required');
        assert.equal(q.grade((fromUpper+1)+', '+fromLower),false,'the first angle must be correct');
      }
    }
    assert.ok(Object.values(count).every(amount=>amount>=100),JSON.stringify(count));
    assert.ok(caseGeometry.size>150);
    assert.equal(settings.size,level===0?2:1);
  }
});

test('Triangle prediction, exact arc boundaries and assembly preserve interior measures',()=>{
  perType(C11.sections[2],['triangle','exterior','Acute triangle','Right triangle','Obtuse triangle'],q=>{
    const [a,b,c]=q.points,angles=[cosineAngle(a,b,c),cosineAngle(b,c,a),cosineAngle(c,a,b)];
    close(angles[0],q.a);
    close(angles[1],q.b);
    close(angles.reduce((a,b)=>a+b,0),180);
    let caseType=q.kind;
    if(q.kind==='triangle-kind'){
      const largest=Math.max(...angles);
      const expected=Math.abs(largest-90)<1e-8?'Right triangle':largest<90?'Acute triangle':'Obtuse triangle';
      assert.equal(q.answer,expected);
      caseType=expected;
    }else if(q.kind==='exterior'){
      close(q.interior,angles[2]);
      close(q.outer,180-angles[2]);
      assert.equal(q.grade(String(q.outer)),false);
      assert.equal(q.grade((q.interior+1)+', '+q.outer),false);
      assert.ok(q.grade(q.interior+'°，'+q.outer+'°'));
    }else close(q.answer,angles[2]);
    const original=q.points.map((_,i)=>G.inner(q.points,i));
    for(const [i,part] of original.entries()){
      const [p,u,v]=[q.points[i],q.points[(i+1)%3],q.points[(i+2)%3]];
      const check=[u,v].some(vertex=>G.near(G.turn(part.start-G.bearing(G.sub(vertex,p))),0)||
        G.near(G.turn(part.start-G.bearing(G.sub(vertex,p))),360));
      assert.ok(check,'angle arc must start on a real side');
    }
    for(const frac of [0,.2,.5,1]){
      const pieces=C11.assembly(original,frac);
      pieces.forEach((w,i)=>close(w.span,angles[i]));
      if(frac===1)pieces.forEach((w,i)=>{
        assert.deepEqual(w.p,[0,-2.98]);
        if(i)close(G.turn(pieces[i-1].start+pieces[i-1].span),G.turn(w.start));
      });
    }
    for(const shape of [q.points,q.points.map(([x,y])=>[x,-y])]){
      const pa=C11.parallelAtApex(shape);
      close(pa.reduce((sum,x)=>sum+x.span,0),180);
    }
    return caseType;
  },1904);
});

test('Congruence constructions use independently checked side/angle relationships and rigid motions',()=>{
  perType(C12.sections[1],['SSS','SAS','ASA','AAS','RHS','shared-SSS','shared-SAS'],q=>{
    if(q.kind==='shared-side-proof'){
      const {width,height,depth}=q.case;
      const A=[0,height],B=[-width,.15],D=[width,.15],C=[0,-depth];
      close(length(A,B),length(A,D));
      if(q.criterion==='SSS')close(length(B,C),length(D,C));
      else close(cosineAngle(B,A,C),cosineAngle(D,A,C));
      assert.match(q.figure,/data-congruence-givens/);
      assert.match(q.solution[1],/AC is a common side/);
      return 'shared-'+q.criterion;
    }
    const [a,b,c]=q.points, s=q.case;
    assert.ok(polygonArea(q.points)>0);
    if(q.criterion==='SSS'||q.criterion==='SAS'||q.criterion==='ASA'||q.criterion==='RHS')close(length(a,b),s.ab);
    if(q.criterion==='SSS'||q.criterion==='SAS'||q.criterion==='AAS')close(length(a,c),s.ac);
    if(q.criterion==='SSS'||q.criterion==='RHS')close(length(b,c),s.bc);
    if(['SAS','ASA','AAS'].includes(q.criterion))close(cosineAngle(a,b,c),s.alpha);
    if(['ASA','AAS'].includes(q.criterion))close(cosineAngle(b,a,c),s.beta);
    if(q.criterion==='RHS')close(cosineAngle(a,b,c),90);
    const posed=C12.rigid(q.points,{x:2.3,y:-4.6,angle:s.angle,flip:true});
    q.points.forEach((p,i)=>q.points.forEach((r,j)=>close(length(p,r),length(posed[i],posed[j]))));
    close(cosineAngle(posed[0],posed[1],posed[2]),cosineAngle(a,b,c));
    return q.criterion;
  },77101);
  const p={ab:5,ac:3,bc:3,alpha:30,beta:60};
  const [one,two]=C12.construction('SSA',p);
  assert.ok(one&&two);
  close(length(one[1],one[2]),3);
  close(length(two[1],two[2]),3);
  close(cosineAngle(one[0],one[1],one[2]),30);
  close(cosineAngle(two[0],two[1],two[2]),30);
  assert.ok(!C12.simpleCongruence(one,two));
  assert.equal(C12.construction('SSA',{...p,alpha:31,bc:2}).length,0);
  assert.equal(C12.construction('SSA',{...p,bc:5,alpha:65}).length,1);
  assert.equal(C12.construction('SSS',{...p,ab:6}).length,0);
  assert.equal(C12.construction('RHS',{...p,bc:5}).length,0);
  assert.equal(C12.construction('ASA',{...p,beta:155}).length,0);
  assert.equal(C12.construction('SAS',{...p,alpha:0}).length,0);
  const [sm]=C12.construction('AAA',p),[big]=C12.construction('AAA',{...p,ab:8});
  assert.ok(!C12.simpleCongruence(sm,big));
  close(cosineAngle(...sm),cosineAngle(...big));
});

test('Congruence correspondence order and equal area/perimeter counterexamples',()=>{
  perType(C12.sections[0],['vertex','side','angle','side-length','angle-measure'],q=>{
    const n=q.index;
    if(q.subtype==='side-length'){
      close(q.answer,length(q.points[0],q.points[1]));
      return q.subtype;
    }
    if(q.subtype==='angle-measure'){
      close(q.answer,cosineAngle(q.points[n],q.points[(n+1)%3],q.points[(n+2)%3]));
      return q.subtype;
    }
    const expected=q.subtype==='side'?q.order[n]+q.order[(n+1)%3]:q.subtype==='angle'?'∠'+q.order[n]:q.order[n];
    assert.equal(q.answer,expected);
    return q.subtype;
  },1892);
  perType(C12.sections[2],['same','area','perimeter','measure-angle','measure-side'],q=>{
    if(q.test.startsWith('measure-')){
      const p=q.points[0], i=q.pick;
      const a=p[i], b=p[(i+1)%p.length],c=p[(i+p.length-1)%p.length];
      close(q.answer,Math.round(10*(q.test==='measure-side'?length(a,b):cosineAngle(a,b,c)))/10);
      return q.test;
    }
    if(q.test==='area')close(polygonArea(q.points[0]),polygonArea(q.points[1]));
    const perimeter=p=>p.map((q,i)=>length(q,p[(i+1)%p.length])).reduce((a,b)=>a+b,0);
    if(q.test==='perimeter')close(perimeter(q.points[0]),perimeter(q.points[1]));
    if(q.options.length===4){
      const sameArea=polygonArea(q.points[0])===polygonArea(q.points[1]);
      const samePerimeter=perimeter(q.points[0])===perimeter(q.points[1]);
      assert.notEqual(sameArea,samePerimeter);
      assert.equal(q.answer,sameArea?'Equal area, different perimeters':'Equal perimeter, different areas');
    }else assert.equal(q.answer,C12.simpleCongruence(q.points[0],q.points[1])?'yes':'no');
    return q.test;
  },877);
});

test('Render module and constrained moves from a shared SVG geometry model',()=>{
  const ui={t:(a,b)=>b,text:t=>Array.isArray(t)?t[1]:t,escape:String,range:()=>'',select:()=>'',button:()=>'',math:s=>s,svg:G.svg,visible:()=>false,reveal:()=>''};
  for(const ch of [C10,C11,C12])for(const section of ch.sections)for(const m of section.modules){
    const value=m.render(m.initial(),ui);
    assert.match(value,/viewBox="0 0 640 360"/);
    assert.doesNotMatch(value,/NaN|undefined|Infinity/);
  }
  const m=C10.sections[0].modules[0], init=m.initial(), moved=m.move(init,'a',[320+3*24,184-4*24]);
  assert.equal(moved.x,3); assert.equal(moved.y,4);
  const zero=C10.sections[1].modules[0], s=zero.initial(),start=zero.move(s,'b',[320+4*24,184-4*24]);
  assert.equal(start.b,4); assert.equal(start.fixed,s.fixed);
  const tris=C11.sections[2].modules[0], ts=tris.initial();
  assert.equal(tris.move(ts,'C',[320,182+39]),ts,'Reject three collinear vertices');
  const align=C12.sections[0].modules[0], a=align.act(align.initial(),'align');
  assert.equal(a.angle,0); assert.equal(a.flip,false); assert.equal(a.x,-3.75);
});
