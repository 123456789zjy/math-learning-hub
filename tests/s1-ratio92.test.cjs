const assert=require('node:assert/strict'),test=require('node:test');
const dir='../labs/s1/chapter-09/9.2-percentage-problems/';
const {trio,compare,groups,remainder,triple,comparison,given,teams,fabric,show}=require(dir+'ratio');
const {build,levels}=require(dir+'practice');
const {grade}=require('../assets/shared/review-mock');

const eq=([a,b],n,d=1)=>assert.equal(a*BigInt(d),b*BigInt(n));
const seed=s=>()=>((s=(Math.imul(1664525,s)+1013904223)>>>0)/2**32);
test('S92a solve for any quantity with the same givens, preserve exact values or request a new example',()=>{
  let s=trio.initial();
  eq(triple(s).p,75,2);
  for(const mode of ['whole','part','rate']){
    const n=trio.act(s,'mode',mode);
    assert(trio.clearRevealsOnChange(s,n));
    assert.equal(n.mode,mode);assert.equal(n.p,37.5);
    eq(triple(n).base,120);eq(triple(n).part,45);
    s=n;
  }
  for(const [base,part] of [[0,100],[3,1],[5,20],[2,0.1],[120,120.1]]){
    const orig={...s,base,part},next=trio.act(orig,'mode','whole');
    if(base===2)assert.equal(next.p,5);
    else{
      assert.equal(next.pending,'whole');assert.equal(next.mode,'rate');
      assert.equal(trio.act(next,'cancel').base,base);assert.equal(trio.act(next,'example').mode,'whole');
    }
  }
  eq(triple({...s,mode:'whole',part:54,p:150}).base,36);
  assert.equal(triple({...s,base:0}).p,null);
  for(const part of [0,54])assert.equal(triple({...s,mode:'whole',part,p:0}).base,null);
  eq(triple({...s,mode:'part',base:0}).part,0);
  const random=seed(901);
  for(let i=0;i<1000;i++){
    const [b,k,p]=Array.from({length:3},()=>Math.floor(random()*2001));
    const test={base:b/10,part:k/10,p:p/10};
    if(b)eq(triple({...test,mode:'rate'}).p,k*100,b);
    eq(triple({...test,mode:'part'}).part,b*p,10000);
    if(p)eq(triple({...test,mode:'whole'}).base,k*100,p);
  }
});

test('S92b the reference follows the pin, not the longer bar',()=>{
  const orig=compare.initial();
  eq(comparison(orig).p,150);
  for(const ref of ['a','b']){
    const s=compare.act(orig,'ref',ref);
    assert(!compare.clearRevealsOnChange(orig,s));assert.equal(s.a,80);assert.equal(s.b,120);
    const c=comparison({...s,kind:'gap'});assert.equal(c.delta,40);
    eq(c.p,4000,s[ref]);
  }
  const f=comparison({...orig,ref:'b'}).p;
  assert.match(show(f),/^66 .*2.*3/);
  eq(given({...orig,mode:'findA'}).answer,120);
  eq(given({...orig,mode:'findB'}).answer,90);
  assert.equal(given({...orig,mode:'findA',p:100}).answer,null);
  for(let a=0;a<=200;a+=5)for(let b=0;b<=200;b+=5)for(const ref of ['a','b']){
    const r=ref==='a'?a:b,v=a+b-r;
    for(const kind of ['gap','of']){
      const {p}=comparison({...orig,a,b,kind,ref});
      if(r===0)assert.equal(p,null);
      else eq(p,(kind==='gap'?Math.abs(b-a):v)*100,r);
    }
  }
});

test('S92c both teams, complements, subgroup denominators, integral draggable boundaries',()=>{
  const orig=groups.initial();
  eq(teams(orig).p,75);eq(teams({...orig,scope:'b'}).p,25);
  const merged={...orig,scope:'all'};
  eq(teams(merged).p,45);eq(teams({...merged,b:40}).p,50);
  eq(teams({...merged,a:20,b:80,p:80,q:20}).p,32);
  for(let a=20;a<=100;a+=20)for(let b=20;b<=100;b+=20)
    for(let p=0;p<=100;p+=5)for(let q=0;q<=100;q+=5){
      const model={...merged,a,b,p,q},wanted=a*p+b*q;
      const expected=teams(model);
      assert(Number.isInteger(expected.target));assert.equal(expected.target*100,wanted);
      eq(expected.p,wanted,a+b);eq(teams({...model,what:'rest'}).p,100*(a+b)-wanted,a+b);
      assert.equal(groups.move(origWithSize(a),'p',[60+4.8*a*p/100]).p,p);
      assert.equal(groups.act(model,'hatB',String(b*(100-q)/100)).q,100-q);
    }
  function origWithSize(a){return {...orig,a}}
});

test('S92d redistribute two segments and drag the second endpoint through boundary cases',()=>{
  const s=remainder.initial();eq(fabric(s).total,120);eq(fabric(s).piece,42);
  const n=remainder.move(s,'first',[204]);eq(fabric(n).total,120);eq(fabric(n).piece,36);
  eq(fabric(remainder.move(n,'last',[444])).total,240);
  const collapsed=remainder.move(n,'last',[0]);
  eq(fabric(collapsed).piece,0);assert.equal(collapsed.first,collapsed.last);
  assert.equal(fabric({...s,last:100}).total,null);
  for(let first=0;first<=100;first++)for(let last=first;last<=100;last++){
    const {total,piece}=fabric({...s,first,last});
    if(last===100){assert.equal(total,null);assert.equal(piece,null)}
    else{eq(total,4800,100-last);eq(piece,48*(last-first),100-last)}
  }
});

// Recompute from the printed givens. No dependence on the four display models or their formulas.
const solve={
  rate:({base,part})=>100*part/base,
  part:({base,p})=>p*base/100,
  other:({base,part})=>100-100*part/base,
  whole:({part,p})=>part*100/p,
  difference:({a,b})=>Math.abs(100*b/a-100),
  pool:({a,b,r,q})=>(a*r+b*q)/(a+b),
  nested:({total,p,q})=>total*p*(100-q)/10000,
  remainder:({a,b,left})=>left*b/(100-a-b),
  inverse:({p,b})=>b*100/(100-p)
};
for(const kind of levels.flat())test('S92e '+kind+' · 1,000 deterministic cases',()=>{
  const unique=new Set();
  for(let i=1;i<=1000;i++){
    const q=build(seed(i*65713),kind),want=solve[kind](q.facts);
    unique.add(q.prompt[0]);
    assert(Number.isInteger(want));assert.equal(Number(q.answer),want);
    for(const value of Object.values(q.facts)){
      assert(Number.isInteger(value));
      q.prompt.forEach(prompt=>assert(prompt.includes(String(value)),prompt+' omitted '+value));
    }
    const mark=raw=>grade({source:'upper',q},raw);
    assert(mark(String(want)));assert(mark((want*3)+'/3'));
    assert(mark(String(want)+({people:'人',tickets:'張'}[q.unit]||q.unit)));
    assert(!mark(want+(q.unit==='%'?'cm':'%')));
    assert(!mark(String(want+1)));assert(!mark(''));assert(!mark('2/0'));
    const reason=q.diagnose(String(want+2));assert(reason[0]&&reason[1]);
    for(const lang of [0,1]){
      const sol=q.solutionHtml({t:(...words)=>words[lang]});
      assert(sol.includes('= '+want));assert.doesNotMatch(sol,/NaN|undefined|Infinity/);
    }
  }
  assert(unique.size>=100,'Only '+unique.size+' distinct prompts');
});
