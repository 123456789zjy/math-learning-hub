(function(root){
  'use strict';
  const N=root.SchoolNumbers;
  function pairOfFractions(raw){
    const text=String(raw??'').normalize('NFKC').replace(/−/g,'-').trim();
    const inner=text.startsWith('(')&&text.endsWith(')')?text.slice(1,-1):text;
    const parts=inner.split(',').map(v=>N.parse(v.trim()));
    return parts.length===2&&parts.every(Boolean)?parts:null;
  }
  function parsePair(raw){
    const parts=pairOfFractions(raw);
    return parts&&parts.map(([n,d])=>Number(n)/Number(d));
  }
  // Exact integer/rational targets avoid accepting a rounded decimal as a third.
  function samePair(raw,point){
    const parts=pairOfFractions(raw);
    return !!parts&&parts.every((q,i)=>{
      const target=point[i];
      return Array.isArray(target)?N.same(q,N.frac(...target)):N.same(q,N.parse(String(target)));
    });
  }
  function isSecondPoint(raw,anchor,direction){
    const parts=pairOfFractions(raw);
    if(!parts||(!direction[0]&&!direction[1]))return false;
    const [dx,dy]=parts.map((v,i)=>N.calc('−',v,N.parse(String(anchor[i]))));
    if(!dx[0]&&!dy[0])return false;
    return N.same(N.calc('×',dx,N.parse(String(direction[1]))),
      N.calc('×',dy,N.parse(String(direction[0]))));
  }
  function clipLine(a,b,{xmin,xmax,ymin,ymax}){
    const dx=b[0]-a[0],dy=b[1]-a[1];
    if(!dx&&!dy)return null;
    let lo=-Infinity,hi=Infinity;
    for(const [v,d,min,max] of [[a[0],dx,xmin,xmax],[a[1],dy,ymin,ymax]]){
      if(!d){if(v<min||v>max)return null;continue;}
      const t0=(min-v)/d,t1=(max-v)/d;
      lo=Math.max(lo,Math.min(t0,t1));
      hi=Math.min(hi,Math.max(t0,t1));
    }
    return lo<=hi?[[a[0]+dx*lo,a[1]+dy*lo],[a[0]+dx*hi,a[1]+dy*hi]]:null;
  }
  const api={parsePair,samePair,isSecondPoint,clipLine};
  root.S3CoordinateTools=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);
