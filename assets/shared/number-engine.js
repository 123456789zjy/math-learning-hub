(function(root){
  function gcd(a,b){a=a<0n?-a:a;b=b<0n?-b:b;while(b)[a,b]=[b,a%b];return a;}
  function frac(n,d=1n){
    n=BigInt(n);d=BigInt(d);
    if(!d)throw new RangeError('zero denominator');
    if(d<0n){n=-n;d=-d;}
    const g=gcd(n,d);return [n/g,d/g];
  }
  function scaledRounded([n,d],places){
    const scale=10n**BigInt(places);
    const magnitude=n<0n?-n:n;
    return (n<0n?-1n:1n)*((2n*magnitude*scale+d)/(2n*d));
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
  function matchesSignificantFigures(raw,expected,count){
    const input=String(raw??'').normalize('NFKC').trim().replace('−','-');
    const match=/^[+-]?(\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?$/i.exec(input);
    if(!match||!Number.isFinite(expected)||!Number.isInteger(count)||count<1||count>100)return false;
    const digits=match[1].replace('.','').replace(/^0+/,'');
    return digits.length===count&&Number(input)===Number(expected.toPrecision(count));
  }
  function squaredSurd(raw){
    let s=String(raw??'').normalize('NFKC').trim().replace(/sqrt/gi,'√').replace(/[×·]/g,'*').replace(/÷/g,'/').replace(/\s/g,'');
    if(!s||s.length>64)return null;
    // A monomial in positive square roots is determined exactly by its square.
    const tokens=s.match(/\d+(?:\.\d+)?|√|[()*/]/g)||[];
    if(tokens.join('')!==s)return null;
    let i=0;
    function atom(){
      const token=tokens[i++];
      if(token==='('){const q=product();if(tokens[i++]!==')')throw 0;return q;}
      if(token==='√'){
        let n;
        if(tokens[i]==='('){
          i++;const start=i;while(i<tokens.length&&tokens[i]!==')')i++;
          n=parse(tokens.slice(start,i).join(''));if(tokens[i++]!==')')throw 0;
        }else n=parse(tokens[i++]);
        if(!n||n[0]<0n)throw 0;return n;
      }
      const n=parse(token);if(!n||n[0]<0n)throw 0;return calc('×',n,n);
    }
    function product(){
      let q=atom();
      while(i<tokens.length&&tokens[i]!==')'){
        const op=tokens[i];if(op==='*'||op==='/')i++;else if(op!=='√'&&op!=='(')throw 0;
        q=calc(op==='/'?'÷':'×',q,atom());
      }return q;
    }
    try{const q=product();return i===tokens.length?q:null;}catch{return null;}
  }
  function matchesPositiveRoot(raw,squared){
    const expected=Array.isArray(squared)?squared:parse(String(squared));
    return !!expected && expected[0]>0n && same(squaredSurd(raw),expected);
  }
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
  const api={matchesSignificantFigures,frac,scaledRounded,calc,parse,same,squaredSurd,matchesPositiveRoot,factors,primes,hcf,lcm,missing,node,value,solve,transform,dotCount,readEquation};
  root.SchoolNumbers=api;
  if(typeof module!=='undefined')module.exports=api;
})(globalThis);
