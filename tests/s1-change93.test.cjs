'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {solve,consecutive,scaleFor,xOf,transition,comparison,successive}=require('../labs/s1/chapter-09/9.3-percentage-change/change');
const {build,families}=require('../labs/s1/chapter-09/9.3-percentage-change/practice');
const rng=seed=>()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/4294967296);
const same=([n,d],a,b=1)=>assert.equal(n*BigInt(b),d*BigInt(a));

test('9.3 derive the denominator from the starting value, including boundaries',()=>{
  for(let a=0;a<=240;a++)for(let b=0;b<=240;b++){
    const {d,rate}=solve({mode:'direct',original:a,current:b});
    assert.equal(d,b-a);
    if(a)same(rate,100*(b-a),a);
    else assert.equal(rate,null);
  }
});
test('9.3 forward and both inverses satisfy the defining equations on every slider setting',()=>{
  for(let p=-100;p<=200;p++){
    for(let x=0;x<=240;x++){
      const f=solve({mode:'apply',original:x,p});
      same(f.d,x*p,100);
      same(f.b,x*(100+p),100);
      const r=solve({mode:'reverse',current:x,p});
      if(p===-100||!x)assert.equal(r.status,p===-100&&!x?'many':'none');
      else{
        same(r.b,x);
        same(r.a,100*x,100+p);
        same(r.d,x*p,100+p);
      }
    }
    for(let d=-240;d<=240;d++){
      const r=solve({mode:'delta',delta:d,p});
      if(d*p<=0)assert.equal(r.status,!p&&!d?'many':'none');
      else{
        same(r.d,d);
        same(r.a,100*d,p);
        same(r.b,(100+p)*d,p);
      }
    }
  }
  same(solve({mode:'reverse',current:24,p:-20}).a,30);
  same(solve({mode:'delta',delta:-24,p:-20}).a,120);
});
test('9.3 the second base must be the increased amount',()=>{
  for(let a=1;a<=160;a++)for(let p=0;p<=100;p++){
    const {more,loss,final}=consecutive({original:a,p});
    same(more,a*(100+p),100);same(loss,a*p*(100+p),10000);
    same(final,a*(10000-p*p),10000);
  }
});
test('9.3 a drag does not change its own scale or its other givens',()=>{
  for(const [mod,key,lo,hi,mode] of [
    [transition,'original',0,240,'direct'],[transition,'current',0,240,'reverse'],
    [transition,'original',0,240,'apply'],[transition,'delta',-240,240,'delta'],
    [comparison,'c',1,240,'compare'],[successive,'original',1,160,'successive']
  ]){
    const s={...mod.initial(),mode,p:mode==='apply'?200:20};
    const scale=scaleFor(s);
    for(let value=lo;value<=hi;value++){
      const copy=mod.move(s,key,[xOf(value,scale),26]);
      assert.deepEqual(copy,{...s,[key]:value});
      assert.deepEqual(scaleFor(copy),scale);
    }
    assert.equal(mod.act(s,key,lo-1),s);assert.equal(mod.act(s,key,hi+.1),s);
  }
});

// Read the actual questions, independently of facts or generated keys.
// Values are in hundredths, including the signed percentage in hundredths of a percent.
function answer(q,kind) {
  const [zh,en]=q.prompt;
  const read=text=>Array.from(text.matchAll(/\d+(?:\.\d+)?/g),m=>Math.round(100*Number(m[0])));
  const nums=read(en);
  assert.deepEqual(read(zh),nums);
  const [a,b]=nums;
  if(kind==='difference')return [b-a];
  if(kind==='rate'||kind==='magnitude'){
    const change=10000*(b-a)/a;
    return [kind==='rate'?change:Math.abs(change)];
  }
  const sign=/decreased/.test(en)?-1:/increased/.test(en)?1:0;
  assert.equal(sign,/減少/.test(zh)?-1:/增加/.test(zh)?1:0);
  if(kind==='apply')return [a*(10000+sign*(b||0))/10000];
  if(kind==='reverse')return [10000*(b||a)/(10000+sign*(b?a:0))];
  const before=a*10000/b;
  return [before,before+sign*a];
}
for(const kind of families.flat())test('9.3 '+kind+' · 1,000 seeded bilingual problems solved from the visible givens',()=>{
  const unique=new Set();
  for(let seed=1;seed<=1000;seed++){
    const random=rng(Math.imul(seed,0x9e3779b1));
    const q=build(random,kind),answers=answer(q,kind);
    const pct=kind==='magnitude'||kind==='rate';
    assert.deepEqual(q.prompt,build(rng(Math.imul(seed,0x9e3779b1)),kind).prompt);
    assert.equal(answers.length,q.fields.length);
    assert.ok(answers.every(Number.isInteger));
    if(!pct&&q.prompt[0].includes('人數'))assert.ok(answers.every(n=>n%100===0));
    unique.add(q.prompt[1]);
    const typed=answers.map(n=>String(n/100).replace('-','−')+(pct?'％':''));
    assert.ok(q.grade(typed),JSON.stringify({answers,prompt:q.prompt}));
    assert.ok(q.grade(answers.map(n=>(n>0?'+':'')+2*n+'/200')));
    if(answers[0]!==0)assert.ok(!q.grade(answers.map(n=>String(-n/100))));
    assert.ok(!q.grade(typed.slice(0,-1)));
    for(const wrong of ['1/0',' ', '1.2.3','<img>', '5%%',String(answers[0]/100+.01)]){
      assert.ok(!q.grade([wrong,...typed.slice(1)]));
    }
    if(!pct)assert.ok(!q.grade(typed.map(v=>v+'%')));
    for(let i=0;i<2;i++){
      const shown=q.solutionHtml({text:t=>t[i],math:s=>s});
      assert.doesNotMatch(shown,/Infinity|NaN|undefined|÷ 0%|\+ −/);
      const unit = q.prompt[i].match(/\d+ (kg|L|m|人|people)/u)[1];
      assert.equal(shown.split(' '+unit+'</div>').length-1,
        ['reverse','delta'].includes(kind)?2:1, shown);
      for(const n of answers)assert.ok(shown.includes(String(n/100).replace('-','−')),shown);
    }
  }
  assert.ok(unique.size>750,unique.size+' distinct prompts');
});
