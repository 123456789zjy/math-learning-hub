(function(root){
  const POW=exponent=>10n**BigInt(exponent);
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

  const api={decimal,format,quantize,rounded,hasPrecision};
  root.SchoolDecimal=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);
