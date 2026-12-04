const test=require('node:test'),assert=require('node:assert/strict');
require('../assets/shared/math-renderer.js');
require('../assets/s1-planar-geometry.js');
const {sections,properties,valid,boardError,certificates,projection,constructionFeedback,makeQuestion,banks}=require('../assets/s3-quadrilateral-basics.js');
const [basics,para]=[sections[1].modules[0],sections[2].modules[0]];
const ui={t:(a,b)=>b,svg:html=>'<svg>'+html+'</svg>',range:()=>'',button:()=>'',select:()=>'',reveal:()=>'',visible:()=>false};
const reverse=s=>[...s].reverse().join('');
const copy=(s,k,v)=>basics.act(s,k,v);
function apply(s,key,value){return para.act(s,key,value);}
function actualNames(points){
  const lens=points.map(([x,y],i)=>Math.hypot(points[(i+1)%4][0]-x,points[(i+1)%4][1]-y));
  const mids=(a,b)=>[0,1].map(i=>(a[i]+b[i])/2);
  const same=mids(points[0],points[2]).every((x,i)=>Math.abs(x-mids(points[1],points[3])[i])<1e-8);
  const sides=points.map(([x,y],i)=>Math.atan2(points[(i+1)%4][1]-y,points[(i+1)%4][0]-x));
  const parallel=[0,1].filter(i=>Math.abs(Math.sin(sides[i]-sides[i+2]))<1e-8).length;
  const rectangle=same&&Math.abs(Math.cos(sides[1]-sides[0]))<1e-8, rhomb=lens.every(x=>Math.abs(x-lens[0])<1e-8);
  return ['quad',...(parallel===1?['trap']:[]),...(same?['para']:[]),...(rhomb?['rhomb']:[]),...(rectangle?['rect']:[]),...(rhomb&&rectangle?['square']:[])];
}
test('5.1 exact classification, rotation invariance, exclusive trapezium and usable snap',()=>{
  const free=basics.initial();assert.deepEqual(properties(free.p).names,['quad']);
  let s=copy(free,'mode','family');assert.deepEqual(properties(s.p).names,['quad','trap']);
  for(const t of [1,2.2,4,5.9,6,6.1,8])for(const o of [-2,0,1.1,3])for(const h of [1,3,6]){
    let q=copy(copy(copy(s,'top',t),'offset',o),'height',h);
    for(const angle of [-180,-37,0,76,180]){
      q=copy(q,'rotate',angle);
      const drawn=q.p.map(x=>projection(q).point(x));
      assert.deepEqual(properties(q.p).names,actualNames(drawn));assert.ok(valid(q.p));
    }
  }
  s=copy(copy(copy(s,'top',5.9),'pick',2),'pick',0);
  assert.match(constructionFeedback(s)[1],/verified/);
  s=copy(s,'snap');assert.match(constructionFeedback(s)[1],/Both/);assert.deepEqual(properties(s.p).names,['quad','para']);
  s=copy(copy(s,'offset',0),'height',6);assert.deepEqual(properties(s.p).names,['quad','para','rhomb','rect','square']);
});
test('5.1 accepts every side/vertex choice in either order and holds last valid shape on a crossed drag',()=>{
  for(const tool of ['side','vertex'])for(let a=0;a<4;a++)for(let b=0;b<4;b++)if(a!==b){
    const s=copy(copy(copy(basics.initial(),'tool',tool),'pick',a),'pick',b);
    const html=basics.render(s,{...ui,visible:k=>k==='relation'}),opposite=(a+2)%4===b;
    assert.match(html,tool==='side'?(opposite?/opposite sides/:/adjacent sides/):(opposite?/a diagonal/:/boundary side/));
  }
  const s=basics.initial(),view=projection(s);
  const moved=basics.move(s,'D',view.point([1,3]));assert.deepEqual(moved.p[3],[1,3]);
  const bad=basics.move(moved,'D',view.point([3,-2]));assert.ok(bad.invalid);assert.deepEqual(bad.p,moved.p);
});
test('5.2 actual constrained coordinates, unequal diagonals and equal halves after shearing/rotation',()=>{
  let s=para.initial();
  for(const [key,q] of [['B',[5,.5]],['D',[1,3]],['B',[6,0]],['D',[2,4]]]){
    s=para.move(s,key,projection(s).point(q));assert.equal(s.invalid,false);assert.deepEqual(s.p[2],s.p[1].map((n,i)=>n+s.p[3][i]));
  }
  const bad=para.move(s,'D',projection(s).point([3,0]));assert.ok(bad.invalid);assert.deepEqual(bad.p,s.p);
  const h=Math.hypot;
  assert.equal(h(...s.p[2]),Math.sqrt(80));assert.equal(h(s.p[1][0]-s.p[3][0],s.p[1][1]-s.p[3][1]),Math.sqrt(32));
  s=apply(apply(s,'diagonal','BD'),'diagonal','AC');
  for(const [a,b,match] of [['A','C',/always equal/],['A','B',/different lengths/]]){
    let q=apply(apply(apply(s,'half',a),'half',b),'test-halves');assert.match(para.render(q,ui),match);
    q=apply(q,'pose','rectangle');if(b==='B')assert.match(para.render(q,ui),/happen to match/);
  }
});
test('5.2 proof board independently validates logic, chosen diagonal and same-diagonal bisection',()=>{
  for(const route of ['sides','halves','interior'])for(const cut of ['BD','AC']){
    let s=apply(para.initial(),'route',route);
    if(route!=='interior'){
      assert.equal(boardError(s),'cut');s=apply(s,'diagonal',cut);
      if(route==='halves'){assert.equal(boardError(s),'cut');s=apply(s,'diagonal',cut==='AC'?'BD':'AC');}
    }
    const fact=(q,k)=>apply(q,'fact',k);
    assert.equal(boardError(fact(s,'circular')),'circular');
    for(const id of ['b','a',...(route==='interior'?[]:['common'])])s=fact(s,id);
    if(route!=='interior'){
      s=apply(s,'order','wrong');assert.equal(boardError(s),'order');s=apply(s,'order','match');
      s=apply(s,'rule','AAA');assert.equal(boardError(s),'reason');s=apply(s,'rule','ASA');
    }else s=apply(s,'rule','subtract');
    assert.equal(boardError(apply(s,'conclusion','diags')),'conclusion');
    assert.equal(boardError(apply(s,'conclusion',route==='sides'?'oppSides':route==='interior'?'oppAngles':'bisect')),null);
  }
});
function seeded(seed){return ()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);}
function namedCut(n,useBD=false){
  const [a,b,c,d]=n;
  return useBD?[d+b,d+b+a+'='+b+d+c,b+d+a+'='+d+b+c,d+b,c+d+b+'='+a+b+d,'ASA',d+c+'='+b+a]:
    [c+a,c+a+b+'='+a+c+d,a+c+b+'='+c+a+d,c+a,c+d+a+'='+a+b+c,'ASA',d+c+'='+b+a];
}
function visibleNames(q){
  return [...q.figure(ui).matchAll(/<text[^>]*>([A-Z])<\/text>/g)].map(m=>m[1]).filter(x=>x!=='O').join('');
}
function solve(q){
  const p=q.prompt[1],numbers=(p.match(/\d+(?:\.\d+)?/g)||[]).map(Number),names=visibleNames(q),[a,b,c,d]=names;
  const sides=[a+b,b+c,c+d,d+a],given=sides.findIndex(s=>p.includes(s));
  switch(q.family){
    case 'diagonals':return d+b+','+c+a;
    case 'adjacent':return reverse(sides[(given+3)%4])+','+sides[(given+1)%4];
    case 'opposite':return reverse(sides[(given+2)%4]);
    case 'classify':return /one pair/.test(p.split('List every')[0])?'Q,T':/all four sides.*all four angles/.test(p)?'Q,R,H,P,S':/right and adjacent/.test(p)?'R,P,Q':/all four sides are equal/.test(p)?'H,P,Q':'P,Q';
    case 'construct':return ['23/2',d+c+','+b+a];
    case 'near':return [String(+(numbers[0]-numbers[1]).toFixed(1)),c+b+','+a+d];
    case 'angles':return [numbers[0],180-numbers[0]];
    case 'reverse-angle':return [(180-numbers[0])/2,(180+numbers[0])/2];
    case 'perimeter':return numbers[0]/2-numbers[1];
    case 'linked':return [numbers[0]-numbers[1],numbers[2]];
    case 'whole':return numbers.map(x=>x/2);
    case 'halves':return [numbers[0],2*numbers[1]];
    case 'proof':return namedCut(names,true);
  }
}
for(const [id,levels] of Object.entries(banks))for(const [level,families] of levels.entries())for(const family of families){
  test(family+' • 300 generated questions solved from their visible text and vertex labels',()=>{
    const rng=seeded(18271),variants=new Set();
    for(let n=0;n<300;n++){
      const q=makeQuestion(+id,rng,level,family,n===0),sol=solve(q);
      assert.ok(q.grade(sol),q.prompt[1]+' '+JSON.stringify(sol));
      if(family==='proof')assert.ok(q.grade(namedCut(visibleNames(q),false)));
      assert.ok(!q.grade('missing'));assert.ok(q.diagnose('missing')[1]);
      variants.add(q.prompt[1]+visibleNames(q));
    }
    assert.ok(variants.size>=5);
  });
}
test('5.1 open constructions and 5.2 certificate reject specific misconceptions at their earliest unsupported step',()=>{
  const q=makeQuestion(1,Math.random,2,'construct',true);
  assert.ok(!q.grade(['6','PQ,RS']));assert.match(q.diagnose(['6','PQ,RS'])[1],/parallelogram/);
  assert.ok(q.grade(['6.00000000000001','QP,SR']));assert.ok(!q.grade(['1/0','PQ,RS']));
  const a=namedCut('ABCD'),check=(index,str)=>{const r=a.slice();r[index]=str;return certificates(r,'ABCD');};
  assert.equal(check(0,'AB'),'cut');assert.equal(check(1,'AB=CD'),'circular');assert.equal(check(1,a[2]),'angle');
  assert.equal(check(3,'BD'),'shared');assert.equal(check(4,'ABC=DCA'),'order');assert.equal(check(5,'AAA'),'reason');assert.equal(check(6,'AD=BC'),'conclusion');
  assert.equal(certificates(a,'ABCD'),null);[a[1],a[2]]=[a[2],a[1]];assert.equal(certificates(a,'ABCD'),null);
});

test('only an explicit parallel pair may use a parallel relation as its separator',()=>{
  const d=makeQuestion(1,Math.random,0,'diagonals',true);
  assert.ok(d.grade('PR and QS'));assert.ok(!d.grade('PR ∥ QS'));assert.ok(!d.grade('PR // QS'));
  const a=makeQuestion(1,Math.random,0,'adjacent',true);
  assert.ok(!a.grade(a.answer.replace(',', ' ∥ ')));
  const t=makeQuestion(1,Math.random,2,'construct',true);
  assert.ok(t.grade(['5','QP ∥ SR']));assert.ok(t.grade(['5','PQ // RS']));
});
