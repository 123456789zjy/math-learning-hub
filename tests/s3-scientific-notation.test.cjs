const assert=require('node:assert/strict');
const test=require('node:test');
const {scientific,inspectAnswer,lab,question}=require('../assets/s3-scientific-notation');
const D=require('../assets/shared/school-decimal');
const M=global.MathRenderer;
const ui={t:(_zh,en)=>en,escape:M.escape,math:x=>x,svg:s=>s,select:()=>'',range:()=>'',button:()=>'',reveal:()=>'',visible:()=>true};
const visible=html=>html.replace(/<sup>([^<]+)<\/sup>/g,'^$1').replace(/<[^>]*>/g,'').replaceAll('−','-');
function rng(seed){return ()=>((seed=(Math.imul(1664525,seed)+1013904223)>>>0)/2**32);}
test('decimal movement compensates the change, unlocked exponent varies independently',()=>{
  let state=lab.initial();
  for(let i=0;i<5;i++)state=lab.act(state,'step',1);
  assert.equal(state.exponent,-5);
  assert.match(visible(lab.render(state,ui)),/7.26 × 10\^-5/);
  state=lab.act(state,'step',1);
  assert.match(visible(lab.render(state,ui)),/72.6 × 10\^-6/);
  assert.match(visible(lab.render(state,ui)),/outside the normalised range/);
  state=lab.act(lab.act(state,'mode','free'),'exponent',-5);
  assert.match(visible(lab.render(state,ui)),/value changed/i);
  state=lab.act(state,'mode','linked');
  assert.equal(state.exponent,-6);
  for(const raw of ['0','-0.0000726','9.999','10','345678901234','.00000000001']){
    let copy=lab.act(state,'raw',raw);
    for(let i=0;i<18;i++){lab.render(copy,ui);copy=lab.act(copy,'step',1);}
    for(let i=0;i<18;i++){lab.render(copy,ui);copy=lab.act(copy,'step',-1);}
  }
});
test('exact decimal carry and written significant figures are graded separately',()=>{
  for(const [raw,coefficient,exponent] of [['999.6','1.00',3],['-0.00009998','-1.00',-4],['-0.00640','-6.40',-3]]){
    const v=D.decimal(raw);
    assert.deepEqual(scientific(v,3),{coefficient,exponent});
    assert.equal(inspectAnswer([coefficient,exponent],v,3),'correct');
    assert.equal(inspectAnswer([Number(coefficient),exponent],v,3),'precision');
    assert.equal(inspectAnswer([Number(coefficient)*10,exponent-1],v,3),'normalise');
    assert.equal(inspectAnswer([coefficient,exponent+1],v,3),'value');
    assert.equal(inspectAnswer(coefficient+'e'+exponent,v,3),'correct');
  }
  assert.equal(scientific(D.decimal('0')),null);
});
function sciValue(s){
  const m=s.match(/^([+-]?[\d.]+) × 10\^(-?\d+)$/);
  assert.ok(m,s);return Number(m[1]+'e'+m[2]);
}
test('solve six assessment families from public figures and units',()=>{
  const random=rng(20261202);
  for(const [level,kinds] of [['normal','decimal'],['round','carry'],['length','sum']].entries()){
    for(const kind of kinds){
      const seen=new Set();
      for(let i=0;i<200;i++){
        const q=question(random,level,kind), figure=visible(q.figure(ui));
        const prompt=q.prompt[1];seen.add(prompt+figure);
        let value;
        if(kind==='decimal'){
          value=sciValue(figure);
          const ordinary=Number(value).toLocaleString('en-US',{maximumFractionDigits:12,useGrouping:false});
          assert.ok(q.grade(ordinary));
        }else{
          if(kind==='length'){
            const km=Number(prompt.match(/contains ([\d.]+) km/)[1]);
            value=Math.round(km*1000/sciValue(figure.replace(/ m$/,'')));
          }else if(kind==='sum'){
            const [a,b]=figure.split(' + ').map(sciValue);
            value=Number((a+b).toPrecision(12));
          }else value=Number(figure);
          const normalized=(q.figures?value.toExponential(q.figures-1):value.toExponential()).split('e');
          // JS binary floating point rounds negative ties the other way for a few decimals.
          if(kind==='round'||kind==='carry'){
            const text=figure.replace('-','').replace('.','').replace(/^0+/,'');
            const head=Number(text.slice(0,3))+(Number(text[3])>=5?1:0);
            let ord=Number(value.toExponential().split('e')[1]);
            if(head===1000)ord++;
            normalized[0]=(value<0?'-':'')+(head===1000?'1.00':(head/100).toFixed(2));
            normalized[1]=String(ord);
          }
          assert.ok(q.grade(normalized),kind+' '+figure+' '+normalized);
        }
        assert.equal(q.grade(''),false);
      }
      assert.ok(seen.size>=8,kind+' distinct: '+seen.size);
    }
  }
});
