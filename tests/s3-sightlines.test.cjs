const test=require('node:test'),assert=require('node:assert/strict');
require('../assets/shared/math-renderer');require('../assets/s1-planar-geometry');require('../assets/shared/number-engine');
const K=require('../assets/s3-sightlines'),[one,two]=K.section.modules;
const ui={t:(z,e)=>e,svg:x=>'<svg>'+x+'</svg>',math:x=>x,button:()=>'',select:()=>'',range:()=>'',reveal:()=>'',visible:()=>false};
const all={...ui,visible:()=>true};
const close=(a,b)=>Math.abs(a-b)<1e-7;
function set(s,entries,m=one){for(const [k,v] of entries)s=m.act(s,k,v);return s;}
const value=f=>Number(f[0])/Number(f[1]);
test('single-eye construction keeps direction, origin, depression and actual vertical leg distinct',()=>{
  const initial=one.initial();assert.equal(one.render(initial,ui).includes('Measured angle'),false);
  let s=set(initial,[['try-ray'],['origin','ground'],['aim',0],['place-ray']]);assert.equal(s.msg,'wrong-origin');
  s=set(s,[['origin','eye'],['aim',35],['place-ray']]);assert.equal(s.msg,'tilted');
  s=set(s,[['aim',180],['place-ray']]);assert.equal(s.msg,'away');assert.ok(!s.baseline);
  s=set(s,[['aim',0],['place-ray'],['trace','ground']]);assert.equal(s.msg,'wrong-line');
  s=one.act(s,'trace','sight');const g=K.singleData(s).g;assert.equal(g.kind,'up');assert.deepEqual(g.tan,[3n,4n]);assert.ok(close(g.angle,36.869897645844));
  const back=one.act(s,'observer','T');assert.equal(K.singleData(back).g.kind,'down');assert.equal(K.singleData(back).g.dir,-1);assert.ok(close(K.singleData(back).g.angle,g.angle));
  const up=one.act(back,'raise',2);assert.deepEqual([up.zE,up.zT],[3.5,8]);assert.equal(K.singleData(up).g.angle,g.angle);
  assert.match(one.render(up,all),/alternate angles/);
});
test('actual drag coordinates and edge cases produce neither an invented direction nor an undefined tangent calculation',()=>{
  let s=set(one.initial(),[['try-ray'],['aim',0],['place-ray'],['trace','sight']]);
  s=one.move(s,'T',K.soloView(s).point([6,1.5]));assert.equal(K.singleData(s).g.kind,'level');assert.equal(K.singleData(s).g.angle,0);
  s=one.move(s,'Q',K.soloView(s).point([0,0]));assert.equal(K.singleData(s).g.kind,'none');assert.match(one.render(s,all),/no unique line of sight/);
  s=one.move(s,'E',K.soloView(s).point([0,7]));assert.equal(K.singleData(s).g.kind,'verticalDown');assert.equal(K.singleData(s).g.angle,90);assert.equal(K.singleData(s).g.tan,null);
  assert.match(one.render(s,all),/Tangent is undefined/);assert.ok(!one.render(s,all).includes('Infinity'));
  s=set(s,[['xT',6],['zE',0],['zT',0],['try-ray'],['aim',0],['place-ray'],['trace','ground']]);assert.equal(s.traced,true);
});
test('reconstruct both station layouts, slide at fixed spacing, place tower between stations, and reject impossible equal readings',()=>{
  let s=two.initial(),g=K.dualData(s);assert.equal(g.relation,'same');assert.deepEqual([g.tanA,g.tanB],[[3n,4n],[12n,5n]]);
  let sol=K.inverse(g.span,g.m,g.n,g.relation);assert.deepEqual([value(sol.near),value(sol.far),value(sol.height)],[5,16,12]);
  assert.match(two.render(s,all),/First identify/);
  s=two.act(s,'arrangement','same');assert.match(two.render(s,all),/13.6 m/);
  s=two.move(s,'A',K.dualView(s).point([-12,s.eye]));assert.equal(s.xB-s.xA,11);
  s=two.move(s,'F',K.dualView(s).point([-7,0]));assert.equal(K.dualData(s).relation,'between');
  s=two.act(s,'layout','between');g=K.dualData(s);assert.equal(g.span,21);sol=K.inverse(g.span,g.m,g.n,g.relation);
  assert.deepEqual([value(sol.near),value(sol.far),value(sol.height)],[5,16,12]);
  assert.equal(K.inverse(11,[3n,4n],[3n,4n],'same'),null);
  assert.equal(value(K.inverse(21,[3n,4n],[3n,4n],'between').near),10.5);
  s=set(s,[['xF',s.xB],['arrangement','aligned']],two);assert.match(two.render(s,all),/no tangent equation/);
});
test('right angle at eye level and physical segment allocation are checked independently',()=>{
  let s=two.initial();const wrong=q=>K.checkSetup(q,K.dualData(q))[1];
  assert.match(wrong(s),/Select the observation/);
  s=set(s,[['triangle','A'],['triangle','B'],['mark','F']],two);assert.match(wrong(s),/eye level/);
  s=two.act(s,'mark','J');assert.match(wrong(s),/shared vertical/);
  s=set(s,[['drop','JT|height'],['pick','AB'],['slot','runA'],['drop','BJ|runB']],two);assert.match(wrong(s),/horizontal leg/);
  s=two.act(s,'drop','AJ|runA');assert.match(wrong(s),/order/);
  assert.match(wrong(two.act(s,'arrangement','same')),/verified/);
});
function seeded(seed){return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);}
test('5,000 independent triangle and two-station reconstructions',()=>{
  const r=seeded(1241);for(let i=0;i<5000;i++){
    const h=1+Math.floor(r()*23),near=1+Math.floor(r()*16),far=near+1+Math.floor(r()*14),between=i%2===0;
    const left=i%3===0?-1:1,eye=Math.floor(5+r()*25)/10;
    let s={...two.initial(),h,eye,xA:left*far,xB:(between?-left:left)*near};
    if(i%4===0)[s.xA,s.xB]=[s.xB,s.xA];
    const g=K.dualData(s),m=K.inverse(Math.abs(s.xA-s.xB),g.m,g.n,g.relation);
    assert.ok(close(value(m.height),h));assert.ok(close(value(m.near),near));assert.ok(close(value(m.far),far));
    const d=K.geometry(g.A,g.T),dx=g.T[0]-g.A[0],dy=h;
    assert.ok(close(d.angle,Math.acos(Math.abs(dx)/Math.hypot(dx,dy))*180/Math.PI));
    assert.equal(K.geometry(g.T,g.A).kind,'down');
  }
});
function solve(q){
  const e=q.prompt[1],n=(e.match(/\d+(?:\.\d+)?/g)||[]).map(Number);
  switch(q.family){
    case 'angle-leg':return ['TEJ',n[1]-n[0]];
    case 'reverse':return [e.includes('of elevation')?'down':'up',n[0]];
    case 'camera':return [n[1]===30?'sqrt(3)*'+n[0]:n[0]+'/sqrt(3)',(n[0]/Math.tan(n[1]*Math.PI/180)).toPrecision(3)];
    case 'two-rays':return ['toward',(n[0]/Math.tan(n[1]*Math.PI/180)-n[0]/Math.tan(n[2]*Math.PI/180)).toPrecision(3)];
    case 'equal':return ['no',n[0]/2];
    case 'same':case 'between':{
      const span=Number(e.match(/stations are ([\d.]+)/)[1]),eye=Number(e.match(/eye height of ([\d.]+)/)[1]);
      const [m,k]=e.match(/are ([\d/]+) and ([\d/]+), respectively/).slice(1).map(x=>x.split('/').map(Number)).map(([a,b=1])=>a/b);
      const order=e.match(/is ([ABF →]+)\./)[1].split(' → '),between=order[1]==='F';
      const near=span/(between?1+k/m:k/m-1),height=near*k;return ['far',+near.toFixed(7),+height.toFixed(7),+(height+eye).toFixed(7)];
    }
  }
}
for(const [level,kinds] of K.banks.entries())for(const kind of kinds){
  test(kind+' • 1,000 generated tasks solved from visible quantities, observer order and precision',()=>{
    const r=seeded(82341),seen=new Set();
    for(let i=0;i<1000;i++){
      const q=K.generate(r,level,kind,i===0),answer=solve(q);assert.ok(q.grade(answer),q.prompt[1]+' '+answer);assert.ok(!q.grade('unknown'));
      if(kind==='same'||kind==='between'){assert.ok(q.grade(['near',...answer.slice(1)]));assert.ok(!q.grade(['wrong-order',...answer.slice(1)]));}
      assert.match(q.figure(ui),/<svg>/);seen.add(q.prompt[1]);
    }
    assert.ok(seen.size>=10);
  });
}
test('canonical exact radical normalizations, three-significant-figure notation, and competing height / angle mistakes',()=>{
  const q=K.generate(Math.random,1,'camera',true);
  for(const exact of ['2.1√3','21√3/10','sqrt(1323)/10'])assert.ok(q.grade([exact,'3.64']));
  assert.ok(!q.grade(['3.64','3.64']));assert.ok(!q.grade(['2.1√3','3.640']));
  assert.ok(K.sfOK('7.00',7));assert.ok(!K.sfOK('7',7));
  const target=K.generate(Math.random,0,'angle-leg',true);assert.match(target.diagnose(['JET',5])[1],/below eye level/);
  const rev=K.generate(()=>0,0,'reverse',true);assert.match(rev.diagnose(['down',67])[1],/complement/);
  const two=K.generate(Math.random,2,'same',true);assert.deepEqual(two.answer,['near',12,9,10.4]);assert.match(two.diagnose(['near',12,9,9])[1],/Include eye height/);
});
test('angle entries accept degrees and reject lengths, repeated symbols or embedded units',()=>{
  const q=K.generate(()=>0,0,'reverse',true),[sense,degrees]=q.answer;
  for(const valid of [String(degrees),degrees+'°',degrees+' °',2*degrees+'/2°'])assert.ok(q.grade([sense,valid]));
  for(const bad of [degrees+'m',degrees+'m°',degrees+'°m',degrees+'°°','2°3','°'+degrees])assert.ok(!q.grade([sense,bad]),bad);
});
