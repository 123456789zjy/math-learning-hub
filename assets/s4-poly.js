(function(root){
  'use strict';
  const T=root.S4LineTools,{q,str,eq}=T;
  function clean(p){
    const a=p.map(str);while(a.length>1&&eq(a[a.length-1],0))a.pop();
    return a.length?a:['0'];
  }
  const zero=p=>p.length===1&&eq(p[0],0);
  const degree=p=>zero(clean(p))?-1:clean(p).length-1;
  const same=(p,r)=>!!(p&&r)&&clean(p).length===clean(r).length&&clean(p).every((x,i)=>eq(x,clean(r)[i]));
  const join=(op,p,r)=>clean(Array.from({length:Math.max(p.length,r.length)},(_,i)=>op(p[i]??0,r[i]??0)));
  const add=(p,r)=>join(T.add,p,r),sub=(p,r)=>join(T.sub,p,r),scale=(p,n)=>clean(p.map(x=>T.mul(x,n)));
  function mul(p,r){const out=Array(p.length+r.length-1).fill('0');p.forEach((x,i)=>r.forEach((y,j)=>out[i+j]=T.add(out[i+j],T.mul(x,y))));return clean(out);}
  const evaluate=(p,x)=>str(p.reduceRight((sum,c)=>T.add(T.mul(sum,x),c),q(0)));
  function term(c,k){return clean([...Array(k).fill('0'),str(c)]);}
  function divide(p,d){
    const D=clean(d);if(zero(D))return null;let Q=['0'],R=clean(p);const steps=[];
    while(degree(R)>=degree(D)){
      const c=str(T.div(R.at(-1),D.at(-1))),k=R.length-D.length,t=term(c,k),multiple=mul(D,t),next=sub(R,multiple);
      steps.push({R,multiple,next,c,k,t});Q=add(Q,t);R=next;
    }
    return {Q,R,steps};
  }
  const powers=['','x','x²','x³','x⁴','x⁵','x⁶','x⁷','x⁸','x⁹'];
  function text(p){const v=clean(p);return T.expression(v.slice().reverse(),v.map((_,i)=>powers[i]??'x^'+i).reverse());}
  function parse(input){
    const raw=String(input??'').replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹]+/g,s=>'^'+[...s].map(c=>'⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c)).join('')).normalize('NFKC').replace(/[−–]/g,'-').replace(/[×·]/g,'*').toLowerCase().trim();
    if(!raw||raw.length>150||/\d\s+\d/.test(raw))return null;
    const s=raw.replace(/\s/g,''),tokens=s.match(/(?:\d+(?:\.\d*)?|\.\d+)|[x()+*/^\-]/g)||[];
    if(s!==tokens.join(''))return null;
    let i=0;
    const checked=p=>{if(p.length>10||p.some(n=>String(n).length>70))throw Error();return p;};
    function primary(){const t=tokens[i++];let p;
      if(t==='('){p=sum();if(tokens[i++]!==')')throw Error();}
      else if(t==='x')p=['0','1'];else if(q(t))p=[str(t)];else throw Error();
      if(tokens[i]==='^'){i++;const k=tokens[i++];if(!/^\d$/.test(k))throw Error();let z=['1'];for(let j=0;j<+k;j++)z=checked(mul(z,p));p=z;}
      return p;}
    function signed(){if(tokens[i]==='-'){i++;return scale(signed(),-1);}if(tokens[i]==='+'){i++;return signed();}return primary();}
    function product(){let p=signed();while(['*','/','x','('].includes(tokens[i])){
      const op=tokens[i],explicit=op==='*'||op==='/';if(explicit)i++;const z=explicit?signed():primary();
      if(op==='/'){if(z.length!==1||eq(z[0],0))throw Error();p=scale(p,T.div(1,z[0]));}
      else p=checked(mul(p,z));}return p;}
    function sum(){let p=product();while(['+','-'].includes(tokens[i])){const op=tokens[i++];p=op==='+'?add(p,product()):sub(p,product());}return p;}
    try{const p=sum();return i===tokens.length?clean(p):null;}catch{return null;}
  }
  root.S4Poly={clean,degree,same,add,sub,mul,scale,evaluate,term,divide,text,parse};
  if(typeof module!=='undefined'&&module.exports)module.exports=root.S4Poly;
})(globalThis);
