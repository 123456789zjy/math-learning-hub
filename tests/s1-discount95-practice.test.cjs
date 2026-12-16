'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {build,families}=require('../labs/s1/chapter-09/9.5-discount/practice');
const seeded=s=>()=>((s=(Math.imul(s,1664525)+1013904223)>>>0)/4294967296);
const units={saved:'$$',discount:'$$',paid:'$%',change:'$$',marked:'$%',unpaid:'$%',fromSaved:'$%',
  profit:'$$$',markup:'$%%',fixed:'$%$',targetMark:'$%%',targetRate:'$%$'};

// Reconstruct only from printed numbers and units in dollars/percent.
// The test works in hundredths with integer arithmetic and checks the
// divisibility of each amount before using it in a later step.
function read(prompt,kind) {
  const [zh,en]=prompt;
  function scan(sentence) {
    return Array.from(sentence.matchAll(/(\$?)(\d+)(?:\.(\d+))?(%?)/g),([,dollar,whole,part='',pct])=>{
      assert.notEqual(Boolean(dollar),Boolean(pct),sentence);
      assert.ok(part.length<=2,sentence);
      return [100*Number(whole)+Number(part.padEnd(2,'0')),dollar||pct];
    });
  }
  const terms=scan(en);
  assert.deepEqual(terms,scan(zh),en);
  assert.equal(terms.map(t=>t[1]).join(''),units[kind],en);
  const [x,y,z]=terms.map(t=>t[0]);
  const whole=(n,d)=>{
    assert.ok(Number.isSafeInteger(n) && Number.isSafeInteger(d) && d>0 && n%d===0,en);
    return n/d;
  };
  const portion=(base,p)=>whole(base*p,10000);
  const share=(v,base)=>whole(10000*v,base);
  const direction=/loss of/.test(en)?-1:/profit of/.test(en)?1:0;
  assert.equal(direction,/打算蝕/.test(zh)?-1:/打算賺/.test(zh)?1:0);
  if(kind.startsWith('target'))assert.ok(direction);
  switch(kind) {
    case 'saved': assert.ok(x>=y);return x-y;
    case 'discount': return 10000-share(y,x);
    case 'paid': return x-portion(x,y);
    case 'change': return share(y,x)-10000;
    case 'marked': return whole(10000*x,10000-y);
    case 'unpaid': return whole(x*y,10000-y);
    case 'fromSaved': return whole(x*(10000-y),y);
    case 'profit': assert.ok(y>=z);return share(z,x)-10000;
    case 'markup': {
      const extra=portion(x,y);
      return extra-portion(x+extra,z);
    }
    case 'fixed': return y-share(z,x);
    case 'targetMark': return whole(x*(10000+direction*y),10000-z);
    case 'targetRate': return 10000-share(x+direction*portion(x,y),z);
    default: throw Error('Unrecognised question family');
  }
}

for (const kind of families.flat()) test('9.5 '+kind+' · reconstruct 1,000 bilingual questions from visible givens',()=>{
  const currency=['saved','paid','marked','unpaid','fromSaved','markup','targetMark'].includes(kind);
  const distinct=new Set(), signs=new Set();
  for(let seed=1;seed<=1000;seed++){
    const key=Math.imul(0x9e3779b1,seed), q=build(seeded(key),kind);
    const v=read(q.prompt,kind);
    assert.deepEqual(build(seeded(key),kind).prompt,q.prompt);
    distinct.add(q.prompt[1]);signs.add(Math.sign(v));
    if(kind==='change')assert.ok(v<=0);
    if(['discount','targetRate'].includes(kind))assert.ok(v>=0 && v<=10000);
    if(currency && kind!=='markup')assert.ok(v>=0);
    const typed=(v<0?'−':v>0?'＋':'')+(currency?'＄':'')+Math.abs(v)/100+(currency?'':'％');
    const fraction=(currency?'$':'')+3*v+'/300'+(currency?'':'%');
    assert.ok(q.retry && q.grade([typed]) && q.grade([fraction]) && q.grade(String(v/100)),q.prompt[1]);
    assert.equal(q.diagnose([typed]),null);
    if(v)assert.equal(q.grade([-v+'/100']),false);
    for(const wrong of [(v+1)+'/100',v/100+(currency?'%':'$'), '$$'+v/100, v/100+'%%','', '1/0','1e5',
      v/100+' dollars', '2..0', '<b>2</b>', '±1', [], [typed,typed]]) {
      assert.equal(q.grade(wrong),false,String(wrong));
      assert.ok(q.diagnose(wrong).every(Boolean));
    }
    for (const lang of [0,1]) {
      const lines=[];
      const solution=q.solutionHtml({text:t=>t[lang],math:expr=>{lines.push(expr);return expr;}});
      assert.doesNotMatch(solution,/NaN|undefined|Infinity|÷ 0%|\+ −|\$−|−\$0(?:\D|$)(?!\d)/);
      assert.ok(q.fields[0][lang].includes(currency?'$':'%'));
      assert.doesNotMatch(q.hint[lang],/[=$%]/);
      const end=(currency?'$'+(Math.abs(v)/100).toFixed(v%100?2:0):Math.abs(v)/100+'%');
      const signed=['change','profit','fixed','markup'].includes(kind);
      assert.ok(lines.at(-1).endsWith(' = '+(v<0?'−':v>0&&signed?'+':'')+end),solution);
    }
  }
  assert.ok(distinct.size>500,kind+' has '+distinct.size+' distinct prompts');
  if(['profit','fixed','markup'].includes(kind))assert.equal(signs.size,3);
});

test('9.5 payment vs saving, wrong denominator, signs, intermediate answers and mixed rates',()=>{
  const pick=(kind,n=.41)=>build(()=>n,kind);
  // M = $240, S = $180. At 50% the same amount plays both roles.
  const receipt=(kind,idx)=>{
    const values=[.25,.9,idx/18];
    return build(()=>values.shift()??0,kind);
  };
  const d=receipt('discount',9);
  assert.ok(d.grade('25%'));
  assert.match(d.diagnose('75%')[1],/share paid/);
  assert.match(d.diagnose('100/3%')[1],/selling price/);
  assert.match(receipt('change',9).diagnose('25')[1],/direction/);
  assert.ok(receipt('saved',14).grade('$120'));
  const q=pick('unpaid');
  const [,price,pct]=q.prompt[1].match(/\$([\d.]+).*?([\d.]+)%/);
  const cents=Math.round(100*Number(price));
  assert.match(q.diagnose(cents+'/'+(100-Number(pct)))[1],/marked price/);
  assert.match(q.diagnose(Math.round(10*cents*pct)+'/100000')[1],/fraction of the payment/);
  const raised=pick('markup',0);
  assert.ok(raised.grade('0'));
  assert.match(raised.diagnose('2')[1],/different bases/);
  const fixed=pick('fixed',0);
  assert.match(fixed.diagnose('-8')[1],/dollars/);
  assert.match(fixed.diagnose('-14')[1],/cash change/);
  const fifty=pick('fromSaved',.8);
  assert.ok(fifty.grade('340'));
  assert.match(fifty.diagnose('680')[1],/marked price/);
  const half=pick('fromSaved',.06);
  assert.match(half.prompt[1],/7\.5%/);
  assert.match(half.diagnose('264/37')[1],/percentage saved or paid/);
});
