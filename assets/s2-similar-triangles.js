(function(root) {
  const G = root.S1Planar, C = G.colors;
  const left = G.frame(154,168,21), right = G.frame(475,168,21);
  const format = x => G.number(G.round(x,2));
  const snap = (x,lo,hi,step=.05) => G.round(G.clamp(Math.round(x/step)*step,lo,hi),4);
  const side = (p,i) => G.norm(G.sub(p[i],p[(i+1)%p.length]));
  const perimeter = p => p.reduce((total,_,i)=>total+side(p,i),0);
  const mean = points => G.mul(points.reduce(G.add,[0,0]),1/points.length);
  const names = ['ABC','DEF'];
  const edgeName = (labels,i) => labels[i]+labels[(i+1)%labels.length];
  function triangle(x,y) { return [[-2,-1],[2,-1],[x,y]]; }
  function copy(points,k,angle,flip=false) {
    return points.map(([x,y])=>G.rotate([k*x*(flip?-1:1),k*y],angle));
  }
  function draw(view,p,labels,color) {
    const center=mean(p);
    return G.poly(view,p,color,color,.09)+p.map((v,i)=>{
      const delta=G.sub(v,center),d=G.norm(delta);
      return G.label(view,v,labels[i],color,19,[16*delta[0]/d,-16*delta[1]/d]);
    }).join('');
  }
  const scaleControl = (s,u) => u.range('k',['放縮倍數（右圖 ÷ 左圖）','Scale factor (right ÷ left)'],s.k,.5,1.75,.25);
  const toggle = (u,key,zh,en) => u.reveal(key,['顯示'+zh,'Show '+en],['收起'+zh,'Hide '+en]);
  const result = html => '<p class="lab-caption" data-lab-result>'+html+'</p>';
  const guide = html => '<p>'+html+'</p>';
  const diagram = (u,body,title) => u.svg(body,title,640,340,'group');
  const nestedView=G.frame(264,245,44);
  function nestedGeometry(t,outer=[[0,4],[-3,0],[5,0]]) {
    const [a,b,c]=outer;
    return {a,b,c,d:G.lerp(a,b,t),e:G.lerp(a,c,t)};
  }
  function nestedLines(v,{a,b,c,d,e}) {
    let body=G.poly(v,[a,b,c],C.ink,C.paper,0)+G.line(v,d,e,C.blue);
    for(const [start,end] of [[b,c],[d,e]]) {
      const mid=G.midpoint(start,end),dir=G.bearing(G.sub(end,start));
      body+=G.arrow(v,G.at(mid,dir+180,8/v.scale),mid,C.ink,2);
    }
    for(const [pt,id,dx,dy] of [[a,'A',0,-17],[b,'B',-15,13],[c,'C',15,13],[d,'D',-18,0],[e,'E',17,-2]])
      body+=G.label(v,pt,id,C.ink,19,[dx,dy]);
    return body;
  }
  const partnerControls=(s,u)=>G.actions(u.button('partner','AB','AB',s.partner==='AB')+u.button('partner','DB','DB',s.partner==='DB'));
  function nested(s,u) {
    const g=nestedGeometry(s.part/100),{a,b,c,d,e}=g,v=nestedView;
    const distances={AD:G.norm(G.sub(a,d)),AB:G.norm(G.sub(b,a)),DB:G.norm(G.sub(b,d)),DE:G.norm(G.sub(d,e)),BC:G.norm(G.sub(b,c))};
    let body=nestedLines(v,g),readings='';
    if(s.partner){
      const strips=G.frame(124,284,46);
      for(const [index,id] of ['AD',s.partner].entries()){
        const length=distances[id],row=-index*.59,ink=index?C.blue:C.teal;
        body+=G.line(strips,[0,row],[length,row],ink,5)+G.point(strips,[0,row],ink,3)+G.point(strips,[length,row],ink,3)+
          G.label(strips,[0,row],id,ink,16,[-26,0])+G.label(strips,[length,row],format(length)+' cm',ink,16,[9,0],'start');
      }
    }
    if(u.visible('nested-angles')){
      for(const [poly,i,radius,color] of [[[a,b,c],0,.42,C.purple],[[a,b,c],1,.45,C.orange],[[a,d,e],1,.36,C.orange]]){
        const k=G.inner(poly,i);body+=G.arc(v,k.p,k.start,k.span,radius,color);
      }
      readings+=result('∠DAE = ∠BAC · ∠ADE = ∠ABC');
    }
    body+=G.mark(v,d,'D',C.teal,u.t('沿 AB 移動 D','Slide D along AB')).replace('data-step="44"','data-step="11"');
    const F=root.MathRenderer.fraction;
    if(u.visible('nested-ratios')&&s.partner){
      const fraction=(id,p,q)=>{let m=p,n=q;while(n){const r=m%n;m=n;n=r;}return F(id[0],id[1])+' = '+F(p/m,q/m);};
      readings+=result(fraction(['DE','BC'],s.part,100)+'　·　'+fraction(['AD',s.partner],s.part,s.partner==='AB'?100:100-s.part));
    }
    if(u.visible('nested-rule'))readings+=result('△ADE ∼ △ABC · '+u.t('共用頂角 A，且 DE ∥ BC，所以兩個底角分別對應相等。','The triangles share angle A. DE ∥ BC gives equal corresponding base angles.'));
    const controls=guide(u.t('D 向 B 移近時，應把 AD 與哪一段比較，才能預測 DE？','As D moves towards B, which length should you compare with AD to predict DE?'))+
      G.actions(u.button('step',['向 A 移','Towards A'],-1)+u.button('step',['向 B 移','Towards B'],1)+u.button('half',['移至中點','Midpoint']))+
      guide(u.t('選擇與 AD 比較的線段。','Choose a segment to compare with AD.'))+partnerControls(s,u)+
      G.actions((s.partner?toggle(u,'nested-ratios','長度比','length ratios'):'')+toggle(u,'nested-angles','對應角','angle evidence')+toggle(u,'nested-rule','相似理由','similarity reason'));
    return G.workspace(diagram(u,body,['嵌套三角形','Nested triangles']),controls+readings);
  }
  const properties = {
    title:['配對與放縮','Match and scale'],
    initial:()=>({x:-.65,y:2.25,k:1.25,angle:35,flip:false,selected:0,construction:'separate',part:50,partner:''}),
    move(s,key,point) {
      if(s.construction==='nested'&&key==='D'){
        const {a,b}=nestedGeometry(0),ab=G.sub(b,a),delta=G.sub(nestedView.world(point),a);
        return {...s,part:snap(100*G.dot(delta,ab)/G.dot(ab,ab),20,85,1)};
      }
      if(key!=='C')return;
      const [x,y]=left.world(point);
      return {...s,x:snap(x,-1.8,1.8),y:snap(y,.55,3)};
    },
    act(s,key,value) {
      if(key==='construction'||key==='partner')return {...s,[key]:value};
      if(key==='step'||key==='half')return {...s,part:key==='half'?50:G.clamp(s.part+Number(value)*5,20,85)};
      if(key==='k'||key==='angle'||key==='selected')return {...s,[key]:Number(value)};
      if(key==='flip')return {...s,flip:!s.flip};
    },
    render(s,u) {
      const modes=G.actions(u.button('construction',['分開的三角形','Separate triangles'],'separate',s.construction==='separate')+
        u.button('construction',['嵌套三角形','Nested triangles'],'nested',s.construction==='nested'));
      if(s.construction==='nested')return modes+nested(s,u);
      const p=triangle(s.x,s.y),q=copy(p,s.k,s.angle,s.flip),i=s.selected;
      let body=draw(left,p,names[0],C.teal)+draw(right,q,names[1],C.blue);
      if(u.visible('edges')) {
        for(const [v,points] of [[left,p],[right,q]])body+=G.line(v,points[i],points[(i+1)%3],C.orange,4);
      }
      if(u.visible('angles')) {
        for(const [v,points] of [[left,p],[right,q]]) {
          const a=G.inner(points,i); body+=G.wedge(v,a.p,a.start,a.span,.5,C.purple,true);
        }
      }
      body+=G.mark(left,p[2],'C',C.teal,u.t('移動 C','Move C'));
      const tools=guide(u.t('拖動 C，再旋轉右圖。哪個頂點仍與 C 對應？','Drag C, then rotate the copy. Which vertex still corresponds to C?'))+
        scaleControl(s,u)+u.range('angle',['旋轉角度','Rotation (°)'],s.angle,-180,180,5)+
        u.button('flip',['左右反射','Reflect'],undefined,s.flip)+
        u.select('selected',['觀察左圖頂點及下一條邊','Inspect vertex and outgoing side'],i,[0,1,2].map(j=>[j,names[0][j]+' · '+edgeName(names[0],j)]))+
        G.actions(toggle(u,'edges','一對邊','side pair')+toggle(u,'angles','一對角','angle pair')+toggle(u,'rule','相似關係','similarity statement'));
      let readings='';
      if(u.visible('edges'))readings+=result(edgeName(names[1],i)+' ÷ '+edgeName(names[0],i)+' = '+format(s.k)+'　('+u.t('邊長約','lengths ≈')+' '+format(side(q,i))+' cm, '+format(side(p,i))+' cm)');
      if(u.visible('angles'))readings+=result('∠'+names[0][i]+' = ∠'+names[1][i]+' ≈ '+G.angleText(G.inner(p,i).span));
      if(u.visible('rule'))readings+=result('△ABC ∼ △DEF · '+u.t('每一對對應邊均有相同的右對左比。','Every corresponding side pair has the same right-to-left ratio.'));
      return modes+G.workspace(diagram(u,body,this.title),tools+readings);
    }
  };

  // AB=4 and AC=3. In SSS mode the third side determines the hinge by cosine rule.
  function arms(angle) {
    const a=[-1.7,-1.2];
    return [a,G.add(a,[4,0]),G.at(a,angle,3)];
  }
  function conditionModel(s) {
    const third=s.mode==='sss'?s.third:0;
    const angle=s.mode==='aaa'?90:s.mode==='sss'?
      G.degrees(Math.acos(G.clamp((25-third*third)/24,-1,1))):s.hinge;
    const a=arms(90),b=copy(arms(angle),s.k,s.turn);
    return {a,b,angle,similar:Math.abs(angle-90)<1e-7};
  }
  const conditions = {
    title:['哪些證據足夠？','Which evidence is sufficient?'],
    initial:()=>({mode:'aaa',k:1.25,turn:20,third:5,hinge:88}),
    resetPresentationOn:['mode'],
    act(s,key,v) {
      if(key==='mode')return {...s,mode:v};
      if(key==='match')return {...s,third:5,hinge:90};
      if(['k','turn','third','hinge'].includes(key))return {...s,[key]:Number(v)};
    },
    move(s,key,point) {
      if(key!=='F')return;
      const local=G.mul(G.rotate(right.world(point),-s.turn),1/s.k);
      const theta=snap(G.bearing(G.sub(local,arms(90)[0])),20,145,1);
      if(s.mode==='aaa')return {...s,k:snap(G.norm(right.world(point))/G.norm(arms(90)[2]),.5,1.75,.25)};
      return s.mode==='sas'?{...s,hinge:theta}:{...s,third:snap(Math.sqrt(25-24*Math.cos(G.radians(theta))),1.7,6.6,.05)};
    },
    render(s,u) {
      const {a,b,angle,similar}=conditionModel(s);
      const aaa=s.mode==='aaa',sss=s.mode==='sss';
      let body=draw(left,a,'ABC',C.teal)+draw(right,b,'DEF',C.blue);
      for(const [view,points] of [[left,a],[right,b]]) {
        if(aaa || !sss) for(const i of aaa?[0,1,2]:[0]){
          const v=G.inner(points,i);body+=G.arc(view,v.p,v.start,v.span,.32+i*.14,C.purple);
        }
      }
      body+=G.mark(right,b[2],'F',C.blue,u.t('移動 F','Move F'));
      const tools=u.select('mode',['給定條件','Given evidence'],s.mode,[['aaa',['三對角','Three angle pairs']],['sss',['三對邊','Three side pairs']],['sas',['兩對邊及夾角','Two side pairs and included angle']]])+
        guide(u.t(aaa?'拖動 F 改變大小。三對角會改變嗎？':'維持兩對邊的比，拖動 F。兩個三角形一定相似嗎？',aaa?'Drag F to resize. Do the three angle pairs change?':'Keep two side ratios fixed and move F. Must the triangles be similar?'))+
        scaleControl(s,u)+u.range('turn',['右圖方向（°）','Orientation (°)'],s.turn,-180,180,5)+
        (aaa?'':sss?u.range('third',['右圖第三邊 ÷ 放縮倍數（cm）','Third side on right ÷ scale factor (cm)'],G.round(s.third,3),1.7,6.6,.001):
          u.range('hinge',['右圖夾角（°）','Right included angle (°)'],s.hinge,20,145))+
        (aaa?'':u.button('match',sss?['使第三對邊同比','Match third ratio']:['使夾角相等','Match included angle']))+
        G.actions(toggle(u,'evidence','比較數值','measurements')+toggle(u,'verdict','判斷及理由','decision and reason'));
      let readings='';
      if(u.visible('evidence'))readings+=result(aaa?[0,1,2].map(i=>'∠'+'ABC'[i]+' = ∠'+'DEF'[i]+' ≈ '+G.angleText(G.inner(a,i).span)).join('　'):
        'DE/AB = DF/AC = '+format(s.k)+'　'+(sss?'EF/BC ≈ '+G.number(G.round(side(b,1)/side(a,1),6)):'∠A = 90° · ∠D ≈ '+G.angleText(angle)));
      if(u.visible('verdict'))readings+=result(similar?'△ABC ∼ △DEF · '+(aaa?'AAA':sss?u.t('三邊成比例','Three sides proportional'):u.t('兩邊成比例，夾角相等','Two sides proportional, included angle equal')):
        u.t(sss?'第三對邊的比不同，這兩個三角形不相似。':'兩對邊成比例仍不足夠。圖中對應夾角不同。',sss?'The third ratio differs. This pair is dissimilar.':'Two proportional side pairs alone are insufficient. The corresponding included angles here differ.'));
      return G.workspace(diagram(u,body,this.title),tools+readings);
    }
  };

  function rectangle(w,h) {return [[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]];}
  const figures = {
    title:['周界會怎樣改變？','How does perimeter change?'],
    initial:()=>({w:4,h:2,k:1.25,stretch:1}),
    act(s,key,v) {
      if(['w','h','k','stretch'].includes(key))return {...s,[key]:Number(v)};
      if(key==='restore')return {...s,stretch:1};
    },
    move(s,key,pt) {
      if(key==='corner') {
        const [x,y]=left.world(pt);
        return {...s,w:snap(2*x,3.5,5,.25),h:snap(2*y,1,3,.25)};
      }
    },
    render(s,u){
      const a=rectangle(s.w,s.h),b=rectangle(s.w*s.k*s.stretch,s.h*s.k);
      const body=draw(left,a,'ABCD',C.teal)+draw(right,b,'EFGH',C.blue)+G.mark(left,a[2],'corner',C.teal,u.t('改變長闊','Change both dimensions'));
      const tools=guide(u.t('拖動 C，再只拉闊右圖。兩圖的四個角仍相等，還有甚麼需要檢查？','Move C, then stretch only the width of the copy. All four angles still match. What else needs checking?'))+
        scaleControl(s,u)+u.range('stretch',['額外水平拉闊倍數','Extra horizontal stretch'],s.stretch,1,1.5,.05)+
        u.button('restore',['恢復同比例','Restore uniform scale'])+
        G.actions(toggle(u,'lengths','對應邊長','edge lengths')+toggle(u,'perimeters','周界及關係','perimeters and relationship'));
      const lengths=u.visible('lengths')?result('AB = '+format(side(a,0))+' cm · BC = '+format(side(a,1))+' cm<br>EF = '+format(side(b,0))+' cm · FG = '+format(side(b,1))+' cm'):'';
      const sum=p=>p.map((_,i)=>G.number(G.round(side(p,i),6))).join(' + ')+' = '+G.number(G.round(perimeter(p),6))+' cm';
      const totals=u.visible('perimeters')?result('P(ABCD) = '+sum(a)+'<br>P(EFGH) = '+sum(b)+'<br>'+
        (s.stretch===1?u.t('所有邊同乘','Every side is scaled by')+' '+s.k+' · P(EFGH) = '+s.k+' × P(ABCD)':
          u.t('水平與垂直的放縮倍數不同，只有等角不足以確定相似。','The horizontal and vertical factors differ. Equal angles alone are insufficient for similar polygons.'))):'';
      return G.workspace(diagram(u,body,this.title),tools+lengths+totals);
    }
  };

  function problemFigure(p,q,labels,edges,angles) {
    return u=>{
      const extent=pts=>Math.max(...pts.map(G.norm));
      const scale=Math.min(28,112/Math.max(extent(p),extent(q)));
      let body='';
      for(const [index,points] of [p,q].entries()){
        const view=G.frame(index?472:164,125,scale),color=index?C.blue:C.teal;
        body+=draw(view,points,labels[index],color);
        for(const [j,caption] of Object.entries(edges[index]||{})){
          const mid=G.midpoint(points[j],points[(Number(j)+1)%points.length]);
          const delta=G.sub(mid,mean(points)),d=G.norm(delta);
          body+=G.label(view,mid,caption,color,16,[16*delta[0]/d,-16*delta[1]/d]);
        }
        for(const j of angles?.[index]||[]){
          const a=G.inner(points,j);body+=G.arc(view,a.p,a.start,a.span,.35,C.purple);
        }
      }
      return u.svg(body,['題目圖形','Problem diagram'],640,250);
    };
  }
  function numerical(prompt,answer,figure,hint,solution,data) {
    return {prompt,answer,figure,hint,solution,data,grade:v=>G.gradeNumber(v,answer)};
  }
  function practice(section,random,level) {
    const n=G.integer(random,2,6),m=G.integer(random,2,5);
    const k=[.5,1.5,2][G.integer(random,0,2)],rotation=G.integer(random,-5,5)*13;
    const source=triangle(-2,2),target=copy(source,k,rotation,random()<.5);
    const data={section,level,n,m,k};
    if(section===1) {
      const switchOrder=random()<.5,labels=switchOrder?['ABC','FDE']:names;
      const [d,e,f]=labels[1];
      if(level===2 && random()<.32){
        const ad=n,db=m,ab=ad+db,bc=ab*k;
        const outer=[[ab*.6,ab*.8],[0,0],[bc,0]].map(p=>G.rotate(p,rotation));
        const center=mean(outer),scale=83/Math.max(...outer.map(p=>G.norm(G.sub(p,center))));
        const v=G.frame(320-center[0]*scale,121+center[1]*scale,scale);
        const figure=u=>u.svg(nestedLines(v,nestedGeometry(ad/ab,outer)),['嵌套三角形','Nested triangles'],640,250);
        const text='DE ∥ BC, AD = '+ad+' cm, DB = '+db+' cm, BC = '+bc+' cm';
        const feedback=['DB 是餘下的一段。對照 △ADE 與 △ABC，先把 AD 和 DB 合成整條 AB。','DB is the remaining segment. In triangles ADE and ABC, combine AD and DB to make the whole AB.'];
        return numerical([text+'。求 DE（cm）。',text+'. Find DE (cm).'],n*k,figure,feedback,
          ['AB = '+ab+' cm。DE = '+bc+' × '+ad+' ÷ '+ab+' = '+n*k+' cm。','AB = '+ab+' cm. DE = '+bc+' × '+ad+' ÷ '+ab+' = '+n*k+' cm.'],{...data,nestedWhole:true});
      }
      if(level===2 && random()<.5){
        const fraction=[.25,.5,.75][G.integer(random,0,2)],length=4*n;
        const figure=u=>{
          const v=G.frame(306,154,35),p=source;
          const d=G.lerp(p[0],p[1],fraction),e=G.lerp(p[0],p[2],fraction);
          return u.svg(draw(v,p,'ABC',C.blue)+G.line(v,d,e,C.orange,3)+
            G.label(v,d,'D',C.orange,17,[3,18])+G.label(v,e,'E',C.orange,17,[-14,-1]),['嵌套相似三角形','Nested similar triangles'],640,246);
        };
        const answer=length*(1-fraction);
        return numerical(['DE ∥ BC，AE = '+3*n*fraction+' cm，AC = '+3*n+' cm，AB = '+length+' cm。求 DB（cm）。',
          'DE ∥ BC, AE = '+3*n*fraction+' cm, AC = '+3*n+' cm and AB = '+length+' cm. Find DB (cm).'],
          answer,figure,['先用對應邊求 AD，再檢查題目要求整段還是餘段。','Find AD by correspondence, then check which segment remains.'],
          ['DB = AB − AD = '+length+' − '+length*fraction+' = '+answer+' cm','DB = AB − AD = '+answer+' cm'],{...data,fraction});
      }
      const labelled=problemFigure(source,target,labels,[{0:4*n+' cm',2:level===2?'?':3*n+' cm'},{0:4*n*k+' cm',2:level===2?3*n*k+' cm':'?'}]);
      if(level===0){
        const pos=G.integer(random,0,2),answer=labels[1][pos];
        return {prompt:['已知 △ABC ∼ △'+labels[1]+'。'+names[0][pos]+' 的對應頂點是哪一點？','Given △ABC ∼ △'+labels[1]+', which vertex corresponds to '+names[0][pos]+'?'],figure:problemFigure(source,target,labels,[{},{}]),options:[d,e,f].sort(),answer,hint:['讀相似記號中每個字母的位置。','Track the order of letters in the statement.'],solution:[names[0][pos]+' ↔ '+answer+'。兩者在相似記號中的位置相同。',names[0][pos]+' ↔ '+answer+'. They occupy the same position in the similarity statement.'],data};
      }
      const answer=level===2?3*n:3*n*k;
      const wanted=level===2?'AC':d+f;
      return numerical(['△ABC ∼ △'+labels[1]+'。求 '+wanted+'（cm）。','△ABC ∼ △'+labels[1]+'. Find '+wanted+' (cm).'],answer,labelled,
        ['用同一方向比較兩對邊。','Use the same direction for both side ratios.'],
        [wanted+' = '+(level===2?3*n*k+' ÷ '+k:3*n+' × '+k)+' = '+answer+' cm',wanted+' = '+answer+' cm'],data);
    }
    if(section===2){
      const rule=level===0?'aaa':level===1?(random()<.5?'sss':'sas'):['sss','sas','two'][G.integer(random,0,2)];
      const a=arms(90),b=copy(rule==='two'?arms(87):a,k,rotation);
      if(level===2 && rule!=='two' && random()<.5){
        const labels=['DFE','EDF','FED','EFD'][G.integer(random,0,3)];
        const [d,e,f]=labels;
        const given=e+d+'/BA = '+f+d+'/CA = '+k+' · '+(rule==='sss'?e+f+'/BC = '+k:'∠'+d+' = ∠A');
        return {prompt:[given+'。完成 △ABC ∼ △___，輸入依序對應的三個字母。',
          given+'. Complete △ABC ∼ △___ with the three corresponding letters.'],
          figure:problemFigure(a,b,['ABC',labels],[{},{}]),answer:labels,grade:v=>String(v).trim().toUpperCase()===labels,
          hint:['先從兩個已知邊比找出共同頂點的配對。','Start with the vertex common to both side pairs.'],
          solution:[(rule==='sss'?'三邊成比例':'兩邊成比例，夾角相等')+'。A ↔ '+d+'，B ↔ '+e+'，C ↔ '+f+'。',
            (rule==='sss'?'Three sides proportional':'Two sides proportional with equal included angle')+'. A ↔ '+d+', B ↔ '+e+', C ↔ '+f+'.'],
          data:{...data,rule,ordered:labels}};
      }
      const options=[['三角對應相等','AAA'],['三邊成比例','Three sides proportional'],['兩邊成比例且夾角相等','Two sides proportional and included angle equal'],['證據不足','Insufficient evidence']];
      const index={aaa:0,sss:1,sas:2,two:3}[rule];
      const givens=rule==='aaa'?'∠A = ∠D, ∠B = ∠E, ∠C = ∠F':
        rule==='sss'?'DE/AB = EF/BC = FD/CA = '+k:'DE/AB = DF/AC = '+k+(rule==='sas'?' · ∠A = ∠D':'');
      return {prompt:[givens+'。根據已給條件，哪個判斷成立？',givens+'. Which conclusion follows from the givens?'],options,answer:options[index][1],
        figure:problemFigure(a,b,names,[{},{}],rule==='aaa'?[[0,1,2],[0,1,2]]:rule==='sas'?[[0],[0]]:null),
        hint:['查看給了幾對邊比、以及是否給出它們之間的角。','Count the side ratios and look for their included angle.'],
        solution:[options[index][0]+'。'+(rule==='two'?'這兩邊可繞夾角轉動。':'所以 △ABC ∼ △DEF。'),options[index][1]+'. '+(rule==='two'?'The included angle can vary.':'Hence △ABC ∼ △DEF.')],data:{...data,rule}};
    }
    const a=rectangle(n+m,n),b=copy(a,k,rotation);
    const original=perimeter(a);
    const want=level===0?'EF':level===1?'P(EFGH)':'BC';
    const answer=level===0?(n+m)*k:level===1?original*k:n;
    const given=level===2?'P(EFGH) = '+original*k+' cm':'BC = '+n+' cm';
    return numerical(['長方形 ABCD 和 EFGH 相似，ABCD ∼ EFGH，EF/AB = '+k+'，'+given+'。求 '+want+'（cm）。',
      'Similar rectangles ABCD and EFGH have EF/AB = '+k+' and '+given+'. Find '+want+' (cm).'],answer,
      problemFigure(a,b,['ABCD','EFGH'],[{0:n+m+' cm'},{}]),
      ['先區分哪個數是邊長、哪個是整個周界。','Distinguish a side length from the whole perimeter.'],
      [want+' = '+(level===0?(n+m)+' × '+k:level===1?original+' × '+k:(original*k)+' ÷ '+k+' ÷ 2 − '+(n+m))+' = '+answer+' cm',want+' = '+(level===0?(n+m)+' × '+k:level===1?original+' × '+k:(original*k)+' ÷ '+k+' ÷ 2 − '+(n+m))+' = '+answer+' cm'],data);
  }
  const sections=[
    ['1.1-similar-triangles',['相似三角形及其性質','Similar Triangles and Their Properties'],properties],
    ['1.2-similarity-conditions',['三角形相似的條件','Conditions for Triangles to Be Similar'],conditions],
    ['1.3-similar-figures',['相似平面圖形','Similar 2-D Figures'],figures]
  ].map(([path,title,model],i)=>({path,title,modules:[model],generate:(random,level)=>practice(i+1,random,level)}));
  const chapter={sections,models:{copy,conditionModel,perimeter,nestedGeometry}};
  root.FormLabs ||= {};root.FormLabs.s2 ||= {};root.FormLabs.s2[1]=chapter;
  if(typeof module!=='undefined'&&module.exports)module.exports=chapter;
})(globalThis);
