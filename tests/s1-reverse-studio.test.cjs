const assert=require('node:assert/strict');
const {test}=require('node:test');
const {frac,same}=require('../assets/shared/number-engine.js');
const {initial,model,walk,trial}=require('../labs/s1/chapter-04/4.2-applications/reverse.js');
function check(s,expected){
  const z=model(s);
  assert.deepEqual(z.answer,expected);
  assert.deepEqual(walk(z.answer,z.ops,z.forward),[...z.path].reverse());
}
test('Interchange input and output, including negative coefficients',()=>{
  for(let a=-9;a<=9;a++)if(a)for(let b=-12;b<=12;b++)for(let x=-30;x<=30;x+=5){
    const s={...initial('line'),a,b,known:x};
    check(s,frac(a*x+b));check({...s,seek:'x'},frac(x-b,a));
  }
});
test('Physical units, proportional lengths and the given approximation of pi',()=>{
  for(let heat=-40;heat<=110;heat++)check({...initial('temp'),heat},frac((heat-32)*5,9));
  for(let side=1;side<=30;side++){
    check({...initial('circle'),radius:side},frac(side));
    check({...initial('profit'),units:side},frac(side));
    for(let h=1;h<=30;h++){
      const shape={side,base:side,h,w:h,shear:Math.floor(side*.4)};
      for(const [kind,out] of [['triangle',h],['rect',side],['base',side]])check({...initial(kind),...shape},frac(out));
      if(side>1&&side%2)check({...initial('para'),...shape},frac(side-1,2));
    }
  }
});
test('Composition order, integer feasibility and continuous length',()=>{
  const s=initial('half');
  check(s,frac(18));s.reverse=true;check(s,frac(15));
  assert.equal(trial(s).error,2);
  s.metres=true;
  assert.equal(trial(s).error,-1);
  assert(same(trial(s).path.at(-1),frac(15,2)));
  for(let shift=1;shift<=12;shift++)for(let mul=2;mul<=5;mul++)for(let n=1;n<=60;n++){
    for(const kind of ['single','add','take','age']){
      const sign=kind==='take'||kind==='single'?-1:1;
      const end=(kind==='single'?1:mul)*n+sign*shift;
      check({...initial(kind),shift,mul,end},frac(n));
      if(kind==='add'||kind==='take')check({...initial(kind),shift,mul,reverse:true,end:(n+sign*shift)*mul},frac(n));
    }
  }
});
test('Count correct answers separately from questions attempted',()=>{
  assert(same(model(initial('score')).output,frac(30)));
  for(let p=1;p<=6;p++)for(let d=1;d<=6;d++)for(let wron=0;wron<=5;wron++)for(let correct=1;correct<=60;correct+=7){
    const s={...initial('score'),p,d,wron,correct};
    assert(same(model(s).output,frac(correct*p-wron*d)));
    check(s,frac(correct));
  }
});
