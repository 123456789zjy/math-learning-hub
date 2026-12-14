// Keep the original number positions even after reducing a subexpression.
// A bracket is an inclusive interval of original positions, never a decoration.
(function (root) {
  'use strict';
  const N = root.SchoolNumbers;
  const examples = [
    ['2 + 5 × 3'], ['16 − 4 + 3 × 2'], ['24 ÷ 3 × 2'],
    ['24 ÷ 3 × 2', [], 2],
    ['2 + 3 × 6 − 4', [[0,1],[2,3]]],
    ['2 ÷ 10 × 6 − 4', [[1,3],[2,3]]],
    ['4 ÷ 10 − 6 − 4', [[1,3],[2,3]]],
    ['0.2 + 5/3 × 2/5'], ['7/8 − 1/4 + 1/3'],
    ['16 ÷ 2 × 22 − 16 − 4', [[1,4],[2,4],[3,4]]]
  ];
  function start(index = 0) {
    const [text, groups = [], squared = -1] = examples[index];
    const tokens = text.split(' ');
    return {index, values: tokens.filter((_,i) => i%2 === 0),
      ops: tokens.filter((_,i) => i%2), groups, squared, steps:[]};
  }
  function build(state) {
    const {values,ops,groups,squared} = state;
    const parts = values.map(raw => {
      if(!/^(?:\d{1,2}(?:\.\d{1,2})?|\d{1,2}\/\d{1,2})$/.test(raw)) throw Error('input');
      const n=N.parse(raw);
      if (!n) throw Error('zero');
      return n;
    });
    function parse(lo, hi, path) {
      const group = groups.filter(([l,h]) => l===lo && h===hi).length;
      if (lo === hi) {
        const val=parts[lo], power=lo===squared;
        return {lo,hi,path,power,raw:values[lo],base:val,group,
          value:power ? N.calc('×',val,val) : val};
      }
      // Choose the rightmost operator of lowest priority outside inner brackets.
      let pos=-1, priority=3;
      for(let i=lo; i<hi; i++){
        if(groups.some(([l,h])=>lo<=l && h<=hi && (l!==lo||h!==hi) && l<=i && i<h)) continue;
        const rank='×÷'.includes(ops[i]) ? 2 : 1;
        if(rank<=priority){pos=i;priority=rank;}
      }
      if(pos<0)throw Error('group');
      const a=parse(lo,pos,path+'l'), b=parse(pos+1,hi,path+'r');
      if(ops[pos]==='÷' && !b.value[0]) throw Error('zero');
      const value=N.calc(ops[pos],a.value,b.value);
      if(value[0]<0n) throw Error('negative');
      return {lo,hi,path,op:ops[pos],pos,a,b,value,group};
    }
    const tree=parse(0,values.length-1,'r');
    function mark(t) {
      t.done=state.steps.includes(t.path);
      t.leaf=t.done || (!t.power && !t.op);
      if(!t.leaf && t.op){mark(t.a);mark(t.b);}
      return t;
    }
    return mark(tree);
  }
  function nodes(t) {
    return t.leaf ? [] : t.power ? [t] : [t,...nodes(t.a),...nodes(t.b)];
  }
  function ready(t) {return !t.leaf && (t.power || (t.a.leaf && t.b.leaf));}
  function reduce(state,path) {
    const node=nodes(build(state)).find(t=>t.path===path);
    if(!node || !ready(node))throw Error('pending');
    return {...state,steps:[...state.steps,path]};
  }
  function regroup(state,lo,hi) {
    if(!Number.isInteger(lo)||!Number.isInteger(hi)||lo<0||hi>=state.values.length||lo>=hi)throw Error('group');
    const next={...state,groups:[[lo,hi]],steps:[]};
    build(next);
    return next;
  }
  function decimal([num,den]) {
    let s=String(num/den), rem=num%den;
    if(!rem)return s;
    s+='.';
    for(let i=0;i<18 && rem;i++){
      rem*=10n;s+=String(rem/den);rem%=den;
    }
    return rem?null:s;
  }
  root.OperationBench={start,build,nodes,ready,reduce,regroup,decimal,count:examples.length};
  if(typeof module!=='undefined')module.exports=root.OperationBench;
})(globalThis);
