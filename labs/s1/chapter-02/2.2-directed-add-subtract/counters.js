// Both operands, the flag and the displacement are integer tick counts.
// The tick denominator is fixed for a whole scene, even while dragging.
(function (root) {
  'use strict';
  function create(q=2, a=4, op='−', b=-6) {
    if (![2,6,10].includes(q) || !['+','−'].includes(op) ||
        ![a,b].every(v => Number.isInteger(v) && Math.abs(v)<=6*q)) throw RangeError('grid');
    const whole = a%q===0 && b%q===0;
    const tokens = whole ? Array(Math.abs(a/q)).fill(Math.sign(a)) : [];
    return {q,a,op,b,whole,tokens,steps:0,flag:null};
  }
  const net = s => s.tokens.reduce((sum,n)=>sum+n,0);
  const delta = s => s.op==='+' ? s.b : -s.b;
  const end = s => s.a+delta(s);
  function move(s, action, i, j) {
    if (!s.whole) return 'units';
    const tokens = s.tokens.slice();
    let steps=s.steps;
    switch (action) {
      case 'pair':
        if(tokens.length>=48)return 'full';
        tokens.push(1,-1);
        break;
      case 'cancel':
        if (tokens[i]*tokens[j]!==-1) return 'opposite';
        tokens.splice(Math.max(i,j),1);
        tokens.splice(Math.min(i,j),1);
        break;
      case 'add':
      case 'take':
        if(steps>=Math.abs(s.b/s.q))return 'complete';
        if (action==='add') {
          if(s.op!=='+')return 'remove';
          tokens.push(Math.sign(s.b));
        } else {
          if(s.op!=='−')return 'add';
          if(tokens[i]!==Math.sign(s.b))return 'sign';
          tokens.splice(i,1);
        }
        steps++;
        break;
      default: return 'target';
    }
    return {...s,tokens,steps};
  }
  function relocate(s, which, tick) {
    const cap=v=>Math.min(6*s.q,Math.max(-6*s.q,v));
    if (!Number.isInteger(tick)) throw RangeError('tick');
    if(which==='flag')return {...s,flag:tick};
    if(which==='a')return cap(tick)===s.a?s:create(s.q,cap(tick),s.op,s.b);
    const b=cap((tick-s.a)*(s.op==='+'?1:-1));
    return b===s.b?s:create(s.q,s.a,s.op,b);
  }
  const api={create,net,delta,end,move,relocate};
  root.DirectedCounters=api;
  if(typeof module!=='undefined')module.exports=api;
})(globalThis);
