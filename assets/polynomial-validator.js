(function(root){
  // Independent dense coefficient table: recursive addition and shift-add convolution.
  const size=13;
  function table(terms){
    const result=Array(size*size).fill(0n);
    for(const {n,d,x,y} of terms){
      if(d!==1||!Number.isSafeInteger(n)||!Number.isInteger(x)||!Number.isInteger(y)||x<0||y<0||x>=size||y>=size)throw new RangeError('Coefficient table domain');
      result[x*size+y]+=BigInt(n);
    }
    return result;
  }
  function operator(node){
    if(node.terms)return table(node.terms);
    const a=operator(node.left), b=node.op==='²'?a:operator(node.right);
    if(node.op==='+')return a.map((v,i)=>v+b[i]);
    if(node.op==='−')return a.map((v,i)=>v-b[i]);
    const result=table([]);
    for(let i=0;i<a.length;i++)if(a[i]){
      for(let j=0;j<b.length;j++)if(b[j]){
        const x=Math.floor(i/size)+Math.floor(j/size), y=i%size+j%size;
        if(x>=size||y>=size)throw new RangeError('Product degree outside domain');
        result[x*size+y]+=a[i]*b[j];
      }
    }
    return result;
  }
  const same=(a,b)=>a.every((n,i)=>n===b[i]);
  const equivalent=(node,terms)=>same(operator(node),table(terms));
  function coefficientEquation(zero,one,target,x,y){
    const i=x*size+y, base=operator(zero)[i], slope=operator(one)[i]-base;
    const difference=BigInt(target)-base;
    return !slope||difference%slope?null:Number(difference/slope);
  }
  root.PolynomialValidator={equivalent,coefficientEquation};
})(globalThis);
