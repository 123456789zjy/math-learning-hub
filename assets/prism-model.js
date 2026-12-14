(function(root){
  const hypot=(a,b)=>Math.hypot(...a.map((v,i)=>v-b[i]));
  const ring=(n,r)=>Array.from({length:n},(_,i)=>[r*Math.cos(i*2*Math.PI/n),r*Math.sin(i*2*Math.PI/n)]);
  const polygon=root.PolygonMath;
  const area=polygon.area;
  const EPS=1e-7;
  const diff=(a,b)=>a.map((x,i)=>x-b[i]);
  const dot=(a,b)=>a.reduce((v,x,i)=>v+x*b[i],0);
  const cross=([a,b,c],[x,y,z])=>[b*z-c*y,c*x-a*z,a*y-b*x];

  function base(kind,w,d){
    if(kind==='square')d=w;
    if(kind==='rectangle'||kind==='square')return polygon.rect(0,0,w,d);
    if(kind==='triangle')return [[0,0],[w,0],[w*.35,d]];
    if(kind==='trapezium')return [[0,0],[w,0],[w*.8,d],[w*.2,d]];
    if(kind==='notch')return [[0,0],[w,0],[w,d/2],[w/2,d/2],[w/2,d],[0,d]];
    if(kind==='irregular')return [[0,0],[w,0],[.9*w,.6*d],[.35*w,d],[0,.75*d]];
    if(kind==='house')return [[0,0],[w,0],[w,.6*d],[w/2,d],[0,.6*d]];
    if(kind==='slot')return [[0,0],[w,0],[w,d],[2*w/3,d],[2*w/3,d/3],[w/3,d/3],[w/3,d],[0,d]];
    if(kind==='fork')return [[1,0],[2,0],[2,1],[3,1],[3,2],[2,2],[2,3],[1,3],[1,2],[0,2],[0,1],[1,1]]
      .map(([x,z])=>[x*w/3,z*d/3]);
    if(kind==='regular3')return ring(3,w/2);
    return ring(kind==='pentagon'||kind==='regular5'?5:6,w/2);
  }

  // Report the offending edge indices to the editor. Never reverse a dragged
  // ring silently, as that would change which vertex corresponds to A′.
  function validation(p){
    if(!Array.isArray(p)||p.length<3||p.some(a=>!Array.isArray(a)||a.length!==2||!a.every(Number.isFinite)))
      return {ok:false,edges:[]};
    const bad=new Set(),n=p.length;
    const turn=(a,b,c)=>(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]);
    const touches=(a,b,c)=>Math.abs(turn(a,b,c))<EPS&&
      c.every((x,i)=>x>=Math.min(a[i],b[i])-EPS&&x<=Math.max(a[i],b[i])+EPS);
    for(let i=0;i<n;i++){
      const a=p[i],j=(i+1)%n,b=p[j],c=p[(i+2)%n];
      if(polygon.distance(a,b)<.05)bad.add(i);
      if(Math.abs(turn(a,b,c))<.01*Math.max(polygon.distance(a,b),polygon.distance(b,c),polygon.distance(a,c))){
        bad.add(i);bad.add(j);
      }
      for(let k=i+2;k<n;k++){
        if(!i&&k===n-1)continue;
        const u=p[k],v=p[(k+1)%n];
        if(touches(a,b,u)||touches(a,b,v)||touches(u,v,a)||touches(u,v,b)||
            (turn(a,b,u)*turn(a,b,v)<0&&turn(u,v,a)*turn(u,v,b)<0)){
          bad.add(i);bad.add(k);
        }
      }
    }
    if(!bad.size&&polygon.signed(p)<=EPS)p.forEach((_,i)=>bad.add(i));
    return {ok:!bad.size,edges:[...bad]};
  }

  // Twice the oriented area vector. This works for a concave face as well.
  function areaVector(points){
    return points.reduce((sum,p,i)=>{
      const edge=cross(p,points[(i+1)%points.length]);
      return sum.map((x,j)=>x+edge[j]);
    },[0,0,0]);
  }
  function normal(points){
    const v=areaVector(points),length=Math.hypot(...v);
    return length<EPS?null:v.map(x=>x/length);
  }

  // Do not infer a match from a face number or from equal areas. Test cyclic
  // boundary orders in both directions, including all diagonals for congruence.
  function checkBases({faces},i,j){
    const result={congruent:false,parallel:false,translation:false,connected:false,valid:false};
    if(i===j||!faces[i]||!faces[j])return result;
    const a=faces[i],b=faces[j],n=a.length,unit=normal(a),other=normal(b);
    if(!unit||!other)return result;
    const distance=dot(diff(b[0],a[0]),unit);
    result.parallel=Math.abs(distance)>EPS&&Math.hypot(...cross(unit,other))<EPS;
    if(n!==b.length)return result;
    for(const step of [1,-1])for(let start=0;start<n;start++){
      const target=a.map((_,k)=>b[(start+step*k+n)%n]);
      const move=diff(target[0],a[0]);
      if(!a.every((p,k)=>hypot(diff(target[k],p),move)<EPS)){
        if(!result.congruent)result.congruent=a.every((p,k)=>a.every((q,l)=>
          Math.abs(hypot(p,q)-hypot(target[k],target[l]))<EPS));
        continue;
      }
      result.congruent=true;
      result.translation=true;
      // Every corresponding edge must be joined by one unbroken parallelogram.
      // Equal end faces alone would also accept the bent and pinched solids.
      const sides=faces.filter((_,k)=>k!==i&&k!==j);
      result.connected=sides.length===n&&a.every((p,k)=>{
        const next=(k+1)%n,quad=[p,a[next],target[next],target[k]];
        return sides.some(side=>side.length===4&&side.some((q,l)=>
          hypot(p,q)<EPS&&[1,-1].some(sign=>quad.every((v,m)=>hypot(v,side[(l+sign*m+4)%4])<EPS))));
      });
      result.valid=result.parallel&&result.connected;
      if(result.valid){
        result.height=Math.abs(distance);
        result.head=target[0];
        result.foot=result.head.map((x,k)=>x-unit[k]*distance);
        result.alongBase=result.foot.map((x,k)=>x+a[1][k]-a[0][k]);
      }
      return result;
    }
    return result;
  }

  // A different cutting direction: intersect a triangular prism with z = c.
  // The section at the apex of the triangle is a segment, not a rectangle.
  function axial(g,t){
    const depth=g.p.map(p=>p[1]),min=Math.min(...depth);
    const z=min+(Math.max(...depth)-min)*Math.max(0,Math.min(1,t)),xs=[];
    g.p.forEach(([x0,z0],i)=>{
      const [x1,z1]=g.p[(i+1)%g.n];
      if(Math.abs(z-z0)<EPS)xs.push(x0);
      if((z-z0)*(z-z1)<0)xs.push(x0+(x1-x0)*(z-z0)/(z1-z0));
    });
    const left=Math.min(...xs),right=Math.max(...xs);
    const a=[left,0,z],b=[left+g.s,g.h,z];
    return right-left<EPS?[a,b]:[a,[right,0,z],[right+g.s,g.h,z],b];
  }

  // If the middle row moves along a base edge, the adjacent lower and upper
  // panels merge there. A rectangle bent only along x is then a hexagonal
  // prism along z. Keep all middle edges real, even after editing a vertex.
  function bendOffset(p){
    const preferred=[1.6,1.2],minSine=Math.sin(Math.PI/36);
    const directions=p.map((v,i)=>diff(p[(i+1)%p.length],v));
    if(directions.every(([x,z])=>Math.abs(x*preferred[1]-z*preferred[0])>2*Math.hypot(x,z)*minSine))
      return preferred;
    // Opposite edge directions coincide modulo π. Include the wraparound gap.
    const angles=directions.map(([x,z])=>(Math.atan2(z,x)+Math.PI)%Math.PI).sort((a,b)=>a-b);
    angles.push(angles[0]+Math.PI);
    let gap=0,angle=0;
    for(let i=1;i<angles.length;i++){
      if(angles[i]-angles[i-1]<=gap)continue;
      gap=angles[i]-angles[i-1];
      angle=angles[i-1]+gap/2;
    }
    return [2*Math.cos(angle),2*Math.sin(angle)];
  }

  function geometry(p,h,s=0,kind='prism'){
    if(polygon.signed(p)<0)p=[...p].reverse();
    const n=p.length;
    const stations=kind==='pinched'?[[0,1],[.5,.5],[1,1]]:kind==='pyramid'?[[0,1],[1,0]]:kind==='frustum'?[[0,1],[1,.5]]:kind==='bend'?[[0,1],[.5,1],[1,1]]:[[0,1],[1,1]];
    const center=p.reduce(([x,z],q)=>[x+q[0]/n,z+q[1]/n],[0,0]);
    const bend=kind==='bend'?bendOffset(p):null;
    const rows=stations.map(([t,r])=>{
      // The equal-area ends example uses an axis-aligned rectangular base.
      const xScale=kind==='equalEnds'?1-t/2:r,zScale=kind==='equalEnds'?1+t:r;
      const [dx,dz]=bend&&t===.5?bend:[0,0];
      return p.map(([x,z])=>[center[0]+(x-center[0])*xScale+s*t+dx,h*t,center[1]+(z-center[1])*zScale+dz]);
    });
    function section(t){
      if(t<=0)return rows[0];
      if(t>=1)return rows.at(-1);
      const k=stations.findIndex(([u])=>u>=t),start=stations[k-1][0];
      const u=(t-start)/(stations[k][0]-start);
      return rows[k-1].map((v,i)=>v.map((x,j)=>x+u*(rows[k][i][j]-x)));
    }
    const faces=[rows[0],rows.at(-1).slice().reverse()];
    for(let k=1;k<rows.length;k++)for(let i=0;i<n;i++){
      const j=(i+1)%n;faces.push([rows[k-1][j],rows[k-1][i],rows[k][i],rows[k][j]]);
    }
    const edges=p.map((v,i)=>hypot(v,p[(i+1)%n]));
    const B=area(p),P=polygon.perimeter(p);
    const regular=polygon.classify(p).regular===true; // Base only, independent of shear.
    const bases=[];
    // A candidate n-gon needs n other faces plus a disjoint matching end.
    for(let i=0;i<faces.length;i++){
      if(faces[i].length!==faces.length-2)continue;
      for(let j=i+1;j<faces.length;j++){
        if(faces[j].length!==faces[i].length||faces[i].some(v=>faces[j].includes(v)))continue;
        if(checkBases({faces},i,j).valid)bases.push([i,j]);
      }
    }
    let V=B*h,T=2*B+P*h;
    if(s||kind!=='prism'){
      // Outside the right-prism case derive measures from the oriented faces.
      const vectors=faces.map(areaVector);
      T=vectors.reduce((sum,v)=>sum+Math.hypot(...v)/2,0);
      V=Math.abs(vectors.reduce((sum,v,i)=>sum+dot(v,faces[i][0]),0))/6;
    }
    return {p,n,h,s,kind,rows,faces,edges,B,P,V,T,regular,bases,section};
  }
  function net(model,t,attach=0,{bottom=0, lids=t, orient=false}={}){
    const {p,h,n,edges}=model;
    // Attach the upper lid only to supporting edges so it unfolds outside the strip.
    const a=p[attach],b=p[(attach+1)%n];
    if(p.some(([x,z])=>(b[0]-a[0])*(z-a[1])-(b[1]-a[1])*(x-a[0])<-1e-8))attach=0;
    const axis=p.map((v,i)=>Math.atan2(p[(i+1)%n][1]-v[1],p[(i+1)%n][0]-v[0]));
    // The paper lab starts from the actual cut vertex and holds the first
    // panel still. The legacy caller expects the strip to start at the origin.
    const path=[orient?p[0]:[0,0]];
    let turn=orient?axis[0]:0;
    for(let i=0;i<n;i++){
      if(i){const delta=axis[i]-axis[i-1];turn+=Math.atan2(Math.sin(delta),Math.cos(delta))*(1-t);}
      path.push([path[i][0]+edges[i]*Math.cos(turn),path[i][1]+edges[i]*Math.sin(turn)]);
    }
    const sides=[];
    edges.forEach((_,i)=>{const [x,z]=path[i],[X,Z]=path[i+1];sides[i]=[[X,0,Z],[x,0,z],[x,h,z],[X,h,Z]];});
    function lid(index,top){
      const [ox,oz]=path[index],end=path[index+1],bearing=Math.atan2(end[1]-oz,end[0]-ox);
      const a=axis[index],angle=(top?1:-1)*Math.PI/2*lids;
      const face=p.map(([x,z])=>{
        const dx=x-p[index][0],dz=z-p[index][1],u=dx*Math.cos(a)+dz*Math.sin(a),v=-dx*Math.sin(a)+dz*Math.cos(a);
        const depth=v*Math.cos(angle);
        return [ox+u*Math.cos(bearing)-depth*Math.sin(bearing),(top?h:0)+v*Math.sin(angle),oz+u*Math.sin(bearing)+depth*Math.cos(bearing)];
      });
      return top?face.reverse():face;
    }
    return [lid(bottom,false),lid(attach,true),...sides];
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
  root.PrismMath={base,geometry,net,area,hypot,question,checkBases,axial,validation,normal};
})(typeof window==='undefined'?globalThis:window);
