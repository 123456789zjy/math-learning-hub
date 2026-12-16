// node --test tests/s1-percent91.test.cjs
const {test}=require('node:test');
const assert=require('node:assert/strict');
const dir='../labs/s1/chapter-09/9.1-percentages-review/';
const {conversion:c,teams,N,section}=require(dir+'percent');
const {initial,evaluate,operations}=require(dir+'operations');
const {kinds,build,generate}=require(dir+'practice');
const equal=([n,d],a,b=1)=>assert.equal(n*BigInt(b),BigInt(a)*d);
const seed=i=>()=>((i=(1664525*i+1013904223)>>>0)/4294967296);
const ui={t:z=>z,text:([z])=>z,svg:html=>html,button:()=>'',select:()=>'',range:()=>'',reveal:()=>'',visible:()=>true};
test('Each tenth of a cell is recoverable from percentage, decimal, ratio and its magnified board',()=>{
  for(let i=0;i<=5000;i++){
    const a=c.act(c.initial(),'percent',i/10);
    assert.equal(a.ticks,i);assert.equal(a.cell,Math.max(0,Math.ceil(i/10)-1));
    assert.equal(c.act(c.initial(),'decimal',i/1000).ticks,i);
    assert.equal(c.act(c.initial(),'fraction',i+'/1000').ticks,i);
    const html=c.render(a,ui);
    const totals=[...html.matchAll(/data-board-start="(\d+)" data-tenths="(\d+)"/g)];
    assert.equal(totals.length,2);
    assert.equal(+totals[0][1]+Number(totals[0][2])+Number(totals[1][2]),i);
    assert.equal(Number(html.match(/data-filled="(\d+)"/)[1]),i-10*a.cell);
  }
  const s=c.initial();
  for(const bad of ['-1/4','100/0','1/3','5.01','<b>1</b>','5/0','']){
    const n=c.act(s,'fraction',bad);assert.equal(n.error,true);assert.equal(n.ticks,s.ticks);
  }
  const t=c.move(s,'boards',[434,106]);assert.equal(t.ticks,1250);
  const one=c.move(s,'boards',[40,54]);assert.equal(c.move(one,'fine',[354,42]).ticks,6);
  assert.equal(c.act(s,'decimal','0.6').ticks,600);
  assert.equal(c.act(s,'fraction','9/8').ticks,1125);
  assert.equal(c.act(s,'decimal','4.2').ticks,4200);
  assert.equal(c.act(s,'percent','421').ticks,4210);
  assert.equal(c.act(c.act(s,'units','0'),'fine',10).ticks,10);
});
test('The larger shot count need not have the higher rate. Equal rates stay equal.',()=>{
  const s=teams.initial(),t=teams.act(s,'tb',15);
  assert.match(teams.render(s,ui),/乙的命中率較高/);
  assert.match(teams.render(t,ui),/兩組一樣準/);
  assert.match(teams.render(teams.act(t,'tb',16),ui),/56.25%/);
  for(let n=1;n<=20;n++)for(let k=0;k<=n;k++){
    const m={...s,b:k,tb:n},html=teams.render(m,ui);
    assert.ok(html.includes(k*20===12*n?'兩組一樣準':k*20>12*n?'乙的命中率較高':'甲的命中率較高'));
    assert.equal(teams.move(m,'b',[570]).b,n);
    assert.equal(teams.move(m,'b',[30]).b,0);
    if(k)assert.equal(teams.move(m,'b',[30+27*(k-0.5)]).b,k);
    assert.deepEqual(teams.act(m,'tb',Math.max(0,k-1)),m);
  }
});
test('Switching the operator leaves both operands unchanged. Percentage factors are applied separately.',()=>{
  for(let a=0;a<=200;a+=5)for(let b=0;b<=200;b+=5){
    const get=op=>evaluate({...initial(),op,a,b}).value;
    equal(get('+'),a+b,100);equal(get('−'),a-b,100);
    equal(get('×'),a*b,10000);
    if(b)equal(get('÷'),a,b);else assert.equal(get('÷'),null);
  }
  equal(evaluate(initial('remainder')).value,55,100);
  const m=operations.move(initial('remainder'),'a',[555]);
  assert.equal(m.a+m.b,100);
  equal(evaluate(initial('signed')).value,-320);
  equal(evaluate(initial('bracket')).value,60);
  equal(evaluate({...initial('bracket'),op:'÷'}).value,320,3);
  assert.equal(evaluate({...initial('bracket'),op:'÷',p:100}).value,null);
});
test('Solve and substitute in opposite directions. Zero factors are explicit.',()=>{
  const s=initial('inverse');
  assert.equal(evaluate(s).forward,null);equal(evaluate({...s,trial:56.25}).forward,703125,10000);equal(evaluate(s).value,60);
  equal(evaluate({...s,trial:60}).forward,75);
  equal(evaluate({...s,op:'÷',trial:60}).forward,48);
  equal(evaluate({...s,op:'÷'}).value,9375,100);
  equal(evaluate({...s,op:'÷',sign:'−',p:20,n:65}).value,52);
  const zero={...s,p:100,sign:'−'};
  assert.equal(evaluate(zero).error,'none');
  assert.equal(evaluate({...zero,n:0}).error,'any');
  assert.equal(evaluate({...zero,op:'÷'}).error,'division');
  for(const sign of ['−','+'])for(let p=0;p<=200;p++){
    if(p===100&&sign==='−')continue;
    const k=sign==='−'?100-p:100+p;
    equal(evaluate({...s,p,sign}).value,7500,k);
    equal(evaluate({...s,p,sign,op:'÷'}).value,75*k,100);
  }
});
test('9.1 every nonzero factor accepts its exact inverse as a trial',()=>{
  const base=initial('inverse');
  for(const sign of ['−','+'])for(let p=0;p<=200;p++){
    if(p===100&&sign==='−')continue;
    for(const op of ['×','÷'])for(const n of [0,1,75,399,400]){
      const state={...base,n,p,sign,op};
      const multiplier=sign==='−'?100-p:100+p;
      const trial=op==='×'?(100*n)+'/'+multiplier:(n*multiplier)+'/100';
      const checked=operations.act(state,'trial',trial);
      assert.equal(checked.trialError,false,trial);
      equal(evaluate(checked).forward,n);
    }
  }
  const typed=operations.act(base,'trial','−40000');
  for(const value of ['1/0','40000.01','−40001','<i>1</i>','1/1000001']){
    const rejected=operations.act(typed,'trial',value);
    assert.equal(rejected.trialError,true);
    assert.equal(rejected.trial,typed.trial);
  }
  assert.equal(operations.act(typed,'trial','').trial,null);
});
function check(q){
  const {kind,ticks,w,a,b,p,op,sign,n}=q.facts;
  const expected=q.expected;
  const html=q.figure();
  assert.doesNotMatch(html+q.solutionHtml(),/undefined|NaN|Infinity|\+ −|− −|Math\.|[0-9]\*\*/);
  assert.ok(q.grade(q.answer));assert.ok(!q.grade(''));assert.ok(!q.grade('1/0'));assert.ok(!q.grade('999999'));
  if(kind==='decimal'||kind==='fraction'){
    assert.ok(html.includes(ticks/10+'%'));equal(expected,ticks,1000);
    if(kind==='fraction'){
      assert.ok(!q.grade((expected[0]*2n)+'/'+(expected[1]*2n)));
      assert.match(q.diagnose((expected[0]*2n)+'/'+(expected[1]*2n))[0],/約至最簡/);
    }
  }else if(kind==='percent'||kind==='mixed'){
    if(kind==='percent'){assert.ok(html.includes('>'+ticks/1000+'<'));equal(expected,ticks,10)}
    else{assert.ok(html.includes('<span>'+a+'</span><span>'+b+'</span>'));equal(expected,(w*b+a)*100,b)}
    assert.ok(q.grade(q.answer.slice(0,-1)));assert.ok(!q.grade(q.answer+'%'));return;
  }else if(kind==='remainder'){
    assert.ok(html.includes('1 − '+a+'% − '+b+'%'));equal(expected,100-a-b,100);
  }else{
    assert.ok(html.includes(n)&&html.includes(op)&&html.includes(Math.abs(p)+'%'));
    const k=kind==='signed'?p:sign==='+'?100+p:100-p;
    if((op==='×')===(kind==='inverse'))equal(expected,n*100,k);
    else equal(expected,n*k,100);
  }
  assert.ok(!q.grade(q.answer+'%'));
}
for(const kind of kinds.flat())test(kind+': 250 reproducible cases checked by independent cross multiplication',()=>{
  const random=seed(91),unique=new Set();
  for(let i=0;i<250;i++){
    const q=build(generate(random,kind));check(q);unique.add(q.figure());
  }
  assert.ok(unique.size>75);
});
test('Section-level dispatch and erratum',()=>{
  for(let level=0;level<=2;level++){
    const r=seed(19+level),seen=new Set();
    for(let i=0;i<200;i++){const q=section.practice(r,level);check(q);seen.add(q.facts.kind)}
    assert.deepEqual([...seen].sort(),[...kinds[level]].sort());
  }
  const q=build({kind:'percent',ticks:4200});
  assert.ok(q.grade('420%'));assert.ok(!q.grade('421%'));assert.ok(q.grade('４２０％'));
  assert.ok(N.same(q.expected,N.frac(420)));
});
