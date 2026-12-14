// Solve the displayed question independently and test the shown working.
// No answer fields, symbolic parser or SchoolNumbers operations are used here.
const test=require('node:test');
const assert=require('node:assert/strict');
const {exact}=require('./s1-sequence-review.cjs');
const bank=require('../assets/shared/s1-foundations-questions');
let seed=241214;
const random=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/2**32);
function linear(html){
  return html.replace(/<i>(.)<\/i>/g,'$1').replaceAll('−','-').replaceAll('<br>','\n')
    .replace(/<span class="frac"><span>([^<]+)<\/span><span>([^<]+)<\/span><\/span>/g,'(($1)÷($2))')
    .replace(/<sup>2<\/sup>/g,'²').replaceAll(' cm','');
}
function at(expression,[n,d]=[0,1]){
  return exact(expression.replace(/(\d)(?=[xl(])/g,'$1×').replace(/[xl]/g,'('+n+'÷'+d+')'));
}
const equal=([u,v],[x,y])=>u*y===v*x;
function holds(equation,pair){
  const [left,right]=equation.split(' = ');
  return equal(at(left,pair),at(right,pair));
}
function root(line){
  // A one-unit change measures the signed change between the two sides.
  const [left,right]=line.split(' = ');
  const gap=k=>{
    const [a,b]=at(left,[k,1]),[c,d]=at(right,[k,1]);
    return [a*d-b*c,b*d];
  };
  const [p,q]=gap(0),[s,t]=gap(1);
  const n=-p*t,d=q*s-p*t;
  assert(d!==0);return d<0?[-n,-d]:[n,d];
}
function checkWork(q,pair){
  for(const line of linear(q.steps).split('\n')){
    const [series,wrong]=line.split(' ≠ ');
    const terms=series.split(' = ');
    assert(terms.length>=2,line);
    const v=at(terms[0],pair);
    for(const t of terms.slice(1))assert(equal(v,at(t,pair)),line);
    if(wrong)assert(!equal(v,at(wrong,pair)),line);
  }
}
function gradeNumber(q,pair){
  const [n,d]=pair;
  assert(bank.grade(q,3*n+'/'+(3*d)));
  assert(!bank.grade(q,(n+1)+'/'+d));
  assert(!bank.grade(q,n+'/0'));
  checkWork(q,pair);
}
function gradeBoolean(q,answer){
  assert(bank.grade(q,answer));
  assert(!bank.grade(q,!answer));
}
const digits=t=>t.match(/\d+/g).map(Number);
function equations(q){
  const [line,trial]=linear(q.markup).split('\n');
  if(q.prompt[1].startsWith('Is this a linear')){
    const yes=line.includes('=')&&!/[²y]/.test(line);
    gradeBoolean(q,yes);
    assert.match(q.steps[1],yes?/degree 1/:/no equals|squared|two unknowns/);
    return 'classify';
  }
  const pair=root(line);
  assert(holds(line,pair));
  if(q.kind==='number'){
    gradeNumber(q,pair);
    return q.level===2?(line.includes('÷')?'quotient':'parentheses'):q.level?'signed':'one-step';
  }
  if(q.level===0){
    const trialPair=at(trial.split(' = ')[1]);
    gradeBoolean(q,holds(line,trialPair));checkWork(q,trialPair);
    return 'test-root';
  }
  gradeBoolean(q,holds(trial,pair));checkWork(q,pair);
  return 'check-step';
}
function stories(q){
  const [zh,en]=q.prompt;
  assert.deepEqual(zh.match(/\d+/g),en.match(/\d+/g));
  if(q.markup instanceof Array){
    const [rate,once,total]=digits(q.markup[1]);
    assert.deepEqual(digits(q.markup[0]),[rate,once,total]);
    let count=0,amount=once;
    while(amount<total){count++;amount+=rate;}
    assert.equal(amount,total);
    if(q.kind==='equation'){
      const product=rate+'x';
      for(const [a,b] of [[product+'+'+once,total],[once+'+'+product,total],[total+'-'+once,product],[total+'-'+product,once],['x','('+total+'-'+once+')/'+rate]]){
        assert(bank.grade(q,a+'='+b));assert(bank.grade(q,b+'='+a));
      }
      for(const bad of ['x='+count,product+'='+(total-once),total+'+'+once+'='+product,
        product+'+'+once+'='+total+'x','x/0='+total,'x=x'])assert(!bank.grade(q,bad),bad);
      checkWork(q,[count,1]);
      return 'direct-model';
    }
    gradeNumber(q,[count,1]);
    return q.level?'bags':'tickets';
  }
  const [a,b]=digits(en);
  let answer,key;
  if(en.includes('rectangle')){
    key='perimeter';
    answer=Array.from({length:a},(_,k)=>k).find(k=>k+b+k+b===a);
    assert(answer>b,'length must be greater than width');
  }else if(en.includes('sweet')){
    assert.doesNotMatch(en,/\b1 sweets\b/);
    const first=en.startsWith('Give away half');
    assert.equal(first,zh.startsWith('先送出一半'));
    key=first?'half-first':'half-last';
    answer=Array.from({length:80},(_,k)=>k).find(k=>(first?k/2-a:(k-a)/2)===b);
  }else{
    const long=en.includes('longer');
    assert.equal(long,zh.includes('設長帶'));
    key=long?'longer':'shorter';
    answer=Array.from({length:a},(_,k)=>k).find(k=>k+(long?k-b:k+b)===a);
  }
  assert(Number.isInteger(answer));gradeNumber(q,[answer,1]);
  return key;
}
for(const [section,check,types] of [['4.1',equations,7],['4.2',stories,8]]){
  test(section+' visible givens, alternatives and all intermediate equations',()=>{
    const seen=new Map(),samples=new Map();
    for(let l=0;l<3;l++)for(let k=0;k<7200;k++){
      const q=bank.build(section,l,random);
      const key=check(q);
      seen.set(key,(seen.get(key)||0)+1);
      if(!samples.has(key))samples.set(key,new Set());
      const records=samples.get(key);
      if(records.size<5)records.add([q.prompt[1],linear(Array.isArray(q.markup)?q.markup[1]:q.markup),linear(Array.isArray(q.steps)?q.steps[1]:q.steps)].join('   '));
    }
    assert.equal(seen.size,types);
    for(const [key,n] of seen){assert(n>=1000,key+' '+n);assert.equal(samples.get(key).size,5);}
    if(process.env.MLH_WORKED)for(const [key,examples] of samples)console.log(key+'\n'+[...examples].join('\n'));
  });
}
