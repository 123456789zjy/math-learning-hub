const test=require('node:test'),assert=require('node:assert/strict');
require('../assets/shared/math-renderer');require('../assets/shared/number-engine');require('../assets/s1-planar-geometry');
const E=require('../assets/s4-quadratic-equations'),F=require('../assets/s4-quadratic-factors');
const [board,probe]=E.two.modules,[factor,construct,square]=F.three.modules;
const ui={t:(z,e)=>e,svg:x=>'<svg>'+x+'</svg>',math:x=>x,button:()=>'',select:()=>'',range:()=>'',reveal:()=>'',visible:()=>false},all={...ui,visible:()=>true};
const dec=q=>Number(q[0])/Number(q[1]);
function act(m,s,cmds){for(const [k,v] of cmds)s=m.act(s,k,v);return s;}
function rng(seed){return ()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};}
function arithmetic(text,vars={}){
  const t=text.replace(/−/g,'-').match(/\d+(?:\.\d+)?|[xytzk()²+*/-]/g)||[];let i=0;
  function atom(){
    const c=t[i++];let a;
    if(c==='('){a=sum();assert.equal(t[i++],')');}
    else a=/^\d/.test(c)?Number(c):vars[c];
    if(t[i]==='²'){i++;a*=a;}return a;
  }
  function unary(){if(t[i]==='-'){i++;return -unary();}if(t[i]==='+')i++;return atom();}
  function product(){let n=unary();while(i<t.length&&!['+','-',')'].includes(t[i])){
    if(t[i]==='/'){i++;n/=unary();}else{if(t[i]==='*')i++;n*=unary();}}return n;}
  function sum(){let n=product();while(i<t.length&&['+','-'].includes(t[i])){const op=t[i++],a=product();n+=op==='-'?-a:a;}return n;}
  const value=sum();assert.equal(i,t.length);return value;
}
const vals=x=>({x,y:x,t:x,z:x});
function diff(e,x){const [l,r]=e.split('=');return arithmetic(l,vals(x))-arithmetic(r,vals(x));}
function coefficients(e){const c=diff(e,0),f=diff(e,1),b=(f-diff(e,-1))/2;return [f-c-b,b,c];}
function rational(x){for(let d=1;d<=200;d++)if(Math.abs(x*d-Math.round(x*d))<1e-8)return (Math.round(x*d)*2)+'/'+(2*d);throw Error('nonrational '+x);}
function roots(e){const [a,b,c]=coefficients(e),d=Math.sqrt(b*b-4*a*c),r=[(-b+d)/(2*a),(-b-d)/(2*a)];return Math.abs(r[0]-r[1])<1e-9?r.slice(0,1):r;}
test('signed token operations preserve the original equality after expansion, inverse operations and bin collection',()=>{
  let s=board.initial();assert.deepEqual(E.triple(E.equation('original')),[1,-1,-2]);assert.ok(!board.render(s,ui).includes('data-quad-evidence'));
  s=board.act(s,'drop','L0|expand');assert.equal(s.tokens.filter(x=>x.side==='L').length,2);const miss=board.act(s,'drop','L0e0|bin-x');assert.equal(miss.msg,'unlike');assert.equal(miss.tokens,s.tokens);
  s=board.act(s,'drop','R0|other');assert.equal(s.tokens.find(t=>t.id==='R0').expr.c,-3);
  for(const t of s.tokens.slice()){if(t.side==='R')s=board.act(s,'drop',t.id+'|other');const term=s.tokens.find(x=>x.id===t.id).expr;s=board.act(s,'drop',t.id+'|bin-'+(term.letter?term.letter+(term.power===2?'²':''):'1'));}
  assert.ok(s.tokens.every(t=>t.side==='B'));assert.match(board.render(s,all),/Coefficient|\(1, −1, −2\)/);
  for(const [id,c] of [['cancel','linear'],['identity','identity'],['contradiction','contradiction'],['missing','quadratic'],['two','two'],['domain','domain']])assert.equal(E.classify(E.equation(id)),c);
  assert.equal(E.classify(E.equation('original','t',1)),'linear');
});
test('defined original sides and equality use an exact rational candidate, including the missing denominator',()=>{
  for(const [id,x,l,r] of [['original','-1',-1,-1],['original','2',8,8],['original','0',0,2],['cancel','3/2',8.25,8.25],['identity','-3/2',.25,.25],['contradiction','-3/2',.25,1.25]]){
    const s=act(probe,probe.initial(),[['pose',id],['candidate',x]]),d=E.sides(s);assert.deepEqual([dec(d.left),dec(d.right),d.equal],[l,r,l===r]);
  }
  const s=act(probe,probe.initial(),[['pose','domain'],['candidate','1']]);assert.equal(E.sides(s).equal,null);assert.match(probe.render(s,all),/outside the original domain/);
  assert.match(E.helpers.fmt('1/((−5/3) − 1)'),/<span class="frac">.*class="frac"/);
  const two=act(probe,s,[['pose','two'],['candidate','1'],['second','3']]);assert.equal(E.sides(two).equal,true);
});
test('nonzero target, exact single-zero, repeated root, pinning and coefficient degeneracies',()=>{
  let s=act(factor,factor.initial(),[['x','3/2'],['pin']]),g=F.readings(s);assert.deepEqual([dec(g.U),dec(g.V),g.match],[0,5.5,true]);s=factor.act(s,'f1',-5);assert.deepEqual(F.zeros(s.f).roots.map(dec),[2.5,-4]);assert.match(factor.render(s,all),/At pinned/);
  s=act(factor,s,[['pose','nonzero'],['x','2'],['test-branch']]);g=F.readings(s);assert.deepEqual([dec(g.U),dec(g.V),g.match],[1,3,true]);assert.match(factor.render(s,all),/cannot be split/);
  s=factor.act(s,'pose','repeated');assert.deepEqual(F.zeros(s.f).roots.map(dec),[-2/3]);s=factor.act(s,'pose','identity');assert.ok(F.zeros(s.f).all);
  s=factor.act(s,'pose','linear');assert.deepEqual(F.zeros(s.f).roots.map(dec),[-4]);assert.match(factor.render(s,all),/no longer quadratic/);
});
test('rebuilding accepts exact nonprimitive and rational factor scalings; common-factor division loses a root',()=>{
  const t=[2,5,-12];for(const input of ['(2x-3)(x+4)','(x+4)*(2x-3)','(-2x+3)(-x-4)','(4x-6)(x/2+2)','1/2(4x-6)(x+4)','2*(x-3/2)*(x+4)'])assert.ok(F.expressionGrade(input,t).ok,input);
  assert.equal(F.expressionGrade('2x²+5x-12',t).reason,'expanded');assert.equal(F.expressionGrade('(2x+3)(x-4)',t).reason,'mismatch');
  let s=construct.act(construct.initial(),'check','build');assert.match(construct.render(s,all),/cross-term sum differs/);
  s=act(construct,s,[['case','common'],['cancel'],['candidate','-2'],['check','cancel-test']]);assert.match(construct.render(s,all),/division discarded this root/);
  const sq=act(square,square.initial(),[['guess','2 or -1'],['test']]);assert.match(square.render(sq,all),/solution set is correct/);
  assert.match(square.render(act(square,sq,[['d',-4],['guess','none'],['test']]),all),/No real roots/);
});
for(const [banks,gen] of [[E.banks,E.practice],[F.banks,F.practice]])for(const [level,fs] of banks.entries())for(const family of fs)test('1000 visible '+family+' prompts independently evaluated',()=>{
  const r=rng(92311+level),seen=new Set();
  for(let i=0;i<1000;i++){
    const q=gen(r,level,family,i===0),p=q.prompt[1].replace(/−/g,'-');let a;
    if(family==='classify'||family==='repair'){
      const eqn=p.split('. Classify')[0].replace(/^.*[.”] /,'');
      const vars=new Set((eqn.match(/[xyt]/g)||[]));let k;
      if(/1\/\(/.test(eqn))k='domain';else if(vars.size===2)k='two';else{const [a,b,c]=coefficients(eqn);k=a?'quadratic':b?'linear':c?'contradiction':'identity';}a=[k,k];
    }else if(family==='coefficients')a=coefficients(p.split('. Compute')[0]);
    else if(family==='candidate'||family==='fractional-check'){
      const [e,rest]=p.split('. Test '),n=arithmetic(rest.split('. Give')[0].split('=')[1]),[l,rr]=e.split('=').map(s=>arithmetic(s,vals(n)));
      a=[rational(l),rational(rr),Math.abs(l-rr)<1e-8?'yes':'no'];
    }else if(family==='parameter'){
      const [e,rest]=p.split(' holds at '),n=arithmetic(rest.split('. Find')[0].split('=')[1]),[left,right]=e.split('='),v0=arithmetic(left,{...vals(n),k:0}),v1=arithmetic(left,{...vals(n),k:1}),rr=arithmetic(right);
      a=[rational((rr-v0)/(v1-v0)),rr,rr];
    }else if(family==='branches'||family==='repeated'){
      const e=p.split('. Give')[0],first=e.match(/^\(([^)]+)\)/)[1],f0=arithmetic(first,vals(0)),f1=arithmetic(first,vals(1));
      a=[rational(-f0/(f1-f0)),roots(e).reverse().map(rational).join(' or ')];
    }else if(family==='build'||family==='extract'){
      const e=p.split('. Factor')[0],rs=roots(e),[aa]=coefficients(e),v=e.match(/[xyt]/)[0],d=rs[1]??rs[0];
      a=['('+v+'/2-('+rational(d/2)+'))*('+2*aa+v+'-('+rational(2*aa*rs[0])+'))',rs.reverse().map(rational).join(',')];
    }else if(family==='cancel'){
      const e=p.split('. Someone')[0],rs=roots(e),kept=Number(p.match(/keeps only [xyt] = ([-\d]+)/)[1]),lost=rs.find(v=>Math.abs(v-kept)>1e-8);assert.notEqual(lost,undefined);assert.ok(Math.abs(diff(e,lost))<1e-8);a=[rational(lost),0,rs.map(rational).join(',')];
    }else{
      const e=p.split('. Find')[0],rs=roots(e),v=arithmetic(p.match(/candidate [xyt] = ([-\d/]+)/)[1]),before=arithmetic(e.match(/^\(([^)]+)\)/)[1],vals(v));
      a=[rs.reverse().map(rational).join(','),rational(before),rational(before**2)];
    }
    assert.ok(q.grade(a),JSON.stringify({family,p,a,answer:q.answer}));assert.ok(!q.grade(['bogus',...a.slice(1)]));seen.add(p);
  }
  assert.ok(seen.size>=35);
});
