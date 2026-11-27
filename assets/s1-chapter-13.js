(function(root){
  const POW=exponent=>10n**BigInt(exponent);
  const modes=[['nearest',['四捨五入','Round off']],['up',['上捨入','Round up']],['down',['下捨入','Round down']]];
  const spaces=[['significant',['有效數字','Significant figures']],['decimal',['小數位','Decimal places']]];
  const clip=(n,min,max)=>Math.max(min,Math.min(max,n));
  const integer=(r,a,b)=>a+Math.floor(r()*(b-a+1));
  const minus=s=>String(s).replace(/^-/,'−');

  function decimal(input){
    const raw=String(input).trim().normalize('NFKC').replace(/^−/,'-').replace(/^([+-]?)\./,(_,sign)=>sign+'0.');
    const parts=/^([+-]?)(\d{1,12})(?:\.(\d{1,12}))?$/.exec(raw);
    if(!parts)return null;
    const [,sign,whole,fraction='']=parts;
    const digits=whole+fraction;
    const first=digits.search(/[1-9]/);
    return {raw,sign:sign==='-'?-1n:1n,whole,fraction,digits,first,
      coefficient:BigInt(digits)*(sign==='-'?-1n:1n),exponent:-fraction.length};
  }

  function format(coefficient,exponent,precision=Math.max(0,-exponent)){
    const sign=coefficient<0n?'-':'';
    const absolute=coefficient<0n?-coefficient:coefficient;
    const denominator=exponent+precision;
    const digits=(denominator>=0?absolute*POW(denominator):absolute/POW(-denominator)).toString().padStart(precision+1,'0');
    return sign+(precision?digits.slice(0,-precision)+'.'+digits.slice(-precision):digits);
  }

  function quantize({coefficient,exponent},place,mode='nearest'){
    if(exponent>=place)return coefficient*POW(exponent-place);
    const denominator=POW(place-exponent);
    const quotient=coefficient/denominator,remainder=coefficient%denominator;
    if(mode==='up')return quotient+(remainder>0n?1n:0n);
    if(mode==='down')return quotient-(remainder<0n?1n:0n);
    const absolute=remainder<0n?-remainder:remainder;
    return quotient+(absolute*2n>=denominator?(coefficient<0n?-1n:1n):0n);
  }

  function rounded(input,kind,precision,mode='nearest'){
    const value=decimal(input);
    if(!value||!Number.isInteger(precision)||precision<0||precision>8)return null;
    if(kind==='significant'&&(precision===0||value.first<0))return null;
    const place=kind==='significant'?value.whole.length-value.first-precision:-precision;
    const number=quantize(value,place,mode);
    if(kind==='decimal')return format(number,place,precision);
    const magnitude=(number<0n?-number:number).toString().length-1+place;
    return format(number,place,Math.max(0,precision-1-magnitude));
  }

  function hasPrecision(source,expected,kind,precision){
    const actual=decimal(source),target=decimal(expected);
    if(!actual||!target)return false;
    const scale=Math.min(actual.exponent,target.exponent);
    if(actual.coefficient*POW(actual.exponent-scale)!==target.coefficient*POW(target.exponent-scale))return false;
    if(kind==='decimal')return actual.fraction.length===precision;
    if(!actual.fraction&&/[0]$/.test(actual.whole))return false;
    return actual.first>=0&&actual.digits.length-actual.first===precision;
  }

  function integerTenths(n){return format(BigInt(n),-1,1);}
  function cents(n){return format(BigInt(n),-2,2);}
  function estimate(cash,mode){
    return Number(quantize({coefficient:BigInt(cash),exponent:-2},0,mode));
  }

  function decimalMarkup(raw,u){return u.escape(minus(raw));}

  const digitModel={
    title:['數位與有效數字','Place value and significance'],
    initial:()=>({written:'0.07050',precision:3,kind:'significant',digit:0}),
    act(s,key,value){
      if(key==='number'){
        const parsed=decimal(value);
        return parsed&&parsed.sign>0n?{...s,written:parsed.raw.replace(/^\+/,''),digit:clip(s.digit,0,parsed.digits.length-1),invalid:false}:{...s,invalid:true};
      }
      if(key==='digit')return {...s,digit:Number(value)};
      if(key==='digitValue'){
        const v=decimal(s.written),characters=v.digits.split('');
        characters[s.digit]=String(value);
        const written=characters.slice(0,v.whole.length).join('')+(v.fraction.length?'.'+characters.slice(v.whole.length).join(''):'');
        return {...s,written,invalid:false};
      }
      if(key==='precision')return {...s,precision:value};
      if(key==='kind')return {...s,kind:value,precision:value==='significant'?Math.max(1,s.precision):s.precision};
      return s;
    },
    render(s,u){
      const positions=u.visible('positions'),rounding=u.visible('rounding'),result=u.visible('result');
      const v=decimal(s.written),keep=s.kind==='significant'?v.first+s.precision-1:v.whole.length+s.precision-1;
      const value=rounded(s.written,s.kind,s.precision),next=v.digits[keep+1];
      const first=v.first<0?u.t('沒有非零數字','No nonzero digit'):v.digits[v.first];
      const lastNonzero=v.digits.search(/[1-9]0*$/);
      const role=(digit,i)=>{
        if(v.first<0)return u.t('零','Zero');
        if(i<v.first)return u.t('前導零','Leading zero');
        if(i===v.first)return u.t('第一個有效數字','First significant digit');
        if(digit==='0')return i>lastNonzero?(v.fraction?u.t('小數末尾零','Decimal trailing zero'):u.t('整數末尾零','Whole-number trailing zero')):u.t('中間零','Interior zero');
        return u.t('有效數字','Significant digit');
      };
      const controls=v.digits.split('').map((digit,i)=>{
        const point=i===v.whole.length?'<span class="math">.</span>':'';
        const title=(i+1)+'. '+digit+(positions?' · '+role(digit,i):'');
        return point+u.button('digit',digit,i,s.digit===i).replace('<button ','<button class="math'+(rounding&&i===keep+1?' marked':'')+'" style="min-width:var(--lab-touch-target)" aria-label="'+u.escape(title)+'" ');
      }).join('');
      const sf=v.first<0?u.t('沒有第一個有效數字','No first significant digit'):
        !v.fraction&&v.whole.endsWith('0')?u.t('整數末尾的零須以精確程度說明','Trailing zeros in a whole number need a stated precision'):
          u.t((v.digits.length-v.first)+' 個有效數字', (v.digits.length-v.first)+' significant figures');
      return '<div class="columns"><div><p>'+u.t('選一個數位，再改它的數字。比較前導零和小數末尾的零。','Select a position and change its digit. Compare leading zeros with decimal trailing zeros.')+
        '</p><div class="controls">'+controls+'</div>'+u.math(decimalMarkup(s.written,u))+
        (positions?'<p>'+u.t('所選數位','Selected position')+' · '+role(v.digits[s.digit],s.digit)+'</p>'+
          '<p>'+u.t('第一個有效數字','First significant digit')+' '+first+' · '+sf+'</p>':'')+
        (rounding?'<p>'+u.t('保留末位','Last retained position')+' '+(v.digits[keep]??0)+' · '+u.t('判斷進位的數字','Rounding digit')+' '+(next??0)+'</p>':'')+
        (result?u.math(value===null?u.t('請選一個非零值','Select a nonzero value'):decimalMarkup(s.written,u)+' ≈ '+decimalMarkup(value,u)):'')+'</div><div>'+
        '<label>'+u.t('輸入數字，保留小數末尾零','Enter a number, keeping decimal trailing zeros')+'<input class="math-input" inputmode="decimal" data-lab-control="number" value="'+u.escape(s.written)+'"></label>'+
        (s.invalid?'<p role="status">'+u.t('請輸入非負整數或小數。','Enter a nonnegative whole number or decimal.')+'</p>':'')+
        u.range('digitValue',['所選數字','Selected digit'],Number(v.digits[s.digit]),0,9)+
        u.select('kind',['精確程度','Precision type'],s.kind,spaces)+
        u.range('precision',['保留位數','Positions to retain'],s.precision,s.kind==='decimal'?0:1,6)+
        '<div class="controls">'+u.reveal('positions',['顯示有效數字位置','Show significant positions'],['隱藏有效數字位置','Hide significant positions'])+
        u.reveal('rounding',['顯示進位判斷','Show rounding digit'],['隱藏進位判斷','Hide rounding digit'])+
        u.reveal('result',['顯示近似值','Show rounded value'],['隱藏近似值','Hide rounded value'])+'</div></div></div>';
    }
  };

  const numberLine={
    title:['數線上的估算','Rounding on a number line'],
    initial:()=>({amount:127,mode:'nearest',unit:10}),
    act(s,key,value){return {...s,[key]:key==='unit'?Number(value):value};},
    move(s,key,[x]){return key==='point'?{...s,amount:clip(Math.round((x-38)*250/564),0,250)}:s;},
    render(s,u){
      const x=n=>38+n*564/250;
      const lo=Math.floor(s.amount/s.unit)*s.unit,hi=Math.ceil(s.amount/s.unit)*s.unit;
      const candidate=s.mode==='up'?hi:s.mode==='down'?lo:s.amount-lo<hi-s.amount?lo:hi;
      const ticks=Array.from({length:6},(_,i)=>i*50).map(v=>'<path d="M'+x(v)+' 144v12"/><text class="math-label" fill="var(--lab-ink)" stroke="none" x="'+x(v)+'" y="180" text-anchor="middle">'+(v/10)+'</text>').join('');
      const bounds=u.visible('bounds'),result=u.visible('result');
      const arc=!result||candidate===s.amount?'':'<path d="M'+x(s.amount)+' 115 Q'+(x(s.amount)+x(candidate))/2+' 58 '+x(candidate)+' 115" fill="none" stroke="var(--lab-accent)" stroke-width="3"/>';
      const plot=u.svg('<g stroke="var(--lab-ink)" fill="none"><path d="M38 150H602"/>'+ticks+'</g>'+
        (bounds?'<path data-rounding-bounds d="M'+x(lo)+' 135v30 M'+x(hi)+' 135v30" stroke="var(--lab-accent)" stroke-width="3"/>':'')+arc+
        '<circle cx="'+x(s.amount)+'" cy="150" r="18" fill="transparent" tabindex="0" aria-label="'+u.escape(u.t('拖動數點','Move number point'))+'" data-step="2.256" data-lab-point="point"/>'+
        '<circle cx="'+x(s.amount)+'" cy="150" r="8" fill="var(--lab-primary)" pointer-events="none"/>'+
        '<text x="'+x(s.amount)+'" y="120" text-anchor="middle">'+integerTenths(s.amount)+'</text>',
        ['可拖動數點的數線','Number line with a draggable point'],640,205);
      return '<div class="columns"><div>'+plot+u.math(result?integerTenths(s.amount)+' ≈ '+integerTenths(candidate):integerTenths(s.amount)+' ≈ ?')+
        (bounds?'<p>'+u.t('相鄰倍數','Adjacent multiples')+' '+integerTenths(lo)+' · '+integerTenths(hi)+'</p>':'')+'</div><div>'+
        u.range('amount',['數值（十分位單位）','Value in tenths'],s.amount,0,250)+
        u.select('unit',['取近似值的單位','Rounding unit'],String(s.unit),[['10',['最接近的整數','Nearest integer']],['50',['最接近的 5','Nearest multiple of 5']]])+
        u.select('mode',['估算策略','Estimation strategy'],s.mode,modes)+
        '<div class="controls">'+u.reveal('bounds',['標記相鄰倍數','Mark adjacent multiples'],['隱藏相鄰倍數','Hide adjacent multiples'])+
        u.reveal('result',['顯示近似值','Show rounded value'],['隱藏近似值','Hide rounded value'])+'</div></div></div>';
    }
  };

  const shopping={
    title:['購物與估算界限','Shopping and estimation bounds'],
    initial:()=>({a:1249,b:485,c:970,budget:26,mode:'up',operation:'sum'}),
    act(s,key,value){return {...s,[key]:value};},
    render(s,u){
      const values=[s.a,s.b,s.c],est=values.map(n=>estimate(n,s.mode)),total=values.reduce((a,b)=>a+b,0);
      const roundedSum=est.reduce((a,b)=>a+b,0);
      const isSum=s.operation==='sum',isSubtract=s.operation==='difference';
      const expression=isSum?values.map(n=>cents(n)).join(' + '):cents(s.a)+(isSubtract?' − ':' ÷ ')+cents(s.b);
      const approximate=isSum?est.join(' + ')+' = '+roundedSum:est[0]+(isSubtract?' − ':' ÷ ')+est[1]+' = '+
        (isSubtract?minus(est[0]-est[1]):root.MathRenderer.number(est[0],est[1]));
      const difference=cents(s.a-s.b);
      const exact=isSum?cents(total):isSubtract?minus(difference):root.MathRenderer.number(s.a,s.b);
      const statement=isSum?s.mode==='up'?u.t(roundedSum<=s.budget?'上捨入後仍在預算內，夠付。':'上捨入後超過預算，僅此不能決定。',roundedSum<=s.budget?'The upper estimate fits the budget, so there is enough.':'The upper estimate exceeds the budget. This alone cannot decide.'):
        s.mode==='down'?u.t(roundedSum>=s.budget?'下捨入後已達消費門檻。':'下捨入後低於門檻，僅此不能決定。',roundedSum>=s.budget?'The lower estimate already reaches the spending threshold.':'The lower estimate falls below the threshold. This alone cannot decide.'):
          u.t('四捨五入總和可能較高或較低。','Rounding to the nearest can put the estimate above or below the exact total.'):
        u.t('兩項向同一方向取近似值，差或商未必向同一方向改變。','Rounding both quantities in one direction need not move their difference or quotient in that direction.');
      return '<div class="columns"><div>'+u.math(expression)+'<p>'+u.t('逐項取近似值','Round each quantity first')+'</p>'+
        (u.visible('estimate')?'<div data-estimate>'+u.math(approximate)+'</div>':'')+
        (u.visible('comparison')?'<p data-estimate-comparison>'+statement+'</p>':'')+
        (u.visible('exact')?'<div data-estimate-exact><p>'+u.t('精確結果','Exact result')+'</p>'+u.math(exact)+'</div>':'')+
        '</div><div>'+u.select('operation',['比較算式','Compare operations'],s.operation,[['sum',['相加','Addition']],['difference',['相減','Subtraction']],['quotient',['相除','Division']]])+
        u.select('mode',['估算策略','Estimation strategy'],s.mode,modes)+
        u.range('a',['第一個價錢（分）','First price in cents'],s.a,250,1550)+
        u.range('b',['第二個價錢（分）','Second price in cents'],s.b,250,1550)+
        (isSum?u.range('c',['第三個價錢（分）','Third price in cents'],s.c,250,1550)+u.range('budget',['預算或門檻（元）','Budget or threshold in dollars'],s.budget,8,48):'')+
        '<div class="controls">'+u.reveal('estimate',['揭示估算','Reveal estimate'],['隱藏估算','Hide estimate'])+
        u.reveal('comparison',['解讀估算','Interpret the estimate'],['隱藏估算解讀','Hide the interpretation'])+
        u.reveal('exact',['顯示精確結果','Show exact result'],['隱藏精確結果','Hide exact result'])+'</div></div></div>';
    }
  };

  function precisionQuestion(random,kind){
    const precision=kind==='significant'?3:2;
    let source;
    let expected;
    // Carry cases that end in an integer zero need an explicit place-value convention.
    do{
      source=kind==='significant'?format(BigInt(integer(random,1101,8999)),-3,3):format(BigInt(integer(random,1501,89599)),-3,3);
      expected=rounded(source,kind,precision);
    }while(kind==='significant'&&!expected.includes('.')&&expected.endsWith('0'));
    const value=decimal(source);
    const position=kind==='significant'?value.first+precision:value.whole.length+precision;
    const digit=value.digits[position]??0;
    return {values:{source,kind,precision},prompt:kind==='significant'?
      ['將 '+source+' 四捨五入至 '+precision+' 位有效數字。','Round '+source+' to '+precision+' significant figures.']:
      ['將 '+source+' 四捨五入至 '+precision+' 位小數。','Round '+source+' to '+precision+' decimal places.'],
    answer:expected,solution:['判斷進位的數字是 '+digit+'，結果寫作 '+expected+'。','The rounding digit is '+digit+'. Write '+expected+' to show the requested precision.'],
    hint:['由正確位置開始數起，找保留末位的下一個數字。','Start counting at the correct position, then use the next digit after the last retained place.'],
    feedback:['同時核對數值和所需位數。小數末尾零可表達精確程度。','Check the value and required precision. Trailing decimal zeros can show the precision.'],
    grade:input=>hasPrecision(input,expected,kind,precision)};
  }
  function estimationQuestion(random,mode){
    const values=Array.from({length:3},()=>integer(random,101,1699));
    const units=values.map(value=>estimate(value,mode)),answer=units.reduce((a,b)=>a+b,0);
    const name=modes.find(item=>item[0]===mode)[1];
    const amounts=values.map(cents).join(' + ');
    return {values:{values,mode},prompt:['將每個價錢'+name[0]+'至整元，估算總數 '+amounts+'。',name[1]+' each price to whole dollars and estimate '+amounts+'.'],
      answer,solution:['逐項取近似值，'+units.join(' + ')+' = '+answer+' 元。','Round each price, then add: '+units.join(' + ')+' = $'+answer+'.']};
  }
  function significantIdentification(random,useInteriorZero){
    const a=integer(random,1,9),b=integer(random,1,9),zeros=integer(random,1,3);
    const input='0.'+'0'.repeat(zeros)+a+(useInteriorZero?'0':'')+b+'0'.repeat(zeros);
    const answer=2+zeros+Number(useInteriorZero);
    return {values:{input,zeros,useInteriorZero},prompt:['按寫法，'+input+' 有多少個有效數字？','How many significant figures are shown in '+input+'?'],answer,
      hint:['從左起找第一個非零數字。','Locate the first nonzero digit from the left.'],
      solution:['由第一個非零數字數至小數末位，共 '+answer+' 位。','Count from the first nonzero digit to the last decimal place: '+answer+'.']};
  }
  function budgetQuestion(random){
    const amounts=Array.from({length:3},()=>integer(random,301,1599));
    const upper=amounts.map(a=>estimate(a,'up')).reduce((a,b)=>a+b,0);
    const budget=upper+integer(random,-2,1),canConfirm=upper<=budget;
    return {values:{amounts,budget},prompt:['三件貨品為 '+amounts.map(cents).join('、')+' 元。預算 '+budget+' 元。單憑逐項上捨入至整元，能否確定夠付？',
      'The prices are $'+amounts.map(cents).join(', $')+'. The budget is $'+budget+'. Can rounding each price up to a dollar alone confirm the budget is enough?'],
      options:[['能確定','Can confirm'],['不能確定','Cannot confirm']],answer:canConfirm?'Can confirm':'Cannot confirm',
      solution:['上捨入總和是 '+upper+' 元。'+(canConfirm?'上界未超預算，原價總和一定夠付。':'上界超預算，仍須比較實際總和。'),
        'The upper estimate is $'+upper+'. '+(canConfirm?'It fits the budget, so the exact total fits.':'It exceeds the budget, so the exact total still needs checking.')],
      hint:['先求上捨入總和，再與預算比較。','Compute the upper estimate, then compare it with the budget.']};
  }
  function carryQuestion(random){
    const precision=integer(random,2,4),zeros=integer(random,1,3);
    const source='0.'+'0'.repeat(zeros)+'9'.repeat(precision)+integer(random,5,9);
    const answer=rounded(source,'significant',precision);
    return {values:{source,precision,zeros},prompt:['將 '+source+' 四捨五入至 '+precision+' 位有效數字，保留所需的零。',
      'Round '+source+' to '+precision+' significant figures, retaining the required zeros.'],answer,
      solution:['進位跨過原本最高數位。從新的第一個非零數字開始數，共 '+precision+' 位，因此答案是 '+answer+'。',
        'The carry changes the highest occupied place. Count '+precision+' digits from the new first nonzero digit and write '+answer+'.'],
      hint:['進位後，再找第一個非零數字。','After carrying, locate the new first nonzero digit.'],
      feedback:['核對連續進位後的位置，並保留小數末尾零。','Track the carry across all the nines and keep the required decimal zeros.'],
      grade:input=>hasPrecision(input,answer,'significant',precision)};
  }
  const templates=[[r=>precisionQuestion(r,'significant'),r=>precisionQuestion(r,'decimal'),r=>significantIdentification(r,false),r=>significantIdentification(r,true),carryQuestion],
    [...modes.map(([mode])=>r=>estimationQuestion(r,mode)),budgetQuestion]];
  const byLevel=[[[2],[0,1,3],[4]],[[0],[1,2],[3]]];
  function choose(section,random,level){
    const table=templates[section];
    const allowed=byLevel[section][level]||table.map((_,i)=>i);
    return table[allowed[integer(random,0,allowed.length-1)]](random);
  }

  root.S1Labs ||= {};
  root.S1Labs[13]={sections:[
    {path:'13.1-significant-figures',title:['有效數字','Significant Figures'],modules:[digitModel],generate:(random,level)=>choose(0,random,level)},
    {path:'13.2-numerical-estimation',title:['數值估算','Numerical Estimation'],modules:[numberLine,shopping],generate:(random,level)=>choose(1,random,level)}
  ]};
  if(typeof module!=='undefined'&&module.exports)module.exports={decimal,format,quantize,rounded,hasPrecision,estimate,templates};
})(globalThis);
