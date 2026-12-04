(function(root){
  'use strict';
  const T=root.S4LineTools,{G,N,P,C,b,q,add,sub,mul,div,neg,eq,val,str,pair,fmt,note,ev,form,rev,row,sel,field,frame,draw}=T;
  const names={parallel:b('相異平行','Distinct parallel'),coincident:b('重合','Coincident'),perpendicular:b('垂直','Perpendicular'),cross:b('相交但不垂直','Oblique intersection'),invalid:b('未定出直線','No defined line')};
  function meet(l,r){
    const a=T.normalize(l),c=T.normalize(r);
    if(!a||!c)return {kind:'invalid',point:null};
    const det=sub(mul(a[0],c[1]),mul(c[0],a[1]));
    if(!det[0])return {kind:T.equivalent(a,c)?'coincident':'parallel',point:null};
    const x=div(sub(mul(a[1],c[2]),mul(c[1],a[2])),det),y=div(sub(mul(a[2],c[0]),mul(a[0],c[2])),det);
    return {kind:eq(add(mul(a[0],c[0]),mul(a[1],c[1])),0)?'perpendicular':'cross',point:[x,y]};
  }
  function related(line,p,kind){
    const n=T.normalize(line);if(!n)return null;
    const [A,B]=kind==='perpendicular'?[neg(n[1]),n[0]]:n;
    return T.normalize([A,B,neg(add(mul(A,p[0]),mul(B,p[1])))]);
  }
  function mid(a,b){return a.map((x,i)=>div(add(x,b[i]),2));}
  function d2(p,v){const x=sub(p[0],v[0]),y=sub(p[1],v[1]);return add(mul(x,x),mul(y,y));}
  const initial=()=>({A:['-3','-1'],B:['3','2'],P:['-2','3'],D:['2','-1'],goal:'parallel',zoom:1});
  function pairValue(s,key,raw){
    const p=T.parsePair(raw);return p&&p.every(z=>Math.abs(val(z))<=1000)?{...s,[key]:p.map(str)}:s;
  }
  function rightAngle(v,l,r,hit){
    if(hit.kind!=='perpendicular'||!T.inside(v,hit.point.map(val)))return '';
    const c=hit.point.map(val),dir=line=>{const [a,b]=line.map(val);return G.mul([b,-a],1/Math.hypot(a,b));};
    const first=dir(l),second=dir(r);
    return P.rightMark(v,c,G.add(c,first),G.add(c,second));
  }
  function lineState(s){const L=T.through(s.A,s.B),R=T.through(s.P,s.D),hit=meet(L,R);return {L,R,hit};}
  const lineLab={
    title:b('過指定點作平行線或垂線','Construct a related line through a point'),fragment:'construct-related-line',initial,
    act(s,k,v){
      if(['A','B','P','D'].includes(k))return pairValue(s,k,v);
      if(k==='zoom')return {...s,zoom:+v};
      if(k==='goal'&&['parallel','perpendicular'].includes(v))return {...s,goal:v};
      if(k==='construct'){
        const base=T.through(s.A,s.B);
        if(!base||s.goal==='parallel'&&T.onLine(base,s.P))return s;
        const line=related(base,s.P,s.goal);
        const size=Math.max(...line.slice(0,2).map(x=>Math.abs(val(x))));
        const scale=q(String(size))||q(1);
        const point=[add(s.P[0],div(line[1],scale)),sub(s.P[1],div(line[0],scale))];
        return {...s,prediction:s.D.slice(),D:point.map(str)};
      }
      if(k==='recall'&&s.prediction)return {...s,D:s.prediction.slice()};
      if(k==='anchorOn')return {...s,P:s.A.slice()};
      if(k==='horizontal')return {...s,A:['-3','2'],B:['3','2']};
      if(k==='vertical')return {...s,A:['2','-2'],B:['2','3']};
      if(k==='restore')return initial();
      return s;
    },
    move(s,k,xy){return ['A','B','P','D'].includes(k)?{...s,[k]:T.snap(frame(s.zoom),xy)}:s;},
    render(s,u){
      const {L,R,hit}=lineState(s),v=frame(s.zoom),require=related(L,s.P,s.goal);
      const marks=['A','B','P','D'].map((name,i)=>({name,p:s[name],drag:name,color:i<2?C.teal:C.orange}));
      const validGoal=s.goal==='perpendicular'?hit.kind==='perpendicular':hit.kind==='parallel';
      const extra=u.visible('check')?rightAngle(v,L,R,hit):'';
      let pic=draw(u,v,[{l:L,c:C.teal},{l:R,c:C.orange,dash:'6 2'}],marks,b('參考線 AB 及學生所作的 PD','Reference AB and learner construction PD'),extra);
      if(!L||!R)pic+=note(u,'至少一對定線點重合。先分開兩點。','A defining pair has coincident points. Separate them first.');
      if(u.visible('slope')&&L&&R){
        const slopeText=line=>T.slope(line)?str(T.slope(line)):u.t('無定義','undefined');
        pic+=form(u,'slopes','m₁ = '+slopeText(L)+'　　m₂ = '+slopeText(R));
      }
      if(u.visible('check'))pic+=ev(u,'check','目前關係：'+names[hit.kind][0]+'。'+(validGoal?'符合所選作圖條件。':s.goal==='parallel'&&hit.kind==='coincident'?'要作相異平行線，須把指定點移離參考線。':'試移動方向點 D，再核對。'),
        'Current relation: '+names[hit.kind][1]+'. '+(validGoal?'The requested construction is satisfied.':s.goal==='parallel'&&hit.kind==='coincident'?'For a distinct parallel, move the anchor off the reference line.':'Move the direction point D and check again.'));
      if(u.visible('equations')&&L&&R)pic+=form(u,'equations','AB: '+T.standard(L)+'　 ·　 PD: '+T.standard(R));
      if(u.visible('target')&&require){
        const impossible=s.goal==='parallel'&&T.onLine(L,s.P);
        pic+=impossible?ev(u,'target','P 在 AB 上。過 P 的同向直線與 AB 重合，沒有相異平行線。','P lies on AB. The line through P with the same direction coincides with AB, so no distinct parallel exists.'):form(u,'target',T.standard(require));
      }
      const ctl=note(u,'AB 是參考線，P 是指定點。拖動 D 使 PD 達到所選關係，再把 P 移到 AB 上測試特殊情況。','AB is the reference line and P the given point. Move D to meet the selected condition; then move P onto AB and test the boundary.')+
        sel(u,'goal',b('作圖要求','Construct'),s.goal,[['parallel',b('相異平行線','A distinct parallel')],['perpendicular',b('垂線','A perpendicular')]])+
        row(u.button('construct',b('按條件作線','Construct requested line')),s.prediction?u.button('recall',b('重看我的方向','Recall my direction')):'')+
        row(u.button('anchorOn',b('把 P 放在 A 上','Place P at A')),u.button('horizontal',b('水平參考線','Horizontal reference')),u.button('vertical',b('垂直參考線','Vertical reference')))+
        row(rev(u,'given','輸入準確坐標','Enter exact coordinates'))+(u.visible('given')?row(...['A','B','P','D'].map(k=>field(k,k,pair(s[k])))):'')+row(rev(u,'slope','比較斜率','Compare slopes'),rev(u,'check','檢驗所作直線','Check construction'),rev(u,'equations','讀取目前兩線方程','Read both equations'),rev(u,'target','揭示目標方程','Reveal target equation'))+T.zoom(s,u);
      return G.workspace(pic,ctl);
    }
  };
  const bisStart=()=>({A:['-3','2'],B:['5','6'],Q:['2','2'],D:['4','3'],zoom:.5});
  const bisector={
    title:b('垂直平分線上的點','Points on a perpendicular bisector'),fragment:'perpendicular-bisector',initial:bisStart,
    act(s,k,v){if(['A','B','Q','D'].includes(k))return pairValue(s,k,v);if(k==='zoom')return {...s,zoom:+v};if(k==='merge')return {...s,B:[...s.A]};if(k==='midpoint')return {...s,Q:mid(s.A,s.B).map(str)};return s;},
    move(s,k,p){return ['A','B','Q','D'].includes(k)?{...s,[k]:T.snap(frame(s.zoom),p)}:s;},
    render(s,u){
      const L=T.through(s.A,s.B),m=mid(s.A,s.B),bis=related(L,m,'perpendicular'),v=frame(s.zoom),A=s.A.map(val),B=s.B.map(val),Q=s.Q.map(val);
      const draft=T.through(s.Q,s.D),perp=meet(L,draft).kind==='perpendicular',throughMid=T.onLine(draft,m);
      const ds=[d2(s.Q,s.A),d2(s.Q,s.B)],same=eq(...ds);
      let extra=G.line(v,A,B,C.teal,2.7),marks=['A','B','Q','D'].map(name=>({name,p:s[name],drag:name,color:name==='Q'?C.orange:C.teal}));
      if(u.visible('mid')&&L){
        const delta=G.sub(B,A),len=Math.hypot(...delta),offset=G.mul([-delta[1],delta[0]],.16/len);
        for(const t of [.25,.75]){
          const pos=G.add(A,G.mul(delta,t));
          extra+=G.line(v,G.sub(pos,offset),G.add(pos,offset),C.ink,2);
        }
      }
      if(u.visible('mid'))marks.push({name:'M',p:m,color:C.ink});
      if(u.visible('measure'))extra+=G.line(v,Q,A,C.orange,1.6,'5 3')+G.line(v,Q,B,C.purple,1.6,'3 3');
      if(u.visible('locus')&&L)extra+=rightAngle(v,L,bis,meet(L,bis));
      const lines=[{l:draft,c:C.orange,dash:'4 3'}];
      if(u.visible('locus')&&bis)lines.push({l:bis,c:C.purple});
      if(u.visible('test')&&perp)extra+=rightAngle(v,L,draft,meet(L,draft));
      let pic=draw(u,v,lines,marks,b('移動探測點 Q 比較與 A、B 的距離','Move Q to compare its distances from A and B'),extra);
      if(u.visible('mid'))pic+=form(u,'mid','M = '+pair(m));
      if(u.visible('test'))pic+=!L||!draft?note(u,'分開每一對定線點再作檢驗。','Separate each defining point pair to test the construction.'):ev(u,'test',(throughMid?'通過中點':'未通過中點')+'；'+(perp?'垂直於 AB。':'未垂直於 AB。'),(throughMid?'Passes through the midpoint':'Misses the midpoint')+'; '+(perp?'perpendicular to AB.':'not perpendicular to AB.'));
      if(u.visible('measure'))pic+=form(u,'measure','QA² = '+str(ds[0])+'　 ·　 QB² = '+str(ds[1]))+ev(u,'equality',same?'到 A、B 等距。':'兩段距離不同。',same?'The distances to A and B agree.':'The distances differ.');
      if(u.visible('locus'))pic+=bis?form(u,'locus',T.standard(bis)):ev(u,'locus','A 和 B 重合，所有點都與它們等距，沒有唯一的垂直平分線。','A and B coincide. All points are equidistant and there is no unique perpendicular bisector.');
      const ctl=note(u,'拖動 Q 和 D 作出 AB 的垂直平分線。移動 Q 比較 QA 和 QB，然後檢驗 QD 的方向及中點。','Move Q and D to construct the perpendicular bisector of AB. Compare QA and QB, then test the direction of QD and its position relative to the midpoint.')+
        row(...['A','B','Q','D'].map(k=>field(k,k,pair(s[k]))))+row(u.button('midpoint',b('把 Q 移到中點','Move Q to midpoint')),u.button('merge',b('讓 A、B 重合','Make A and B coincide')))+row(rev(u,'mid','標示中點','Mark the midpoint'),rev(u,'measure','量度 QA 和 QB','Measure QA and QB'),rev(u,'test','檢驗所作 QD','Check constructed QD'),rev(u,'locus','揭示等距點軌跡','Reveal equidistant locus'))+T.zoom(s,u);
      return G.workspace(pic,ctl);
    }
  };
  function practice(rng,level,variant=T.rnd(rng,0,1)){
    const r=(lo,hi)=>T.rnd(rng,lo,hi);
    const a=[r(-3,3),r(-2,2)],ux=r(1,3),uy=r(1,3)*(r(0,1)?1:-1);
    const endpoint=[a[0]+ux,a[1]+uy],reference=T.through(a,endpoint);
    const anchor=[a[0],a[1]+r(1,3)];
    const pointMark=(name,p)=>({name,p,color:C.ink});
    const diagram=(lines,marks)=>u=>draw(u,frame(.5),lines.map((l,i)=>({l,c:i?C.orange:C.teal,dash:i?'5 2':''})),marks,b('已知的幾何條件','Given geometric conditions'));
    const lineField=b('直線方程','Line equation');
    let prompt,fields,fieldChoices,figure,grade,hint,solution,diagnose;
    if(level===0){
      const kind=['parallel','coincident','perpendicular','cross'][r(0,3)];
      const first=variant?[1,0,-a[0]]:reference;
      const off=variant?[a[0]+1,a[1]]:anchor;
      const second=kind==='coincident'?first:kind==='cross'?T.through(off,[off[0]+ux,off[1]+(variant?uy:0)]):related(first,off,kind);
      const firstText=T.standard(first),secondText=T.standard(second.map(k=>mul(k,-2)));
      prompt=b('判斷 '+firstText+' 與 '+secondText+' 的關係。','Classify the lines '+firstText+' and '+secondText+'.');
      fields=[b('兩線關係','Line relation')];fieldChoices=[Object.entries(names).filter(([k])=>k!=='invalid')];
      figure=diagram([first,second],[]);grade=xs=>xs[0]===kind;
      hint=b('先比較方向。若方向相同，再驗證它們是否通過同一點。','Compare directions first. For matching directions, check whether they share a point.');
      solution=b('兩線'+names[kind][0]+'。','Relationship: '+names[kind][1]+'.');
    }else if(level===1&&variant){
      const m=mid(a,endpoint),expected=related(reference,m,'perpendicular');
      prompt=b('A'+pair(a)+'、B'+pair(endpoint)+'。求中點 M 及 AB 的垂直平分線。','For A'+pair(a)+' and B'+pair(endpoint)+', find midpoint M and the perpendicular bisector of AB.');
      fields=[b('M 的坐標','Coordinates of M'),lineField];figure=diagram([], [pointMark('A',a),pointMark('B',endpoint)]);
      grade=xs=>{const p=T.parsePair(xs[0]);return !!p&&p.every((x,i)=>eq(x,m[i]))&&T.equationOK(xs[1],expected);};
      hint=b('先取兩個坐標的平均，再檢查所作直線是否垂直於 AB。','Average the corresponding coordinates and check that the constructed line is perpendicular to AB.');
      solution=b('M = '+pair(m)+'，垂直平分線為 '+T.standard(expected)+'。','M = '+pair(m)+' and the perpendicular bisector is '+T.standard(expected)+'.');
    }else if(level===1){
      const kind=r(0,1)?'parallel':'perpendicular',expected=related(reference,anchor,kind),refText=T.standard(reference);
      prompt=b('求過 P'+pair(anchor)+' 並與 '+refText+' '+names[kind][0]+'的直線方程。','Find the equation of the line through P'+pair(anchor)+' '+(kind==='parallel'?'parallel':'perpendicular')+' to '+refText+'.');
      fields=[lineField];figure=diagram([reference],[pointMark('P',anchor)]);grade=xs=>T.equationOK(xs[0],expected);
      hint=b('從參考線找出方向，用 P 決定常數。','Use the reference line to determine direction and P to determine position.');
      diagnose=xs=>{const l=T.parseLine(xs[0]);return l&&!T.onLine(l,anchor)?b('將 P 的坐標代入你的方程，等式成立嗎？','Substitute P into your equation. Does the equality hold?'):hint;};
      solution=b('所求直線為 '+T.standard(expected)+'。','One equation of the required line is '+T.standard(expected)+'.');
    }else{
      const u=r(1,3),v=r(1,3),w=r(1,3),ref=[u,v,r(-4,4)],k=variant?div(mul(w,u),v):div(neg(mul(w,v)),u);
      const c=neg(add(mul(k,anchor[0]),mul(w,anchor[1])));
      prompt=b('kx + '+w+'y + c = 0 過 P'+pair(anchor)+'，並與 '+T.standard(ref)+(variant?' 方向相同':' 垂直')+'。求 k 和 c。','The line kx + '+w+'y + c = 0 passes through P'+pair(anchor)+' and '+(variant?'has the same direction as ':'is perpendicular to ')+T.standard(ref)+'. Find k and c.');
      fields=[b('k','k'),b('c','c')];figure=diagram([ref],[pointMark('P',anchor)]);
      grade=xs=>eq(xs[0],k)&&eq(xs[1],c);hint=b('用方向條件求 k，再代入已知點求 c。','Use the direction condition to find k, then substitute the given point for c.');
      solution=b('k = '+str(k)+'，c = '+str(c)+'。','k = '+str(k)+', c = '+str(c)+'.');
    }
    return {prompt,fields,fieldChoices,figure,hint,solution,diagnose,grade:xs=>Array.isArray(xs)&&xs.length===fields.length&&grade(xs)};
  }
  T.intersection=meet;
  const turn=[0,0,0];
  (root.S4Lines||={})[4]={modules:[lineLab,bisector],generate:practice,practice:(r,l)=>practice(r,l,turn[l]++%2),practiceText:fmt};
  if(typeof module!=='undefined'&&module.exports)module.exports={meet,related,mid,d2,lineLab,bisector,practice};
})(globalThis);
