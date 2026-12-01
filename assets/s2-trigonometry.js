(function(root){
  const G=root.S1Planar,C=G.colors,M=root.MathRenderer;
  const cap=(x,lo,hi,dp=0)=>G.clamp(G.round(Number(x),dp),lo,hi);
  const fmt=(v,n=3)=>G.number(G.round(v,n));
  const sig=v=>Number(v.toPrecision(3));
  const L=(z,e)=>[z,e];
  const note=(u,z,e)=>'<p>'+u.t(z,e)+'</p>';
  const box=(u,html)=>'<div data-lab-result>'+u.math(html)+'</div>';
  const toggle=(u,id,z,e)=>u.reveal(id,['顯示'+z,'Show '+e],['收起'+z,'Hide '+e]);
  const buttons=(...parts)=>G.actions(parts.join(''));
  const roles={O:['對邊','Opposite'],A:['鄰邊','Adjacent leg'],H:['斜邊','Hypotenuse']};
  const functions={sin:['O','H'],cos:['A','H'],tan:['O','A']};
  const edgeKeys=['AB','BC','AC'];
  const roleAt=(ref,edge)=>edge==='AC'?'H':(edge==='AB')===(ref==='A')?'A':'O';
  const edgeFor=(ref,r)=>edgeKeys.find(e=>roleAt(ref,e)===r);
  function measures(adj,opp){
    return {O:opp,A:adj,H:Math.hypot(adj,opp)};
  }
  const ratio=(op,lengths)=>{const [p,q]=functions[op];return lengths[p]/lengths[q];};
  const trig=(angle,fn)=>Math[fn](G.radians(angle));
  function lengthsFor(angle,side,value){
    const h=side==='H'?value:value/trig(angle,side==='O'?'sin':'cos');
    return {O:h*trig(angle,'sin'),A:h*trig(angle,'cos'),H:h};
  }
  function chooseFn(first,second){
    return Object.keys(functions).find(k=>functions[k].includes(first)&&functions[k].includes(second));
  }
  function geom(adj,opp,degrees=0){
    return [[0,0],[adj,0],[adj,opp]].map(pt=>G.rotate(pt,degrees));
  }
  function layout(points,x=320,y=150,width=442,height=208,scaleLimit=Infinity){
    const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]),left=Math.min(...xs),bottom=Math.min(...ys);
    const w=Math.max(...xs)-left,h=Math.max(...ys)-bottom,scale=Math.min(width/w,height/h,scaleLimit);
    return G.frame(x-(left+w/2)*scale,y+(bottom+h/2)*scale,scale);
  }
  const segs=[[0,1],[1,2],[0,2]];
  function triangle(view,p,ref,settings={}){
    const center=G.mul(p.reduce(G.add,[0,0]),1/3),size=1/view.scale;
    let body=G.poly(view,p,C.ink,C.teal,.07);
    const i=ref==='A'?0:2,idx=G.inner(p,i),angleSize=Math.min(24*size,Math.min(G.norm(G.sub(p[0],p[1])),G.norm(G.sub(p[2],p[1])))*.35);
    body+=G.right(view,p[1],G.bearing(G.sub(p[2],p[1])),angleSize*.52,C.purple)+G.arc(view,p[i],idx.start,idx.span,angleSize,C.orange,3);
    p.forEach((point,j)=>{
      const diff=G.sub(point,center),d=G.norm(diff)||1;
      body+=G.label(view,point,'ABC'[j],j===i?C.orange:C.ink,19,[16*diff[0]/d,-16*diff[1]/d]);
    });
    for(const [j,[a,b]] of segs.entries()){
      const edge=edgeKeys[j],mid=G.midpoint(p[a],p[b]),delta=G.sub(mid,center),d=G.norm(delta);
      if(edge===settings.selected)body+=G.line(view,p[a],p[b],C.teal,4);
      if(settings.pickEdge)body+='<g data-lab-action="edge" data-value="'+edge+'" style="cursor:pointer">'+G.line(view,p[a],p[b],'transparent',17)+'</g>';
      if(settings.labels?.[edge])body+='<g data-labelled-edge="'+edge+'">'+G.label(view,mid,settings.labels[edge],C.ink,18,[19*delta[0]/d,-19*delta[1]/d])+'</g>';
    }
    if(settings.pickRef)for(const j of [0,2]){
      const [x,y]=view.point(p[j]);body+='<circle data-lab-action="ref" data-value="'+('ABC'[j])+'" cx="'+x+'" cy="'+y+'" r="19" fill="transparent" style="cursor:pointer"/>';
    }
    return body;
  }
  const dragMark=(view,p,k,name,step)=>G.mark(view,p,k,C.teal,name).replace(/data-step="[^"]+"/,'data-step="'+step+'"');
  const refButtons=(u,s)=>buttons(...['A','C'].map(i=>u.button('ref','∠'+i,i,s.ref===i)));
  const sideOptions=()=>Object.entries(roles);
  const roleNames=(u,k)=>u.text(roles[k]);
  const triangleNames=['直角三角形','Right triangle'];
  const sides={
    title:['哪條邊對着這個角？','Which side faces the angle?'],
    initial:()=>({adj:5,opp:3,turn:0,ref:'A',selected:''}),
    act(s,k,v){
      if(k==='ref')return {...s,ref:v};
      if(k==='edge')return {...s,selected:v};
      if(k==='turn')return {...s,turn:cap(v,-180,180)};
      if(k==='opp')return {...s,opp:cap(v,1,8,1)};
    },
    fromDragStart:true,
    move(s,k,xy){
      const p=geom(s.adj,s.opp,s.turn),view=layout(p),q=G.rotate(view.world(xy),-s.turn);
      return this.act(s,'opp',2*q[1]);
    },
    render(s,u){
      const p=geom(s.adj,s.opp,s.turn),v=layout(p);
      const names={};if(u.visible('names'))for(const e of edgeKeys)names[e]=roleNames(u,roleAt(s.ref,e));
      const body=triangle(v,p,s.ref,{labels:names,selected:s.selected,pickEdge:true,pickRef:true})+
        dragMark(v,G.midpoint(p[1],p[2]),'height',u.t('拉動以調整邊 BC','Drag to resize BC'),8);
      return G.workspace(u.svg(body,triangleNames,640,310,'group'),note(u,'選 ∠A 或 ∠C，再點選一條邊。轉動三角形後，邊的身分會改變嗎？','Select ∠A or ∠C and a side. Does rotating the triangle change its role?')+
        refButtons(u,s)+buttons(...edgeKeys.map(e=>u.button('edge',e,e,e===s.selected)))+
        (s.selected?box(u,s.selected+' · '+roleNames(u,roleAt(s.ref,s.selected))):'')+
        u.range('turn',['旋轉（°）','Rotation (°)'],s.turn,-180,180,5)+u.range('opp',['邊 BC 的長度','Length BC'],s.opp,1,8,.1)+toggle(u,'names','三邊名稱','all side roles'));
    }
  };
  const ratios={
    title:['改變大小，比值會變嗎？','Does resizing change the ratio?'],
    initial:()=>({angle:36,k:1.5,fn:'sin'}),
    act(s,k,v){
      if(k==='fn')return {...s,fn:v};
      if(k==='angle')return {...s,angle:cap(v,10,80)};
      if(k==='k')return {...s,k:cap(v,.5,2,1)};
    },
    fromDragStart:true,
    move(s,k,pix){
      const {v1}=ratioViews(s),[x,y]=v1.world(pix);
      return this.act(s,'angle',G.degrees(Math.atan2(y,x)));
    },
    render(s,u){
      const {p,q,v1,v2}=ratioViews(s),[r1,r2]=functions[s.fn],l=lengthsFor(s.angle,'H',5);
      const labels=k=>Object.fromEntries([r1,r2].map(role=>[edgeFor('A',role),fmt(l[role]*k,2)]));
      let body=triangle(v1,p,'A',{labels:u.visible('lengths')?labels(1):{}})+triangle(v2,q,'A',{labels:u.visible('lengths')?labels(s.k):{}})+
        dragMark(v1,p[2],'angle',u.t('拖動改變角度','Drag to change angle'),7);
      return G.workspace(u.svg(body,this.title,640,290,'group'),note(u,'先只放大右邊的三角形，再改共同的角。哪項操作會改變比值？','First enlarge only the right triangle, then change the common angle. Which operation changes the ratio?')+
        u.range('angle',['參考角（°）','Reference angle (°)'],s.angle,10,80)+u.range('k',['右圖放大倍數','Right scale factor'],s.k,.5,2,.1)+
        buttons(...Object.keys(functions).map(fn=>u.button('fn',fn,fn,s.fn===fn)))+
        toggle(u,'lengths','對應邊長','corresponding lengths')+toggle(u,'ratio','比值與關係','ratio and relationship')+
        (u.visible('ratio')?box(u,s.fn+' '+s.angle+'° = '+M.fraction(roleNames(u,r1),roleNames(u,r2))+' ≈ '+fmt(ratio(s.fn,l),4))+
          note(u,'兩邊同乘一個倍數，所以兩圖的比值相同。','The same factor multiplies numerator and denominator, so both ratios agree.'):''));
    }
  };
  function ratioViews(s){
    const l=lengthsFor(s.angle,'H',5),p=geom(l.A,l.O),q=p.map(pt=>G.mul(pt,s.k)),scale=21;
    return {p,q,v1:layout(p,140,140,240,190,scale),v2:layout(q,460,140,255,210,scale)};
  }
  function unknownSide(s){
    return lengthsFor(s.angle,s.known,s.value);
  }
  const sideSolver={
    title:['選擇一對邊求長度','Select a pair of sides to find a length'],
    initial:()=>({angle:36,known:'H',want:'O',value:8,choice:''}),
    act(s,k,v){
      if(k==='edge'){k='want';v=roleAt('A',v);}
      if(k==='known'||k==='want'){
        const other=k==='known'?'want':'known';
        return {...s,[k]:v,[other]:s[other]===v?s[k]:s[other],choice:''};
      }
      if(k==='choice')return {...s,choice:v};
      if(k==='angle')return {...s,angle:cap(v,15,75)};
      if(k==='value')return {...s,value:cap(v,2,15)};
    },
    render(s,u){
      const l=unknownSide(s),p=geom(l.A,l.O),v=layout(p),e=edgeFor('A',s.want),f=edgeFor('A',s.known);
      const fn=chooseFn(s.want,s.known),[a,b]=functions[fn];
      const equation=fn+' '+s.angle+'° = '+M.fraction(a===s.want?'x':String(s.value),b===s.want?'x':String(s.value));
      return G.workspace(u.svg(triangle(v,p,'A',{pickEdge:true,selected:e,labels:{[e]:'x',[f]:s.value+' cm'}})+G.label(v,p[0],s.angle+'°',C.orange,17,[30,-6]),triangleNames,640,310),
        note(u,'點選圖中的邊作為未知邊。哪個三角比包含已知邊與未知邊？','Tap a side to make it the unknown. Which ratio uses both the given and unknown sides?')+
        u.select('known',['已知邊','Given side'],s.known,sideOptions())+u.select('want',['未知邊','Unknown side'],s.want,sideOptions())+
        u.range('angle',['角 A（°）','Angle A (°)'],s.angle,15,75)+u.range('value',['已知邊長（cm）','Given length (cm)'],s.value,2,15)+
        buttons(...Object.keys(functions).map(f=>u.button('choice',f,f,s.choice===f)))+
        (s.choice?note(u,...(s.choice===fn?['這個比包含兩條指定邊。','This ratio uses both selected sides.']:['這個比還涉及另一條邊。','This ratio uses a different side.'])):'')+
        toggle(u,'setup','代入關係','substitution')+toggle(u,'answer','未知邊長','unknown length')+
        (u.visible('setup')?box(u,equation):'')+(u.visible('answer')?box(u,'x = '+s.value+(a===s.want?' × ':' ÷ ')+fn+' '+s.angle+'° ≈ '+sig(l[s.want])+' cm'):''));
    }
  };
  const angleSolver={
    title:['由兩條邊找角度','Recover an angle from two sides'],
    initial:()=>({a:4,b:3,ref:'A',fn:'tan'}),
    act(s,k,v){
      if(k==='ref'||k==='fn')return {...s,[k]:v};
      if(k==='a'||k==='b')return {...s,[k]:cap(v,1,12,1)};
      if(k==='double'&&Math.max(s.a,s.b)<=6)return {...s,a:s.a*2,b:s.b*2};
    },
    fromDragStart:true,
    move(s,k,xy){
      const p=geom(s.a,s.b),q=layout(p).world(xy);
      return {...s,a:cap(q[0],1,12,1),b:cap(q[1],1,12,1)};
    },
    render(s,u){
      const p=geom(s.a,s.b),v=layout(p),l=s.ref==='A'?measures(s.a,s.b):measures(s.b,s.a);
      const [top,base]=functions[s.fn],theta=G.degrees(Math.atan2(l.O,l.A));
      const symbolic=role=>role==='H'?'√'+fmt(s.a*s.a+s.b*s.b):fmt(l[role]);
      return G.workspace(u.svg(triangle(v,p,s.ref,{labels:{AB:fmt(s.a)+' cm',BC:fmt(s.b)+' cm'}})+
        dragMark(v,p[2],'corner',u.t('拖動頂點 C','Drag vertex C'),12),triangleNames,640,310,'group'),
        note(u,'改變兩條直角邊，或把它們同時加倍。換看另一個銳角時，兩邊如何交換？','Change the legs or double them together. How do the legs exchange roles at the other acute angle?')+
        refButtons(u,s)+u.range('a',['AB（cm）','AB (cm)'],s.a,1,12,.1)+u.range('b',['BC（cm）','BC (cm)'],s.b,1,12,.1)+
        (Math.max(s.a,s.b)<=6?u.button('double',['兩邊加倍','Double both legs']):'')+
        buttons(...Object.keys(functions).map(fn=>u.button('fn',fn,fn,s.fn===fn)))+
        toggle(u,'ratio','兩邊之比','side ratio')+toggle(u,'answer','反函數與角度','inverse function and angle')+
        (u.visible('ratio')?box(u,s.fn+' ∠'+s.ref+' = '+M.fraction(symbolic(top),symbolic(base))):'')+
        (u.visible('answer')?box(u,'∠'+s.ref+' = '+s.fn+'<sup>−1</sup>('+M.fraction(symbolic(top),symbolic(base))+') ≈ '+sig(theta)+'°'):''));
    }
  };
  const applied={
    title:['拉動拉索的地錨','Move a ground anchor'],
    initial:()=>({h:6,left:4,right:7}),
    act(s,k,v){if(['h','left','right'].includes(k))return {...s,[k]:cap(v,1,12,1)};},
    move(s,k,pix){const [x,y]=appView.world(pix);return this.act(s,k,k==='h'?y:k==='left'?-x:x);},
    render(s,u){
      const {h,left,right}=s,points=[[-left,0],[0,h],[right,0]],v=appView;
      let body=G.poly(v,points,C.ink,C.teal,.08)+G.line(v,[-13,0],[13,0],C.ink);
      for(const [i,pt] of points.entries())body+=G.label(v,pt,['P','T','Q'][i],C.ink,18,[0,i===1?-18:24])+
        dragMark(v,pt,['left','h','right'][i],u.t('移動','Move')+' '+['P','T','Q'][i],15);
      if(u.visible('foot'))body+=G.line(v,[0,0],[0,h],C.orange,2,'5 4')+G.right(v,[0,0],0,.58,C.orange)+
        G.label(v,[0,0],'F',C.ink,16,[0,24])+G.label(v,[-left/2,0],fmt(left)+' m',C.teal,16,[0,-14])+
        G.label(v,[right/2,0],fmt(right)+' m',C.blue,16,[0,-14]);
      return G.workspace(u.svg(body,this.title,640,320,'group'),note(u,'兩條拉索在柱頂 T 相接，地錨 P 和 Q 在柱腳兩旁。畫哪條線可找出兩條拉索與地面的夾角？','Two wires meet at T. Ground anchors P and Q lie on opposite sides of the pole. Which line gives two right triangles?')+
        u.range('h',['柱高（m）','Pole height (m)'],h,1,12,.1)+u.range('left',['左錨至柱腳（m）','Left distance (m)'],left,1,12,.1)+u.range('right',['右錨至柱腳（m）','Right distance (m)'],right,1,12,.1)+
        toggle(u,'foot','垂線與柱腳','perpendicular foot')+toggle(u,'angles','兩端的角','anchor angles')+toggle(u,'area','截面三角形面積','triangle area')+
        (u.visible('angles')?box(u,'∠P = tan<sup>−1</sup>('+M.fraction(fmt(h),fmt(left))+') ≈ '+sig(G.degrees(Math.atan2(h,left)))+'°')+
          box(u,'∠Q = tan<sup>−1</sup>('+M.fraction(fmt(h),fmt(right))+') ≈ '+sig(G.degrees(Math.atan2(h,right)))+'°'):'')+
        (u.visible('area')?box(u,'A = '+M.fraction('1','2')+' × ('+fmt(left)+' + '+fmt(right)+') × '+fmt(h)+' = '+fmt((left+right)*h/2)+' m²'):''));
    }
  };
  const appView=G.frame(320,252,16);
  function practice(i,r,level){
    const rand=(a,b)=>G.integer(r,a,b),theta=rand(23,68),len=rand(3,12),ref=r()<.5?'A':'C';
    let question,answer,hint,solution,options,figure,grade;
    const labelled=(adj,opp,reference,labels,turn=0)=>{
      const p=geom(adj,opp,turn);
      return u=>u.svg(triangle(layout(p,320,115,380,140),p,reference,{labels}),triangleNames,640,230);
    };
    if(i===0){
      const role=['H','A','O'][rand(0,2)], rotation=level?rand(1,17)*10:0;
      answer=edgeFor(ref,role);options=edgeKeys;
      question=['參考角為 ∠'+ref+'。哪一條是'+roles[role][0]+'？','Relative to ∠'+ref+', which side is the '+roles[role][1].toLowerCase()+'?'];
      hint=['先找直角對面的斜邊，再從參考角望向對面。','Locate the hypotenuse across the right angle, then look across from the reference angle.'];
      solution=[roles[role][0]+' = '+answer,roles[role][1]+' = '+answer];figure=labelled(len,rand(2,10),ref,{},rotation);
      if(level===2 && role!=='H'){
        const second=ref==='A'?'C':'A',actual=roleAt(second,answer);
        question=['以 ∠'+ref+' 為準的'+roles[role][0]+'，改以 ∠'+second+' 為準時稱為甚麼？','The '+roles[role][1].toLowerCase()+' for ∠'+ref+' becomes which side relative to ∠'+second+'?'];
        options=Object.values(roles);answer=roles[actual][1];
        solution=['參考角改變，兩條直角邊交換身分。','Switching the acute reference angle interchanges the roles of the two legs.'];
      }
    }else if(i===1){
      const k=rand(1,5),legs=[3*k,4*k],fn=['sin','cos','tan'][rand(0,2)];
      const l=ref==='A'?measures(...legs):measures(legs[1],legs[0]);
      answer=sig(ratio(fn,l));
      figure=labelled(...legs,ref,{AB:3*k+' cm',BC:4*k+' cm',AC:5*k+' cm'},level?rand(-6,6)*10:0);
      const size=rand(2,6);
      question=[(level===2?'把所有邊長乘以 '+size+'。':'')+'求 '+fn+' ∠'+ref+'（如有需要，取三位有效數字）。',
        (level===2?'All side lengths are multiplied by '+size+'. ':'')+'Find '+fn+' ∠'+ref+' (3 significant figures if needed).'];
      const [a,b]=functions[fn];solution=[fn+' ∠'+ref+' = '+fmt(l[a])+' ÷ '+fmt(l[b])+' ≈ '+answer,fn+' ∠'+ref+' ≈ '+answer];
      hint=['對應邊長同時放大，比值保持不變。','A common scale factor cancels in a ratio.'];
    }else if(i===2){
      const known=level===0?'H':['A','O','H'][rand(0,2)],want=['A','O','H'].filter(v=>v!==known)[rand(0,1)];
      const l=lengthsFor(theta,known,len), giver=edgeFor(ref,known),target=edgeFor(ref,want);
      figure=labelled(ref==='A'?l.A:l.O,ref==='A'?l.O:l.A,ref,{[giver]:len+' cm',[target]:'x'},level===2?rand(-5,5)*11:0);
      answer=sig(l[want]);const fn=chooseFn(known,want),[first]=functions[fn];
      question=['∠'+ref+' = '+theta+'°。求 x（cm，三位有效數字）。','∠'+ref+' = '+theta+'°. Find x in cm to 3 significant figures.'];
      solution=['x = '+len+(first===want?' × ':' ÷ ')+fn+' '+theta+'° ≈ '+answer+' cm','x ≈ '+answer+' cm'];
      hint=['以題目的銳角為準，先定位已知邊與 x。','Identify the given and unknown sides relative to the marked angle.'];
    }else if(i===3){
      const a=rand(2,9),b=rand(2,9),l=measures(a,b);
      const known=level===1?{AB:a+' cm',AC:fmt(l.H,3)+' cm'}:{AB:a+' cm',BC:b+' cm'};
      const angle=level===1?G.degrees(Math.acos(a/G.round(l.H,3))):G.degrees(Math.atan2(b,a));
      answer=sig(ref==='A'?angle:90-angle);
      const plottedB=level===1?Math.sqrt(G.round(l.H,3)**2-a*a):b;
      figure=labelled(a,plottedB,ref,known,rand(-6,6)*9);
      question=['求圖中 ∠'+ref+'（度，三位有效數字）。','Find ∠'+ref+' in degrees to 3 significant figures.'];
      const fn=level===1?(ref==='A'?'cos':'sin'):'tan';
      solution=[fn+' ∠'+ref+' = '+(level===1?a+' ÷ '+fmt(l.H,3):ref==='A'?b+' ÷ '+a:a+' ÷ '+b)+' ⇒ ∠'+ref+' ≈ '+answer+'°','∠'+ref+' ≈ '+answer+'°'];
      hint=['用反三角函數求角度，計算機設定為度。','Use the inverse trigonometric function in degree mode.'];
    }else{
      const h=rand(3,8),dist=rand(3,9),angle=rand(25,60),run=h/Math.tan(G.radians(angle)),apex=[0,h],p=[[-dist,0],apex,[run,0]],v=layout(p,320,120,400,150);
      figure=u=>u.svg(G.poly(v,p,C.ink,C.teal,.08)+G.line(v,[0,0],apex,C.orange,2,'5 4')+G.right(v,[0,0],0,.3)+
        p.map((pt,j)=>G.label(v,pt,['P','T','Q'][j],C.ink,17,[0,j===1?-15:17])).join('')+G.label(v,[0,0],'F',C.ink,17,[0,17]),['兩條拉索','Two guy wires'],640,245);
      const given='TF = '+h+' m, PF = '+dist+' m, ∠TQF = '+angle+'°';
      const goal=level===0?'∠TPF':level===1?'FQ':'△PTQ';
      answer=sig(level===0?G.degrees(Math.atan2(h,dist)):level===1?run:(dist+run)*h/2);
      const units=level===0?'°':level===1?'m':'m²';
      question=[given+'，求 '+goal+(level===2?' 的面積':'')+'（'+units+'，三位有效數字）。',given+'. Find '+(level===2?'the area of ':'')+goal+' ('+units+', 3 significant figures).'];
      hint=['TF 垂直於地面。先分開考慮柱腳兩旁的直角三角形。','TF is perpendicular to the ground. Consider the triangles on either side separately.'];
      const steps=level===0?'tan ∠TPF = '+h+' ÷ '+dist:level===1?'FQ = '+h+' ÷ tan '+angle+'°':'A = ½ × ('+dist+' + '+h+' ÷ tan '+angle+'°) × '+h;
      solution=[steps+' ⇒ '+answer+' '+units,steps+' ⇒ '+answer+' '+units];
    }
    if(!options)grade=v=>G.gradeNumber(v,answer);
    return {prompt:question,answer,figure,hint,solution,options,grade};
  }
  const sections=[
    ['12.1-sides',['直角三角形的邊','Sides of Right-angled Triangles'],sides],
    ['12.2-ratios',['三角比的定義','Definitions of Trigonometric Ratios'],ratios],
    ['12.3-unknown-sides',['利用三角比求未知邊','Finding Unknown Sides'],sideSolver],
    ['12.4-unknown-angles',['利用三角比求未知銳角','Finding Unknown Acute Angles'],angleSolver],
    ['12.5-applications',['三角比的應用','Applications of Trigonometric Ratios'],applied]
  ].map(([path,title,m],i)=>({path,title,modules:[m],generate:(r,l)=>practice(i,r,l)}));
  const chapter={sections,models:{measures,lengthsFor,chooseFn,roleAt,edgeFor,ratio}};
  root.FormLabs||={};root.FormLabs.s2||={};root.FormLabs.s2[12]=chapter;
  if(typeof module!=='undefined'&&module.exports)module.exports=chapter;
})(globalThis);
