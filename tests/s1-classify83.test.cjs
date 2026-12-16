const assert=require('node:assert/strict');
const test=require('node:test');
const {ribbon,sorting,cards,totals,reading,X}=require('../labs/s1/chapter-08/8.3-classifying-data/classify.js');
const {levels,build}=require('../labs/s1/chapter-08/8.3-classifying-data/practice.js');
test('S83a–b ruler positions, package sizes, reading precision and cancellation',()=>{
  const initial=ribbon.initial();
  for(let cm=0;cm<=400;cm++){
    const moved=ribbon.move(initial,'cut',[50+1.5*cm,189]);
    assert.equal(moved.cm,cm);
    assert.equal(X(cm),50+cm*1.5);
    assert.deepEqual(ribbon.act(initial,'length',cm/100),moved);
    for(const unit of [25,50,100]){
      const s=ribbon.act(moved,'unit',unit);
      let whole=0,count=0;
      while(whole+unit<=cm){whole+=unit;count++}
      assert.deepEqual(totals(s),{whole,count,gap:cm-whole});
      assert.equal(s.cm,cm);
    }
    [100,10,1].forEach((p,i)=>{
      assert.equal(reading(cm,p),(Math.round(cm/p)*p/100).toFixed(i)+' m');
    });
  }
  for(const bad of [NaN,'',-1,4.01,3.775,Infinity])assert.equal(ribbon.act(initial,'length',bad),initial);
  assert.equal(ribbon.dropAt('cut',[701,33]),false);
  const marked=ribbon.act(ribbon.act(initial,'length',2.14),'mark');
  const b=ribbon.act(marked,'length',2.36);
  assert.equal(b.mark,214);
  assert.deepEqual([100,10,1].map(p=>[reading(b.mark,p),reading(b.cm,p)]),[['2 m','2 m'],['2.1 m','2.4 m'],['2.14 m','2.36 m']]);
  assert.equal(reading(250,100),'3 m');
});
test('S83c open classification, regroup, invalid target and no leakage on focus changes',()=>{
  assert.deepEqual(cards.map(c=>c.type),['discrete','continuous','discrete','continuous','discrete','continuous','discrete','continuous']);
  const start=sorting.initial(),wrong=sorting.act(start,'place','continuous');
  const changed=sorting.act(wrong,'drop','1|discrete');
  assert.deepEqual(changed.placed,{0:'continuous',1:'discrete'});
  assert.equal(sorting.clearRevealsOnChange(wrong,changed),true);
  assert.equal(sorting.act(changed,'drop','2|unknown'),changed);
  assert.equal(sorting.act(changed,'drop','10|continuous'),changed);
  assert.equal(sorting.act(changed,'place','continuous').placed[1],'continuous');
});
function expected(prompt,answers,kind){
  const first=regex=>answers.findIndex(v=>regex.test(v));
  if(kind==='general')return first(prompt.startsWith('Actual')?/Continuous/:/Discrete/);
  if(kind==='match'){
    const unit=prompt.split(' ').at(-1);
    return first({s:/sprint/,g:/egg/,cm:/seedling/,mL:/juice/}[unit]);
  }
  const display=prompt.includes('on the display');
  if(kind==='recorded')return first(display?/Discrete/:/Continuous/);
  if(kind==='why')return first(display?/restricted/:/any value/);
  const cents=v=>Math.round(parseFloat(v)*100);
  const each=cents(prompt.match(/is ([\d.]+)/)[1]);
  const match=answers.map(a=>cents(a)%each===0);
  assert.equal(match.filter(Boolean).length,kind==='exception'?2:1);
  return match.indexOf(kind==='possible');
}
for(const kind of levels.flat()){
  test('S83d visible-givens reconstruction · '+kind+' × 200',()=>{
    let seed=0xa833;
    const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    const variants=new Set();
    for(let i=0;i<200;i++){
      const q=build(random,kind),english=q.options.map(o=>o[1]);
      const expectedIndex=expected(q.prompt[1],english,kind);
      assert.ok(expectedIndex>=0);
      assert.equal(String(expectedIndex),q.answer);
      assert.doesNotMatch(JSON.stringify([q.prompt,q.options,q.solution]),/undefined|NaN/);
      for(let lang=0;lang<2;lang++)assert.equal(new Set(q.options.map(a=>a[lang])).size,q.options.length);
      q.options.forEach((answer,j)=>assert.equal(q.grade(answer),j===expectedIndex));
      assert.equal(q.grade(['','']),false);
      variants.add(q.prompt[1]);
      if(process.env.MLH_SAMPLES && i<5)console.log([kind,q.prompt[1],english.join(' / '),english[expectedIndex],q.solution[1]].join(' | '));
    }
    assert.ok(variants.size>20,variants.size);
  });
}
for(const kind of ['possible','exception']){
  test('S83d '+kind+' rank, option placement and numerical explanations × 1000',()=>{
    let seed=0x830c;
    const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
    const positions=Array.from({length:3},()=>[0,0,0]);
    const cents=value=>Math.round(parseFloat(value)*100);
    for(let trial=0;trial<1000;trial++){
      const q=build(random,kind);
      const each=cents(q.prompt[1].match(/is ([\d.]+)/)[1]);
      const totals=q.options.map(a=>cents(a[1]));
      assert.equal(new Set(totals).size,3);
      const correct=totals.map(value=>(value%each===0)===(kind==='possible'));
      assert.equal(correct.filter(Boolean).length,1);
      const index=correct.indexOf(true),chosen=totals[index];
      positions[totals.filter(n=>n<chosen).length][index]++;
      q.options.forEach((answer,i)=>{
        assert.equal(q.grade(answer),correct[i]);
        if(kind==='exception'&&!correct[i]){
          const diagnosis=q.diagnose([...answer]);
          for(const text of diagnosis)assert.equal(parseInt(text,10)*each,totals[i]);
        }
      });
      const proof=[...q.solution[1].matchAll(/(\d+)(?: packages)? give ([\d.]+)/g)];
      assert.equal(proof.length,kind==='possible'?1:2);
      for(const [,count,amount] of proof)assert.equal(+count*each,cents(amount));
      if(kind==='possible')assert.equal(cents(proof[0][2]),chosen);
      else{
        assert.equal(+proof[0][1]+1,+proof[1][1]);
        assert.ok(cents(proof[0][2])<chosen && chosen<cents(proof[1][2]));
        assert.ok(q.solution[1].includes(q.options[index][1]+' lies between them'));
      }
    }
    console.log(kind,'min/median/max × choice positions',positions);
    assert.ok(positions.flat().every(count=>count>=70&&count<=155));
  });
}
