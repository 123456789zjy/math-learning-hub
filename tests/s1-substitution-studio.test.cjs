const test=require('node:test');
const assert=require('node:assert/strict');
global.SchoolNumbers=require('../assets/shared/number-engine.js');
const M=require('../labs/s1/chapter-03/3.2-formulas/model.js');
const s=M.initial();
function verify(mode,patch,n,d=1){
  const [a,b]=M.calculate(mode,{...s,...patch}).total;
  assert.equal(a*BigInt(d),BigInt(n)*b,mode+JSON.stringify(patch));
  assert(b>0n);
}
test('substitute a single half-step value at both occurrences with either fixed or signed last terms',()=>{
  for(let k=-10;k<=10;k++)for(let c=-5;c<=10;c++){
    const a=k/2;
    const sum=k*(k+3)+c+c;
    if(c>=0)verify('poly',{a,b:c},sum,2);
    if(c<=5)verify('dual',{a,other:c},sum,2);
  }
});
test('read every Fahrenheit position from the shared zero and 9 to 5 interval',()=>{
  for(let f=-100;f<=200;f++){
    verify('temperature',{F:f},(f+40)*5-360,9);
    assert(Math.abs(M.fractionHeight(f)+((f+100)/300)-1)<1e-12);
    if(f<=191)assert(Math.abs(M.fractionHeight(f)-M.fractionHeight(f+9)-.03)<1e-10);
  }
  for(const bad of [null,NaN,-101,201,-.5,Infinity])assert(!M.valid('F',bad));
  assert(!M.valid('time',0));assert(!M.valid('height',0));
});
test('count individual squares and compare perimeter, half-area and positive-denominator formulae',()=>{
  for(let l=1;l<=12;l++)for(let w=1;w<=12;w++){
    const cells=new Set(M.cells({...s,length:l,width:w}).map(c=>c.join(',')));
    for(let j=0;j<w;j++)for(let i=0;i<l;i++)assert(cells.delete(i+','+j));
    assert.equal(cells.size,0);
    verify('grid',{length:l,width:w},l*w);
    verify('triangle',{base:l,alt:w},l*w,2);
    verify('square',{side:l},l+l+l+l);
    verify('speed',{distance:5*l,time:w},l*5,w);
  }
  for(let mass=1;mass<=80;mass++)for(let h=10;h<=20;h++) verify('index',{mass,height:h/10},mass*100,h*h);
});
test('one pair of quantity stacks computes both the cost and the total length',()=>{
  for(let i=0;i<=10;i++)for(let j=0;j<=10;j++)for(let a=1;a<=20;a++){
    const b=21-a;
    const target=Array(i).fill(a).concat(Array(j).fill(b)).reduce((p,n)=>p+n,0);
    for(const mode of ['prices','ribbon'])verify(mode,{count1:i,count2:j,price1:a,price2:b},target);
  }
});
