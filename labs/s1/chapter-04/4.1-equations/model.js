// Every operation works on [a,b,c,d] for ax+b = cx+d. Grouping in the
// original problem is kept separately so checking never uses a later equation.
(function(root){
  'use strict';
  const N=root.SchoolNumbers,{calc:C,frac:F,same}=N;
  const sets=[
    ['basic',2,5,0,-1],['both',3,4,1,10],['split',-1,7,1,2],
    ['zero',0,0,-4,0],['fraction',0,8,-1,6,3],
    ['over',1,-4,0,5,3],['times',1,3,0,8,4],['volume',1,18,0,14,3]
  ];
  const starter=(i=0)=>{
    const [kind,a,b,c,d,k=1]=sets[i];
    return {kind,a,b,c,d,k};
  };
  const group=g=>['over','volume','times'].includes(g.kind);
  function original(g){
    const {kind,a,b,c,d,k}=g;
    if(kind==='times')return [F(k*a),F(k*b),F(c),F(d)];
    if(group(g))return [F(a,k),F(b,k),F(c),F(d)];
    return [F(a),F(b),F(c,kind==='fraction'?k:1),F(d)];
  }
  const opposite=f=>[-f[0],f[1]];
  const abs=f=>f[0]<0n?opposite(f):f;
  const swap=eq=>eq.slice(2).concat(eq.slice(0,2));
  const values=(eq,t)=>[0,2].map(i=>C('+',C('×',eq[i],t),eq[i+1]));
  function input(s){
    const v=N.parse(s);
    return v&&abs(v)[0]<=100n*v[1]&&v[1]<=1000000n?v:null;
  }
  function step(eq,op,value,variable=false){
    if(!value[0]&&op==='÷')return {issue:'division'};
    if(!value[0]&&op==='×')return {issue:'erased'};
    if(!value[0])return {issue:'unchanged'};
    const result=variable?eq.map((v,i)=>i%2?v:C(op,v,value)):N.transform(eq,op,value);
    if(result.every((v,i)=>same(v,eq[i])))return {issue:'unchanged'};
    if(result.some(f=>abs(f)[0]>999999n||f[1]>999999n))return {issue:'large'};
    if(!same(N.solve(result),N.solve(eq)))throw Error('solution changed');
    return {op,value,variable,before:eq,after:result};
  }
  function move(eq,i){
    const t=eq[i];
    return step(eq,t[0]<0?'+':'−',abs(t),!(i%2));
  }
  const scale=(bags=2,units=2,mass=3)=>{
    const total=bags*mass+units;
    return {bags,units,total,initial:[bags,units,total],trial:[0,0],history:[]};
  };
  // A temporary imbalance is evidence, never a step in the solution.
  function weigh(p,left,right){
    const [a,b]=p.trial.map((v,i)=>v+(i===0?left:right));
    if(a>p.units||b>p.total)return {issue:'missing'};
    if(p.units-a>16||p.total-b>40)return {issue:'full'};
    if(a!==b)return {...p,trial:[a,b]};
    const next={...p,units:p.units-a,total:p.total-b,trial:[0,0]};
    if(a)next.history=p.history.concat({op:a>0?'−':'+',n:Math.abs(a),before:[p.bags,p.units,p.total]});
    return next;
  }
  function divide(p,n){
    if(p.trial.some(Boolean))return {issue:'unequal'};
    if(!Number.isInteger(n)||n<2||[p.bags,p.units,p.total].some(v=>v%n))return {issue:'pieces'};
    return {...p,bags:p.bags/n,units:p.units/n,total:p.total/n,history:p.history.concat({op:'÷',n,before:[p.bags,p.units,p.total]})};
  }
  const api={starter,group,original,swap,opposite,abs,values,input,step,move,scale,weigh,divide};
  if(typeof module!=='undefined')module.exports=api;
  else root.EquationStudio=api;
})(globalThis);
