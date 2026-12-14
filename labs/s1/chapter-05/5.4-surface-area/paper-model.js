(function(root){
  'use strict';
  const M=root.PrismMath;
  const presets={
    triangle:[3,4,7],rectangle:[2,3,5],square:[4,4,6],trapezium:[8,4,6],
    pentagon:[8,4,5],hexagon:[6,4,5],notch:[6,6,4],parallel:[7,4,6]
  };
  function initial(tab=0){
    return {kind:'triangle',w:3,d:4,h:7,cut:0,top:1,bottom:0,t:0,missing:-1,ink:[],match:[],
      cam:{...root.GeometryRenderer.isometric,yaw:-Math.PI/4,panX:0,panY:0},pan:false,
      view:[{},{},{}],mode:'paint',from:0,trace:[],reverse:false,claim:'base',shift:3,
      expanded:{},error:'',counter:tab===7};
  }
  const base=({kind,w,d})=>{
    if(kind==='triangle')return [[0,0],[w,0],[0,d]];
    if(kind==='trapezium')return [[0,0],[w,0],[5*w/8,d],[0,d]];
    if(kind==='parallel')return [[0,0],[w,0],[w+3,d],[3,d]];
    return M.base(kind,w,d);
  };
  const model=s=>M.geometry(base(s),s.h,s.counter&&['oblique','edge'].includes(s.claim)?s.shift:0);
  const area=(g,id)=>id<2?g.B:g.edges[id-2]*g.h;
  const supports=(p,i)=>p.every(([x,z])=>{
    const [a,b]=p[i],[c,d]=p[(i+1)%p.length];
    return (c-a)*(z-b)-(d-b)*(x-a)>=-1e-8;
  });
  function change(s,kind){
    if(!Object.hasOwn(presets,kind))return;
    const previous=base(s).length;
    s.kind=kind;
    [s.w,s.d,s.h]=presets[kind];
    const p=base(s);
    if(p.length===previous&&(!supports(p,s.top)||!supports(p,s.bottom))){
      s.top=1;s.bottom=0;s.match=[];s.error='support';
    }
    if(p.length!==previous){
      Object.assign(s,{cut:0,top:1,bottom:0,trace:[],from:0,ink:s.ink.filter(i=>i<2),match:[],error:'shape'});
      if(s.missing>=2)s.missing=-1;
    }
  }
  const order=(n,from,reverse=false)=>Array.from({length:n},(_,i)=>(from+(reverse?-1:1)*i+n)%n);
  const vertex=(i,n)=>String.fromCharCode(65+i%n)+(i>=n?'′':'');
  // Face f keeps its vertex sequence across the whole motion. The two copies
  // of a cut edge are distinguished by the face that carries each one.
  function topology(n){
    const ids=order(n,0);
    return [ids,ids.map(i=>i+n).reverse(),...ids.map(i=>{
      const j=(i+1)%n;
      return [j,i,n+i,n+j];
    })];
  }
  function layout(g,s,t=s.t){
    if(g.s)throw new RangeError('Only right prisms have a rectangular side strip');
    const {n,p,edges,h}=g;
    const seq=order(n,s.cut);
    if(!supports(p,s.top)||!supports(p,s.bottom))throw new RangeError('Unsupported hinge');
    // Swing both ends clear first. Once flat against their own panels the
    // lids stay outside the two parallel planes bounding the moving strip.
    const raw=M.net({p:seq.map(i=>p[i]),edges:seq.map(i=>edges[i]),h,n},
      Math.max(0,(t-30)/70),seq.indexOf(s.top),
      {bottom:seq.indexOf(s.bottom),lids:Math.min(1,t/30),orient:true});
    const faces=[[],[]];
    seq.forEach((id,i)=>{
      faces[id+2]=raw[2+i];
      faces[0][id]=raw[0][i];faces[1][n-1-id]=raw[1][n-1-i];
    });
    return {faces,n};
  }
  function seams(n,s){
    const halves=[],adjacent=new Map();
    topology(n).forEach((face,id)=>{
      if(id===s.missing)return;
      face.forEach((a,k)=>{
        const b=face[(k+1)%face.length],key=[a,b].sort((x,y)=>x-y).join('-');
        const half={a,b,key,id,k,token:id+':'+k,name:vertex(a,n)+vertex(b,n)};
        if(!adjacent.has(key))adjacent.set(key,[]);
        adjacent.get(key).push(half);
        halves.push(half);
      });
    });
    for(const half of halves){
      const {a,b,key}=half,other=adjacent.get(key);
      const vertical=a%n===b%n,edge=vertical?a%n:((a+1)%n===b%n?a%n:b%n);
      const lid=a<n?0:1;
      const hinge=vertical?edge!==s.cut:edge===(lid?s.top:s.bottom);
      Object.assign(half,{vertical,edge,lid,hinge:hinge&&other.length===2,cut:!hinge&&other.length===2});
    }
    return halves;
  }
  const matched=(halves,picks)=>{
    if(picks.length!==2||picks[0]===picks[1])return false;
    const [u,v]=picks.map(k=>halves.find(e=>e.token===k&&e.cut));
    return Boolean(u&&v&&u.a===v.b&&u.b===v.a);
  };
  function trace(s,n,edge){
    const sequence=order(n,s.from,s.reverse);
    s.trace=sequence.slice(0,sequence.indexOf(edge)+1);
  }
  const api={initial,base,model,area,change,supports,topology,vertex,order,layout,seams,matched,trace};
  root.PaperModel=api;
  if(typeof module==='object')module.exports=api;
})(typeof window==='undefined'?globalThis:window);
