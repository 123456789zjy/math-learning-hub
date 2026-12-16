'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {build,families}=require('../labs/s1/chapter-09/9.4-profit-and-loss/practice');
const random=seed=>()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);

// Read only the printed givens, in hundredths of a dollar or of a percent.
// The oracle never sees the transaction used to construct the problem.
function read(question,kind) {
  const [zh,en]=question.prompt;
  const quantities=text=>Array.from(text.matchAll(/(\$?)(\d+(?:\.\d+)?)(%?)/g),m=>{
    assert.notEqual(Boolean(m[1]),Boolean(m[3]));
    const [units,cents='']=m[2].split('.');
    assert.ok(cents.length<=2);
    return [100*Number(units)+Number(cents.padEnd(2,'0')),m[1]||m[3]];
  });
  const terms=quantities(en);
  assert.deepEqual(terms,quantities(zh));
  const types=terms.map(pair=>pair[1]).join('');
  const [a,b,c,d]=terms.map(pair=>pair[0]);
  const direction=/at a loss of/.test(en)?-1:/at a profit of/.test(en)?1:0;
  assert.equal(direction,/虧損 [\d$]/.test(zh)?-1:/盈利 [\d$]/.test(zh)?1:0);
  const pct=(from,to)=>10000*(to-from)/from;
  switch(kind){
    case 'amount': assert.equal(types,'$$');return b-a;
    case 'rate': assert.equal(types,'$$');return pct(a,b);
    case 'loss': assert.equal(types,'$$');assert.ok(a>b);return pct(a,b)*-1;
    case 'sale':
      if(!direction){assert.match(en,/break-even/);assert.equal(types,'$');return a;}
      assert.equal(types,'$%');return a+direction*a*b/10000;
    case 'cost': assert.equal(types,'$%');return 10000*a/(10000+direction*b);
    case 'rateFromSale': assert.equal(types,'$$');return pct(a-direction*b,a);
    case 'saleFromAmount': assert.equal(types,'$%');return a*10000/b+direction*a;
    case 'combined': assert.equal(types,'$$$$');return pct(a+c,b+d);
    case 'combinedInverse':
      assert.equal(types,'$%$$');
      return pct(10000*a/(10000+direction*b)+c,a+d);
    default: throw Error('Unexpected type');
  }
}

for(const kind of families.flat())test('9.4 '+kind+' · 1,000 seeded receipts reconstructed in both languages',()=>{
  const unique=new Set(), signs=new Set();
  const currency=['amount','sale','cost','saleFromAmount'].includes(kind);
  for(let seed=1;seed<=1000;seed++){
    const key=Math.imul(0x9e3779b1,seed);
    const q=build(random(key),kind);
    const result=read(q,kind);
    assert.ok(Number.isSafeInteger(result),q.prompt[1]);
    assert.deepEqual(build(random(key),kind).prompt,q.prompt);
    unique.add(q.prompt[1]);
    signs.add(Math.sign(result));
    const decimal=String(result/100), unsigned=String(Math.abs(result)/100);
    const typed=(result<0?'−':result>0?'＋':'')+(currency?'＄':'')+unsigned+(currency?'':'％');
    assert.ok(q.grade([typed]),q.prompt[1]);
    assert.ok(q.grade(decimal));
    assert.ok(q.grade([(currency?'$':'')+(result*3)+'/300'+(currency?'':'%')]));
    if(result) assert.equal(q.grade([-result+'/100']),false);
    for(const wrong of [decimal+(currency?'%':'$'),(currency?'$$':'$')+decimal,decimal+'%%',
      '1/0','1..0','2a','', '  ', '0x0', (result+1)+'/100',decimal+' dollars', '<svg>']){
      assert.equal(q.grade([wrong]),false,wrong);
    }
    assert.ok(!q.grade([])&&!q.grade([decimal,decimal]));
    assert.ok(q.retry);
    for(const lang of [0,1]){
      assert.ok(q.fields[0][lang].includes(currency?'$':'%'));
      const solution=q.solutionHtml({text:t=>t[lang],math:html=>html});
      assert.doesNotMatch(solution,/NaN|undefined|Infinity|÷ 0%|\+ −|\$−/);
      const number=currency?'$'+(Math.abs(result)/100).toFixed(result%100?2:0):unsigned+'%';
      assert.ok(solution.includes((result<0?'−':'')+number),solution);
      assert.notEqual(q.hint[lang],solution);
      assert.ok(q.diagnose(['1/0'])[lang]);
    }
  }
  assert.ok(unique.size>750,kind+' has '+unique.size+' distinct prompts');
  if(['amount','rate','combined','combinedInverse'].includes(kind))assert.equal(signs.size,3);
});
test('9.4 misconceptions lead to distinct feedback, with exact matches taking priority',()=>{
  const pick=kind=>build(()=>0,kind);
  const rate=build(()=>0.2,'rate'), {c,s}=rate.facts;
  assert.ok(s!==c);
  assert.match(rate.diagnose([(s-c)*100+'/'+s])[1],/denominator/);
  assert.match(pick('loss').diagnose(['−5%'])[1],/size/);
  const d=pick('saleFromAmount');
  assert.match(d.diagnose([String(d.facts.d/d.facts.p)])[1],/cost/);
  for(const name of ['combined','combinedInverse']){
    const pair=pick(name);
    assert.ok(pair.grade(['−4%']));
    assert.match(pair.diagnose(['0'])[1],/averaging/);
  }
});
