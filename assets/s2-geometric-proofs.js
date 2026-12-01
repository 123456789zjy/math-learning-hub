(function(root){
  const G=root.S1Planar,C=G.colors, V=G.frame(320,175,34);
  const a=(u,zh,en)=>'<p>'+u.t(zh,en)+'</p>';
  const show=(u,k,zh,en)=>u.reveal(k,[zh,en],['收起'+zh,'Hide '+en]);
  const btn=(u,k,v,zh,en,on)=>u.button(k,[zh,en],v,on);
  const svg=(u,body,title)=>u.svg(body,title,640,350,'group');
  const n=x=>G.number(G.round(x,2));
  const scale=(u,s,key,title,min,max,step=1)=>u.range(key,title,s[key],min,max,step);
  function labeled(p,i,name,off){return G.label(V,p[i],name,C.ink,19,off||[0,-16]);}
  function triangle(p,names='ABC',color=C.teal){
    const center=G.mul(p.reduce(G.add,[0,0]),1/3);
    return G.poly(V,p,color,color,.07)+p.map((q,i)=>{const v=G.sub(q,center),len=G.norm(v);return labeled(p,i,names[i],[14*v[0]/len,-14*v[1]/len]);}).join('');
  }
  const mark=(p,key,u,zh,en)=>G.mark(V,p,key,C.orange,u.t(zh,en));
  const tan=d=>Math.tan(G.radians(d));
  function intersect(lineY,slope,d){const x=lineY/(tan(d)-slope);return [x,tan(d)*x];}
  function lineDiagram(s,u){
    const m=s.lock?0:tan(s.tilt),phi=s.lock?0:s.tilt;
    const U=intersect(1.35,0,s.theta),D=intersect(-1.35,m,s.theta),H=G.at(U,s.theta,1.6);
    let body=G.line(V,[-6,1.35],[6,1.35],C.teal,3)+G.line(V,[-6,-1.35-6*m],[6,-1.35+6*m],C.blue,3)+G.line(V,G.at(U,s.theta,2.4),G.at(D,s.theta+180,2.2),C.ink,3);
    body+=G.label(V,[4,1.8],s.lock?'ℓ ∥ m':'ℓ',C.ink,17)+G.label(V,[4,-1.35+4*m-.4],'m',C.blue,18);
    const A=s.theta,B=s.theta-phi;
    const angles=[[U,0,A],[D,phi,B],[D,phi+180,B],[U,s.theta,180-A]];
    angles.forEach(([p,start,span],i)=>{
      if(s.pick.includes(i))body+=G.wedge(V,p,start,span,.78,i%2?C.purple:C.orange,true);
      body+=G.label(V,G.at(p,start+span/2,1.04),String(i+1),C.ink,17);
    });
    return body+mark(H,'turn',u,'轉動截線','Rotate transversal');
  }
  const lines={
    title:['由角的位置選擇論據','Choose evidence by angle position'],
    initial:()=>({lock:true,tilt:14,theta:62,pick:[],reason:''}),
    act(s,k,v){
      if(k==='lock')return {...s,lock:!s.lock,reason:''};
      if(k==='pick'){const j=Number(v);return {...s,pick:s.pick.includes(j)?s.pick.filter(i=>i!==j):[...s.pick,j].slice(-2),reason:''};}
      if(k==='reason')return {...s,reason:v};
      if(['theta','tilt'].includes(k))return {...s,[k]:Number(v)};
    },
    move(s,k,pt){
      const U=intersect(1.35,0,s.theta),v=G.sub(V.world(pt),U);
      return {...s,theta:G.clamp(Math.round(G.bearing(v)),40,125)};
    },
    render(s,u){
      const pair=s.pick.slice().sort().join(''),reasons={'01':'cor','12':'vertical','03':'linear'};
      const required=reasons[pair],valid=s.reason===required&&(required!=='cor'||s.lock||s.tilt===0);
      const verdict=s.reason?(valid?(s.reason==='linear'?a(u,'兩角的非共用臂成一直線，故和為 180°。','The non-common arms form a straight line, so the angles total 180°.'):
        a(u,(s.reason==='cor'?'兩線平行，所選同位角相等。':'共頂點的兩對反向射線形成相等的對頂角。'),(s.reason==='cor'?'Parallel lines give equal corresponding angles.':'Opposite ray pairs at one intersection form equal vertical angles.'))):
        a(u,'這個理由不能單憑目前已知條件證明所選兩角的關係。檢查交點、相對位置及平行條件。','This reason does not prove the relation from the current givens. Check the intersections, positions and parallel condition.')):'';
      const extension=valid&&s.reason==='cor'?show(u,'deduce','連接另一個角','Connect a third angle')+
        (u.visible('deduce')?u.math('∠4 = 180° − ∠1 = 180° − ∠2')+
          a(u,'∠1 與 ∠4 的非共用臂在同一直線上。用剛證明相等的 ∠2 代替 ∠1。','The non-common arms of angles 1 and 4 form a straight line. Substitute the equal angle 2 for angle 1.'): ''):'';
      const shown=valid&&s.reason==='cor'&&u.visible('deduce')?{...s,pick:[...s.pick,3]}:s;
      return G.workspace(svg(u,lineDiagram(shown,u),this.title),
        a(u,'選一對角，再提出使它們相等或互補的理由。只轉動截線後，理由還成立嗎？','Select two angles and a reason for equality or supplementarity. Does that reason survive a turn?')+
        btn(u,'lock',null,s.lock?'解除平行':'恢復平行',s.lock?'Unlock parallelism':'Restore parallelism')+
        scale(u,s,'theta',['截線角度','Transversal angle'],40,125)+(s.lock?'':scale(u,s,'tilt',['下線傾角','Lower line tilt'],-16,16))+
        [0,1,2,3].map(i=>u.button('pick','∠'+(i+1),i,s.pick.includes(i))).join('')+
        [['cor','同位角','Corresponding'],['vertical','對頂角','Vertically opposite'],['linear','直線上的鄰角','Linear pair']].map(([k,z,e])=>btn(u,'reason',k,z,e,s.reason===k)).join('')+verdict+extension);
    }
  };
  const preview={
    title:['11.0 · 證據預覽','11.0 · Testing the givens'],
    initial:()=>({k:1.4,turn:40}),act(s,k,v){return ['k','turn'].includes(k)?{...s,[k]:Number(v)}:undefined;},
    render(s,u){const p=[[-1.4,-.8],[1.6,-.8],[-.5,1.6]],L=p.map(q=>G.add(q,[-3.1,0])),R=p.map(q=>G.add(G.rotate(G.mul(q,s.k),s.turn),[3.1,0]));
      return G.workspace(svg(u,triangle(L)+triangle(R,'DEF',C.blue),this.title),
        a(u,'第二個三角形保持三個角。它是否一定與第一個全等？','The second triangle keeps all three angles. Must the triangles be congruent?')+
        scale(u,s,'k',['放縮倍數','Scale'],.5,1.8,.1)+scale(u,s,'turn',['方向','Rotation'],-180,180,5)+show(u,'why','證據','Evidence')+
        (u.visible('why')?a(u,'對應邊比為 '+s.k+'。三角對應相等可證相似；全等還要求尺寸相同。','Corresponding sides have ratio '+s.k+'. AAA ensures similarity; congruence also requires equal size.'):''));
    }
  };
  const cong={
    title:['從已知條件建立全等證明','Build a congruence proof'],
    initial:()=>({h:3.8,evidence:[],order:'ABD~ACD',reason:'',converse:false}),
    move(s,k,pt){return {...s,h:G.clamp(G.round(V.world(pt)[1]+1.8,1),.8,5)};},
    act(s,k,v){if(k==='h')return {...s,h:Number(v)};if(k==='fact')return {...s,evidence:s.evidence.includes(v)?s.evidence.filter(x=>x!==v):[...s.evidence,v],reason:''};
      if(k==='order'||k==='reason')return {...s,[k]:v};if(k==='converse')return {...s,converse:!s.converse,evidence:[],reason:''};},
    render(s,u){
      const A=[0,s.h-1.8],B=[-3,-1.8],D=[0,-1.8],K=[3,-1.8],p=[A,B,K];
      let body=triangle(p)+G.line(V,A,D,C.blue,2)+labeled([D],0,'D',[0,18])+G.tick(V,B,D,2)+G.tick(V,D,K,2);
      if(s.converse){for(const j of [1,2]){const a=G.inner(p,j);body+=G.wedge(V,p[j],a.start,a.span,.46,C.purple,true);}}
      else body+=G.tick(V,A,B)+G.tick(V,A,K);
      body+=mark(A,'apex',u,'移動 A','Move A');
      const facts=[['arms',s.converse?'等底角的對邊相等':'AB = AC',s.converse?'Equal base angles give equal opposite sides':'AB = AC'],['base','BD = DC','BD = DC'],['common','AD 為公共邊','AD is common'],['guess','圖上看似等角','The angles look equal']];
      const valid=s.reason==='sss'&&s.order==='ABD~ACD'&&['arms','base','common'].every(k=>s.evidence.includes(k))&&!s.evidence.includes('guess');
      return G.workspace(svg(u,body,this.title),a(u,'D 是 BC 中點。為兩個小三角形選三個論據和正確的頂點次序。','D is the midpoint of BC. Select three reasons and a matching vertex order for the two smaller triangles.')+
        btn(u,'converse',null,s.converse?'改給等邊':'改給等底角',s.converse?'Give equal sides':'Give equal base angles')+scale(u,s,'h',['改變頂點高度','Move apex'],.8,5,.1)+
        facts.map(([k,z,e])=>btn(u,'fact',k,z,e,s.evidence.includes(k))).join('')+u.select('order',['對應次序','Vertex order'],s.order,[['ABD~ACD','ABD ↔ ACD'],['ABD~CAD','ABD ↔ CAD']])+
        ['SSS','AAA'].map(rule=>u.button('reason',rule,rule.toLowerCase(),s.reason===rule.toLowerCase())).join('')+
        (s.reason?(valid?a(u,'依三邊對應相等，△ABD ≅ △ACD。','Three corresponding side pairs give △ABD ≅ △ACD.')+show(u,'after','下一步推論','Next deduction')+
          (u.visible('after')?a(u,'對應角 ∠BAD = ∠CAD，故 AD 平分頂角。','Corresponding angles BAD and CAD are equal, so AD bisects the apex angle.'):''):
          a(u,'請核對三邊的根據及對應次序。僅依外觀或 AAA 不能證全等。','Check all three side justifications and order. Appearance or AAA is insufficient for congruence.')):''));
    }
  };
  const nested={
    title:['對應次序與相似證明','Correspondence in a similarity proof'],
    initial:()=>({k:.55,other:.55,locked:true,order:'ABC',reason:'',inverse:false}),
    act(s,k,v){
      if(k==='lock')return {...s,locked:!s.locked,other:s.locked?Math.min(.9,s.k+.15):s.k,reason:''};
      if(k==='k')return {...s,k:Number(v),other:s.locked?Number(v):s.other};
      if(k==='other')return {...s,other:Number(v)};
      if(k==='order'||k==='reason')return {...s,[k]:v};
      if(k==='invert')return {...s,inverse:!s.inverse};
    },
    move(s,key,pt){
      const A=[-.9,2.9],B=[-3.6,-2.2],Cpt=[3.8,-2.2],ab=G.sub(key==='D'?B:Cpt,A),rel=G.sub(V.world(pt),A);
      return this.act(s,key==='D'?'k':'other',G.clamp(G.round(G.dot(ab,rel)/G.dot(ab,ab),2),.15,.9));
    },
    render(s,u){
      const A=[-.9,2.9],B=[-3.6,-2.2],K=[3.8,-2.2],D=G.lerp(A,B,s.k),E=G.lerp(A,K,s.other),parallel=Math.abs(s.k-s.other)<1e-8;
      let body=triangle([A,B,K])+G.line(V,D,E,C.blue,3)+labeled([D],0,'D',[-15,-4])+labeled([E],0,'E',[15,-4]);
      if(s.locked)body+=G.label(V,G.midpoint(D,E),'∥',C.blue,17,[0,12])+G.label(V,G.midpoint(B,K),'∥',C.teal,17,[0,13]);
      body+=mark(D,'D',u,'移動 D','Move D')+(s.locked?'':mark(E,'E',u,'移動 E','Move E'));
      const correct=s.order==='ABC'&&(s.reason==='aaa'&&s.locked||s.reason==='sas'&&parallel);
      const givens=s.locked?a(u,'已知 DE ∥ BC。','Given DE ∥ BC.'):a(u,'改以兩邊比與公共夾角作已知資料。','The two side ratios and the common included angle are given instead.');
      return G.workspace(svg(u,body,this.title),givens+btn(u,'lock',null,s.locked?'解除平行條件':'設定平行條件',s.locked?'Release parallel condition':'Require parallel lines')+
        scale(u,s,'k',['AD ÷ AB','AD ÷ AB'],.15,.9,.01)+(s.locked?'':scale(u,s,'other',['AE ÷ AC','AE ÷ AC'],.15,.9,.01))+
        u.select('order',['△ADE 對應','△ADE corresponds to'],s.order,[['ABC','△ABC'],['ACB','△ACB'],['BAC','△BAC']])+
        [ ['aaa','AAA','AAA'],['sas','兩邊成比例且夾角相等','Two proportional sides, equal included angle']].map(([k,z,e])=>btn(u,'reason',k,z,e,s.reason===k)).join('')+
        (s.reason?(correct?a(u,'△ADE ∼ △ABC。'+(s.reason==='aaa'?'公共角及兩對同位角相等。':'兩邊比相等，且夾角 A 是公共角。'),'△ADE ∼ △ABC. '+(s.reason==='aaa'?'The apex angle is shared and corresponding angles are equal.':'The side ratios agree and the included angle at A is shared.'))+
          show(u,'ratio','推出比例','Deduce proportion')+(u.visible('ratio')?btn(u,'invert',null,'同時倒轉兩比','Invert both ratios')+u.math(s.inverse?'AB ÷ AD = AC ÷ AE ≈ '+n(1/s.k):'AD ÷ AB = AE ÷ AC = '+n(s.k)):''):
          a(u,'核對對應次序、給定的平行條件及兩邊比。單憑公共角不足。','Check the order, the parallel premise and both ratios. A shared angle alone is insufficient.')):''));
    }
  };
  function foot(s){
    if(s.mode==='median')return 0;
    if(s.mode==='altitude')return s.x;
    if(s.mode==='bisector'){
      const AB=Math.hypot(s.x+3,s.h),AC=Math.hypot(s.x-3,s.h);
      return -3+6*AB/(AB+AC);
    }
    return s.f;
  }
  const classify={
    title:['從不等腰的圖形檢驗定義','Test definitions on a scalene triangle'],
    initial:()=>({x:-1,h:3.7,f:1.1,mode:'median',claim:''}),
    act(s,k,v){
      if(k==='mode')return {...s,mode:v,claim:''};
      if(k==='claim')return {...s,claim:v};
      if(k==='symmetric')return {...s,x:s.x===0?-1.4:0};
      if(['x','h','f'].includes(k))return {...s,[k]:Number(v)};
    },
    move(s,key,pt){const [x,y]=V.world(pt);return key==='A'?{...s,x:G.clamp(G.round(x,1),-2.5,2.5),h:G.clamp(G.round(y+1.8,1),1,4.8)}:
      {...s,f:G.clamp(G.round(x,1),-2.9,2.9)};},
    render(s,u){const A=[s.x,s.h-1.8],B=[-3,-1.8],K=[3,-1.8],D=[foot(s),-1.8],p=[A,B,K];
      let body=triangle(p)+G.line(V,A,D,C.blue,3)+labeled([D],0,'D',[0,20]);
      if(s.mode==='median')body+=G.tick(V,B,D)+G.tick(V,D,K);
      if(s.mode==='altitude')body+=G.line(V,[D[0]+.3,D[1]],[D[0]+.3,D[1]+.3],C.orange)+G.line(V,[D[0]+.3,D[1]+.3],[D[0],D[1]+.3],C.orange);
      if(s.mode==='bisector'){for(const arr of [[A,B,D],[A,D,K]]){const v=G.inner(arr,0);body+=G.arc(V,A,v.start,v.span,.55,C.orange);}}
      body+=mark(A,'A',u,'移動頂點','Move apex')+(s.mode==='free'?mark(D,'D',u,'移動 D','Move D'):'');
      const modes=[['median',['D 是中點','D is a midpoint']],['altitude',['AD 垂直 BC','AD is perpendicular to BC']],['bisector',['AD 平分頂角','AD bisects the apex angle']],['free',['D 自由移動','D moves freely']]];
      const ans=s.claim?s.claim===s.mode?a(u,'此結論由給定條件直接成立。試把頂點移離對稱軸，再檢查。','This conclusion follows from the given constraint. Move the apex off the symmetry axis and check again.'):
        a(u,'特別擺位可令多條線重合。改用不對稱位置，測試你的說法能否始終成立。','Several lines can coincide in a special position. Move to an asymmetric position to test whether the claim must hold.'):'';
      return G.workspace(svg(u,body,this.title),a(u,'由給定條件，AD 必定是哪一條線？','Which description of AD is guaranteed by the given condition?')+
        u.select('mode',['已知','Given'],s.mode,modes)+btn(u,'symmetric',null,'對照對稱位置','Compare symmetric position')+
        scale(u,s,'x',['A 的水平位置','Horizontal position of A'],-2.5,2.5,.1)+(s.mode==='free'?scale(u,s,'f',['D 的水平位置','Horizontal position of D'],-2.9,2.9,.1):'')+
        [['median','中線','Median'],['altitude','高線','Altitude'],['bisector','角平分線','Angle bisector'],['perp','垂直平分線','Perpendicular bisector'],['free','以上皆不保證','None guaranteed']].map(([k,z,e])=>btn(u,'claim',k,z,e,s.claim===k)).join('')+ans);
    }
  };

  function practice(i,r,level){
    const rand=(l,h)=>G.integer(r,l,h),v=rand(35,72),shift=rand(6,16),locked=r()<.5;
    let prompt,answer,hint,solution,options,figure,kind;
    if(i===0){
      const vertical=level===1||level===2&&!locked;
      kind=vertical?'vertical':'corresponding';const s={theta:v,lock:!vertical,tilt:shift,pick:vertical?[1,2]:[0,1]};
      figure=u=>svg(u,lineDiagram(s,u).replace(/<g data-lab-point=.*?<\/g>/s,''),['題圖','Figure']);
      const given=vertical?v-shift:v;answer=given;
      prompt=vertical?['已知 ∠2 = '+given+'°。求對頂角 ∠3。','Given ∠2 = '+given+'°, find its vertical angle ∠3.']:['已知兩線平行且 ∠1 = '+v+'°。求 ∠2。','Given parallel lines and ∠1 = '+v+'°, find ∠2.'];
      hint=vertical?['兩對方向相反的射線位於同一交點。','Look for opposite ray pairs at one intersection.']:['指出平行條件及同位角。','Use the parallel condition and corresponding positions.'];solution=[(vertical?'∠3 = ∠2':'∠2 = ∠1')+' = '+answer+'°',(vertical?'∠3 = ∠2':'∠2 = ∠1')+' = '+answer+'°'];
    }else if(i===1){
      const apex=2*rand(15,68),h=2.6/Math.tan(G.radians(apex/2)),k=Math.min(1,4.5/h);
      const A=[0,k*h-1.8],B=[-2.6*k,-1.8],K=[2.6*k,-1.8],D=[0,-1.8];
      figure=u=>svg(u,triangle([A,B,K])+G.tick(V,A,B)+G.tick(V,A,K)+G.line(V,A,D,C.blue,2)+labeled([D],0,'D',[0,17])+G.tick(V,B,D,2)+G.tick(V,D,K,2),['題圖','Figure']);
      if(level===1){kind='order';prompt=['△ABD ≅ 哪個按對應次序寫出的三角形？','Which ordered triangle is congruent to △ABD?'];options=['△CDA','△ACD','△DAC'];answer=1;solution=['AB ↔ AC、BD ↔ CD、AD ↔ AD，故 △ABD ≅ △ACD。','AB ↔ AC, BD ↔ CD, AD ↔ AD, hence △ABD ≅ △ACD.'];}
      else{kind='isosceles';prompt=['已知 ∠BAC = '+apex+'°。求 '+(level===2?'∠BAD':'∠ABC')+'。','Given ∠BAC = '+apex+'°, find '+(level===2?'∠BAD':'∠ABC')+'.'];answer=level===2?apex/2:(180-apex)/2;solution=level===2?['兩小三角形 SSS 全等，∠BAD = '+answer+'°。','By SSS the half-apex angle equals '+answer+'°.']:['等腰底角相等，兩底角之和為 '+(180-apex)+'°。','Equal base angles share '+(180-apex)+'°.'];}
      hint=['從已知等邊、中點和公共邊列出對應。','Match equal sides, midpoint halves and the common side.'];
    }else if(i===2){
      const f=rand(2,4),d=rand(1,f-1),unit=rand(2,5),length=f*unit;
      const A=[-.8,2.6],B=[-3.6,-1.8],K=[3.3,-1.8],D=G.lerp(A,B,d/f),E=G.lerp(A,K,d/f);
      figure=u=>svg(u,triangle([A,B,K])+G.line(V,D,E,C.blue,3)+labeled([D],0,'D',[-13,-6])+labeled([E],0,'E',[14,-5]),['題圖','Figure']);
      kind='similar-length';answer=level===0?d*unit:level===1?length:(f-d)*unit;
      prompt=['已知 DE ∥ BC，AD:AB = '+d+':'+f+'，'+(level===0?'BC = '+length+' cm。求 DE。':level===1?'DE = '+(d*unit)+' cm。求 BC。':'AC = '+length+' cm。求 EC。'),'Given DE ∥ BC, AD:AB = '+d+':'+f+', '+(level===0?'BC = '+length+' cm. Find DE.':level===1?'DE = '+(d*unit)+' cm. Find BC.':'AC = '+length+' cm. Find EC.')];hint=['依 AAA，△ADE ∼ △ABC。','Use AAA to establish △ADE ∼ △ABC.'];solution=['DE:BC = AE:AC = '+d+':'+f+'，答案 '+answer+' cm。','DE:BC = AE:AC = '+d+':'+f+', giving '+answer+' cm.'];
    }else if(level===2){
      const apex=2*rand(17,62),h=2.6/Math.tan(G.radians(apex/2)),zoom=Math.min(1,4.5/h);
      const A=[0,zoom*h-1.8],B=[-2.6*zoom,-1.8],K=[2.6*zoom,-1.8],D=[0,-1.8],base=(180-apex)/2;
      figure=u=>svg(u,triangle([A,B,K])+G.tick(V,A,B)+G.tick(V,A,K)+G.line(V,A,D,C.blue,2)+labeled([D],0,'D',[0,17])+G.tick(V,B,D,2)+G.tick(V,D,K,2),['題圖','Figure']);
      kind='deduce-half';answer=apex/2;
      prompt=['AB = AC，D 是 BC 中點，∠ABC = '+base+'°。求 ∠CAD，並說明 AD 為何平分頂角。',
        'AB = AC, D bisects BC and ∠ABC = '+base+'°. Find ∠CAD and justify the bisection on paper.'];
      hint=['先由等腰底角求整個頂角，再用兩個小三角形的三對對應邊。','Find the full apex angle using the equal base angles. Then compare three side pairs in the smaller triangles.'];
      solution=['∠BAC = 180° − 2 × '+base+'° = '+apex+'°。AB = AC、BD = CD，AD 是公共邊，故 △ABD ≅ △ACD（SSS）。對應角相等，∠CAD = '+answer+'°。',
        '∠BAC = 180° − 2 × '+base+'° = '+apex+'°. AB = AC, BD = CD and AD is common, so △ABD ≅ △ACD by SSS. Their equal apex halves give ∠CAD = '+answer+'°.'];
    }else{
      const h=rand(2,4),x=-rand(4,16)/10,mode=rand(0,2),A=[x,h-1.8],B=[-3,-1.8],K=[3,-1.8],mo=['median','altitude','bisector'][mode],f=foot({mode:mo,x,h}),D=[f,-1.8];
      figure=u=>svg(u,triangle([A,B,K])+G.line(V,A,D,C.blue,3)+labeled([D],0,'D',[0,18]),['題圖','Figure']);
      kind='guarantee';options=[['中線','Median'],['高線','Altitude'],['角平分線','Angle bisector'],['垂直平分線','Perpendicular bisector']];answer=mode;
      prompt=[[ '已知 BD = DC。','已知 AD ⟂ BC。','已知 ∠BAD = ∠CAD。'][mode]+'AD 必定是甚麼？',[ 'BD = DC. ','AD ⟂ BC. ','∠BAD = ∠CAD. '][mode]+'What must AD be?'];
      hint=['檢查線從哪一點出發，並辨認唯一給定的條件。','Check where the segment starts and identify the guaranteed condition.'];solution=[options[mode][0]+'由所給條件及定義成立。','By definition: '+options[mode][1]+'.'];
    }
    const key=options?(Array.isArray(options[answer])?options[answer][1]:options[answer]):answer;
    return {prompt,answer:key,figure,hint,solution,options,kind,grade:options?undefined:raw=>G.gradeNumber(raw,answer)};
  }
  const sections=[
    ['11.1-lines-and-triangles',['與直線及三角形有關的證明','Proofs about Lines and Triangles'],[lines,preview]],
    ['11.2-congruence',['全等與等腰三角形證明','Congruent and Isosceles Triangles'],[cong]],
    ['11.3-similarity',['相似三角形證明','Similar Triangles'],[nested]],
    ['11.4-proof-transfer',['公開試題研習（原創）','Original Exam-style Proof Tasks'],[classify]]
  ].map(([path,title,modules],i)=>({path,title,modules,generate:(r,l)=>practice(i,r,l)}));
  const chapter={sections,models:{foot,intersect}};
  root.FormLabs ||= {};root.FormLabs.s2 ||= {};root.FormLabs.s2[11]=chapter;
  if(typeof module!=='undefined'&&module.exports)module.exports=chapter;
})(globalThis);
