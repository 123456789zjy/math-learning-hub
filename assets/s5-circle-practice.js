(function(root){
  'use strict';
  const K=root.S5Circle,{T,G,C,b,O,at,midpoint,dist,num,circle,line,mark,v}=K;
  const titles={16:[b('圓的弦','Chords of a circle'),b('圓內的角','Angles in a circle'),b('弧、弦與角','Arcs, chords and angles'),b('相似三角形與圓（增潤）','Similar triangles and circles (enrichment)')],
    24:[b('圓內接四邊形','Cyclic quadrilaterals'),b('共圓點','Concyclic points'),b('圓的切線','Tangents to a circle'),b('過圓外一點的切線','Tangents from an external point'),b('交錯弓形角及其逆定理','Alternate segment theorem and converse'),b('三角形的四心與九點圓（增潤）','Triangle centres and nine-point circle (enrichment)')]};
  const paths={16:['chords','angles','arcs','similarity'],24:['cyclic-quadrilaterals','concyclic-points','tangents','external-tangents','alternate-segment','nine-point-circle']};
  function diagram(names,lines,options={}){
    return u=>{let g=options.nocircle?'':circle(O,options.r||5);
      if(options.r2)g+=circle(options.o2,options.r2,C.teal);
      lines.forEach(([a,b])=>g+=line(names[a],names[b]));
      Object.values(names).forEach(p=>g+=G.point(v,p,C.ink,3));g+=G.vertexLabels(v,names,K.W,K.H);
      return u.svg(g,b('題目圖形','Question diagram'),K.W,K.H);};
  }
  const numbers=x=>typeof x==='number'?G.round(x,2):x;
  function make(ch,n,r,level){
    const pick=a=>T.pick(r,a),rand=(a,b)=>T.rnd(r,a,b),s=rand(1,6),rot=rand(0,359),theta=rand(25,155),e=theta*2;
    let fields=[],answer=[],prompt,hint,figure,choices,work;
    if(ch===16&&n===1){
      const [leg,half,hyp]=pick([[3,4,5],[5,12,13],[7,24,25],[8,15,17]]),d=leg*s,R=hyp*s,whole=2*half*s;
      const A=at(rot+G.degrees(Math.acos(leg/hyp))),B=at(rot-G.degrees(Math.acos(leg/hyp))),F=midpoint(A,B);
      figure=diagram({O,A,B,F},[['O','F'],['O','A'],['A','B']]);
      const given=level===0?'AB = '+whole:level===1?'OA = '+R+', OF = '+d:'OF = '+d+', AB = '+whole;
      const ask=['AF','AB','OA'][level];prompt=b('OF 垂直 AB，'+given+'。求 '+ask+'。','OF is perpendicular to AB. '+given+'. Find '+ask+'.');
      fields=[ask];answer=[level===0?whole/2:level===1?whole:R];hint=b('圓心垂直於弦的直線平分弦，觀察直角三角形 OFA。','The perpendicular from O bisects AB. Inspect right triangle OFA.');work='OA² = OF² + AF²';
    }else if(ch===16&&(n===2||n===3)){
      const a=at(rot),bb=at(rot+e),p=at(rot+e+(360-e)/2);
      figure=diagram({O,A:a,B:bb,P:p},[['O','A'],['O','B'],['A','P'],['P','B'],['A','B']]);
      if(n===2){const other=180-theta,datum=level===0?e:theta;
        prompt=b((level===0?'不經 P 的弧 AB 所對的圓心角為 '+datum+'°。求 ∠APB。':'∠APB = '+datum+'°。求不經 P 的弧 AB 所對的圓心角。')+(level===2?'另一頂點在弦的相反一側時，其圓周角是多少？':''),
          (level===0?'The central angle on arc AB excluding P is '+datum+'°. Find ∠APB.':'∠APB = '+datum+'°. Find the central angle on arc AB excluding P.')+(level===2?' Also give the inscribed angle from the opposite side of AB.':''));
        fields=[b('所求角（°）','Requested angle (°)')];answer=[level?e:theta];if(level===2){fields.push(b('另一角（°）','Other angle (°)'));answer.push(other);}work='θₒ = 2 ∠APB';}
      else{const R=rand(2,10);fields=[b('弧長 ÷ π','Arc length divided by π')];answer=[T.str(T.div(R*e,180))];
        prompt=b('半徑為 '+R+'，弧 AB（不經 P）的圓心角為 '+e+'°。求弧長除以 π。','The radius is '+R+'; arc AB excluding P subtends '+e+'° at O. Find its length divided by π.');
        if(level>0){const scale=rand(2,4);prompt[0]+=' 若半徑乘 '+scale+'，角度不變，弧長會變成多少倍？';prompt[1]+=' Keeping the angle fixed, multiply the radius by '+scale+'. What is the arc-length multiplier?';fields.push(b('弧長倍率','Arc-length factor'));answer.push(scale);}
        if(level===2){prompt[0]+=' 原弧所對圓周角是多少？';prompt[1]+=' Give the inscribed angle on the original arc.';fields.push('∠APB (°)');answer.push(theta);}work='L = 2πr × θ ÷ 360°';}
      hint=b('先確定弧的兩端及所對角的頂點，跟蹤不經 P 的弧。','Identify the endpoints and the vertex. Follow the arc excluding P.');
    }else if(ch===16&&n===4){
      const q=rand(2,7),left=s,right0=s+q,other=s===1?1:q,missing=left*right0/other;
      // Two intersecting chords through P, built from the given signed distances.
      const cos=.4,sin=Math.sqrt(1-cos*cos),P=[0,0],a=[-left,0],bb=[right0,0],c=[-other*cos,-other*sin],d=[missing*cos,missing*sin],cx=(right0-left)/2,cy=((missing-other)/2-cx*cos)/sin,centre=[cx,cy],R=dist(a,centre),fit=p=>G.mul(G.sub(p,centre),5/R);
      figure=diagram({P:fit(P),A:fit(a),B:fit(bb),C:fit(c),D:fit(d)},[['A','B'],['C','D']]);
      const product=left*right0,ask=level===0?'PA × PB':level===1?'PD':'CD';
      prompt=b('兩弦交於 P。PA = '+left+'，PB = '+right0+'，PC = '+other+'。求 '+ask+'，可用分數。','Two chords meet at P. PA = '+left+', PB = '+right0+', PC = '+other+'. Find '+ask+' as an exact value.');
      fields=[ask];answer=[level===0?product:T.str(T.div(product+(level===2?other*other:0),other))];hint=b('由共同交點分開量度同一直線上的兩段。','Measure both factors along the same line from P.');work='PA × PB = PC × PD';
    }else if(n===1||n===2){
      const sum=n===2&&level>0&&r()<.5?180+rand(1,12):180,opp=sum-theta;
      const A=at(rot),B=at(rot+(360-e)/2),C0=at(rot+360-e),D=at(rot+360-e+e/2);
      // Keep A,B,C on the same circle; choose D from the prescribed opposite angle.
      const mid=midpoint(A,C0),normal=K.unit(G.sub(D,mid)),height=dist(A,C0)/2/Math.tan(G.radians(opp/2)),free=addPt(mid,normal,height);
      figure=diagram({A,B,C:C0,D:free},[['A','B'],['B','C'],['C','D'],['D','A']],{nocircle:n===2});
      if(n===1){fields=[b('∠ADC（°）','∠ADC (°)')];answer=[180-theta];prompt=b('ABCD 為圓內接四邊形，∠ABC = '+theta+'°。求 ∠ADC。','ABCD is cyclic, with ∠ABC = '+theta+'°. Find ∠ADC.');
        if(level===2){
          const offset=theta-2*s;
          prompt=b('ABCD 為圓內接四邊形。∠ABC = (2x '+(offset>=0?'+ ':'− ')+Math.abs(offset)+')°，而 ∠ADC = '+(180-theta)+'°。求 x 和 D 處相鄰外角。','ABCD is cyclic. ∠ABC = (2x '+(offset>=0?'+ ':'− ')+Math.abs(offset)+')° and ∠ADC = '+(180-theta)+'°. Find x and the adjacent exterior angle at D.');
          fields=['x',b('D 處相鄰外角（°）','Adjacent exterior angle at D (°)')];answer=[s,theta];
        }else if(level>0){fields.push(b('D 處相鄰外角（°）','Adjacent exterior angle at D (°)'));answer.push(theta);prompt[0]+=' 再求 D 處相鄰外角。';prompt[1]+=' Also give the adjacent exterior angle at D.';}}
      else{fields=[b('四點是否共圓？','Are the four points concyclic?')];choices=[[['yes',b('是','Yes')],['no',b('否','No')]]];answer=[sum===180?'yes':'no'];
        prompt=b('凸四邊形 ABCD 的 ∠ABC = '+theta+'°，∠ADC = '+opp+'°。四點是否共圓？','A convex quadrilateral has ∠ABC = '+theta+'°, ∠ADC = '+opp+'°. Are the vertices concyclic?');if(level===2){fields.push(b('所需改變的角度（°，可為負）','Signed change needed in ∠ADC (°)'));answer.push(180-sum);prompt[0]+=' 要令兩對角互補，須在 ∠ADC 加多少度？';prompt[1]+=' How many degrees must be added to ∠ADC for supplementary opposite angles?';}}
      hint=b('比較一對對角，並辨清外角與內角。','Compare opposite angles and distinguish an exterior angle from its adjacent interior angle.');work='∠ABC + ∠ADC = 180°';
    }else if(n===3||n===4){
      const [rad,seg,hyp]=pick([[3,4,5],[5,12,13],[8,15,17]]),R=rad*s,L=seg*s,D=hyp*s,scale=7/hyp,P=[7,0],o=[0,0],contact=K.contacts(P,o,rad*scale),names={O:o,P,A:contact[0],B:contact[1]};
      figure=diagram(names,[['O','A'],['P','A'],['P','B'],['O','P']],{r:rad*scale});
      if(n===3&&level===0){fields=[b('∠OAP（°）','∠OAP (°)')];answer=[90];prompt=b('PA 在 A 與圓相切，OA 是半徑。求 ∠OAP。','PA touches the circle at A. OA is a radius. Find ∠OAP.');}
      else{const ask=level===0?'PB':level===1?'PA':'OP';const given=level===0?'PA = '+L:level===1?'OA = '+R+', OP = '+D:'OA = '+R+', PB = '+L;fields=[ask];answer=[ask==='OP'?D:L];
        prompt=b('PA、PB 分別為切線。'+given+'。求 '+ask+'。','PA and PB are tangent segments. '+given+'. Find '+ask+'.');}
      hint=b('半徑垂直於接觸點的切線；同一外點的兩切線段相等。','The radius meets the tangent at right angles; the tangent segments from P are equal.');work='OP² = OA² + PA²　 PA = PB';
    }else if(n===5){
      const a=at(270),bb=at(270+2*theta),p=at(270+2*theta+(360-2*theta)/2),l=G.add(a,[4,0]);figure=diagram({T:a,B:bb,P:p,L:l},[['T','L'],['T','B'],['B','P'],['P','T']]);
      const ask=level?'∠LTB':'∠TPB';fields=[ask+' (°)'];answer=[theta];prompt=b('TL 是切線，'+(level?'∠TPB':'∠LTB')+' = '+theta+'°。求 '+ask+'。','TL is tangent and '+(level?'∠TPB':'∠LTB')+' = '+theta+'°. Find '+ask+'.');
      if(level===2){fields.push(b('反向射線與弦的角（°）','Angle to the opposite tangent ray (°)'));answer.push(180-theta);prompt[0]+=' 再求反方向切線射線與弦 TB 的角。';prompt[1]+=' Also give the angle to TB from the reverse tangent ray.';}
      hint=b('找出切點、弦的另一端，及交錯弓形中的圓周角。','Identify the contact point, chord endpoint, and the inscribed angle in the alternate segment.');work='∠LTB = ∠TPB';
    }else{
      const rr=rand(2,9),h=rand(1,4),x=rand(-4,4),y=rand(-3,3);
      const d=2*rr,axis=-45,relative=Math.sqrt(8)*h/d,half=G.degrees(Math.acos((relative-1)/2)),A=at(axis),B=at(axis+half),C0=at(axis-half);
      figure=diagram({A,B,C:C0},[['A','B'],['B','C'],['C','A']]);fields=[b('九點圓半徑','Nine-point radius')];answer=[rr];
      prompt=b('一個三角形（示意圖）的外接圓半徑為 '+d+'。求九點圓半徑。','A triangle (illustration) has circumradius '+d+'. Find its nine-point radius.');
      if(level){fields.push('Nₓ','Nᵧ');answer.push(x+h,y-h);prompt[0]+=' 外心為 ('+x+', '+y+')，垂心為 ('+(x+2*h)+', '+(y-2*h)+')。求九點圓圓心 N。';prompt[1]+=' Its circumcentre is ('+x+', '+y+') and its orthocentre is ('+(x+2*h)+', '+(y-2*h)+'). Find the nine-point centre N.';}
      if(level===2){
        fields=[b('外接圓半徑','Circumradius'),'Hₓ','Hᵧ'];answer=[d,x+2*h,y-2*h];
        prompt=b('九點圓圓心 N= ('+(x+h)+', '+(y-h)+')，半徑為 '+rr+'。三角形外心 O = ('+x+', '+y+')。求外接圓半徑及垂心 H 的坐標。','The nine-point centre is N= ('+(x+h)+', '+(y-h)+') and its radius is '+rr+'. The circumcentre is O= ('+x+', '+y+'). Find the circumradius and the coordinates of the orthocentre H.');
      }
      hint=b('九點圓圓心是外心與垂心的中點。','The nine-point centre is midway between the circumcentre and orthocentre.');work='r₉ = R ÷ 2';}
    return {fields,fieldChoices:choices,prompt,answer,topic:titles[ch][n-1],hint,figure,solution:b(work+'。答案 '+answer.join(', ')+'。',work+'. Answer: '+answer.join(', ')+'.'),grade:xs=>Array.isArray(xs)&&xs.length===answer.length&&xs.every((x,i)=>answer[i]==='yes'||answer[i]==='no'?x===answer[i]:T.eq(x,answer[i]))};
  }
  function addPt(p,n,s){return G.add(p,G.mul(n,s));}
  for(const ch of [16,24]){
    const boards=ch===16?root.S5CircleProperties?.map(m=>[m]):root.S5CircleTangents?.modules;if(!boards)continue;
    const sections=boards.map((modules,i)=>({number:i+1,path:ch+'.'+(i+1)+'-'+paths[ch][i],title:titles[ch][i],modules,practiceText:T.fmt,generate:(r,l)=>make(ch,i+1,r,l)}));
    (root.FormLabs||={}).s5||={};root.FormLabs.s5[ch]={sections,chapterMock:(r=Math.random)=>sections.map(s=>({source:'upper',info:{section:ch+'.'+s.number,topic:s.title},q:s.generate(r,s.number===sections.length?1:T.rnd(r,0,2))}))};
  }
})(globalThis);
