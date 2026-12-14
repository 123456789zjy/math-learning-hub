// The language of the card bench is closed. Values and arithmetic never come from DOM text.
(function(root) {
  'use strict';
  const N=root.SchoolNumbers;
  const symbols=['a','b','x','y','+','−','×','÷','(',')','²','³'];
  const goals={
    product:['(','a','−','x',')','×','b'],
    difference:['a','−','x'],sum:['a','+','x'],times:['a','×','x'],
    quotient:['x','÷','b'],average:['(','x','+','a',')','÷','b'],
    reciprocal:['a','÷','(','x','−','b',')'],
    powers:['y','²','÷','(','b','×','x','³',')'],
    letters:['(','a','−','x',')','×','y'],
    ratio:['x','÷','y']
  };
  function mass(k,x,d,each){
    const pieces=Array.from({length:k},()=>({base:x,extra:each?d:0}));
    return {pieces,wrap:each?0:d,total:k*x+d*(each?k:1)};
  }
  const operand=t=>['a','b','x','y'].includes(t);
  const binary=t=>['+','−','×','÷'].includes(t);
  const rank=t=>t==='+'||t==='−'?1:t==='×'||t==='÷'?2:0;
  const exponent=t=>t==='²'?2:t==='³'?3:0;
  function parse(tokens){
    if(!tokens.length||tokens.length>19)return null;
    let i=0;
    function atom(){
      const key=tokens[i++];
      let t;
      if(operand(key))t={key};
      else if(key==='('){
        t=read(1);
        if(!t||tokens[i++]!==')')return null;
      } else return null;
      const power=exponent(tokens[i]);
      if(power){
        if(t.power || t.op)return null;
        i++;t={...t,power};
      }
      return t;
    }
    function read(min){
      let a=atom();
      if(!a)return null;
      while(i<tokens.length){
        const current=tokens[i];
        // A number next to another number cannot unambiguously mean a product.
        const implicit=current==='('||current==='x'||current==='y';
        const op=implicit?'×':current;
        if(rank(op)<min)break;
        if(!implicit)i++;
        const b=read(rank(op)+1);
        if(!b)return null;
        a={op,a,b};
      }
      return a;
    }
    const tree=read(1);
    return i===tokens.length?tree:null;
  }
  function proposal(rows){
    const a=parse(rows[0]);
    if(rows.length===1)return a;
    const b=parse(rows[1]);
    return a&&b?{op:'÷',a,b}:null;
  }
  // Compare groupings and order, not the outcome of any particular substitution.
  function structure(t,s){
    if(!t.op)return String(scalar(t,s))+(t.power?'^'+t.power:'');
    if(t.op==='+'||t.op==='×'){
      const terms=n=>n.op===t.op?[...terms(n.a),...terms(n.b)]:[structure(n,s)];
      return t.op+'('+terms(t).sort().join(',')+')';
    }
    return t.op+'('+structure(t.a,s)+','+structure(t.b,s)+')';
  }
  const scalar=(t,s)=>['a','b'].includes(t.key)?s[t.key]:t.key;
  function evaluate(t,s){
    if(!t.op)return N.frac(BigInt(s[t.key])**BigInt(t.power||1));
    const a=evaluate(t.a,s),b=evaluate(t.b,s);
    if(!a||!b||t.op==='÷'&&!b[0])return null;
    return N.calc(t.op,a,b);
  }
  function formula(t,s,sub=false,focus=false){
    if(!t.op){
      const raw=sub?s[t.key]:scalar(t,s);
      const val=typeof raw==='string'?'<i>'+raw+'</i>':raw<0?'(−'+Math.abs(raw)+')':String(raw);
      return val+(t.power?'<sup>'+t.power+'</sup>':'');
    }
    const child=(c,right)=>{
      let html=formula(c,s,sub);
      const paren=t.op!=='÷'&&c.op&&(rank(t.op)>rank(c.op)||
        t.op==='−'&&right&&rank(c.op)===1);
      if(paren)html='('+html+')';
      return focus&&c.op?'<mark>'+html+'</mark>':html;
    };
    const a=child(t.a,false),b=child(t.b,true);
    if(t.op==='÷')return root.MathRenderer.fraction(a,b);
    if(t.op==='×'&&!sub){
      const coefficient=n=>n.key==='a'||n.key==='b';
      const letter=n=>n.key==='x'||n.key==='y';
      if((coefficient(t.a)||letter(t.a))&&(letter(t.b)||rank(t.b.op)===1))return a+b;
      if((letter(t.a)||rank(t.a.op)===1)&&(coefficient(t.b)||letter(t.b)))return b+a;
    }
    return a+' '+t.op+' '+b;
  }
  function reverse(t){
    if(!t.op)return [t.key,...(t.power?[t.power===2?'²':'³']:[])];
    const branch=n=>n.op?['(',...reverse(n),')']:reverse(n);
    return [...branch(t.a),t.op,...branch(t.b)];
  }
  const api={mass,goals,symbols,binary,parse,proposal,structure,evaluate,formula,reverse};
  root.ExpressionStudio=api;
  if(typeof module!=='undefined')module.exports=api;
})(globalThis);
