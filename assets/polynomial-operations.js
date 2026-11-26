(function (root) {
  const A=root.Algebra;
  const T=A.term;
  const leaf=(...terms)=>({terms});
  const sum=(left,right)=>({op:'+',left,right});
  const subtract=(left,right)=>({op:'−',left,right});
  const product=(left,right)=>({op:'×',left,right});
  const square=left=>({op:'²',left});
  const negate=t=>({...t,n:-t.n});
  const like=(a,b)=>a.x===b.x&&a.y===b.y;
  const multiply=(a,b)=>T(a.n*b.n,a.x+b.x,a.y+b.y);
  function combine(a,b){
    if(!like(a,b)) return null;
    return T(a.n+b.n,a.x,a.y);
  }
  function raw(node){
    if(node.terms)return node.terms;
    const left=raw(node.left), right=raw(node.op==='²'?node.left:node.right);
    if(node.op==='+')return left.concat(right);
    if(node.op==='−')return left.concat(right.map(negate));
    return left.flatMap(a=>right.map(b=>multiply(a,b)));
  }
  function simplify(terms){
    const result=[];
    for(const term of terms){
      const i=result.findIndex(t=>like(t,term));
      if(i<0)result.push(term);
      else result[i]=combine(result[i],term);
    }
    return result.filter(t=>t.n!==0).sort((a,b)=>b.x-a.x||b.y-a.y);
  }
  const show=terms=>terms.length?A.expression(terms):'0';
  function literal(node){
    if(node.terms)return show(node.terms);
    const bracket=n=>'('+literal(n)+')';
    if(node.op==='²')return bracket(node.left)+'<sup>2</sup>';
    const factor=n=>n.terms?.length===1&&n.terms[0].n>0?literal(n):bracket(n);
    if(node.op==='×')return factor(node.left)+' × '+factor(node.right);
    return bracket(node.left)+' '+node.op+' '+bracket(node.right);
  }
  // Read an already expanded sum. Fractional coefficients are outside 6.2–6.3 tasks.
  function parseExpanded(text){
    if(typeof text!=='string'||text.length>180)return null;
    const input=text.trim().replace(/−/g,'-').replace(/([xy])([⁰¹²³⁴⁵⁶⁷⁸⁹]+)/g,
      (_,v,p)=>v+'^'+[...p].map(c=>'⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c)).join(''));
    if(/^[+-]?0+$/.test(input))return [];
    const tokens=input.match(/[+-]?[^+-]+/g);
    if(!tokens||tokens.join('')!==input)return null;
    const terms=[];
    for(const token of tokens){
      const m=/^([+-]?)\s*(\d{1,5})?\s*((?:[xy](?:\^(?:[1-9]|1[0-2]))?\s*){0,2})$/.exec(token.trim());
      if(!m||(!m[2]&&!m[3])||m[2]!==undefined && Number(m[2])===0)return null;
      const t=T((m[1]==='-'?-1:1)*Number(m[2]??1));
      for(const [_,v,p] of m[3].matchAll(/([xy])(?:\^(\d+))?/g)){
        if(t[v])return null;
        t[v]=Number(p??1);
      }
      if(terms.some(old=>like(old,t)))return null;
      terms.push(t);
    }
    return terms;
  }
  root.PolynomialOperations={T,leaf,sum,subtract,product,square,negate,like,multiply,combine,raw,simplify,show,literal,parseExpanded};
})(globalThis);
