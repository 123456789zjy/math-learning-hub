const test=require('node:test'),assert=require('node:assert/strict');
require('../assets/shared/math-renderer');require('../assets/s1-planar-geometry');
require('../assets/shared/number-engine');require('../assets/s3-coordinate-tools');
const P=require('../assets/s3-coordinate-distance').plot;
const K=require('../assets/s3-coordinate-slope'),[walk,axes]=K.section.modules;
const ui={t:(z,e)=>e,svg:x=>'<svg>'+x+'</svg>',math:x=>x,button:()=>'',select:()=>'',range:()=>'',reveal:()=>'',visible:()=>false};
const all={...ui,visible:()=>true};
function rng(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
function points(q){
  return Object.fromEntries([...q.prompt[1].replace(/−/g,'-').matchAll(/([ABCPQ])\((-?\d+),\s*(-?\d+|k)\)/g)].map(m=>[m[1],m.slice(2).map(Number)]));
}
function frac(n,d){return (d<0?-n:n)+'/'+Math.abs(d);}
function axisValues(a,b){
  const [[x,y],[u,v]]=[a,b],det=x*v-u*y;
  if(x===u&&y===v)return ['undetermined','undetermined'];
  if(x===u)return [String(x),x===0?'all':'none'];
  if(y===v)return [y===0?'all':'none',String(y)];
  return [frac(det,v-y),frac(det,x-u)];
}
const slope=(a,b)=>(b[1]-a[1])/(b[0]-a[0]);
const ratio=(a,b)=>frac(b[1]-a[1],b[0]-a[0]);
const order=(x,y)=>x>y?'AB':x<y?'PQ':'tie';
function act(m,s,entries){for(const [k,v] of entries)s=m.act(s,k,v);return s;}
test('signed walk, reciprocal construction, reversing points and third point',()=>{
  let s=walk.initial();assert.ok(!walk.render(s,ui).includes('data-coordinate-evidence'));
  s=act(walk,s,[['start'],['snap-step','x'],['next'],['snap-step','y'],['drop','x|top'],['drop','y|bottom'],['test']]);
  assert.ok(K.walked(s).valid);assert.deepEqual([s.sx,s.sy],[6,-4]);assert.match(walk.render(s,all),/Divide the vertical change/);
  s=act(walk,s,[['drop','y|top'],['drop','x|bottom'],['test']]);assert.match(walk.render(s,all),/arrows and quotient agree/);
  s=walk.act(s,'reverse');assert.deepEqual([s.sx,s.sy],[-6,4]);assert.deepEqual(K.walked(s).g.slope,[-2n,3n]);
  s=walk.act(s,'third');assert.equal(K.collinear(s),false);s=walk.act(s,'point','C');s=walk.act(s,'pair-input','(5,−1)');assert.equal(K.collinear(s),true);
  s=act(walk,s,[['point','A'],['lock'],['pair-input','(5,4)']]);assert.equal(s.A[1]*3+s.A[0]*2,7);
  const steep=walk.act(s,'pose','steep');assert.equal(K.walked(steep).g.type,'ordinary');assert.deepEqual(K.walked(steep).g.slope,[20n,1n]);
  const flat=walk.act(s,'pose','flat');assert.deepEqual(K.walked(flat).g.slope,[0n,1n]);
  const vertical=walk.act(s,'pose','vertical');assert.equal(K.walked(vertical).g.slope,null);
  const repeat=walk.act(s,'pose','coincide');assert.equal(K.collinear(repeat),null);assert.equal(walk.act(repeat,'lock').msg,'no-line');
});
test('fixed-line drag uses exact half-grid points even outside AB and for verticals',()=>{
  const r=rng(1922);
  for(let i=0;i<3000;i++){
    const draw=()=>[0,1].map(()=>Math.floor(r()*49)/2-12),a=draw(),b=draw(),target=draw(),p=K.lockPoint(a,b,target);
    assert.ok(p.every(x=>Math.abs(x)<=12&&Number.isInteger(x*2)));
    assert.ok((b[0]-a[0])*(p[1]-a[1])===(b[1]-a[1])*(p[0]-a[0]));
  }
  assert.deepEqual(K.lockPoint([2,-4],[2,5],[-6,11]),[2,11]);
});
test('axis marks, far intercept scale, rational input, nonunique lines and signed comparisons',()=>{
  let s=axes.initial(),g=K.lineData(s.A,s.B);assert.deepEqual([g.ix.q,g.iy.q],[[7n,2n],[7n,3n]]);
  const v=P.fit(K.axesPoints(s));s=axes.move(s,'X',v.point([3.51,8]));assert.equal(s.ix,'7/2');
  s=axes.move(s,'Y',P.fit(K.axesPoints(s)).point([-4,2.34]));assert.equal(s.iy,'7/3');
  assert.ok(K.bothIntercepts(['y=14/6','x=3.5'],g));assert.ok(K.bothIntercepts(['(0,7/3)','(7/2,0)'],g));assert.ok(!K.bothIntercepts(['7/3','7/2'],g));
  assert.ok(!K.bothIntercepts(['7/2','2.3333'],g));assert.ok(!K.bothIntercepts(['(7/2,2)','(0,7/3)'],g));
  s={...axes.initial(),A:[-12,11.5],B:[12,12]};s=axes.act(s,'fit-crossings');assert.ok(K.axesPoints(s).some(p=>p&&p[0]===-564));assert.ok(axes.render(s,all).length<23000);
  const cmp=axes.act(s,'mode','compare');assert.deepEqual(K.orderSlope(cmp),{a:[-3n,1n],b:[-1n,2n],numerical:'PQ',steep:'AB'});
  for(const [pose,expected] of [['flat',['none','2']],['vertical',['3','none']],['xaxis',['all','0']],['yaxis',['0','all']],['origin',['0','0']],['coincide',['undetermined','undetermined']]]){
    const t=axes.act(s,'pose',pose);assert.ok(K.bothIntercepts(expected,K.lineData(t.A,t.B)));assert.ok(!axes.render(t,all).includes('Infinity'));
  }
});
for(const [l,fams] of K.banks.entries())for(const family of fams)test('1000 '+family+' questions solved from visible coordinates',()=>{
  const r=rng(4567+l),seen=new Set();
  for(let i=0;i<1000;i++){
    const q=K.generate(r,l,family,i===0),p=points(q),{A,B,C,P:anchor,Q}=p;let expected;
    if(family==='directed')expected=[ratio(A,B),ratio(B,A)];
    if(family==='compare'){const m=slope(A,B),n=slope(anchor,Q);expected=[order(m,n),order(Math.abs(m),Math.abs(n))];}
    if(family==='missing'){
      const match=q.prompt[1].match(/has slope (-?\d+)(?:\/(\d+))?/),n=Number(match[1]),d=Number(match[2]||1);
      expected=[A[1]+(B[0]-A[0])*n/d,(C[1]-A[1])*d===(C[0]-A[0])*n?'yes':'no',ratio(A,C)];
    }
    if(family==='vertical')expected=['未定義',C[0]===A[0]?'yes':'no'];
    if(family==='intercepts'||family==='axis-cases'){
      expected=axisValues(A,B);assert.ok(q.grade(['y='+expected[1],'x='+expected[0]]));
      if(family==='intercepts')assert.ok(q.grade(['('+expected[0]+',0)','(0,'+expected[1]+')']));
    }
    assert.ok(q.grade(expected),JSON.stringify({p:q.prompt[1],expected}));
    assert.ok(!q.grade(['unrelated',...expected.slice(1)]));assert.ok(q.figure(ui).includes('<svg>'));seen.add(q.prompt[1]);
  }
  assert.ok(seen.size>20);
});
