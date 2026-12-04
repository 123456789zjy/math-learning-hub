(function(root){
  'use strict';
  const T=root.S4LineTools,{G,C,b}=T,{sub,add,mul,norm,dot,midpoint,turn}=G;
  const O=[0,0],W=510,H=328,v=G.frame(W/2,H/2,23),eps=1e-8;
  const dist=(p,q)=>norm(sub(p,q)),at=(a,r=5,o=O)=>G.at(o,a,r),bear=(p,o=O)=>G.bearing(sub(p,o)),num=n=>G.number(G.round(n,2));
  const clamp=(n,min,max)=>Math.min(max,Math.max(min,n)),unit=p=>mul(p,1/norm(p)),perp=([x,y])=>[-y,x];
  function circle(o,r,color=C.thin,dash=''){const [x,y]=v.point(o);return '<circle cx="'+x+'" cy="'+y+'" r="'+r*v.scale+'" fill="none" stroke="'+color+'" stroke-width="2" stroke-dasharray="'+dash+'"/>';}
  const line=(a,b,color=C.ink,width=2,dash='')=>G.line(v,a,b,color,width,dash);
  const mark=(key,p,color=C.teal)=>G.mark(v,p,key,color,key,6).replace('data-step="23"','data-step="5"');
  function draw(u,points,geometry,controls,after=''){
    return G.workspace(u.svg(geometry+G.vertexLabels(v,points,W,H),b('可操作的圓形構作','Interactive circle construction'),W,H,'group')+after,controls);
  }
  const label=(p,s)=>G.label(v,p,s,C.ink,15);
  const arc=(o,a,n,r,color=C.orange)=>G.arc(v,o,turn(a),n,r,color,3);
  function corner(a,b,c,color=C.orange){
    const left=bear(a,b),right=bear(c,b),span=turn(right-left);
    return arc(b,span>180?right:left,Math.min(span,360-span),Math.min(.7,dist(a,b)/3,dist(c,b)/3),color);
  }
  const angle=(a,b,c)=>G.angle(sub(a,b),sub(c,b));
  function right(foot,first,second){
    if(Math.min(dist(foot,first),dist(foot,second))<eps)return '';
    const u=unit(sub(first,foot)),w=unit(sub(second,foot)),s=Math.min(.45,dist(foot,first)/3,dist(foot,second)/3);
    const b=add(foot,mul(u,s)),c=add(foot,mul(w,s)),a=add(b,mul(w,s));
    return line(b,a,C.purple,1.7)+line(a,c,C.purple,1.7);
  }
  function intersections(P,d,o=O,r=5){
    const n=perp(d);
    return root.S5CircleAnalytic.crossings(o,r,n,dot(n,P)).pts.sort((a,b)=>dot(sub(a,b),d));
  }
  const contacts=(P,o=O,r=5)=>root.S5CircleAnalytic.contacts(o,r,P);
  function triangleCentre(points,kind){
    const [a,b,c]=points;
    if(kind==='G')return mul(add(add(a,b),c),1/3);
    if(kind==='I'){const da=dist(b,c),db=dist(c,a),dc=dist(a,b);return mul(add(add(mul(a,da),mul(b,db)),mul(c,dc)),1/(da+db+dc));}
    const ab=sub(b,a),bc=sub(c,b);
    return G.intersectLines({a:kind==='O'?midpoint(a,b):c,v:perp(ab)},{a:kind==='O'?midpoint(b,c):a,v:perp(bc)});
  }
  const angleKey=(s,k,p,other=[],o=O)=>{const a=Math.round(bear(p,o));if(other.some(v=>Math.min(turn(v-a),turn(a-v))<6))return s;return {...s,[k]:a};};
  const slider=(u,k,s,min,max,step=1,name=k)=>u.range(k,name,s[k],min,max,step);
  root.S5Circle={T,G,C,b,O,W,H,v,eps,sub,add,mul,norm,dot,midpoint,turn,dist,at,bear,num,clamp,unit,perp,circle,line,mark,draw,label,arc,corner,angle,right,intersections,contacts,triangleCentre,angleKey,slider};
})(globalThis);
