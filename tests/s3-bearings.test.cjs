const test=require('node:test'),assert=require('node:assert/strict');
require('../assets/shared/math-renderer.js');const G=require('../assets/s1-planar-geometry.js');require('../assets/shared/number-engine.js');
const {section,compass,compassText,trueText,compassEntry,realBearing,rayMeeting,shoreMath,trialOutcome,bearingPair,viewCompass,fromCompass,direction,angleOf}=require('../assets/s3-bearings.js');
const [comp,survey]=section.modules;
const close=(a,b)=>assert.ok(Math.abs(a-b)<1e-7,a+' differs from '+b);
const xy=(p,q)=>p.forEach((a,i)=>close(a,q[i]));
const rng=(()=>{let x=830;return ()=>(x=(Math.imul(x,1664525)+1013904223)>>>0)/4294967296;})();
const byXY=([x,y])=>{if(!x&&!y)return null;const a=Math.atan2(Math.abs(x),Math.abs(y))*180/Math.PI;return x>=0?(y>=0?a:180-a):(y>=0?360-a:180+a);};
const forward=(a,b)=>a.map((x,i)=>b[i]-x);
function oracleCompass(t){
 const card=['N','E','S','W'];if(t%90===0)return card[t/90];
 const n=t<90||t>270,e=t<180,angle=t<=90?t:t<=180?180-t:t<=270?t-180:360-t;
 return (n?'N':'S')+Number(angle.toFixed(3))+'°'+(e?'E':'W');
}
test('all compass quadrants, reciprocal origin, cardinal cases, padded rounding and undefined zero',()=>{
 let s=comp.initial();
 for(const [pose,b] of Object.entries({NE:[3,4],NW:[-3,4],SE:[3,-4],SW:[-3,-4],N:[0,5],E:[5,0],S:[0,-5],W:[-5,0],zero:[0,0]})){
  s=comp.act(comp.act(s,'pose',pose),'observer','A');assert.deepEqual(s.b,b);
  const a=realBearing(s),oracle=byXY(b);
  if(oracle===null){assert.equal(a,null);assert.equal(compass(a),null);continue;}
  close(a,oracle);assert.equal(compassText(a,3),oracleCompass(oracle));
  const rev=comp.act(s,'observer','B');assert.deepEqual(rev.b,b);close((realBearing(rev)-a+360)%360,180);
 }
 assert.equal(trueText(359.6),'000°');assert.equal(trueText(7.065,2),'007.07°');assert.equal(trueText(90),'090°');
 assert.equal(trueText(0,2),'000.00°');assert.equal(compassText(359.6),'N0.4°W');assert.equal(compassEntry('N0°E'),null);
 for(const [raw,b] of [['N 08 ° E',8],['北偏西 36.5 度',323.5],['south 2 east',178],['正北',0]]){
  const c=compassEntry(raw);close(c.card?['N','E','S','W'].indexOf(c.card)*90:fromCompass(c.start,c.end,c.angle),b);
 }
});
test('constrained station and arm drags preserve the intended invariant; boundaries are valid in the viewport',()=>{
 let s=comp.initial(),v=viewCompass();s=comp.move(s,'B',v.point([-2,0]));close(Math.hypot(...s.b),5);close(realBearing(s),270);
 s=comp.act(s,'lock','direction');s=comp.move(s,'B',v.point([-3,4]));xy(s.b,[-3,0]);
 s=comp.act(s,'observer','B');s=comp.move(s,'arm',v.point([-3,4]));close(s.arm,0);s=comp.act(s,'align');close(s.arm,90);
 for(const pose of ['N','E','S','W'])for(const arm of [0,90,180,270]){
  s=comp.act(comp.act(comp.act(s,'pose',pose),'distance',6.3),'arm',arm);
  const p=v.point(G.add(s.b,G.mul(direction(arm),41/v.scale)));assert.ok(p[0]>=18&&p[0]<=402&&p[1]>=18&&p[1]<=302);
 }
 assert.equal(comp.act(s,'arm',360),s);assert.equal(comp.act(s,'wedge',90),s);assert.equal(comp.act(s,'arm',''),s);
});
test('4,000 independently specified arbitrary buoy positions reproduce both positive sightlines, offsets and full-line feet',()=>{
 for(let i=0;i<4000;i++){
  const a=[0,0],b=[60,0],t=[rng()*180-60,(rng()<.5?-1:1)*(5+rng()*80)],angs=bearingPair(t),m=rayMeeting(a,b,...angs.map(direction));
  assert.equal(m.kind,'unique');xy(m.point,t);close(m.p,Math.hypot(t[0],t[1]));close(m.q,Math.hypot(t[0]-60,t[1]));angs.forEach((v,i)=>close(v,byXY(forward(i?b:a,t))));
  const f=shoreMath(m.point);close(f.h,Math.abs(t[1]));close(f.a,Math.abs(t[0]));close(f.b,Math.abs(t[0]-60));
  close(f.op==='sum'?f.a+f.b:Math.abs(f.a-f.b),60);
 }
});
test('parallel, collinear, shared-origin, zero-range and backwards intersections cannot supply a unique positive solution',()=>{
 const a=[0,0],b=[60,0],meet=(a,b,x,y)=>rayMeeting(a,b,direction(x),direction(y)).kind;
 for(const [u,v,k] of [[0,0,'parallel'],[315,45,'backward'],[90,270,'overlap'],[270,90,'disjoint'],[90,90,'overlap'],[90,0,'endpoint'],[0,270,'endpoint'],[270,0,'backward'],[0,90,'backward']])assert.equal(meet(a,b,u,v),k);
 assert.equal(meet(a,a,0,0),'overlap');assert.equal(meet(a,a,0,180),'endpoint');assert.equal(meet(a,a,0,90),'endpoint');
 assert.equal(rayMeeting(a,b,[1,0],[-1,0]).kind,'overlap');
});
test('survey work preserves pinned readings, rejects a single ray, and reconstructs both benchmark sites exactly',()=>{
 let s=survey.initial();s=survey.act(s,'snap',0);assert.equal(survey.act(s,'locate').notice,'pending');assert.equal(survey.act(s,'foot').foot,false);
 for(const [which,x] of [['between',40],['east',100],['west',-40]]){
  s=survey.act(s,'mode','forward');s=survey.act(s,'site',which);s=survey.act(s,'pin');xy(s.pin,[x,30]);assert.deepEqual(s.built,[false,false]);s=survey.act(s,'snap',1);s=survey.act(s,'snap',0);s=survey.act(s,'locate');assert.ok(s.located);xy(trialOutcome(s).point,[x,30]);assert.equal(survey.act(s,'foot').foot,true);
  const view=G.frame(...s.view);const pt=view.point([x,30]);assert.ok(pt[0]>15&&pt[0]<405&&pt[1]>15&&pt[1]<305);
 }
 s=survey.act(s,'degenerate','parallel');assert.equal(s.located,false);assert.equal(survey.act(s,'locate').notice,'parallel');
});
test('6,000 practice responses independently derived from public givens, exact safe ratios, reversed origins and exterior configurations',()=>{
 for(const [level,families] of [['reverse','convert'],['return','outward'],['interior','exterior']].entries())for(const kind of families)for(let i=0;i<1000;i++){
  const q=section.generate(rng,level,kind),txt=q.prompt[1];let answer;
  if(!level){
   let t;
   if(kind==='reverse')t=Number(txt.match(/from [A-Z] is ([\d.]+)°/)[1]);
   else{const s=txt.match(/from [A-Z] is ([^.]*(?:\.\d+°[EW])?)(?=\. Convert)/)?.[1]||txt.split(' is ')[1].split('. Convert')[0];
    if(s.length===1)t='NESW'.indexOf(s)*90;else{const [,start,x,end]=s.match(/([NS])([\d.]+)°([EW])/);t=start==='N'?(end==='E'?+x:360-x):(end==='E'?180-x:180+Number(x));}
   }
   const rev=Number(((t+180)%360).toFixed(5));answer=kind==='reverse'?[rev,oracleCompass(t)]:[t,oracleCompass(rev)];
  }else if(level===1){
   const [,a,sx,b,sy]=txt.match(/walk (\d+) m (east|west) to J, then (\d+) m (north|south)/);
   const dx=(sx==='east'?1:-1)*a,dy=(sy==='north'?1:-1)*b,k=kind==='return'?-1:1;
   answer=[Math.hypot(dx,dy),Math.round(byXY([k*dx,k*dy]))%360];
  }else{
   const width=+txt.match(/B is (\d+) m east/)[1],rq=[...txt.matchAll(/N[αβ]([EW]), tan [αβ] = (\d+(?:\/\d+)?)/g)].map(m=>{const [n,d=1]=m[2].split('/').map(Number);return (m[1]==='E'?1:-1)*n/d;});
   const h=width/(rq[0]-rq[1]);assert.ok(h>0);answer=[h,h*Math.abs(rq[0]),h*Math.abs(rq[1])].map(x=>Math.round(x*1e6)/1e6).concat('range');
  }
  assert.ok(q.grade(answer),txt+' '+JSON.stringify(answer));assert.equal(q.grade('garbage'),false);assert.equal(q.grade(answer.map(()=>'?')),false);assert.ok(q.diagnose([])[0]);
 }
});
