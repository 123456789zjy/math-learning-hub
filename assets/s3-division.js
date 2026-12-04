(function(root){
  'use strict';
  const G=root.S1Planar,N=root.SchoolNumbers,M=root.MathRenderer,T=root.S3CoordinateTools,C=G.colors;
  const origin=[0,0],snap=n=>G.clamp(Math.round(n*2)/2,-12,12);
  const names=(keys)=>keys.map(k=>[k,[k,k]]);
  const caption=(u,zh,en)=>'<p class="lab-caption">'+u.t(zh,en)+'</p>';
  const show=(u,k,zh,en)=>u.reveal(k,[zh,en],['收起'+zh,'Hide '+en]);
  const result=(k,value)=>'<div data-lab-result data-division="'+k+'">'+value+'</div>';
  const equal=(a,b)=>G.near(a[0],b[0])&&G.near(a[1],b[1]);
  const reflect=(a,m)=>G.sub(G.mul(m,2),a);
  const coords=p=>G.pair(p.map(n=>G.round(n,4)));
  const reflectPoints=(s)=>s.mode==='inverse'?{A:s.A,B:s.B,M:s.M}:{A:s.A,B:s.B,M:G.lerp(s.A,s.B,s.t)};
  const onSegment=(a,b,q)=>{const d=G.sub(b,a);return G.dot(d,d)?G.clamp(G.dot(G.sub(q,a),d)/G.dot(d,d),0,1):0;};
  const P=root.S3DistancePlot;
  const view={...G.frame(222,178,12),bounds:{xmin:-16,xmax:15,ymin:-13,ymax:13}};
  function graph(points,edges,u,drags,extra=''){
    let pic=P.grid(view);
    for(const [a,b,c,dash] of edges)pic+=G.line(view,points[a],points[b],c||C.ink,2.4,dash);
    return pic+extra+P.pointMarks(view,Object.entries(points).map(([name,p])=>({
      name,p,drag:drags.includes(name)?name:undefined,color:['M','P','D'].includes(name)?C.orange:C.teal
    })),u);
  }
  function adjustPoint(s,k,val,allowed){
    if(k==='edit'&&allowed.includes(val))return {...s,edit:val};
    if(k!=='cx'&&k!=='cy'||!allowed.includes(s.edit)||!Number.isFinite(+val))return s;
    const p=s[s.edit].slice();p[k==='cx'?0:1]=snap(+val);
    return {...s,[s.edit]:p};
  }
  function edit(u,s,keys){
    const key=keys.includes(s.edit)?s.edit:keys[0];
    return P.select(u,'edit',['精確移動頂點','Move a vertex precisely'],key,names(keys))+
      u.range('cx',[key+' 的 x',key+' x'],s[key][0],-12,12,.5)+u.range('cy',[key+' 的 y',key+' y'],s[key][1],-12,12,.5);
  }
  function midpointAct(s,k,val){
    if(k==='mode'&&['find','inverse'].includes(val)){
      if(val===s.mode)return s;
      if(val==='inverse'){
        const m=G.midpoint(s.A,s.B);
        return {...s,mode:val,M:m,B:s.A.slice(),edit:'B'};
      }
      return {...s,mode:val,t:.25,pinned:false,edit:'A'};
    }
    if(k==='position'&&s.mode==='find'&&Number.isFinite(+val))return {...s,t:G.clamp(+val/100,0,1),pinned:false};
    if(k==='pin-half'&&s.mode==='find')return {...s,t:.5,pinned:true};
    const allowed=s.mode==='find'?['A','B']:['A','M','B'];
    const q=adjustPoint(s,k,val,allowed);
    if(q!==s&&s.mode==='inverse'&&!equal(reflect(q.A,q.M),reflect(s.A,s.M))){
      // Keep a constructible target within the working coordinate range.
      if(reflect(q.A,q.M).some(v=>Math.abs(v)>12))return {...s,limit:true};
    }
    return q===s?s:{...q,limit:false};
  }
  const midpoint={
    title:['尋找與還原中點','Find and reverse a midpoint'],fragment:'midpoint',initial:()=>({mode:'find',A:[-4,1],B:[6,5],M:[1,3],edit:'A',t:.27,pinned:false}),act:midpointAct,
    move(s,k,screen){
      const q=view.world(screen);
      if(k==='M'&&s.mode==='find')return {...s,t:onSegment(s.A,s.B,q),pinned:false};
      if(!['A','B','M'].includes(k))return s;
      const point=q.map(snap),newState={...s,[k]:point,edit:k};
      if(s.mode==='inverse'&&reflect(newState.A,newState.M).some(v=>Math.abs(v)>12))return {...s,limit:true};
      return {...newState,limit:false};
    },
    render(s,u){
      const p=reflectPoints(s),middle=G.midpoint(p.A,p.B),ok=equal(middle,p.M),collapsed=equal(p.A,p.B);
      let marks='';
      if(u.visible('equal')&&ok&&!collapsed)marks=G.tick(view,p.A,p.M,1,C.purple)+G.tick(view,p.M,p.B,1,C.purple);
      if(u.visible('projection'))marks+=G.line(view,p.M,[p.M[0],0],C.blue,1.6,'4 4')+G.line(view,p.M,[0,p.M[1]],C.purple,1.6,'4 4');
      const svg=u.svg(graph(p,[['A','B']],u,['A','B','M'],marks),['坐標平面與中點試作','Coordinate plane and candidate midpoint'],448,362,'group');
      let ctl=P.select(u,'mode',['建構任務','Construction'],s.mode,[['find',['在 AB 上找中點','Find the midpoint of AB']],['inverse',['由 A、M 還原 B','Recover B from A and M']]])+
        caption(u,s.mode==='find'?'把 M 拖到兩段等長的位置。只把 B 向右移兩格，中點要移多少？':'保持 A 和 M，將 B 移到 M 的另一邊，使 M 成為中點。',
          s.mode==='find'?'Slide M until the two lengths agree. If B alone moves two spaces right, how far must the midpoint move?':'Keep A and M fixed. Place B beyond M so that M becomes the midpoint.')+
        u.math('A '+coords(p.A)+'　　 '+(s.mode==='find'?'B '+coords(p.B):'M '+coords(p.M)))+edit(u,s,s.mode==='find'?['A','B']:['A','M','B']);
      if(s.mode==='find')ctl+=u.range('position',['M 在全段的位置（%）','M along the segment (%)'],G.round(s.t*100,2),0,100,.01)+G.actions(u.button('pin-half',['將 M 鎖在等分點','Lock M at equal distances'],undefined,s.pinned));
      if(s.limit)ctl+=caption(u,'還原的 B 須在本圖的 ±12 範圍內。請讓 A 和 M 靠近一些。','The recovered B must fit the working range ±12. Bring A and M closer.');
      ctl+=G.actions(show(u,'equal','檢查等分','Test bisection')+show(u,'projection','坐標投影','Coordinate projections')+show(u,'rule','坐標關係','Coordinate rule'));
      if(u.visible('equal'))ctl+=result('equal',collapsed&&ok?u.t('端點重合，坐標中點仍是同一點。','Coincident endpoints have the same coordinate midpoint.'):
        ok?u.t('AM 與 MB 長度相等，M 位於兩端點的中間。','AM and MB have equal length and M lies halfway between the endpoints.'):
        u.t('兩個有向步 A→M 和 M→B 尚未相同。比較兩步的橫向及縱向位移。','The directed steps A→M and M→B differ. Compare their horizontal and vertical changes.'));
      if(u.visible('projection'))ctl+=result('projection',u.math('M '+coords(p.M)));
      if(u.visible('rule'))ctl+=result('rule',s.mode==='find'?u.math('M = ('+M.fraction('x₁ + x₂','2')+', '+M.fraction('y₁ + y₂','2')+') = '+coords(middle)):
        u.math('B = M + (M − A) = '+coords(reflect(p.A,p.M))));
      return G.workspace(svg,ctl);
    }
  };
  const quad={
    title:['從對角線找第四個頂點','Recover the fourth vertex'],fragment:'bisect-diagonals',
    initial:()=>({A:[-3,1],B:[2,0],C:[4,5],D:[-2,3],edit:'D',diagonal:''}),
    act(s,k,val){
      if(k==='diagonal'&&['AC','AB','BC',''].includes(val))return {...s,diagonal:val};
      const next=adjustPoint(s,k,val,['A','B','C','D']);
      return this.withinGrid(s,next);
    },
    withinGrid(s,next){
      const target=G.sub(G.add(next.A,next.C),next.B);
      return target.some(x=>Math.abs(x)>12)?{...s,limit:true}:{...next,limit:false};
    },
    move(s,k,screen){
      return ['A','B','C','D'].includes(k)?this.withinGrid(s,{...s,[k]:view.world(screen).map(snap),edit:k}):s;
    },
    render(s,u){
      const p={A:s.A,B:s.B,C:s.C,D:s.D},mid=G.midpoint(p.A,p.C),other=G.midpoint(p.B,p.D),proper=Math.abs(G.cross(G.sub(p.B,p.A),G.sub(p.C,p.B)))>G.epsilon;
      const valid=proper&&equal(mid,other),good=s.diagonal==='AC',edges=[['A','B'],['B','C'],['C','D',C.thin,'4 4'],['D','A',C.thin,'4 4']];
      if(s.diagonal)edges.push([s.diagonal[0],s.diagonal[1],good?C.teal:C.orange,'5 3']);
      let extra='';
      if(good&&u.visible('mid')){p.M=mid;extra+=G.tick(view,p.A,p.M,1,C.teal)+G.tick(view,p.M,p.C,1,C.teal);}
      if(good&&u.visible('test'))edges.push(['B','D',C.purple,'5 3']);
      let ctl=caption(u,'A、B、C、D 依次圍成平行四邊形。選一條已知對角線，拖動 D，使另一條對角線也以同一點為中點。',
        'A, B, C, D are consecutive vertices. Select the known diagonal, then place D so that the other diagonal has the same midpoint.')+
        u.math('A '+coords(s.A)+'　　 B '+coords(s.B)+'　　 C '+coords(s.C))+
        P.select(u,'diagonal',['哪條已知線段是對角線？','Which known segment is a diagonal?'],s.diagonal,[['',['選線段','Choose segment']],...names(['AB','AC','BC'])])+edit(u,s,['A','B','C','D']);
      if(s.limit)ctl+=caption(u,'第四個頂點須在操作範圍 ±12 內，請把前三點移近一些。','Keep the fourth vertex in the working range ±12 by bringing the first three closer.');
      if(s.diagonal&&!good)ctl+=caption(u,'這兩個頂點在邊界上相鄰。沿 A、B、C、D 的次序尋找不相鄰的已知頂點。','Those vertices are neighbours. Look for non-adjacent known vertices in the given boundary order.');
      ctl+=G.actions(show(u,'mid','所選線段中點','Selected midpoint')+show(u,'test','比較兩中點','Compare midpoints'));
      if(u.visible('mid')&&s.diagonal)ctl+=result('mid',u.math(s.diagonal+'　M = '+coords(G.midpoint(p[s.diagonal[0]],p[s.diagonal[1]]))));
      if(u.visible('test'))ctl+=result('test',!proper?u.t('前三個頂點共線，無法構成具有面積的平行四邊形。','The first three vertices are collinear; they cannot give a positive-area parallelogram.'):
        good?u.math('AC　'+coords(mid)+'　　 BD　'+coords(other))+u.t(valid?'兩條對角線互相平分。':'令兩個中點重合，再檢驗。',valid?'The diagonals bisect one another.':'Move the two midpoints into coincidence and test again.'):
        u.t('先辨認已知的對角線。','Identify the known diagonal first.'));
      return G.workspace(u.svg(graph(p,edges,u,['A','B','C','D'],extra),['用兩條對角線還原頂點','Reconstruct a vertex using diagonal midpoints'],448,362,'group'),ctl);
    }
  };
  function crossing(a,b,axis){
    if(equal(a,b))return {kind:'point'};
    const j=axis==='x'?1:0,change=b[j]-a[j];
    if(!change)return {kind:a[j]===0?'whole':'none'};
    const t=-a[j]/change;
    if(t<0||t>1)return {kind:'none'};
    return {kind:t===0||t===1?'endpoint':'inside',t,point:G.lerp(a,b,t)};
  }
  const ratioChoices=[['ratio',['指定比例','Given ratio']],['thirds',['三等分','Trisection']],['axis',['坐標軸交點','Axis crossing']]];
  function dividerAct(s,k,v){
    if(k==='brief'&&ratioChoices.some(([id])=>id===v))return {...s,brief:v};
    if(k==='coordinate-axis'&&['x','y'].includes(v))return {...s,axis:v};
    if(k==='r'||k==='s'){
      const n=Number(v);
      return Number.isInteger(n)&&n>0&&n<=12?{...s,[k]:n}:s;
    }
    if(k==='set-ratio')return {...s,t:s.r/(s.r+s.s)};
    if(k==='stage'&&['P','Q'].includes(v))return {...s,stage:v};
    if(k==='third'&&s.brief==='thirds')return {...s,[s.stage==='P'?'t':'q']:s.stage==='P'?1/3:2/3};
    if(k==='crossing'&&s.brief==='axis'){
      const c=crossing(s.A,s.B,s.axis);
      return c.point?{...s,t:c.t}:s;
    }
    if(k==='along'&&Number.isFinite(+v))return {...s,[s.brief==='thirds'&&s.stage==='Q'?'q':'t']:G.clamp(+v/100,0,1)};
    if(k==='reverse'&&['same-rule','same-point'].includes(v)){
      if(v==='same-rule')return {...s,A:s.B,B:s.A};
      return {...s,A:s.B,B:s.A,r:s.s,s:s.r,t:1-s.t,q:1-s.q};
    }
    if(k==='vertical')return {...s,A:[2,7],B:[2,-8],t:.22,q:.72};
    return adjustPoint(s,k,v,['A','B']);
  }
  const divider={
    title:['內分點、三等分與截點','Divide, trisect and locate an intercept'],fragment:'internal-division',
    initial:()=>({A:[-6,-2],B:[9,8],r:2,s:3,t:.62,q:.8,brief:'ratio',stage:'P',axis:'x',edit:'A'}),act:dividerAct,
    move(s,k,screen){
      const pt=view.world(screen);
      if(k==='P'||k==='Q')return {...s,[k==='P'?'t':'q']:onSegment(s.A,s.B,pt),stage:k};
      return k==='A'||k==='B'?{...s,[k]:pt.map(snap),edit:k}:s;
    },
    render(s,u){
      const p={A:s.A,B:s.B,P:G.lerp(s.A,s.B,s.t)},thirds=s.brief==='thirds',same=equal(s.A,s.B);
      if(thirds)p.Q=G.lerp(s.A,s.B,s.q);
      const actual=thirds&&s.stage==='Q'?s.q:s.t,pt=thirds&&s.stage==='Q'?p.Q:p.P;
      let extra='';
      if(u.visible('x'))extra+=G.line(view,s.A,[pt[0],s.A[1]],C.blue,3,'5 3')+G.line(view,[pt[0],s.A[1]],pt,C.thin,1.2,'3 3');
      if(u.visible('y'))extra+=G.line(view,[pt[0],s.A[1]],pt,C.purple,3,'5 3');
      if(u.visible('parts')&&!same){
        const parts=thirds?3:s.r+s.s;
        for(let i=1;i<parts;i++)extra+=G.point(view,G.lerp(s.A,s.B,i/parts),C.blue,3);
      }
      const graphSvg=u.svg(graph(p,[['A','B']],u,Object.keys(p),extra),['線段上的可動內分點','Movable internal division points'],448,362,'group');
      let ctl=P.select(u,'brief',['建構任務','Construction'],s.brief,ratioChoices);
      if(s.brief==='ratio')ctl+=caption(u,'將 P 移到 AP ∶ PB = '+s.r+' ∶ '+s.s+' 的位置。先估計它較接近哪個端點。',
        'Place P so that AP ∶ PB = '+s.r+' ∶ '+s.s+'. Predict which endpoint is closer.')+
        u.range('r',['AP 份數','Parts for AP'],s.r,1,12)+u.range('s',['PB 份數','Parts for PB'],s.s,1,12);
      if(thirds)ctl+=caption(u,'由 A 出發，先放 P 再放 Q，使 AP、PQ、QB 三段一樣長。','Starting from A, place P then Q to make AP, PQ and QB equal.')+
        P.select(u,'stage',['操作哪一點？','Point to place'],s.stage,names(['P','Q']));
      if(s.brief==='axis')ctl+=P.select(u,'coordinate-axis',['尋找相交的坐標軸','Axis to intersect'],s.axis,names(['x','y']))+
        caption(u,'移動 P 到線段和所選坐標軸的交點。可以沒有交點，也可以有多個。','Move P onto the selected axis while keeping it on AB. The segment may have no intersection or more than one.');
      ctl+=u.math('A '+coords(s.A)+'　　 B '+coords(s.B))+edit(u,s,['A','B'])+
        u.range('along',['在全段的位置（%）','Position along the segment (%)'],G.round(actual*100,2),0,100,.01)+
        G.actions(u.button('vertical',['垂直線段','Vertical segment'])+
          (s.brief==='ratio'?u.button('set-ratio',['精確置於指定比例','Snap to the given ratio']):
            thirds?u.button('third',['吸附到指定三等分點','Snap to this trisection point']):u.button('crossing',['吸附至交點','Snap to intersection'])));
      if(s.brief==='ratio')ctl+=G.actions(u.button('reverse',['交換端點，保持比例','Reverse ends, keep the ratio'],'same-rule')+
        u.button('reverse',['交換端點，同時反轉比例','Reverse ends and swap the ratio'],'same-point'));
      ctl+=G.actions(show(u,'parts','等份刻度','Equal subdivisions')+show(u,'x','橫向位移','Horizontal change')+
        show(u,'y','縱向位移','Vertical change')+show(u,'test','檢查建構','Test construction')+show(u,'coordinates','求坐標','Recover coordinates'));
      if(u.visible('x'))ctl+=result('x',u.math('Δx = '+num3(pt[0]-s.A[0])));
      if(u.visible('y'))ctl+=result('y',u.math('Δy = '+num3(pt[1]-s.A[1])));
      if(u.visible('test')){
        const c=crossing(s.A,s.B,s.axis),ok=thirds?G.near(s.t,1/3)&&G.near(s.q,2/3):G.near(s.t,s.r/(s.r+s.s));
        let msg;
        if(same)msg=u.t('兩個端點重合，沒有正長度可供內分。','The endpoints coincide, so there is no positive length to divide.');
        else if(s.brief==='axis'){
          const messages={none:['這條線段沒有與該軸相交。','This segment misses the selected axis.'],whole:['整條線段都在軸上，有無限多個交點。','The entire segment lies on the axis and has infinitely many intersections.'],
            endpoint:['交點在端點，所以不在嚴格內部。','The axis meets an endpoint, outside the strict interior.'],
            inside:equal(p.P,c.point||origin)?['P 正好是內部交點。','P is the internal crossing.']:['移動 P，使對應坐標為零。','Move P until the appropriate coordinate vanishes.']};
          msg=u.text(messages[c.kind]);
        }else if(s.t===0||s.t===1)msg=u.t('P 位於端點，其中一段長度為零。','P is at an endpoint; one part has zero length.');
        else if(thirds)msg=u.t(ok?'三段依序等長。':'由 A 起比較 AP、PQ、QB 的長度與次序。',ok?'All three lengths match in order.':'Compare AP, PQ and QB in order from A.');
        else msg=u.t(ok?'P 的位置符合指定比例。':'P 尚未按指定比例內分 AB。',ok?'P divides AB in the requested ratio.':'P does not yet divide AB in the requested ratio.');
        ctl+=result('test',msg);
      }
      if(u.visible('coordinates')){
        ctl+=result('coordinates',u.math((thirds?s.stage:'P')+' = A + t(B − A) ≈ '+coords(pt)+'　　 t ≈ '+num3(actual))+
          (s.brief==='ratio'&&!same?u.math('t⁎ = '+M.fraction(String(s.r),s.r+' + '+s.s)+'　　 P⁎ = '+M.fraction(s.s+'A + '+s.r+'B',s.r+' + '+s.s)+' ≈ '+coords(G.lerp(s.A,s.B,s.r/(s.r+s.s)))):'')+
          (s.brief==='ratio'&&!same?caption(u,'P⁎ 是按指定比例建構的目標位置。以全段份數作分母。','P⁎ denotes the target division. The denominator counts parts of the whole segment.'):''));
      }
      return G.workspace(graphSvg,ctl);
    }
  };
  const num3=n=>G.number(G.round(n,3));
  const xy=(a,b)=>[a,b],point=G.pair;
  const grading=(fields,check)=>r=>Array.isArray(r)&&r.length===fields.length&&check(r);
  function practice(rng,level,variant=G.integer(rng,0,1)){
    const pick=(a,b)=>G.integer(rng,a,b),a=xy(pick(-9,-2),pick(-7,5)),dx=pick(2,7),dy=pick(2,6)*(pick(0,1)?1:-1);
    const b=G.add(a,[dx,dy]),m=G.midpoint(a,b);
    let prompt,figure,fields,fieldChoices,hint,solution,check;
    const figureOf=(pts,edges)=>u=>G.labelledFigure(u,['題目的線段與頂點','Segments and points in the question'],pts,[],edges);
    if(level===0&&!variant){
      const shift=pick(1,9)*(pick(0,1)?1:-1);
      prompt=['A = '+point(a)+'，B = '+point(b)+'。求中點 M。若只把 B 的 x 坐標加上 '+G.number(shift)+'，M 的水平有向位移是多少？向右為正。',
        'A = '+point(a)+' and B = '+point(b)+'. Find their midpoint M. Add '+shift+' to the x-coordinate of B alone. Give the signed horizontal change of M, with right positive.'];
      figure=figureOf({A:a,B:b},['AB']);fields=[['M (x, y)','M (x, y)'],['水平有向位移','Signed horizontal change']];
      check=r=>T.samePair(r[0],m)&&G.gradeNumber(r[1],shift/2);
      hint=['橫、縱坐標分別取平均。只有 B 移動時，兩個橫坐標之和改變多少？','Average matching coordinates. How much does the sum of the two x-coordinates change when only B moves?'];
      solution=['M = '+point(m)+'。橫坐標之和改變 '+G.number(shift)+'，故平均值改變 '+G.number(shift/2)+'。','M = '+point(m)+'. The x-coordinate sum changes by '+shift+', so its mean changes by '+shift/2+'.'];
    }else if(level===0){
      prompt=['A = '+point(a)+'，中點 M = '+point(m)+'。求另一端點 B，並給出從 A 至 M 的水平變化（向右為正）。',
        'A = '+point(a)+' and midpoint M = '+point(m)+'. Find the other endpoint B and give the signed horizontal change from A to M (right positive).'];
      figure=figureOf({A:a,M:m},['AM']);fields=[['B (x, y)','B (x, y)'],['水平變化','Horizontal change']];
      check=r=>T.samePair(r[0],b)&&G.gradeNumber(r[1],dx/2);
      hint=['從 M 再走一次 A 到 M 的同一步。','Starting at M, repeat the same coordinate changes used to reach it from A.'];
      solution=['A 至 M 的水平變化是 '+G.number(dx/2)+'。把同一橫、縱變化加到 M，得 B = '+point(b)+'。','The horizontal change to M is '+G.number(dx/2)+'. Repeat both coordinate changes after M to reach B = '+point(b)+'.'];
    }else if(level===1&&!variant){
      const r=pick(2,5),s=pick(1,5),p=G.add(a,[dx,dy]);
      const target=[[a[0]*r+dx*(r+s),r],[a[1]*r+dy*(r+s),r]],end=target.map(([n,d])=>n/d);
      prompt=['A = '+point(a)+'，內分點 P = '+point(p)+'，AP ∶ PB = '+r+' ∶ '+s+'。求 AP 佔 AB 的分數及 B 的準確坐標。',
        'A = '+point(a)+', internal point P = '+point(p)+' and AP ∶ PB = '+r+' ∶ '+s+'. Give AP as a fraction of AB, then the exact coordinates of B.'];
      figure=figureOf({A:a,P:p,B:end},['AB']);fields=[['AP ÷ AB','AP ÷ AB'],['B (x, y)','B (x, y)']];
      check=x=>N.same(N.parse(x[0]),N.frac(r,r+s))&&T.samePair(x[1],target);
      hint=['先數出 AB 的全部份數，再將 A 至 P 的橫、縱步長放大。','Count all parts of AB. Then scale both coordinate changes from A to P.'];
      const exact=target.map(([n,d])=>{const [v,w]=N.frac(n,d);return w===1n?String(v):v+' ÷ '+w;});
      solution=['AP 佔 '+r+' ÷ '+(r+s)+'；將 AP 的步長乘 '+(r+s)+' ÷ '+r+'，得 B = ('+exact.join(', ')+')。',
        'AP occupies '+r+' ÷ '+(r+s)+' of AB. Scale its step by '+(r+s)+' ÷ '+r+' to obtain B = ('+exact.join(', ')+').'];
    }else if(level===1){
      const c=G.add(b,[-dy,dx+pick(1,3)]),mid=G.midpoint(a,c),d=reflect(b,mid);
      prompt=['平行四邊形 ABCD 的頂點依次為 A = '+point(a)+'、B = '+point(b)+'、C = '+point(c)+'、D 待定。寫出已知對角線 AC 的中點及 D 的坐標。',
        'Parallelogram ABCD has consecutive vertices A = '+point(a)+', B = '+point(b)+', C = '+point(c)+' and unknown D. Find the midpoint of diagonal AC and then D.'];
      figure=figureOf({A:a,B:b,C:c},['AB','BC']);fields=[['AC 中點','Midpoint of AC'],['D (x, y)','D (x, y)']];
      check=x=>T.samePair(x[0],mid)&&T.samePair(x[1],d);
      hint=['另一條對角線也通過同一中點。哪個端點要從這個中點反射？','Both diagonals share a midpoint. Which other endpoint should be reflected through it?'];
      solution=['AC 中點是 '+point(mid)+'。由中點向 B 的相反方向走等距，得到 D = '+point(d)+'。',
        'The midpoint of AC is '+point(mid)+'. Reflect B through this midpoint to obtain D = '+point(d)+'.'];
    }else if(!variant){
      const r=pick(1,6),s=pick(1,5),h=pick(1,4),stepX=pick(1,3),axis=pick(0,1)?'x':'y',other=axis==='x'?'y':'x';
      const pointOn=(a,b)=>axis==='x'?[a,b]:[b,a],a=pointOn(-r*stepX+dx,-r*h),b=pointOn(s*stepX+dx,s*h),p=pointOn(dx,0);
      prompt=['A = '+point(a)+'，B = '+point(b)+'，線段 AB 與 '+axis+' 軸交於 P。求 AP ÷ PB 的準確值、P 的坐標，並選出在該軸上等於零的坐標。',
        'A = '+point(a)+' and B = '+point(b)+'. Segment AB crosses the '+axis+'-axis at P. Give AP ÷ PB exactly, the coordinates of P, and the coordinate that vanishes on this axis.'];
      figure=figureOf({A:a,B:b},['AB']);fields=[['AP ÷ PB','AP ÷ PB'],['P (x, y)','P (x, y)'],['該軸上的零坐標','Zero coordinate on the axis']];
      fieldChoices=[null,null,names(['x','y'])];check=x=>N.same(N.parse(x[0]),N.frac(r,s))&&T.samePair(x[1],p)&&x[2]===other;
      hint=['比較兩個端點到指定坐標軸的垂直距離。','Compare the perpendicular distances from the two endpoints to the specified axis.'];
      solution=[other+' 坐標的變化給出 AP ∶ PB = '+r+' ∶ '+s+'。把分割比例用於另一坐標，得 P = '+point(p)+'。',
        'The '+other+'-coordinate changes give AP ∶ PB = '+r+' ∶ '+s+'. Apply that division ratio on the other coordinate to find P = '+point(p)+'.'];
    }else{
      const a=[pick(4,10),pick(-8,-1)],b=[pick(-8,1),pick(2,9)],first=a.map((n,i)=>[2*n+b[i],3]),second=a.map((n,i)=>[n+2*b[i],3]);
      prompt=['A = '+point(a)+'，B = '+point(b)+'。由 B 出發，將 BA 三等分。寫出依次遇到的兩個內分點的準確坐標。',
        'A = '+point(a)+' and B = '+point(b)+'. Trisect BA starting from B. Give the exact coordinates of its two internal division points in the order encountered.'];
      figure=figureOf({A:a,B:b},['AB']);fields=[['從 B 遇到的第一點','First point from B'],['第二點','Second point']];
      check=x=>T.samePair(x[0],second)&&T.samePair(x[1],first);
      hint=['以 B 為起點，把指向 A 的橫縱位移各分成三份。依次走一步、兩步。','Start at B. Divide the horizontal and vertical changes towards A by three, and take one step and then two.'];
      const print=p=>'('+p.map(([n,d])=>{const [a,b]=N.frac(n,d);return b===1n?String(a):a+' ÷ '+b;}).join(', ')+')';
      solution=['兩個三等分點從 B 起依次是 '+print(second)+'、'+print(first)+'。','Starting from B the trisection points are '+print(second)+' and '+print(first)+'.'];
    }
    return {prompt,fields,fieldChoices,figure,hint,solution,grade:grading(fields,check)};
  }
  const visits=[0,0,0];root.S3Coordinates||={};
  root.S3Coordinates[4]={modules:[midpoint,quad,divider],generate:practice,practice:(rng,l)=>practice(rng,l,visits[l]++%2)};
  if(typeof module!=='undefined'&&module.exports)module.exports={midpoint,quad,divider,crossing,onSegment,reflect,practice,view};
})(globalThis);
