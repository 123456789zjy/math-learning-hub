(function(root){
  'use strict';
  const G=root.S1Planar,N=root.SchoolNumbers,T=root.S3CoordinateTools,P=root.S3DistancePlot,C=G.colors,M=root.MathRenderer;
  const {add,sub,mul,dot,cross,norm,near}=G;
  const {row,note,ev,math,show,select}=P;
  const pair=(u,ids)=>ids.map(k=>[k,[k,k]]);
  const direction=(s,ij)=>sub(s[ij[1]],s[ij[0]]);
  const perpendicular=([x,y])=>[-y,x];
  const kinds={parallel:['兩條相異的平行線','Distinct parallel lines'],coincident:['兩條直線重合','Coincident lines'],perpendicular:['兩線垂直','Perpendicular lines'],other:['相交但不垂直','Intersecting at a non-right angle'],undefined:['兩個重合點未能確定直線','Coincident points do not determine a line']};
  function relation(a,b,c,d){
    const first=sub(b,a),second=sub(d,c);
    if(!norm(first)||!norm(second))return 'undefined';
    if(near(cross(first,second),0))return near(cross(sub(c,a),first),0)?'coincident':'parallel';
    return near(dot(first,second),0)?'perpendicular':'other';
  }
  function slopeText(d,u){
    if(!d[0])return d[1]?u.t('未定義','undefined'):u.t('端點重合','coincident points');
    const [n,k]=N.calc('÷',N.parse(String(d[1])),N.parse(String(d[0])));
    return k===1n?String(n):M.fraction(String(n),String(k));
  }
  function fullLine(v,a,b,col,dash=''){
    const cut=T.clipLine(a,b,v.bounds);
    return cut?G.line(v,cut[0],cut[1],col,2.4,dash):'';
  }
  function diagram(u,title,v,points,keys,content){
    return u.svg(P.grid(v)+content+P.pointMarks(v,Object.entries(points).map(([name,p])=>({
      name,p,drag:keys.includes(name)?name:undefined,color:['D','H'].includes(name)?C.orange:C.teal
    })),u),title,P.W,P.H,'group');
  }
  const points=(s,keys)=>Object.fromEntries([...keys].map(k=>[k,s[k]]).filter(([,v])=>v));
  function pointEdit(s,k,v,keys){
    if(k==='point')return keys.includes(v)?{...s,point:v,inputError:false}:s;
    if(k==='pair-input'&&keys.includes(s.point)){
      const value=P.editablePair(v);return value?{...s,[s.point]:value,inputError:false}:{...s,inputError:true};
    }
    if(!['coordX','coordY'].includes(k)||!Number.isFinite(+v)||!keys.includes(s.point))return s;
    const p=s[s.point].slice();p[k==='coordX'?0:1]=P.snap(+v);
    return {...s,[s.point]:p,inputError:false};
  }
  const initialLines=()=>({A:[-3,0],B:[1,2],C:[-2,-3],D:null,point:'C',rule:'free',multiple:1});
  function constrained(s){
    if(s.rule==='free'||!norm(sub(s.B,s.A)))return s;
    let d=sub(s.B,s.A);if(s.rule==='perpendicular')d=perpendicular(d);
    return {...s,D:add(s.C,mul(d,s.multiple)),point:s.point==='D'?'C':s.point};
  }
  function linesAct(s,k,v){
    if(k==='rule'&&['free','parallel','perpendicular'].includes(v))return constrained({...s,rule:v});
    if(k==='multiple'&&[-2,-1,-.5,.5,1,2].includes(+v))return constrained({...s,multiple:+v});
    if(k==='place'&&s.rule==='free'&&T.parsePair(v))return {...s,D:T.parsePair(v).map(n=>P.snap(n)),point:'D'};
    if(k==='trial')return {...s,rule:'free',D:add(s.C,[2,-1]),point:'D'};
    if(k==='preset'){
      if(v==='axes')return {...initialLines(),A:[-3,1],B:[1,1],C:[0,-2],D:[0,4]};
      if(v==='same')return {...initialLines(),C:[-1,1],D:[3,3]};
      if(v==='vertical')return {...initialLines(),A:[-3,0],B:[-3,5],C:[2,-3],D:[2,3]};
      if(v==='collapse')return {...s,B:s.A.slice(),rule:'free'};
    }
    const next=pointEdit(s,k,v,s.rule==='free'&&s.D?'ABCD':'ABC');
    return next===s?s:constrained(next);
  }
  function linesView(s){return P.fit(Object.values(points(s,'ABCD')));}
  const lines={
    title:['建構平行線與垂線','Construct parallel and perpendicular lines'],fragment:'build-lines',
    initial:initialLines,act:linesAct,fromDragStart:true,
    move(s,k,pt){
      if(!'ABCD'.includes(k)||k==='D'&&s.rule!=='free')return s;
      return constrained({...s,[k]:linesView(s).world(pt).map(n=>P.snap(n)),point:k});
    },
    render(s,u){
      const v=linesView(s),p=points(s,'ABCD'),d=direction(s,'AB'),e=s.D?direction(s,'CD'):null;
      const kind=s.D?relation(s.A,s.B,s.C,s.D):null;
      let body=s.rule==='free'?P.mapRect(v,'place'):'';
      // The background handles placement; mathematical strokes pass clicks through to it.
      body+='<g pointer-events="none">'+fullLine(v,s.A,s.B,C.blue)+(s.D?fullLine(v,s.C,s.D,C.orange):'');
      if(u.visible('steps')){
        body+=G.arrow(v,s.A,[s.B[0],s.A[1]],C.blue,2)+G.arrow(v,[s.B[0],s.A[1]],s.B,C.blue,2);
        if(s.D)body+=G.arrow(v,s.C,[s.D[0],s.C[1]],C.orange,2)+G.arrow(v,[s.D[0],s.C[1]],s.D,C.orange,2);
      }
      if(kind==='perpendicular'&&u.visible('test')){
        const h=G.intersectLines({a:s.A,v:d},{a:s.C,v:e});
        if(h)body+=P.rightMark(v,h,add(h,d),add(h,e));
      }
      body+='</g>';
      const keys=s.rule==='free'&&s.D?'ABCD':'ABC';
      let panel=note(u,'在網格上點選 D，令過 C 的直線與 AB 平行。試用相反步向，再嘗試過 C 作垂線。',
        'Place D on the grid to make the line through C parallel to AB. Try the opposite step direction, then construct a perpendicular through C.')+
        (s.inputError?note(u,...P.formatError):'')+P.coords(u,points(s,keys),s.point)+select(u,'rule',['建構規則','Construction rule'],s.rule,[['free',['自由放 D','Free placement']],['parallel',['保持相同步向','Keep parallel direction']],['perpendicular',['四分一轉','Quarter-turn the step']]])+
        (s.rule==='free'?row(u.button('trial',['放置試作點 D','Place a trial D'])):
          select(u,'multiple',['步長倍數','Step multiple'],s.multiple,[-2,-1,-.5,.5,1,2].map(n=>[n,[String(n),String(n)]])))+
        row(...[['axes','水平與垂直','Horizontal and vertical'],['vertical','兩條鉛垂線','Two vertical lines'],['same','重合的支持線','Coincident supports'],['collapse','讓 A、B 重合','Bring A and B together']].map(([v,z,e])=>u.button('preset',[z,e],v)))+
        row(show(u,'steps','有向步','Directed steps'),show(u,'slopes','兩個斜率','Both slopes'),show(u,'test','驗證兩線關係','Test the lines'));
      if(!s.D&&u.visible('test'))panel+=ev(u,'test','先放置 D 以定出第二條直線。','Place D to determine the second line.');
      if(u.visible('slopes'))panel+=math(u,'slopes','m(AB) = '+slopeText(d,u)+(e?'　　 m(CD) = '+slopeText(e,u):''));
      if(kind&&u.visible('test')){
        panel+=ev(u,'test',...kinds[kind]);
        if(kind==='perpendicular')panel+=d[0]*e[0]===0?ev(u,'axes','水平線和鉛垂線垂直，其中一個斜率未定義。','A horizontal and a vertical line are perpendicular. One slope is undefined.'):math(u,'product','m(AB) × m(CD) = −1');
      }
      return G.workspace(diagram(u,['網格上兩條可構造的線','Construct two lines on the coordinate grid'],v,p,keys,body),panel);
    }
  };
  const oppositePairs={one:['AB','CD'],two:['BC','DA']};
  const ordered=['AB','BC','CD','DA'];
  const quadrilateral={
    title:['用兩組對邊作證','Prove with opposite sides'],fragment:'opposite-pairs',
    initial:()=>({A:[-2,1],B:[2,3],C:[5,0],D:[1,-2],point:'D',pick:[],proof:[],message:''}),
    act(s,k,v){
      if(k==='pick'&&ordered.includes(v))return {...s,pick:s.pick.length===1?[s.pick[0],v]:[v],message:''};
      if(k==='claim'){
        const key=Object.keys(oppositePairs).find(id=>oppositePairs[id].every(e=>s.pick.includes(e)));
        if(!key)return {...s,message:'opposite'};
        const [i,j]=oppositePairs[key];
        if(relation(s[i[0]],s[i[1]],s[j[0]],s[j[1]])!=='parallel')return {...s,message:'direction'};
        return {...s,proof:[...new Set([...s.proof,key])],message:'added'};
      }
      if(k==='break-one')return {...s,D:[3,-1],message:''};
      return pointEdit(s,k,v,'ABCD');
    },
    fromDragStart:true,
    move(s,k,pt){
      return 'ABCD'.includes(k)?{...s,[k]:P.fit(Object.values(points(s,'ABCD'))).world(pt).map(n=>P.snap(n)),point:k}:s;
    },
    render(s,u){
      const p=points(s,'ABCD'),v=P.fit(Object.values(p)),proper=typeof root.PolygonMath.classify(Object.values(p))==='object';
      const complete=id=>{const [a,b]=oppositePairs[id];return proper&&relation(s[a[0]],s[a[1]],s[b[0]],s[b[1]])==='parallel';};
      const live=s.proof.filter(complete);
      let drawing=G.poly(v,Object.values(p),C.ink,C.teal,.06);
      for(const e of ordered){
        const id=Object.keys(oppositePairs).find(i=>oppositePairs[i].includes(e)),mid=G.midpoint(p[e[0]],p[e[1]]);
        const selected=s.pick.includes(e);
        drawing+='<g role="button" tabindex="0" aria-label="'+e+'" data-lab-action="pick" data-value="'+e+'">'+
          G.line(v,p[e[0]],p[e[1]],selected?C.orange:C.ink,selected?3.6:2.2)+G.line(v,p[e[0]],p[e[1]],'transparent',14)+'</g>';
        if(live.includes(id)){
          let step=direction(s,e);
          if(step[0]<0||step[0]===0&&step[1]<0)step=mul(step,-1);
          step=mul(step,1/norm(step));const normal=perpendicular(step);
          for(let n=0;n<(id==='one'?1:2);n++){
            const tip=add(mid,mul(step,n*5/v.scale)),base=add(tip,mul(step,-5/v.scale));
            drawing+=G.line(v,tip,add(base,mul(normal,4/v.scale)),C.teal,2)+G.line(v,tip,add(base,mul(normal,-4/v.scale)),C.teal,2);
          }
        }
      }
      let panel=note(u,'點兩條對邊，再用坐標檢驗平行。可以先證任意一組。拖動 D，觀察哪些理由仍成立。',
        'Select two opposite sides and test parallelism using their coordinates. Prove either pair first. Move D to see which reasons remain valid.')+
        (s.inputError?note(u,...P.formatError):'')+P.coords(u,p,s.point)+row(...ordered.map(e=>u.button('pick',[e,e],e,s.pick.includes(e))),u.button('claim',['驗證並記錄這一組','Test and record this pair']))+
        row(u.button('break-one',['試移 D 至 (3, −1)','Try D at (3, −1)']))+
        row(show(u,'slopes','所選邊的斜率','Selected slopes'),show(u,'ledger','查看證明','Inspect the proof'));
      if(s.message==='opposite')panel+=note(u,'選兩條沒有共同端點的邊。','Select two sides without a shared endpoint.');
      if(s.message==='direction')panel+=note(u,'這兩條支持線目前不構成相異平行線。核對兩個有向步。','These supports are not distinct parallel lines. Compare their directed steps.');
      if(u.visible('slopes')&&s.pick.length)panel+=math(u,'slopes',s.pick.map(e=>'m('+e+') = '+slopeText(direction(s,e),u)).join('　　 '));
      if(u.visible('ledger')||s.message==='added'){
        panel+=ev(u,'ledger',!proper?'圖形自交或退化。':live.length===2?'兩組對邊分別平行，構成平行四邊形。':'目前成立並已記錄的對邊組數：'+live.length+'。',
          !proper?'The quadrilateral is crossed or degenerate.':live.length===2?'Both pairs of opposite sides are parallel, so this is a parallelogram.':'Currently established opposite pairs: '+live.length+'.');
        for(const key of live)panel+=math(u,'proved',oppositePairs[key].join(' ∥ '));
      }
      return G.workspace(diagram(u,['四邊形與選取的對邊','Quadrilateral and selected opposite sides'],v,p,'ABCD',drawing),panel);
    }
  };
  const sections={O:'UV',U:'VO',V:'OU'};
  function altitudeLine(s,id){
    const side=sections[id],a=s[side[0]],b=s[side[1]],dir=sub(b,a);
    if(!norm(dir))return null;
    return {a:s[id],v:perpendicular(dir),foot:G.projectOntoLine(s[id],a,b)};
  }
  function isTriangle(s){return Math.abs(cross(sub(s.U,s.O),sub(s.V,s.O)))>G.epsilon;}
  const orthocentre={
    title:['由頂點作高線','Construct altitudes from vertices'],fragment:'coordinate-altitudes',
    initial:()=>({O:[0,0],U:[-3,6],V:[3,6],vertex:'O',edge:'',built:[],point:'V',message:''}),
    act(s,k,v){
      if(k==='frame-all')return {...s,frameAll:!s.frameAll};
      if(k==='vertex'&&Object.hasOwn(sections,v))return {...s,vertex:v,edge:'',message:''};
      if(k==='edge'&&Object.values(sections).includes(v))return {...s,edge:v,message:''};
      if(k==='construct'){
        if(!isTriangle(s))return {...s,message:'invalid'};
        if(s.edge!==sections[s.vertex])return {...s,message:'wrong'};
        return {...s,built:[...new Set([...s.built,s.vertex])],message:'added'};
      }
      if(k==='pose')return {...s,V:v==='original'?[3,6]:[3,4],message:''};
      return pointEdit(s,k,v,'OUV');
    },
    fromDragStart:true,
    move(s,k,pt){
      return 'OUV'.includes(k)?{...s,[k]:this.view(s).world(pt).map(n=>P.snap(n)),point:k}:s;
    },
    view(s){
      const lines=isTriangle(s)?s.built.map(id=>altitudeLine(s,id)):[];
      const h=lines.length>=2?G.intersectLines(lines[0],lines[1]):null;
      return P.fit([...Object.values(points(s,'OUV')),...lines.map(l=>l.foot),s.frameAll?h:null]);
    },
    render(s,u){
      const p=points(s,'OUV'),v=this.view(s),valid=isTriangle(s);
      let body=G.poly(v,Object.values(p),C.ink,C.blue,.07),h;
      const lines=valid?s.built.map(k=>altitudeLine(s,k)):[];
      for(const [i,l] of lines.entries()){
        const edge=sections[s.built[i]],start=p[edge[0]],end=p[edge[1]];
        body+=fullLine(v,l.a,add(l.a,l.v),C.purple,'6 4')+G.line(v,start,l.foot,C.thin,1.5,'3 3');
        let rightDirection=mul(sub(start,end),1/norm(sub(start,end)));
        body+=P.rightMark(v,l.foot,add(l.foot,rightDirection),add(l.foot,mul(l.v,1/norm(l.v))));
      }
      if(lines.length>=2){
        h=G.intersectLines(lines[0],lines[1]);
        if(h&&u.visible('intersection')&&h[0]>=v.bounds.xmin&&h[0]<=v.bounds.xmax&&h[1]>=v.bounds.ymin&&h[1]<=v.bounds.ymax)p.H=h;
      }
      let panel=note(u,'先選頂點，再選對邊所在的直線，建立一條高線。以另一頂點重做，檢驗第三條是否也通過同一點。',
        'Choose a vertex and its opposite supporting line to construct one altitude. Repeat from another vertex, then test whether the third passes through the same point.')+
        (s.inputError?note(u,...P.formatError):'')+P.coords(u,points(s,'OUV'),s.point)+select(u,'vertex',['由哪個頂點出發？','Start at which vertex?'],s.vertex,pair(u,['O','U','V']))+
        select(u,'edge',['哪條線必須垂直？','Perpendicular to which line?'],s.edge,[['',['選直線','Select line']],...pair(u,['UV','VO','OU'])])+
        row(u.button('construct',['連接頂點並作垂線','Construct this altitude']),u.button('pose',['移 V 至 (3, 4)','Move V to (3, 4)'],'moved'),u.button('pose',['還原水平底邊','Restore horizontal side'],'original'))+
        row(show(u,'equations','高線方程','Altitude equations'),show(u,'intersection','交點與檢驗','Intersection and check'));
      if(s.message==='wrong')panel+=note(u,'這條邊經過所選頂點。選不包含該頂點的那條邊。','That side contains the vertex. Select the line through the other two vertices.');
      if(!valid)panel+=note(u,'三點未能構成非退化三角形。','The three points do not form a non-degenerate triangle.');
      if(u.visible('equations'))for(const [i,l] of lines.entries()){
        const normal=perpendicular(l.v),constant=dot(normal,l.a);
        panel+=math(u,'equation',s.built[i]+'　'+P.num(normal[0])+'x '+(normal[1]<0?'−':'+')+' '+P.num(Math.abs(normal[1]))+'y = '+P.num(constant));
      }
      if(u.visible('intersection')){
        if(h){
          panel+=math(u,'point','H '+(h.every(x=>G.near(x,G.round(x,5)))?'=':'≈')+' '+P.pair(h));
          if(!p.H)panel+=note(u,'垂心在目前視野以外。','The orthocentre lies outside this view.');
          panel+=row(u.button('frame-all',s.frameAll?['聚焦三角形','Focus on the triangle']:['同時看垂心和三角形','Fit the orthocentre and triangle'],undefined,s.frameAll));
        }
        if(lines.length===3)panel+=ev(u,'third','第三條高線也通過 H。','The third altitude also contains H.');
        if(!h&&valid)panel+=ev(u,'needed','先從兩個不同的頂點作高線。','Construct altitudes from two different vertices.');
      }
      return G.workspace(diagram(u,['三條坐標高線','Coordinate altitudes'],v,p,'OUV',body),panel);
    }
  };
  const pairText=p=>G.pair(p),same=(x,n,d)=>N.same(N.parse(x),N.frac(n,d));
  function practice(rng,level,variant=G.integer(rng,0,1)){
    const draw=(a,b)=>G.integer(rng,a,b),a=draw(1,5),b=draw(1,4),sign=draw(0,1)?1:-1;
    const d=[a,sign*b],anchor=[draw(-6,-2),draw(1,6)],normal=perpendicular(d),p=[draw(-7,-3),draw(-5,2)];
    const nonparallelBase=[anchor[0],anchor[1]+3];
    let prompt,fields,figure,hint,solution,fieldChoices,grade;
    const fig=(points,edges)=>u=>G.labelledFigure(u,['給定的直線或頂點','Given lines or vertices'],points,[],edges);
    if(level===0&&!variant){
      const A=nonparallelBase,B=add(A,d);
      prompt=['AB 經過 A = '+pairText(A)+' 和 B = '+pairText(B)+'。經過 C = '+pairText(anchor)+' 作一條平行線和一條垂線；各給出一個不同於 C 的第二點。',
        'Line AB passes through A = '+pairText(A)+' and B = '+pairText(B)+'. Through C = '+pairText(anchor)+' construct a parallel and a perpendicular. Give a second point, distinct from C, on each line.'];
      fields=[['平行線上的點','Point on parallel'],['垂線上的點','Point on perpendicular']];figure=fig({A,B,C:anchor},['AB']);
      grade=r=>T.isSecondPoint(r[0],anchor,d)&&T.isSecondPoint(r[1],anchor,normal);
      hint=['在 C 重複 A 至 B 的步向，然後把這個步向旋轉四分一圈。','Repeat the step AB from C, then turn that step through a quarter-turn.'];
      solution=['例如平行線可用 '+pairText(add(anchor,d))+'，垂線可用 '+pairText(add(anchor,normal))+'。任何非零倍的相應步向都成立。',
        'Examples are '+pairText(add(anchor,d))+' on the parallel and '+pairText(add(anchor,normal))+' on the perpendicular. Any nonzero multiple of either step also works.'];
    }else if(level===0){
      const axis=draw(0,1)?'x':'y',coord=axis==='x'?0:1;
      prompt=['已知直線 '+axis+' = '+(anchor[coord]+2)+'。經 P = '+pairText(anchor)+' 作它的平行線及垂線。分別給出平行線及垂線上的另一點。',
        'The given line is '+axis+' = '+(anchor[coord]+2)+'. Through P = '+pairText(anchor)+' draw its parallel and its perpendicular. Give another point on each, in that order.'];
      fields=[['平行線上的點','Point on parallel'],['垂線上的點','Point on perpendicular']];const v=coord?[1,0]:[0,1],w=perpendicular(v);
      const U=add(anchor,coord?[0,2]:[2,0]);figure=fig({P:anchor,U,V:add(U,mul(v,4))},['UV']);
      grade=r=>T.isSecondPoint(r[0],anchor,v)&&T.isSecondPoint(r[1],anchor,w);
      hint=['想像沿已知直線走一步：哪個坐標保持不變？','Walk a step on the given line. Which coordinate stays constant?'];
      solution=['例如 '+pairText(add(anchor,v))+' 及 '+pairText(add(anchor,w))+'。經 P 的一條線水平，另一條鉛垂。',
        'Examples are '+pairText(add(anchor,v))+' and '+pairText(add(anchor,w))+'. Through P one line is horizontal and the other vertical.'];
    }else if(level===1){
      const q=add(p,d),c=cross(sub(anchor,p),d)===0?add(anchor,[0,2]):anchor,shift=draw(2,5),dir=variant?d:normal,end=add(c,mul(dir,shift));
      prompt=['A = '+pairText(p)+'，B = '+pairText(q)+'，C = '+pairText(c)+'，D = (k, '+end[1]+')。已知 CD '+(variant?'與 AB 方向平行':'垂直於 AB')+'。求 CD 的斜率及 k。',
        'A = '+pairText(p)+', B = '+pairText(q)+', C = '+pairText(c)+', D = (k, '+end[1]+'). CD is '+(variant?'parallel in direction to':'perpendicular to')+' AB. Find the slope of CD and k.'];
      fields=[['CD 斜率','Slope of CD'],['k','k']];figure=fig({A:p,B:q,C:c},['AB']);
      grade=r=>same(r[0],dir[1],dir[0])&&G.gradeNumber(r[1],end[0]);
      hint=variant?['兩個步向平行時，豎直及水平變化必須以同一倍數改變。','For parallel directions, horizontal and vertical changes scale by the same factor.']:
        ['把 AB 的步向四分一轉，再用 D 的 y 坐標重建水平位移。','Quarter-turn AB’s step, then use the given y-coordinate to recover the horizontal change.'];
      solution=['所需斜率為 '+dir[1]+' ÷ '+dir[0]+'。由 C 起重複相應步向，得 k = '+end[0]+'。',
        'The required slope is '+dir[1]+' ÷ '+dir[0]+'. Scaling the step from C to the stated height gives k = '+end[0]+'.'];
    }else if(!variant){
      const family=draw(0,2);
      const side=family===2?[a,sign*(b+draw(1,4))]:mul(normal,family===0?1:draw(2,4));
      const q=add(p,d),r=add(q,side),s=add(p,side),sq=dot(d,d),sq2=dot(side,side);
      const right=dot(d,side)===0,kind=right?(sq===sq2?'square':'rect'):'para';
      prompt=['依次連接 P = '+pairText(p)+'、Q = '+pairText(q)+'、R = '+pairText(r)+'、S = '+pairText(s)+'。給出 PQ 與 RS 的共同斜率、QR 與 SP 的共同斜率、PQ² 及 QR²，再選最具體的分類。',
        'Join P = '+pairText(p)+', Q = '+pairText(q)+', R = '+pairText(r)+' and S = '+pairText(s)+' in order. Give the common slope of PQ and RS, the common slope of QR and SP, PQ² and QR². Select the most specific classification.'];
      fields=[['m(PQ) = m(RS)','m(PQ) = m(RS)'],['m(QR) = m(SP)','m(QR) = m(SP)'],['PQ²','PQ²'],['QR²','QR²'],['分類','Classification']];
      fieldChoices=[null,null,null,null,[['square',['正方形','Square']],['rect',['其餘長方形','Other rectangle']],['para',['其他平行四邊形','Other parallelogram']]]];
      figure=fig({P:p,Q:q,R:r,S:s},['PQ','QR','RS','SP']);
      grade=x=>same(x[0],d[1],d[0])&&same(x[1],side[1],side[0])&&G.gradeNumber(x[2],sq)&&G.gradeNumber(x[3],sq2)&&x[4]===kind;
      hint=['檢驗兩組對邊的方向，再比較相鄰邊的方向和平方長度。','Test both opposite directions, then compare the directions and squared lengths of adjacent sides.'];
      solution=['兩組斜率依次是 '+d[1]+' ÷ '+d[0]+'、'+side[1]+' ÷ '+side[0]+(right?'。乘積為 −1。':'。兩條相鄰邊不垂直。')+'平方長度為 '+sq+'、'+sq2+'。',
        'The slopes are '+d[1]+' ÷ '+d[0]+' and '+side[1]+' ÷ '+side[0]+(right?', with product −1.':'. The adjacent sides are not perpendicular.')+' The squared lengths are '+sq+' and '+sq2+'.'];
    }else{
      const O=[0,0],U=[-a,sign*draw(1,6)],V=[b,sign*draw(1,7)];
      prompt=['O = (0, 0)，U = '+pairText(U)+'，V = '+pairText(V)+'。求從 V 及 U 出發的兩條高線的斜率，再求垂心的準確坐標。',
        'O = (0, 0), U = '+pairText(U)+' and V = '+pairText(V)+'. Find the slopes of the altitudes from V and U, then the exact coordinates of their intersection.'];
      fields=[['由 V 作高','Altitude from V'],['由 U 作高','Altitude from U'],['垂心','Orthocentre']];figure=fig({O,U,V},['OU','UV','VO']);
      // Both altitude equations have the same right-hand side: H·U = H·V = U·V.
      const det=cross(U,V),common=dot(U,V);
      const crossPoint=[[common*(V[1]-U[1]),det],[common*(U[0]-V[0]),det]];
      grade=r=>same(r[0],-U[0],U[1])&&same(r[1],-V[0],V[1])&&T.samePair(r[2],crossPoint);
      hint=['高線須垂直於對邊，且通過相應頂點。找出同時符合兩條高線的點。','Each altitude is perpendicular to its opposite side and passes through its vertex. Find the point satisfying both lines.'];
      const value=([n,d])=>{const [v,w]=N.frac(n,d);return w===1n?String(v):String(v)+' ÷ '+String(w);};
      const h='('+crossPoint.map(value).join(', ')+')',mV=value([-U[0],U[1]]),mU=value([-V[0],V[1]]);
      solution=['由 V 出發的高線斜率為 '+mV+'，由 U 出發的為 '+mU+'。代入 V、U 定出兩條直線，它們相交於 '+h+'。',
        'The slopes are '+mV+' from V and '+mU+' from U. Anchor each line to its vertex. Their intersection is '+h+'.'];
    }
    return {prompt,fields,fieldChoices,figure,hint,solution,grade:r=>Array.isArray(r)&&r.length===fields.length&&grade(r)};
  }
  const count=[0,0,0];root.S3Coordinates||={};
  root.S3Coordinates[3]={modules:[lines,quadrilateral,orthocentre],generate:practice,practice:(rng,level)=>practice(rng,level,count[level]++%2)};
  if(typeof module!=='undefined'&&module.exports)module.exports={lines,quadrilateral,orthocentre,relation,altitudeLine,practice};
})(globalThis);
