const assert=require('node:assert/strict');
const test=require('node:test');
require('../assets/shared/math-renderer');
require('../assets/algebra');
require('../assets/polynomial-operations');
require('../assets/s1-planar-geometry');
const P=require('../assets/s3-factor-products');
const {sections,generate,trial,example}=require('../assets/s3-cross-method');
const {grade}=require('../assets/shared/review-mock');
const T=Algebra.term;
const submit=(q,value)=>grade({source:'upper',q},value);
const rngFrom=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
const onlyText = html=>html.replace(/<sup>2<\/sup>/g,'²').replace(/<[^>]+>/g,'').replace(/[−–]/g,'-').replace(/\s+/g,'');
const ui={t:(_zh,en)=>en, svg:s=>s, visible:()=>false, math:s=>s, button:()=>'', reveal:()=>'', select:()=>''};
const build=(lab,s,objects)=>objects.reduce((state,key,i)=>lab.act(state,'drop',key+'|slot-'+i),s);
const coefficients = terms => Object.fromEntries(terms.map(t=>[t.x+','+t.y,t.n]));
function expandRows(slots,k){
  const totals={};
  for(const left of slots.slice(0,2))for(const right of slots.slice(2)){
    const key=[left.x+right.x,left.y+right.y].join(',');
    totals[key]=(totals[key]||0)+left.n*right.n*k;
  }
  return Object.fromEntries(Object.entries(totals).filter(([,n])=>n!==0));
}

test('wrong signs, single-column swaps, whole row swaps, blank slots and construction order',()=>{
  const lab=sections[0].modules[0],starter=lab.initial(),render=(s,...v)=>lab.render(s,{...ui,visible:k=>v.includes(k)});
  assert.deepEqual(starter.slots,[T(1,1),null,T(1,1),null]);
  assert.doesNotMatch(render(starter),/data-diagonal|data-cross-result/);
  let s=build(lab,starter,['x:1','c:5','x:1','c:-7']);
  assert.deepEqual(coefficients(trial(s.slots).expanded),{'2,0':1,'1,0':-2,'0,0':-35});
  s=lab.act(s,'case','opposite');
  assert.deepEqual(s.slots,[T(1,1),T(5),T(1,1),T(-7)]);
  assert.match(render(s,'check'),/Every term agrees/);
  s=lab.act(s,'case','general');
  assert.ok(s.slots.every(t=>t===null));
  s=lab.act(s,'slot',1);s=lab.act(s,'chip','c:2');
  s=lab.act(s,'chip','c:3');s=lab.act(s,'slot',3);
  s=lab.act(s,'drop','x:3|slot-0');s=lab.act(s,'drop','x:2|slot-2');
  assert.deepEqual(trial(s.slots).cross.map(t=>t.n),[9,4]);
  assert.match(render(s,'cross'),/data-diagonal="0-3"/);assert.doesNotMatch(render(s,'cross'),/data-cross-result="ends"/);
  const wrong=lab.act(s,'swap','right'), commuted=lab.act(s,'swap','rows');
  assert.deepEqual(trial(wrong.slots).cross.map(t=>t.n),[6,6]);
  assert.deepEqual(trial(commuted.slots).expanded,trial(s.slots).expanded);
  const cleared=lab.act(lab.act(s,'erase'),'slot',0);
  assert.equal(trial(cleared.slots).expanded,null);
  assert.doesNotMatch(render(cleared,'cross'),/data-diagonal="0-3"/);
  assert.match(render(cleared,'cross'),/data-diagonal="1-2"/);
  assert.match(render(cleared,'check'),/Place all four/);
  assert.strictEqual(lab.act(s,'drop','x:999|slot-0'),s);
  assert.strictEqual(lab.act(s,'drop','c:2|outside'),s);
});

test('wrong variables really change the polynomial; all four cross inputs participate in the correct product',()=>{
  const lab=sections[1].modules[0];let s=build(lab,lab.initial(),['x:3','y:-2','x:2','y:5']);
  assert.deepEqual(trial(s.slots).cross,[T(15,1,1),T(-4,1,1)]);
  assert.deepEqual(coefficients(trial(lab.act(s,'swap','right').slots).expanded),{'2,0':6,'1,1':4,'0,2':-10});
  s=lab.act(s,'drop','c:5|slot-3');
  assert.deepEqual(coefficients(trial(s.slots).expanded),{'2,0':6,'1,1':-4,'1,0':15,'0,1':-10});
  const rng=rngFrom(12013);
  for(let n=0;n<2000;n++){
    const slots=Array.from({length:4},()=>{const c=Math.floor(rng()*13)-6,v=Math.floor(rng()*3);return T(c,v===1?1:0,v===2?1:0);});
    const scalar=n%2?-2:1;
    assert.deepEqual(coefficients(trial(slots,scalar).expanded),expandRows(slots,scalar));
  }
});

