(function(root){
  const G=root.S1Planar, C=G.colors;
  const range=(u,key,text,s,lo,hi)=>u.range(key,text,s[key],lo,hi);
  const select=(u,key,text,s,opts)=>u.select(key,text,s[key],opts);
  const state=(s,key,v)=>({...s,[key]:Number(v)});
  const os=(lo,hi)=>G.clamp(lo,-hi,hi);
  const shift=(pts,d)=>pts.map(p=>G.add(p,d));
  const view=G.frame(320,184,24);
  const stage=(u,html)=>u.math(html);
  const reveal=(u,key,zh,en,hideZh,hideEn)=>u.reveal(key,[zh,en],[hideZh,hideEn]);
  const display=n=>G.number(G.round(n,2));
  const units=n=>n+(n===1?' unit':' units');
  const grid=()=>G.grid(view,-11,11,-6,6);
  const directions={horizontal:['水平','Horizontal'],vertical:['垂直','Vertical']};
  const coordNames={I:['第一象限','Quadrant I'],II:['第二象限','Quadrant II'],III:['第三象限','Quadrant III'],IV:['第四象限','Quadrant IV'],
    x:['x 軸','x-axis'],y:['y 軸','y-axis'],O:['原點','Origin']};
  function quadrant([x,y]){
    if(!x&&!y)return 'O';
    if(!x)return 'y';
    if(!y)return 'x';
    return y>0?x>0?'I':'II':x<0?'III':'IV';
  }
  function positionText(u,p){return u.text(coordNames[quadrant(p)]);}
  const snap=(xy,scale=view, x=8,y=5)=>scale.world(xy).map((n,i)=>os(Math.round(n),i?y:x));
  const enabled = (value,s)=>value==='toggle'?!s:Boolean(Number(value));
  const pairInput=(s,u)=>{
    return range(u,'x',['x 坐標','x-coordinate'],s,-8,8)+range(u,'y',['y 坐標','y-coordinate'],s,-5,5)+
      '<label>'+u.t('輸入 A 的坐標 (x, y)','Enter A as (x, y)')+`<input data-lab-control="coords" class="math-input" value="${G.pair([s.x,s.y])}"></label>`;
  };
  const pointWorkspace={
    title:['坐標與象限','Point and quadrant'],
    initial:()=>({x:3,y:-2,b:[-4,-2],c:[-2,3],connect:false}),
    render(s,u){
      const p=[s.x,s.y];
      const guides=u.visible('projection')?'<g data-coordinate-guides>'+G.line(view,[s.x,0],p,C.purple,1.8,'5 5')+
        G.line(view,[0,s.y],p,C.teal,1.8,'5 5')+'</g>':'';
      const plotted=s.connect?G.poly(view,[p,s.b,s.c],C.blue,C.blue,.09)+
        G.mark(view,s.b,'b',C.blue,'B')+G.mark(view,s.c,'c',C.blue,'C')+
        G.label(view,s.b,'B',C.blue,17,[-12,12])+G.label(view,s.c,'C',C.blue,17,[-12,-13]):'';
      const picture=u.svg(grid()+guides+plotted+G.mark(view,p,'a',C.teal,'A')+G.label(view,p,'A',C.teal,18,[13,-14]),
        u.t('拖動點 A 或連接各點','Drag A or plot and join the vertices'));
      return G.workspace(picture+(u.visible('position')?'<div data-coordinate-result>'+stage(u,`<i>A</i> ${G.pair(p)}`)+
        '<p>'+u.t('位置','Position')+' · '+positionText(u,p)+'</p></div>':''),
        '<p>'+u.t('拖動 A，先由圖上讀出坐標並判斷所在位置。','Drag A, then read its coordinates and locate it on the grid.')+'</p>'+
        G.actions(u.button('connect',['連接三點','Join three points'],'toggle',s.connect)+
          reveal(u,'projection','顯示投影線','Show projection lines','隱藏投影線','Hide projection lines')+
          reveal(u,'position','顯示坐標及位置','Show coordinates and position','隱藏坐標及位置','Hide coordinates and position')+
          reveal(u,'precise','精確設定坐標','Set coordinates precisely','收起坐標設定','Collapse coordinate controls'))+
        (u.visible('precise')?pairInput(s,u):''));
    },
    act(s,key,v){
      if(key==='connect')return {...s,connect:enabled(v,s.connect)};
      if(key==='coords'){
        const match=/^\(?\s*([+-]?\d+)\s*[,，]\s*([+-]?\d+)\s*\)?$/.exec(G.normalize(v));
        return match?{...s,x:os(+match[1],8),y:os(+match[2],5)}:s;
      }
      return key==='x'||key==='y'?state(s,key,v):s;
    },
    move(s,key,xy){
      const p=snap(xy);
      if(key==='a')return {...s,x:p[0],y:p[1]};
      return ['b','c'].includes(key)?{...s,[key]:p}:s;
    }
  };
  function intersectShape({x,y,slope}){
    return {I:[x,y],A:[x-4,y],B:[x+4,y],C:[x-3,y-3*slope],D:[x+3,y+3*slope]};
  }
  function intersectionBody(shape,withPoint=false){
    const {I,A,B,C:c,D}=shape,labels=[[A,'A',[-10,-16]],[B,'B',[10,-16]],[c,'C',[-11,14]],[D,'D',[10,14]]];
    return grid()+G.line(view,A,B,C.blue,3)+G.line(view,c,D,C.teal,3)+
      labels.map(([p,l,d])=>G.point(view,p,C.ink)+G.label(view,p,l,C.ink,18,d)).join('')+
      (withPoint?G.mark(view,I,'cross',C.orange,'Intersection')+G.label(view,I,'P',C.orange,18,[13,-14]):'');
  }
  const intersectWorkspace={
    title:['連接線段與交點','Intersecting segments'],
    initial:()=>({x:1,y:1,slope:1}),
    render(s,u){
      const show=u.visible('coordinates')?stage(u,`<i>P</i> ${G.pair([s.x,s.y])}`):'<p>'+u.t('先讀水平坐標，再讀垂直坐標。','Read the horizontal coordinate first, then the vertical coordinate.')+'</p>';
      return G.workspace(u.svg(intersectionBody(intersectShape(s),true),u.t('移動交點 P','Move the intersection P'))+show,
        select(u,'slope',['斜線方向','Slant direction'],s,[[1,['向右上','Up to the right']],[-1,['向右下','Down to the right']]])+
        G.actions(reveal(u,'coordinates','顯示交點坐標','Show intersection coordinates','隱藏交點坐標','Hide intersection coordinates')+
          reveal(u,'precise','精確設定交點','Set the intersection precisely','收起交點設定','Collapse intersection controls'))+
        (u.visible('precise')?range(u,'x',['交點 x 坐標','Intersection x-coordinate'],s,-4,4)+
          range(u,'y',['交點 y 坐標','Intersection y-coordinate'],s,-3,3):''));
    },
    act(s,key,v){return ['x','y','slope'].includes(key)?state(s,key,v):s;},
    move(s,key,xy){const [x,y]=snap(xy,view,4,3);return key==='cross'?{...s,x,y}:s;}
  };
  function distancePoints(s){return s.mode==='horizontal'?[[s.a,s.fixed],[s.b,s.fixed]]:[[s.fixed,s.a],[s.fixed,s.b]];}
  function figureDistance(s,interactive,moveB=true){
    const [a,b]=distancePoints(s),vertical=s.mode==='vertical';
    const body=grid()+G.line(view,a,b,C.teal,4)+
      [a,b].map((p,i)=>{
        const label=i?'B':'A';
        return (interactive&&(!i||moveB)?G.mark(view,p,i?'b':'a',i?C.blue:C.teal,label):G.point(view,p,i?C.blue:C.teal))+
          G.label(view,p,label+G.pair(p),C.ink,17,vertical?(i?[56,0]:[-56,0]):(i?[0,23]:[0,-21]));
      }).join('');
    return interactive?body:G.svg(body,'Horizontal or vertical segment');
  }
  const distanceWorkspace={
    title:['比較同一行或同一列','Compare a common row or column'],
    initial:()=>({mode:'horizontal',a:-4,b:3,fixed:2}),
    render(s,u){
      const fixed=s.mode==='horizontal'?['共同 y 坐標','Common y-coordinate']:['共同 x 坐標','Common x-coordinate'];
      const v=s.mode==='horizontal'?'x':'y';
      const result=u.visible('length')?stage(u,`<i>AB</i> = |${G.number(s.b)} − (${G.number(s.a)})| = ${Math.abs(s.b-s.a)}`):'';
      return G.workspace(u.svg(figureDistance(s,true),u.t('拖動 A 或 B 量度距離','Drag A or B to measure the distance'))+result,
        '<p>'+u.t('先沿 '+v+' 方向數格。','First count cells along '+v+'.')+'</p>'+
        select(u,'mode',['線段方向','Segment direction'],s,Object.entries(directions))+
        range(u,'a',['A 的可變坐標','Variable coordinate of A'],s,-5,5)+range(u,'b',['B 的可變坐標','Variable coordinate of B'],s,-5,5)+
        range(u,'fixed',fixed,s,-4,4)+G.actions(reveal(u,'length','顯示長度','Show length','隱藏長度','Hide length')));
    },
    act(s,key,v){return key==='mode'&&v in directions?{...s,mode:v}:['a','b','fixed'].includes(key)?state(s,key,v):s;},
    move(s,key,xy){const [x,y]=snap(xy,view,5,5);return key==='a'||key==='b'?{...s,[key]:s.mode==='horizontal'?x:y}:s;}
  };
  const inverseDistance={
    title:['從距離反求坐標','Recover a coordinate'],
    initial:()=>({mode:'horizontal',a:-1,b:3,fixed:2,side:-1}),
    render(s,u){
      const desired={...s,b:s.a+s.side*s.b};
      const along=s.mode==='horizontal'?(s.side<0?u.t('左方','left'):u.t('右方','right')):(s.side<0?u.t('下方','below'):u.t('上方','above'));
      const [a,b]=distancePoints(desired);
      const given=grid()+G.mark(view,a,'a',C.teal,'A')+G.label(view,a,'A '+G.pair(a),C.teal,19,[16,-20]);
      const target=u.visible('target')?'<g data-coordinate-target>'+G.line(view,a,b,C.blue,3)+G.point(view,b,C.blue)+
        G.label(view,b,'B',C.blue,19,[13,17])+'</g>':'';
      const picture=u.svg(given+target,u.t('按指定方向尋找 B','Locate B in the specified direction'));
      return G.workspace(picture+(u.visible('coordinates')?'<div data-coordinate-result>'+stage(u,`<i>B</i> ${G.pair(b)}`)+'</div>':''),
        '<p>'+u.t('由 A 向'+along+'移動 '+s.b+' 格。','Move '+s.b+' cells '+along+' from A.')+'</p>'+
        select(u,'mode',['線段方向','Segment direction'],s,Object.entries(directions))+
        select(u,'side',['移動方向','Direction'],s,[[-1,['左／下','Left / down']],[1,['右／上','Right / up']]])+
        range(u,'b',['距離','Distance'],s,1,4)+G.actions(reveal(u,'target','標示 B 點','Mark point B','隱藏 B 點','Hide point B')+
          reveal(u,'coordinates','顯示 B 的坐標','Show the coordinates of B','隱藏 B 的坐標','Hide the coordinates of B')));
    },
    act(s,key,v){return key==='mode'&&v in directions?{...s,mode:v}:['side','b'].includes(key)?state(s,key,v):s;},
    move(s,key,xy){
      if(key!=='a')return s;
      const [x,y]=snap(xy,view,2,2);
      return {...s,a:s.mode==='horizontal'?x:y,fixed:s.mode==='horizontal'?y:x};
    }
  };
  const shapes={rectangle:['長方形','Rectangle'],triangle:['三角形','Triangle'],trapezium:['梯形','Trapezium'],L:['L 形','L-shape']};
  const areaInitial=()=>({kind:'triangle',b:7,h:5,a:4,skew:2,nw:2,nh:2,x:-4,y:-3});
  const boundedNotch=(s)=>({...s,nw:G.clamp(s.nw,1,s.b-1),nh:G.clamp(s.nh,1,s.h-1)});
  function areaShape(s){
    if(s.kind==='L')return shift([[0,0],[s.b,0],[s.b,s.h-s.nh],[s.b-s.nw,s.h-s.nh],[s.b-s.nw,s.h],[0,s.h]],[s.x,s.y]);
    return shift(root.PolygonMath.simple(s.kind,s.b,s.h,s.a,s.skew),[s.x,s.y]);
  }
  function areaValue(s){
    if(s.kind==='triangle')return s.b*s.h/2;
    if(s.kind==='trapezium')return (s.a+s.b)*s.h/2;
    if(s.kind==='L')return s.b*s.h-s.nw*s.nh;
    return s.b*s.h;
  }
  function areaSteps(s){
    if(s.kind==='triangle')return [`底 ${s.b}，垂直高 ${s.h}。面積 = ½ × ${s.b} × ${s.h} = ${areaValue(s)}。`,`Base ${s.b}, perpendicular height ${s.h}. Area = ½ × ${s.b} × ${s.h} = ${areaValue(s)}.`];
    if(s.kind==='trapezium')return [`兩條平行邊 ${s.a} 和 ${s.b}，垂直高 ${s.h}。面積 = ½ × (${s.a} + ${s.b}) × ${s.h} = ${areaValue(s)}。`,`Parallel sides ${s.a} and ${s.b}, perpendicular height ${s.h}. Area = ½ × (${s.a} + ${s.b}) × ${s.h} = ${areaValue(s)}.`];
    if(s.kind==='L')return [`大長方形減去右上角。面積 = ${s.b} × ${s.h} − ${s.nw} × ${s.nh} = ${areaValue(s)}。`,`Subtract the missing corner. Area = ${s.b} × ${s.h} − ${s.nw} × ${s.nh} = ${areaValue(s)}.`];
    return [`面積 = ${s.b} × ${s.h} = ${areaValue(s)}。`,`Area = ${s.b} × ${s.h} = ${areaValue(s)}.`];
  }
  function areaFormula(s){
    const bh=`${s.b} × ${s.h}`;
    if(s.kind==='L')return `${bh} − ${s.nw} × ${s.nh}`;
    if(s.kind==='triangle')return root.MathRenderer.fraction(1,2)+' × '+bh;
    if(s.kind==='trapezium')return root.MathRenderer.fraction(1,2)+` × (${s.a} + ${s.b}) × ${s.h}`;
    return bh;
  }
  function areaBody(s,interactive=false){
    const p=areaShape(s), centers=p.map(a=>G.mul(a,1/p.length)).reduce(G.add,[0,0]);
    let proofs='';
    if(s.parts&&s.kind==='L'){
      const box=root.PolygonMath.rect(s.x+s.b-s.nw,s.y+s.h-s.nh,s.nw,s.nh);
      proofs=G.poly(view,box,C.orange,C.orange,.13,'6 4')+
        G.line(view,[s.x,s.y+s.h-s.nh],p[3],C.purple,2,'5 4');
    }else if(s.parts){
      const a=p.at(-1),foot=[a[0],s.y];
      const inside=foot[0]<=p[1][0];
      proofs=G.line(view,a,foot,C.purple,2.4,'5 4')+G.right(view,foot,inside?0:90,.38);
      if(a[0]<s.x||!inside)proofs+=G.line(view,a[0]<s.x?p[0]:p[1],foot,C.muted,1.6,'5 5');
    }
    let handles=[];
    if(interactive){
      handles=[[p[1],'width'],[p.at(-1),'height']];
      if(s.kind==='L')handles.push([p[3],'notch']);
      if(s.kind==='trapezium')handles.push([p[2],'top']);
    }
    return grid()+G.poly(view,p,C.teal,C.teal,.18)+(proofs?'<g data-coordinate-guides>'+proofs+'</g>':'')+p.map((a,i)=>{
      const label=String.fromCharCode(65+i), to=G.direction(G.bearing(G.sub(a,centers)));
      const used=handles.find(([v])=>v===a);
      return (used?G.mark(view,a,used[1],C.teal,label):G.point(view,a,C.teal))+
        G.label(view,a,label+G.pair(a),C.ink,15,[24*to[0],-23*to[1]]);
    }).join('');
  }
  const areaWorkspace={
    title:['從坐標找底和垂直高','Find base and perpendicular height'],
    initial:areaInitial,
    render(s,u){
      const parts=u.visible('parts');
      const insight=parts&&s.kind==='L'?'<p>'+u.t('從外框長方形扣除右上缺角。','Subtract the missing corner from the outer rectangle.')+'</p>':'';
      const info=insight+(u.visible('area')?'<div data-coordinate-result>'+stage(u,`<i>A</i> = ${areaFormula(s)} = ${display(areaValue(s))} <span>${u.t('平方單位','square units')}</span>`)+'</div>':'');
      return G.workspace(u.svg(areaBody({...s,parts},true),u.t('拖動頂點或改變坐標比較多邊形面積','Drag a vertex or change coordinates to compare polygon areas'))+info,
        select(u,'kind',['圖形','Shape'],s,Object.entries(shapes))+
        range(u,'b',['底邊長','Base length'],s,3,8)+range(u,'h',['垂直高','Perpendicular height'],s,2,8)+
        (s.kind==='trapezium'?range(u,'a',['上底長','Top base length'],s,1,7):'')+
        (['triangle','trapezium'].includes(s.kind)?range(u,'skew',['上方頂點水平位置','Horizontal position of the top'],s,-2,s.kind==='triangle'?8:2):'')+
        (s.kind==='L'?range(u,'nw',['缺角闊','Cut width'],s,1,s.b-1)+range(u,'nh',['缺角高','Cut height'],s,1,s.h-1):'')+
        range(u,'x',['整體水平平移','Horizontal displacement'],s,-5,-2)+
        G.actions((s.kind==='L'?reveal(u,'parts','顯示切割與填補','Show division and completion','隱藏切割與填補','Hide division and completion'):
          reveal(u,'parts','顯示垂直高','Show perpendicular height','隱藏垂直高','Hide perpendicular height'))+
          reveal(u,'area','顯示面積','Show area','隱藏面積','Hide area')));
    },
    act(s,key,v){
      if(key==='kind'&&v in shapes)return boundedNotch({...s,kind:v,skew:v==='trapezium'?os(s.skew,2):s.skew});
      return ['b','h','skew','a','nw','nh','x'].includes(key)?boundedNotch(state(s,key,v)):s;
    },
    move(s,key,xy){
      const [x,y]=snap(xy,view,10,6);
      if(key==='width')return boundedNotch({...s,b:G.clamp(x-s.x,3,8)});
      if(key==='top')return {...s,a:G.clamp(x-s.x-s.skew,1,7),h:G.clamp(y-s.y,2,8)};
      if(key==='notch')return boundedNotch({...s,nw:s.x+s.b-x,nh:s.y+s.h-y});
      if(key==='height')return boundedNotch({...s,h:G.clamp(y-s.y,2,8),skew:['triangle','trapezium'].includes(s.kind)?G.clamp(x-s.x,-2,s.kind==='triangle'?8:2):s.skew});
      return s;
    }
  };
  const transformView=G.frame(320,184,19);
  const transformKinds={translation:['平移','Translation'],reflection:['反射','Reflection'],rotation:['旋轉','Rotation']};
  function transformed(p,s){
    if(s.kind==='translation')return G.add(p,[s.dx,s.dy]);
    if(s.kind==='reflection')return s.axis==='vertical'?[2*s.offset-p[0],p[1]]:[p[0],2*s.offset-p[1]];
    return G.rotate(p,s.clockwise?-s.angle:s.angle);
  }
  function formattedPoint(p){return G.pair(p.map(n=>G.round(n,2)));}
  function transformBody(s,interactive=false,includeImage=true,showGuides=includeImage){
    const f=transformView,a=[s.x,s.y],polygon=[a,G.add(a,[1,-1]),G.add(a,[2,.5])],
      points=s.figure?polygon:[a],img=points.map(p=>transformed(p,s)),ga=img[0];
    let givens='',guides='',angleHandle='';
    if(s.kind==='reflection'){
      const v=s.axis==='vertical', at=v?[s.offset,6]:[6,s.offset];
      givens=(v?G.line(f,[s.offset,-8],[s.offset,8],C.purple,2.4,'6 5'):G.line(f,[-10,s.offset],[10,s.offset],C.purple,2.4,'6 5'))+
        (interactive?G.mark(f,at,'axis',C.purple,'Mirror axis'): '');
      if(showGuides)guides=G.line(f,a,ga,C.muted,1.7,'4 4');
    }
    if(showGuides&&s.kind==='translation')guides=G.arrow(f,a,ga,C.purple,2.4);
    if(s.kind==='rotation'&&(includeImage||showGuides)){
      const theta=G.bearing(a),distance=G.norm(a),controller=G.at([0,0],s.clockwise?theta-s.angle:theta+s.angle,distance+1.1);
      if(showGuides)guides=G.line(f,[0,0],a,C.muted,1.5,'4 3')+G.line(f,[0,0],ga,C.muted,1.5,'4 3')+
        G.arc(f,[0,0],s.clockwise?theta-s.angle:theta,s.angle,Math.max(.65,distance*.58),C.purple,2.4);
      if(interactive)angleHandle=G.mark(f,controller,'angle',C.purple,'Rotation handle',6);
    }
    const draw=(ps,color,prime)=>ps.map((p,i)=>{
      const key=String.fromCharCode(65+i)+(prime?'′':'');
      const vertex=interactive&&i===0&&(!prime||s.kind==='translation')?G.mark(f,p,prime?'image':'original',color,key):G.point(f,p,color);
      return vertex+G.label(f,p,key,color,19,prime?[13,12]:[-13,-12]);
    }).join('');
    const image=includeImage?'<g data-coordinate-image>'+(s.figure?G.poly(f,img,C.blue,C.blue,.14):'')+draw(img,C.blue,true)+'</g>':'';
    return G.grid(f,-12,12,-8,8)+givens+(guides?'<g data-coordinate-guides>'+guides+'</g>':'')+
      (s.figure?G.poly(f,points,C.teal,C.teal,.12):'')+draw(points,C.teal,false)+image+angleHandle;
  }
  const transformWorkspace={
    title:['原像與影像','Object and image'],
    initial:()=>({kind:'translation',x:-3,y:2,dx:4,dy:-2,axis:'vertical',offset:0,angle:90,clockwise:false,figure:true}),
    render(s,u){
      const a=[s.x,s.y],b=transformed(a,s);
      const law=s.kind==='translation'?u.t('每個點向同一方向移動相同距離。','Every point moves the same horizontal and vertical amount.'):
        s.kind==='reflection'?u.t('連接原像和影像的線段垂直於反射軸，反射軸平分它。','The mirror line is the perpendicular bisector of the segment joining the object and image.'):
        u.t('原像點和影像點到原點的距離相同。','The object point and its image are the same distance from the origin.');
      const image=u.visible('image-'+s.kind),guides=u.visible('guides-'+s.kind),coordinates=u.visible('coordinates-'+s.kind);
      const formula=stage(u,`<i>A</i> ${G.pair(a)}`)+(coordinates?'<div data-coordinate-result>'+stage(u,`<i>A</i>′ ${formattedPoint(b)}`)+'</div>':'');
      const property=u.visible('property-'+s.kind)?'<p data-coordinate-property>'+law+'</p>':'';
      return G.workspace(u.svg(transformBody(s,true,image,guides),u.t('在坐標平面上操作原像和變換','Manipulate the object and transformation on the coordinate plane'),640,360,'group')+formula+property,
        '<p>'+u.t('先看原像，設定變換並預測影像。','Inspect the object, set the transformation and predict the image.')+'</p>'+
        select(u,'kind',['變換方式','Transformation'],s,Object.entries(transformKinds))+
        (s.kind==='translation'?range(u,'dx',['水平位移','Horizontal displacement'],s,-4,4)+range(u,'dy',['垂直位移','Vertical displacement'],s,-4,4):
        s.kind==='reflection'?select(u,'axis',['反射軸方向','Mirror-line direction'],s,Object.entries(directions))+
          range(u,'offset',['反射軸坐標','Axis coordinate'],s,-2,2):
        range(u,'angle',['旋轉角度（度）','Rotation angle (degrees)'],s,0,360)+
          G.actions(u.button('clockwise',['順時針','Clockwise'],'toggle',s.clockwise)+
          [0,90,180,270,360].map(deg=>u.button('angle',deg+'°',deg,s.angle===deg)).join('')))+
        G.actions(u.button('figure',s.figure?['只保留一點','Use a single point']:['顯示三角形','Show triangle'],'toggle',s.figure)+
          reveal(u,'image-'+s.kind,'顯示影像','Show image','隱藏影像','Hide image')+
          reveal(u,'guides-'+s.kind,'顯示變換輔助線','Show transformation guides','隱藏變換輔助線','Hide transformation guides')+
          reveal(u,'coordinates-'+s.kind,'顯示影像坐標','Show image coordinates','隱藏影像坐標','Hide image coordinates')+
          reveal(u,'property-'+s.kind,'顯示變換性質','Show transformation property','隱藏變換性質','Hide transformation property')));
    },
    act(s,key,v){
      if(key==='kind'&&v in transformKinds||key==='axis'&&v in directions)return {...s,[key]:v};
      if(['clockwise','figure'].includes(key))return {...s,[key]:enabled(v,s[key])};
      return ['dx','dy','offset','angle'].includes(key)?state(s,key,v):s;
    },
    move(s,key,xy){
      const [x,y]=snap(xy,transformView,9,7);
      if(key==='original')return {...s,x:os(x,3),y:os(y,3)};
      if(key==='image'&&s.kind==='translation')return {...s,dx:os(x-s.x,4),dy:os(y-s.y,4)};
      if(key==='axis')return {...s,offset:os(s.axis==='vertical'?x:y,2)};
      if(key==='angle'){
        const diff=G.bearing(transformView.world(xy))-G.bearing([s.x,s.y]);
        return {...s,angle:Math.round(G.turn(s.clockwise?-diff:diff))};
      }
      return s;
    }
  };
  function genPoint(random,level=0){
    const int=(a,b)=>G.integer(random,a,b);
    const mode=[1,0,2][level], x=int(-5,5),y=int(-4,4),p=[x,y];
    if(mode===1){
      const key=quadrant(p),moves=[coordNames.I,coordNames.II,coordNames.III,coordNames.IV,coordNames.x,coordNames.y,coordNames.O];
      const body=grid()+G.point(view,p,C.teal)+G.label(view,p,'P',C.teal,19,[14,-14]);
      // The origin lies on both axes, so presenting either axis as a distractor is ambiguous.
      const opts=key==='O'?[...moves.slice(0,3),coordNames.O]:key==='x'||key==='y'?
        [coordNames.x,coordNames.y,coordNames.O,coordNames.I]:moves.slice(0,4);
      return {kind:'quadrant',p,prompt:[`點 P${G.pair(p)} 位於哪裡？`,`Where is P${G.pair(p)} located?`],options:opts,figure:G.svg(body,'Coordinate plane with P'),answer:coordNames[key][1],
        grade:input=>(Array.isArray(input)?input:[input]).some(value=>coordNames[key].includes(String(value).trim())),
        solution:[`P 位於${coordNames[key][0]}。`,`P is on or in the ${coordNames[key][1]}.`]};
    }
    const s={x:os(x,4),y:os(y,3),slope:int(0,1)?1:-1};
    const target=mode===2?[s.x,s.y]:p;
    const body=mode===2?intersectionBody(intersectShape(s)):grid()+G.point(view,p,C.teal)+G.label(view,p,'P',C.teal,19,[14,-14]);
    return {kind:mode===2?'intersection':'point',p:target,prompt:mode===2?['寫出線段 AB 與 CD 的交點坐標。','Write the coordinates of the intersection of AB and CD.']:
      ['寫出點 P 的坐標。','Write the coordinates of P.'],figure:G.svg(body,'Coordinate plane'),answer:G.pair(target),grade:input=>G.gradePair(input,target),
      solution:[`先讀 x，後讀 y，得到 ${G.pair(target)}。`,`Read x first and then y to obtain ${G.pair(target)}.`]};
  }
  function genDistance(random,level=0){
    const int=(a,b)=>G.integer(random,a,b),mode=int(0,1)?'vertical':'horizontal';
    const s={mode,a:int(0,3),fixed:int(-3,3),b:int(4,5)};
    if(level<2){
      if(level===1){s.a=-int(1,5);s.b=int(1,5);}
      if(int(0,1))[s.a,s.b]=[s.b,s.a];
      const [a,b]=distancePoints(s),answer=Math.abs(s.b-s.a);
      return {kind:'distance',case:s,prompt:[`求線段 AB 的長度，A${G.pair(a)}，B${G.pair(b)}。`,`Find the length of AB, where A${G.pair(a)} and B${G.pair(b)}.`],
        figure:figureDistance(s,false),answer,grade:v=>G.gradeNumber(v,answer),
        solution:[`不變的坐標相同；另一個坐標的差的絕對值是 ${answer}。`,`The other coordinate changes by a magnitude of ${answer}.`]};
    }
    const amount=int(1,4), sign=int(0,1)?1:-1, a=distancePoints(s)[0],des=[...a];
    des[mode==='horizontal'?0:1]+=amount*sign;
    const dir=mode==='horizontal'?(sign<0?['左方','to the left of']:['右方','to the right of']):
      (sign<0?['下方','below']:['上方','above']);
    return {kind:'inverse-distance',p:a,mode,amount,sign,answer:G.pair(des),grade:v=>G.gradePair(v,des),
      prompt:[`B 在 A${G.pair(a)} 的${dir[0]} ${amount} 個單位，求 B 的坐標。`,`B is ${units(amount)} ${dir[1]} A${G.pair(a)}. Give the coordinates of B.`],
      figure:G.svg(grid()+G.point(view,a,C.teal)+G.label(view,a,'A',C.teal,19,[14,-14]),'Starting point A'),
      solution:[`只改變移動方向的坐標，得到 ${G.pair(des)}。`,`Change only the coordinate along the direction of travel to obtain ${G.pair(des)}.`]};
  }
  function genArea(random,level=0){
    const int=(a,b)=>G.integer(random,a,b),kind=level===2?'L':level===1?(int(0,1)?'triangle':'trapezium'):'rectangle';
    const s=boundedNotch({...areaInitial(),kind,b:int(3,8),h:int(2,7),a:int(1,6),skew:int(-1,2),nw:int(1,3),nh:int(1,3),x:int(-5,-3),y:int(-4,-2)});
    const answer=areaValue(s);
    return {kind:'area',case:s,points:areaShape(s),prompt:['利用坐標差，求圖中多邊形的面積（平方單位）。','Use coordinate differences to find the polygon area in square units.'],
      figure:G.svg(areaBody(s),'Polygon on a coordinate plane'),answer,grade:v=>G.gradeNumber(v,answer),solution:areaSteps(s)};
  }
  function genTransform(random,level=0){
    const int=(a,b)=>G.integer(random,a,b),kind=level===2?'translation':Object.keys(transformKinds)[int(0,2)], x=int(-4,3), y=int(-4,4);
    const s={...transformWorkspace.initial(),kind,x,y,dx:int(-3,4),dy:int(-4,3),axis:int(0,1)?'horizontal':'vertical',offset:int(-2,2),angle:90*int(1,3),clockwise:!!int(0,1),figure:false};
    if(level===0){
      if(int(0,1))s.dx=0;
      else s.dy=0;
      s.offset=0;
      s.angle=180;
    }
    if(level===2){
      s.dx=(int(0,1)?1:-1)*int(1,4);
      s.dy=(int(0,1)?1:-1)*int(1,4);
    }
    const p=[x,y],target=transformed(p,s), axis=s.axis==='vertical'?'x':'y';
    let instruction;
    if(kind==='translation'){
      const dx=s.dx<0?['左','left']:['右','right'],dy=s.dy<0?['下','down']:['上','up'];
      const parts=[s.dx?[Math.abs(s.dx)+' 格向'+dx[0],units(Math.abs(s.dx))+' '+dx[1]]:null,
        s.dy?[Math.abs(s.dy)+' 格向'+dy[0],units(Math.abs(s.dy))+' '+dy[1]]:null].filter(Boolean);
      instruction=parts.length?['平移 '+parts.map(p=>p[0]).join(' 及 '),'Translate '+parts.map(p=>p[1]).join(' and ')]:['平移 0 格','Translate by zero units'];
    }else if(kind==='reflection'){
      const ref=s.offset===0?(axis==='x'?'y-axis':'x-axis'):`${axis} = ${G.number(s.offset)}`;
      instruction=[`以 ${s.offset===0?(axis==='x'?'y 軸':'x 軸'):ref} 為反射軸`,`Reflect about the ${s.offset===0?ref:'line '+ref}`];
    }else{
      instruction=[`繞原點${s.clockwise?'順時針':'逆時針'}旋轉 ${s.angle}°`,`Rotate ${s.angle}° ${s.clockwise?'clockwise':'anticlockwise'} about the origin`];
    }
    if(level===2){
      const f=transformView,body=G.grid(f,-12,12,-8,8)+G.point(f,target,C.blue)+G.label(f,target,'A′',C.blue,19,[13,12]);
      return {kind:'inverse-translation',case:s,p:target,answer:G.pair(p),grade:v=>G.gradePair(v,p),
        figure:G.svg(body,'Image of a translated point'),
        prompt:[`將點 A ${instruction[0]}，得到 A′${G.pair(target)}。求 A 的坐標。`,
          `${instruction[1]} to get A′${G.pair(target)}. What are the coordinates of A?`],
        solution:[`從 A′ 分別沿相反方向移動相同的格數，得到 A${G.pair(p)}。`,
          `Reverse each component of the translation from A′ to obtain A${G.pair(p)}.`]};
    }
    return {kind,case:s,p,answer:G.pair(target),grade:v=>G.gradePair(v,target),figure:G.svg(transformBody(s,false,false),'Original point on a coordinate plane'),
      prompt:[`將 A${G.pair(p)} ${instruction[0]}，求 A′ 的坐標。`,`${instruction[1]}: what are the coordinates of A′ for A${G.pair(p)}?`],
      solution:[`在圖上沿指定方向作${transformKinds[kind][0]}，得 A′${G.pair(target)}。`,`Apply the specified ${kind} on the coordinate plane to obtain A′${G.pair(target)}.`]};
  }
  const sections=[
    {path:'10.1-rectangular-coordinates',title:['直角坐標系','Rectangular Coordinate System'],modules:[pointWorkspace,intersectWorkspace],generate:genPoint},
    {path:'10.2-coordinate-distances',title:['直角坐標平面上的點之間的距離','Distances between Points on a Rectangular Coordinate Plane'],modules:[distanceWorkspace,inverseDistance],generate:genDistance},
    {path:'10.3-coordinate-areas',title:['直角坐標平面上多邊形的面積','Areas of Polygons on a Rectangular Coordinate Plane'],modules:[areaWorkspace],generate:genArea},
    {path:'10.4-coordinate-transformations',title:['直角坐標平面上點的變換','Transformation of Points on a Rectangular Coordinate Plane'],modules:[transformWorkspace],generate:genTransform}
  ];
  const chapter={sections,quadrant,distancePoints,areaShape,areaValue,transformed};
  root.S1Labs ||= {};
  root.S1Labs[10]=chapter;
  if(typeof module!=='undefined'&&module.exports)module.exports=chapter;
})(globalThis);
