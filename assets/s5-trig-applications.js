(function(root){
  'use strict';
  const T=root.S4LineTools,{G,C,b,rev,row,note}=T,J=root.GeometryRenderer;
  const rad=x=>x*Math.PI/180,deg=x=>x*180/Math.PI,n=x=>Number(x.toFixed(2)),clamp=(v,min,max)=>Math.min(max,Math.max(min,v)),wrap=x=>(x%360+360)%360;
  const dot=(u,v)=>u.reduce((sum,x,i)=>sum+x*v[i],0),diff=(u,v)=>u.map((x,i)=>x-v[i]),length=(u,v)=>Math.hypot(...diff(u,v));
  const view=G.frame(112,160,20),plan=G.frame(205,136,17);
  const bearing=(east,north)=>Math.hypot(east,north)<1e-10?null:wrap(deg(Math.atan2(east,north)));
  const brg=v=>v===null?'—':String(Math.round(v)%360).padStart(3,'0')+'°';
  function triangulate(a,b,baseline){
    if(a===null||b===null)return null;
    const ax=Math.sin(rad(a)),ay=Math.cos(rad(a)),bx=Math.sin(rad(b)),by=Math.cos(rad(b)),det=ax*by-ay*bx;
    if(Math.abs(det)<1e-9)return null;
    const travel=baseline*by/det,other=baseline*ay/det;
    return travel<0||other<0?null:{travel,other,e:travel*ax,n:travel*ay};
  }
  function planar(isPlan){return {title:isPlan?b('方位與雙站定位','Bearings and two stations'):b('水平參照線與視線','Horizontal reference and line of sight'),
    initial:()=>({x:4,y:5,eye:2,sep:5}),move(s,k,p){const [x,y]=(isPlan?plan:view).world(p).map(v=>n(Math.round(v*10)/10));return k==='eye'?{...s,eye:clamp(y,0,6)}:{...s,x:clamp(x,isPlan?-8:0,8),y:clamp(y,isPlan?-6:0,6)};},
    act:(s,k,v)=>({...s,[k]:Number(v)}),
    render(s,u){const V=isPlan?plan:view,origin=[0,isPlan?0:s.eye],target=[s.x,s.y],station=[s.sep,0],a=bearing(s.x,s.y),a2=bearing(s.x-s.sep,s.y),dy=s.y-s.eye;
      let svg=G.line(V,origin,target,C.blue,2.5);
      if(isPlan){svg+=G.line(V,origin,station,C.ink,2)+G.line(V,station,target,C.purple,2)+G.point(V,origin,C.teal)+G.label(V,origin,'A',C.ink,16,[-8,12])+G.point(V,station,C.teal)+G.label(V,station,'B',C.ink,16,[10,12]);
        if(u.visible('ref'))for(const p of [origin,station])svg+=G.arrow(V,p,[p[0],p[1]+3],C.teal,2)+G.label(V,[p[0],p[1]+3],'N',C.teal,14,[0,-8]);}
      else{svg+=G.line(V,[0,0],[9,0],C.muted,2)+G.line(V,[0,0],origin,C.teal,2)+G.line(V,[s.x,0],target,C.blue,2)+G.mark(V,origin,'eye',C.teal,'A');
        if(u.visible('ref'))svg+=G.line(V,[-3,s.eye],[9,s.eye],C.teal,1.5,'5 4')+G.line(V,[-3,s.y],[9,s.y],C.purple,1.5,'5 4');}
      svg+=G.mark(V,target,'target',C.orange,'T')+G.label(V,target,'T',C.orange,16,[10,-10]);
      let fig=u.svg(svg,isPlan?b('方位平面圖','Bearing plan'):b('側面視圖','Side elevation'),430,263,'group');
      if(u.visible('measure')&&isPlan)fig+=T.form(u,'measure','A → T　'+brg(a)+'　T → A　'+brg(a===null?null:wrap(a+180))+'　B → T　'+brg(a2));
      if(u.visible('measure')&&!isPlan){const angle=deg(Math.atan2(Math.abs(dy),s.x));fig+=T.ev(u,'measure',s.x===0&&dy===0?'兩點重合，視線方向未定。':(dy>0?'仰角 ':dy<0?'俯角 ':'水平視線 ')+n(angle)+'°。',s.x===0&&dy===0?'Coincident points have no sight direction.':(dy>0?'Elevation ':dy<0?'Depression ':'Horizontal ')+n(angle)+'°.');}
      if(u.visible('solve')&&isPlan){const solution=triangulate(a,a2,s.sep);
        if(solution){fig+=T.ev(u,'solve','以兩站方位線交會，得 AT ≈ '+n(solution.travel)+'，BT ≈ '+n(solution.other)+'。','Intersect the two exact sight bearings: AT ≈ '+n(solution.travel)+', BT ≈ '+n(solution.other)+'.')+T.form(u,'location','(E, N) ≈ ('+n(solution.e)+', '+n(solution.n)+')');}
        else fig+=T.ev(u,'solve','不能由這兩個方向唯一定位。','The two directions do not determine a unique position.');}
      if(u.visible('solve')&&!isPlan)fig+=T.form(u,'solve','Δh = '+n(dy)+'　 d = '+s.x+'　 AT ≈ '+n(Math.hypot(dy,s.x)));
      const controls=note(u,isPlan?'從正北順時針讀方位。移動 T 比較正、反方向。':'由觀測者的水平線開始量角。移動觀測者和目標。',isPlan?'Read clockwise from north. Move T and compare the two directions.':'Measure from the observer’s horizontal. Move the observer and target.')+
        u.range('x',isPlan?b('向東','East'):b('水平距離','Horizontal separation'),s.x,isPlan?-8:0,8,.1)+u.range('y',isPlan?b('向北','North'):b('目標高度','Target height'),s.y,isPlan?-6:0,6,.1)+(isPlan?u.range('sep',b('測站間距','Station spacing'),s.sep,1,7,.1):u.range('eye',b('眼睛高度','Eye height'),s.eye,0,6,.1))+
        row(rev(u,'ref',isPlan?'正北參照':'水平參照',isPlan?'North reference':'Horizontals'),rev(u,'measure','讀取角度','Read angles'),rev(u,'solve',isPlan?'定位':'距離與高度差',isPlan?'Locate target':'Distance and rise'));
      return G.workspace(fig,controls);}};}
  const camera=()=>({...J.isometric}),start=()=>({x:3,z:4,h:12,offset:0,angle:90,tilt:0,plane:'diagonal',camera:camera(),proof:[]});
  function orbit(s,dx,dy){return {...s,camera:{...s.camera,yaw:s.camera.yaw-dx*.012,pitch:s.camera.pitch-dy*.012}};}
  function frame(s){const scale=13,cx=228,cy=180;return {cx,cy,scale,at:p=>J.project(p,s.camera,cx,cy,scale)};}
  const screen=G.frame(0,0,1),coord=p=>[p[0],-p[1]];
  function scene(s,u,points,segments,faces,rights,handles){const f=frame(s),at=p=>coord(f.at(p)),poly=face=>G.poly(screen,face.ps.map(p=>at(points[p])),face.color,face.color,.15);
    let svg='<g data-lab-orbit tabindex="0" role="group" aria-label="'+u.escape(u.t('拖動旋轉','Drag to rotate'))+'"><rect width="460" height="300" fill="transparent"/>';
    for(const face of faces)svg+=poly(face);
    for(const [a,b,color,dash] of segments)svg+=G.line(screen,at(points[a]),at(points[b]),color,2,dash);
    for(const [o,a,b] of rights)svg+=J.rightAngle(points[o],points[a],points[b],s.camera,f.cx,f.cy,f.scale,.52,C.orange);
    for(const [k,p] of Object.entries(points)){if(k.startsWith('_'))continue;svg+=G.point(screen,at(p),C.ink,3)+G.label(screen,at(p),k,C.ink,14,[k==='H'?-10:9,k==='D'?10:-10]);}svg+='</g>';
    for(const name of handles)svg+=G.mark(screen,at(points[name]),name,C.orange,name,6);
    return u.svg(svg,b('可旋轉立體模型','Rotatable solid model'),460,300,'group');
  }
  function baseAction(s,k,v){if(k==='view'){const presets={iso:camera(),front:{yaw:0,pitch:0,zoom:1},top:{yaw:0,pitch:-Math.PI/2,zoom:1}};return {...s,camera:presets[v]};}
    if(k==='reason')return {...s,proof:[...s.proof.filter(key=>key!==v),v]};if(k==='clear')return {...s,proof:[]};return {...s,[k]:k==='plane'?v:Number(v)};}
  const cameras=u=>row(u.button('view',b('等軸測','Isometric'),'iso'),u.button('view',b('正視','Front'),'front'),u.button('view',b('俯視','Top'),'top'));
  function roomValues(s){const run=Math.hypot(s.x,s.z);return {run,slant:Math.hypot(run,s.h),elev:deg(Math.atan2(s.h,run)),side:deg(Math.atan2(s.h,s.x))};}
  function moveRoom(s,k,pt){const f=frame(s),o=f.at([0,0,0]),vx=f.at([1,0,0]),vz=f.at([0,0,1]),vy=f.at([0,1,0]);
    if(k==='T'){const foot=f.at([s.x,0,s.z]),a=vy[0]-o[0],b=vy[1]-o[1],norm=a*a+b*b;return norm<1e-9?s:{...s,h:clamp(n(((pt[0]-foot[0])*a+(pt[1]-foot[1])*b)/norm),1,14)};}
    const a=vx[0]-o[0],b=vz[0]-o[0],c=vx[1]-o[1],d=vz[1]-o[1],det=a*d-b*c;if(Math.abs(det)<.01)return s;
    return {...s,x:clamp(n(((pt[0]-o[0])*d-(pt[1]-o[1])*b)/det),1,7),z:clamp(n((a*(pt[1]-o[1])-c*(pt[0]-o[0]))/det),1,7)};}
  const room={title:b('選擇垂直剖面','Choose a vertical section'),initial:start,orbit,act:baseAction,move:moveRoom,
    render(s,u){const v=roomValues(s),points={O:[0,0,0],A:[s.x,0,0],H:[s.x,0,s.z],B:[0,0,s.z],T:[s.x,s.h,s.z]},seg=[['O','A',C.teal],['A','H',C.teal],['H','B',C.teal],['B','O',C.teal],['H','T',C.orange],['O','T',C.blue]],face=[{ps:['O','A','H','B'],color:C.teal}],right=[['H','T','A']];
      if(u.visible('foot'))seg.push(['O','H',C.purple,'4 4']);
      if(u.visible('section')){const base=s.plane==='diagonal'?'O':'B';seg.push([base,'T',C.purple],[base,'H',C.purple]);face.push({ps:[base,'H','T'],color:C.purple});right.push(['H','T',base]);}
      let fig=scene(s,u,points,seg,face,right,['H','T']);
      if(u.visible('section')){const width=s.plane==='diagonal'?v.run:s.x,aux=G.frame(38,202,13);fig+=u.svg(G.poly(aux,[[0,0],[width,0],[width,s.h]],C.purple,C.paper,1)+G.line(aux,[width-.42,0],[width-.42,.42],C.orange)+G.line(aux,[width-.42,.42],[width,.42],C.orange)+G.label(aux,[width/2,0],n(width)+' m',C.ink,14,[0,12])+G.label(aux,[width,s.h/2],s.h+' m',C.ink,14,[26,0]),b('剖面實形','True shape of section'),244,230);}
      if(u.visible('length'))fig+=T.form(u,'length','OH ≈ '+n(v.run)+' m　 OT ≈ '+n(v.slant)+' m');
      if(u.visible('angle'))fig+=T.ev(u,'angle',s.plane==='diagonal'?'所求仰角 ∠TOH ≈ '+n(v.elev)+'°。':'這個剖面量得 ∠TBH ≈ '+n(v.side)+'°，頂點為 B。',s.plane==='diagonal'?'Elevation ∠TOH ≈ '+n(v.elev)+'°.':'This section measures ∠TBH ≈ '+n(v.side)+'° at B.');
      return G.workspace(fig,note(u,'由 O 望向 T。哪個剖面同時包含視線和它的水平投影？','Look from O to T. Which section contains the sight line and its horizontal projection?')+u.select('plane',b('剖面','Section'),s.plane,[['diagonal','OHT'],['side','BHT']])+u.range('x',b('底長','Length'),s.x,1,7,.1)+u.range('z',b('底闊','Width'),s.z,1,7,.1)+u.range('h',b('垂高','Height'),s.h,1,14,.1)+cameras(u)+row(rev(u,'foot','水平投影','Ground projection'),rev(u,'section','剖面實形','Section and true shape'),rev(u,'length','距離','Distances'),rev(u,'angle','核對角度','Check angle')));}};
  const crossPlane={title:b('兩平面交角與最大斜度','Dihedral angle and steepest slope'),initial:start,orbit,act:baseAction,
    render(s,u){const a=rad(s.angle),run=5*Math.cos(a),rise=5*Math.sin(a),points={B:[-5,0,0],C:[5,0,0],H:[0,0,0],A:[0,0,5],T:[0,rise,run],P:[s.offset,rise,run],_L:[-5,rise,run],_R:[5,rise,run],_F:[5,0,5],_G:[-5,0,5]};
      const seg=[['B','C',C.ink],['B','_L',C.purple],['C','_R',C.purple],['_L','_R',C.purple]],face=[{ps:['B','C','_F','_G'],color:C.teal},{ps:['B','C','_R','_L'],color:C.purple}],rights=[];
      if(u.visible('section')){seg.push(['H','A',C.teal],['H','T',C.purple],['H','P',C.orange]);rights.push(['H','C','A'],['H','C','T']);}
      let fig=scene(s,u,points,seg,face,rights,[]);
      if(u.visible('angle'))fig+=T.ev(u,'angle','以垂直交線 BC 的 HA 和 HT 量得兩平面交角 '+n(Math.min(s.angle,180-s.angle))+'°。','HA and HT are perpendicular to the common line BC; the angle between the planes is '+n(Math.min(s.angle,180-s.angle))+'°.');
      if(u.visible('slope'))fig+=T.form(u,'slope','∠(HP, floor) ≈ '+n(deg(Math.atan2(rise,Math.hypot(s.offset,run))))+'°');
      return G.workspace(fig,note(u,'沿斜面等高線移動 P，哪一條上坡路最陡？','Move P along a contour on the incline. Which route up is steepest?')+u.range('angle',b('傾角','Inclination'),s.angle,5,90,1)+u.range('offset',b('沿等高線移動 P','Move P along the contour'),s.offset,-4,4,.1)+cameras(u)+row(rev(u,'section','垂直於交線的剖面','Normal section'),rev(u,'angle','平面交角','Plane angle'),rev(u,'slope','HP 的斜度','Slope of HP')));}};
  function proof(second){const reasons=second?[b('TA 垂直平面，且 K、D 同在 BC','TA is normal and K,D lie on BC'),b('以兩個直角三角形相減平方關係','Subtract the squared-distance identities'),b('用畢氏定理或其逆定理判定直角','Apply Pythagoras or its converse')]:[b('兩條相交線的方向彼此獨立','Two intersecting directions are independent'),b('平面內方向為兩者的線性組合','Plane directions are combinations of those two'),b('對兩方向的垂直性推出對整個平面的垂直性','Perpendicularity to both extends to the plane')];
    return {title:second?b('三垂線定理','Three perpendiculars'):b('何時一線垂直於平面？','When is a line normal to a plane?'),initial:()=>({...start(),angle:60,h:5}),orbit,act:baseAction,
    render(s,u){let points,segments,faces,rights=[],values,check;
      if(second){points={A:[0,0,0],T:[0,s.h,0],B:[-5,0,4],C:[5,0,4],D:[s.offset,0,4],K:[s.offset===3?-3:3,0,4]};segments=[['B','C',C.teal],['A','T',C.orange],['A','D',C.teal],['T','D',C.blue]];faces=[{ps:['A','B','C'],color:C.teal}];rights.push(['A','T','D']);if(u.visible('witness'))segments.push(['A','K',C.purple],['T','K',C.purple],['D','K',C.purple]);if(u.visible('checks')&&s.offset===0)rights.push(['D','A','C'],['D','T','C']);
        values='AD² = '+n(length(points.A,points.D)**2)+'　TD² = '+n(length(points.T,points.D)**2)+'　TA² = '+n(s.h*s.h);
        check=s.offset===0?b('AD 與 TD 均垂直 BC。','AD and TD are both perpendicular to BC.'):b('D 偏離垂足，AD 和 TD 均不垂直 BC。','D is away from the foot; neither AD nor TD is perpendicular to BC.');
      }else{const az=rad(s.angle);points={B:[0,0,0],C:[5,0,0],D:[5*Math.cos(az),0,5*Math.sin(az)],A:[0,s.h,s.tilt],_E:[-4,0,5],_F:[4,0,5],_G:[4,0,-4],_H:[-4,0,-4]};
        segments=[['B','C',C.teal],['B','D',C.purple],['B','A',C.blue]];faces=[{ps:['_E','_F','_G','_H'],color:C.teal}];if(u.visible('checks')){rights.push(['B','A','C']);if(Math.abs(s.tilt*Math.sin(az))<1e-9)rights.push(['B','A','D']);}
        values='AB · BC = 0　 AB · BD = '+n(dot(diff(points.A,points.B),diff(points.D,points.B)));
        check=Math.abs(Math.sin(az))<1e-8?b('兩個方向相依，即使兩個直角均成立，這些條件也不足以判定。','The two directions coincide. The two right-angle checks alone are insufficient.'):s.tilt===0?b('兩個獨立方向均與 AB 垂直，可推出 AB 垂直平面。','AB is perpendicular to both independent directions, hence to the plane.'):b('只與 BC 垂直不足夠；第二方向未通過。','Perpendicularity to BC alone is insufficient; the second test fails.');}
      let fig=scene(s,u,points,segments,faces,rights,[]);if(u.visible('checks'))fig+=T.ev(u,'checks',...check);if(u.visible('witness')){fig+=T.form(u,'witness',values);if(second)fig+=T.form(u,'pythagoras','TK² − TD² = AK² − AD² = '+n(length(points.A,points.K)**2-length(points.A,points.D)**2)+'　DK² = '+n(length(points.D,points.K)**2));}
      if(s.proof.length)fig+='<ol>'+s.proof.map(i=>'<li>'+u.escape(u.t(...reasons[+i]))+'</li>').join('')+'</ol>';
      if(u.visible('verify'))fig+=T.ev(u,'verify',s.proof.join('')==='012'?'論證的條件與推理次序完整。':'先列條件，再建立關係，最後推出結論。',s.proof.join('')==='012'?'The hypotheses and deductions are in order.':'Place hypotheses first, then the relation and deduction.');
      return G.workspace(fig,(second?u.range('offset',b('沿 BC 移動 D','Move D along BC'),s.offset,-4,4,.25):u.range('angle',b('兩個平面方向的夾角','Angle between base directions'),s.angle,0,180,5)+u.range('tilt',b('在平面上偏移 A','Horizontal offset of A'),s.tilt,-4,4,.25))+u.range('h',b('高度','Height'),s.h,1,8,.25)+cameras(u)+row(rev(u,'checks','核對垂直關係','Test perpendicularity'),rev(u,'witness','比較量度','Compare measures'))+note(u,'依次選取普遍成立的論證步驟。','Select the general proof steps in order.')+row(...[2,0,1].map(i=>u.button('reason',reasons[i],String(i))),u.button('clear',b('清除次序','Clear order')),rev(u,'verify','核對論證','Check proof')));}};}
  const paths=['29.1-plane-trigonometry','29.2-spatial-angle','29.3-spatial-applications','29.4-spatial-proofs'],titles=[b('進一步平面應用','Further two-dimensional applications'),b('立體三角學應用','Spatial trigonometry'),b('進一步立體應用','Further spatial applications'),b('立體幾何定理的證明','Proofs in three dimensions')];
  function practice(sec,r,l,variant=T.rnd(r,0,1)){const rand=(a,b)=>T.rnd(r,a,b),pick=a=>T.pick(r,a);let prompt,fields,answer,work,figure;
    if(sec===1&&variant){const e=pick([-4,-3,3,4]),n0=pick([-4,-3,3,4]),a=bearing(e,n0),revB=wrap(a+180);
      figure=u=>{const V=G.frame(155,112,14);return u.svg(G.arrow(V,[0,0],[0,5],C.teal)+G.label(V,[0,5],'N',C.teal,14,[0,-7])+G.line(V,[0,0],[e,n0],C.blue,2)+G.label(V,[0,0],'A',C.ink,14,[-10,10])+G.label(V,[e,n0],'T',C.ink,14,[9,-6]),b('方位平面圖','Bearing plan'),310,200);};
      prompt=b('從 A 到 T 的東、北位移分別為 '+e+'、'+n0+' km。'+(l===0?'求 A 到 T 的方位角。':'求 T 回望 A 的方位角。')+'取最接近整度。','East/north components from A to T are '+e+' and '+n0+' km. Find the bearing '+(l===0?'from A to T':'from T back to A')+' to the nearest degree.');fields=[b('方位角（°）','Bearing (°)')];answer=[Math.round(l===0?a:revB)%360];work=b('方位角從正北順時針；反方位相差 180°。','Measure clockwise from north; reverse bearings differ by 180°.');
    }else if(sec===1){const run=rand(3,10),rise=rand(1,8),eye=rand(1,3);figure=u=>{const V=G.frame(28,143,12);return u.svg(G.line(V,[0,0],[run,0],C.teal)+G.line(V,[0,0],[0,eye],C.blue)+G.line(V,[run,0],[run,eye+rise],C.blue)+G.line(V,[0,eye],[run,eye+rise],C.orange)+G.line(V,[0,eye],[run,eye],C.muted,1,'4 4'),b('目標與觀測者側面圖','Observer and target elevation'),250,162);};prompt=b('眼高 '+eye+' m，目標高 '+(eye+rise)+' m，水平距離 '+run+' m。求'+(l===0?'垂直高度差（m）。':'仰角（度，取一位小數）。'),'Eye height '+eye+' m, target height '+(eye+rise)+' m and horizontal run '+run+' m. Find '+(l===0?'the vertical rise (m).':'the elevation in degrees to one decimal.'));fields=[l===0?b('高度差','Rise'):b('仰角','Elevation')];answer=[l===0?rise:Number(deg(Math.atan2(rise,run)).toFixed(1))];work=b('先減去眼高，再比較垂直差與水平距離。','Subtract eye height, then compare vertical rise with horizontal run.');
    }else if(sec===3){const m=rand(1,4),x=3*m,z=4*m,h=pick([5,8,12])*m,v=roomValues({x,z,h});figure=u=>{const scale=7/m,at=p=>coord(J.project(p,camera(),100,133,scale)),ps={O:[0,0,0],A:[x,0,0],H:[x,0,z],T:[x,h,z]};let svg='';for(const [a,b,col] of [['O','A',C.teal],['A','H',C.teal],['H','T',C.orange],['O','T',C.blue]])svg+=G.line(screen,at(ps[a]),at(ps[b]),col);svg+=J.rightAngle(ps.H,ps.T,ps.A,camera(),100,133,scale,.4*m,C.orange);for(const [k,p] of Object.entries(ps))svg+=G.label(screen,at(p),k,C.ink,14,[7,-7]);return u.svg(svg,b('房間中的視線','Sight line in a room'),260,175);};prompt=b('從 O 到垂足 H，向東 '+x+' m，再向北 '+z+' m。T 在 H 正上方 '+h+' m。求'+(l===0?'OH。':l===1?'OT 至一位小數。':'從 O 望 T 的仰角至一位小數。'),'H is '+x+' m east and '+z+' m north of O. T is '+h+' m directly above H. Find '+(l===0?'OH.':l===1?'OT to one decimal.':'the elevation from O to one decimal.'));fields=[l===2?b('角度（°）','Angle (°)'):b('距離（m）','Distance (m)')];answer=[l===0?v.run:Number((l===1?v.slant:v.elev).toFixed(1))];work=b('先求水平投影，再用垂直剖面。','Find the ground projection, then use the vertical section.');
    }else{const h=rand(2,8),d=rand(1,5),k=rand(1,5),degenerate=!!variant;
      if(l===0){prompt=b('AB 與平面上兩條'+(degenerate?'重合':'相交且方向不同')+'的直線垂直，AB 是否必垂直該平面？是填 1，否填 0。','AB is perpendicular to two '+(degenerate?'coincident':'distinct intersecting')+' lines in a plane. Is AB necessarily normal to the plane? Enter 1 or 0.');fields=[b('判斷','Decision')];answer=[Number(!degenerate)];}
      else{prompt=b('TA 垂直平面，TA='+h+'，AD='+d+'，AD 垂直 DK，DK='+k+'。求'+(l===1?' TD²。':' TK² − TD²。'),'TA is normal to the plane, TA='+h+', AD='+d+', AD is perpendicular to DK, and DK='+k+'. Find '+(l===1?'TD².':'TK² − TD².'));fields=[l===1?['TD²','TD²']:['TK² − TD²','TK² − TD²']];answer=[l===1?h*h+d*d:k*k];}
      work=b('平面垂線需要兩個獨立方向；用畢氏定理比較同一高度的平方距離。','A plane normal needs two independent directions. Compare squared distances with the common height.');}
    return {prompt,fields,figure,answer:answer.map(String),hint:work,solution:b(work[0]+' 答案 '+answer.join(', ')+'。',work[1]+' Answer '+answer.join(', ')+'.'),grade:v=>v.length===1&&T.q(v[0])&&Math.abs(T.val(v[0])-answer[0])<1e-8};}
  const chapter=root.FormLabs.s5[29],original=chapter.sections[0],mods=[[planar(false),planar(true)],[],[room],[proof(false),proof(true)]];
  const sections=titles.map((title,i)=>i===1?{...original,modules:[...original.modules,crossPlane]}:{number:i+1,path:paths[i],title,modules:mods[i],practiceText:T.fmt,generate:(r,l)=>practice(i+1,r,l)});
  root.FormLabs.s5[29]={...chapter,review:true,sections,chapterMock:(r=Math.random)=>[[1,0],[2,1],[3,1],[4,0],[1,2],[3,2]].map(([k,l])=>({source:'upper',info:{section:'29.'+k,topic:titles[k-1]},q:sections[k-1].generate(r,l)}))};
  if(typeof module!=='undefined')module.exports={bearing,triangulate,roomValues,practice};
})(globalThis);
