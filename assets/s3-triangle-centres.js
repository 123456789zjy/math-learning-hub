/* S3 6.2. Each candidate is the intersection of the two lines the learner constructs. */
(function(root){
  'use strict';
  const G=root.S1Planar,M=root.MathRenderer,N=root.SchoolNumbers,C=G.colors;
  const {add,sub,mul,dot,cross,norm,midpoint,angle,bearing,clamp,near,direction}=G;
  const W=440,H=342,ABC='ABC',sides=['BC','CA','AB'],baseB=[0,0],baseC=[8,0];
  const at=(s)=>[s.a,baseB,baseC],dist=(a,b)=>norm(sub(a,b)),unit=a=>mul(a,1/norm(a)),perp=([x,y])=>[-y,x];
  const num=x=>G.number(G.round(x,2)),same=(a,b)=>dist(a,b)<1e-8;
  const lines={O:['垂直平分線','Perpendicular bisectors'],I:['內角平分線','Internal angle bisectors'],G:['中線','Medians'],H:['高線','Altitudes']};
  const names={O:['外心','circumcentre'],I:['內心','in-centre'],G:['形心','centroid'],H:['垂心','orthocentre']};
  const briefs={corners:['找一點到三個頂點等距。','Find a point equally far from all three vertices.'],edges:['在三角形內找一點，到三邊的垂直距離相等。','Find an interior point equally far perpendicularly from all three sides.'],
    median:['找出三角形的平衡點，並比較一條中線的兩部分。','Locate the balance point and compare the two parts of a median.'],altitude:['三條高線在哪裏相交？','Where do the three altitudes intersect?']};
  const goals={corners:['到頂點等距','Equal vertex distances'],edges:['到三邊等距','Equal side distances'],median:['中線分割','Median partition'],altitude:['高線交點','Altitude intersection']};
  const presets={acute:[2,4],right:[0,6],obtuse:[-2,4],equilateral:[4,4*Math.sqrt(3)]};
  const labels={acute:['銳角','Acute'],right:['直角','Right'],obtuse:['鈍角','Obtuse'],equilateral:['等邊','Equilateral']};
  const note=(u,z,e)=>'<p class="lab-caption">'+M.escape(u.t(z,e))+'</p>';
  const result=(u,k,z,e)=>'<p data-lab-result data-centre-evidence="'+k+'">'+M.escape(u.t(z,e))+'</p>';
  const buttons=(...a)=>G.actions(a.join(''));
  const reveal=(u,k,z,e)=>u.reveal(k,[z,e],['收起'+z,'Hide '+e.toLowerCase()]);
  function choose(u,k,name,value,items){
    return u.select(k,name,value,items).replace('<label>','<label style="display:flex;width:100%;padding:.2rem;overflow:clip">').replace('<select ','<select style="width:100%" ');
  }
  const edge=(p,i)=>[p[(i+1)%3],p[(i+2)%3]];
  const projection=G.projectOntoLine;
  function construction(p,k,i){
    const a=p[i],[b,c]=edge(p,i),mid=midpoint(b,c),d=sub(c,b),ab=dist(a,b),ac=dist(a,c);
    if(k==='O')return {a:mid,v:perp(d),foot:mid};
    if(k==='H')return {a,v:perp(d),foot:projection(a,b,c)};
    const foot=k==='G'?mid:G.lerp(b,c,ab/(ab+ac));
    return {a,v:sub(foot,a),foot};
  }
  const intersect=G.intersectLines;
  const centre=(p,k,ids=[0,1])=>ids.length===2&&ids[0]!==ids[1]?intersect(...ids.map(i=>construction(p,k,i))):null;
  const residual=(p,l)=>Math.abs(cross(sub(p,l.a),l.v))/norm(l.v);
  const values=(p,x,goal)=>p.map((a,i)=>goal==='edges'?dist(x,projection(x,...edge(p,i))):dist(x,a));
  function triangleType(p){
    const ds=p.map((a,i)=>dot(sub(p[(i+1)%3],a),sub(p[(i+2)%3],a)));
    const r=ds.findIndex(v=>Math.abs(v)<1e-8);
    return {type:r>=0?'right':ds.some(v=>v<0)?'obtuse':'acute',right:r};
  }
  function position(p,x){
    if(p.some(a=>same(a,x)))return 'vertex';
    const e=p.map((a,i)=>cross(sub(p[(i+1)%3],a),sub(x,a)));
    if(e.some(v=>v>1e-8)&&e.some(v=>v< -1e-8))return 'outside';
    return e.some(v=>Math.abs(v)<1e-8)?'boundary':'inside';
  }
  function fitted(points){
    const xs=points.map(a=>a[0]),ys=points.map(a=>a[1]),xmin=Math.min(...xs),ymin=Math.min(...ys),dx=Math.max(...xs)-xmin,dy=Math.max(...ys)-ymin;
    const scale=Math.min(46,(W-100)/Math.max(2,dx),(H-86)/Math.max(2,dy));
    return [W/2-(xmin+dx/2)*scale,H/2+(ymin+dy/2)*scale,scale];
  }
  const active=s=>s.placed?centre(at(s),s.family,s.picked):null;
  function briefTest(p,x,goal){
    if(goal==='corners'||goal==='edges'){
      const ds=values(p,x,goal),target=goal==='edges'?sides:[...ABC];
      const equal=ds.every(d=>near(d,ds[0]))&&(goal!=='edges'||position(p,x)==='inside');
      return {meets:equal,data:target.map((n,i)=>n+' ≈ '+num(ds[i])).join(' · ')};
    }
    const isMedian=goal==='median';
    const passed=p.map((a,i)=>{
      const line=construction(p,isMedian?'G':'H',i);
      return residual(x,line)<1e-8&&(!isMedian||near(dist(a,x),2*dist(x,line.foot))&&dot(sub(x,a),sub(x,line.foot))<0);
    });
    return {meets:passed.every(Boolean),data:passed.map((ok,i)=>ABC[i]+' '+(ok?'✓':'×')).join(' · ')};
  }
  const shownRadius=(s,p,x)=>s.anchor===null?s.radius:values(p,x,s.goal)[s.anchor];
  const radiusTarget=(s,p,x,i)=>s.goal==='edges'?projection(x,...edge(p,i)):p[i];
  const radiusEnd=(s,p,x)=>s.anchor===null?add(x,mul(direction(s.angle),s.radius)):radiusTarget(s,p,x,s.anchor);
  function frame(s){
    const p=at(s),x=active(s),all=[...p];
    if(x){
      all.push(x,...s.picked.map(i=>construction(p,s.family,i).foot));
      if(s.circle){
        const r=shownRadius(s,p,x);
        all.push(add(x,[r,r]),sub(x,[r,r]));
      }
      if(s.compare)all.push(centre(p,s.compare));
    }
    return {...s,view:fitted(all)};
  }
  function initial(){return frame({a:presets.acute,family:'O',picked:[],placed:false,goal:'corners',compare:'',median:0,midguess:'',circle:false,angle:25,radius:1.4,anchor:null,notice:''});}
  function changeVertex(s,a,refit){
    if(!a.every(Number.isFinite))return s;
    // B and C stay eight units apart. The classroom drag range keeps exterior centres legible.
    if(a[0]<-3||a[0]>11||a[1]<2||a[1]>9)return {...s,notice:'bounds'};
    const next={...s,a,notice:''};return refit?frame(next):next;
  }
  function act(s,k,v){
    if(k==='diagram-member')k='member';
    if(k==='diagram-place')k='place';
    if(k==='goal'&&Object.hasOwn(goals,v)){
      const keep=s.circle&&['edges','corners'].includes(v),x=active(s);
      return frame({...s,goal:v,circle:keep,radius:x&&s.circle?shownRadius(s,at(s),x):s.radius,anchor:null,notice:''});
    }
    if(k==='family'&&Object.hasOwn(lines,v))return frame({...s,family:v,picked:[],placed:false,circle:false,anchor:null,compare:'',midguess:'',notice:''});
    if(k==='preset'&&Object.hasOwn(presets,v))return changeVertex(s,presets[v],true);
    if(k==='ax'||k==='ay')return changeVertex(s,k==='ax'?[Number(v),s.a[1]]:[s.a[0],Number(v)],true);
    if(k==='fit')return frame(s);
    if(k==='member'&&[0,1,2].includes(Number(v))){
      const i=Number(v);
      if(s.picked.includes(i))return {...s,notice:'duplicate'};
      if(s.picked.length===2)return {...s,notice:'two'};
      return {...s,picked:[...s.picked,i],notice:''};
    }
    if(k==='remove'&&s.picked.length)return frame({...s,picked:s.picked.slice(0,-1),placed:false,circle:false,compare:'',anchor:null,notice:''});
    if(k==='place')return s.picked.length===2?frame({...s,placed:true,notice:''}):{...s,notice:'need'};
    if(k==='compare'&&(v===''||Object.hasOwn(lines,v)))return frame({...s,compare:v});
    if(k==='median'&&[0,1,2].includes(Number(v)))return {...s,median:Number(v),midguess:''};
    if(k==='midguess'&&['','0','1','2'].includes(String(v)))return {...s,midguess:String(v)};
    if(k==='circle'&&s.placed&&['edges','corners'].includes(s.goal))return frame({...s,circle:!s.circle});
    if(k==='radius'&&Number.isFinite(Number(v))&&Number(v)>=0&&Number(v)<=40)return frame({...s,radius:Number(v),anchor:null});
    if(k==='radius-snap'&&s.circle&&[0,1,2].includes(Number(v))){
      const i=Number(v),p=at(s),x=active(s),target=radiusTarget(s,p,x,i);
      return frame({...s,anchor:i,angle:dist(x,target)>1e-8?bearing(sub(target,x)):s.angle});
    }
    return s;
  }
  function move(s,k,xy){
    const view=G.frame(...s.view),q=view.world(xy);
    if(k==='A')return changeVertex(s,q.map(n=>G.round(n,2)),false);
    const x=active(s);
    if(k!=='R'||!s.circle||!x)return s;
    const p=at(s),v=sub(q,x),r=Math.min(40,norm(v));
    const distances=p.map((_,i)=>dist(q,radiusTarget(s,p,x,i)));
    const best=distances.reduce((j,d,i)=>d<distances[j]?i:j,0);
    return {...s,radius:r,anchor:distances[best]*view.scale<=4?best:null,angle:r>1e-8?bearing(v):s.angle};
  }
  function supporting(v,a,d,color,width=2,dash=''){
    // Clip an infinite construction line to the inset diagram rectangle.
    const p=v.point(a),dir=[d[0]*v.scale,-d[1]*v.scale],ts=[];
    for(const [axis,bound] of [[0,9],[0,W-9],[1,9],[1,H-9]]){
      if(Math.abs(dir[axis])<1e-10)continue;
      const t=(bound-p[axis])/dir[axis],other=p[1-axis]+t*dir[1-axis];
      if(other>=9-1e-8&&other<=(axis===0?H:W)-9+1e-8)ts.push(t);
    }
    return ts.length<2?'':G.line(v,add(a,mul(d,Math.min(...ts))),add(a,mul(d,Math.max(...ts))),color,width,dash);
  }
  function rightMark(v,at,along,toward,size=10){
    if(same(at,toward))return '';
    const e=mul(unit(along),size/v.scale),n=mul(unit(sub(toward,at)),size/v.scale),q=add(at,add(e,n));
    return G.line(v,add(at,e),q,C.purple,1.7)+G.line(v,add(at,n),q,C.purple,1.7);
  }
  function drawLine(v,p,fam,i,third=false){
    const l=construction(p,fam,i),[b,c]=edge(p,i),color=third?C.orange:C.blue,dash=third?'5 4':'';
    if(fam==='G')return G.line(v,p[i],l.foot,color,2.2,dash)+G.tick(v,b,l.foot,i+1,color)+G.tick(v,l.foot,c,i+1,color);
    if(fam==='I'){
      const z=sub(l.foot,p[i]),radius=(11+i*2)/v.scale;
      return G.line(v,p[i],l.foot,color,2.2,dash)+[b,c].map(a=>{
        const t=sub(a,p[i]);return G.arc(v,p[i],bearing(cross(z,t)>0?z:t),angle(z,t),radius,color,1.7);
      }).join('');
    }
    let out=supporting(v,l.a,l.v,color,2,dash);
    if(fam==='O')out+=G.tick(v,b,l.foot,i+1)+G.tick(v,l.foot,c,i+1)+rightMark(v,l.foot,sub(c,b),add(l.foot,l.v));
    if(fam==='H'){
      const t=dot(sub(l.foot,b),sub(c,b))/dot(sub(c,b),sub(c,b));
      if(t<0||t>1)out+=G.line(v,t<0?b:c,l.foot,C.muted,1.8,'4 4');
      out+=rightMark(v,l.foot,t>1?sub(b,c):sub(c,b),p[i]);
    }
    return out;
  }
  function selectMark(key,value,label,content){
    return '<g data-lab-action="'+key+'"'+(value===undefined?'':' data-value="'+value+'"')+' role="button" tabindex="0" style="cursor:pointer" aria-label="'+M.escape(label)+'">'+content+'</g>';
  }
  function labelPoints(v,nodes,centroid,selectVertex){
    const groups=[];
    for(const node of nodes){const group=groups.find(t=>same(t.p,node.p));if(group)group.names.push(node.name);else groups.push({p:node.p,names:[node.name]});}
    const used=[];
    return groups.map(({p,names:ids})=>{
      const dir=sub(p,centroid),initial=norm(dir)>1e-8?bearing(dir):45,txt=ids.join(' / '),w=txt.length*10+4,[sx,sy]=v.point(p);
      let best=null;
      for(const t of [0,45,-45,90,-90,135,-135,180]){
        const e=direction(initial+t),x=sx+e[0]*(w/2+8),y=sy-e[1]*17;
        const box=[x-w/2,y-11,x+w/2,y+11];
        let cost=box[0]<2||box[2]>W-2||box[1]<2||box[3]>H-2?30:0;
        cost+=used.filter(o=>box[0]<o[2]&&box[2]>o[0]&&box[1]<o[3]&&box[3]>o[1]).length*10;
        for(const n of groups){const [a,b]=v.point(n.p);if(a>box[0]-3&&a<box[2]+3&&b>box[1]-3&&b<box[3]+3)cost+=4;}
        if(!best||cost<best.cost)best={cost,x,y,box};if(cost===0)break;
      }
      used.push(best.box);const label=G.label(v,p,txt,C.ink,16,[best.x-sx,best.y-sy]);
      if(selectVertex&&ids.length===1&&ABC.includes(txt)){
        const hit='<rect x="'+(best.x-9)+'" y="'+(best.y-10)+'" width="18" height="20" fill="transparent"/>';
        return selectMark('diagram-member',ABC.indexOf(txt),selectVertex+' '+txt,hit+label);
      }
      return label;
    }).join('');
  }
  const knob=(v,p,k,u,names)=>G.mark(v,p,k,C.teal,u.t(...names),6).replace(/data-step="[^"]+"/,'data-step="6"');
  function display(s,u){
    const p=at(s),x=active(s),v=G.frame(...s.view),nodes=p.map((a,i)=>({p:a,name:ABC[i]})),center=mul(p.reduce(add),1/3);
    let out=G.poly(v,p,C.ink,C.teal,.055);
    for(const i of s.picked)out+=drawLine(v,p,s.family,i);
    if(s.picked.length<2){
      for(const [i,a] of p.entries()){
        if(s.family==='O'){
          const [b,c]=edge(p,i);out+=selectMark('diagram-member',i,u.t('選擇邊 ','Choose side ')+sides[i],G.line(v,b,c,'transparent',18));
        }else if(i!==0){
          const [x,y]=v.point(a);out+=selectMark('diagram-member',i,u.t('選擇頂點 ','Choose vertex ')+ABC[i],'<circle cx="'+x+'" cy="'+y+'" r="14" fill="transparent"/>');
        }
      }
    }else if(!x){
      const snap=centre(p,s.family,s.picked),[x,y]=v.point(snap);
      out+=selectMark('diagram-place',undefined,u.t('在兩線交點放置 X','Place X at the line intersection'),'<circle cx="'+x+'" cy="'+y+'" r="13" fill="transparent"/><circle cx="'+x+'" cy="'+y+'" r="6" fill="none" stroke="'+C.teal+'" stroke-dasharray="3 2"/>');
    }
    if(x&&u.visible('third'))out+=drawLine(v,p,s.family,[0,1,2].find(i=>!s.picked.includes(i)),true);
    if(x&&s.circle){
      const r=shownRadius(s,p,x),[cx,cy]=v.point(x),end=radiusEnd(s,p,x);
      out+='<circle data-trial-circle cx="'+cx+'" cy="'+cy+'" r="'+r*v.scale+'" fill="none" stroke="'+C.orange+'" stroke-width="2"/>'+G.line(v,x,end,C.orange,1.8);
    }
    if(x&&s.family==='I'&&u.visible('proof')){
      const i=s.picked[0],a=p[i],others=edge(p,i);
      for(const [j,b] of others.entries()){
        const foot=projection(x,a,b),z=sub(b,a),bis=sub(x,a),color=j?C.purple:C.orange;
        out+=G.poly(v,[a,foot,x],color,color,.1)+rightMark(v,foot,sub(a,foot),x)+
          G.arc(v,a,bearing(cross(z,bis)>0?z:bis),angle(z,bis),12/v.scale,color,2);
      }
    }
    if(x&&u.visible('evidence')){
      if(s.family==='O')p.forEach(a=>{out+=G.line(v,x,a,C.purple,1.5,'3 3');});
      if(s.family==='I')p.forEach((_,i)=>{const [a,b]=edge(p,i),foot=projection(x,a,b);out+=G.line(v,x,foot,C.purple,1.8,'3 3')+rightMark(v,foot,sub(b,a),x)+G.point(v,foot,C.purple,3);});
      if(s.family==='G'){
        const m=midpoint(...edge(p,s.median));
        out+=G.line(v,p[s.median],x,C.purple,3.5)+G.line(v,x,m,C.orange,3.5)+G.point(v,m,C.orange,4);nodes.push({p:m,name:'M'});
      }
      if(s.family==='H')s.picked.forEach(i=>{const foot=construction(p,'H',i).foot;out+=G.point(v,foot,C.purple,3.4);});
    }
    if(x&&s.compare){
      const q=centre(p,s.compare);out+=G.point(v,q,C.orange,5);nodes.push({p:q,name:s.compare});
    }
    if(x){out+=G.point(v,x,C.purple,5);nodes.push({p:x,name:u.visible('name')?s.family:'X'});}
    out+=knob(v,p[0],'A',u,['拖動頂點 A','Drag vertex A'])+'<g pointer-events="none">'+G.point(v,p[1],C.ink,3.5)+G.point(v,p[2],C.ink,3.5)+'</g>';
    // Keep the radius control draggable even when it has just snapped to a vertex.
    if(x&&s.circle){
      const end=radiusEnd(s,p,x);
      out+=knob(v,end,'R',u,['移動圓周以改變半徑','Move the rim to change the radius']);nodes.push({p:end,name:'r'});
    }
    return u.svg(out+labelPoints(v,nodes,center,s.picked.length<2&&s.family!=='O'?u.t('選擇頂點','Choose vertex'):null),['三角形特殊線和候選交點','Triangle constructions and candidate intersection'],W,H,'group');
  }
  const positionNames={inside:['內部','inside'],outside:['外部','outside'],boundary:['邊上','on a side'],vertex:['頂點','at a vertex']};
  function typeDescription(p,k,x){
    const t=triangleType(p),loc=positionNames[position(p,x)];
    if(k==='G'||k==='I')return [names[k][0]+'在每個非退化三角形內部。',names[k][1]+' lies inside every nondegenerate triangle.'];
    if(t.type==='right'){
      const at=ABC[t.right],hyp=sides[t.right];
      return k==='O'?['直角在 '+at+'，外心是斜邊 '+hyp+' 的中點。','The right angle is at '+at+'. The circumcentre is the midpoint of hypotenuse '+hyp+'.']:
        ['兩條高線沿直角邊，垂心在直角頂點 '+at+'。','Two altitudes follow the legs, so the orthocentre is the right-angle vertex '+at+'.'];
    }
    return ['這是'+labels[t.type][0]+'三角形，'+names[k][0]+'在三角形'+loc[0]+'。','In this '+labels[t.type][1].toLowerCase()+' triangle the '+names[k][1]+' is '+loc[1]+'.'];
  }
  const notices={need:['需要兩條不同的同類線。','Construct two distinct lines of the same family.'],duplicate:['已經畫了這一條，請選另一條。','That line is already drawn. Choose a different one.'],
    two:['已有兩條線。可放置其交點，或移除最後一條再選。','Two lines are ready. Place their intersection, or remove the last line to change your pair.'],
    bounds:['保留了上次位置。A 的橫坐標可由 −3 至 11，高度可由 2 至 9。','The previous vertex is retained. A can move horizontally from −3 to 11 and in height from 2 to 9.']};
  function render(s,u){
    const p=at(s),x=active(s),goal=s.goal,sideTask=goal==='edges',circleTask=sideTask||goal==='corners',vs=x?values(p,x,goal):[],word=s.family==='O'?sides:[...ABC];
    const board=note(u,...briefs[goal])+display(s,u);
    let panel=choose(u,'goal',['任務','Design brief'],goal,Object.entries(goals))+choose(u,'family',['作圖線族','Construction family'],s.family,Object.entries(lines))+
      note(u,s.family==='O'?'在圖上或下方選兩條不同的邊，依次作垂直平分線。':'在圖上點頂點字母，或選下方兩個不同的起點。',
        s.family==='O'?'Select two different sides on the diagram or below to construct their perpendicular bisectors.':'Tap vertex labels on the diagram, or select two different starting vertices below.')+
      buttons(...word.map((e,i)=>u.button('member',[e,e],i,s.picked.includes(i))),...(s.picked.length?[u.button('remove',['移除最後一條','Remove last line'])]:[]))+
      (!s.placed?buttons(u.button('place',['放置兩線交點 X','Place intersection X'])):'');
    if(s.notice)panel+=note(u,...notices[s.notice]);
    if(x){
      panel+=choose(u,'compare',['比較另一中心','Compare another centre'],s.compare,[['',['無','None']],...Object.entries(names).filter(([id])=>id!==s.family).map(([id,n])=>[id,[id+' '+n[0],id+' '+n[1]]])]);
      if(s.family==='G')panel+=choose(u,'median',['選一條中線（起點）','Choose a median (starting vertex)'],s.median,[...ABC].map((n,i)=>[i,[n,n]]))+
        choose(u,'midguess',['預測：其中點端點在哪條邊？','Predict the side containing its midpoint endpoint'],s.midguess,[['',['請選擇','Choose']],...sides.map((n,i)=>[i,[n,n]])]);
      if(circleTask)panel+=buttons(u.button('circle',s.circle?['移除試驗圓','Remove trial circle']:['加入可變半徑的圓','Add adjustable circle'],undefined,s.circle));
      if(s.circle){
        const refs=sideTask?sides:[...ABC];panel+=u.range('radius',['試驗半徑','Trial radius'],G.round(shownRadius(s,p,x),3),0,40,.001)+
          note(u,'拖動圓周手柄，或選一個目標精確配合。','Drag the rim handle, or choose one target for an exact fit.')+
          buttons(...refs.map((n,i)=>u.button('radius-snap',[sideTask?'切 '+n:'經 '+n,sideTask?'Touch '+n:'Through '+n],i,i===s.anchor)));
      }
    }
    panel+=buttons(...Object.entries(labels).map(([k,n])=>u.button('preset',n,k)),u.button('fit',['全圖置中','Fit construction']))+
      u.range('ax',['頂點 A 橫坐標','Vertex A horizontal position'],s.a[0],-3,11,.01)+u.range('ay',['頂點 A 高度','Vertex A height'],G.round(s.a[1],3),2,9,.001);
    let evidence='';
    if(x&&u.visible('brief')){
      const trial=briefTest(p,x,goal),reason={corners:['比較到頂點的三段距離','Distances from X to each vertex'],edges:['比較從內部到三邊的垂直距離','Perpendicular side distances from the candidate'],median:['逐條中線核對 X 是否在頂點至中點的 2：1 分點','Test whether X divides each median in the vertex-to-midpoint ratio 2:1'],altitude:['逐一核對 X 是否在各頂點的高線上','Test incidence with the altitude from each vertex']}[goal];
      evidence+=result(u,'brief',(trial.meets?'這個候選點符合任務。':'這個候選點未符合任務。')+reason[0]+'：'+trial.data,
        (trial.meets?'This candidate meets the brief. ':'This candidate misses the brief. ')+reason[1]+': '+trial.data);
    }
    if(x&&u.visible('third')){
      const i=[0,1,2].find(i=>!s.picked.includes(i)),on=residual(x,construction(p,s.family,i))<1e-8;
      const member=word[i];evidence+=result(u,'third','第 3 條線（'+member+'）'+(on?'通過':'不通過')+'已放置的 X。','The third line ('+member+') '+(on?'passes through':'misses')+' the placed intersection X.');
    }
    if(x&&u.visible('evidence')){
      if(s.family==='O'||s.family==='I'){
        const sideDist=s.family==='I',targets=sideDist?sides:[...ABC],lengths=values(p,x,sideDist?'edges':'corners');
        const text=targets.map((k,i)=>(sideDist?'d(X, '+k+')':'X'+k)+' ≈ '+num(lengths[i])).join(' · ');
        evidence+=result(u,'evidence',(sideDist?'到三邊的垂直距離：':'到三頂點的距離：')+text,(sideDist?'Perpendicular side distances: ':'Vertex distances: ')+text);
      }else if(s.family==='G'){
        const i=s.median,m=midpoint(...edge(p,i)),name=ABC[i],left=dist(p[i],x),right=dist(x,m);
        const feedback=s.midguess===''?['','']:Number(s.midguess)===i?['你選中了對邊。','Your chosen side is opposite the vertex. ']:['核對起點的對邊。','Check which side is opposite the starting vertex. '];
        const data=name+'X ≈ '+num(left)+' · XM ≈ '+num(right)+' · '+name+'X : XM = 2 : 1';
        evidence+=result(u,'evidence',feedback[0]+'M 是 '+sides[i]+' 中點。'+data,feedback[1]+'M is the midpoint of '+sides[i]+'. '+data);
      }else{
        const feet=s.picked.map(i=>{const [a,b]=edge(p,i),t=dot(sub(construction(p,'H',i).foot,a),sub(b,a))/dot(sub(b,a),sub(b,a));return t< -1e-8||t>1+1e-8;});
        evidence+=result(u,'evidence',feet.some(Boolean)?'所畫高線中，有垂足落在對邊的延長線上。':'所畫高線的垂足均在相應邊上。',feet.some(Boolean)?'At least one drawn altitude has its foot on an extension of the opposite side.':'The drawn altitude feet lie on their opposite sides.');
      }
    }
    if(x&&u.visible('proof')){
      const [i,j]=s.picked;
      const proof=s.family==='O'?['在 '+sides[i]+' 的垂直平分線上，X 到該邊兩端等距；另一條 '+sides[j]+' 的垂直平分線給出第二對相等距離。因此 XA = XB = XC，X 也在第三條垂直平分線上。',
        'On the perpendicular bisector of '+sides[i]+', X is equally far from its endpoints. The bisector of '+sides[j]+' gives the second equality. Thus XA = XB = XC and X lies on the third perpendicular bisector.']:
        s.family==='I'?['由 X 向角 '+ABC[i]+' 的兩邊作垂線。兩個直角三角形有公用斜邊 '+ABC[i]+'X，且在 '+ABC[i]+' 處的銳角相等，所以全等、兩段垂距相等。於角 '+ABC[j]+' 重複，即得三段垂距相等。',
        'Drop perpendiculars from X to the two sides of angle '+ABC[i]+'. The right triangles share hypotenuse '+ABC[i]+'X and have equal acute angles at '+ABC[i]+', so their perpendicular legs agree by congruence. Repeat at '+ABC[j]+' to link all three side distances.']:
        s.family==='G'?['中線連接頂點與對邊中點。三條中線交於形心，它把每條中線按靠近頂點的一段對靠近中點的一段為 2：1 分割。',
          'Each median joins a vertex to its opposite midpoint. Their common centroid divides every median with the vertex part twice the midpoint part.']:
          ['每條高線經過一個頂點並垂直於對邊所在直線。第三條的虛線可獨立核對是否經過同一交點。','Each altitude passes through a vertex, perpendicular to the supporting line of its opposite side. Test the third altitude against the same intersection.'];
      evidence+=result(u,'proof',...proof);
    }
    if(x&&s.circle&&u.visible('circle-test')){
      const r=shownRadius(s,p,x),targets=sideTask?sides:[...ABC];
      const ok=vs.map((d,i)=>{
        if(!near(d,r))return false;
        if(!sideTask)return true;
        const [a,b]=edge(p,i),t=dot(sub(x,a),sub(b,a))/dot(sub(b,a),sub(b,a));
        return t>=-1e-8&&t<=1+1e-8;
      });
      const distances=targets.map((n,i)=>n+' '+(ok[i]?'✓':'×')+' ('+num(vs[i])+')').join(' · ');
      evidence+=result(u,'circle-test','半徑 '+num(r)+'。'+distances+'。'+(ok.every(Boolean)?'三個目標全部配合。':'檢查圓心及另外兩個目標的距離。'),
        'Radius '+num(r)+'. '+distances+'. '+(ok.every(Boolean)?'All three targets fit.':'Check the centre and the distances to the other targets.'));
    }
    if(x&&u.visible('name')){
      const n=names[s.family],pos=typeDescription(p,s.family,x);
      evidence+=result(u,'name','X 是'+n[0]+' '+s.family+'。'+pos[0],'X is the '+n[1]+' '+s.family+'. '+pos[1].replace(/^\w/,c=>c.toUpperCase()));
    }
    const reveals=x?buttons(reveal(u,'third','驗證第三條線','Test third line'),reveal(u,'brief','核對任務目標','Check the design brief'),reveal(u,'evidence','量度性質','Measure the property'),reveal(u,'proof','解釋性質','Explain the property'),
      ...(s.circle?[reveal(u,'circle-test','核對三個目標','Test all three targets')]:[]),reveal(u,'name','揭示中心及位置','Name and locate the centre')):'';
    return G.workspace(board,panel)+reveals+evidence;
  }
  const moduleBoard={title:['作圖與測試中心','Construct and test a centre'],fragment:'construct-centre',initial,act,move,render};
  const pick=(r,a)=>a[G.integer(r,0,a.length-1)];
  const normal=s=>String(s??'').normalize('NFKC').toLowerCase().trim().replace(/[\s.\-]/g,'');
  const isOne=(s,words)=>words.some(v=>normal(v)===normal(s));
  const roles={O:['O','circumcentre','circumcenter','外心'],I:['I','in-centre','incenter','內心'],H:['H','orthocentre','orthocenter','垂心'],G:['G','centroid','形心','重心']};
  const targetWords={corners:['vertices','vertex','corners','the vertices','all three vertices','3 vertices','頂點','三個頂點','三頂點','角頂','角點'],
    edges:['sides','edges','the sides','all three sides','walls','三邊','邊','三條邊','各邊','邊線']};
  const bisectors=['internal angle bisectors','internal bisectors','angle bisectors','two internal angle bisectors','two angle bisectors','angle bisector','內角平分線','兩條內角平分線','角平分線','兩條角平分線'];
  const perpWords=['perpendicular','perpendicular distance','perpendicular side distance','perpendicular distance to a side','perpendicular distance to the side','perpendicular to the side','shortest distance','normal','垂直','垂距','垂直距離','最短距離','到邊的垂直距離','到三邊的垂直距離'];
  const numeric=(raw,expected)=>N.same(N.parse(String(raw??'').normalize('NFKC').trim().replace(/\s*(cm|m|厘米|米)$/i,'').trim()),N.parse(String(expected)));
  function twoVertices(raw,n){
    const text=String(raw??'').normalize('NFKC').trim().toUpperCase().replace(/AND/g,',').replace(/[、，與和及&\s]+/g,',').replace(/∠/g,'');
    let pair=text.split(',').filter(Boolean);
    if(pair.length===1&&pair[0].length===2)pair=[...pair[0]];
    if(pair.length!==2)return false;
    const v=pair.map(t=>t.length===1&&n.includes(t)?t:t.length===3&&new Set(t).size===3&&[...t].every(x=>n.includes(x))?t[1]:'');
    return v.every(Boolean)&&v[0]!==v[1];
  }
  const bi=(zh,en)=>[zh,en];
  function figure(p,n,rot,extras){
    const q=p.map(v=>G.rotate(v,rot)),v=G.frame(...fitted(q)),middle=mul(q.reduce(add),1/3);
    return u=>{
      const nodes=q.map((a,i)=>({p:a,name:n[i]})),extra=extras(v,q,nodes);
      return u.svg(G.poly(v,q,C.ink,C.teal,.06)+extra+q.map(a=>G.point(v,a,C.ink,3)).join('')+labelPoints(v,nodes,middle),
        ['題目的新三角形','Triangle for this question'],W,H);
    };
  }
  const questionTypes=[['vertex-locus','side-locus'],['split','reverse','right-roles'],['beacon','stage']];
  function generate(r,level,force,canonical=false){
    const kind=force||pick(r,questionTypes[level]),n=canonical?'ABC':pick(r,['ABC','PQR','KLM','DEF','UVW']),[a,b,c]=n;
    const turn=canonical?-12:pick(r,[-27,-18,-5,8,16,24]),sample=[[2,4],[0,0],[8,0]];
    let prompt,fields,answer,hint,solution,fig,grade,diagnose;
    if(kind==='vertex-locus'||kind==='side-locus'){
      const o=kind==='vertex-locus',family=o?'O':'I',goal=o?'corners':'edges',start=canonical?0:G.integer(r,0,2),ids=[start,(start+1)%3];
      fig=figure(sample,n,turn,(v,p,nodes)=>{
        const x=centre(p,family,ids);nodes.push({p:x,name:'X'});
        return ids.map(i=>{
          if(o)return drawLine(v,p,'O',i);
          return drawLine(v,p,'I',i);
        }).join('')+G.point(v,x,C.purple,4);
      });
      fields=[bi('中心名稱或代號','Centre name or letter'),bi('等距的目標（頂點／邊）','Equidistant targets (vertices / sides)')];
      prompt=o?bi('在 △'+n+'，兩條線分別在不同邊的中點垂直於該邊，交於 X。指出 X 的中心名稱，以及與 X 等距的三個目標是哪一類。','In △'+n+', two lines stand perpendicular at the midpoints of different sides and meet at X. Name the centre and identify the three targets equally far from X.'):
        bi('在 △'+n+'，兩個內角的平分線交於 X。指出中心名稱，以及哪一類目標到 X 有相等的垂直距離。','Two internal angle bisectors of △'+n+' meet at X. Name the centre and identify the targets at equal perpendicular distances from X.');
      answer=[family,o?'vertices':'sides'];grade=raw=>Array.isArray(raw)&&raw.length===2&&isOne(raw[0],roles[family])&&isOne(raw[1],targetWords[goal]);
      hint=o?bi('每條垂直平分線上的點，與被平分線段的兩端等距。','A point on a perpendicular bisector is equidistant from the two endpoints.'):
        bi('在內角平分線上，向角兩邊作垂線。','From a point on an internal bisector, drop perpendiculars to the sides of the angle.');
      solution=o?bi('X 為外心 O，到三頂點等距。','X is circumcentre O, equidistant from all three vertices.'):
        bi('X 為內心 I，到三邊的垂直距離相等。','X is in-centre I, at equal perpendicular distances from the three sides.');
      diagnose=raw=>Array.isArray(raw)&&isOne(raw[1],targetWords[o?'edges':'corners'])?bi('區分連到角頂的線段，與垂直落在一邊的線段。','Distinguish a segment ending at a corner from a perpendicular ending on a side.'):hint;
    }else if(kind==='split'||kind==='reverse'){
      const i=canonical?0:G.integer(r,0,2),vertex=n[i],op=n[(i+1)%3]+n[(i+2)%3],part=canonical?4:G.integer(r,2,12),rev=kind==='reverse';
      fig=figure(sample,n,turn,(v,p,nodes)=>{const m=midpoint(...edge(p,i)),g=centre(p,'G');nodes.push({p:m,name:'T'},{p:g,name:'G'});return G.line(v,p[i],m,C.blue,2)+G.point(v,m)+G.point(v,g,C.purple,4);});
      const known=rev?vertex+'G = '+2*part:vertex+'T = '+3*part;
      prompt=bi('在 △'+n+'，T 為 '+op+' 中點，G 是形心。'+known+' cm。求'+(rev?' GT 及整條中線 '+vertex+'T。':' '+vertex+'G 及 GT。'),
        'In △'+n+', T is the midpoint of '+op+' and G is the centroid. '+known+' cm. Find '+(rev?'GT and the full median '+vertex+'T.':vertex+'G and GT.'));
      fields=(rev?['GT',vertex+'T']:[vertex+'G','GT']).map(s=>bi(s+'（cm）',s+' (cm)'));answer=rev?[part,3*part]:[2*part,part];
      grade=raw=>Array.isArray(raw)&&raw.length===2&&answer.every((x,j)=>numeric(raw[j],x));
      hint=bi('沿中線由頂點走向中點，形心先分出兩份，再留一份。','From the vertex toward the midpoint, the centroid leaves two equal parts before it and one after it.');
      diagnose=raw=>Array.isArray(raw)&&!rev&&numeric(raw[0],1.5*part)?bi('形心不是中線的中點。整條中線要分成三等份。','The centroid does not halve a median. Divide the whole median into three equal parts.'):
        Array.isArray(raw)&&!rev&&numeric(raw[0],part)&&numeric(raw[1],2*part)?bi('靠近頂點的一段較長。請核對兩個答案的順序。','The longer portion is next to the vertex. Check the order of the two answers.'):hint;
      solution=bi(vertex+'G : GT = 2 : 1。一份為 '+part+' cm，故 '+vertex+'G = '+2*part+' cm、GT = '+part+' cm、'+vertex+'T = '+3*part+' cm。',
        vertex+'G : GT = 2 : 1. One part is '+part+' cm, so '+vertex+'G = '+2*part+' cm, GT = '+part+' cm and '+vertex+'T = '+3*part+' cm.');
    }else{
      const [leg1,leg2,hyp]=canonical?[6,8,10]:pick(r,[[6,8,10],[9,12,15],[5,12,13],[8,15,17],[7,24,25],[10,24,26]]);
      const pts=[[0,0],[leg1,0],[0,leg2]],radius=hyp/2,inradius=(leg1+leg2-hyp)/2;
      fig=figure(pts,n,turn,(v,p,nodes)=>{const mid=midpoint(p[1],p[2]);nodes.push({p:mid,name:'T'});return rightMark(v,p[0],sub(p[1],p[0]),p[2])+G.point(v,mid)+G.tick(v,p[1],mid)+G.tick(v,mid,p[2]);});
      const givens=bi('△'+n+' 在 '+a+' 處為直角，'+a+b+' = '+leg1+' m，'+a+c+' = '+leg2+' m，T 是 '+b+c+' 的中點。',
        '△'+n+' is right-angled at '+a+', with '+a+b+' = '+leg1+' m and '+a+c+' = '+leg2+' m. T is the midpoint of '+b+c+'.');
      const midpointOK=raw=>isOne(raw,['T','midpoint of the hypotenuse','hypotenuse midpoint','midpoint of '+b+c,'midpoint of '+c+b,'斜邊中點',b+c+'中點',c+b+'中點']);
      if(kind==='right-roles'){
        prompt=bi(givens[0]+'分別指出外心與垂心的位置，並求外接圓半徑。',givens[1]+' Locate the circumcentre and orthocentre by point name, then find the circumradius.');
        fields=[bi('外心位置','Circumcentre point'),bi('垂心位置','Orthocentre point'),bi('外接圓半徑（m）','Circumradius (m)')];answer=['T',a,radius];
        grade=raw=>Array.isArray(raw)&&raw.length===3&&midpointOK(raw[0])&&isOne(raw[1],[a,'right-angle vertex','直角頂點'])&&numeric(raw[2],radius);
        hint=bi('兩條直角邊本身是高線。斜邊中點到三頂點等距。','The legs themselves are altitudes. The hypotenuse midpoint is equidistant from all three vertices.');
        diagnose=raw=>Array.isArray(raw)&&raw.slice(0,2).some(v=>isOne(v,['outside','外部','在外','外面']))?bi('只有鈍角三角形的外心及垂心同在外部。檢查直角的頂點及其對面邊的中點。','Both centres are outside for obtuse triangles. Here inspect the right-angle vertex and the midpoint of the opposite side.'):hint;
        solution=bi('外心在 T，垂心在 '+a+'。斜邊長 '+hyp+' m，外接圓半徑是 '+radius+' m。','The circumcentre is T and the orthocentre is '+a+'. The hypotenuse is '+hyp+' m, so the circumradius is '+radius+' m.');
      }else if(kind==='beacon'){
        prompt=bi(givens[0]+'這是三角形花園。標燈須到三個角等距。選位置並求射程。若改作到三邊等距，寫出所需線族、可採用的兩個不同起點以及如何量度半徑。',
          givens[1]+' A garden beacon must reach all three corners equally. Locate it and find its range. For a new design that reaches all three edges equally, name the construction family, give two distinct starting vertices, and state how to measure the radius to a side.');
        fields=[bi('標燈位置（點名）','Beacon point'),bi('到角頂的射程（m）','Range to corners (m)'),bi('新設計的作圖線族','Construction family for the new design'),
          bi('任意兩個不同起點（例如 X,Y）','Two distinct starting vertices (e.g. X,Y)'),bi('到邊的量度方向','Direction of the distance to a side')];
        answer=['T',radius,'internal angle bisectors',a+','+b,'perpendicular'];
        grade=raw=>Array.isArray(raw)&&raw.length===5&&midpointOK(raw[0])&&numeric(raw[1],radius)&&isOne(raw[2],bisectors)&&twoVertices(raw[3],n)&&isOne(raw[4],perpWords);
        hint=bi('先找直角三角形中與三角頂等距的點。第二個目標改為三邊到一點的垂直距離。','First locate the point equidistant from the corners of a right triangle. For the second design compare the perpendicular distances to the sides.');
        diagnose=raw=>Array.isArray(raw)&&!midpointOK(raw[0])?bi('角頂等距的標燈應在斜邊中點。內心處理的是三邊的距離。','For the corner beacon use the hypotenuse midpoint. The in-centre addresses distances to sides.'):
          Array.isArray(raw)&&!twoVertices(raw[3],n)?bi('在圖中的兩個不同角各畫一條內角平分線。','Choose two different angles of this triangle; each supplies one internal bisector.'):hint;
        solution=bi('角頂任務：T，射程 '+radius+' m。邊界任務：任意兩條內角平分線交於內心，半徑是到邊的垂直距離。','The corner beacon is at T, with range '+radius+' m. For the edges, two distinct internal angle bisectors meet at the in-centre; use a perpendicular distance to a side.');
      }else{
        prompt=bi(givens[0]+'一個圓形舞台要在三角形內剛好碰三邊。寫出中心名稱、到邊的量度方向及半徑。可用面積等於以三邊為底、此半徑為高的三個三角形面積和。',
          givens[1]+' A circular stage inside this room must touch all three walls. Name its centre, state the direction in which its radius is measured to a wall, and find that radius. Use the triangle area as the sum of three smaller triangles, one on each wall with this radius as height.');
        fields=[bi('中心名稱或代號','Centre name or letter'),bi('量度方向','Direction to a wall'),bi('內切圓半徑（m）','Inscribed radius (m)')];answer=['I','perpendicular',inradius];
        grade=raw=>Array.isArray(raw)&&raw.length===3&&isOne(raw[0],roles.I)&&isOne(raw[1],perpWords)&&numeric(raw[2],inradius);
        hint=bi('將內心連到三頂點，三個小三角形的高都是同一垂直半徑。','Join the in-centre to the three corners. The three small triangles share the same perpendicular height, the radius.');
        diagnose=raw=>Array.isArray(raw)&&numeric(raw[2],radius)?bi('這是外接圓半徑。舞台應碰三邊，使用內心到邊的垂距。','That is the circumradius. The stage touches walls; use the perpendicular radius from the in-centre.'):hint;
        solution=bi('內心 I 到三邊的垂距是 r，'+leg1+' × '+leg2+' = ('+leg1+' + '+leg2+' + '+hyp+')r，故 r = '+inradius+' m。',
          'The in-centre I is at perpendicular distance r from every wall. From the areas, '+leg1+' × '+leg2+' = ('+leg1+' + '+leg2+' + '+hyp+')r, giving r = '+inradius+' m.');
      }
    }
    return {kind,prompt,fields,answer,grade,figure:fig,hint,solution,diagnose:diagnose||(()=>hint)};
  }
  const visits=[0,0,0];
  const section={number:2,path:'6.2-triangle-centres',title:['三角形的四心','Four centres of a triangle'],modules:[moduleBoard],generate,
    practice(r,level){const k=visits[level]++,f=questionTypes[level];return generate(r,level,f[k%f.length],k===0);}};
  root.S3CentreSections||={};root.S3CentreSections[2]=section;
  if(typeof module!=='undefined'&&module.exports)module.exports={section,centre,construction,intersect,residual,values,position,triangleType,shownRadius,radiusEnd,briefTest,at,twoVertices};
})(globalThis);
