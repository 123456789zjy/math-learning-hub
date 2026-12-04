(function(root) {
  'use strict';

  const A = root.Algebra, O = root.PolynomialOperations;
  function gcd(a,b) {return b ? gcd(b,a%b) : Math.abs(a);}
  function equal(left,right) {
    const a = O.simplify(left), b = O.simplify(right);
    return a.length===b.length && a.every((term,i) => O.like(term,b[i]) && term.n===b[i].n);
  }

  function matchingClose(text,open) {
    let depth=0;
    for(let i=open;i<text.length;i++){
      if(text[i]==='(')depth++;
      if(text[i]===')'&&--depth===0)return i;
    }
    return -1;
  }

  function termsOf(text) {
    if(!text.includes('(') && !text.includes('*')) return O.parseExpanded(text);
    // Expand grouped working as well as nested signed bases such as 7 − (2u − v).
    let pos=0;
    const multiply=(a,b)=>O.simplify(a.flatMap(t=>b.map(v=>O.multiply(t,v))));
    function factor(){
      let result;
      const c=text[pos];
      if(c==='('){
        pos++;result=sum();
        if(!result || text[pos++]!==')')return null;
      }else if(c==='x'||c==='y'){
        pos++;result=[A.term(1,c==='x'?1:0,c==='y'?1:0)];
      }else{
        const n=text.slice(pos).match(/^\d{1,5}/);
        if(!n)return null;
        pos+=n[0].length;result=[A.term(Number(n[0]))];
      }
      if(text.startsWith('^2',pos)){pos+=2;result=multiply(result,result);}
      return result;
    }
    function product(){
      let result=factor();
      while(result&&pos<text.length && (text[pos]==='*'||/[xy(0-9]/.test(text[pos]))){
        if(text[pos]==='*')pos++;
        const next=factor();
        if(!next)return null;
        result=multiply(result,next);
        if(result.length>30||result.some(t=>!Number.isSafeInteger(t.n)||t.x+t.y>8))return null;
      }
      return result;
    }
    function sum(){
      let result=[];
      do{
        const sign=text[pos]==='-'?-1:1;
        if(text[pos]==='-'||text[pos]==='+')pos++;
        const terms=product();
        if(!terms)return null;
        result=O.simplify(result.concat(terms.map(t=>({...t,n:sign*t.n}))));
      }while(text[pos]==='+'||text[pos]==='-');
      return result;
    }
    const result=sum();
    return pos===text.length?result:null;
  }

  // This checker is for products that split into primitive integer linear factors.
  // Preserve bracket boundaries so an equivalent uncompleted factorization can receive credit for its expansion.
  function check(raw,expected,letters=['x','y']) {
    const fail = () => ({ok:false,reason:'syntax',actual:[]});
    if(typeof raw!=='string' || raw.length>200) return fail();
    let input = raw.replace(/²/g,'^2').normalize('NFKC').replace(/[−–]/g,'-')
      .replace(/[×·]/g,'*').replace(/\s+/g,'').replace(/([a-z])/g,l => {
        const i=letters.indexOf(l);
        return i===0?'x':i===1?'y':'?';
      });
    if(!input || /[^xy0-9^+*()\-]/.test(input)) return fail();
    while(input.startsWith('(')&&matchingClose(input,0)===input.length-1)input=input.slice(1,-1);
    function checkWorking(){
      const terms=termsOf(input);
      return terms ? {ok:false,reason:equal(terms,expected)?'incomplete':'mismatch',actual:terms} : fail();
    }
    if(!input.includes('('))return checkWorking();
    function factorsOf(text){
      let pos=0, scalar=1;
      const factors=[];
      if(text[pos]==='-'||text[pos]==='+')scalar=text[pos++]==='-'?-1:1;
      while(pos<text.length){
        let terms,nested;
        if(text[pos]==='('){
          const end=matchingClose(text,pos);
          if(end<0)return null;
          const inner=text.slice(pos+1,end);
          if(inner.includes('('))nested=factorsOf(inner);
          if(!nested)terms=termsOf(inner);
          pos=end+1;
        }else{
          const token=text.slice(pos).match(/^(?:\d{1,5}[xy]?|[xy])/);
          if(!token)return null;
          terms=termsOf(token[0]);pos+=token[0].length;
        }
        const power=text.startsWith('^2',pos)?2:1;
        if(power===2)pos+=2;
        if(nested){
          scalar*=nested.scalar**power;
          for(let k=0;k<power;k++)factors.push(...nested.factors);
        }else if(!terms?.length)return null;
        else if(terms.every(t=>!t.x&&!t.y))scalar*=terms[0].n**power;
        else for(let k=0;k<power;k++)factors.push(terms);
        if(!Number.isSafeInteger(scalar)||Math.abs(scalar)>1e8||factors.length>5)return null;
        if(pos<text.length){
          if(text[pos]==='*'){if(++pos===text.length)return null;}
          else if(text[pos]!=='(')return null;
        }
      }
      return {scalar,factors};
    }
    const structure=factorsOf(input);
    if(!structure)return checkWorking();
    const {scalar,factors}=structure;
    let actual=[A.term(scalar)];
    for(const factor of factors) {
      actual=O.simplify(actual.flatMap(a=>factor.map(b=>O.multiply(a,b))));
      if(actual.some(t=>!Number.isSafeInteger(t.n)))return fail();
    }
    if(!equal(actual,expected))return {ok:false,reason:'mismatch',actual};
    const complete=factors.length>1 && factors.every(factor=>
      factor.every(t=>t.x+t.y<=1) && factor.reduce((d,t)=>gcd(d,t.n),0)===1);
    return {ok:complete,reason:complete?'correct':'incomplete',actual};
  }
  const api={check,equal};
  root.S3FactorProducts=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);
