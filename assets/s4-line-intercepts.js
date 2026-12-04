(function(root){
  'use strict';
  const T=root.S4LineTools,{G,C,P,q,b,add,sub,mul,div,neg,eq,str,val,pair,through,normalize,equivalent,intercepts,standard,expression,slope,onLine,fmt,form,ev,note,field,sel,rev,row,rnd,pick,frame,draw,snap,zoom,small,section}=T;
  const poseLines={original:[3,-4,12],horizontal:[0,1,-3],vertical:[1,0,2],origin:[2,-1,0],xaxis:[0,1,0],yaxis:[1,0,0]};
  const poseNames={original:b('斜線','Oblique'),horizontal:b('水平線','Horizontal'),vertical:b('垂直線','Vertical'),origin:b('過原點','Through the origin'),xaxis:b('x 軸','x-axis'),yaxis:b('y 軸','y-axis')};
  const readAxis=d=>d.kind==='point'?str(d.value):d.kind;
  function axisOK(raw,d){const t=String(raw??'').toLowerCase().trim();return d.kind==='point'?eq(t,d.value):d.kind==='none'?['none','no','無','沒有'].includes(t):['axis','all','重合','全軸'].includes(t);}
  const at=(axis,n)=>axis==='x'?[n,0]:[0,n];
  const probeStart=()=>({l:['3','-4','12'],x:'-2',y:'1',axis:'x',type:'point',check:false,editing:false,zoom:'1',pin:null});
  function probeAct(s,k,v){
    if(k==='pose')return {...probeStart(),l:poseLines[v].map(String),pin:s.pin,zoom:s.zoom};
    if(k==='x'||k==='y'||k==='axis'||k==='type'||k==='zoom')return {...s,[k]:String(v),check:false};
    if(/^l[012]$/.test(k)){const l=s.l.slice();l[+k[1]]=String(v);return {...s,l,check:false};}
    if(k==='edit')return {...s,editing:!s.editing};if(k==='test')return {...s,check:true};
    if(k==='pin')return s.pin?{...s,pin:null}:s.l.every(small)&&normalize(s.l)?{...s,pin:s.l.slice()}:s;
    return s;
  }
  function readings(u,l,axis){const r=intercepts(l)[axis],other=axis==='x'?'y':'x';if(r.kind==='point')return form(u,axis,other+' = 0　 '+axis+' = '+str(r.value)+'　 '+pair(at(axis,r.value)));
    return ev(u,axis,r.kind==='axis'?'直線與 '+axis+' 軸重合，整條軸都是交點，沒有單一截距。':'與 '+axis+' 軸沒有交點。',r.kind==='axis'?'The line coincides with the '+axis+'-axis. Every point on that axis belongs; there is no single intercept.':'There is no crossing with the '+axis+'-axis.');}
  function slopeForm(u,l){
    const m=slope(l);if(!m)return ev(u,'slope','垂直線不能寫成 y = mx + c。','A vertical line has no slope–intercept form.');
    const y=intercepts(l).y.value;return form(u,'slope','m = '+str(m)+'　 y = '+expression([m,y],['x','']));}
  const trialKinds=[['point',b('單一截距','A unique intercept')],['none',b('沒有交點','No crossing')],['axis',b('整軸重合','Coincides with axis')]];
  const probe={title:b('標記坐標軸上的截距','Mark the crossings on the coordinate axes'),initial:probeStart,act:probeAct,fromDragStart:true,
    move(s,k,p){if(!['x','y'].includes(k))return s;const v=frame(+s.zoom),i=k==='x'?0:1,point=v.world(p),r=s.l.every(small)&&intercepts(s.l)?.[k];
      const n=r?.kind==='point'&&Math.abs(point[i]-val(r.value))*v.scale<5?str(r.value):snap(v,p)[i];return probeAct(s,k,n);},
    render(s,u){const valid=s.l.every(small),l=valid&&normalize(s.l),r=l&&intercepts(l),v=frame(+s.zoom),items=[...(s.pin?[{l:s.pin,c:C.purple,dash:'6 4'}]:[]),...(l?[{l,c:C.blue}]:[])];
      const marks=['x','y'].filter(k=>small(s[k])).map(k=>({p:at(k,s[k]),name:k==='x'?'X':'Y',drag:k,color:k==='x'?C.orange:C.teal}));
      for(const k of ['x','y'])if(r?.[k].kind==='point'&&u.visible(k))marks.push({p:at(k,r[k].value),name:k==='x'?'I':'J',color:C.blue});
      const fig=draw(u,v,items,marks,b('直線及兩個截距猜想','Line with independent intercept estimates'))+(s.pin?note(u,'紫色虛線為固定的直線。','The dashed purple line is pinned.'):'');
      let ctl=note(u,'每次穿過坐標軸時，哪個坐標是零？把 X、Y 分別拖到你估計的交點。','Which coordinate becomes zero at each crossing? Drag X and Y separately to the crossings you predict.')+
        row(...Object.entries(poseNames).map(([k,title])=>u.button('pose',title,k)))+zoom(s,u);
      ctl+=field('x',u.t('X 的橫坐標','x-coordinate of X'),s.x)+field('y',u.t('Y 的縱坐標','y-coordinate of Y'),s.y)+sel(u,'axis',b('本次核對的軸','Axis to test'),s.axis,[['x','x'],['y','y']])+sel(u,'type',b('預測交點類型','Predict the kind of crossing'),s.type,trialKinds)+row(u.button('test',b('核對標記及類型','Check estimate and crossing type')),u.button('pin',s.pin?b('解除固定','Clear pinned line'):b('固定直線','Pin line')),u.button('edit',s.editing?b('收起係數','Hide coefficient controls'):b('自行設定一般式係數','Set general-form coefficients')));
      if(s.editing){ctl+=u.math(fmt('Ax + By + C = 0'));s.l.forEach((v,i)=>ctl+=field('l'+i,['A','B','C'][i],v));}
      if(!valid)ctl+=note(u,'係數請輸入絕對值不超過 10000 的有理數。','Enter rational coefficients with magnitude at most 10000.');
      else if(!l)ctl+=ev(u,'invalid',eq(s.l[2],0)?'等式表示整個平面，沒有唯一的直線。':'等式沒有任何點符合。',eq(s.l[2],0)?'Every point satisfies this equality; it gives no unique line.':'No point satisfies this equality.');
      if(s.check&&r){const a=r[s.axis],hit=s.type===a.kind&&(a.kind!=='point'||eq(s[s.axis],a.value));
        ctl+=ev(u,'check',hit?'這個坐標軸的標記與類型吻合。':s.type!==a.kind?'檢查這是平行無交點、整軸重合，還是單一交點。':'另一坐標須為零，再檢查截距的正負與大小。',hit?'The estimate and crossing type agree for this axis.':s.type!==a.kind?'Check whether the line misses the axis, coincides with it, or crosses once.':'Set the other coordinate to zero and check both the sign and size of the intercept.');}
      let rs=row(...[['x','x 截距及坐標','x-intercept and crossing'],['y','y 截距及坐標','y-intercept and crossing'],['equation','直線方程','Line equation'],['slope','斜截式','Slope–intercept form']].map(a=>rev(u,...a)));
      if(l){for(const k of ['x','y'])if(u.visible(k))rs+=readings(u,l,k);if(u.visible('equation'))rs+=form(u,'equation',standard(l));if(u.visible('slope'))rs+=slopeForm(u,l);}
      return G.workspace(fig,ctl)+rs;
    }};
  const builderStart=()=>({mode:'slope',c:'3',dx:'4',dy:'3',a:'-4',b:'3',zoom:'1',pin:null,complete:false,msg:''});
  function built(s){
    if(s.mode==='intercepts'&&!s.complete){if(![s.a,s.b].every(small))return null;return through([s.a,0],[0,s.b]);}
    const c=s.mode==='intercepts'?s.b:s.c;
    if(![c,s.dx,s.dy].every(small))return null;return through([0,c],[s.dx,add(c,s.dy)]);
  }
  function buildAct(s,k,v){
    if(k==='mode')return {...s,mode:v,complete:false,msg:''};
    if(['c','dx','dy','a','b','zoom'].includes(k))return {...s,[k]:String(v),complete:['a','b'].includes(k)?false:s.complete,msg:''};
    if(k==='complete')return {...s,complete:true,msg:''};if(k==='pin'){const l=built(s);return s.pin?{...s,pin:null}:l?{...s,pin:l.map(str)}:{...s,msg:'invalid'};}
    if(k==='flip')return small(s.dy)?{...s,dy:str(neg(s.dy)),msg:''}:s;return s;
  }
  const builder={title:b('平移截距，旋轉方向','Translate the intercept and rotate the direction'),initial:builderStart,act:buildAct,fromDragStart:true,
    move(s,k,p){const v=snap(frame(+s.zoom),p),c=s.mode==='slope'?s.c:s.b;
      if(k==='Y')return buildAct(s,s.mode==='slope'?'c':'b',v[1]);if(k==='X')return buildAct(s,'a',v[0]);if(k==='D'&&small(c))return {...s,dx:v[0],dy:str(sub(v[1],c)),msg:''};return s;},
    render(s,u){const l=built(s),slopeMode=s.mode==='slope'||s.complete,c=s.mode==='slope'?s.c:s.b,items=[...(s.pin?[{l:s.pin,c:C.purple,dash:'6 4'}]:[]),...(l?[{l,c:C.blue}]:[])],marks=[];
      if(small(c))marks.push({p:[0,c],drag:'Y',name:'Y',color:C.teal});if(slopeMode&&[c,s.dx,s.dy].every(small))marks.push({p:[s.dx,add(c,s.dy)],drag:'D',name:'D',color:C.orange});
      if(!slopeMode&&small(s.a))marks.push({p:[s.a,0],drag:'X',name:'X',color:C.orange});let fig=draw(u,frame(+s.zoom),items,marks,b('以截距與方向構造直線','Build a line using crossing and direction'))+(s.pin?note(u,'紫色虛線：早前固定的直線。','Dashed purple line: pinned reference.'):'');
      let ctl=note(u,'拖 Y 平移直線，拖 D 則固定 Y 改變方向。改用兩個截距時，哪些條件能決定唯一直線？','Drag Y to translate the line. Drag D to change direction about Y. When building from two intercepts, which conditions determine a unique line?')+
        sel(u,'mode',b('給定條件','Given conditions'),s.mode,[['slope',b('方向及 y 軸交點','Direction and y-axis point')],['intercepts',b('兩個坐標軸交點','Two axis crossings')]])+zoom(s,u);
      if(s.mode==='slope')ctl+=field('c',u.t('Y 的縱坐標','y-coordinate of Y'),s.c);else ctl+=field('a',u.t('x 軸點的坐標值','x-axis point value'),s.a)+field('b',u.t('y 軸點的坐標值','y-axis point value'),s.b);
      if(slopeMode)ctl+=field('dx',u.t('方向的水平改變','Direction run'),s.dx)+field('dy',u.t('方向的垂直改變','Direction rise'),s.dy)+u.button('flip',b('將垂直改變反號','Reverse only the rise'));
      if(!l){const coincident=!slopeMode&&eq(s.a,0)&&eq(s.b,0);ctl+=ev(u,'invalid',coincident?'兩個交點在原點重合。補上方向才可決定唯一直線。':'提供有效、相異的兩點或非零方向。',coincident?'The two crossings coincide at the origin. Supply a direction to determine a unique line.':'Give two valid, distinct points or a nonzero direction.');
        if(coincident)ctl+=u.button('complete',b('在原點補上方向','Supply a direction at the origin'));}
      ctl+=u.button('pin',s.pin?b('解除固定','Clear pinned reference'):b('固定現有直線作比較','Pin current line for comparison'));
      let rs=row(...[['x','x 截距','x-intercept'],['y','y 截距','y-intercept'],['slope','斜率及斜截式','Slope and slope–intercept form'],['equation','一般式','General form'],['compare','比較固定的截距及斜率','Compare with the pinned line']].map(a=>rev(u,...a)));
      if(l){for(const k of ['x','y'])if(u.visible(k))rs+=readings(u,l,k);
        if(u.visible('slope'))rs+=slopeForm(u,l);if(u.visible('equation'))rs+=form(u,'equation',standard(l));if(s.pin&&u.visible('compare')){
          const amounts=line=>{const g=intercepts(line),m=slope(line);return [g.x,g.y].map(d=>d.kind==='point'?str(d.value):d.kind==='axis'?u.t('整軸','entire axis'):u.t('無','none')).concat(m?str(m):u.t('無定義','undefined')).join(', ');};
          rs+=ev(u,'compare','固定 → 現時 (x 截距, y 截距, m)：('+amounts(s.pin)+') → ('+amounts(l)+')','Pinned → current (x-intercept, y-intercept, m): ('+amounts(s.pin)+') → ('+amounts(l)+')');}}
      return G.workspace(fig,ctl)+rs;
    }};
  const banks=[['crossings','axis-case'],['mixed','slope-intercept'],['coefficients','compare']];
  const nonzero=r=>pick(r,[-5,-4,-3,-2,-1,1,2,3,4,5]);
  const labels=b('若沒有交點填 none；若整條軸重合填 axis。','Use none for no crossing, and axis if the line coincides with that axis.');
  const repeatedPoint=l=>{const d=intercepts(l);return d.x.kind==='point'&&d.y.kind==='point'&&eq(d.x.value,0)&&eq(d.y.value,0);};
  function practice(r,l,family=pick(r,banks[l]),first=false){
    const p={family},a=first?-4:nonzero(r),b0=first?3:nonzero(r);let line=through([a,0],[0,b0]);
    if(family==='crossings'&&!first&&r()<.25)line=normalize([nonzero(r),nonzero(r),0]);
    if(family==='axis-case'){const k=first?3:rnd(r,-4,4);line=normalize(first||r()<.5?[0,1,-k]:[1,0,-k]);}
    if(family==='mixed'||family==='slope-intercept'){line=normalize([first?3:nonzero(r),first?-4:nonzero(r),first?12:rnd(r,-9,9)]);}
    const g=intercepts(line),m=slope(line),name=b('原創直線圖','Given line on a coordinate grid');
    if(l===0){
      const ends=['x','y'].map(k=>g[k].kind==='point'?at(k,g[k].value).map(val):[0,0]),v=P.fit(ends);p.figure=u=>draw(u,v,[{l:line,c:C.blue}],[],name);
      p.prompt=b('由圖讀出 x 截距、y 截距。'+labels[0]+' 最後判斷兩個唯一交點是否為同一點。','Read the signed x-intercept and y-intercept from the graph. '+labels[1]+' Finally decide whether both unique crossings are the same point.');
      p.fields=[b('x 截距','x-intercept'),b('y 截距','y-intercept'),b('有兩個重合的唯一交點？','Are both unique crossings the same point?')];p.fieldChoices={2:[['yes',b('是','Yes')],['no',b('否','No')]]};
      const same=repeatedPoint(line)?'yes':'no';p.answer=[readAxis(g.x),readAxis(g.y),same];p.grade=x=>Array.isArray(x)&&axisOK(x[0],g.x)&&axisOK(x[1],g.y)&&x[2]===same;
      p.diagnose=x=>g.x.kind==='point'&&!eq(g.x.value,0)&&eq(x?.[0],neg(g.x.value))?b('x 截距是有號坐標，原點左邊應為負值。','The intercept is a signed coordinate. Points left of the origin have negative x.'):p.hint;
    }else if(l===1){
      const shift=first?2:rnd(r,-5,5),eqn=expression([line[0],add(line[1],shift)],['x','y'])+' = '+expression([shift,neg(line[2])],['y','']);
      p.prompt=b(eqn+'。'+(family==='mixed'?'分別在兩軸找精確截距，再求斜率。':'寫出斜率及 y 截距，再寫直線的一個等價方程。'),eqn+'. '+(family==='mixed'?'Find the exact signed x- and y-intercepts, then the slope.':'Find the slope and y-intercept, then give an equivalent equation for the line.'));
      if(family==='mixed'){p.fields=[b('x 截距','x-intercept'),b('y 截距','y-intercept'),b('斜率','Slope')];p.answer=[str(g.x.value),str(g.y.value),str(m)];p.grade=x=>Array.isArray(x)&&p.answer.every((n,i)=>eq(x[i],n));}
      else {p.fields=[b('斜率','Slope'),b('y 截距','y-intercept'),b('等價方程','Equivalent equation')];p.answer=[str(m),str(g.y.value),standard(line)];p.grade=x=>Array.isArray(x)&&eq(x[0],m)&&eq(x[1],g.y.value)&&T.equationOK(x[2],line);}
      p.diagnose=x=>eq(x?.[0],g.y.value)&&!eq(family==='mixed'?g.x.value:m,g.y.value)?b('首欄與 y 截距相同。先核對首欄指定的量。','The first entry equals the y-intercept. Check which quantity belongs in that field.'):p.hint;
    }else if(family==='coefficients'){
      const a1=first?-3:nonzero(r),b1=first?4:nonzero(r),rhs=first?12:pick(r,[6,8,10,12,15,18,20]),A=div(rhs,a1),B=div(rhs,b1);
      line=normalize([A,B,-rhs]);p.prompt=b('Ax + By = '+rhs+' 的 x 截距為 '+a1+'，y 截距為 '+b1+'。求 A、B，再求斜率。','Ax + By = '+rhs+' has x-intercept '+a1+' and y-intercept '+b1+'. Find A, B, then the slope.');
      p.fields=[['A','A'],['B','B'],b('斜率','Slope')];p.answer=[str(A),str(B),str(slope(line))];p.grade=x=>Array.isArray(x)&&p.answer.every((n,i)=>eq(x[i],n));
      p.solution=b('代入兩交點：('+a1+')A = '+rhs+'，('+b1+')B = '+rhs+'。所以 (A, B) = ('+str(A)+', '+str(B)+')，m = '+str(slope(line))+'。','At the two crossings, ('+a1+')A = '+rhs+' and ('+b1+')B = '+rhs+'. Thus (A, B) = ('+str(A)+', '+str(B)+') and m = '+str(slope(line))+'.');
    }else{
      const dir=first?1:pick(r,[-2,-1,1,2]),y1=first?2:rnd(r,-3,3),mode=first?'rotate':pick(r,['translate','rotate','throughOrigin']),m2=mode==='translate'?dir:-dir,y2=mode==='translate'?y1+pick(r,[-2,1,2]):mode==='throughOrigin'?0:y1;
      const L=normalize([dir,-1,y1]),K=normalize([m2,-1,y2]),point1=[-2,y1-2*dir],point2=[2,y2+2*m2],v=P.fit([point1,point2,[0,y1],[0,y2]]);
      p.figure=u=>draw(u,v,[{l:L,c:C.blue},{l:K,c:C.orange,dash:'6 4'}],[{p:point1,name:'L',color:C.blue},{p:point2,name:'M',color:C.orange}],b('實線 L 與虛線 M','Solid L and dashed M'));
      p.prompt=b('實線 L 及虛線 M 如圖。由 L 轉到 M 時，求斜率的改變 m(M) − m(L)、y 截距的改變，以及 M 的 x 截距。','Compare solid L with dashed M in the graph. Give the slope change m(M) − m(L), the y-intercept change from L to M, and the signed x-intercept of M.');
      p.fields=[b('斜率改變','Slope change'),b('y 截距改變','y-intercept change'),b('M 的 x 截距','x-intercept of M')];p.answer=[m2-dir,y2-y1,str(div(-y2,m2))];p.grade=x=>Array.isArray(x)&&p.answer.every((n,i)=>eq(x[i],n));
      p.solution=b('L 的 (m, y 截距) = ('+dir+', '+y1+')，M 的為 ('+m2+', '+y2+')。兩個改變依次為 '+(m2-dir)+'、'+(y2-y1)+'，M 的 x 截距為 '+p.answer[2]+'。',
        'For L the pair (slope, y-intercept) is ('+dir+', '+y1+'); for M it is ('+m2+', '+y2+'). The changes are '+(m2-dir)+' and '+(y2-y1)+'. The x-intercept of M is '+p.answer[2]+'.');
    }
    if(!p.solution){const describe=(a,k)=>a.kind==='point'?str(a.value):a.kind==='axis'?(k?'entire axis':'整軸'):(k?'none':'無');
      p.solution=b('一般式為 '+standard(line)+'。x 截距：'+describe(g.x,0)+'；y 截距：'+describe(g.y,0)+'。'+(m?'斜率為 '+str(m)+'。':'垂直線的斜率無定義。'),
        'General form is '+standard(line)+'. x-intercept: '+describe(g.x,1)+'. y-intercept: '+describe(g.y,1)+'. '+(m?'The slope is '+str(m)+'.':'The vertical line has undefined slope.'));}
    p.hint=b('找 x 截距時先設 y = 0，找 y 截距時設 x = 0。斜率用同一方向的有號改變。','Set y = 0 for an x-intercept and x = 0 for a y-intercept. Use signed changes in one consistent direction for slope.');
    p.diagnose||=()=>p.hint;return p;
  }
  const two=section(2,'2.2-intercepts',b('直線的截距','Intercepts of a straight line'),[probe,builder],banks,practice);
  (root.S4Lines||={})[2]=two;if(typeof module!=='undefined'&&module.exports)module.exports={two,probeStart,builderStart,built,axisOK,poseLines,banks,practice};
})(globalThis);
