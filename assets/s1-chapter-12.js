(function(root){
  const G=root.S1Planar,C=G.colors;
  const f=G.frame(320,183,40), left=[-3.75,0], right=[3.65,0];
  const sat=(n,a,b)=>G.clamp(Number(n),a,b);
  const degreesLabel=['旋轉角度（度）','Rotation angle (degrees)'];
  const triangleTemplate=[[-1.55,-.88],[1.55,-.88],[-.65,1.36]];
  const alternatives={SSS:['SSS · 邊邊邊','SSS · Side–side–side'],SAS:['SAS · 邊角邊','SAS · Side–angle–side'],
    ASA:['ASA · 角邊角','ASA · Angle–side–angle'],AAS:['AAS · 角角邊','AAS · Angle–angle–side'],
    RHS:['RHS · 直角、斜邊、直角邊','RHS · Right angle, hypotenuse, side'],
    AAA:['AAA · 反例探索','AAA · Counterexample'],SSA:['SSA · 反例探索','SSA · Counterexample']};
  const sufficient=['SSS','SAS','ASA','AAS','RHS'];
  const planeLabels=['A','B','C'], paired=['P','Q','R'];
  const range=(u,key,s,lo,hi,label,step=1)=>u.range(key,label,s[key],lo,hi,step);
  const update=(s,field,value)=>({...s,[field]:Number(value)});
  const showToggle=(s,field)=>({...s,[field]:!s[field]});
  const fitPose=(p)=>[sat(G.round(p[0],2),-5.15,5.15),sat(G.round(p[1],2),-1.75,1.75)];
  const mean=p=>G.mul(p.reduce(G.add,[0,0]),1/p.length);
  const edge=(points,i)=>[points[i],points[(i+1)%points.length]];
  function rigid(points,{x=0,y=0,angle=0,flip=false}={}){
    return points.map(([a,b])=>G.add(G.rotate([flip?-a:a,b],angle),[x,y]));
  }
  function simpleCongruence(first,second){
    if(first.length!==second.length)return false;
    const n=first.length;
    for(let k=0;k<n;k++)for(const step of [-1,1]){
      const candidate=first.every((a,i)=>first.every((b,j)=>G.near(G.norm(G.sub(a,b)),
        G.norm(G.sub(second[(k+step*i+n)%n],second[(k+step*j+n)%n])))));
      if(candidate)return true;
    }
    return false;
  }
  function actionAttrs(action,value){
    return ` data-lab-action="${action}" data-value="${value}" tabindex="0" role="button" aria-label="${value}" style="cursor:pointer"`;
  }
  function vertexNames(points,labels,color,selectable=null,selected=-1){
    const c=mean(points);
    return points.map((p,i)=>{
      const dir=G.direction(G.bearing(G.sub(p,c))),[x,y]=f.point(p);
      const key=selectable?`${selectable}:${i}`:null;
      const handle=key?`<circle cx="${x}" cy="${y}" r="17" fill="transparent"${actionAttrs('match',key)}/>`:'';
      return G.point(f,p,color,i===selected?8:4.8)+G.label(f,p,labels[i],color,21,[26*dir[0],-23*dir[1]])+handle;
    }).join('');
  }
  function pairSides(points,color,as,selectable=null,selected=-1){
    return as.map((key,n)=>{
      const [a,b]=edge(points,key),[x,y]=f.point(a),[x2,y2]=f.point(b);
      const hit=selectable?`<line x1="${x}" y1="${y}" x2="${x2}" y2="${y2}" stroke="transparent" stroke-width="15"${actionAttrs('match',selectable+':'+key)}/>`:'';
      return (selected===key?G.line(f,a,b,color,6):G.line(f,a,b,color,2.9))+G.tick(f,a,b,n+1,color)+hit;
    }).join('');
  }
  function pairAngles(points,color,indices,selectable=null,selected=-1){
    return indices.map((index,i)=>{
      const part=G.inner(points,index);
      const hit=selectable?actionAttrs('match',selectable+':'+index):'';
      return G.wedge(f,part.p,part.start,part.span,.42+i*.04,color,selected===index,hit)+
        (G.near(part.span,90)?G.right(f,part.p,part.start,.24,color):'');
    }).join('');
  }
  function poseHandles(q,interactive,label='Move the blue figure'){
    if(!interactive)return '';
    const p=[q.x,q.y],r=G.at(p,q.angle,1.0);
    return G.mark(f,p,'position',C.blue,label,5)+G.mark(f,r,'angle',C.purple,'Rotate the blue figure',5);
  }
  function combinePose(s,key,v){
    if(key==='flip')return showToggle(s,key);
    if(['x','y','angle'].includes(key))return update(s,key,v);
    if(key==='align')return {...s,x:left[0],y:left[1],angle:0,flip:false};
    return s;
  }
  function poseMove(s,key,xy){
    if(key==='position'){
      const [x,y]=fitPose(f.world(xy));
      return {...s,x,y};
    }
    if(key==='angle')return {...s,angle:Math.round(G.bearing(G.sub(f.world(xy),[s.x,s.y])))%360};
    return s;
  }
  function poseControls(s,u){
    return range(u,'x',s,-5.15,5.15,['左右移動','Move left and right'],.05)+
      range(u,'y',s,-1.75,1.75,['上下移動','Move up and down'],.05)+range(u,'angle',s,0,359,degreesLabel)+
      G.actions(u.button('flip',['反射藍色圖形','Reflect blue figure'],'toggle',s.flip)+
      u.button('align',['將藍色圖形移到左邊','Move blue figure onto the left']));
  }
  function correspondenceText(s){
    if(!s.match)return '';
    const [side,n]=s.match.split(':'),i=+n, A=s.labelsA??planeLabels, B=s.labelsB??paired;
    if(s.mode==='side')return `${A[i]}${A[(i+1)%3]} = ${B[i]}${B[(i+1)%3]}`;
    if(s.mode==='angle')return `∠${A[(i+2)%3]}${A[i]}${A[(i+1)%3]} = ∠${B[(i+2)%3]}${B[i]}${B[(i+1)%3]}`;
    return `${A[i]} ↔ ${B[i]}`;
  }
  const overlap={
    title:['拖動、旋轉、反射及配對','Move, rotate, reflect and match'],
    initial:()=>({x:right[0],y:right[1],angle:43,flip:true,labelsA:planeLabels,labelsB:paired,mode:'vertex',match:'left:0',show:true}),
    render(s,u){
      const a=rigid(triangleTemplate,{x:left[0],y:left[1]}),b=rigid(triangleTemplate,s),selected=+(s.match?.split(':')[1]??-1);
      let body=G.poly(f,a,C.teal,C.teal,.11)+G.poly(f,b,C.blue,C.blue,.11);
      body+=vertexNames(a,s.labelsA,C.teal,s.mode==='vertex'?'left':null,s.mode==='vertex'?selected:-1)+
        vertexNames(b,s.labelsB,C.blue,s.mode==='vertex'?'right':null,s.mode==='vertex'?selected:-1);
      if(s.mode==='side')body+=pairSides(a,C.teal,[0,1,2],'left',selected)+pairSides(b,C.blue,[0,1,2],'right',selected);
      if(s.mode==='angle')body+=pairAngles(a,C.teal,[0,1,2],'left',selected)+pairAngles(b,C.blue,[0,1,2],'right',selected);
      body+=poseHandles(s,true);
      const same=s.angle===0&&!s.flip&&G.near(s.x,left[0])&&G.near(s.y,left[1]);
      return G.workspace(u.svg(body,u.t('兩個可疊合的全等三角形','Two congruent triangles ready to align'))+
        (s.show?u.math(`△<i>${s.labelsA.join('')}</i> ≅ △<i>${s.labelsB.join('')}</i>　 ·　 <i>${correspondenceText(s)}</i>`):''),
        '<p>'+u.t(same?'現在兩個三角形完全重合。':'移動圖形時，對應關係保持不變。',
          same?'The two triangles coincide exactly.':'The corresponding parts stay paired as the figure moves.')+'</p>'+
        u.select('mode',['配對對象','Correspondence'],s.mode,[['vertex',['頂點','Vertices']],['side',['邊','Sides']],['angle',['角','Angles']]])+
        G.actions([0,1,2].map(i=>u.button('match',s.mode==='side'?s.labelsA[i]+s.labelsA[(i+1)%3]:s.mode==='angle'?'∠'+s.labelsA[i]:s.labelsA[i],'left:'+i,selected===i)).join(''))+
        poseControls(s,u)+G.actions(u.button('show',['顯示對應關係','Show correspondence'],'toggle',s.show)));
    },
    act(s,key,v){
      if(key==='show')return showToggle(s,key);
      if(key==='mode'&&['vertex','side','angle'].includes(v))return {...s,mode:v};
      if(key==='match'&&/^(left|right):[0-2]$/.test(v))return {...s,match:v};
      return combinePose(s,key,v);
    },
    move:poseMove
  };
  function construction(kind,p,orientation=1){
    const {ab,ac,bc,alpha,beta}=p,sign=orientation<0?-1:1;
    if(!Number.isFinite(ab)||!Number.isFinite(ac)||!Number.isFinite(bc))return [];
    const possible=[];
    const build=(b,c)=>[[0,0],[b,0],[c[0],sign*c[1]]];
    const finiteAngle=x=>Number.isFinite(x)&&x>0&&x<180;
    if(kind==='SSS'){
      if(Math.min(ab,ac,bc)<=0||ab+ac<=bc+G.epsilon||ab+bc<=ac+G.epsilon||ac+bc<=ab+G.epsilon)return [];
      const x=(ab*ab+ac*ac-bc*bc)/(2*ab);
      possible.push(build(ab,[x,Math.sqrt(ac*ac-x*x)]));
    }else if(kind==='SAS'){
      if(ab<=0||ac<=0||!finiteAngle(alpha))return [];
      possible.push(build(ab,G.mul(G.direction(alpha),ac)));
    }else if(['ASA','AAS','AAA'].includes(kind)){
      if(!finiteAngle(alpha)||!finiteAngle(beta)||alpha+beta>=180)return [];
      const gamma=180-alpha-beta, sin=x=>Math.sin(G.radians(x));
      const base=kind==='AAS'?ac*sin(gamma)/sin(beta):ab;
      if(base<=0)return [];
      const side=base*sin(beta)/sin(gamma);
      possible.push(build(base,G.mul(G.direction(alpha),side)));
    }else if(kind==='RHS'){
      if(ab<=0||bc<=ab)return [];
      possible.push(build(ab,[0,Math.sqrt(bc*bc-ab*ab)]));
    }else if(kind==='SSA'){
      if(ab<=0||bc<=0||!finiteAngle(alpha))return [];
      const [c,s]=G.direction(alpha), delta=bc**2-(ab*s)**2;
      if(delta< -G.epsilon)return [];
      const d=Math.sqrt(Math.max(0,delta));
      for(const t of [ab*c-d,ab*c+d]){
        if(t>G.epsilon&&(possible.length===0||d>G.epsilon))possible.push(build(ab,[t*c,t*s]));
      }
    }
    return possible.filter(pts=>pts.every(p=>p.every(Number.isFinite))&&G.validTriangle(pts));
  }
  const specs={
    SSS:{sides:[0,1,2],angles:[]},SAS:{sides:[0,2],angles:[0]},ASA:{sides:[0],angles:[0,1]},
    AAS:{sides:[2],angles:[0,1]},RHS:{sides:[0,1],angles:[0]},AAA:{sides:[],angles:[0,1,2]},SSA:{sides:[0,1],angles:[0]}
  };
  function drawConstruction(a,b,kind,show=true){
    const sides=specs[kind].sides, angles=specs[kind].angles;
    return G.poly(f,a,C.teal,C.teal,.10)+G.poly(f,b,C.blue,C.blue,.10)+
      vertexNames(a,planeLabels,C.teal)+vertexNames(b,paired,C.blue)+
      (show? pairSides(a,C.teal,sides)+pairSides(b,C.blue,sides)+pairAngles(a,C.teal,angles)+pairAngles(b,C.blue,angles):'');
  }
  function stdConstruct(s,mirror=false){
    const one=construction(s.kind,s)[0];
    const many=construction(s.kind,s.kind==='AAA'?{...s,ab:s.secondSize}:s,mirror?-1:1);
    return [one,many[s.branch&&many.length>1?1:0],many.length];
  }
  function constructedBodies(source,other,s){
    const size=Math.max(...[source,other].flatMap(points=>{
      const mid=mean(points);
      return points.map(p=>G.norm(G.sub(p,mid)));
    }));
    const fscale=Math.min(1,2.64/Math.max(.1,size));
    const a=source.map(p=>G.add(G.mul(G.sub(p,mean(source)),fscale),left));
    const b=other.map(p=>G.add(G.rotate(G.mul(G.sub(p,mean(other)),fscale),s.angle),right));
    return [a,b];
  }
  const constructionStart={
    SSS:{ab:4,ac:3,bc:5},SAS:{ab:4,ac:3,alpha:62},ASA:{ab:4,alpha:40,beta:63},AAS:{ac:3,alpha:42,beta:53},
    RHS:{ab:3,bc:5},AAA:{ab:3,secondSize:5,alpha:40,beta:63},SSA:{ab:5,bc:3,alpha:30}
  };
  const construct={
    title:['三角形建構及反例','Triangle construction and counterexamples'],
    initial:()=>({kind:'SSS',ab:4,ac:3,bc:5,alpha:45,beta:60,secondSize:5,branch:true,mirror:true,angle:30,show:true}),
    render(s,u){
      const [one,two,count]=stdConstruct(s,s.mirror);
      let canvas='',explanation;
      if(one&&two){
        const [a,b]=constructedBodies(one,two,s);
        canvas=u.svg(drawConstruction(a,b,s.kind)+G.mark(f,G.at(right,s.angle,1.1),'rotate',C.purple,'Rotate comparison triangle',5),
          u.t('給定同樣標記的兩個三角形','Two triangles with identical indicated givens'));
        if(s.kind==='AAA'){
          explanation=u.t('三角分別相等。改變右圖邊長，可以保持形狀而改變大小。','The three angles match. Change the size of the second triangle to see the same shape at another scale.');
        }else if(s.kind==='SSA'){
          explanation=u.t(`目前有 ${count} 個合法建構（不把鏡像另計）。邊、邊、非夾角有時不能確定大小及形狀。`,
            `These givens produce ${count} valid construction${count===1?'':'s'} before counting mirror images. Two sides and a non-included angle can be insufficient.`);
        }else{
          const explanations={SSS:['三條給定邊固定，另一個合法結果是鏡像。','Three given lengths fix the shape. The other compatible position is a mirror image.'],
            SAS:['著色的是兩條已知邊的夾角。','The shaded angle is included between the two given sides.'],
            ASA:['已知邊在兩個已知角之間。','The given side lies between the two given angles.'],
            AAS:['已知邊不在兩個已知角之間。','The given side is not between the two given angles.'],
            RHS:['直角所對的邊是斜邊。斜邊必須長於已知的直角邊。','The side opposite the right angle is the hypotenuse. It must be longer than the given leg.']};
          explanation=u.text(explanations[s.kind]);
        }
        if(s.show)explanation+=' '+(simpleCongruence(one,two)?u.t('目前兩圖全等。','The two triangles are congruent.'):u.t('目前兩圖不全等。','The two triangles are not congruent.'));
      }else{
        const fail=s.kind==='SSS'?['任意兩邊之和必須大於第三邊。','The sum of any two sides must exceed the third.']:
          s.kind==='RHS'?['斜邊應長於直角邊。','The hypotenuse must exceed the leg in length.']:
          s.kind==='SSA'?['這組長度與角度無法相交成三角形。','The side and angle do not meet at a valid triangle.']:
          ['內角須大於 0°，已知的兩個內角和須小於 180°。','Angles must be positive, and any two known angles must sum to less than 180°.'];
        canvas=u.svg(G.label(f,[0,0],u.t('沒有有效三角形','No valid triangle'),C.ink,24),u.t('目前無法建構','Construction not possible'));
        explanation=u.text(fail);
      }
      const fields={
        SSS:['ab','ac','bc'],SAS:['ab','ac','alpha'],ASA:['ab','alpha','beta'],AAS:['ac','alpha','beta'],
        RHS:['ab','bc'],AAA:['ab','secondSize','alpha','beta'],SSA:['ab','bc','alpha']
      };
      const names={ab:'AB',ac:'AC',bc:'BC',alpha:'∠A',beta:'∠B',secondSize:'PQ'};
      return G.workspace(canvas+'<p>'+explanation+'</p>',u.select('kind',['已知條件','Givens'],s.kind,Object.entries(alternatives))+
        fields[s.kind].map(k=>range(u,k,s,names[k].startsWith('∠')?0:1,names[k].startsWith('∠')?180:8,names[k])).join('')+
        range(u,'angle',s,0,359,degreesLabel)+G.actions(u.button('mirror',['反射右圖','Reflect right figure'],'toggle',s.mirror)+
        (s.kind==='SSA'&&count>1?u.button('branch',['切換另一個交點','Switch to the other intersection'],'toggle',s.branch):'')+
        u.button('show',['顯示全等判斷','Reveal congruence'],'toggle',s.show)));
    },
    act(s,key,v){
      if(key==='kind'&&v in constructionStart)return {...s,...constructionStart[v],kind:v};
      if(['mirror','show','branch'].includes(key))return showToggle(s,key);
      return ['ab','ac','bc','alpha','beta','angle','secondSize'].includes(key)?update(s,key,v):s;
    },
    move(s,key,point){return key==='rotate'?update(s,'angle',Math.round(G.bearing(G.sub(f.world(point),right)))%360):s;}
  };
  const proofNames={side:['AB = AD','AB = AD'],other:['BC = DC','BC = DC'],common:['AC = AC（公共邊）','AC = AC (common side)'],
    angle:['∠BAC = ∠DAC','∠BAC = ∠DAC'],result:['∠ABC = ∠ADC','∠ABC = ∠ADC']};
  function proofDiagram(s,interactive=false){
    const A=[0,2.1],B=[-3.1,.15],D=[3.1,.15],BAs=[A,B,[0,-2.1]],DAs=[A,D,[0,-2.1]],C1=BAs[2];
    const body=G.poly(f,BAs,C.teal,C.teal,.12)+G.poly(f,DAs,C.blue,C.blue,.12)+
      G.line(f,A,B,C.teal,3)+G.line(f,A,D,C.blue,3)+G.line(f,A,C1,C.purple,3)+
      G.tick(f,A,B,1,C.teal)+G.tick(f,A,D,1,C.blue)+
      (s.case==='SSS'?G.tick(f,B,C1,2,C.teal)+G.tick(f,D,C1,2,C.blue):
        pairAngles(BAs,C.purple,[0])+pairAngles(DAs,C.purple,[0]));
    const labels=[[A,'A',[0,-18]],[B,'B',[-18,0]],[D,'D',[18,0]],[C1,'C',[0,18]]].map(([p,n,offset])=>G.label(f,p,n,C.ink,21,offset)).join('');
    const click=(x,y,key)=>{
      const p=f.point([x,y]);
      return `<circle cx="${p[0]}" cy="${p[1]}" r="19" fill="${s.picks.includes(key)?C.purple:'transparent'}" fill-opacity=".28"${actionAttrs('pick',key)}/>`;
    };
    return body+labels+(interactive?click(-1.6,1.15,'side')+click(0,0,'common')+
      (s.case==='SSS'?click(-1.6,-1,'other'):click(0,1.67,'angle')):'');
  }
  const proof={
    title:['選取條件和幾何理由','Choose givens and a congruence reason'],
    initial:()=>({case:'SSS',picks:[],reason:'SSS',show:false}),
    render(s,u){
      const required=s.case==='SSS'?['side','other','common']:['side','angle','common'];
      const matched=required.every(v=>s.picks.includes(v))&&s.picks.length===required.length&&s.reason===s.case;
      const feedback=s.show?(matched?'<p>'+u.t('已知條件和公共邊足以證明全等。','The givens and the common side prove congruence.')+'</p>'+u.math('△<i>ABC</i> ≅ △<i>ADC</i>　['+s.reason+']'):
        '<p>'+u.t(s.picks.includes('result')?'這對相等的角是可由全等推出的性質，不可用作未證明前的條件。':'核對哪些是已知條件及公共邊，再選擇相應準則。',
          s.picks.includes('result')?'That angle equality can follow from congruence. It cannot be used as an unproved premise.':'Check the marked givens and common side, then select the matching criterion.')+'</p>'):'';
      return G.workspace(u.svg(proofDiagram(s,true),u.t('兩個共享 AC 的三角形','Two triangles sharing AC'))+feedback,
        '<p>'+u.t('在圖上選取已知的等量關係。公共邊亦可作為一項條件。','Select the labelled equal parts on the figure. The common side is also a condition.')+'</p>'+
        G.actions([...required,'result'].map(k=>u.button('pick',proofNames[k],k,s.picks.includes(k))).join(''))+
        u.select('reason',['準則','Criterion'],s.reason,sufficient.map(x=>[x,x]))+
        G.actions(u.button('show',['查看證明','Check proof'],'toggle',s.show)+
        u.button('case',['更換已知條件','Change the givens'],s.case==='SSS'?'SAS':'SSS')));
    },
    act(s,key,value){
      if(key==='case'&&['SSS','SAS'].includes(value))return {...s,case:value,picks:[],show:false};
      if(key==='reason'&&sufficient.includes(value))return {...s,reason:value,show:false};
      if(key==='pick'&&value in proofNames)return {...s,picks:s.picks.includes(value)?s.picks.filter(k=>k!==value):[...s.picks,value],show:false};
      return key==='show'?showToggle(s,key):s;
    }
  };
  const figures={
    rectangle:[[-1.5,-1],[1.5,-1],[1.5,1],[-1.5,1]],
    quadrilateral:[[-1.5,-1],[1.3,-1],[1,1.2],[-.9,.93]],
    pentagon:[[-1.4,-1],[.92,-1],[1.56,.32],[.1,1.36],[-1.42,.5]]
  };
  const shapeNames={rectangle:['長方形','Rectangle'],quadrilateral:['四邊形','Quadrilateral'],pentagon:['五邊形','Pentagon']};
  const compareChoices={same:['相同形狀和大小','Same shape and size'],area:['相同面積','Equal area'],perimeter:['相同周界','Equal perimeter']};
  function figurePair(kind,test){
    const shape=figures[kind];
    if(kind!=='rectangle'||test==='same')return [shape,shape];
    const w=4, h=test==='area'?1.5:1;
    return [shape,[[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]]];
  }
  const comparison={
    title:['疊合二維圖形','Superpose two-dimensional figures'],
    initial:()=>({kind:'rectangle',test:'same',x:right[0],y:right[1],angle:42,flip:true,show:false,match:''}),
    render(s,u){
      const raw=figurePair(s.kind,s.test),a=rigid(raw[0],{x:left[0],y:left[1]}),b=rigid(raw[1],s);
      const labelsA=raw[0].map((_,i)=>'ABCDE'[i]), labelsB=raw[1].map((_,i)=>'PQRST'[i]);
      const selected=s.test==='same'&&s.match?+s.match.split(':')[1]:-1;
      const body=G.poly(f,a,C.teal,C.teal,.12)+G.poly(f,b,C.blue,C.blue,.15)+
        vertexNames(a,labelsA,C.teal,s.test==='same'?'left':null,selected)+
        vertexNames(b,labelsB,C.blue,s.test==='same'?'right':null,selected)+poseHandles(s,true);
      const same=simpleCongruence(...raw), area=raw.map(points=>root.PolygonMath.area(points)), per=raw.map(points=>root.PolygonMath.perimeter(points));
      const answer=s.show?u.math(u.t('面積','Areas')+' · '+area.map(v=>G.number(G.round(v,2))).join('，')+'　 /　 '+u.t('周界','Perimeters')+' · '+per.map(v=>G.number(G.round(v,2))).join('，'))+
        '<p>'+u.t(same?'兩圖可以完全疊合。':'相同面積或相同周界都不足以證明兩圖可完全疊合。',same?'The two figures can coincide.':'Equal area or equal perimeter does not establish that the figures can coincide.')+'</p>':'';
      return G.workspace(u.svg(body,u.t('旋轉和移動兩個二維圖形','Rotate and move two planar figures'))+
        (s.test==='same'&&selected>=0?u.math(`<i>${labelsA[selected]}</i> ↔ <i>${labelsB[selected]}</i>`):'')+answer,
        u.select('kind',['圖形種類','Figure'],s.kind,Object.entries(shapeNames))+
        (s.kind==='rectangle'?u.select('test',['比較條件','Comparison'],s.test,Object.entries(compareChoices)):'')+
        poseControls(s,u)+G.actions(u.button('show',['比較面積和周界','Compare areas and perimeters'],'toggle',s.show)));
    },
    act(s,key,value){
      if(key==='kind'&&value in figures)return {...s,kind:value,test:'same',match:''};
      if(key==='test'&&value in compareChoices)return {...s,test:value,match:''};
      if(key==='match'&&s.test==='same'&&/^(left|right):[0-4]$/.test(value))return {...s,match:value};
      return key==='show'?showToggle(s,key):combinePose(s,key,value);
    },
    move:poseMove
  };
  function measuredTriangles(random,i,target,subtype){
    const side=subtype==='side-length';
    const int=(a,b)=>G.integer(random,a,b),order=target.join('');
    const ifAngle=!side;
    const model=construction('ASA',{ab:int(3,5),ac:1,bc:1,alpha:int(35,70),beta:int(37,68)})[0];
    // Each side-length item uses the explicitly given AB before any rigid pose.
    const n=side?0:i;
    const vertexA=planeLabels[n],vertexB=target[n];
    const from=side?'AB':'∠'+vertexA,to=side?vertexB+target[1]:'∠'+vertexB;
    const value=side?G.norm(G.sub(model[0],model[1])):Math.round(G.inner(model,n).span);
    const [a,b]=constructedBodies(model,model.map(([x,y])=>[x,-y]),{angle:int(19,300)});
    const given=ifAngle?G.inner(a,n):null;
    const text=ifAngle?G.angleText(value):G.number(value);
    const glyph=ifAngle?'°':'';
    const highlight=ifAngle?G.arc(f,given.p,given.start,given.span,.56,C.teal)+
      G.label(f,G.at(given.p,given.start+given.span/2,.88),text,C.teal,19):
      G.label(f,G.midpoint(...edge(a,0)),text,C.teal,21,[0,19]);
    return {kind:'correspondence',subtype,index:n,order,points:model,value,
      prompt:[`已知 △ABC ≅ △${order}，${from} = ${value}${glyph}，求 ${to}。`,`Given △ABC ≅ △${order} and ${from} = ${value}${glyph}, find ${to}.`],
      figure:G.svg(G.poly(f,a,C.teal,C.teal,.13)+G.poly(f,b,C.blue,C.blue,.13)+vertexNames(a,planeLabels,C.teal)+vertexNames(b,target,C.blue)+highlight,
        'Corresponding measures in two congruent triangles'),
      answer:value,grade:v=>G.gradeNumber(String(v).replace(/°$/,''),value),
      solution:[`依字母次序配對，${from} 與 ${to} 對應，所以 ${to} = ${value}${glyph}。`,
        `Read the letters in order. ${from} corresponds to ${to}, so ${to} = ${value}${glyph}.`]};
  }
  function genCorrespondence(random,level=0){
    const i=G.integer(random,0,2), offset=G.integer(random,0,2), invert=G.integer(random,0,1)?1:-1;
    const target=['X','Y','Z'].map((p,n)=>['X','Y','Z'][(offset+n*invert+3)%3]);
    const a=rigid(triangleTemplate,{x:left[0],y:left[1]}),b=rigid(triangleTemplate,{x:right[0],y:right[1],angle:G.integer(random,12,348),flip:invert<0});
    const task=['vertex','side','angle','side-length','angle-measure'];
    const subtype=task[G.integer(random,level===2?2:0,level===0?2:4)];
    if(subtype==='side-length'||subtype==='angle-measure')return measuredTriangles(random,i,target,subtype);
    const source=subtype==='side'?planeLabels[i]+planeLabels[(i+1)%3]:subtype==='angle'?'∠'+planeLabels[i]:planeLabels[i];
    const correct=subtype==='side'?target[i]+target[(i+1)%3]:subtype==='angle'?'∠'+target[i]:target[i];
    const opts=[0,1,2].map(n=>subtype==='side'?target[n]+target[(n+1)%3]:subtype==='angle'?'∠'+target[n]:target[n]).sort();
    const order=target.join('');
    const body=G.poly(f,a,C.teal,C.teal,.13)+G.poly(f,b,C.blue,C.blue,.13)+vertexNames(a,planeLabels,C.teal)+vertexNames(b,target,C.blue);
    return {kind:'correspondence',subtype,order,index:i,prompt:[`已知 △ABC ≅ △${order}，${source} 對應哪一項？`,`Given △ABC ≅ △${order}, which part corresponds to ${source}?`],
      figure:G.svg(body,'Two congruent labelled triangles'),answer:correct,options:opts,
      grade:v=>{
        const val=String(v).trim().toUpperCase();
        return subtype==='side'?val===correct||val===correct[1]+correct[0]:subtype==='angle'?val.replace(/^∠/,'')===target[i]:val===correct;
      },
      solution:[`依全等記號的字母次序配對，得到 ${source} 對應 ${correct}。`,`Match vertices in the written order. ${source} corresponds to ${correct}.`]};
  }
  function genConstruction(random){
    const int=(a,b)=>G.integer(random,a,b),kind=sufficient[int(0,4)];
    const lengths=kind==='SSS'?{ab:4,ac:4+int(0,2),bc:int(3,6)}:
      kind==='RHS'?{ab:int(2,4),bc:int(5,7)}:{ab:int(3,5),ac:int(3,5),alpha:int(38,66),beta:int(38,69)};
    const s={...construct.initial(),...lengths,kind,angle:int(28,98)},[one,two]=stdConstruct(s,!!int(0,1));
    const n={SSS:['三對對應邊分別相等。','Each of the three pairs of corresponding sides is equal.'],
      SAS:['兩對對應邊和其夾角分別相等。','Two pairs of corresponding sides and their included angles are equal.'],
      ASA:['兩對對應角和其夾邊分別相等。','Two pairs of corresponding angles and the included side are equal.'],
      AAS:['兩對對應角和一對對應非夾邊分別相等。','Two pairs of corresponding angles and a pair of non-included sides are equal.'],
      RHS:['兩圖有直角、相等的斜邊及一對相等的直角邊。','The right angles, hypotenuses and one pair of corresponding legs are equal.']};
    const [a,b]=constructedBodies(one,two,s);
    return {kind:'criterion',criterion:kind,case:s,points:one,figure:G.svg(drawConstruction(a,b,kind),'Two triangles with given equal sides and angles indicated'),answer:kind,
      options:sufficient,grade:v=>String(v).trim().toUpperCase()===kind,
      prompt:['只根據圖上的標記，哪項準則足以證明兩三角形全等？','Using only the markings shown, which criterion proves congruence?'],
      solution:[n[kind][0]+'準則是 '+kind+'。',n[kind][1]+' The criterion is '+kind+'.']};
  }
  function measuredFigures(random){
    const int=(a,b)=>G.integer(random,a,b),count=int(4,5), namesA=count===4?['A','B','C','D']:['A','B','C','D','E'],
      names= count===4?['P','Q','R','S']:['P','Q','R','S','T'], step=int(0,1)?1:-1, start=int(0,count-1);
    const namesB=names.map((_,i)=>names[(start+i*step+count)%count]), pick=int(0,count-1), angleCase=!!int(0,1), dim=int(3,5)/3;
    const raw=(count===4?figures.quadrilateral:figures.pentagon).map(p=>G.mul(p,dim));
    const local=[raw[pick],raw[(pick+1)%count],raw[(pick+count-1)%count]];
    const measure=angleCase?G.round(G.angle(G.sub(local[1],local[0]),G.sub(local[2],local[0])),1):G.round(G.norm(G.sub(local[0],local[1])),1);
    const a=rigid(raw,{x:left[0],y:left[1]}),b=rigid(raw,{x:right[0],y:right[1],angle:int(12,348),flip:step<0});
    const original=angleCase?'∠'+namesA[pick]:namesA[pick]+namesA[(pick+1)%count],
      sought=angleCase?'∠'+namesB[pick]:namesB[pick]+namesB[(pick+1)%count], glyph=angleCase?'°':'';
    const first=namesA.join(''),second=namesB.join(''), m=angleCase?a[pick]:G.midpoint(...edge(a,pick));
    const direction=G.direction(G.bearing(G.sub(m,mean(a))));
    const body=G.poly(f,a,C.teal,C.teal,.13)+G.poly(f,b,C.blue,C.blue,.13)+
      vertexNames(a,namesA,C.teal)+vertexNames(b,namesB,C.blue)+
      G.label(f,m,G.number(measure)+glyph,C.teal,17,[12*direction[0],-12*direction[1]]);
    return {kind:'figures',test:angleCase?'measure-angle':'measure-side',points:[raw,raw],pick,first,second,
      prompt:[`已知 ${first} ≅ ${second}，${original} = ${measure}${glyph}。求 ${sought}。`,`Given ${first} ≅ ${second} and ${original} = ${measure}${glyph}, find ${sought}.`],
      figure:G.svg(body,'Two congruent polygons with corresponding labels'),
      answer:measure,grade:v=>G.gradeNumber(String(v).replace(/°$/,''),measure),
      solution:[`按全等記號的次序配對，${original} 對應 ${sought}，所以 ${sought} = ${measure}${glyph}。`,
        `Read the correspondence in order. ${original} pairs with ${sought}, so ${sought} = ${measure}${glyph}.`]};
  }
  function genFigures(random,level=0){
    if(level>0&&G.integer(random,0,1))return measuredFigures(random);
    const int=(a,b)=>G.integer(random,a,b), test=['same','area','perimeter'][int(0,2)], kind=test==='same'?Object.keys(figures)[int(0,2)]:'rectangle';
    const raw=figurePair(kind,test), a=rigid(raw[0],{x:left[0],y:left[1]}),b=rigid(raw[1],{x:right[0],y:right[1],angle:int(0,359),flip:!!int(0,1)}), answer=test==='same'?'yes':'no';
    const body=G.poly(f,a,C.teal,C.teal,.15)+G.poly(f,b,C.blue,C.blue,.15);
    const values=raw.map(p=>[G.round(root.PolygonMath.area(p),2),G.round(root.PolygonMath.perimeter(p),2)]);
    const props=test==='area'?[3,2,4,1.5]:test==='perimeter'?[3,2,4,1]:null;
    const prompt=props?[`圖中長方形的邊長分別是 ${props[0]}、${props[1]} 和 ${props[2]}、${props[3]}。兩圖全等嗎？`,
      `The two rectangles have side lengths ${props[0]}, ${props[1]} and ${props[2]}, ${props[3]}. Are they congruent?`]:
      ['右圖由左圖旋轉或反射後平移得出。兩圖全等嗎？','The second figure is obtained from the first by rotation or reflection and a translation. Are they congruent?'];
    const edges=props?[a,b].map((p,i)=>[0,1].map(j=>{
      const [v,w]=edge(p,j),m=G.midpoint(v,w),dir=G.direction(G.bearing(G.sub(m,mean(p))));
      return G.label(f,m,G.number(props[2*i+j]),i?C.blue:C.teal,20,[17*dir[0],-17*dir[1]]);
    }).join('')).join(''):'';
    return {kind:'figures',test,figure:G.svg(body+edges,'Two planar figures'),points:raw,values,prompt,answer,options:[['是','Yes'],['否','No']],
      grade:v=>(Array.isArray(v)?v:[v]).some(value=>[answer,answer==='yes'?'是':'否'].includes(String(value).trim().toLowerCase())),
      solution:test==='same'?['全等。剛體變換保持形狀和大小。','Yes. Rigid motions preserve both shape and size.']:
        [`不全等。兩長方形${test==='area'?'面積':'周界'}相同，但對應邊長不完全相同。`,`No. The rectangles have equal ${test==='area'?'areas':'perimeters'}, but the corresponding side lengths do not all match.`]};
  }
  const sections=[
    {path:'12.1-congruent-triangles',title:['全等三角形及其性質','Congruent Triangles and Their Properties'],modules:[overlap],generate:genCorrespondence},
    {path:'12.2-congruence-conditions',title:['三角形全等的條件','Conditions for Triangles to be Congruent'],modules:[construct,proof],generate:genConstruction},
    {path:'12.3-congruent-figures',title:['全等平面圖形','Congruent 2-D Figures'],modules:[comparison],generate:genFigures}
  ];
  const chapter={sections,rigid,simpleCongruence,construction,figurePair};
  root.S1Labs ||= {};
  root.S1Labs[12]=chapter;
  if(typeof module!=='undefined'&&module.exports)module.exports=chapter;
})(globalThis);
