(function(root){
  const hypot=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
  const ring=(n,r)=>Array.from({length:n},(_,i)=>[r*Math.cos(i*2*Math.PI/n),r*Math.sin(i*2*Math.PI/n)]);
  const polygon=root.PolygonMath;
  const area=polygon.area;
  function base(kind,w,d){
    if(kind==='square')d=w;
    if(kind==='rectangle'||kind==='square')return [[0,0],[w,0],[w,d],[0,d]];
    if(kind==='triangle')return [[0,0],[w,0],[w*.35,d]];
    if(kind==='trapezium')return [[0,0],[w,0],[w*.8,d],[w*.2,d]];
    if(kind==='notch')return [[0,0],[w,0],[w,d/2],[w/2,d/2],[w/2,d],[0,d]];
    return ring(kind==='pentagon'?5:6,w/2);
  }
  function geometry(p,h,s=0,kind='prism'){
    if(polygon.signed(p)<0)p=[...p].reverse();
    const n=p.length;
    const stations=kind==='pinched'?[[0,1],[.5,.5],[1,1]]:kind==='pyramid'?[[0,1],[1,0]]:kind==='frustum'?[[0,1],[1,.5]]:kind==='bend'?[[0,1],[.5,1],[1,1]]:[[0,1],[1,1]];
    const center=p.reduce(([x,z],q)=>[x+q[0]/n,z+q[1]/n],[0,0]);
    const row=(t,r)=>p.map(([x,z])=>[center[0]+(x-center[0])*r+s*t+(kind==='bend'?Math.min(t,1-t)*4:0),h*t,center[1]+(z-center[1])*r]);
    const rows=stations.map(([t,r])=>row(t,r));
    function section(t){const i=stations.findIndex(([u])=>u>=t);if(i<=0)return rows[0];const [u,r]=stations[i-1],[v,q]=stations[i];return row(t,r+(q-r)*(t-u)/(v-u));}
    const faces=[rows[0],rows.at(-1).slice().reverse()];
    for(let k=1;k<rows.length;k++)for(let i=0;i<n;i++){
      const j=(i+1)%n;faces.push([rows[k-1][j],rows[k-1][i],rows[k][i],rows[k][j]]);
    }
    const edges=p.map((v,i)=>hypot(v,p[(i+1)%n]));
    const B=area(p),P=polygon.perimeter(p);
    const regular=edges.every(e=>Math.abs(e-edges[0])<1e-7)&&p.every((v,i)=>{
      const u=p[(i+n-1)%n],w=p[(i+1)%n];
      return Math.abs(hypot(u,w)-hypot(p.at(-1),p[1]))<1e-7;
    });
    const bases=[[0,1]];
    if(kind==='prism'&&n===4&&p.every((v,i)=>{
      const u=p[(i+3)%4],w=p[(i+1)%4];return Math.abs((u[0]-v[0])*(w[0]-v[0])+(u[1]-v[1])*(w[1]-v[1]))<1e-7;
    })&&Math.abs(s)<1e-7)bases.push([2,4],[3,5]);
    return {p,n,h,s,rows,faces,edges,B,P,V:B*h,T:2*B+P*h,regular,bases,section};
  }
  function net(model,t,attach=0){
    const {p,h,n,edges}=model;
    // Attach the upper lid only to supporting edges so it unfolds outside the strip.
    const a=p[attach],b=p[(attach+1)%n];
    if(p.some(([x,z])=>(b[0]-a[0])*(z-a[1])-(b[1]-a[1])*(x-a[0])<-1e-8))attach=0;
    const axis=p.map((v,i)=>Math.atan2(p[(i+1)%n][1]-v[1],p[(i+1)%n][0]-v[0]));
    const path=[[0,0]];
    let turn=0;
    for(let i=0;i<n;i++){
      if(i){const delta=axis[i]-axis[i-1];turn+=Math.atan2(Math.sin(delta),Math.cos(delta))*(1-t);}
      path.push([path[i][0]+edges[i]*Math.cos(turn),path[i][1]+edges[i]*Math.sin(turn)]);
    }
    const sides=[];
    edges.forEach((_,i)=>{const [x,z]=path[i],[X,Z]=path[i+1];sides[i]=[[X,0,Z],[x,0,z],[x,h,z],[X,h,Z]];});
    function lid(index,top){
      const [ox,oz]=path[index],end=path[index+1],bearing=Math.atan2(end[1]-oz,end[0]-ox);
      const a=axis[index],angle=(top?1:-1)*Math.PI/2*t;
      const face=p.map(([x,z])=>{
        const dx=x-p[index][0],dz=z-p[index][1],u=dx*Math.cos(a)+dz*Math.sin(a),v=-dx*Math.sin(a)+dz*Math.cos(a);
        const depth=v*Math.cos(angle);
        return [ox+u*Math.cos(bearing)-depth*Math.sin(bearing),(top?h:0)+v*Math.sin(angle),oz+u*Math.sin(bearing)+depth*Math.cos(bearing)];
      });
      return top?face.reverse():face;
    }
    return [lid(0,false),lid(attach,true),...sides];
  }
  function question(surface,level,random=Math.random){
    const kinds=['triangle','rectangle','square','trapezium','pentagon','hexagon','notch'],kind=kinds[Math.floor(random()*kinds.length)];
    let g=geometry(base(kind,3+Math.floor(random()*7),2+Math.floor(random()*6)),2+Math.floor(random()*7),surface||random()<.5?0:2);
    const types=surface?{foundation:['face','perimeter'],application:['total','height'],challenge:['cost','open']}:{foundation:['bases','name'],application:['height','class'],challenge:['section','definition']};
    const type=types[level][Math.floor(random()*2)];
    const solid=!surface&&type==='section'&&random()<.5?'frustum':'prism';
    if(solid!=='prism'||(!surface&&type==='height'&&!g.s))
      g=geometry(g.p,g.h,type==='height'?2:g.s,solid);
    const answer={face:g.B,perimeter:g.P,total:g.T,height:surface?g.h:'height',cost:g.T*3.2,open:g.T-g.B,bases:'bases',name:g.n,class:g.s?'oblique':g.regular?'regular':'right',section:solid==='prism'?'equal':'different',definition:'translation'}[type];
    return {g,type,answer};
  }
  root.PrismMath={base,geometry,net,area,hypot,question};
})(typeof window==='undefined'?globalThis:window);