test('primitive signed product forms, nested bases and incomplete grouped work',()=>{
  const expected=example('one','content').target;
  for(const raw of ['2(3x+2)(2x−3)','2(2x-3)*(3x+2)','2((3x+2)(2x-3))','−2(3−2x)(3x+2)','((2(2+3x)(-3+2x)))']){
    assert.ok(P.check(raw,expected,['x']).ok,raw);
  }
  for(const raw of ['(6x+4)(2x-3)','12x²−10x−12','2(6x²−5x−6)'])assert.equal(P.check(raw,expected,['x']).reason,'incomplete');
  const repeated=example('one','repeat').target;
  assert.ok(P.check('(3-2x)²',repeated,['x']).ok);
  for(const bad of ['2(3x+2)(2x+3)','2(3y+2)(2y-3)','(x+2)garbage','2(3x+2)()','0/0','2(3x+2)*'])assert.ok(!P.check(bad,expected,['x']).ok);
  assert.ok(P.check('(7−(2u−v))(7+(2u−v))',[T(49),T(-4,2),T(4,1,1),T(-1,0,2)],['u','v']).ok);
  const grouped=generate('two',()=>.3,2,'group',true);
  assert.ok(grouped.grade('(3u-4-2v)(5v+2u)'));
  assert.equal(P.check('(3u−2v)(2u+5v)−4(2u+5v)',grouped.target,['u','v']).reason,'incomplete');
});

function parseSum(text){
  return (text.match(/[+-]?[^+-]+/g)||[]).map(s=>{
    const m=s.match(/^([+-]?)(\d*)([a-z²]*)$/);
    assert.ok(m,text);return {c:(m[1]==='-'?-1:1)*Number(m[2]||1),v:m[3]};
  });
}
function value(text,a,b,letters){
  return parseSum(text).reduce((total,{c,v})=>{
    const vars=v.replace(/([a-z])²/g,'$1$1');
    return total+c*[...vars].reduce((prod,l)=>prod*(l===letters[0]?a:b),1);
  },0);
}
function productData(text){
  const m=text.match(/^([+-]?\d*)\(([^)]+)\)\(([^)]+)\)$/);
  assert.ok(m,text);return {k:m[1]==='-'?-1:Number(m[1]||1),a:m[2],b:m[3]};
}
function checkFactorQuestion(q,mode){
  const lhs=onlyText(q.figure(ui)), answer=q.fields?q.answer[0]:q.answer, rhs=productData(onlyText(answer));
  const letters=mode==='one'?['x']:q.fields?['m','n']:['u','v'];
  for(const [a,b] of [[0,0],[0,1],[1,0],[1,-1],[-2,3],[2,0]]){
    assert.ok(value(lhs,a,b,letters)===rhs.k*value(rhs.a,a,b,letters)*value(rhs.b,a,b,letters));
  }
  const swap=(rhs.k===1?'':rhs.k===-1?'-':rhs.k)+'('+rhs.b+')('+rhs.a+')';
  const diags=()=>{const first=parseSum(rhs.a),second=parseSum(rhs.b);return [first[0].c*second[1].c,first[1].c*second[0].c];};
  const response=q.fields?[swap,diags().find(n=>n<0)+'mn']:swap;
  assert.ok(submit(q,response));
  if(q.fields){
    assert.ok(!submit(q,[swap,'1m']));assert.ok(!submit(q,['(5m+2)(2m-3)','-15mn']));
  }
  assert.ok(!submit(q,q.fields?[lhs,q.answer[1]]:lhs));
}
function checkShortQuestion(q){
  const image=onlyText(q.figure(ui)), target=q.publicTarget && onlyText(q.publicTarget);
  if(q.family==='pair'){
    const terms=parseSum(target), b=terms.find(t=>t.v==='x').c, c=terms.find(t=>!t.v).c;
    const correct=q.options.filter(text=>{const [v,w]=onlyText(text).slice(1,-1).split(',').map(Number);return v*w===c&&v+w===b;});
    assert.equal(correct.length,1);assert.ok(submit(q,correct[0]));
  }else if(q.family==='missing'){
    const [lhs,rhs]=image.split('='), [a,b]=rhs.match(/\(([^)]+)\)/g).map(s=>s.slice(1,-1));
    const constant=parseSum(lhs).find(t=>!t.v).c/parseSum(a).find(t=>!t.v).c;
    assert.ok(submit(q,String(constant)));assert.ok(b.includes('□'));
  }else if(q.family==='arrangements'){
    const [p,c]=[...image.matchAll(/\(([1-9]?)x\+□\)/g)].map(m=>Number(m[1]||1));
    const [,m,n]=q.prompt[1].replace(/−/g,'-').match(/Use (-?\d+) and (-?\d+) once/);
    const first=p*Number(m)+c*Number(n),second=p*Number(n)+c*Number(m);
    assert.ok(submit(q,second+'，'+first));assert.ok(!submit(q,String(first)));assert.ok(!submit(q,first+','+first));
  }else{
    const row=productData(image),left=parseSum(row.a),right=parseSum(row.b);
    if(q.family==='diagonal'){
      const n=left.find(t=>t.v==='u').c*right.find(t=>t.v==='v').c;
      const correct=q.options.filter(text=>{const [t]=parseSum(onlyText(text));return t.v==='uv'&&t.c===n;});
      assert.equal(correct.length,1);assert.ok(submit(q,correct[0]));
    }else{
      assert.equal(right[1].v,'');assert.ok(submit(q,String(left[1].c*right[0].c)));
    }
  }
}
for(const [mode,levels] of Object.entries({
  one:[['pair','missing'],['factor','negative'],['transfer','arrangements','content']],
  two:[['diagonal','changed-letter'],['factor','negative'],['transfer','group','content']]
})){
  for(const [level,families] of levels.entries())for(const [i,family] of families.entries()){
    test(mode+' / '+family+' · 1,000 seeded public questions, rendered targets and submitted responses',()=>{
      const rng=rngFrom(31312+level*10+i);
      for(let n=0;n<1000;n++){
        const q=generate(mode,rng,level,family);
        assert.equal(q.family,family);
        if(q.target)checkFactorQuestion(q,mode);else checkShortQuestion(q);
        if(q.options)assert.equal(q.options.filter(o=>submit(q,o)).length,1);
      }
    });
  }
}

