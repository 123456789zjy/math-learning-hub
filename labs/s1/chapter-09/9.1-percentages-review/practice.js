(function(root){
  'use strict';
  const {section,N,M,frac,eq,fractionSteps}=root.S1Labs?.[9]?.sections[0].percentTools || require('./percent');
  const {initial,evaluate,operand,exact,reverse}=section.percentOps || require('./operations');
  const kinds=[['decimal','fraction'],['percent','mixed','signed'],['remainder','bracket','inverse']];
  const prompts={
    decimal:['把百分數寫成小數。','Write the percentage as a decimal.'],
    fraction:['寫成最簡分數，用 / 分隔分子和分母。','Give a fraction in lowest terms using /.'],
    percent:['寫成百分數，可省略百分號。','Write a percentage. The % sign is optional.'],
    mixed:['把分數寫成百分數，可省略百分號。','Convert to a percentage. The % sign is optional.'],
    signed:['計算下式。','Evaluate the expression.'],
    remainder:['計算下式，以小數作答。','Evaluate and give a decimal.'],
    bracket:['計算下式。','Evaluate the expression.'],
    inverse:['求原數，代回原式核對。','Find the input and check it by substitution.']
  };
  const hints={
    decimal:['一個整體相當於 100%。要把百分數中的數值乘還是除以 100？','One whole is 100%. Do we multiply or divide the given number by 100?'],
    fraction:['先用 100 作分母，有需要時把分子和分母同乘 10，再約簡。','Start with hundredths. If necessary multiply both parts by ten, then reduce.'],
    percent:['把一個整體分成 100 格，這個數佔多少格？','One whole has 100 cells. How many cells does this number cover?'],
    mixed:['先把帶分數化成假分數，再找每一百份中佔多少份。','Rewrite any mixed number as an improper fraction. Then find the share per hundred.'],
    signed:['先判斷結果的正負，再把百分數寫成分數。','Predict the sign, then convert the percentage to a fraction.'],
    remainder:['先把 1 和兩個百分數寫成同一種形式。','Write 1 and both percentages in the same notation first.'],
    bracket:['先處理括號內的百分數，再決定怎樣乘或除。','Work out the factor inside the brackets before multiplying or dividing.'],
    inverse:['先找出整個因子，然後倒轉原來的運算。','Find the entire factor and reverse the operation.']
  };
  const choose=(r,list)=>list[Math.floor(r()*list.length)];
  const integer=(r,a,b)=>a+Math.floor(r()*(b-a+1));
  function generate(r,kind){
    if(kind==='remainder')return {kind,a:integer(r,3,58),b:integer(r,1,40)};
    if(kind==='mixed'){
      const d=choose(r,[2,4,5,8,10,20,25,40,50,80,100]),w=integer(r,0,4);
      const part=N.frac(integer(r,1,d-1),d);
      return {kind,w,a:Number(part[0]),b:Number(part[1])};
    }
    if(['signed','bracket','inverse'].includes(kind)){
      const op=choose(r,['×','÷']),sign=choose(r,['+','−']);
      let p=integer(r,1,150);
      if(kind==='signed')p*=choose(r,[-1,1]);
      else if(p===100&&sign==='−')p=99;
      const numerator=kind==='signed'?p:100+(sign==='+'?p:-p);
      // Choose the given number so division terminates, including in the reverse equation.
      const divides=(kind==='inverse'?reverse(op):op)==='÷';
      const n=divides?Math.abs(numerator)*integer(r,1,4):integer(r,1,180);
      return {kind,p,sign,op,n};
    }
    let ticks=choose(r,[integer(r,1,9),integer(r,10,999),integer(r,1000,5000),integer(r,1,500)*10]);
    if(kind==='fraction'&&ticks%1000===0)ticks--;
    return {kind,ticks};
  }
  function dataFor(f){
    const {kind,ticks,a,b,w}=f;
    if(kind==='fraction'||kind==='decimal'){
      const expected=N.frac(ticks,1000),given=ticks/10+'%';
      return {given,expected,steps:given+' = '+(kind==='fraction'?fractionSteps(ticks):M.fraction(ticks/10,100)+' = '+exact(expected))};
    }
    if(kind==='percent'||kind==='mixed'){
      const value=kind==='percent'?N.frac(ticks,1000):N.frac(w*b+a,b);
      const given=kind==='percent'?exact(value):(w?w+' ':'')+M.fraction(a,b);
      const expected=N.calc('×',value,N.frac(100));
      return {given,expected,steps:(kind==='mixed'&&w?given+' = '+frac(value):given)+' = '+
        (kind==='mixed'?frac(value):given)+' × 100% = '+exact(expected)+'%'};
    }
    const m=evaluate({...initial(kind),...f});
    const steps=kind==='remainder'?m.formula+' = '+m.work+' = '+(100-a-b)+'% = '+exact(m.value):
      m.work+'<br>'+(kind==='inverse'?m.inverse:f.n+' '+f.op+' '+operand(kind==='signed'?N.frac(f.p,100):
        N.frac(100+(f.sign==='+'?f.p:-f.p),100)))+' = '+exact(m.value);
    const check=kind==='inverse'?'<br>'+operand(m.value)+' '+f.op+' '+operand(m.factor)+' = '+f.n:'';
    return {given:m.formula,expected:m.value,steps:steps+check};
  }
  function build(facts){
    const {kind}=facts,{given,expected,steps}=dataFor(facts),[n,d]=expected;
    const percent=kind==='percent'||kind==='mixed';
    const rawNumber=raw=>String(raw).normalize('NFKC').trim().replace(/^−/,'-');
    const parse=raw=>N.parse(percent?rawNumber(raw).replace(/%$/,''):rawNumber(raw));
    function grade(raw){
      const s=rawNumber(raw);
      if(!N.same(parse(s),expected))return false;
      if(kind==='fraction')return /^[+]?\d+\s*\/\s*\d+$/.test(s)&&BigInt(s.split('/')[1])===d;
      if(kind==='decimal'||kind==='remainder')return !s.includes('/');
      return true;
    }
    const answer=kind==='fraction'?n+'/'+d:String(Number(n)/Number(d))+(percent?'%':'');
    function diagnose(raw){
      const input=parse(raw);
      if(!percent&&rawNumber(raw).includes('%'))return ['答案要用普通數，請核對百分號。','The answer is an ordinary number. Check the % sign.'];
      if(!input)return ['請檢查數字格式和分母。','Check the number format and denominator.'];
      if(N.same(input,expected))return kind==='fraction'?
        ['數值相等。請用整數分子和正整數分母，並約至最簡。','The value matches. Use integer terms, a positive denominator and reduce fully.']:
        ['數值相等。請按要求寫成小數。','The value matches. Write the requested decimal.'];
      if(N.same(input,N.frac(-n,d)))return ['數值的大小正確。再看正負號。','The magnitude is right. Check the sign.'];
      if(N.same(input,N.frac(n*100n,d))||N.same(input,N.frac(n,d*100n)))return ['相差 100 倍。請重看哪個數代表一個整體。','The values differ by a factor of 100. Which number represents one whole?'];
      if(kind==='inverse'){
        const m=evaluate({...initial(kind),...facts});
        if(N.same(input,N.calc(facts.op,N.frac(facts.n),m.factor)))return ['這是正向算的結果。由終點回頭，要用哪個逆運算？','You applied the forward operation. How would you reverse it?'];
      }
      return hints[kind];
    }
    return {facts,prompt:prompts[kind],figure:()=>eq(given),hint:hints[kind],answer,expected,grade,diagnose,
      solutionHtml:()=>eq(steps),retry:true};
  }
  section.practice=(r,level)=>build(generate(r,choose(r,kinds[level])));
  if(typeof module!=='undefined'&&module.exports)module.exports={build,generate,kinds};
})(globalThis);
