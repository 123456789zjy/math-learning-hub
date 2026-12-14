(function (root) {
  const EPS = 1e-7;
  const cross = (a,b,c) => (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
  const distance = (a,b) => Math.hypot(a[0]-b[0],a[1]-b[1]);
  const signed = p => p.reduce((sum,a,i)=>{const b=p[(i+1)%p.length];return sum+a[0]*b[1]-a[1]*b[0];},0)/2;
  const area = p => Math.abs(signed(p));
  const between = (p,a,b) => Math.abs(cross(a,b,p))<EPS &&
    p.every((v,i)=>v>=Math.min(a[i],b[i])-EPS&&v<=Math.max(a[i],b[i])+EPS);
  function intersects(a,b,c,d){
    if(between(a,c,d)||between(b,c,d)||between(c,a,b)||between(d,a,b))return true;
    return cross(a,b,c)*cross(a,b,d)<-EPS && cross(c,d,a)*cross(c,d,b)<-EPS;
  }
  function classify(p){
    const n=p.length;
    if(n<3||p.some((a,i)=>distance(a,p[(i+1)%n])<EPS))return 'degenerate';
    for(let i=0;i<n;i++)for(let j=i+2;j<n;j++){
      if(i===0&&j===n-1)continue;
      if(intersects(p[i],p[(i+1)%n],p[j],p[(j+1)%n]))return 'crossed';
    }
    if(area(p)<EPS||p.some((a,i)=>Math.abs(cross(p[(i+n-1)%n],a,p[(i+1)%n]))<EPS))return 'degenerate';
    const angles=p.map((a,i)=>{
      const b=p[(i+n-1)%n],c=p[(i+1)%n];
      const dot=(b[0]-a[0])*(c[0]-a[0])+(b[1]-a[1])*(c[1]-a[1]);
      const angle=Math.acos(Math.max(-1,Math.min(1,dot/(distance(a,b)*distance(a,c)))))*180/Math.PI;
      return cross(b,a,c)*signed(p)<0?360-angle:angle;
    });
    const lengths=p.map((a,i)=>distance(a,p[(i+1)%n]));
    const equal=values=>Math.max(...values)-Math.min(...values)<EPS;
    return {angles,lengths,regular:equal(lengths)&&equal(angles),concave:angles.some(a=>a>180)};
  }
  const clean=p=>p.filter((a,i)=>Math.abs(cross(p[(i+p.length-1)%p.length],a,p[(i+1)%p.length]))>EPS);
  function split(boundary,a,b){
    if(distance(a,b)<EPS)return null;
    const ring=boundary.flatMap((p,i)=>{
      const q=boundary[(i+1)%boundary.length];
      return [p,...[a,b].filter(v=>distance(v,p)>EPS&&distance(v,q)>EPS&&between(v,p,q)).sort((v,w)=>distance(p,v)-distance(p,w))];
    });
    const i=ring.findIndex(p=>distance(a,p)<EPS),j=ring.findIndex(p=>distance(b,p)<EPS);
    if(i<0||j<0)return null;
    for(let k=0;k<ring.length;k++){
      const p=ring[k],q=ring[(k+1)%ring.length];
      if([p,q].some(v=>between(v,a,b)&&distance(v,a)>EPS&&distance(v,b)>EPS))return null;
      if([p,q].some(v=>distance(v,a)<EPS||distance(v,b)<EPS))continue;
      if(intersects(a,b,p,q))return null;
    }
    const mid=a.map((v,k)=>(v+b[k])/2);
    if(boundary.some((p,k)=>between(mid,p,boundary[(k+1)%boundary.length])))return null;
    const inside=boundary.reduce((flag,p,k)=>{
      const q=boundary[(k+1)%boundary.length];
      return (p[1]>mid[1])!==(q[1]>mid[1])&&mid[0]<(q[0]-p[0])*(mid[1]-p[1])/(q[1]-p[1])+p[0]?!flag:flag;
    },false);
    if(!inside)return null;
    const low=Math.min(i,j),high=Math.max(i,j);
    const parts=[clean(ring.slice(low,high+1)),clean([...ring.slice(high),...ring.slice(0,low+1)])];
    return parts.every(p=>typeof classify(p)==='object')&&Math.abs(parts.reduce((sum,p)=>sum+area(p),0)-area(boundary))<EPS?parts:null;
  }
  const rect=(x,y,w,h)=>[[x,y],[x+w,y],[x+w,y+h],[x,y+h]];
  function simple(kind,b,h,a,s){
    if(kind==='rectangle')return rect(0,0,b,h);
    if(kind==='square')return rect(0,0,b,b);
    if(kind==='triangle')return [[0,0],[b,0],[s,h]];
    return [[0,0],[b,0],[s+(kind==='parallelogram'?b:a),h],[s,h]];
  }
  function shearPartition(b,h,s,end='left',progress=0){
    if(!(b>0&&h>0&&s>0&&s<=b))return null;
    const left=end==='left',cut=left?s:b;
    const original=left?[[0,0],[s,0],[s,h]]:[[b,0],[b+s,h],[b,h]];
    const fixed=left?[[s,0],[b,0],[b+s,h],[s,h]]:[[0,0],[b,0],[b,h],[s,h]];
    // At s=b the fixed polygon is a triangle, with two coincident candidate corners.
    const stationary=fixed.filter((p,i)=>!i||distance(p,fixed[i-1])>1e-12);
    const translate=t=>original.map(([x,y])=>[x+(left?b:-b)*t,y]);
    return {cut,original,stationary,moving:translate(Math.max(0,Math.min(1,progress))),target:translate(1),minX:left?s:0};
  }
  function composite(kind,w,h,x=null,y=null){
    // x measures the left inset (the apex position for a pointed roof).
    // Both the dissection and the fitting use exactly the same outline.
    const symmetric=kind==='T'||kind==='flat';
    x=Math.max(.5,Math.min((w-.5)/(symmetric?2:1),x??(kind==='roof'?w/2:kind==='flat'?w/4:Math.floor(w/3))));
    y=Math.max(.5,Math.min(h-.5,y??(kind==='flat'?Math.ceil(h/2):Math.floor(h/2))));
    if(kind==='L')return {x,y,outline:[[0,0],[w,0],[w,y],[x,y],[x,h],[0,h]],fills:[rect(x,y,w-x,h-y)]};
    if(kind==='T')return {x,y,outline:[[0,h],[w,h],[w,y],[w-x,y],[w-x,0],[x,0],[x,y],[0,y]],fills:[rect(0,0,x,y),rect(w-x,0,x,y)]};
    const right=kind==='flat'?w-x:x;
    return {x,y,outline:[[0,0],[w,0],[w,y],[right,h],...(kind==='flat'?[[x,h]]:[]),[0,y]],
      fills:[[[0,y],[x,h],[0,h]],[[w,y],[w,h],[right,h]]]};
  }
  function question(level,random=Math.random){
    const int=(min,max)=>min+Math.floor(random()*(max-min+1));
    const b=int(4,11), h=int(3,9), a=int(2,b-1);
    const kind=['L','T','roof'][int(0,2)];
    const type={foundation:['identify','height','area'],application:['area','inverse','shaded'],challenge:['cut','shaded','inverse','strategy']}[level][int(0,level==='challenge'?3:2)];
    const shape=type==='cut'||type==='strategy'||type==='shaded'?composite(kind,b,h):{outline:simple(type==='area'?'trapezium':'triangle',b,h,a,-2)};
    const answer={area:(a+b)*h/2,inverse:h,shaded:area(shape.outline),identify:true,height:'vertical',cut:area(shape.outline),strategy:area(shape.outline)}[type];
    if(type==='identify'&&int(0,1)===0){shape.open=true;return {type,b,h,a,kind,shape,answer:false};}
    return {type,b,h,a,kind,shape,answer};
  }
  const perimeter=p=>p.reduce((sum,v,i)=>sum+distance(v,p[(i+1)%p.length]),0);
  root.PolygonMath={signed,perimeter,area,distance,classify,split,rect,simple,shearPartition,composite,question};
})(typeof window==='undefined'?globalThis:window);
