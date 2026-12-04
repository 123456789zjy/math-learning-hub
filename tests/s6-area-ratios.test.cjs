const assert = require('node:assert/strict');
const test = require('node:test');
require('../assets/shared/math-renderer');
require('../assets/s1-planar-geometry');
const {grade} = require('../assets/shared/review-mock');
const {models, sections} = require('../assets/s6-area-ratios');
const [section] = sections, [lab] = section.modules;
const eq = (a,b,e=1e-8) => assert.ok(Math.abs(a-b)<e, a+' != '+b);
const value = ([a,b]) => a/b;
const area = ([A,B,C]) => Math.abs((B[0]-A[0])*(C[1]-A[1])-(C[0]-A[0])*(B[1]-A[1]))/2;
const rngFrom = seed => () => ((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
const ui = {t:(_z,e)=>e, visible:()=>false, svg:s=>s, button:()=>'', reveal:()=>'', math:s=>s};
const submit = (q,response)=>grade({source:'upper',q},response);
function commonDivisor(a,b) {return b?commonDivisor(b,a%b):a;}
function simplify(a,b){const d=commonDivisor(a,b);return [a/d,b/d];}
const polygons = html => [...html.matchAll(/<polygon points="([^"]+)"/g)].map(m=>m[1].split(' ').map(p=>p.split(',').map(Number)));
const numberText = (text, pattern) => {
  const match = text.match(pattern);
  assert.ok(match,'Public givens missing in '+text);
  return match.slice(1).map(Number);
};

test('both cuts keep their geometric constraints across every allowed apex and cut',()=>{
  for (let x=2;x<=10;x+=.5) for (let y=4;y<=9;y+=.5) for(let tick=10;tick<=50;tick++) {
    for (const mode of ['split','parallel']) {
      const s={...lab.initial(),mode,x,y,tick}, g=models.geometry(s);
      const whole=area([g.A,g.B,g.C]), part=area(g.small), t=tick/60;
      eq(whole,g.whole); eq(value(g.area),part); eq(value(g.ratio),part/whole);
      eq(g.P[0],x);eq(g.P[1],0);eq(g.Q[0],x);eq(g.Q[1],g.E[1]);
      eq(g.F[1],g.E[1]); eq(g.D[0],t*12);
      for (const [pc, end] of [[g.E,g.B],[g.F,g.C]]) {
        eq(Math.hypot(pc[0]-x,pc[1]-y)/Math.hypot(end[0]-x,end[1]-y),t);
      }
      const base = g.small[2][0]-g.small[1][0], perpendicular=2*part/base;
      eq(perpendicular,g.smallHeight); eq(base,12*t);
      eq(perpendicular,mode==='split'?y:t*y);
    }
  }
});

test('drags project onto the correct side, clamp, and preserve the independently adjustable apex',()=>{
  const initial=lab.initial();
  for(const mode of ['split','parallel']){
    const s={...initial,mode}, handle=mode==='split'?'D':'E';
    const start=mode==='split'?[0,0]:[s.x,s.y], end=mode==='split'?[12,0]:[0,0];
    const dx=end[0]-start[0],dy=end[1]-start[1];
    for(const f of [-3,1/6,.25,1/3,.5,2/3,5/6,4]){
      const cursor=models.view.point([start[0]+f*dx-3*dy,start[1]+f*dy+3*dx]);
      const moved=lab.move(s,handle,cursor);
      assert.equal(moved.tick,Math.max(10,Math.min(50,Math.round(60*f))));
      assert.equal(moved.x,s.x);assert.equal(moved.y,s.y);
    }
    assert.equal(lab.move(s, mode==='split'?'E':'D', [0,0]),s);
  }
  const moved=lab.move(initial,'A',models.view.point([-15,99]));
  assert.deepEqual([moved.x,moved.y,moved.tick],[2,9,20]);
  for(const n of [0,9,51,NaN,Infinity,12.7])assert.equal(lab.act(initial,'tick',n),initial);
});

test('independently revealed heights and areas, and a quarter constructed in either order before checking',()=>{
  const start=lab.initial();
  const render=(s,...keys)=>lab.render(s,{...ui,visible:key=>keys.includes(key)});
  assert.doesNotMatch(render(start),/data-height-evidence|data-ratio-evidence|ratio-saved/);
  assert.match(render(start,'height'),/data-height-evidence/);
  assert.doesNotMatch(render(start,'height'),/data-ratio-evidence="area"/);
  assert.match(render(start,'area'),/data-ratio-evidence="area"/);
  assert.doesNotMatch(render(start,'area'),/data-height-evidence/);
  for(const order of [['split','parallel'],['parallel','split']]){
    let s=lab.act(start,'target');
    assert.equal(s.checked,false);
    assert.doesNotMatch(render(s,'area'),/data-ratio-evidence="area"|Both cuts meet/);
    for(const mode of order){
      s=lab.act(s,'mode',mode);s=lab.act(s,'preset',mode==='split'?15:30);
      s=lab.act(s,'save-cut');
      assert.equal(s.saved[mode],s.tick);
      assert.equal(s.checked,false);
    }
    s=lab.act(s,'check-cuts');
    assert.match(render(s),/Both cuts meet the target/);
    s=lab.act(s,'preset',40);s=lab.act(s,'save-cut');s=lab.act(s,'check-cuts');
    assert.match(render(s),/Revisit the/);
    assert.doesNotMatch(render(lab.initial()),/Both cuts meet|No cut saved/);
  }
  for(const [cut,actual] of [['split',16],['parallel',16/3]]){
    const g=models.geometry({...start,mode:cut});
    eq(value(g.area),actual);
  }
});

function independent(q){
  const en=q.prompt[1], img=q.figure(ui), [whole,part]=polygons(img);
  assert.ok(whole);assert.doesNotMatch(img,/NaN|Infinity|undefined/);
  if(q.fields){
    assert.equal(part,undefined);
    const [W,K]=numberText(en,/has area (\d+) cm².*?area (\d+) cm²/);
    const common=simplify(K,W), similar=simplify(Math.sqrt(common[0]),Math.sqrt(common[1]));
    return [common.join('/'),similar.join('/')];
  }
  const ratio=area(part)/area(whole);
  const baseFraction=(part[2][0]-part[1][0])/(whole[2][0]-whole[1][0]);
  const smallHeight=part[1][1]-part[0][1], wholeHeight=whole[1][1]-whole[0][1];
  assert.ok(wholeHeight>0 && smallHeight>0);
  assert.ok(ratio>0 && ratio<1);
  if(q.family==='height')return q.options[Math.abs(smallHeight-wholeHeight)<.001?0:1];
  if(q.family==='length'){
    const [a,b]=numberText(en,/= (\d+) : (\d+)\./);
    eq(baseFraction,a/(a+b),1e-4);
    return simplify(a,a+b).join('/');
  }
  if(q.family==='inverse'){
    const [a,b]=numberText(en,/remainder is (\d+) : (\d+)/);
    eq(ratio,a/(a+b),1e-4);
    const [n,d]=simplify(a,a+b);
    return Math.sqrt(n)+'/'+Math.sqrt(d);
  }
  const [p,d]=numberText(en,/= (\d+)\/(\d+)\./);
  eq(baseFraction,p/d,1e-4);
  const [K]=numberText(en,/has area (\d+) cm²/);
  if(q.family==='ratio'){
    const [n,m]=simplify(p*p,d*d-p*p);return n+':'+m;
  }
  // Recover the given-to-unknown conversion from the rendered shaded polygon and its complement.
  const result=q.family==='whole'?K/ratio:q.family==='remainder'?K*(1-ratio):K*ratio;
  eq(result,Math.round(result),.005);
  return String(Math.round(result));
}

for(const [level,families] of [
  ['height','length'],['split-area','parallel-area','remainder','whole'],['transfer','ratio','inverse','target']
].entries()){
  for(const [index,family] of families.entries()){
    test(family+' • 1,000 seeded items independently solved from displayed givens and diagram polygon areas',()=>{
      const rng=rngFrom(312026+index+level*100);
      for(let i=0;i<1000;i++){
        const q=section.generate(rng,level,family), wanted=independent(q);
        if(q.options)assert.equal(q.options.filter(option=>submit(q,option)).length,1);
        assert.ok(submit(q,wanted),q.prompt[1]+' '+String(wanted));
        if(q.fields){
          assert.ok(!submit(q,[wanted[1],wanted[0]]));
          assert.ok(!submit(q,[wanted[0],'']));
          assert.equal(q.fields.length,2);
        } else if(!q.options){
          assert.ok(!submit(q,'-1'));assert.ok(!submit(q,'0/0'));
        }
      }
    });
  }
}

test('two-field transfer accepts exact equivalents, rejects rounded decimals and distinguishes misconceptions',()=>{
  const q=section.practice(()=>.4,2);
  assert.equal(q.family,'transfer');
  assert.ok(submit(q,['0.25','4/8']));
  assert.ok(submit(q,['¼','０．５']));
  assert.ok(submit(q,'1/4,1/2'));
  for(const raw of [['',''],['.2500000001','.5'],['1/4',''],['.5','.25'],['4/1','1/2'],['1/4','0/0']])assert.ok(!submit(q,raw));
  const wrong=[['1/4','1/4'],['1/2','1/2'],['1/2','1/4'],['3/4','1/2'],['4','2']];
  assert.equal(new Set(wrong.map(raw=>q.diagnose(raw)[1])).size,wrong.length);
});
