(function(root){
  'use strict';
  function describe(values){
    const ordered=values.slice().sort((a,b)=>a-b),n=ordered.length;
    const sum=ordered.reduce((a,b)=>a+b,0),frequency=new Map();
    for(const x of ordered)frequency.set(x,(frequency.get(x)||0)+1);
    const largest=Math.max(0,...frequency.values());
    const modes=largest<2?[]:Array.from(frequency).filter(([,count])=>count===largest).map(([x])=>x);
    const median=n?(ordered[Math.floor((n-1)/2)]+ordered[Math.floor(n/2)])/2:null;
    return {n,sum,ordered,frequency,modes,median,mean:n?sum/n:null};
  }
  function weighted(values,weights){
    if(values.length!==weights.length||weights.some(w=>!Number.isFinite(w)||w<0))throw RangeError('Invalid weights');
    const weight=weights.reduce((a,b)=>a+b,0),total=values.reduce((s,x,i)=>s+x*weights[i],0);
    return {weight,total,mean:weight?total/weight:null};
  }
  root.S3DataMeasures={describe,weighted};
  if(typeof module!=='undefined'&&module.exports)module.exports=root.S3DataMeasures;
})(globalThis);
