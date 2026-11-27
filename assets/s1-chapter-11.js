(function(root){
  const G=root.S1Planar, C=G.colors;
  const raysColors=[C.teal,C.blue,C.purple,C.orange];
  const f=G.frame(320,182,39),center=[0,0];
  const change=(s,key,value)=>({...s,[key]:Number(value)});
  const range=(u,s,key,title,a,b)=>u.range(key,title,s[key],a,b);
  const toggle=(s,key)=>({...s,[key]:!s[key]});
  function type(angle){
    if(angle===0)return ['零角','Zero angle'];
    if(angle<90)return ['銳角','Acute angle'];
    if(angle===90)return ['直角','Right angle'];
    if(angle<180)return ['鈍角','Obtuse angle'];
    if(angle===180)return ['平角','Straight angle'];
    if(angle<360)return ['優角','Reflex angle'];
    return ['周角','Complete turn'];
  }
  function crossing(a,b){
    const delta=G.turn(b-a)%180;
    return delta===0?[]:[{start:a,span:delta},{start:a+delta,span:180-delta},
      {start:a+180,span:delta},{start:a+180+delta,span:180-delta}];
  }
  function sectors(rays){
    const sorted=rays.map(G.turn).sort((a,b)=>a-b);
    return sorted.map((start,i)=>({start,span:G.turn(sorted[(i+1)%sorted.length]-start)}));
  }
  function full(view,p,theta,len,color=C.ink,width=2.6){
    return G.line(view,G.at(p,theta+180,len),G.at(p,theta,len),color,width);
  }
  function lengthFor(theta,h=3.8,w=7.3){
    const [x,y]=G.direction(theta);
    return Math.min(w/Math.max(1e-8,Math.abs(x)),h/Math.max(1e-8,Math.abs(y)));
  }
  function sectorLabel(view,p,part,r,text,color,size=19){
    return G.label(view,G.at(p,part.start+part.span/2,r),text,color,size);
  }
  function sweep(view,p,part,r,color,selected=false,hit=''){
    const innerRadius=r+.04;
    return G.wedge(view,p,part.start,part.span,innerRadius,color,selected,hit)+
      (G.near(part.span,90)?G.right(view,p,part.start,.39,color):'');
  }
  const axesBody=(s,interactive,unknowns=false)=>{
    const parts=crossing(s.a,s.b);
    const lengths=[lengthFor(s.a),lengthFor(s.b)];
    const avoidText = parts.some(v=>v.span<20);
    let body=[s.a,s.b].map((v,i)=>full(f,center,v,lengths[i],i?C.blue:C.ink)).join('');
    body+=parts.map((v,i)=>{
      const radius=avoidText?1.15:.9;
      const labels=s.show||i===0?(unknowns&&i>0?String.fromCharCode(119+i):G.angleText(v.span)):String.fromCharCode(65+i);
      const hit=interactive?` data-lab-action="chosen" data-value="${i}" tabindex="0" role="button" aria-label="${String.fromCharCode(65+i)}" style="cursor:pointer"`:'';
      return sweep(f,center,v,radius,raysColors[i],i===s.chosen,hit)+
        sectorLabel(f,center,v,radius+(avoidText?(.40+i%2*.45):.26),labels,raysColors[i],20);
    }).join('');
    if(interactive){
      body+=[s.a,s.b].map((theta,i)=>G.mark(f,G.at(center,theta,lengths[i]-.25),i?'b':'a',i?C.blue:C.teal,
        i?'Rotate the second line':'Rotate the first line')).join('');
    }
    return body+G.point(f,center,C.ink,3.8);
  };
  function safeLine(s,key,value){
    const deg=Math.round(G.turn(Number(value)))%180;
    const other=s[key==='a'?'b':'a'];
    if(G.turn(deg-other)%180<6||G.turn(deg-other)%180>174)return s;
    return {...s,[key]:deg};
  }
  const crosses={
    title:['相交直線及對頂角','Intersecting lines and vertically opposite angles'],
    initial:()=>({a:16,b:73,chosen:0,show:true}),
    render(s,u){
      const v=crossing(s.a,s.b), x=v[s.chosen],y=v[(s.chosen+1)%4],z=v[(s.chosen+2)%4];
      const relationship=s.show?u.math(`${G.angleText(x.span)} + ${G.angleText(y.span)} = 180°　 ·　 ${G.angleText(x.span)} = ${G.angleText(z.span)}`):
        '<p>'+u.t('先猜相鄰角和對頂角，然後揭示。','Predict the adjacent and vertically opposite angles before revealing.')+'</p>';
      return G.workspace(u.svg(axesBody(s,true),u.t('拖動兩條相交直線','Drag either intersecting line'))+relationship,
        range(u,s,'a',['第一條線方向','First line orientation'],0,179)+
        range(u,s,'b',['第二條線方向','Second line orientation'],0,179)+
        G.actions([0,1,2,3].map(i=>u.button('chosen',String.fromCharCode(65+i),i,s.chosen===i)).join('')+
        u.button('show',['顯示角度','Show angles'],'toggle',s.show))+
        '<p>'+u.t('直線上的鄰角（adj. ∠s on st. line）和為 180°。對頂角（vert. opp. ∠s）相等。','Adjacent angles on a straight line (adj. ∠s on st. line) sum to 180°. Vertically opposite angles (vert. opp. ∠s) are equal.')+'</p>');
    },
    act(s,key,value){return key==='show'?toggle(s,key):key==='chosen'?change(s,key,value):['a','b'].includes(key)?safeLine(s,key,value):s;},
    move(s,key,pt){return ['a','b'].includes(key)?safeLine(s,key,G.bearing(f.world(pt))):s;}
  };
  const roundPoint={
    title:['一點周圍','Angles at a point'],
    initial:()=>({a:35,b:145,c:263,show:true}),
    render(s,u){
      const rays=[s.a,s.b,s.c], data=sectors(rays);
      const body=rays.map((theta,i)=>{
        const handle=G.at(center,theta,lengthFor(theta)-.25);
        return G.line(f,center,handle,raysColors[i],2.8)+G.mark(f,handle,'abc'[i],raysColors[i],String.fromCharCode(65+i));
      }).join('')+data.map((a,i)=>sweep(f,center,a,1.14,raysColors[i])+
        sectorLabel(f,center,a,a.span<23?1.78:1.44,s.show?G.angleText(a.span):'?',raysColors[i])).join('')+G.point(f,center,C.ink);
      return G.workspace(u.svg(body,u.t('拖動射線並觀察同頂角','Drag the rays to observe angles at a point'))+
        (s.show?u.math(data.map(v=>G.angleText(v.span)).join(' + ')+' = 360°'):''),
        ['a','b','c'].map((key,i)=>range(u,s,key,[`射線 ${'ABC'[i]}`,`Ray ${'ABC'[i]}`],0,359)).join('')+
        G.actions(u.button('show',['顯示或隱藏角度','Show or hide angles'],'toggle',s.show))+
        '<p>'+u.t('同頂角（∠s at a pt.）沿同一方向繞一圈，合共 360°。','Angles at a point (∠s at a pt.) make one complete turn, 360°.')+'</p>');
    },
    act(s,key,value){
      if(key==='show')return toggle(s,key);
      if(!['a','b','c'].includes(key))return s;
      const angle=Math.round(G.turn(+value));
      const other=['a','b','c'].filter(k=>k!==key);
      return other.some(k=>{const d=G.turn(s[k]-angle);return Math.min(d,360-d)<12;})?s:change(s,key,angle%360);
    },
    move(s,key,pt){return this.act(s,key,G.bearing(f.world(pt)));}
  };
  const types={
    title:['角的種類','Types of angles'],
    initial:()=>({angle:240}),
    render(s,u){
      const theta=s.angle, limit=lengthFor(theta), ray=G.at(center,theta,limit-.25);
      const body=G.arrow(f,center,[6.5,0],C.ink,2.8)+G.line(f,center,ray,C.teal,2.8)+G.mark(f,ray,'angle',C.teal,'Moving ray')+
        (theta===0?'':G.arc(f,center,0,theta,1.28,C.purple)+
        G.label(f,G.at(center,theta/2,1.64),G.angleText(theta),C.purple,22))+
        (theta===90?G.right(f,center,0,.49,C.purple):'')+G.point(f,center,C.ink,4);
      return G.workspace(u.svg(body,u.t('旋轉射線比較角的種類','Rotate the ray to compare angle types'))+
        '<div data-lab-result>'+u.math(G.angleText(theta)+'　 ·　 '+u.text(type(theta)))+'</div>',range(u,s,'angle',['轉動角度','Turn angle'],0,360)+
        G.actions([35,90,125,180,240,360].map(v=>u.button('angle',v+'°',v,theta===v)).join('')));
    },
    act(s,key,v){return key==='angle'?change(s,key,v):s;},
    move(s,key,pt){return key==='angle'?change(s,'angle',Math.round(G.bearing(f.world(pt)))%360):s;}
  };
  function parallelGeometry(s){
    const top=G.mul(G.direction(s.transversal),s.upper/Math.sin(G.radians(s.transversal)));
    const bottom=G.mul(G.direction(s.transversal),s.lower/Math.sin(G.radians(s.transversal)));
    const lowerAngle=s.lock?s.base:s.base+s.tilt;
    return {top,bottom,lowerAngle,upper:crossing(s.base,s.transversal),lower:crossing(lowerAngle,s.transversal),parallel:s.base===lowerAngle};
  }
  function angleRelation(p,q){
    if(!p||!q||p[0]===q[0])return 'other';
    const hi=+(p[0]==='U'?p[1]:q[1]),lo=+(p[0]==='L'?p[1]:q[1]);
    if(hi===lo)return 'corresponding';
    if((hi===2&&lo===0)||(hi===3&&lo===1))return 'alternate';
    if((hi===2&&lo===1)||(hi===3&&lo===0))return 'interior';
    return 'other';
  }
  const relationNames={corresponding:['同位角','Corresponding angles'],alternate:['內錯角','Alternate angles'],
    interior:['同旁內角','Interior angles on the same side'],other:['其他位置關係','Other positional relationship']};
  const relationReasons={corresponding:['同位角相等（corr. ∠s, ∥ lines）','Corresponding angles are equal (corr. ∠s, ∥ lines).'],
    alternate:['內錯角相等（alt. ∠s, ∥ lines）','Alternate angles are equal (alt. ∠s, ∥ lines).'],
    interior:['同旁內角的和為 180°（int. ∠s, ∥ lines）','Interior angles on the same side sum to 180° (int. ∠s, ∥ lines).']};
  function parallelMark(p,theta){
    const q=G.at(p,theta,2.6),a=G.at(q,theta+135,.23),b=G.at(q,theta-135,.23);
    return G.line(f,a,q,C.ink,2)+G.line(f,b,q,C.ink,2);
  }
  function parallelBody(s,interactive=false,hidden=''){
    const model=parallelGeometry(s);
    let body=full(f,model.top,s.base,9,C.ink)+full(f,model.bottom,model.lowerAngle,9,C.ink)+
      full(f,center,s.transversal,lengthFor(s.transversal),C.purple,2.5);
    if(model.parallel)body+=parallelMark(model.top,s.base)+parallelMark(model.bottom,model.lowerAngle);
    for(const [n,p,parts] of [['U',model.top,model.upper],['L',model.bottom,model.lower]]){
      for(const [i,item] of parts.entries()){
        const key=n+i,show=hidden===''?s.show:key!==hidden,selected=s.picks?.includes(key), label=key===hidden?'x':(show?G.angleText(item.span):key);
        const hit=interactive?` data-lab-action="pick" data-value="${key}" tabindex="0" role="button" aria-label="${key}" style="cursor:pointer"`:'';
        // The labelled sectors given in an assessment are confined to the chosen pair.
        body+=sweep(f,p,item,.92,raysColors[i],selected,hit);
        if(!hidden||selected)body+=sectorLabel(f,p,item,1.16,label,selected?C.ink:raysColors[i],18);
      }
    }
    if(interactive){
      const t=G.at(center,s.transversal,lengthFor(s.transversal)-.17);
      body+=G.mark(f,t,'transversal',C.purple,'Transversal')+
        G.mark(f,model.top,'upper',C.ink,'Upper line position',5)+G.mark(f,model.bottom,'lower',C.ink,'Lower line position',5);
    }
    return body;
  }
  function angleValue(model,key){return (key[0]==='U'?model.upper:model.lower)[+key[1]].span;}
  const parallelWorkspace={
    title:['拖動截線、選取一對角','Drag the transversal and select an angle pair'],
    initial:()=>({transversal:61,base:0,tilt:-14,upper:1.6,lower:-1.6,lock:true,picks:['U2','L0'],show:true}),
    render(s,u){
      const g=parallelGeometry(s),r=angleRelation(...s.picks),formal=g.parallel&&relationReasons[r];
      let description='<p>'+(formal?u.text(formal):u.text(relationNames[r])+' · '+(g.parallel?u.t('試選另一對角。','Try another pair of angles.'):
        u.t('兩線不平行，請比較圖上角度。','The lines are not parallel. Compare the measured angles.')))+'</p>';
      if(s.picks.length===2&&s.show){
        const [a,b]=s.picks.map(key=>angleValue(g,key));
        description+=u.math(G.angleText(a)+'　·　'+G.angleText(b)+'　·　'+u.t('和','sum')+' '+G.angleText(a+b));
      }
      return G.workspace(u.svg(parallelBody(s,true),u.t('八個角和兩條可調校的直線','Eight angles on two adjustable lines'))+description,
        range(u,s,'transversal',['截線方向','Transversal direction'],30,150)+range(u,s,'base',['上方直線方向','Upper line direction'],-10,10)+
        (!s.lock?range(u,s,'tilt',['下線相對傾斜','Lower line tilt'],-15,15):'')+
        G.actions(u.button('lock',['鎖定為平行線','Lock parallel'],'toggle',s.lock)+u.button('show',['顯示角度','Show measures'],'toggle',s.show)+
        u.button('preset',['同位角','Corresponding angles'],'corresponding',r==='corresponding')+
        u.button('preset',['內錯角','Alternate angles'],'alternate',r==='alternate')+
        u.button('preset',['同旁內角','Interior angles on the same side'],'interior',r==='interior')));
    },
    act(s,key,v){
      if(key==='lock'||key==='show')return toggle(s,key);
      if(key==='pick'&&/^[UL][0-3]$/.test(v))return {...s,picks:s.picks.length===2||s.picks.includes(v)?[v]:[...s.picks,v]};
      if(key==='preset'){
        const values={corresponding:['U0','L0'],alternate:['U2','L0'],interior:['U2','L1']};
        return v in values?{...s,picks:values[v]}:s;
      }
      return ['transversal','base','tilt'].includes(key)?change(s,key,v):s;
    },
    move(s,key,pt){
      const p=f.world(pt);
      if(key==='transversal')return {...s,transversal:G.clamp(Math.round(G.bearing(p)%180),30,150)};
      if(key==='upper'||key==='lower')return {...s,[key]:G.clamp(G.round(p[1],1),key==='upper'?1.2:-2,key==='upper'?2:-1.2)};
      return s;
    }
  };
  function triangleType(points){
    const angles=points.map((p,i)=>G.inner(points,i).span),lengths=points.map((p,i)=>G.norm(G.sub(p,points[(i+1)%3])));
    const max=Math.max(...angles);
    const angleType=G.near(max,90)?['直角三角形','Right triangle']:max>90?['鈍角三角形','Obtuse triangle']:['銳角三角形','Acute triangle'];
    const matches=lengths.filter((length,i)=>G.near(length,lengths[(i+1)%3])).length;
    return [angleType,matches===3?['等邊','Equilateral']:matches?['等腰','Isosceles']:['不等邊','Scalene']];
  }
  function assembly(parts,t){
    const hub=[0,-2.98];
    let start=0;
    return parts.map(p=>{
      const diff=((start-p.start+540)%360)-180;
      const wedge={p:G.lerp(p.p,hub,t),start:p.start+t*diff,span:p.span};
      start+=p.span;
      return wedge;
    });
  }
  function parallelAtApex(points){
    const [a,b,c]=points,base=G.bearing(G.sub(b,a));
    const left=G.cross(G.sub(b,a),G.sub(c,a))>0;
    const start=left?base+180:base;
    const sequence=left?[0,2,1]:[1,2,0];
    let next=start;
    return sequence.map(i=>{
      const span=G.inner(points,i).span,part={p:c,start:next,span,i};
      next+=span;
      return part;
    });
  }
  const tris={
    title:['拖動頂點與拼合內角','Drag vertices and assemble interior angles'],
    initial:()=>({points:[[-3,-1],[3,-1],[.8,2.3]],show:true,mode:'shape',progress:0}),
    render(s,u){
      const pts=s.points,parts=pts.map((p,i)=>G.inner(pts,i)), labels=['A','B','C'];
      const angles=parts.map(v=>G.angleText(v.span)),kind=triangleType(pts),anchor=pts.reduce(G.add).map(v=>v/3);
      let body=G.poly(f,pts,C.teal,C.teal,.12)+pts.map((p,i)=>{
        const away=G.direction(G.bearing(G.sub(p,anchor)));
        return G.mark(f,p,labels[i],raysColors[i],labels[i])+G.label(f,p,labels[i],C.ink,21,[25*away[0],-24*away[1]]);
      }).join('');
      if(s.mode==='parallel'){
        body+=full(f,pts[2],G.bearing(G.sub(pts[1],pts[0])),8,C.purple,1.5);
        body+=parallelMark(G.midpoint(pts[0],pts[1]),180+G.bearing(G.sub(pts[1],pts[0])))+
          parallelMark(pts[2],180+G.bearing(G.sub(pts[1],pts[0])));
        body+=parallelAtApex(pts).map(v=>sweep(f,v.p,v,.77,raysColors[v.i],true)+
          sectorLabel(f,v.p,v,1.04,labels[v.i]+(s.show?' '+angles[v.i]:''),raysColors[v.i],17)).join('');
      }else{
        const placed=s.mode==='assembly'?assembly(parts,s.progress/100):parts;
        if(s.mode==='assembly') body+=G.line(f,[-3,-2.98],[3,-2.98],C.muted,2);
        body+=placed.map((v,i)=>sweep(f,v.p,v,.8,raysColors[i],true)+
          sectorLabel(f,v.p,v,1.10,s.show?angles[i]:'∠'+labels[i],raysColors[i],18)).join('');
      }
      const status=s.mode==='parallel'?u.t('過頂點 C 畫 AB 的平行線。用內錯角把 ∠A 和 ∠B 放到 ∠C 的兩旁。','Draw a line through C parallel to AB. Use alternate angles to place ∠A and ∠B beside ∠C.'):
        s.mode==='assembly'?u.t('三個角片只旋轉和平移。把它們拼在同一點，總角度形成平角。','The three pieces only rotate and slide. Meet them at one point to form a straight angle.'):
        kind.map(label=>u.text(label)).join(' · ');
      return G.workspace(u.svg(body,u.t('可拖動頂點的三角形','Triangle with draggable vertices'))+
        u.math('∠<i>A</i> + ∠<i>B</i> + ∠<i>C</i>'+(s.show?' = 180°':''))+'<p>'+status+'</p>',
        u.select('mode',['展示方法','Display'],s.mode,[['shape',['探索三角形','Explore the triangle']],['assembly',['角片重組','Rearrange the angles']],['parallel',['平行線解釋','Parallel-line proof']]])+
        (s.mode==='assembly'?range(u,s,'progress',['拼合角片','Assemble angles'],0,100):'')+
        G.actions(u.button('show',['顯示內角','Show angles'],'toggle',s.show)+
        u.button('sample',['銳角','Acute'],'acute')+u.button('sample',['直角','Right'],'right')+u.button('sample',['鈍角','Obtuse'],'obtuse')));
    },
    act(s,key,value){
      if(key==='mode'&&['shape','assembly','parallel'].includes(value))return {...s,mode:value};
      if(key==='progress')return change(s,key,value);
      if(key==='show')return toggle(s,key);
      const presets={acute:[[-3,-1],[3,-1],[0,2]],right:[[-3,-1],[3,-1],[-3,2]],obtuse:[[-3,-1],[3,-1],[-4,1.6]]};
      return key==='sample'&&value in presets?{...s,points:presets[value]}:s;
    },
    move(s,key,xy){
      const i='ABC'.indexOf(key);
      if(i<0)return s;
      const limits=[4.8,2.8],p=f.world(xy).map((v,i)=>G.clamp(Math.round(v*4)/4,-limits[i],limits[i]));
      const points=s.points.map((v,n)=>n===i?p:v);
      const area=Math.abs(G.cross(G.sub(points[1],points[0]),G.sub(points[2],points[0])));
      const minSide=Math.min(...points.map((p,i)=>G.norm(G.sub(p,points[(i+1)%3]))));
      return area<.65||minSide<.58?s:{...s,points};
    }
  };
  function genAtPoint(random){
    const angles=[G.integer(random,53,127),G.integer(random,57,121)];
    const answer=360-angles[0]-angles[1];
    const start=G.integer(random,0,359);
    const rays=[start,start+angles[0],start+angles[0]+angles[1]];
    const parts=rays.map((start,i)=>({start,span:[...angles,answer][i]}));
    const picture=rays.map(ray=>G.arrow(f,center,G.at(center,ray,lengthFor(ray)-.6),C.ink,2.5)).join('')+
      parts.map((part,i)=>sweep(f,center,part,1.22,raysColors[i])+sectorLabel(f,center,part,1.64,
        i===2?'x':G.angleText(angles[i]),raysColors[i],21)).join('');
    return {kind:'at-point',angles,rays,answer,figure:G.svg(picture,'Three angles around one point'),
      prompt:['三條射線從同一點伸出。求 x（度）。','Three rays start at one point. Find x in degrees.'],
      grade:v=>G.gradeNumber(String(v).replace(/°$/,''),answer),
      solution:[`同頂角的和為 360°，所以 x = 360° − ${angles[0]}° − ${angles[1]}° = ${answer}°。`,
        `Angles at a point make 360°, so x = 360° − ${angles[0]}° − ${angles[1]}° = ${answer}°.`]};
  }
  function genAngleType(random){
    const angle=G.integer(random,0,4), value=[G.integer(random,18,79),90,G.integer(random,100,168),180,G.integer(random,196,320)][angle];
    const answer=type(value), start=G.integer(random,5,355), r1=G.at(center,start,3),r2=G.at(center,start+value,3);
    const picture=G.arrow(f,center,r1,C.ink,2.5)+G.arrow(f,center,r2,C.ink,2.5)+
      sweep(f,center,{start,span:value},1.24,C.teal)+sectorLabel(f,center,{start,span:value},1.65,G.angleText(value),C.teal,21);
    return {kind:'angle-type',value,answer:answer[1],options:[45,90,135,180,240].map(type),figure:G.svg(picture,'An angle highlighted between two rays'),
      prompt:['圖中著色的角屬於哪一類？','How is the marked angle classified?'],
      grade:v=>(Array.isArray(v)?v:[v]).some(t=>answer.includes(String(t).trim())),
      solution:[`${value}° 屬於${answer[0]}。`,`${value}° is classified as a ${answer[1].toLowerCase()}.`]};
  }
  function genIntersect(random){
    const mode=G.integer(random,0,3);
    if(mode===2)return genAtPoint(random);
    if(mode===3)return genAngleType(random);
    const a=G.integer(random,5,64), given=G.integer(random,25,155), b=(a+given)%180,id=G.integer(random,1,3);
    const data=crossing(a,b), answer=id===2?given:180-given;
    const figure=axesBody({a,b,show:false,chosen:id},false,true);
    return {kind:'intersection',a,b,given,id,answer,figure:G.svg(figure,'Intersecting straight lines with angles A, B, C, D'),
      prompt:[`圖中兩條直線相交，求圖中 ${'ABCD'[id]} 的角度。`,`Two straight lines intersect. Find angle ${'ABCD'[id]} in degrees.`],
      grade:v=>G.gradeNumber(String(v).replace(/°$/,''),answer),
      solution:id===2?[`對頂角相等，所以答案是 ${answer}°。`,`Vertically opposite angles are equal, so the answer is ${answer}°.`]:
        [`直線上的鄰角和為 180°，並可用對頂角，故 180° − ${given}° = ${answer}°。`,`Use adjacent angles on a straight line and vertically opposite angles. 180° − ${given}° = ${answer}°.`]};
  }
  function genParallel(random){
    const values=[['U0','L0'],['U2','L0'],['U2','L1']],i=G.integer(random,0,2),picks=values[i];
    const s={...parallelWorkspace.initial(),transversal:G.integer(random,36,144),base:G.integer(random,-8,8),picks};
    const g=parallelGeometry(s),given=angleValue(g,picks[0]),answer=i===2?180-given:given,reason=relationReasons[angleRelation(...picks)];
    return {kind:'parallel',case:s,picks,given,answer,figure:G.svg(parallelBody(s,false,picks[1]),'Parallel lines with a marked transversal'),
      prompt:['圖中兩條有標記的直線平行。求 x（度）。','The two marked lines are parallel. Find x in degrees.'],
      grade:v=>G.gradeNumber(String(v).replace(/°$/,''),answer),solution:[reason[0]+'，得 '+answer+'°。',reason[1]+' The answer is '+answer+'°.' ]};
  }
  function fromAngles(a,b){
    const base=4;
    const c=180-a-b, len=base*Math.sin(G.radians(b))/Math.sin(G.radians(c));
    const p=[[-2,0],[2,0],G.at([-2,0],a,len)];
    const center=p.reduce(G.add).map(z=>z/3), span=Math.max(...p.map(v=>G.norm(G.sub(v,center))));
    return p.map(v=>G.mul(G.sub(v,center),Math.min(1,3.1/span)));
  }
  function genTriangle(random){
    const a=G.integer(random,26,76), b=G.integer(random,31,79), points=fromAngles(a,b),
      exterior=G.integer(random,0,1)===1, missing=exterior?(a+b):180-a-b;
    let body=G.poly(f,points,C.teal,C.teal,.15);
    for(const [i,p] of points.entries()){
      const part=G.inner(points,i), text=i===2?(exterior?'':'x'):G.angleText([a,b][i]);
      body+=G.point(f,p,C.ink)+G.label(f,p,'ABC'[i],C.ink,18,i===2?[0,-20]:[0,17]);
      if(text)body+=G.arc(f,p,part.start,part.span,.64,C.purple)+sectorLabel(f,p,part,1.03,text,C.purple);
    }
    if(exterior){
      const p=points[2], extend=G.bearing(G.sub(p,points[1]));
      const arc={start:extend,span:0};
      const adjacent=G.bearing(G.sub(points[0],p));
      if(G.turn(adjacent-extend)>180){arc.start=adjacent;arc.span=G.turn(extend-adjacent);}
      else arc.span=G.turn(adjacent-extend);
      body+=G.arrow(f,p,G.at(p,extend,Math.min(1.8,3.85-p[1])),C.ink,2.2)+
        G.arc(f,p,arc.start,arc.span,.61,C.orange)+sectorLabel(f,p,arc,.98,'x',C.orange);
    }
    return {kind:exterior?'exterior':'triangle',points,a,b,answer:missing,
      figure:G.svg(body,exterior?'Triangle with a side extended':'Triangle with its interior angles marked'),
      prompt:exterior?['求外角 x（度）。','Find the exterior angle x in degrees.']:['求內角 x（度）。','Find interior angle x in degrees.'],
      grade:v=>G.gradeNumber(String(v).replace(/°$/,''),missing),
      solution:exterior?[`三角形內角和是 180°，而 x 與 ∠C 合成平角，所以 x = ${a}° + ${b}° = ${missing}°。`,`Triangle angles sum to 180°. The exterior angle and ∠C form a straight angle, giving x = ${a}° + ${b}° = ${missing}°.`]:
        [`三角形內角和是 180°，故 x = 180° − ${a}° − ${b}° = ${missing}°。`,`The triangle angle sum is 180°, so x = 180° − ${a}° − ${b}° = ${missing}°.`]};
  }
  const sections=[
    {path:'11.1-intersecting-lines',title:['相交線的角','Angles Related to Intersecting Lines'],modules:[crosses,roundPoint,types],generate:genIntersect},
    {path:'11.2-parallel-lines',title:['平行線的角','Angles Related to Parallel Lines'],modules:[parallelWorkspace],generate:genParallel},
    {path:'11.3-triangle-angle-sum',title:['三角形的內角和','Angle Sum of a Triangle'],modules:[tris],generate:genTriangle}
  ];
  const chapter={sections,crossing,sectors,angleRelation,parallelGeometry,triangleType,assembly,parallelAtApex,fromAngles};
  root.S1Labs ||= {};
  root.S1Labs[11]=chapter;
  if(typeof module!=='undefined'&&module.exports)module.exports=chapter;
})(globalThis);
