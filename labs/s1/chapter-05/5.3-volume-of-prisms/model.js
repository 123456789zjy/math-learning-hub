/* Pure mathematics. Shared by rendering, questions and independent tests. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.VolumeModel = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  function positive(n, name = 'dimension') {
    if (!Number.isFinite(n) || n <= 0) throw new RangeError(name);
    return n;
  }
  const volume = (B, h) => positive(B, 'B') * positive(h, 'h');
  const triangleArea = (b, t) => positive(b) * positive(t) / 2;
  const height = (V, B) => positive(V, 'V') / positive(B, 'B');
  function base(shape, a, b, top) {
    positive(a); positive(b);
    if (shape === 'triangle') return [[-a/2, -b/3], [a/2, -b/3], [0, 2*b/3]];
    if (shape === 'trapezium') {
      positive(top);
      return [[-a/2,-b/2],[a/2,-b/2],[top/2,b/2],[-top/2,b/2]];
    }
    return [[-a/2,-b/2],[a/2,-b/2],[a/2,b/2],[-a/2,b/2]];
  }
  function area(points) {
    return Math.abs(points.reduce((s,p,i) => {
      const q = points[(i+1)%points.length]; return s+p[0]*q[1]-q[0]*p[1];
    },0))/2;
  }
  function prism(points, h) {
    positive(h);
    const low = points.map(([x,z]) => [x,0,z]);
    const high = points.map(([x,z]) => [x,h,z]);
    return { points, h, B: area(points), V: volume(area(points), h),
      faces: [{p:low,role:'base'}, {p:high,role:'base'}, ...low.map((p,i)=>({
        p:[p,low[(i+1)%low.length],high[(i+1)%low.length],high[i]],role:'side',index:i
      }))] };
  }
  function areaBase(shape, B) {
    const s = Math.sqrt(positive(B));
    return shape === 'triangle' ? base(shape,2*s,s) : base('rectangle',s,s);
  }
  function transfer(a,b,depth,A,capacityHeight,t) {
    [a,b,depth,A,capacityHeight].forEach(x=>positive(x));
    if (!Number.isFinite(t)||t<0||t>1) throw new RangeError('progress');
    const initial = a*b*depth, sent=initial*t, capacity=A*capacityHeight;
    const received=Math.min(sent,capacity), overflow=Math.max(0,sent-capacity);
    return {initial,sent,left:initial-sent,received,overflow,
      sourceDepth:depth*(1-t),targetDepth:received/A,capacity};
  }
  const cmToMm = n => positive(n)*10;
  const cubicCmToCubicMm = n => positive(n)*1000;
  function rng(seed) {
    let s=seed>>>0;
    return () => {s=(Math.imul(1664525,s)+1013904223)>>>0;return s/4294967296;};
  }
  function question(level, random=Math.random, forcedType) {
    const int=(a,b)=>a+Math.floor(random()*(b-a+1));
    const types={foundation:['layers','units','compare','same'],
      application:['triangle','trapezium','step','height','base'],
      challenge:['triangleHeight','transfer','roof','design']};
    const type=forcedType||types[level][int(0,types[level].length-1)];
    let a=int(2,8), b=int(2,7), h=int(3,10);
    if (h===b) h=h===10?9:h+1;
    const B=triangleArea(a,b), V=B*h;
    let answer, unit='cm³', mode='input', data={a,b,h,B,V}, wrong=[];
    switch(type) {
      case 'layers': answer=a*b*h;mode='mc';wrong=[{value:a*b+h,code:'add'},{value:a*b,code:'baseOnly'},{value:a+b+h,code:'add'},{value:a*h,code:'missingDimension'},{value:b*h,code:'missingDimension'},{value:a*b*(h+1),code:'layerCount'}];break;
      case 'units': answer='cm³';unit='';mode='mc';wrong=[{value:'cm²',code:'units'},{value:'cm',code:'units'},{value:'cm⁴',code:'units'}];break;
      case 'compare': data={B1:a*2,h1:6,B2:a*3,h2:2};answer='A';unit='';mode='mc';wrong=[{value:'B',code:'largerBase'},{value:'equal',code:'largerBase'},{value:'unknown',code:'largerBase'}];break;
      case 'same': data={B:a*b,h};answer='equal';unit='';mode='mc';wrong=[{value:'A',code:'shape'},{value:'B',code:'shape'},{value:'unknown',code:'shape'}];break;
      case 'triangle': answer=V;wrong=[{value:2*V,code:'half'},{value:B*b,code:'twoHeights'},{value:B,code:'baseOnly'}];break;
      case 'trapezium': {const top=int(1,a-1);data={a,top,b,h,B:(a+top)*b/2};answer=data.B*h;wrong=[{value:(a+top)*b*h,code:'half'},{value:a*b*h,code:'trapezium'}];break;}
      case 'step': {const cut=int(1,a-1),cutH=int(1,b-1);data={a,b,h,cut,cutH,B:a*b-cut*cutH};answer=data.B*h;wrong=[{value:a*b*h,code:'cut'},{value:data.B,code:'baseOnly'}];break;}
      case 'height': data={B:a*b,V:a*b*h,a,b,h};answer=h;unit='cm';wrong=[{value:data.V*data.B,code:'inverse'},{value:data.B,code:'inverse'}];break;
      case 'base': data={h,V:a*b*h,a,b};answer=a*b;unit='cm²';wrong=[{value:data.V*h,code:'inverse'},{value:h,code:'inverse'}];break;
      case 'triangleHeight': answer=b;unit='cm';wrong=[{value:b/2,code:'halfInverse'},{value:h,code:'twoHeights'},{value:B,code:'inverse'}];break;
      case 'transfer': {const source=a*b*h,A=int(3,10)*2,H=int(2,9);data={a,b,h,A,H,source};answer=Math.max(0,source-A*H);wrong=[{value:source,code:'capacity'},{value:source/A,code:'capacity'}];break;}
      case 'roof': {const wall=int(2,6),roof=int(2,5);data={a,wall,roof,h,B:a*wall+a*roof/2};answer=data.B*h;wrong=[{value:a*(wall+roof)*h,code:'roof'},{value:data.B,code:'baseOnly'}];break;}
      case 'design': {const V0=a*b*h,B2=2*a*b;data={V:V0,B:B2,a,b,h};answer=V0/B2;unit='cm';wrong=[{value:h,code:'conserveHeight'},{value:h*2,code:'inverse'}];break;}
      default: throw new Error('Unknown question type');
    }
    const options=[];
    if(mode==='mc') {
      options.push({value:answer,code:'correct'});
      wrong.forEach(w=>{if(!options.some(o=>String(o.value)===String(w.value))) options.push(w);});
      options.splice(4);
      if(options.length!==4) throw new Error('Question must have four diagnostic options');
      for(let i=options.length-1;i>0;i--){const j=int(0,i);[options[i],options[j]]=[options[j],options[i]];}
    }
    return {level,type,data,answer,unit,mode,options,wrong};
  }
  function check(q, raw) {
    if (raw===null||String(raw).trim()==='') return {valid:false,correct:false,code:'missing'};
    const value=q.mode==='mc'?String(raw):Number(raw);
    if(q.mode!=='mc'&&!Number.isFinite(value))return {valid:false,correct:false,code:'missing'};
    const correct=q.mode==='mc'?value===String(q.answer):Math.abs(value-q.answer)<1e-7;
    const match=[...q.options,...q.wrong].find(w=>q.mode==='mc'?String(w.value)===value:Math.abs(w.value-value)<1e-7);
    return {valid:true,correct,code:correct?'correct':match?.code||'reason'};
  }
  return {positive,volume,triangleArea,height,base,area,prism,areaBase,transfer,cmToMm,cubicCmToCubicMm,rng,question,check};
});
