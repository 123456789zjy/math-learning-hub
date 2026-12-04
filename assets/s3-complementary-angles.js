(function(root){
  'use strict';
  const G=root.S1Planar,N=root.SchoolNumbers,M=root.MathRenderer,C=G.colors;
  const view=G.frame(82,245,13),edges=['OF','FP','OP'];
  const p3=h=>({O:[0,0],F:[9,0],P:[9,h]});
  const ratioNames=c=>c==='O'?[['FP','OP'],['OF','OP'],['FP','OF']]:[['OF','OP'],['FP','OP'],['OF','FP']];
  const near=(a,b)=>Math.abs(a-b)<1e-9;
  const round=n=>String(Number(n.toFixed(4)));
  const intro=(u,z,e)=>'<p class="lab-caption">'+u.escape(u.t(z,e))+'</p>';
  const result=(key,html)=>'<div data-lab-result data-complement="'+key+'">'+html+'</div>';
  const show=(u,key,zh,en)=>u.reveal(key,[zh,en],['收起'+zh,'Hide '+en.toLowerCase()]);
  const states=()=>({h:12,corner:'O',marked:'FP',O:[],P:[]});
  function sideAction(s,key,val){
    if(key==='height'&&Number.isFinite(+val)&&+val>=1&&+val<=16)return {...s,h:+val};
    if(key==='viewpoint'&&(val==='O'||val==='P'))return {...s,corner:val};
    if(key==='mark'&&edges.includes(val))return {...s,marked:val};
    if(key==='build'&&edges.includes(val)){
      const old=s[s.corner];return {...s,[s.corner]:old.length===1?[old[0],val]:[val]};
    }
    if(key==='clear-pair')return {...s,[s.corner]:[]};
    return s;
  }
  function move(s,key,screen){
    const pt=view.world(screen),p=p3(s.h);
    if(key==='P')return sideAction(s,'height',G.clamp(Math.round(pt[1]*10)/10,1,16));
    if(key==='corner')return sideAction(s,'viewpoint',G.norm(G.sub(pt,p.O))<G.norm(G.sub(pt,p.P))?'O':'P');
    return s;
  }
  const edgeLabels=ids=>ids.length===2?M.fraction(ids[0],ids[1]):'…';
  function pairData(s){
    const len={OF:9,FP:s.h,OP:Math.hypot(9,s.h)};
    const fn=corner=>['sin','cos','tan'][ratioNames(corner).findIndex(pair=>pair.join()===s[corner].join())]||'';
    const value=corner=>s[corner].length===2?len[s[corner][0]]/len[s[corner][1]]:null;
    return {a:fn('O'),b:fn('P'),x:value('O'),y:value('P')};
  }
  function role(c,e){return ratioNames(c)[0][0]===e?['對邊','opposite leg']:e==='OP'?['斜邊','hypotenuse']:['鄰邊','adjacent leg'];}
  function holdArc(p,corner){
    const {p:at,start,span}=G.inner([p.O,p.F,p.P],corner==='O'?0:2);
    return {at,start,span,grip:G.at(at,start+span/2,1.3)};
  }
  const main={
    title:['交換所選的角','Switch the marked corner'],fragment:'swap-corners',initial:states,act:sideAction,move,
    render(s,u){
      const p=p3(s.h),order=[p.O,p.F,p.P],angle=G.degrees(Math.atan2(s.h,9)),active=holdArc(p,s.corner),{a,b,x,y}=pairData(s);
      let pic=G.poly(view,order,C.ink,C.teal,.06)+G.right(view,p.F,90,Math.min(.6,s.h/3));
      pic+=G.line(view,p[s.marked[0]],p[s.marked[1]],C.teal,4,'8 3');
      for(const edge of edges){
        pic+='<g role="button" tabindex="0" data-lab-action="mark" data-value="'+edge+'" aria-label="'+edge+'">'+G.line(view,p[edge[0]],p[edge[1]],'transparent',16)+'</g>';
      }
      for(const c of ['O','P']){
        const arc=holdArc(p,c),selected=c===s.corner;
        pic+=G.arc(view,p[c],arc.start,arc.span,1.25,selected?C.orange:C.thin,selected?3:1.3);
        if(!selected)pic+='<g role="button" tabindex="0" aria-label="'+c+'" data-lab-action="viewpoint" data-value="'+c+'">'+G.point(view,arc.grip,'transparent',13)+'</g>';
      }
      pic+=G.mark(view,p.P,'P',C.teal,u.t('移動 P 改變三角形','Drag P to change triangle shape'));
      pic+=G.mark(view,active.grip,'corner',C.orange,u.t('把所選角弧移到另一頂點','Move the active arc to the other vertex'),5);
      pic+=G.vertexLabels(view,p,420,280,{O:[-1,1],F:[1,1],P:[1,-1]});
      let ctl=intro(u,'保持虛線所標的邊。把橙色角弧移到另一個角，或點選另一個角。這條邊的新角色是甚麼？',
        'Keep the dashed side marked. Move the orange arc to the other corner, or tap the other arc. What role does the same side now have?')+
        G.actions(['O','P'].map(c=>u.button('viewpoint',['選 ∠'+c,'Mark ∠'+c],c,s.corner===c)).join(''))+
        u.range('height',['直角邊 FP','Leg FP'],s.h,1,16,.1)+
        G.actions(u.button('height',['等腰直角三角形','Isosceles right triangle'],9)+u.button('height',['3–4–5 相似形','3–4–5 shape'],12))+
        u.select('mark',['追蹤同一條邊','Track the same side'],s.marked,edges.map(e=>[e,[e,e]]))+
        intro(u,'為 ∠'+s.corner+' 建立商：依次選分子、分母。切換角後，已建立的商留在原來的角。','Build a quotient for ∠'+s.corner+': choose numerator, then denominator. Switching corners keeps the quotient attached to its original angle.')+
        G.actions(edges.map(edge=>u.button('build',[edge,edge],edge,s[s.corner].includes(edge))).join('')+u.button('clear-pair',['重選這個商','Clear this quotient']))+
        u.math('∠O　'+edgeLabels(s.O)+'　　 ∠P　'+edgeLabels(s.P))+
        G.actions(show(u,'angles','兩個角','Angles')+show(u,'role','同一邊的角色','Role of the marked side')+
          show(u,'match','檢驗兩個商','Test the quotients')+show(u,'identity','互餘角關係','Complementary identities'));
      if(u.visible('angles'))ctl+=result('angles',u.math('∠O ≈ '+round(angle)+'°　∠P ≈ '+round(90-angle)+'°　∠O + ∠P = 90°'));
      if(u.visible('role'))ctl+=result('role',s.marked+'　∠O · '+u.text(role('O',s.marked))+'　 ∠P · '+u.text(role('P',s.marked)));
      if(u.visible('match')){
        if(!a||!b)ctl+=result('match',u.t('為每個角各建一個三角比。請核對比的次序。','Build a trigonometric ratio at each corner. Check the order of the sides.'));
        else{
          const eq=(a==='sin'&&b==='cos'||a==='cos'&&b==='sin'),recip=a==='tan'&&b==='tan';
          ctl+=result('match',u.math(a+' O ≈ '+round(x)+'　　 '+b+' P ≈ '+round(y))+
            (eq?u.t('兩個商使用相同的分子邊及分母邊，故必定相等。','The same two sides appear in the same order, giving equal quotients for every shape.'):
              recip?u.t('分子與分母互換，乘積恆為 1。'+(near(s.h,9)?'此時兩角均為 45°，兩商也剛好相等。':'此時兩商大小不同。'),
                'Numerator and denominator swap. The product is always 1. '+(near(s.h,9)?'Both angles are 45° here, so both quotients also equal 1.':'Here the two quotients differ.')):
              near(x,y)?u.t('這次數值相等。拖動 P，測試是否每個形狀都相等。','The values agree in this pose. Drag P to test whether equality survives.'):
              u.t('這兩個商的數值不同。比較兩次選擇的邊。','These quotients differ. Compare the two side selections.')));
        }
      }
      if(u.visible('identity'))ctl+=result('identity',u.math('sin O = cos P　 cos O = sin P　 tan O × tan P = 1')+
        intro(u,'兩個銳角互餘，把 O 換成 θ、P 換成 90° − θ 仍然成立。','The two acute angles are complementary. Substitute θ for O and 90° − θ for P.'));
      return G.workspace(u.svg(pic,['同一三角形的兩個所選角','Two reference angles in one triangle'],420,280,'group'),ctl);
    }
  };
  const comparison={
    title:['這兩個角互餘嗎？','Are these angles complementary?'],fragment:'test-two-angles',
    initial:()=>({theta:32,phi:58,locked:true}),
    act(s,k,v){
      if(k==='linked')return {...s,locked:!s.locked,phi:s.locked?s.phi:90-s.theta};
      if(!['theta','phi'].includes(k)||(!Number.isFinite(+v)||+v<1||+v>89)||s.locked&&k==='phi')return s;
      return {...s,[k]:+v,...(s.locked?{phi:90-v}:{})};
    },
    move(s,key,pt){
      if(!['theta','phi'].includes(key)||s.locked&&key==='phi')return s;
      const v=G.frame(key==='theta'?30:242,181,14),p=v.world(pt);
      return this.act(s,key,G.clamp(Math.round(G.degrees(Math.atan2(p[1],p[0]))),1,89));
    },
    render(s,u){
      let pic='';
      for(const [i,key] of ['theta','phi'].entries()){
        const frame=G.frame(i?242:30,181,14),v=G.mul(G.direction(s[key]),10),p=[[0,0],[v[0],0],v];
        pic+=G.poly(frame,p,C.ink,i?C.blue:C.teal,.11)+G.right(frame,p[1],90,Math.min(.6,v[0]/4,v[1]/4))+
          G.arc(frame,p[0],0,s[key],1.3,C.orange)+G.label(frame,p[0],i?'φ':'θ',C.ink,18,[-10,12]);
        pic+=s.locked&&i?G.point(frame,v,C.teal):G.mark(frame,v,key,C.teal,u.t('拖動所選角','Drag the angle'));
      }
      let ctl=intro(u,'左圖看 sin θ，右圖看 cos φ。解除連動後，只改右圖的銳角 φ，測試兩者甚麼時候相等。','Compare sin θ on the left with cos φ on the right. Unlink the triangles and vary only the acute angle φ in the right-hand triangle to test when they agree.')+
        u.range('theta',['左圖 θ（°）','Left θ (°)'],s.theta,1,89)+u.button('linked',s.locked?['解除互餘連動','Unlink the angles']:['鎖定互餘','Link as complements'],undefined,s.locked)+
        (s.locked?'':u.range('phi',['右圖 φ（°）','Right φ (°)'],s.phi,1,89))+
        G.actions(show(u,'total','兩角之和','Angle sum')+show(u,'check','比較比值','Compare ratios'));
      if(u.visible('total'))ctl+=result('total',u.math(s.theta+'° + '+s.phi+'° = '+(s.theta+s.phi)+'°'));
      if(u.visible('check'))ctl+=result('check',u.math('sin θ ≈ '+round(Math.sin(G.radians(s.theta)))+'　 cos φ ≈ '+round(Math.cos(G.radians(s.phi))))+
        (s.theta+s.phi===90?u.t('兩角互餘，兩值相等。','The angles are complementary and the two values agree.'):
          u.t('這兩角不互餘，所比較的值不相等。','The two angles are not complementary, and the ratios differ.')));
      return G.workspace(u.svg(pic,['分別比較兩個銳角的三角形','Two triangles with separate acute angles'],426,215,'group'),ctl);
    }
  };
  function practice(rng,level,variant){
    const draw=(a,b)=>G.integer(rng,a,b),alt=variant??draw(0,1),x=draw(13,42)+(alt?33:0),y=90-x;
    const [o,f,p]=['ABC','QRT','JKL'][draw(0,2)],names=o+f+p,turn=draw(-134,131);
    let opp=Math.sin(G.radians(x)),adj=Math.cos(G.radians(x));
    let prompt,fields,correct,explain,hint,fieldChoices;
    const choice=(id,zh,en)=>[id,[zh,en]];
    if(level===0){
      const fn=alt?'cos':'sin',other=alt?'sin':'cos',edge=alt?o+f:f+p;
      prompt=['∠'+f+' = 90°，∠'+o+' = '+x+'°。'+fn+' '+o+' 等於 '+other+' '+p+'。找出 ∠'+p+' 的度數，並寫出兩個商共用的分子邊。',
        'Angle '+f+' is 90° and angle '+o+' is '+x+'°. '+fn+' '+o+' equals '+other+' '+p+'. Find angle '+p+' and name the side used as numerator in both ratios.'];
      fields=[['角度（°）','Angle (°)'],['分子的邊','Numerator side']];
      correct=r=>G.gradeNumber(r[0],y)&&[edge,[...edge].reverse().join('')].includes(String(r[1]).trim().toUpperCase());
      hint=['兩個銳角合成直角。換角前後沿同一條邊追蹤。','The two acute angles make a right angle together. Trace the physical side before and after switching.'];
      explain=['∠'+p+' = '+y+'°，分子都是 '+edge+'。','Angle '+p+' = '+y+'°. Both use '+edge+' as numerator.'];
    }else if(level===1){
      const fn=alt?'cos':'sin',other=alt?'sin':'cos';
      prompt=['不用計算機，求 '+fn+'²'+x+'° + '+fn+'²'+y+'°。若保留第一項，要把第二項的函數改為甚麼（sin 或 cos），並使用 '+x+'°？再寫出總和。',
        'Evaluate '+fn+'²'+x+'° + '+fn+'²'+y+'° without a calculator. Keep the first term. Which function (sin or cos) at '+x+'° replaces the second term? Then give the sum.'];
      fields=[['取代的函數','Replacement function'],['平方和','Sum of squares']];
      correct=r=>String(r[0]).trim().toLowerCase()===other&&G.gradeNumber(r[1],1);
      hint=['把兩個三角比寫成同一個角的函數，然後找出平方和。','Write the two ratios using the same angle, then compare their squared values.'];
      explain=[fn+'²'+y+'° = '+other+'²'+x+'°。同角的正弦平方和餘弦平方之和是 1。',
        fn+'²'+y+'° = '+other+'²'+x+'°. Sine squared plus cosine squared of the same angle equals 1.'];
    }else if(alt){
      prompt=['已知銳角 α 滿足 tan α × tan '+x+'° = 1。求 α，並判斷哪項理由可證明這是唯一的銳角答案。',
        'An acute angle α satisfies tan α × tan '+x+'° = 1. Find α and identify why the acute solution is unique.'];
      fields=[['α（°）','α (°)'],['理由','Reason']];
      const choices=[choice('reciprocal','互餘角的正切互為倒數，且正切隨銳角嚴格遞增。','Complementary tangents are reciprocal, and tangent strictly increases on the acute interval.'),
        choice('equal','兩角的正切相等時，乘積必定為 1。','Equal tangents necessarily have product 1.')];
      fieldChoices={1:draw(0,1)?choices:choices.reverse()};
      correct=r=>G.gradeNumber(r[0],y)&&r[1]==='reciprocal';
      hint=['先將乘積改寫成倒數，再想想兩個不同銳角能否有同一個正切。','Rewrite the product as a reciprocal. Can distinct acute angles share a tangent?'];
      explain=['α = '+y+'°。互餘角的正切互為倒數；嚴格遞增性保證唯一。','α = '+y+'°. Complementary tangents are reciprocals. Strict increase gives uniqueness.'];
    }else{
      const triple=[[3,4,5],[5,12,13],[8,15,17],[7,24,25]][draw(0,3)];
      const swap=draw(0,1),b=triple[swap],a=triple[1-swap],h=triple[2];
      opp=b;adj=a;const ans=N.frac(a*a-b*b,a*b);
      prompt=['銳角 θ 滿足 cos(90° − θ) = '+b+' ÷ '+h+'。求 tan θ 及 tan(90° − θ) − tan θ。請給出準確值。',
        'For acute θ, cos(90° − θ) = '+b+' ÷ '+h+'. Find tan θ and then tan(90° − θ) − tan θ exactly.'];
      fields=[['tan θ','tan θ'],['兩個正切之差','Difference of tangents']];
      correct=r=>N.same(N.parse(r[0]),N.frac(b,a))&&N.same(N.parse(r[1]),ans);
      hint=['先把已知量寫成 sin θ，以直角三角形找出鄰邊，再交換所選的角。','Rewrite the given ratio as sin θ. Recover the adjacent leg of a right triangle, then switch the marked corner.'];
      explain=['tan θ = '+b+' ÷ '+a+'。先後兩項的差為 '+a+' ÷ '+b+' − '+b+' ÷ '+a+' = '+ans[0]+' ÷ '+ans[1]+'。',
        'tan θ = '+b+' ÷ '+a+'. The requested difference is '+a+' ÷ '+b+' − '+b+' ÷ '+a+' = '+ans[0]+' ÷ '+ans[1]+'.'];
    }
    const q={[o]:[0,0],[f]:[adj,0],[p]:[adj,opp]},scaled=Object.fromEntries(Object.entries(q).map(([id,pt])=>[id,G.rotate(G.mul(pt,10),turn)]));
    const figure=u=>G.labelledFigure(u,['銳角與互餘角','Acute and complementary angles'],scaled,[names],[],[],v=>
      G.right(v,scaled[f],turn+90,8/v.scale)+G.arc(v,scaled[o],turn,G.degrees(Math.atan2(opp,adj)),16/v.scale,C.orange,2));
    return {prompt,figure,fields,fieldChoices,hint,solution:explain,grade:r=>Array.isArray(r)&&r.length===2&&correct(r)};
  }
  const visits=[0,0,0];root.S3TrigSections||={};
  root.S3TrigSections[5]={modules:[main,comparison],generate:practice,practice:(rng,l)=>practice(rng,l,visits[l]++%2)};
  if(typeof module!=='undefined'&&module.exports)module.exports={main,comparison,pairData,practice,view};
})(globalThis);