test('repeated transfer, arrangements and grouped applications change the public task and its worked result',()=>{
  const rng=rngFrom(20261202);
  for(const [i,mode] of ['one','two'].entries()){
    const seen=new Map();
    for(let count=0;count<60;count++){
      const q=sections[i].practice(rng,2);
      if(!seen.has(q.family))seen.set(q.family,new Set());
      seen.get(q.family).add(q.prompt[1]+onlyText(q.figure(ui)));
      if(count===0)assert.match(onlyText(q.figure(ui)),mode==='one'?/-12\+12x²-10x/:/10m²-11mn-6n²/);
      if(!q.target){checkShortQuestion(q);continue;}
      const canonical=onlyText(q.figure(ui)), entries=parseSum(canonical);
      const letters=mode==='one'?['x']:q.fields?['m','n']:['u','v'];
      const n=(v)=>entries.find(t=>t.v===v)?.c||0;
      let content=entries.reduce((a,t)=>{let b=Math.abs(t.c);while(b)[a,b]=[b,a%b];return a;},0);
      const a=n(letters[0]+'²')/content, b=n(mode==='one'?letters[0]:letters.join(''))/content,
        c=n(mode==='one'?'':letters[1]+'²')/content;
      let solved=false;
      for(let p=1;p<=Math.abs(a)&&!solved;p++)for(let r=-Math.abs(c);r<=Math.abs(c)&&!solved;r++){
        if(!r||a%p||c%r)continue;
        const z=a/p,s=c/r;
        if(p*s+r*z!==b)continue;
        let extra=0;
        if(q.family==='group'){
          extra=n(letters[0])/(content*z);
          if(!Number.isInteger(extra)||s*extra!==n(letters[1])/content)continue;
        }
        const sign=x=>x<0?String(x):'+'+x;
        const right=mode==='one'?'':letters[1];
        const leftFactor='('+p+letters[0]+sign(r)+right+(extra?sign(extra):'')+')';
        const rightFactor='('+z+letters[0]+sign(s)+right+')';
        const negativeFactor=(u,v,t)=>'('+(-u)+letters[0]+sign(-v)+right+(t?sign(-t):'')+')';
        const forms=[content+leftFactor+rightFactor,content+rightFactor+leftFactor,
          content+negativeFactor(z,s,0)+negativeFactor(p,r,extra)];
        const cross=q.fields?[p*s,z*r].filter(x=>x<0):[];
        if(q.fields)assert.equal(cross.length,1);
        solved=forms.every(f=>submit(q,q.fields?[f,cross[0]+'mn']:f));
      }
      assert.ok(solved,'factor discovery from '+canonical);
    }
    for(const [family,set] of seen)assert.ok(set.size>=4,mode+' '+family+' '+set.size);
  }
});
