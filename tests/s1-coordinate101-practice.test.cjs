const {test}=require('node:test');
const assert=require('node:assert/strict');
const {build,types,practice}=require('../labs/s1/chapter-10/10.1-rectangular-coordinates/practice.js');
const ui={text:pair=>pair[1],t:(_,s)=>s,escape:s=>s};
const numbers=s=>s.replaceAll('−','-').match(/-?\d+/g).map(Number);
const location=([x,y])=>!x&&!y?'Origin':!x?'y-axis except O':!y?'x-axis except O':
  'Quadrant '+(x<0?(y<0?'III':'II'):(y<0?'IV':'I'));
const line=([x,y],[u,v])=>({a:v-y,b:x-u,c:x*v-y*u});
function crossing(p,q){
  const {a,b,c}=p,{a:d,b:e,c:f}=q;
  return [(c*e-b*f)/(a*e-b*d)||0,(a*f-c*d)/(a*e-b*d)||0];
}
const within=(p,a,b)=>p.every((n,i)=>(n-a[i])*(n-b[i])<=0);
function dots(svg){
  const out={};
  for(const [,name,body] of svg.matchAll(/data-grid-point="(\w)">(.+?)<\/g>/g)){
    const mark=[...body.matchAll(/cx="([\d.]+)" cy="([\d.]+)"/g)].at(-1);
    if(mark)out[name]=[(+mark[1]-294)/32,(230-mark[2])/32];
    else {
      const [,x,y]=/d="M([\d.]+) ([\d.]+)/.exec(body);
      out[name]=[(+x-294)/32,(230-12-y)/32];
    }
  }
  return out;
}
// Only printed givens and plotted coordinates drive these answers.
function read(q,points){
  const text=q.prompt[1];
  const {A,B,C,D,T}=points;
  const pair=p=>p.join(',');
  switch(q.kind){
    case 'quadrant':return location(numbers(text));
    case 'zero':return '0';
    case 'name':{
      const keys=Object.keys(points).filter(k=>pair(points[k])===pair(numbers(text)));
      assert.equal(keys.length,1);return keys[0];
    }
    case 'read':return pair(A);
    case 'plot':return pair(numbers(text));
    case 'axis':{
      const p=crossing(line(A,B),line([0,0],text.includes('x-axis')?[1,0]:[0,1]));
      assert.ok(within(p,A,B));return pair(p);
    }
    case 'meet':{
      const p=crossing(line(A,B),line(C,D));
      assert.ok(within(p,A,B)&&within(p,C,D));return pair(p);
    }
    case 'claim':{
      assert.deepEqual(T,numbers(text));
      function on({a,b,c}){return a*T[0]+b*T[1]===c;}
      return on(line(A,C))&&within(T,A,C)?on(line(B,D))&&within(T,B,D)?'Yes, both pass through T':'No, only AC passes through T':
        on(line(B,D))&&within(T,B,D)?'No, only BD passes through T':'No, neither passes through T';
    }
    case 'extend':{
      const p=crossing(line(A,B),line(C,D));
      return within(p,A,B)?within(p,C,D)?'Neither':'Only CD':within(p,C,D)?'Only AB':'Both';
    }
  }
}

for(const [level,kinds] of types.entries())for(const [i,kind] of kinds.entries()){
  test('S101e • '+kind+' • 1,000 reproducible questions, both languages and wrong-answer feedback',()=>{
    assert.equal(practice(()=>i/3+.01,level).kind,kind);
    const seen=new Set();
    let state=1000+level*10+i;
    const next=()=>(state=state*16807%2147483647)/2147483647;
    for(let j=0;j<1000;j++){
      const q=build(next,kind);
      const svg=q.figure?.(ui)||'';
      const pts=dots(svg);
      for(const [x,y] of Object.values(pts))assert.ok(Number.isInteger(x)&&Number.isInteger(y)&&Math.abs(x)<=8&&Math.abs(y)<=6);
      assert.doesNotMatch(svg,/data-coordinate-guides|data-lab-point|data-grid-point="P"/);
      const result=read(q,pts);
      const key=q.options?.find(r=>r[1]===result)??result;
      const alt=q.options?.filter(r=>r[1]!==result)??['','0,0,0',kind==='zero'?'7':'(8,6','(2,3)abc'];
      assert.ok(q.grade(key),[kind,result,JSON.stringify(pts)].join(' '));
      if(q.options){
        for(const lang of [0,1])assert.equal(new Set(q.options.map(r=>r[lang])).size,q.options.length);
        assert.equal(q.options.filter(item=>q.grade(item)).length,1);
      }else if(kind!=='zero'){
        assert.ok(!result.includes('.'));
        assert.ok(q.grade('（'+result.replaceAll('-','−').replace(',','，')+'）'));
        assert.ok(q.solution.every(t=>t.replaceAll('−','-').replaceAll(' ','').includes('('+result+')')));
      }
      for(const wrong of alt){
        assert.equal(!!q.grade(wrong),false);
        assert.ok(q.diagnose(wrong).every(Boolean));
      }
      seen.add(result);
      assert.doesNotMatch(JSON.stringify([q.prompt,q.hint,q.solution,q.solutionHtml(ui)]),/NaN|Infinity|undefined|\*\*/);
    }
    if(qCount(kind))assert.equal(seen.size,qCount(kind));
  });
}
function qCount(kind){return ({name:4,quadrant:7,extend:4,claim:4,zero:1})[kind];}

test('10.1 • text-only position tasks diagnose the sign, without referring to a missing drawing',()=>{
  const q=build(()=>.01,'quadrant');
  assert.equal(q.prompt[1],'Where is A(1, 1)?');
  assert.equal(q.figure,undefined);
  assert.match(q.diagnose(q.options[1])[1],/first sign/);
  assert.match(q.diagnose(q.options[3])[1],/second sign/);
  assert.match(q.diagnose(q.options[4])[1],/nonzero/);
  const zero=build(()=>.1,'zero');
  assert.equal(zero.grade('０．０'),true);
  assert.equal(zero.grade(''),false);
  assert.equal(zero.grade('(0,0)'),false);
  assert.match(zero.hint[1],/axis/);
});
