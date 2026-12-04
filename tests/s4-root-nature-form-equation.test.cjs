const test=require('node:test'),assert=require('node:assert/strict');
require('../assets/shared/math-renderer');require('../assets/shared/number-engine');require('../assets/s1-planar-geometry');const H=require('../assets/s4-quadratic-equations').helpers;
const D=require('../assets/s4-root-nature'),F=require('../assets/s4-form-equation');
const [model,range]=D.five.modules,[build,verify]=F.six.modules;
const ui={t:(z,e)=>e,svg:s=>'<svg>'+s+'</svg>',math:x=>x,button:()=>'',select:()=>'',reveal:()=>'',visible:()=>false},shown={...ui,visible:()=>true};
const exec=(m,s,acts)=>acts.reduce((o,[k,v])=>m.act(o,k,v),s);
function rng(seed){return ()=>{seed=(Math.imul(seed,1103515245)+12345)>>>0;return seed/4294967296;};}
const asN=v=>{const [a,b]=String(v).replace(/−/g,'-').split('/').map(Number);return a/(b||1);},gcd=(a,b)=>b?gcd(b,a%b):Math.abs(a);
function ratio(v,d=1){if(d<0){v=-v;d=-d;}const g=gcd(v,d);return d/g===1?String(v/g):v/g+'/'+d/g;}
function fraction(v){const [a,b]=String(v).replace(/−/g,'-').split('/').map(Number);return [a,b||1];}
function fromRoots(p,q){const [n,d]=fraction(p),[a,b]=fraction(q),t=[d*b,-(n*b+a*d),n*a],g=t.reduce(gcd);return t.map(v=>v/g);}
function arithmetic(text,vars={}){
  const tokens=text.replace(/−/g,'-').match(/\d+(?:\.\d+)?|[xk()²+-]/g)||[];let i=0;
  function atom(){const tok=tokens[i++];let v=tok==='('?sum():/\d/.test(tok)?Number(tok):vars[tok];if(tok==='(')assert.equal(tokens[i++],')');if(tokens[i]==='²'){v*=v;i++;}return v;}
  function prod(){let sign=1;if(tokens[i]==='-'){i++;sign=-1;}let v=sign*atom();while(i<tokens.length&&!['+','-',')'].includes(tokens[i]))v*=atom();return v;}
  function sum(){let v=prod();while(i<tokens.length&&tokens[i]!==')'){const op=tokens[i++];v+=(op==='+'?1:-1)*prod();}return v;}
  const answer=sum();assert.equal(i,tokens.length);return answer;
}
function observed(eqn,k){const [l,r]=eqn.split(' = '),f=x=>arithmetic(l,{x,k})-arithmetic(r,{x,k}),c=f(0),a=(f(1)+f(-1)-2*c)/2,b=f(1)-c-a;return {a,b,c,D:b*b-4*a*c};}
const typename=d=>d<0?'none':d===0?'repeated':'distinct';
test('constant crosses the repeated boundary, proposals stay independent and negative scaling keeps roots',()=>{
  let s=model.initial();assert.doesNotMatch(model.render(s,ui),/data-quad-evidence="D"/);assert.deepEqual(D.rootData(2,-8,6).map(v=>v.value),[1,3]);
  s=exec(model,s,[['pin'],['c','8']]);assert.deepEqual(s.pin,['2','-8','6']);assert.deepEqual(D.rootData(s.a,s.b,s.c).map(v=>v.value),[2]);
  s=exec(model,s,[['flip']]);assert.deepEqual(D.rootData(s.a,s.b,s.c).map(v=>v.value),[2]);s=model.act(s,'c','-10');assert.deepEqual(D.rootData(s.a,s.b,s.c),[]);
  s=model.act(s,'a','0');assert.equal(D.nature(s.a,s.b,s.c).kind,'linear');assert.deepEqual(D.rootData(0,-6,1).map(v=>v.text),['1/6']);
  assert.match(model.render(s,shown),/outside the quadratic/);assert.equal(D.nature(0,0,0).kind,'identity');assert.equal(D.nature(0,0,1).kind,'contradiction');
});
test('parameter intervals and exclusions across every mode, representative points and equivalent spellings',()=>{
  const f=D.specs.leading;for(const x of ['k ≤ 9 and k != 0','(-∞, 0) U (0, 9]','(-inf,9] \\ {0}','9 >= k and k≠0','(-∞,9] except 0'])assert.ok(D.regionOK(x,f,'real'),x);
  for(const x of ['k≤9','k<9 and k≠0','k≥9 and k≠0','k=9','everything','[-∞,0) ∪ (0,9]','(-∞,9] \\ {1}'])assert.ok(!D.regionOK(x,f,'real'),x);
  assert.ok(D.regionOK('{4,-4}',D.specs.both,'repeated'));assert.ok(D.regionOK('-4 < k < 4',D.specs.both,'none'));
  for(const spec of Object.values(D.specs))for(const goal of ['real','none','distinct','repeated']){
    const got=D.readRegion(D.region(spec,goal));for(let i=-120;i<=120;i++){const k=i/4,truth=observed(D.familyText(spec),k),expect=k!==spec.hole&&truth.a!==0&&(goal==='real'?truth.D>=0:goal===typename(truth.D));assert.equal(got.test(H.q(k)),expect);}
  }
  let s=exec(range,range.initial(),[['right','9'],['toggle','0'],['toggle','2'],['toggle','3'],['test','set']]);assert.match(range.render(s,ui),/marked set is correct/);
  s=exec(range,s,[['w','0'],['test','w']]);assert.match(range.render(s,ui),/linear equation/);s=exec(range,s,[['toggle','1'],['test','set']]);assert.match(range.render(s,ui),/boundary points/);
});
test('integer factors, sign, denominator, root coincidence, scalar equivalence, draggable slots and identity',()=>{
  let s=build.initial();assert.deepEqual(s.slots,[null,null]);s=exec(build,s,[['drop','0|0'],['pick','2'],['place','1'],['check']]);assert.equal(F.work(s).result,'ok');assert.deepEqual(F.work(s).t.map(H.str),['6','7','-5']);
  s=exec(build,s,[['pin'],['k','-2'],['swap']]);assert.deepEqual(s.pin.t,['6','7','-5']);assert.equal(F.work(s).result,'ok');s=build.act(s,'zero');assert.equal(F.work(s).result,'identity');
  s=exec(build,build.initial(),[['pick','1'],['place','0'],['pick','0'],['place','1'],['check']]);assert.match(build.render(s,ui),/opposite of a prescribed/);
  s=exec(build,build.initial(),[['a','1'],['b','-3'],['make'],['place','0'],['pick','2'],['place','1'],['check']]);assert.match(build.render(s,ui),/at the denominator/);
  for(const [a,b,t] of [['0','-2',['1','2','0']],['-3/4','-3/4',['16','24','9']],['-10/6','3/6',['6','7','-5']]])assert.deepEqual(F.primitive(a,b).map(H.str),t);
  assert.equal(F.assess([4,3,0],'-3/4','-3/4'),'multiplicity');assert.equal(F.assess([0,0,0],0,-2),'identity');assert.equal(F.assess([-12,-14,10],'-5/3','1/2','integer'),'ok');assert.equal(F.assess([-12,-14,10],'-5/3','1/2','primitive'),'normal');
  let v=verify.act(verify.initial(),'check');assert.match(verify.render(v,ui),/double root is required/);v=exec(verify,v,[['t0','16'],['t1','24'],['t2','9'],['pin'],['k','2'],['scale'],['check']]);assert.deepEqual(v.pin.t,['16','24','9']);assert.match(verify.render(v,ui),/multiplicities agree/);
});
for(const [l,fs] of D.banks.entries())for(const family of fs)test('1000 independent discriminant solves from visible '+family+' prompts',()=>{
  const r=rng(9821),targets=new Set();
  for(let i=0;i<1000;i++){const p=D.practice(r,l,family,i===0),prompt=p.prompt[1],eqn=prompt.split(/\. |, k ≠/)[0];targets.add(eqn);let answer;
    if(l===0){const t=observed(eqn,0);answer=[t.D,typename(t.D)];}
    else if(l===1){const t=observed(eqn,0),one=observed(eqn,1),edge=family==='two-boundaries'?-Math.sqrt(4*t.a*t.c):t.D/(t.D-one.D),number=Number.isInteger(edge)?String(edge):ratio(t.D,t.D-one.D);
      answer=[family==='two-boundaries'?(-edge)+','+edge:number,ratio(family==='two-boundaries'?-edge:-t.b,2*t.a)];}
    else {const T=observed(eqn,0),O=observed(eqn,1),slope=O.D-T.D,edge=ratio(-T.D,slope),hole=Number(prompt.match(/k ≠ ([−-]?\d+)/)[1].replace('−','-')),distinct=prompt.includes('two distinct'),w=asN(prompt.match(/test k = (.+)\.$/)[1]),z=fraction(prompt.match(/test k = (.+)\.$/)[1]),wSign=T.D*z[1]+slope*z[0],admissible=distinct?wSign>0:wSign>=0;
      answer=['k '+(slope<0?(distinct?'<':'<='):(distinct?'>':'>='))+' '+edge+' and k != '+hole,distinct?'>':'≥',w===hole?'excluded':admissible?'included':'fails'];}
    assert.ok(p.grade(answer),prompt+' '+answer);assert.ok(!p.grade(['999','wrong','bad']));
  }assert.ok(targets.size>5);
});
for(const [l,fs] of F.banks.entries())for(const family of fs)test('1000 independent equations from stated roots and displayed comparisons '+family,()=>{
  const r=rng(7281),targets=new Set();
  for(let i=0;i<1000;i++){const p=F.practice(r,l,family,i===0),s=p.prompt[1],m=/are ([^ ]+) and ([^. ]+)\./.exec(s),[u,v]=m.slice(1),t=fromRoots(u,v);targets.add(t.join(','));let answer;
    if(l===0){const options=p.fieldChoices[0];const roots=[u,v].map(x=>options.find(([_,e])=>arithmetic(e,{x:asN(x)})===0)[0]);answer=[...roots,t[2]];}
    else if(l===1)answer=t.map(n=>String(n*(family==='integral'?-3:1)));
    else {const eqs=s.match(/ A: (.*?)\. B: (.*?)\. Does/).slice(1),verdicts=eqs.map(e=>{const v=observed(e,0);return v.a&&[v.a,v.b,v.c].every((n,i)=>n*t[0]===t[i]*v.a)?'yes':'no';});answer=[...verdicts,t.map(n=>family==='compare'?n*-2:n).join(',')];}
    assert.ok(p.grade(answer),s+' '+answer);assert.ok(!p.grade(['no','no','0,0,0']));
  }assert.ok(targets.size>5);
});
