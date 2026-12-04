(function(root){
  'use strict';
  const G=root.S1Planar,M=root.MathRenderer,C=G.colors;
  const fixed=G.frame(74,208,27), names=['A','B','C','D','E','F'];
  const bounded=(n,a,b)=>G.clamp(n,a,b);
  const para=s=>'<p>'+s+'</p>';
  const result=(key,html)=>'<div data-lab-result data-proof="'+key+'">'+html+'</div>';
  const btn=(u,k,id,z,e,selected)=>u.button(k,[z,e],id,selected);
  const rbutton=(u,key,z,e)=>u.reveal(key,[z,e],['收起 · '+z,'Hide · '+e]);
  const shape=(v,points,letters,color=C.ink,opacity=.05)=>G.poly(v,[...letters].map(c=>points[c]),color,color,opacity);
  const segment=(view,p,a,b,col=C.ink,dash='')=>G.line(view,p[a],p[b],col,2,dash);
  const length=(a,b)=>G.norm(G.sub(a,b));
  const nudged=(view,p,key,u,zh,en)=>G.mark(view,p,key,C.teal,u.t(zh,en)).replace('data-step="'+view.scale+'"','data-step="4"');
  function coords(s){
    const A=[0,0],B=[8,0],D=[s.skew,4],C=G.add(B,D);
    return {A,B,C,D,E:[8*s.t,0],F:[s.skew+8*(1-s.f),4]};
  }
  const initProof=()=>({t:.25,f:.25,skew:2,linked:true,sub:'',statement:'',reason:'',facts:[],notice:''});
  const claims={
    rest:['EB = FD','EB = FD'], parallel:['EB ∥ FD','EB ∥ FD'], triangle:['△DAE ≅ △BCF','△DAE ≅ △BCF'],
    side:['DE = BF','DE = BF'], quad:['EBFD 是平行四邊形','EBFD is a parallelogram'], goal:['DE ∥ BF','DE ∥ BF']
  };
  const reasons={
    subtract:['等量減等量','Subtract equal lengths'],collinear:['原圖對邊平行','Parallel sides of ABCD'],
    sas:['邊角邊','SAS'],corr:['全等三角形對應邊','Corresponding sides of congruent triangles'],
    pair:['同一對對邊平行且等長','One opposite pair is parallel and equal'],
    both:['兩對對邊分別相等','Both opposite pairs are equal'],property:['平行四邊形的對邊','Opposite sides of a parallelogram'],
    looks:['量度所得數值接近','The measurements look close']
  };
  function supported(s,claim,reason) {
    const has=c=>s.facts.some(f=>f[0]===c);
    switch(claim) {
      case 'rest':return reason==='subtract'&&s.linked;
      case 'parallel':return reason==='collinear';
      case 'triangle':return reason==='sas'&&s.linked;
      case 'side':return reason==='corr'&&has('triangle')||reason==='property'&&has('quad');
      case 'quad':return has('rest')&&(reason==='pair'&&has('parallel')||reason==='both'&&has('side'));
      case 'goal':return reason==='property'&&has('quad');
      default:return false;
    }
  }
  const proof = {
    title:['把已知條件連成證明','Build a proof from givens'],fragment:'proof-paths',initial:initProof,
    move(s,k,pt){
      const [x]=fixed.world(pt);
      if(k==='E'){const t=bounded(Math.round(x*20/8)/20,.1,.9);return {...s,t,f:s.linked?t:s.f};}
      if(k==='F'){const f=bounded(Math.round((1-(x-s.skew)/8)*20)/20,.1,.9);return {...s,f,t:s.linked?f:s.t};}
      if(k==='D')return {...s,skew:bounded(Math.round(x*4)/4,-1,4)};
      return s;
    },
    act(s,k,v){
      if(k==='linked')return {...s,linked:!s.linked,f:s.linked?s.f:s.t,facts:s.facts.filter(([fact])=>fact==='parallel'),notice:''};
      if(k==='sub'&&['triangle','quad',''].includes(v))return {...s,sub:v};
      if(k==='t'||k==='f'){
        const n=+v/100;
        if(n<.1||n>.9)return s;
        return s.linked?{...s,t:n,f:n}:{...s,[k]:n};
      }
      if(k==='skew'&&+v>=-1&&+v<=4)return {...s,skew:+v};
      if(k==='statement'||k==='reason')return {...s,[k]:v,notice:''};
      if(k==='prove'){
        if(!s.statement||!s.reason)return {...s,notice:'choose'};
        if(s.facts.some(([claim])=>claim===s.statement))return {...s,notice:'done'};
        if(!supported(s,s.statement,s.reason))return {...s,notice:'missing'};
        return {...s,facts:[...s.facts,[s.statement,s.reason]],notice:'accepted',statement:'',reason:''};
      }
      return s;
    },
    render(s,u){
      const p=coords(s),v=fixed;
      let pic=shape(v,p,'ABCD')+segment(v,p,'D','E',C.blue)+segment(v,p,'B','F',C.blue);
      if(s.sub==='triangle')pic+=shape(v,p,'DAE',C.teal,.15)+shape(v,p,'BCF',C.orange,.15);
      if(s.sub==='quad')pic+=shape(v,p,'EBFD',C.teal,.2);
      if(s.linked)pic+=G.tick(v,p.A,p.E,1,C.orange)+G.tick(v,p.C,p.F,1,C.orange);
      for(const name of names){
        const pos=p[name];
        pic+=['E','F','D'].includes(name)?nudged(v,pos,name,u,'移動 '+name,'Move '+name):G.point(v,pos,C.ink,3);

      }
      pic+=G.vertexLabels(v,p,450,247,{A:[-1,1],B:[1,1],C:[1,-1],D:[-1,-1],E:[0,1],F:[0,-1]});
      const sides=para(u.t('已知 ABCD 是平行四邊形。'+(s.linked?'AE = CF。':''),'ABCD is a parallelogram. '+(s.linked?'AE = CF.':'')));
      const picture=sides+u.svg(pic,['平行四邊形的兩種子圖形','Two subfigures in a parallelogram'],450,247,'group')+
        G.actions(btn(u,'sub','triangle','選取 △DAE、△BCF','Select △DAE and △BCF',s.sub==='triangle')+
        btn(u,'sub','quad','選取 EBFD','Select EBFD',s.sub==='quad')+btn(u,'sub','','清除選取','Clear selection',!s.sub));
      const choices=(dict)=>[['',['請選擇','Choose']],...Object.entries(dict)];
      const controls=para(u.t('目標：證明 DE = BF 且 DE ∥ BF。每次為一個推論選取理由。','Prove DE = BF and DE ∥ BF. Give a reason for each deduction.'))+
        u.select('statement',['推論','Deduction'],s.statement,choices(claims))+u.select('reason',['根據','Reason'],s.reason,choices(reasons))+
        u.button('prove',['加入證明','Add deduction'])+
        (s.notice?'<p role="status">'+u.text({
          accepted:['已加入。這個推論可用於下一步。','Added. Later steps may use this deduction.'],
          choose:['先選擇推論和理由。','Select a deduction and its reason.'],
          done:['這個推論已經成立。','You have established this fact.'],
          missing:['這個理由仍未能從現有條件推出這一步。檢查所用的兩邊、夾角或較早推論。','This reason does not yet establish that step. Check the given sides, included angle or earlier deductions.']
        }[s.notice])+'</p>':'')+
        (s.facts.length?'<ol>'+s.facts.map(([claim,reason])=>'<li>'+u.text(claims[claim])+' · '+u.text(reasons[reason])+'</li>').join('')+'</ol>':'');
      const measurement=u.visible('measure')?result('measure',u.math('DE ≈ '+G.number(G.round(length(p.D,p.E),3))+'　BF ≈ '+G.number(G.round(length(p.B,p.F),3)))):'';
      const guide=u.visible('guide')?result('guide',para(!s.linked?u.t('AE = CF 已解除。移動 F，再比較兩條藍線。','AE = CF has been released. Move F and compare the two blue segments.'):
        s.sub==='triangle'?u.t('△DAE 和 △BCF 中，DA = BC、AE = CF，夾角相等。SAS 給出 DE = BF。另由 EB = FD，以兩對對邊相等證明 EBFD 是平行四邊形，故 DE ∥ BF。',
          'In △DAE and △BCF, DA = BC, AE = CF and their included angles are equal. SAS gives DE = BF. Subtraction gives EB = FD. The two equal opposite pairs establish that EBFD is a parallelogram, so DE ∥ BF.'):
        u.t('從 AB 和 CD 分別減去 AE 和 CF，得 EB = FD。EB ∥ FD，故 EBFD 是平行四邊形。它的對邊 DE 和 BF 平行且等長。',
          'Subtract AE and CF from AB and CD to obtain EB = FD. Since EB ∥ FD, EBFD is a parallelogram. Its opposite sides DE and BF are parallel and equal.'))):'';
      return G.workspace(picture,controls)+G.actions(u.button('linked',s.linked?['解除 AE = CF','Release AE = CF']:['固定 AE = CF','Constrain AE = CF'])+
        rbutton(u,'measure','量度 DE、BF','Measure DE and BF')+rbutton(u,'guide','展示所選證明','Show selected proof'))+
        measurement+guide;
    }
  };
  const triangleFrame=G.frame(52,225,35);
  const midpointInitial=()=>({m:.35,n:.7,parallel:false,apex:2});
  function midpointGeometry(s){
    const A=[s.apex,5],B=[0,0],C=[10,0];
    return {A,B,C,M:G.lerp(A,B,s.m),N:G.lerp(A,C,s.parallel?s.m:s.n)};
  }
  function sideFraction(p,x,y){
    const edge=G.sub(y,x);
    return G.dot(G.sub(p,x),edge)/G.dot(edge,edge);
  }
  function railFraction(raw){
    const f=bounded(Math.round(raw*100)/100,.05,.95);
    return Math.abs(f-.5)<=.016?.5:f;
  }
  const midpoint={
    title:['兩條建構路徑','Two ways to construct the mid-segment'],fragment:'midpoints',initial:midpointInitial,
    act(s,k,v){
      if(k==='parallel')return {...s,n:s.parallel?s.m:s.n,parallel:!s.parallel};
      if(k==='m'||k==='n'){
        if(k==='n'&&s.parallel)return s;
        const coord=+v/100;
        if(!Number.isFinite(coord)||coord<.05||coord>.95)return s;
        return {...s,[k]:coord};
      }
      return s;
    },
    move(s,k,pt){
      const point=triangleFrame.world(pt),p=midpointGeometry(s);
      if(k==='A')return {...s,apex:bounded(Math.round(point[0]*10)/10,.3,9.7)};
      if(k==='M')return {...s,m:railFraction(sideFraction(point,p.A,p.B))};
      if(k==='N'&&!s.parallel)return {...s,n:railFraction(sideFraction(point,p.A,p.C))};
      return s;
    },
    render(s,u){
      const p=midpointGeometry(s),v=triangleFrame,f=s.parallel?s.m:s.n;
      let pic=shape(v,p,'ABC')+segment(v,p,'M','N',C.blue);
      if(u.visible('midmarks')){
        if(s.m===.5) pic+=G.tick(v,p.A,p.M,1,C.orange)+G.tick(v,p.M,p.B,1,C.orange);
        if(f===.5) pic+=G.tick(v,p.A,p.N,2,C.orange)+G.tick(v,p.N,p.C,2,C.orange);
      }
      for(const [n,pos] of Object.entries(p)){
        pic+=(['A','M','N'].includes(n)&&!(n==='N'&&s.parallel))?nudged(v,pos,n,u,'沿軌道移動 '+n,'Move '+n+' along its track'):G.point(v,pos,C.ink,3);

      }
      pic+=G.vertexLabels(v,p,450,253,{A:[0,-1],B:[-1,1],C:[1,1],M:[-1,0],N:[1,0]});
      const controls=u.range('m',['M 由 A 至 B 的位置（%）','M along AB from A (%)'],Math.round(s.m*100),5,95)+
        (s.parallel?'':u.range('n',['N 由 A 至 C 的位置（%）','N along AC from A (%)'],Math.round(f*100),5,95))+
        u.button('parallel',s.parallel?['解除平行條件','Release the parallel']:['過 M 作 BC 的平行線','Draw a parallel to BC through M'],undefined,s.parallel);
      const checkParallel=Math.abs(s.m-f)<1e-8, half=length(p.M,p.N)/10;
      return G.workspace(para(u.t('能否使 MN 與 BC 平行，而且長度剛好是它的一半？','Can you make MN parallel to BC and exactly half its length?'))+
        u.svg(pic,['兩個邊上點','Two points on the sides of a triangle'],450,253,'group'),controls)+
        G.actions(rbutton(u,'midmarks','標記已找到的中點','Mark midpoints found')+rbutton(u,'test','檢查平行及長度','Check the direction and length')+
          rbutton(u,'theorem','揭示適用定理','Show applicable theorem'))+
        (u.visible('test')?result('test',para(checkParallel?u.t('MN 與 BC 平行。','MN is parallel to BC.'):u.t('MN 與 BC 的方向不同。','MN and BC have different directions.'))+
          u.math('MN ÷ BC ≈ '+G.number(G.round(half,3)))):'')+
        (u.visible('theorem')?result('theorem',para(s.m===.5&&f===.5?
          (s.parallel?u.t('由 AB 中點 M 作 BC 的平行線，交 AC 於 N，故 N 也是中點。兩中點相連，MN 是 BC 的一半。','The parallel through midpoint M bisects AC at N. The segment joining the two midpoints is half BC.'):
          u.t('M、N 分別是兩邊的中點。由中點定理，MN ∥ BC 且 MN = ½BC。','M and N bisect their sides. By the midpoint theorem, MN ∥ BC and MN = ½BC.')):
          checkParallel?u.t('現時兩線平行，但 M 和 N 的位置並非一半；目前未符合中點定理的前提。','The lines are parallel, but the points do not bisect the sides. Parallelism alone does not certify a mid-segment.'):
          u.t('要用中點定理，需找出兩條邊的中點；也可以先找一個中點，再作平行線。','Establish both midpoints for the midpoint theorem, or establish one midpoint and construct a parallel.'))):'');
    }
  };
  const railsView=G.frame(86,229,29);
  const interceptInitial=()=>({height:2,left:0,right:4});
  function interceptPoints(s){
    const at=(offset,run,y)=>[offset+run*y/3,y];
    return {A:at(0,s.left,0),B:at(0,s.left,s.height),C:at(0,s.left,6),
      D:at(4,s.right,0),E:at(4,s.right,s.height),F:at(4,s.right,6)};
  }
  const snapHeight=n=>Math.abs(n-3)<.12?3:bounded(Math.round(n*10)/10,.5,5.5);
  const rails={
    title:['三條平行線與兩條截線','Three parallels and two transversals'],fragment:'equal-intercepts',initial:interceptInitial,
    move(s,k,pt){
      const [x,y]=railsView.world(pt);
      if(k==='height')return {...s,height:snapHeight(y)};
      if(k==='C')return {...s,left:bounded(Math.round(x*10/2)/10,-.75,1)};
      if(k==='F')return {...s,right:bounded(Math.round((x-4)*10/2)/10,.5,4)};
      return s;
    },
    act(s,k,v){
      if(k==='height'&&+v>=.5&&+v<=5.5)return {...s,height:+v};
      if(k==='left'&&+v>=-.75&&+v<=1)return {...s,left:+v};
      if(k==='right'&&+v>=.5&&+v<=4)return {...s,right:+v};
      return s;
    },
    render(s,u){
      const v=railsView,p=interceptPoints(s),spans=[['A','B'],['B','C'],['D','E'],['E','F']];
      const labels=spans.map(([a,b])=>G.number(G.round(length(p[a],p[b]),3)));
      let pic=[0,s.height,6].map(y=>G.line(v,[-2,y],[12.3,y],C.muted,1.6)).join('');
      pic+=segment(v,p,'A','C',C.teal)+segment(v,p,'D','F',C.blue);
      pic+=nudged(v,[-1.9,s.height],'height',u,'移動中間平行線','Move the middle parallel');
      for(const [n,pos] of Object.entries(p)){
        pic+=['C','F'].includes(n)?nudged(v,pos,n,u,'改變截線 '+n+' 的方向','Change the direction at '+n):G.point(v,pos,C.ink,3);
      }
      pic+=G.vertexLabels(v,p,467,260,{A:[-1,1],B:[-1,0],C:[-1,-1],D:[1,1],E:[1,0],F:[1,-1]});
      const equal=s.height===3;
      if(equal&&u.visible('left'))pic+=G.tick(v,p.A,p.B,1,C.teal)+G.tick(v,p.B,p.C,1,C.teal);
      if(equal&&u.visible('right'))pic+=G.tick(v,p.D,p.E,2,C.blue)+G.tick(v,p.E,p.F,2,C.blue);
      const controls=u.range('height',['中線離下線的距離','Height of the middle parallel'],s.height,.5,5.5,.1)+
        u.range('left',['左截線每上升 3 的橫移','Left transversal: run per rise of 3'],s.left,-.75,1,.25)+
        u.range('right',['右截線每上升 3 的橫移','Right transversal: run per rise of 3'],s.right,.5,4,.1);
      return G.workspace(para(u.t('讓左邊兩段相等；再改變右邊截線的斜度。哪些線段仍然等長？','Make the two left intervals equal. Change the right transversal’s slope. Which lengths stay equal?'))+
        u.svg(pic,['三條平行線的截距','Intercepts on three parallel lines'],467,260,'group'),controls)+
        G.actions(rbutton(u,'left','量度 AB、BC','Measure AB and BC')+rbutton(u,'right','量度 DE、EF','Measure DE and EF')+
        rbutton(u,'rule','驗證截線定理','Test the intercept theorem'))+
        (u.visible('left')?result('left',u.math('AB ≈ '+labels[0]+'　BC ≈ '+labels[1])):'')+
        (u.visible('right')?result('right',u.math('DE ≈ '+labels[2]+'　EF ≈ '+labels[3])):'')+
        (u.visible('rule')?result('rule',para(equal?u.t('AB = BC，三條平行線在另一條截線上也截得 DE = EF。兩條截線上的單段長度可以不同。','AB = BC, so the three parallels also give DE = EF on the other transversal. The interval lengths on different transversals can differ.'):
          u.t('目前 AB 與 BC 不等，等截距定理的前提未滿足。拖動中線直至兩段相等。','AB and BC differ, so the equal-intercept condition does not hold. Move the middle line until the two intervals match.'))):'');
    }
  };
  function practiceDiagram(u,p,boundary,extra,marks,rotation=0){
    const points=Object.fromEntries(Object.entries(p).map(([key,pt])=>[key,G.rotate(pt,rotation)]));
    const pts=Object.values(points),xs=pts.map(x=>x[0]),ys=pts.map(x=>x[1]);
    const x0=Math.min(...xs),x1=Math.max(...xs),y0=Math.min(...ys),y1=Math.max(...ys);
    const k=Math.min(350/Math.max(1,x1-x0),158/Math.max(1,y1-y0)),mid=[(x0+x1)/2,(y0+y1)/2];
    const v=G.frame(212-k*mid[0],108+k*mid[1],k);
    let pic=shape(v,points,boundary);
    for(const [a,b] of extra)pic+=segment(v,points,a,b,C.blue);
    for(const [a,b,n] of marks)pic+=G.tick(v,points[a],points[b],n,C.orange);
    for(const pt of Object.values(points))pic+=G.point(v,pt,C.ink,3);
    pic+=G.vertexLabels(v,points,425,220);
    return u.svg(pic,['題目中的幾何構造','Geometric construction in the question'],425,220);
  }
  const edgeName=s=>String(s).trim().toUpperCase().split('').sort().join('');
  const numericResponse=(given,correct)=>Array.isArray(given)&&given.length===correct.length&&correct.every((v,i)=>G.gradeNumber(given[i],v));
  function transferQuestion(rng,names,figure){
    const [a,,c]=names,x='X',y='Y',qx=a+x+c+y,side=x+c+' = '+a+y,parallel=x+c+' ∥ '+a+y;
    const pair=a+x+' ∥ '+c+y,angleOne='∠'+x+a+c+' = ∠'+y+c+a,angleTwo='∠'+x+c+a+' = ∠'+y+a+c;
    const cards=[
      ['parallel',[pair+'（原圖對邊平行）',pair+' (sides of the original parallelogram)'],[]],
      ['quad',[qx+' 是平行四邊形（同一對對邊平行且等長）',qx+' is a parallelogram (one equal and parallel opposite pair)'],['parallel']],
      ['equal',[side+'（平行四邊形的對邊）',side+' (opposite sides of a parallelogram)'],['quad']],
      ['direction',[parallel+'（平行四邊形的對邊）',parallel+' (opposite sides of a parallelogram)'],['quad']],
      ['angles',[angleOne+'（內錯角）',angleOne+' (alternate angles)'],['parallel']],
      ['sas',['以 '+a+c+' 為公共邊，由 SAS 得 △'+x+a+c+' ≅ △'+y+c+a,'Using shared '+a+c+', SAS gives △'+x+a+c+' ≅ △'+y+c+a],['angles']],
      ['correspond',[side+'，且 '+angleTwo+'（全等三角形對應部分）',side+' and '+angleTwo+' (corresponding parts of congruent triangles)'],['sas']],
      ['alt',[parallel+'（內錯角相等的逆定理）',parallel+' (converse of equal alternate angles)'],['correspond']],
      ['unsupported',[qx+' 是長方形（圖中看似有直角）',qx+' is a rectangle (the corners look square)'],[]]
    ];
    for(let i=cards.length-1;i>0;i--){const j=G.integer(rng,0,i);[cards[i],cards[j]]=[cards[j],cards[i]];}
    const proofCards=cards.map(([id,title,deps],i)=>({id,title,deps,code:String(i+1)}));
    function evaluate(raw){
      const values=String(Array.isArray(raw)?raw[0]:raw).normalize('NFKC').trim().split(/[\s,，、→]+/).filter(Boolean);
      const used=new Set();
      for(const v of values){
        const step=proofCards.find(c=>c.code===v);
        if(!step||step.id==='unsupported')return 'unsupported';
        if(!step.deps.every(id=>used.has(id)))return 'premise';
        used.add(step.id);
      }
      return (used.has('equal')||used.has('correspond'))&&(used.has('direction')||used.has('alt'))?'complete':'unfinished';
    }
    const path=ids=>ids.map(id=>proofCards.find(c=>c.id===id).code).join(' ');
    const first=path(['parallel','quad','equal','direction']),second=path(['parallel','angles','sas','correspond','alt']);
    const feedback={
      unsupported:['請使用題設或可證的幾何條件。外觀似直角仍不足。','Use a given or proved property. Appearance alone does not establish a right angle.'],
      premise:['某一步的理由依賴尚未建立的條件。先查看平行線、夾角或子圖形的已知條件。','A deduction uses a premise that has not yet been established. Check the given parallel lines, angle or subfigure.'],
      unfinished:['逐一核對兩個目標：證明等長後，還須證明平行，反之亦然。','Check both targets. A proof of equality still needs a proof of parallelism, and conversely.']
    };
    return {kind:'transfer',figure,proofCards,
      prompt:[names+' 是平行四邊形，'+a+x+' = '+c+y+'。建立證明，推出 '+side+' 及 '+parallel+'。依次點選有理據的步驟，或輸入相應代號。',
        names+' is a parallelogram with '+a+x+' = '+c+y+'. Prove both '+side+' and '+parallel+'. Select justified steps in order or enter their codes.'],
      fields:[['我的證明步驟','My proof sequence']],answer:[first],alternative:second,
      grade:r=>evaluate(r)==='complete',diagnose:r=>feedback[evaluate(r)],
      hint:['可先辨認一個平行四邊形，亦可畫對角線建立全等三角形。','Look for a smaller parallelogram or use a diagonal to compare triangles.'],
      solution:['平行四邊形途徑：'+first+'。全等途徑：'+second+'。兩條路均證明所求兩個關係。',
        'Parallelogram route: '+first+'. Congruence route: '+second+'. Each establishes both requested relationships.']};
  }
  function proofTask(rng,level,requested) {
    const draw=(a,b)=>G.integer(rng,a,b), names=['ABCD','JKLM','PQRS'][draw(0,2)];
    const [a,b,c,d]=names,e='X',f='Y';
    const len=draw(7,16),part=draw(1,Math.floor((len-1)/2)),h=draw(3,6),offset=draw(0,3);
    const rotate=draw(-32,32),kind=requested||[['subtract','recover'],['same-pair','triangles'],['transfer','release']][level][draw(0,1)];
    const across=kind==='transfer',p={[a]:[0,0],[b]:[len,0],[c]:[len+offset,h],[d]:[offset,h]};
    p[e]=across?G.lerp(p[a],p[d],part/len):[part,0];
    p[f]=across?G.lerp(p[c],p[b],part/len):[len+offset-part,h];
    if(kind==='release')p[f]=[offset+len-part-1,h];
    const fig=u=>practiceDiagram(u,p,names,across?[e+c,a+f,a+c]:[d+e,b+f],kind==='release'?[]:
      [[a,e,1],[c,f,1]],rotate);
    if(across)return transferQuestion(rng,names,fig);
    const prefix=[names+' 是平行四邊形。',names+' is a parallelogram. '];
    let prompt,fields,expected,grade,explain;
    if(kind==='subtract'||kind==='recover'){
      const forward=kind==='subtract';
      prompt=forward?[a+b+' = '+len+' cm，'+a+e+' = '+c+f+' = '+part+' cm。分別求 '+e+b+' 和 '+f+d+'。',
        a+b+' = '+len+' cm and '+a+e+' = '+c+f+' = '+part+' cm. Find '+e+b+' and '+f+d+'.']:
        [e+b+' = '+(len-part)+' cm，'+c+f+' = '+a+e+' = '+part+' cm。求 '+a+b+' 和 '+d+c+'。',
          e+b+' = '+(len-part)+' cm and '+c+f+' = '+a+e+' = '+part+' cm. Find '+a+b+' and '+d+c+'.'];
      expected=forward?[len-part,len-part]:[len,len];fields=forward?[[e+b+' (cm)',e+b+' (cm)'],[f+d+' (cm)',f+d+' (cm)']]:[[a+b+' (cm)',a+b+' (cm)'],[d+c+' (cm)',d+c+' (cm)']];
      grade=r=>numericResponse(r,expected);
      explain=['對邊等長。用已知部分的長度相加或從整邊相減。','The parent’s opposite sides are equal. Add the component lengths or subtract a known part from the whole side.'];
    }else if(kind==='same-pair'){
      const group=e+b+f+d, side=e+b, opposite=f+d;
      prompt=[a+e+' = '+c+f+'。要用「同一對對邊平行且等長」證明 '+group+' 是平行四邊形。'+side+' 對應哪條邊？推出的另一對對邊中，'+(d+e)+' 對應哪條邊？',
        a+e+' = '+c+f+'. To prove '+group+' is a parallelogram using one equal and parallel opposite pair, which side pairs with '+side+'? In the other opposite pair, which side pairs with '+(d+e)+'?'];
      fields=[['已知或可推得等長且平行的對邊','Matching equal and parallel side'],['結論中的對邊','Opposite side in the conclusion']];
      expected=[opposite,b+f];
      grade=r=>Array.isArray(r)&&expected.every((v,i)=>edgeName(r[i])===edgeName(v));
      explain=[side+' ∥ '+opposite+' 且兩邊等長，可判定 '+group+' 是平行四邊形。',
        side+' ∥ '+opposite+' and their lengths are equal, so '+group+' is a parallelogram.'];
    }else if(kind==='triangles'){
      prompt=[a+e+' = '+c+f+'。用邊角邊證明 △'+d+a+e+' 與另一個三角形全等。依頂點對應次序寫出另一個三角形，再寫與 '+d+e+' 對應的邊。',
        a+e+' = '+c+f+'. Use SAS to match △'+d+a+e+' with another triangle. Name that triangle in corresponding vertex order and the side matching '+d+e+'.'];
      fields=[['三角形的頂點次序','Corresponding triangle order'],['對應邊','Corresponding side']];expected=[b+c+f,b+f];
      grade=r=>Array.isArray(r)&&String(r[0]).trim().toUpperCase().replace(/^[△∆]/,'')===expected[0]&&edgeName(r[1])===edgeName(expected[1]);
      explain=[d+a+' = '+b+c+'，夾角相等，且 '+a+e+' = '+c+f+'，故兩三角形全等。',
        d+a+' = '+b+c+', the included angles are equal and '+a+e+' = '+c+f+', so SAS applies.'];
    }else{
      prompt=[a+b+' = '+len+' cm，'+a+e+' = '+part+' cm。把 '+f+' 移到 '+c+f+' = '+(part+1)+' cm。比較 '+e+b+' 和 '+f+d+'，檢驗原來的等長理由是否仍成立。',
        a+b+' = '+len+' cm, '+a+e+' = '+part+' cm. Move '+f+' so '+c+f+' = '+(part+1)+' cm. Find '+e+b+' and '+f+d+' to test whether the original equal-side reason survives.'];
      fields=[[e+b+' (cm)',e+b+' (cm)'],[f+d+' (cm)',f+d+' (cm)']];expected=[len-part,len-part-1];grade=r=>numericResponse(r,expected);
      explain=['原來兩條等長的邊減去了不同長度，所得兩段不等。','Unequal lengths have been removed from two equal sides, leaving unequal segments.'];
    }
    return {kind,prompt:prompt.map((s,i)=>prefix[i]+s),figure:fig,fields,answer:expected.map(String),grade,hint:explain,
      solution:[explain[0]+'　'+expected.join('，')+'。',explain[1]+' '+expected.join(', ')+'.']};
  }
  function midpointTask(rng,level,requested){
    const draw=(a,b)=>G.integer(rng,a,b),names=['ABC','PQR','KLM'][draw(0,2)],[a,b,c]=names;
    const x='U',y='V',base=2*draw(4,14),j=draw(2,9);
    const kind=requested||[['half','double'],['unknown','rails'],['thirds','four-midpoints']][level][draw(0,1)];
    const frac=kind==='thirds'?1/3:.5;
    const p={[a]:[draw(0,3),draw(4,8)],[b]:[0,0],[c]:[base,0]};
    p[x]=G.lerp(p[a],p[b],frac);p[y]=G.lerp(p[a],p[c],frac);
    const rotate=draw(-28,28);
    let fig=u=>practiceDiagram(u,p,names,[x+y],kind==='thirds'?[]:[[a,x,1],[x,b,1]],rotate);
    let prompt,expected,fields,grade,hint;
    if(kind==='half'||kind==='double'){
      const given=kind==='half'?b+c+' = '+base:x+y+' = '+base/2,target=kind==='half'?x+y:b+c;
      prompt=['U、V 分別是 '+a+b+'、'+a+c+' 的中點。'+given+' cm。求 '+target+'（cm）。',
        'U and V bisect '+a+b+' and '+a+c+' respectively. '+given+' cm. Find '+target+' (cm).'];
      expected=[kind==='half'?base/2:base];fields=[[target+' (cm)',target+' (cm)']];
      hint=['連接兩邊中點的線段長為第三邊的一半。','The segment joining two midpoints has half the length of the third side.'];
    }else if(kind==='unknown'){
      prompt=['U 是 '+a+b+' 的中點，UV ∥ '+b+c+'。'+a+y+' = 3t + 2，'+y+c+' = t + '+(2*j+2)+'。求 t 及 '+a+c+'。',
        'U bisects '+a+b+' and UV ∥ '+b+c+'. '+a+y+' = 3t + 2 and '+y+c+' = t + '+(2*j+2)+'. Find t and '+a+c+'.'];
      p[c]=G.add(p[a],G.mul(G.direction(-20),2*(3*j+2)));p[y]=G.midpoint(p[a],p[c]);
      expected=[j,2*(3*j+2)];fields=[['t','t'],[a+c,a+c]];
      hint=['過中點的平行線平分另一邊；先令兩段相等。','The parallel through a midpoint bisects the other side. First equate its two parts.'];
    }else if(kind==='rails'){
      const triple=[[3,4,5],[5,12,13]][draw(0,1)],k=draw(1,3);
      const h=triple[0]*k,run=triple[1]*k;
      const rails={A:[0,0],B:[0,h],C:[0,2*h],D:[3,0],E:[3+run,h],F:[3+2*run,2*h]};
      fig=u=>practiceDiagram(u,rails,'ACFD',['BE'],[['A','B',1],['B','C',1]],rotate);
      const each=triple[2]*k;
      const reasons=[
        ['same-line',['每條截線上的兩段各自等長。','The two intervals are equal on each individual transversal.']],
        ['all-four',['兩條截線上的四段必定全部等長。','All four intervals across the two transversals must be equal.']],
        ['unrelated',['平行線無法確定 DE 與 EF 的關係。','The parallels tell us nothing about DE and EF.']]
      ];
      for(let i=reasons.length-1;i>0;i--){const j=draw(0,i);[reasons[i],reasons[j]]=[reasons[j],reasons[i]];}
      return {kind,figure:fig,
        prompt:['AD、BE、CF 互相平行。AB = BC = '+h+' cm，DF = '+2*each+' cm。求 DE、EF，並判斷同學能否直接用 AB 的長度作為 DE 的長度。',
          'AD, BE and CF are parallel. AB = BC = '+h+' cm and DF = '+2*each+' cm. Find DE and EF. Can a classmate use the length of AB directly for DE?'],
        fields:[['DE (cm)','DE (cm)'],['EF (cm)','EF (cm)'],['哪個理由成立？','Which reason holds?']],
        fieldChoices:{2:reasons},answer:[String(each),String(each),'same-line'],
        grade:r=>Array.isArray(r)&&r.length===3&&r[2]==='same-line'&&numericResponse(r.slice(0,2),[each,each]),
        diagnose:r=>r?.[2]==='same-line'?['理由成立。檢查兩個答案相加是否等於 DF。','The reason holds. Check that your two lengths sum to DF.']:
          ['把圖上的 AB 與你計算的 DE 比較。哪些等長的線段在同一條截線上？','Compare AB in the diagram with your value for DE. Which equal intervals lie on the same transversal?'],
        hint:['沿每條截線分別追蹤三個交點，再比較兩條截線的斜度。','Trace the three intersections along each transversal, then compare the slopes of the two transversals.'],
        solution:['AB = BC，所以 DE = EF = '+(2*each)+' ÷ 2 = '+each+' cm。兩條截線的斜度不同，此圖中 AB = '+h+' cm，與 DE 不等。',
          'AB = BC, so DE = EF = '+(2*each)+' ÷ 2 = '+each+' cm. The transversals have different slopes. Here AB is '+h+' cm, distinct from DE.']};
    }else if(kind==='thirds'){
      prompt=['U、V 分別在 '+a+b+' 和 '+a+c+' 上由 '+a+' 起三分之一處。UV ∥ '+b+c+'，'+b+c+' = '+base+' cm。由相似三角形求 UV，並寫出要使 U、V 都成為中點時的位置分數。',
        'U and V are one third of the way from '+a+' along '+a+b+' and '+a+c+'. UV ∥ '+b+c+' and '+b+c+' = '+base+' cm. Find UV by similarity, and the fraction along each side that would place both points at midpoints.'];
      fields=[['UV (cm)','UV (cm)'],['中點的位置分數','Fraction for a midpoint']];expected=[base+'/3','1/2'];
      grade=r=>Array.isArray(r)&&G.gradeNumber(r[0],base/3)&&G.gradeNumber(r[1],.5);
      hint=['平行只保證兩三角形相似。比例必須達二分之一才是中點。','Parallelism gives similar triangles. A midpoint requires the fraction one half.'];
    }else{
      const points={A:[0,0],B:[7,0],C:[base,5],D:[1,8]};
      for(const [key,from,to] of [['W','A','B'],['X','B','C'],['Y','C','D'],['Z','D','A']])points[key]=G.midpoint(points[from],points[to]);
      fig=u=>practiceDiagram(u,points,'ABCD',['WX','XY','YZ','ZW'],[],rotate);
      prompt=['W、X、Y、Z 順次為四邊的中點。選一條原圖的對角線，再寫中點四邊形內兩條與它平行且各為其一半長的邊。兩條對角線均可嘗試。',
        'W, X, Y and Z are successive side midpoints. Choose an original diagonal. Name the two sides of the midpoint quadrilateral that are parallel to it and half as long. Either diagonal is possible.'];
      fields=[['對角線','Diagonal'],['第一條邊','First side'],['另一條邊','Other side']];
      expected=['AC','WX','YZ'];grade=r=>{
        if(!Array.isArray(r)||r.length!==3)return false;
        const test={AC:['WX','YZ'],BD:['WZ','XY']}[edgeName(r[0])];
        return !!test&&[edgeName(r[1]),edgeName(r[2])].sort().join()===test.join();
      };
      hint=['畫 AC 或 BD，兩側的三角形各有一條中位線。','Draw AC or BD. Each of the triangles on its sides contains a mid-segment.'];
    }
    return {kind,prompt,figure:fig,fields,answer:expected.map(String),grade:grade||((r)=>numericResponse(r,expected)),hint,
      solution:[hint[0]+'　'+expected.join('，')+(kind==='four-midpoints'?'，或 BD、WZ、XY。':'。'),hint[1]+' '+expected.join(', ')+(kind==='four-midpoints'?', or BD, WZ, XY.':'.')]};
  }
  function section(modules,generate,kinds){
    const visits=[0,0,0];
    return {modules,generate,practice:(rng,level)=>generate(rng,level,kinds[level][visits[level]++%kinds[level].length])};
  }
  root.S3QuadSections ||= {};
  root.S3QuadSections[5]=section([proof],proofTask,[['subtract','recover'],['same-pair','triangles'],['transfer','release']]);
  root.S3QuadSections[6]=section([midpoint,rails],midpointTask,[['half','double'],['unknown','rails'],['thirds','four-midpoints']]);
  if(typeof module!=='undefined'&&module.exports)module.exports={coords,supported,proof,midpointGeometry,midpoint,interceptPoints,rails,proofTask,midpointTask};
})(globalThis);
