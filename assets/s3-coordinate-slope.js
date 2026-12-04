(function(root){
  'use strict';
  const G=root.S1Planar,M=root.MathRenderer,N=root.SchoolNumbers,U=root.S3CoordinateTools,P=root.S3DistancePlot,C=G.colors;
  const {W,H,fit,grid,pointMarks,num,pair,near,snap,row,note,ev,math,select,show,coords,fracText,fracHTML}=P;
  const f=x=>N.parse(String(G.round(x,8))),val=q=>Number(q[0])/Number(q[1]),zero=N.frac(0);
  const b=(z,e)=>[z,e],eq=(a,b)=>G.norm(G.sub(a,b))<1e-8;
  function lineData(a,b){
    const [dx,dy]=G.sub(b,a),type=!dx&&!dy?'point':!dx?'vertical':!dy?'horizontal':'ordinary';
    const slope=dx?N.calc('÷',f(dy),f(dx)):null,unique=q=>({kind:'one',q});
    let ix,iy;
    if(type==='point')ix=iy={kind:'undetermined'};
    else if(type==='vertical'){ix=unique(f(a[0]));iy={kind:a[0]===0?'all':'none'};}
    else if(type==='horizontal'){iy=unique(f(a[1]));ix={kind:a[1]===0?'all':'none'};}
    else{
      ix=unique(N.calc('−',f(a[0]),N.calc('÷',f(a[1]),slope)));
      iy=unique(N.calc('−',f(a[1]),N.calc('×',slope,f(a[0]))));
    }
    return {dx,dy,slope,type,ix,iy};
  }
  function line(v,a,b,c,width=2.5,dash=''){
    const q=U.clipLine(a,b,v.bounds);
    return q?G.line(v,q[0],q[1],c,width,dash):'';
  }
  function lockPoint(a,b,q){
    const dx=Math.round((b[0]-a[0])*2),dy=Math.round((b[1]-a[1])*2);
    if(!dx&&!dy)return a;
    let x=Math.abs(dx),y=Math.abs(dy);while(y){const r=x%y;x=y;y=r;}
    const d=[dx/(2*x),dy/(2*x)],t=G.dot(G.sub(q,a),d)/G.dot(d,d);
    let lo=-Infinity,hi=Infinity;
    for(let i=0;i<2;i++)if(d[i]){const t0=(-12-a[i])/d[i],t1=(12-a[i])/d[i];lo=Math.max(lo,Math.min(t0,t1));hi=Math.min(hi,Math.max(t0,t1));}
    return G.add(a,G.mul(d,G.clamp(Math.round(t),Math.ceil(lo),Math.floor(hi))));
  }
  const directedInit=()=>({A:[-4,5],B:[2,1],C:[5,0],point:'A',third:false,from:'A',sx:null,sy:null,top:'',bottom:'',pick:'',checked:false,locked:null,msg:''});
  function walked(s){
    const a=s[s.from],b=s[s.from==='A'?'B':'A'],g=lineData(a,b),h=s.sx===null?null:G.add(a,[s.sx,0]),v=h&&s.sy!==null?G.add(h,[0,s.sy]):null;
    return {a,b,g,h,v,valid:!!v&&eq(v,b)};
  }
  function visiblePoints(s){
    const t=walked(s);return [s.A,s.B,s.third?s.C:null,t.h,t.v];
  }
  function slide(s,k,q){
    if(s.locked&&['A','B'].includes(k))q=lockPoint(s.locked[0],s.locked[1],q);
    return {...s,[k]:q,third:s.third||k==='C',msg:'',checked:false};
  }
  function directedMove(s,k,xy){
    const q=fit(visiblePoints(s)).world(xy),{a}=walked(s);
    if(k==='H')return {...s,sx:G.round(G.clamp(Math.round((q[0]-a[0])*2)/2,-24,24),1),checked:false};
    if(k==='V')return {...s,sy:G.round(G.clamp(Math.round((q[1]-a[1])*2)/2,-24,24),1),checked:false};
    if(['A','B','C'].includes(k))return slide(s,k,q.map(x=>snap(x)));return s;
  }
  function directedAct(s,k,v){
    const {g,b}=walked(s);
    if(k==='point')return {...s,point:v,third:s.third||v==='C'};
    if(k==='pair-input'){const p=P.editablePair(v);return p?slide(s,s.point,p):{...s,msg:'input'};}
    if(k==='coordX'||k==='coordY'){const p=s[s.point].slice();p[k==='coordX'?0:1]=+v;return slide(s,s.point,p);}
    if(k==='reverse')return {...s,from:s.from==='A'?'B':'A',sx:s.sx===null?null:-s.sx,sy:s.sy===null?null:-s.sy,checked:false};
    if(k==='start')return {...s,sx:0,sy:null,checked:false};
    if(k==='next')return {...s,sx:s.sx??0,sy:0,checked:false};
    if(k==='sx'||k==='sy')return {...s,[k]:+v,checked:false};
    if(k==='snap-step')return v==='x'?{...s,sx:g.dx,checked:false}:{...s,sx:s.sx??g.dx,sy:g.dy,checked:false};
    if(k==='lock')return s.locked?{...s,locked:null,msg:''}:g.type==='point'?{...s,msg:'no-line'}:{...s,locked:[s.A,s.B],msg:''};
    if(k==='third')return {...s,third:!s.third,point:s.third&&s.point==='C'?'A':s.point};
    if(k==='snap-c')return g.type==='point'?{...s,msg:'no-line'}:{...s,third:true,C:lockPoint(s.A,s.B,s.C),msg:''};
    if(k==='pick')return {...s,pick:v};
    if(k==='slot')return s.pick?{...s,[v]:s.pick,pick:'',checked:false}:s;
    if(k==='drop'){const [piece,to]=v.split('|');return {...s,[to]:piece,checked:false};}
    if(k==='test')return {...s,checked:true};
    if(k==='pose'){
      const q=directedInit(),p={intro:[q.A,q.B],flat:[[-4,2],[3,2]],vertical:[[2,-4],[2,5]],steep:[[1,-5],[1.5,5]],coincide:[[2,2],[2,2]]}[v];
      return {...q,A:p[0],B:p[1]};
    }
    return s;
  }
  function direction(g){
    if(g.type==='point')return b('重合的兩點不能決定唯一直線。','Coincident points do not determine a unique line.');
    if(g.type==='vertical')return b('垂直線的水平差是零，斜率未定義。','A vertical line has zero horizontal change and undefined slope.');
    if(g.type==='horizontal')return b('水平線的垂直差是零，斜率是 0。','A horizontal line has zero vertical change and slope 0.');
    return g.slope[0]>0n?b('由左向右上升，斜率為正。','The line rises from left to right, so its slope is positive.'):b('由左向右下降，斜率為負。','The line falls from left to right, so its slope is negative.');
  }
  function collinear(s){
    const g=lineData(s.A,s.B);
    if(g.type==='point')return null;
    return near(G.cross(G.sub(s.B,s.A),G.sub(s.C,s.A)),0);
  }
  const directed={title:b('沿直線走有向步','Walk a directed step along a line'),initial:directedInit,act:directedAct,move:directedMove,
    canDrop:(s,id,to)=>['x','y'].includes(id)&&['top','bottom'].includes(to),
    render(s,u){
      const t=walked(s),g=t.g,v=fit(visiblePoints(s)),points=[{name:'A',p:s.A,drag:'A',color:C.teal},{name:'B',p:s.B,drag:'B',color:C.blue}];
      if(s.third)points.push({name:'C',p:s.C,drag:'C',color:C.purple});
      let body=grid(v)+line(v,s.A,s.B,C.ink);
      if(t.h){body+=G.arrow(v,t.a,t.h,C.orange,3);points.push({name:'H',p:t.h,drag:'H',color:C.orange});}
      if(t.v){body+=G.arrow(v,t.h,t.v,C.purple,3);points.push({name:'V',p:t.v,drag:'V',color:C.purple});}
      body+=pointMarks(v,points,u);
      let controls=note(u,'從 '+s.from+' 走向 '+(s.from==='A'?'B':'A')+'。先向哪個方向水平走，再向哪個方向垂直走？對調起點時，各符號會怎樣？',
        'Travel from '+s.from+' to '+(s.from==='A'?'B':'A')+'. Which way should you step horizontally and vertically? Predict what reverses if the start changes.')+
        note(u,'A = '+pair(s.A)+'，B = '+pair(s.B),'A = '+pair(s.A)+', B = '+pair(s.B))+
        row(u.button('start',b('放置水平箭頭 H','Place horizontal arrow H')),u.button('next',b('放置垂直箭頭 V','Place vertical arrow V')),u.button('reverse',b('反向行走','Reverse the trip')))+
        (t.h?u.range('sx',b('水平箭頭：向右為正','Horizontal arrow: right is positive'),s.sx,-24,24,.5)+u.button('snap-step',b('對齊終點的 x 坐標','Snap to the ending x-coordinate'),'x'):'')+
        (t.v?u.range('sy',b('垂直箭頭：向上為正','Vertical arrow: up is positive'),s.sy,-24,24,.5)+u.button('snap-step',b('對齊終點的 y 坐標','Snap to the ending y-coordinate'),'y'):'')+
        row(u.button('lock',s.locked?b('解除直線鎖定','Release line lock'):b('鎖定直線後移動端點','Slide points on this fixed line')),u.button('third',s.third?b('收起點 C','Hide C'):b('加入測試點 C','Add test point C')))+
        coords(u,s.third?{A:s.A,B:s.B,C:s.C}:{A:s.A,B:s.B},s.point);
      if(s.locked)controls+=note(u,'拖動端點時沿原直線的半格點移動。','Dragging a defining point now snaps to half-grid points on the locked line.');
      if(s.msg)controls+=note(u,...(s.msg==='input'?P.formatError:direction({type:'point'})));
      if(s.third)controls+=note(u,'C = '+pair(s.C),'C = '+pair(s.C))+u.button('snap-c',b('把 C 吸附到直線格點','Snap C to a grid point on the line'));
      let build='';
      if(t.h||t.v){
        build=note(u,'用兩支箭頭建立斜率的商式。','Build the slope quotient from the two arrows.')+
          row(...['x','y'].map(k=>'<button type="button" data-lab-action="pick" data-value="'+k+'" data-object="'+k+'" style="touch-action:none" aria-pressed="'+(s.pick===k)+'">Δ'+k+'</button>'))+
          row(...[['top','分子','Numerator'],['bottom','分母','Denominator']].map(([k,z,e])=>'<button type="button" data-lab-action="slot" data-value="'+k+'" data-receiver="'+k+'">'+M.escape(u.t(z,e))+' · '+(s[k]?'Δ'+s[k]:'□')+'</button>'),u.button('test',b('檢查箭頭與商式','Check arrows and quotient')));
        if(s.checked){
          const msg=!t.valid?b('箭頭的尾與頭須由指定起點連續走到終點。檢查步的方向及大小。','Join the arrowheads and tails in order, from the chosen start to its end. Check signs and lengths.'):
            s.top!=='y'||s.bottom!=='x'?b('斜率以垂直差除以水平差。試想水平線：它的斜率為零。','Divide the vertical change by the horizontal change. Test a horizontal line: its slope must be zero.'):
            g.type==='point'||g.type==='vertical'?direction(g):b('箭頭及商式正確。反向時兩個差的符號一同改變。','The arrows and quotient agree. Reversing the trip flips both differences together.');
          build+=ev(u,'construction',...msg);
        }
      }
      let rev=row(show(u,'changes','有向坐標差','Directed changes'),show(u,'slope','斜率','Slope'),show(u,'direction','方向與符號','Direction and sign'),show(u,'collinear','共線檢驗','Collinearity check'));
      if(u.visible('changes'))rev+=math(u,'changes','Δx = '+num(t.b[0])+' − ('+num(t.a[0])+') = '+num(g.dx)+'　Δy = '+num(t.b[1])+' − ('+num(t.a[1])+') = '+num(g.dy));
      if(u.visible('slope'))rev+=g.slope?math(u,'slope','m = '+M.fraction(num(g.dy),num(g.dx))+' = '+fracHTML(g.slope)):ev(u,'slope',...direction(g));
      if(u.visible('direction'))rev+=ev(u,'direction',...direction(g));
      if(u.visible('collinear')){
        const yes=collinear(s),other=lineData(s.A,s.C);
        const msg=!s.third?b('先加入測試點 C。','Add the test point C first.'):yes===null?direction(g):eq(s.A,s.C)||eq(s.B,s.C)?b('C 與其中一個已知端點重合，所以在原直線上；重合的一對不能提供第二個斜率。','C coincides with an endpoint and lies on the line. The repeated pair cannot supply a second slope.'):
          g.type==='vertical'?b(yes?'三個 x 坐標相同，C 在垂直線 AB 上。':'C 的 x 坐標不同，所以不在垂直線 AB 上。',yes?'All three x-coordinates agree, so C lies on the vertical line AB.':'The x-coordinate of C differs, so C is off the vertical line AB.'):
          b('AB 的斜率 '+fracText(g.slope)+'；AC '+(other.slope?'的斜率 '+fracText(other.slope):'垂直')+'。'+(yes?'三點共線。':'三點不共線。'),'Slope AB = '+fracText(g.slope)+'; AC '+(other.slope?'has slope '+fracText(other.slope):'is vertical')+'. '+(yes?'The points are collinear.':'The points are not collinear.'));
        rev+=ev(u,'collinear',...msg);
      }
      const presets=row(...[['intro','原例','Original'],['flat','水平','Horizontal'],['vertical','垂直','Vertical'],['steep','接近垂直','Nearly vertical'],['coincide','重合','Coincident']].map(([id,z,e])=>u.button('pose',[z,e],id)));
      return G.workspace(u.svg(body,b('坐標直線與有向箭頭','Coordinate line and directed arrows'),W,H,'group'),controls)+presets+build+rev;
    }
  };
  const axesInit=()=>({mode:'intercepts',A:[-4,5],B:[2,1],P:[0,-2],Q:[2,-3],point:'A',ix:'0',iy:'0',numerical:'',steep:'',check:''});
  function interpreted(raw,axis){
    let t=String(raw??'').normalize('NFKC').replace(/−/g,'-').trim();
    const labeled=/^([xy])\s*(?:=|:)\s*(.*)$/i.exec(t);
    if(labeled){if(labeled[1].toLowerCase()!==axis)return null;t=labeled[2];}
    if(['all','infinite','infinitely many','所有','全部','無限多'].includes(t.toLowerCase()))return {kind:'all'};
    if(['none','no','沒有','無'].includes(t.toLowerCase()))return {kind:'none'};
    if(['undetermined','undefined','不確定','未定'].includes(t.toLowerCase()))return {kind:'undetermined'};
    const q=N.parse(t);
    if(q)return {kind:'one',q};
    if(!t.includes(','))return null;
    if(t.startsWith('(')&&t.endsWith(')'))t=t.slice(1,-1);
    const bits=t.split(',').map(x=>N.parse(x.trim()));
    if(bits.length!==2||!bits.every(Boolean)||bits[axis==='x'?1:0][0]!==0n)return null;
    return {kind:'one',q:bits[axis==='x'?0:1],labeled:true};
  }
  function interceptOK(raw,axis,target){
    const r=interpreted(raw,axis);return !!r&&r.kind===target.kind&&(r.kind!=='one'||N.same(r.q,target.q));
  }
  function axesPoints(s){
    if(s.mode==='compare')return [s.A,s.B,s.P,s.Q];
    const x=interpreted(s.ix,'x'),y=interpreted(s.iy,'y');
    const a=x?.kind==='one'&&Math.abs(val(x.q))<=600?[val(x.q),0]:null,b=y?.kind==='one'&&Math.abs(val(y.q))<=600?[0,val(y.q)]:null;
    const points=[s.A,s.B,a,b];
    if(s.fitCrossings){const g=lineData(s.A,s.B);if(g.ix.kind==='one')points.push([val(g.ix.q),0]);if(g.iy.kind==='one')points.push([0,val(g.iy.q)]);}
    return points;
  }
  function axesMove(s,k,xy){
    const points=axesPoints(s),v=fit(points),p=v.world(xy);
    if(k==='X'||k==='Y'){
      const axis=k.toLowerCase(),key='i'+axis,expected=lineData(s.A,s.B)[key],n=p[k==='X'?0:1];
      const value=expected.kind==='one'&&Math.abs(n-val(expected.q))*v.scale<=7?fracText(expected.q):String(Math.round(n*4)/4);
      return {...s,[key]:value,check:''};
    }
    return ['A','B','Q'].includes(k)?{...s,[k]:p.map(x=>snap(x)),check:''}:s;
  }
  function axesAct(s,k,v){
    if(k==='fit-crossings')return {...s,fitCrossings:!s.fitCrossings};
    if(k==='mode')return v==='compare'?{...axesInit(),mode:v,A:[-1,3],B:[1,-3],point:'Q'}:{...axesInit()};
    if(k==='pair-input'){const p=P.editablePair(v);return p?{...s,[s.point]:p,check:'',inputError:false}:{...s,inputError:true};}
    if(k==='point'||k==='numerical'||k==='steep'||k==='ix'||k==='iy')return {...s,[k]:v,check:''};
    if(k==='coordX'||k==='coordY'){const p=s[s.point].slice();p[k==='coordX'?0:1]=+v;return {...s,[s.point]:p,check:''};}
    if(k==='check')return {...s,check:v};
    if(k==='pose'){
      const pairs={intro:[[-4,5],[2,1]],flat:[[-3,2],[4,2]],vertical:[[3,-3],[3,4]],xaxis:[[-2,0],[3,0]],yaxis:[[0,-4],[0,3]],origin:[[-2,-3],[2,3]],coincide:[[1,2],[1,2]]};
      return {...axesInit(),A:pairs[v][0],B:pairs[v][1]};
    }return s;
  }
  const ord=(a,b)=>near(a,b)?'tie':a>b?'AB':'PQ';
  function orderSlope(s){
    const a=lineData(s.A,s.B),b=lineData(s.P,s.Q);
    if(!a.slope||!b.slope)return null;
    return {numerical:ord(val(a.slope),val(b.slope)),steep:ord(Math.abs(val(a.slope)),Math.abs(val(b.slope))),a:a.slope,b:b.slope};
  }
  const axisDescription={all:b('直線與該坐標軸重合，交點有無限多個。','The line coincides with this axis, giving infinitely many intersections.'),none:b('直線和該軸平行且不重合，沒有交點。','The line is parallel to this axis and distinct from it, so there is no crossing.'),
    undetermined:b('兩端點重合，未能決定哪條直線，截距未定。','The endpoints coincide, so the line and its intercepts are undetermined.')};
  function printIntercept(u,which,target){
    const axis=which==='ix'?'x':'y';
    if(target.kind!=='one')return ev(u,which,...axisDescription[target.kind]);
    return math(u,which,(axis==='x'?'y = 0　 x = ':'x = 0　 y = ')+fracHTML(target.q));
  }
  const axes={title:b('尋找全線的截距與比較斜率','Locate intercepts and compare slopes'),initial:axesInit,act:axesAct,move:axesMove,
    render(s,u){
      const pp=axesPoints(s),g=lineData(s.A,s.B),cmp=s.mode==='compare';
      const v=fit(pp),items=[{name:'A',p:s.A,drag:'A',color:C.teal},{name:'B',p:s.B,drag:'B',color:C.blue}];
      let body=grid(v)+line(v,s.A,s.B,C.teal);
      let ctl=select(u,'mode',b('調查','Investigation'),s.mode,[['intercepts',b('兩軸的截距','Axis intercepts')],['compare',b('數值大小與陡峭程度','Numerical order and steepness')]]);
      let rev='';
      if(cmp){
        body+=line(v,s.P,s.Q,C.orange);items.push({name:'P',p:s.P,color:C.orange},{name:'Q',p:s.Q,drag:'Q',color:C.orange});
        const o=orderSlope(s),choices=[['',b('選擇','Choose')],['AB','AB'],['PQ','PQ'],['tie',b('相同','Equal')],['unavailable',b('有直線或斜率未定','A line or slope is undefined')]];
        ctl+=note(u,'以固定點 P 作支點，拖動 Q。比較有號斜率和陡峭程度。','Pivot the second line around P by dragging Q. Compare signed slope with steepness.')+
          select(u,'numerical',b('哪條線的斜率較大？','Which slope is numerically greater?'),s.numerical,choices)+select(u,'steep',b('兩條非垂直線中哪條較陡？','Which of the two nonvertical lines is steeper?'),s.steep,choices)+u.button('check',b('檢查預測','Check predictions'),'compare');
        if(s.check==='compare'){
          const ok=o?s.numerical===o.numerical&&s.steep===o.steep:s.numerical==='unavailable'&&s.steep==='unavailable';
          ctl+=ev(u,'comparison-check',ok?'兩個判斷都正確。':'數值比較保留正負號；非垂直線的陡峭程度比較斜率的絕對值。',ok?'Both predictions are correct.':'Keep the sign for numerical order. Compare absolute slopes for steepness among nonvertical lines.');
        }
        rev=show(u,'compare','比較依據','Comparison evidence');
        if(u.visible('compare'))rev+=o?math(u,'compare','m<sub>AB</sub> = '+fracHTML(o.a)+'　m<sub>PQ</sub> = '+fracHTML(o.b))+ev(u,'order','較大斜率：'+(o.numerical==='tie'?'相同':o.numerical)+'；較陡：'+(o.steep==='tie'?'相同':o.steep)+'。','Greater signed slope: '+o.numerical+'. Steeper line: '+o.steep+'.'):
          ev(u,'compare','其中一條為垂直線或端點重合，不能比較兩個有限斜率。','At least one line is vertical or undetermined. Two finite slopes are unavailable.');
      }else{
        for(const axis of ['x','y']){
          const crossing=g['i'+axis];
          if(u.visible('i'+axis)&&crossing.kind==='one'){
            const coordinate=val(crossing.q),at=axis==='x'?[coordinate,0]:[0,coordinate],pixel=v.point(at);
            if(pixel[0]>=12&&pixel[0]<=W-12&&pixel[1]>=12&&pixel[1]<=H-12){
              body+='<circle cx="'+pixel[0]+'" cy="'+pixel[1]+'" r="9" fill="none" stroke="'+C.purple+'" stroke-width="2" pointer-events="none"/>';
            }
          }
        }
        ctl+=u.button('fit-crossings',s.fitCrossings?b('回到端點視野','Frame the defining points'):b('調整畫面至兩軸交點','Fit both axis crossings'));
        if(pp[2])items.push({name:'X',p:pp[2],drag:'X',color:C.orange});if(pp[3])items.push({name:'Y',p:pp[3],drag:'Y',color:C.purple});
        ctl+=note(u,'拖動 X 及 Y 到各坐標軸與整條直線的交點，也可輸入準確分數、對應坐標點、none（無）或 all（無限多）。','Move X and Y to the crossings of the full line with each axis. You can also enter exact fractions, matching axis points, none or all.')+
          ['x','y'].map(a=>'<label>'+M.escape(u.t(a+' 截距估計',a+'-intercept estimate'))+' <input type="text" size="11" maxlength="45" data-lab-control="i'+a+'" data-lab-draft value="'+M.escape(s['i'+a])+'"></label>'+u.button('check',['核對 '+a+' 截距','Check '+a+'-intercept'],a)).join('');
        if(s.check==='x'||s.check==='y'){
          const a=s.check,target=g['i'+a],ok=interceptOK(s['i'+a],a,target);
          ctl+=ev(u,'intercept-check',ok?'所選截距符合全直線。':'把另一坐標設為零，並將 AB 延伸至坐標軸。若直線未定，輸入「未定」。',
            ok?'That intercept agrees with the full line.':'Set the other coordinate to zero and extend AB to the axis. For an undetermined line, enter “undetermined”.');
        }
        rev=row(show(u,'ix','x 截距','x-intercept'),show(u,'iy','y 截距','y-intercept'),show(u,'derive','坐標為零的推理','Zero-coordinate reasoning'));
        if(u.visible('ix'))rev+=printIntercept(u,'ix',g.ix);if(u.visible('iy'))rev+=printIntercept(u,'iy',g.iy);
        if(u.visible('derive'))rev+=g.type==='ordinary'?ev(u,'derive','由 A'+pair(s.A)+' 出發，m = '+fracText(g.slope)+'。到 x 軸時垂直差是 '+num(-s.A[1])+'；到 y 軸時水平差是 '+num(-s.A[0])+'。',
          'Start at A'+pair(s.A)+' with m = '+fracText(g.slope)+'. At the x-axis the vertical change is '+num(-s.A[1])+'. At the y-axis the horizontal change is '+num(-s.A[0])+'.'):ev(u,'derive',...direction(g));
        rev+=row(...[['intro','原例','Original'],['flat','水平','Horizontal'],['vertical','垂直','Vertical'],['xaxis','沿 x 軸','On x-axis'],['yaxis','沿 y 軸','On y-axis'],['origin','過原點','Through origin'],['coincide','重合','Coincident']].map(([id,z,e])=>u.button('pose',[z,e],id)));
      }
      body+=pointMarks(v,items,u);
      const editable=cmp?{A:s.A,B:s.B,Q:s.Q}:{A:s.A,B:s.B};
      if(s.inputError)ctl+=note(u,...P.formatError);
      return G.workspace(u.svg(body,b('延伸直線的坐標圖','Coordinate plot of the full lines'),W,H,'group'),ctl+note(u,'A = '+pair(s.A)+'，B = '+pair(s.B)+(cmp?'，P = '+pair(s.P)+'，Q = '+pair(s.Q):''),
        'A = '+pair(s.A)+', B = '+pair(s.B)+(cmp?', P = '+pair(s.P)+', Q = '+pair(s.Q):''))+coords(u,editable,s.point))+rev;
    }
  };
  const int=(r,a,b)=>G.integer(r,a,b),pick=(r,list)=>list[int(r,0,list.length-1)];
  const banks=[['directed','compare'],['missing','vertical'],['intercepts','axis-cases']];
  const sameFraction=(x,t)=>N.same(N.parse(String(x??'').trim().replace(/−/g,'-')),t);
  const undefinedSlope=x=>/^(?:undefined|not defined|未定義|沒有定義)$/i.test(String(x??'').trim());
  const labelGiven=raw=>/^\s*[xy]\s*[:=]/i.test(String(raw))||String(raw).includes(',');
  function bothIntercepts(x,g){
    if(!Array.isArray(x))return false;
    if(interceptOK(x[0],'x',g.ix)&&interceptOK(x[1],'y',g.iy))return true;
    return labelGiven(x[0])&&labelGiven(x[1])&&interceptOK(x[0],'y',g.iy)&&interceptOK(x[1],'x',g.ix);
  }
  const interceptAnswer=k=>k.kind==='one'?fracText(k.q):k.kind;
  function fullPlot(u,p,segments){
    const v=fit(Object.values(p));return u.svg(grid(v)+segments.map(([a,b,color])=>line(v,p[a],p[b],color)).join('')+
      pointMarks(v,Object.entries(p).map(([name,q])=>({name,p:q})),u),b('題目中延伸的直線和已知坐標點','Full lines and coordinate points in the question'),W,H);
  }
  function generate(r,l,forced,first=false){
    const family=forced||pick(r,banks[l]),q={family};let p,segments=[];
    if(family==='directed'){
      const a=first?[3,1]:[int(r,-4,4),int(r,-4,4)],d=first?[-4,6]:[int(r,2,7)*pick(r,[-1,1]),int(r,1,7)*pick(r,[-1,1])],end=G.add(a,d),g=lineData(a,end);
      p={A:a,B:end};segments=[['A','B',C.teal]];
      q.prompt=b('由 A'+pair(a)+' 走向 B'+pair(end)+'。求有號斜率，再給出反向（B 至 A）所算的斜率。','Move from A'+pair(a)+' to B'+pair(end)+'. Find the signed slope, then find the slope computed in reverse from B to A.');
      q.fields=[['A → B','A → B'],['B → A','B → A']];q.answer=[fracText(g.slope),fracText(g.slope)];q.grade=x=>Array.isArray(x)&&x.every(v=>sameFraction(v,g.slope))&&x.length===2;
      q.hint=b('分子與分母使用同一個起點。反向後，兩個差的符號會同時改變。','Use the same starting point in both differences. Both signs reverse together.');
      q.diagnose=x=>Array.isArray(x)&&sameFraction(x[0],N.frac(g.slope[1],g.slope[0]))&&!N.same(g.slope,N.frac(g.slope[1],g.slope[0]))?
        b('你的分子和分母交換了。水平線的垂直差是 0，斜率應是 0。','Numerator and denominator are interchanged. For a horizontal line the vertical change and its slope are zero.'):Array.isArray(x)&&sameFraction(x[0],g.slope)&&sameFraction(x[1],N.frac(-g.slope[0],g.slope[1]))?b('反向時分子與分母都改變符號；兩者的商保持不變。','Reversing the trip flips both signs, so the quotient stays the same.'):q.hint;
      q.solution=b(num(d[1])+'/'+num(d[0])+' = '+fracText(g.slope)+'，反向後仍相同。',num(d[1])+'/'+num(d[0])+' = '+fracText(g.slope)+'. Reversing both changes leaves the quotient unchanged.');
    }else if(family==='compare'){
      const u=first?-3:int(r,1,5)*pick(r,[-1,1]),w=first?-1:int(r,1,5)*pick(r,[-1,1]),h=first?1:int(r,1,4),k=first?2:int(r,1,4);
      p={A:[-2,4],B:[-2+h,4+u],P:[1,-3],Q:[1+k,-3+w]};segments=[['A','B',C.teal],['P','Q',C.orange]];const o=orderSlope(p);
      q.prompt=b('A'+pair(p.A)+'、B'+pair(p.B)+'、P'+pair(p.P)+'、Q'+pair(p.Q)+'。比較 AB 和 PQ：何者的有號斜率較大？何者較陡？','A'+pair(p.A)+', B'+pair(p.B)+', P'+pair(p.P)+' and Q'+pair(p.Q)+'. Compare AB and PQ. Which signed slope is greater? Which line is steeper?');
      const options=[['AB','AB'],['PQ','PQ'],['tie',b('相同','Equal')]];q.fields=[b('較大斜率','Greater signed slope'),b('較陡','Steeper')];q.fieldChoices={0:options,1:options};q.answer=[o.numerical,o.steep];
      q.grade=x=>Array.isArray(x)&&x[0]===o.numerical&&x[1]===o.steep;
      q.hint=b('有號數值按照數線次序；陡峭程度使用斜率的絕對值。','Signed numbers follow number-line order. Steepness uses absolute slope.');
      q.solution=b('m(AB) = '+fracText(o.a)+'，m(PQ) = '+fracText(o.b)+'；較大者 '+(o.numerical==='tie'?'相同':o.numerical)+'，較陡者 '+(o.steep==='tie'?'相同':o.steep)+'。','m(AB) = '+fracText(o.a)+', m(PQ) = '+fracText(o.b)+'. Greater signed slope: '+o.numerical+'. Steeper: '+o.steep+'.');
    }else if(family==='missing'){
      const base=first?[-2,4]:[int(r,-5,2),int(r,-3,6)],dx=first?6:2*int(r,1,4),dy=first?-3:int(r,1,5)*pick(r,[-1,1]),end=G.add(base,[dx,dy]),offset=first?4:dx,yes=first||r()<.5;
      const cy=G.round(end[1]+(dy/dx)*offset+(yes?0:1),8),c=[end[0]+offset,cy],g=lineData(base,end),check=lineData(base,c);
      p={A:base,C:c,D:[end[0],0]};q.figure=u=>P.drawQuestion(u,p,[]);
      q.prompt=b('直線經過 A'+pair(base)+' 及 B('+num(end[0])+', k)，斜率 '+fracText(g.slope)+'；D 是 B 在 x 軸的投影。求 k，判斷 C'+pair(c)+' 是否共線，再給出 AC 的斜率作證。','A line through A'+pair(base)+' and B('+num(end[0])+', k) has slope '+fracText(g.slope)+'. D is the projection of B onto the x-axis. Find k, decide whether C'+pair(c)+' is on the line, and give slope AC as your check.');
      q.fields=[['k','k'],b('C 是否在 AB 上？','Does C lie on AB?'),b('AC 的斜率','Slope of AC')];q.fieldChoices={1:[['yes',b('是','Yes')],['no',b('否','No')]]};
      q.answer=[end[1],yes?'yes':'no',fracText(check.slope)];q.grade=x=>Array.isArray(x)&&sameFraction(x[0],f(end[1]))&&x[1]===q.answer[1]&&sameFraction(x[2],check.slope);
      q.hint=b('由 A 至 B 的垂直差是 m × 水平差；另計 AC 的斜率比較。','From A to B, vertical change equals slope times horizontal change. Compute the slope of AC separately.');
      q.diagnose=x=>Array.isArray(x)&&sameFraction(x[0],f(dy))&&end[1]!==dy?b('你算出的是垂直差。由 A 的 y 坐標開始，加上這個差才是 k。','That is the vertical change. Add it to the starting y-coordinate to obtain k.'):q.hint;
      q.solution=b('k = '+num(base[1])+' + ('+fracText(g.slope)+') × '+num(dx)+' = '+num(end[1])+'；AC 的斜率 '+fracText(check.slope)+'。','k = '+num(base[1])+' + ('+fracText(g.slope)+') × '+num(dx)+' = '+num(end[1])+'. Slope AC = '+fracText(check.slope)+'.');
    }else if(family==='vertical'){
      const x=int(r,-6,6),y=int(r,-6,1),dy=int(r,2,7),yes=r()<.5,c=[x+(yes?0:1),y+dy+1];
      p={A:[x,y],B:[x,y+dy],C:c};segments=[['A','B',C.teal]];
      q.prompt=b('A'+pair(p.A)+'、B'+pair(p.B)+'、C'+pair(c)+'。給出 AB 的斜率（若不能定義，輸入「未定義」），並根據三點的位置判斷 C 是否共線。','A'+pair(p.A)+', B'+pair(p.B)+' and C'+pair(c)+'. Give slope AB (enter “undefined” if appropriate), then decide whether C is collinear with A and B.');
      q.fields=[b('AB 的斜率','Slope AB'),b('C 是否共線？','Is C collinear?')];q.fieldChoices={1:[['yes',b('是','Yes')],['no',b('否','No')]]};q.answer=['undefined',yes?'yes':'no'];q.grade=x=>Array.isArray(x)&&undefinedSlope(x[0])&&x[1]===q.answer[1];
      q.hint=b('相同 x 坐標表示垂直線。另一點也要有這個 x 坐標。','Equal x-coordinates define a vertical line. Check the x-coordinate of the third point.');
      q.diagnose=x=>Array.isArray(x)&&sameFraction(x[0],zero)?b('這條線的水平差是零，除數為零，與水平線的零斜率不同。','Here the horizontal change is zero, so division is undefined. A horizontal line has slope zero.'):q.hint;
      q.solution=b('AB 垂直，斜率未定義。C 的 x 坐標'+(yes?'也是 ':'不是 ')+num(x)+'。','AB is vertical, so the slope is undefined. The x-coordinate of C '+(yes?'equals ':'differs from ')+num(x)+'.');
    }else{
      let a,end;
      if(family==='intercepts'){
        a=first?[-1,5]:[int(r,-5,1),int(r,1,7)];end=first?[5,1]:G.add(a,[int(r,3,8),int(r,1,6)*pick(r,[-1,1])]);
      }else{
        const k=pick(r,['x','y','horizontal','vertical','point']);
        const n=int(r,1,5)*pick(r,[-1,1]),m=int(r,2,6);
        [a,end]=k==='x'?[[-m,0],[m,0]]:k==='y'?[[0,-m],[0,m]]:k==='horizontal'?[[-m,n],[m,n]]:k==='vertical'?[[n,-m],[n,m]]:[[n,m],[n,m]];
      }
      const g=lineData(a,end);p={A:a,B:end};segments=[['A','B',C.teal]];
      q.prompt=b('由 A'+pair(a)+'、B'+pair(end)+' 求整條直線的 x 截距及 y 截距。可輸入截距值或相應的坐標點；調換次序時請標 x=、y=。特殊情況可用「無」、「無限多」、「未定」。',
        'From A'+pair(a)+' and B'+pair(end)+', determine the x- and y-intercepts of the full line. Enter values or matching axis points; label x= and y= if reversing the order. Use none, all or undetermined for exceptional cases.');
      q.fields=[b('x 截距（或註明另一軸）','x-intercept (or label the other axis)'),b('y 截距（或註明另一軸）','y-intercept (or label the other axis)')];q.answer=[interceptAnswer(g.ix),interceptAnswer(g.iy)];q.grade=x=>bothIntercepts(x,g);
      q.hint=b('求 x 截距時 y = 0，求 y 截距時 x = 0。交點可以在兩個給定點之外。','Set y = 0 for the x-intercept and x = 0 for the y-intercept. Extend the full line past the given points if necessary.');
      q.diagnose=x=>Array.isArray(x)&&interceptOK(x[0],'y',g.iy)&&interceptOK(x[1],'x',g.ix)?b('兩個數值的次序對調了。請依欄位填寫，或明確標示 x= 和 y=。','The values are in reverse order. Use the displayed fields or explicitly label x= and y=.'):q.hint;
      const word=(z,i)=>z.kind==='one'?fracText(z.q):({all:['無限多','infinitely many'],none:['無','none'],undetermined:['未定','undetermined']}[z.kind])[i];
      const x=word(g.ix,0),y=word(g.iy,0),m=g.slope&&fracText(g.slope);
      q.solution=g.type==='ordinary'?b('由 A'+pair(a)+' 出發，至 x 軸的垂直差為 '+num(-a[1])+'，用這個差除以斜率 '+m+'，水平差為 '+fracText(N.calc('÷',f(-a[1]),g.slope))+'，得 x = '+x+'。至 y 軸的水平差為 '+num(-a[0])+'，得 y = '+num(a[1])+' + ('+m+') × ('+num(-a[0])+') = '+y+'。',
        'From A'+pair(a)+', the vertical change to the x-axis is '+num(-a[1])+'. Divide by slope '+m+' to get the horizontal change '+fracText(N.calc('÷',f(-a[1]),g.slope))+', giving x = '+x+'. To the y-axis the horizontal change is '+num(-a[0])+', giving y = '+num(a[1])+' + ('+m+') × ('+num(-a[0])+') = '+y+'.'):
        b('x 截距：'+x+'；y 截距：'+y+'。','x-intercept: '+word(g.ix,1)+'. y-intercept: '+word(g.iy,1)+'.');
    }
    q.figure||=(u=>fullPlot(u,p,segments));q.diagnose||=()=>q.hint;return q;
  }
  const seen=[0,0,0],section={number:2,path:'9.2-slope',practiceText:P.formatText,title:b('直線的斜率','Slope of a Straight Line'),modules:[directed,axes],generate:(r,l)=>generate(r,l),
    practice(r,l){const list=banks[l],i=seen[l]++;return generate(r,l,list[i%list.length],i<list.length);}};
  (root.S3Coordinates||={})[2]=section;
  if(typeof module!=='undefined'&&module.exports)module.exports={section,lineData,lockPoint,walked,collinear,interpreted,axesPoints,orderSlope,interceptOK,bothIntercepts,generate,banks};
})(globalThis);
