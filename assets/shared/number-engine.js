(function(root){
  function gcd(a,b){a=a<0n?-a:a;b=b<0n?-b:b;while(b)[a,b]=[b,a%b];return a;}
  function frac(n,d=1n){
    n=BigInt(n);d=BigInt(d);
    if(!d)throw new RangeError('zero denominator');
    if(d<0n){n=-n;d=-d;}
    const g=gcd(n,d);return [n/g,d/g];
  }
  function calc(op,[a,b],[c,d]){
    switch(op){
      case '+':return frac(a*d+c*b,b*d);
      case '−':return frac(a*d-c*b,b*d);
      case '×':return frac(a*c,b*d);
      case '÷':return frac(a*d,b*c);
      default:throw new Error('Unknown operation');
    }
  }
  function parse(value){
    const s=String(value).trim().replace(/^−/,'-');
    if(!s||s.length>40)return null;
    if(/^[+-]?\d+\s*\/\s*[+-]?\d+$/.test(s)){
      const [n,d]=s.split('/').map(BigInt);return d?frac(n,d):null;
    }
    if(!/^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(s))return null;
    const parts=s.split('.');
    return frac(BigInt(parts.join('')),10n**BigInt(parts[1]?.length||0));
  }
  const same=(a,b)=>!!a&&!!b&&a[0]*b[1]===b[0]*a[1];
  const factors=n=>Array.from({length:n},(_,i)=>i+1).filter(k=>n%k===0);
  function primes(n){
    const result=[];
    for(let d=2;d*d<=n;d++)while(n%d===0){result.push(d);n/=d;}
    if(n>1)result.push(n);return result;
  }
  const hcf=ns=>Number(ns.map(BigInt).reduce(gcd));
  const lcm=ns=>Number(ns.map(BigInt).reduce((a,b)=>a*b/gcd(a,b)));
  function missing(digits,position,divisors,parity=null){
    return Array.from({length:10},(_,i)=>i).filter(i=>{
      if(position===0&&!i)return false;
      const n=Number(digits.map((v,j)=>j===position?i:v).join(''));
      return divisors.every(d=>n%d===0)&&(parity===null||n%2===parity);
    });
  }
  const node=(op,left,right)=>({op,left,right});
  const value=tree=>Array.isArray(tree)?tree:calc(tree.op,value(tree.left),value(tree.right));
  function solve([a,b,c,d]){return calc('÷',calc('−',d,b),calc('−',a,c));}
  function transform(eq,op,k){
    if((op==='×'||op==='÷')&&!k[0])return null;
    return eq.map((part,i)=>i%2||op==='×'||op==='÷'?calc(op,part,k):part);
  }
  // Parse a bounded affine expression in x; each node is [coefficient, constant].
  function readEquation(source){
    if(typeof source!=='string'||source.length>100||/\d\s+\d/.test(source))return null;
    const cleaned=source.replace(/[−×÷]/g,c=>({'−':'-','×':'*','÷':'/'}[c])).replace(/\s+/g,'');
    const tokens=cleaned.match(/\d+(?:\.\d+)?|[x()=+*\/-]/g)||[];
    if(tokens.join('')!==cleaned)return null;
    let index=0;
    function atom(){
      const t=tokens[index++];
      if(t==='('){
        const item=expression();
        if(tokens[index++]!==')')throw Error('bracket');
        return item;
      }
      if(t==='-'||t==='+'){
        const value=atom();
        return t==='-'?value.map(v=>calc('×',v,frac(-1))):value;
      }
      if(t==='x')return [frac(1),frac(0)];
      const number=parse(t);
      if(!number)throw Error('number');
      return [frac(0),number];
    }
    function term(){
      let left=atom();
      while(['*','/','x','('].includes(tokens[index])){
        const op=tokens[index]==='*'||tokens[index]==='/'?tokens[index++]:'*';
        const right=atom();
        if(op==='/'){
          if(right[0][0])throw Error('variable denominator');
          left=left.map(v=>calc('÷',v,right[1]));
        }else{
          if(left[0][0]&&right[0][0])throw Error('nonlinear');
          left=[calc('+',calc('×',left[0],right[1]),calc('×',left[1],right[0])),calc('×',left[1],right[1])];
        }
      }
      return left;
    }
    function expression(){
      let left=term();
      while(tokens[index]==='+'||tokens[index]==='-'){
        const op=tokens[index++]==='+'?'+':'−',right=term();
        left=left.map((v,i)=>calc(op,v,right[i]));
      }
      return left;
    }
    try{
      const left=expression();
      if(tokens[index++]!=='=')return null;
      const right=expression();
      const equation=left.concat(right);
      return index===tokens.length&&!same(left[0],right[0])?equation:null;
    }catch{return null;}
  }
  const dotCount=(kind,n,a=2,b=3)=>({odd:()=>2*n-1,even:()=>2*n,square:()=>n*n,triangle:()=>n*(n+1)/2,linear:()=>a*n+b}[kind]());
  const api={frac,calc,parse,same,factors,primes,hcf,lcm,missing,node,value,solve,transform,dotCount,readEquation};
  root.SchoolNumbers=api;
  if(typeof module!=='undefined')module.exports=api;
})(globalThis);
