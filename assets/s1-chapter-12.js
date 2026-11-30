(function(root){
  const G=root.S1Planar,C=G.colors;
  const f=G.frame(320,183,40), left=[-3.75,0], right=[3.65,0];
  const sat=(n,a,b)=>G.clamp(Number(n),a,b);
  const degreesLabel=['旋轉角度（度）','Rotation angle (degrees)'];
  const triangleTemplate=[[-1.55,-.88],[1.55,-.88],[-.65,1.36]];
  const alternatives={SSS:['SSS · 邊邊邊','SSS · Side–side–side'],SAS:['SAS · 邊角邊','SAS · Side–angle–side'],
    ASA:['ASA · 角邊角','ASA · Angle–side–angle'],AAS:['AAS · 角角邊','AAS · Angle–angle–side'],
    RHS:['RHS · 直角、斜邊、直角邊','RHS · Right angle, hypotenuse, side'],
    AAA:['AAA · 角角角','AAA · Angle–angle–angle'],SSA:['SSA · 邊邊角','SSA · Side–side–angle']};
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
  function actionAttrs(action,value,label=value){
    return ` data-lab-action="${action}" data-value="${value}" tabindex="0" role="button" aria-label="${root.MathRenderer.escape(label)}" style="cursor:pointer"`;
  }
  function vertexNames(points,labels,color,selectable=null,selected=-1){
    const c=mean(points);
    return points.map((p,i)=>{
      const dir=G.direction(G.bearing(G.sub(p,c))),[x,y]=f.point(p);
      const key=selectable?`${selectable}:${i}`:null;
      const handle=key?`<circle cx="${x}" cy="${y}" r="17" fill="transparent"${actionAttrs('match',key,labels[i])}/>`:'';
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
  function matchTargets(points,labels,mode,side){
    if(mode==='vertex')return '';
    return points.map((_,i)=>{
      const label=mode==='side'?labels[i]+labels[(i+1)%points.length]:'∠'+labels[i];
      const attrs=actionAttrs('match',`${side}:${i}`,label);
      if(mode==='side'){
        const [[x,y],[x2,y2]]=edge(points,i).map(f.point);
        return `<line x1="${x}" y1="${y}" x2="${x2}" y2="${y2}" stroke="transparent" stroke-width="15"${attrs}/>`;
      }
      const part=G.inner(points,i);
      return G.wedge(f,part.p,part.start,part.span,.53,'transparent',false,attrs);
    }).join('');
  }
  const overlap={
    title:['拖動、旋轉、反射及配對','Move, rotate, reflect and match'],
    presentationActions:['mode','match'],
    initial:()=>({x:right[0],y:right[1],angle:43,flip:true,labelsA:planeLabels,labelsB:paired,presentation:{mode:'vertex',match:null}}),
    render(s,u){
      const {mode,match}=s.presentation,selected=+(match?.split(':')[1]??-1);
      const a=rigid(triangleTemplate,{x:left[0],y:left[1]}),b=rigid(triangleTemplate,s);
      let body=G.poly(f,a,C.teal,C.teal,.11)+G.poly(f,b,C.blue,C.blue,.11);
      body+=vertexNames(a,s.labelsA,C.teal,mode==='vertex'?'left':null,mode==='vertex'?selected:-1)+
        vertexNames(b,s.labelsB,C.blue,mode==='vertex'?'right':null,mode==='vertex'?selected:-1);
      const sideMarks=u.visible('sides')?[0,1,2]:mode==='side'&&selected>=0?[selected]:[];
      const angleMarks=u.visible('angles')?[0,1,2]:mode==='angle'&&selected>=0?[selected]:[];
      if(sideMarks.length)body+='<g data-congruence-pairs="side">'+pairSides(a,C.teal,sideMarks,null,mode==='side'?selected:-1)+
        pairSides(b,C.blue,sideMarks,null,mode==='side'?selected:-1)+'</g>';
      if(angleMarks.length)body+='<g data-congruence-pairs="angle">'+pairAngles(a,C.teal,angleMarks,null,mode==='angle'?selected:-1)+
        pairAngles(b,C.blue,angleMarks,null,mode==='angle'?selected:-1)+'</g>';
      body+=matchTargets(a,s.labelsA,mode,'left')+matchTargets(b,s.labelsB,mode,'right')+poseHandles(s,true);
      const same=s.angle===0&&!s.flip&&G.near(s.x,left[0])&&G.near(s.y,left[1]);
      const pair=correspondenceText({...s,mode,match});
      return G.workspace(u.svg(body,u.t('兩個可移動的三角形','Two movable triangles'),640,360,'group')+
        (u.visible('statement')?'<div data-congruence-result>'+u.math(`△<i>${s.labelsA.join('')}</i> ≅ △<i>${s.labelsB.join('')}</i>`+
          (pair?`　 ·　 <i>${pair}</i>`:''))+'</div>':''),
        '<p>'+u.t(same?'現在兩個三角形完全重合。':'移動圖形，看看哪些點、邊和角會重合。',
          same?'The two triangles coincide exactly.':'Move the figures to see which points, sides and angles meet.')+'</p>'+
        u.select('mode',['配對對象','Correspondence'],mode,[['vertex',['頂點','Vertices']],['side',['邊','Sides']],['angle',['角','Angles']]])+
        G.actions([0,1,2].map(i=>u.button('match',mode==='side'?s.labelsA[i]+s.labelsA[(i+1)%3]:mode==='angle'?'∠'+s.labelsA[i]:s.labelsA[i],'left:'+i,selected===i)).join(''))+
        poseControls(s,u)+G.actions(
          u.reveal('sides',['標記對應邊','Mark corresponding sides'],['隱藏邊的標記','Hide side marks'])+
          u.reveal('angles',['標記對應角','Mark corresponding angles'],['隱藏角的標記','Hide angle marks'])+
          u.reveal('statement',['顯示全等式','Show congruence statement'],['隱藏全等式','Hide congruence statement'])));
    },
    act(s,key,v){
      if(key==='mode'&&['vertex','side','angle'].includes(v))return {...s,presentation:{mode:v,match:null}};
      if(key==='match'&&/^(left|right):[0-2]$/.test(v))return {...s,presentation:{...s.presentation,match:s.presentation.match===v?null:v}};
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
  function drawConstruction(a,b,kind,marks={sides:true,angles:true}){
    const sides=specs[kind].sides, angles=specs[kind].angles;
    return G.poly(f,a,C.teal,C.teal,.10)+G.poly(f,b,C.blue,C.blue,.10)+
      vertexNames(a,planeLabels,C.teal)+vertexNames(b,paired,C.blue)+
      (marks.sides?pairSides(a,C.teal,sides)+pairSides(b,C.blue,sides):'')+
      (marks.angles?pairAngles(a,C.teal,angles)+pairAngles(b,C.blue,angles):'');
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
    resetPresentationOn:['kind'],
    initial:()=>({kind:'SSS',ab:4,ac:3,bc:5,alpha:45,beta:60,secondSize:5,branch:true,mirror:true,angle:30}),
    render(s,u){
      const [one,two,count]=stdConstruct(s,s.mirror);
      let canvas='',explanation;
      if(one&&two){
        const [a,b]=constructedBodies(one,two,s);
        canvas=u.svg(drawConstruction(a,b,s.kind,{sides:u.visible('sides'),angles:u.visible('angles')})+G.mark(f,G.at(right,s.angle,1.1),'rotate',C.purple,'Rotate comparison triangle',5),
          u.t('兩個比較三角形','Two triangles for comparison'));
        if(s.kind==='AAA'){
          explanation=u.t('三角分別相等。改變右圖邊長，可以保持形狀而改變大小。','The three angles match. Change the size of the second triangle to see the same shape at another scale.');
        }else if(s.kind==='SSA'){
          explanation=u.t(`目前有 ${count} 個合法建構（不把鏡像另計）。邊、邊、非夾角有時不能確定大小及形狀。`,
            `These givens produce ${count} valid construction${count===1?'':'s'} before counting mirror images. Two sides and a non-included angle can be insufficient.`);
        }else{
          const explanations={SSS:['三條給定邊固定，另一個合法結果是鏡像。','Three given lengths fix the shape. The other compatible position is a mirror image.'],
            SAS:['已知角在兩條已知邊之間。','The given angle is included between the two given sides.'],
            ASA:['已知邊在兩個已知角之間。','The given side lies between the two given angles.'],
            AAS:['已知邊不在兩個已知角之間。','The given side is not between the two given angles.'],
            RHS:['直角所對的邊是斜邊。斜邊必須長於已知的直角邊。','The side opposite the right angle is the hypotenuse. It must be longer than the given leg.']};
          explanation=u.text(explanations[s.kind]);
        }
        if(u.visible('criterion'))explanation+=' '+(simpleCongruence(one,two)?u.t('目前兩圖全等。','The two triangles are congruent.'):u.t('目前兩圖不全等。','The two triangles are not congruent.'));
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
      const kindChoice=s.teacherSSA?'':u.select('kind',['已知條件','Givens'],s.kind,Object.entries(alternatives));
      return G.workspace(canvas+((!one||!two||u.visible('criterion'))?'<p>'+explanation+'</p>':''),kindChoice+
        fields[s.kind].map(k=>range(u,k,s,names[k].startsWith('∠')?0:1,names[k].startsWith('∠')?180:8,names[k])).join('')+
        range(u,'angle',s,0,359,degreesLabel)+G.actions(u.button('mirror',['反射右圖','Reflect right figure'],'toggle',s.mirror)+
        (specs[s.kind].sides.length?u.reveal('sides',['顯示已知邊','Show given sides'],['隱藏已知邊','Hide given sides']):'')+
        (specs[s.kind].angles.length?u.reveal('angles',['顯示已知角','Show given angles'],['隱藏已知角','Hide given angles']):'')+
        (s.kind==='SSA'?u.reveal('branches',['檢視合法建構','Explore possible constructions'],['隱藏建構選項','Hide construction options']):'')+
        u.reveal('criterion',['顯示全等判斷','Reveal congruence'],['隱藏全等判斷','Hide congruence']))+
        (u.visible('branches')&&s.kind==='SSA'?(count>1?G.actions(u.button('branch',['換到另一個交點','Use the other intersection'],'toggle',s.branch)):
          '<p>'+u.t('這組條件只有 '+count+' 個合法建構。','These conditions give '+count+' valid constructions.')+'</p>'):'') );
    },
    act(s,key,v){
      if(key==='kind'&&v in constructionStart)return v===s.kind?s:{...s,...constructionStart[v],kind:v,branch:false};
      if(['mirror','branch'].includes(key))return showToggle(s,key);
      return ['ab','ac','bc','alpha','beta','angle','secondSize'].includes(key)?update(s,key,v):s;
    },
    move(s,key,point){return key==='rotate'?update(s,'angle',Math.round(G.bearing(G.sub(f.world(point),right)))%360):s;}
  };
  const teacherSSA={
    ...construct,
    title:['SSA 教師反例','SSA counterexample for teachers'],
    initial:()=>({...construct.initial(),...constructionStart.SSA,kind:'SSA',branch:false,teacherSSA:true})
  };
  const proofNames={
    side:['AB = AD','AB = AD'], other:['BC = DC','BC = DC'], common:['AC 是公共邊','AC is a common side'],
    angle:['∠BAC = ∠DAC','∠BAC = ∠DAC'], result:['∠ABC = ∠ADC','∠ABC = ∠ADC'],
    parallelOne:['由 AB ∥ CD 得 ∠BAC = ∠DCA','AB ∥ CD gives ∠BAC = ∠DCA'],
    parallelTwo:['由 BC ∥ DA 得 ∠BCA = ∠DAC','BC ∥ DA gives ∠BCA = ∠DAC'],
    parallelResult:['AB = CD','AB = CD']
  };
  const proofFacts={
    SSS:['side','other','common'], SAS:['side','angle','common'], ASA:['parallelOne','parallelTwo','common']
  };
  function proofGeometry(s) {
    if(s.case==='ASA'){
      const A=[-3.3,0],B=[-1.35,2.2],C1=[3.3,0],D=G.mul(B,-1);
      return {left:[A,B,C1],right:[C1,D,A],names:['ABC','CDA'], all:{A,B,C:C1,D}};
    }
    const w=s.width??3.1,A=[0,s.height??2.1],B=[-w,.15],C1=[0,-(s.depth??2.1)],D=[w,.15];
    return {left:[A,B,C1],right:[A,D,C1],names:['ABC','ADC'],all:{A,B,C:C1,D}};
  }
  function proofDiagram(s,showGivens,interactive=true,ui){
    const model=proofGeometry(s);
    const {A,B,C:C1,D}=model.all;
    const pts=[model.left,model.right], points=[A,B,C1,D];
    const picks=s.picks||[];
    const active=interactive&&showGivens&&s.tool!=='vertices';
    let body=G.poly(f,model.left,C.teal,C.teal,.08)+G.poly(f,model.right,C.blue,C.blue,.08);
    const receive=(a,b,key)=>{
      const [x,y]=f.point(a),[x2,y2]=f.point(b);
      return !active?'':`<line x1="${x}" y1="${y}" x2="${x2}" y2="${y2}" stroke="transparent" stroke-width="25"${actionAttrs('pick',key,ui.text(proofNames[key]))}/>`;
    };
    const markEdge=(a,b,key,ink)=>G.line(f,a,b,ink,picks.includes(key)?5:2.6)+receive(a,b,key);
    const anglePair=(index,key,alwaysMark)=>pts.map(triangle=>{
      const v=G.inner(triangle,index);
      const marked=alwaysMark||picks.includes(key);
      return (marked?G.wedge(f,v.p,v.start,v.span,.78,C.purple,picks.includes(key)):'')+
        (active?G.wedge(f,v.p,v.start,v.span,1,'transparent',false,actionAttrs('pick',key,ui.text(proofNames[key]))):'');
    }).join('');
    if(showGivens){
      const decoration=markup=>'<g pointer-events="none">'+markup+'</g>';
      const markedParallel=(a,b,ink,number)=>{
        const p=G.midpoint(a,b),direction=G.bearing(G.sub(b,a));
        return Array.from({length:number},(_,i)=>{
          const q=G.at(p,direction,i*.21);
          return G.line(f,G.at(q,direction+135,.24),q,ink,2.5)+G.line(f,G.at(q,direction-135,.24),q,ink,2.5);
        }).join('');
      };
      body+='<g data-congruence-givens>'+markEdge(A,C1,'common',C.ink);
      if(s.case==='ASA'){
        body+=markEdge(A,B,'parallelOne',C.teal)+markEdge(D,C1,'parallelOne',C.teal)+
          decoration(markedParallel(A,B,C.teal,1)+markedParallel(D,C1,C.teal,1))+
          markEdge(B,C1,'parallelTwo',C.blue)+markEdge(A,D,'parallelTwo',C.blue)+
          decoration(markedParallel(B,C1,C.blue,2)+markedParallel(A,D,C.blue,2))+
          (picks.includes('parallelOne')?anglePair(0,'parallelOne',true):'')+
          (picks.includes('parallelTwo')?anglePair(2,'parallelTwo',true):'');
      }else{
        body+=markEdge(A,B,'side',C.teal)+markEdge(A,D,'side',C.teal)+decoration(G.tick(f,A,B,1,C.teal)+G.tick(f,A,D,1,C.teal))+
          (s.case==='SSS'?markEdge(B,C1,'other',C.blue)+markEdge(D,C1,'other',C.blue)+decoration(G.tick(f,B,C1,2,C.blue)+G.tick(f,D,C1,2,C.blue)):
            anglePair(0,'angle',true))+(active?anglePair(1,'result',false):'');
      }
      body+='</g>';
    }
    return body+points.map((p,i)=>{
      const name='ABCD'[i],direction=G.direction(G.bearing(G.sub(p,mean(points))));
      const chosen=s.vertexStart===name||s.vertexPair?.includes(name),[x,y]=f.point(p);
      const hit=interactive&&s.tool==='vertices'?
        `<circle cx="${x}" cy="${y}" r="18" fill="transparent"${actionAttrs('proof-vertex',name,name)}/>`:'';
      return G.point(f,p,chosen?C.purple:C.ink,chosen?7:4)+G.label(f,p,name,C.ink,21,[19*direction[0],-19*direction[1]])+hit;
    }).join('');
  }
  const proof={
    title:['選取條件和幾何理由','Choose givens and a congruence reason'],
    resetPresentationOn:['case'],
    initial:()=>({case:'SSS',picks:[],reason:'',tool:'facts',vertexStart:null,vertexPair:null}),
    render(s,u){
      const required=proofFacts[s.case];
      const matched=required.every(v=>s.picks.includes(v))&&s.picks.length===required.length&&s.reason===s.case;
      const shown=u.visible('givens');
      const {names}=proofGeometry(s);
      const reason=s.case==='ASA'?u.t('兩對內錯角相等（alt. ∠s, ∥ lines）。','Both pairs of alternate angles are equal on parallel lines.'):null;
      const worked=shown&&matched&&u.visible('proof')?'<div data-congruence-proof data-lab-result><ol>'+
        required.map(k=>'<li>'+u.escape(u.text(proofNames[k]))+'</li>').join('')+'</ol>'+
        (reason?'<p>'+reason+'</p>':'')+u.math('△<i>'+names[0]+'</i> ≅ △<i>'+names[1]+'</i>　['+s.case+']')+'</div>':'';
      const wrong=s.picks.some(k=>!required.includes(k));
      const feedback=shown&&(wrong||u.visible('check'))?'<p role="status">'+(matched?
        u.t('條件和理由已配對，可顯示證明。','The givens and criterion match. You can show the proof.'):
        wrong?u.t('所選等量未由已知條件建立。先選圖上已標明的關係及公共邊。','The selected equality has yet to be established. Use the marked givens and the common side.'):
          u.t('核對已知條件、公共邊和所選準則。','Check the marked givens, the common side and the chosen criterion.'))+'</p>':'';
      const vertex=s.vertexPair?'<p role="status">'+u.t('對應頂點 ','Corresponding vertices ')+s.vertexPair.join(' ↔ ')+'</p>':
        s.vertexStart?'<p role="status">'+u.t('已選 '+s.vertexStart+'，請選另一個三角形的對應頂點。',s.vertexStart+' selected. Choose its corresponding vertex.')+'</p>':'';
      const choices=[...required,s.case==='ASA'?'parallelResult':'result'];
      const controls=u.select('case',['題圖','Diagram'],s.case,[
        ['SSS',['等邊標記與公共邊','Side marks and a common side']],
        ['SAS',['夾角與公共邊','Included angle and a common side']],
        ['ASA',['平行線與公共邊','Parallel lines and a common side']]
      ])+G.actions(u.reveal('givens',['標示已知條件','Mark the givens'],['隱藏已知條件','Hide the givens']));
      return G.workspace(u.svg(proofDiagram(s,shown,true,u),u.t('兩個相鄰三角形','Two adjoining triangles'),640,360,'group')+vertex+worked,
        '<p class="lab-caption">'+u.t('從圖上選出可用的條件，然後選擇全等準則。','Select usable givens in the diagram, then choose the congruence criterion.')+'</p>'+controls+
        (shown?G.actions(u.button('proof-tool',['選條件','Select givens'],'facts',s.tool==='facts')+
          u.button('proof-tool',['配對頂點','Match vertices'],'vertices',s.tool==='vertices'))+
          G.actions(choices.map(k=>u.button('pick',proofNames[k],k,s.picks.includes(k))).join(''))+
          u.select('reason',['準則','Criterion'],s.reason,[['',['選擇準則','Choose a criterion']],...sufficient.map(x=>[x,x])])+
          G.actions(matched?u.reveal('proof',['顯示證明','Show proof'],['隱藏證明','Hide proof']):
            u.reveal('check',['核對所選條件','Check the selected conditions'],['隱藏核對結果','Hide the check']))+feedback:''));
    },
    act(s,key,value){
      if(key==='case'&&Object.hasOwn(proofFacts,value))return {...s,case:value,picks:[],reason:'',tool:'facts',vertexStart:null,vertexPair:null};
      if(key==='reason'&&(value===''||sufficient.includes(value)))return {...s,reason:value};
      if(key==='pick'&&value in proofNames)return {...s,picks:s.picks.includes(value)?s.picks.filter(k=>k!==value):[...s.picks,value]};
      if(key==='proof-tool'&&['facts','vertices'].includes(value))return {...s,tool:value,vertexStart:null};
      if(key==='proof-vertex'&&/^[ABCD]$/.test(value)){
        const [first,second]=proofGeometry(s).names;
        const counterpart=name=>first.includes(name)?second[first.indexOf(name)]:first[second.indexOf(name)];
        if(s.vertexStart&&counterpart(s.vertexStart)===value)return {...s,vertexStart:null,vertexPair:[s.vertexStart,value]};
        if(counterpart(value)===value)return {...s,vertexStart:null,vertexPair:[value,value]};
        return {...s,vertexStart:value,vertexPair:null};
      }
      return s;
    }
  };
  const figures={
    rectangle:[[-1.5,-1],[1.5,-1],[1.5,1],[-1.5,1]],
    quadrilateral:[[-1.5,-1],[1.3,-1],[1,1.2],[-.9,.93]],
    pentagon:[[-1.4,-1],[.92,-1],[1.56,.32],[.1,1.36],[-1.42,.5]]
  };
  const shapeNames={rectangle:['長方形','Rectangle'],quadrilateral:['四邊形','Quadrilateral'],pentagon:['五邊形','Pentagon']};
  const compareChoices={same:['形狀和大小','Shape and size'],area:['面積比較','Area comparison'],perimeter:['周界比較','Perimeter comparison']};
  function figurePair(kind,test){
    const shape=figures[kind];
    if(kind!=='rectangle'||test==='same')return [shape,shape];
    const w=4, h=test==='area'?1.5:1;
    return [shape,[[-w/2,-h/2],[w/2,-h/2],[w/2,h/2],[-w/2,h/2]]];
  }
  const comparison={
    title:['疊合二維圖形','Superpose two-dimensional figures'],
    resetPresentationOn:['kind','test'],
    initial:()=>({kind:'rectangle',test:'same',x:right[0],y:right[1],angle:42,flip:true,match:''}),
    render(s,u){
      const raw=figurePair(s.kind,s.test),a=rigid(raw[0],{x:left[0],y:left[1]}),b=rigid(raw[1],s);
      const labelsA=raw[0].map((_,i)=>'ABCDE'[i]), labelsB=raw[1].map((_,i)=>'PQRST'[i]);
      const selected=s.test==='same'&&s.match?+s.match.split(':')[1]:-1;
      const body=G.poly(f,a,C.teal,C.teal,.12)+G.poly(f,b,C.blue,C.blue,.15)+
        vertexNames(a,labelsA,C.teal,s.test==='same'?'left':null,selected)+
        vertexNames(b,labelsB,C.blue,s.test==='same'?'right':null,selected)+poseHandles(s,true);
      const same=simpleCongruence(...raw), area=raw.map(points=>root.PolygonMath.area(points)), per=raw.map(points=>root.PolygonMath.perimeter(points));
      const measures=u.visible('comparison')?'<div data-congruence-measures>'+u.math(u.t('面積','Areas')+' · '+area.map(v=>G.number(G.round(v,2))).join('，')+'　 /　 '+u.t('周界','Perimeters')+' · '+per.map(v=>G.number(G.round(v,2))).join('，'))+'</div>':'';
      const conclusion=u.visible('conclusion')?'<p data-congruence-result>'+u.t(same?'兩圖可以完全疊合。':'相同面積或相同周界都不足以證明兩圖可完全疊合。',
        same?'The two figures can coincide.':'Equal area or equal perimeter does not establish that the figures can coincide.')+'</p>':'';
      return G.workspace(u.svg(body,u.t('旋轉和移動兩個二維圖形','Rotate and move two planar figures'),640,360,'group')+
        (s.test==='same'&&selected>=0?u.math(`<i>${labelsA[selected]}</i> ↔ <i>${labelsB[selected]}</i>`):'')+measures+conclusion,
        u.select('kind',['圖形種類','Figure'],s.kind,Object.entries(shapeNames))+
        (s.kind==='rectangle'?u.select('test',['比較條件','Comparison'],s.test,Object.entries(compareChoices)):'')+
        poseControls(s,u)+G.actions(u.reveal('comparison',['比較面積和周界','Compare areas and perimeters'],['隱藏比較','Hide comparison'])+
          u.reveal('conclusion',['顯示全等判斷','Reveal congruence'],['隱藏全等判斷','Hide congruence'])));
    },
    act(s,key,value){
      if(key==='kind'&&value in figures)return {...s,kind:value,test:'same',match:''};
      if(key==='test'&&value in compareChoices)return {...s,test:value,match:''};
      if(key==='match'&&s.test==='same'&&/^(left|right):[0-4]$/.test(value))return {...s,match:value};
      return combinePose(s,key,value);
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
  function genConstruction(random,level=0){
    const int=(a,b)=>G.integer(random,a,b);
    if(level===2){
      const kind=int(0,1)?'SSS':'SAS',s={case:kind,width:int(25,39)/10,height:int(17,25)/10,depth:int(14,24)/10};
      const reasons=kind==='SSS'?['AB = AD、BC = DC、AC 是公共邊。','AB = AD, BC = DC and AC is a common side.']:
        ['AB = AD、AC 是公共邊，而 ∠BAC 和 ∠DAC 是夾角。','AB = AD, AC is a common side and ∠BAC and ∠DAC are the included angles.'];
      return {kind:'shared-side-proof',criterion:kind,case:s,answer:kind,options:sufficient,
        figure:G.svg(proofDiagram(s,true,false),'Two triangles sharing side AC'),
        prompt:['根據圖上的標記和公共邊，哪項準則可證明 △ABC ≅ △ADC？',
          'Which criterion proves △ABC ≅ △ADC using the marked givens and their common side?'],
        grade:v=>String(v).trim().toUpperCase()===kind,
        solution:[reasons[0]+'所以可用 '+kind+'。',reasons[1]+' Therefore use '+kind+'.']};
    }
    const kind=level===0?sufficient[int(0,1)]:sufficient[int(2,4)];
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
  function genSectionPractice(random,level=0){
    if(random()<.5)return genConstruction(random,level);
    if(level===0)return genCorrespondence(random,0);

    const ab=G.integer(random,3,5),ac=G.integer(random,3,6),alpha=G.integer(random,53,77);
    const shape=construction('SAS',{ab,ac,bc:1,alpha})[0];
    const [a,b]=constructedBodies(shape,shape.map(([x,y])=>[x,-y]),{angle:G.integer(random,25,155)});
    const pair=G.poly(f,a,C.teal,C.teal,.07)+G.poly(f,b,C.blue,C.blue,.08)+
      vertexNames(a,planeLabels,C.teal)+vertexNames(b,paired,C.blue);
    const twoSides=pair+pairSides(a,C.teal,[0,2])+pairSides(b,C.blue,[0,2]);
    if(level===1){
      const kind=random()<.5?'SAS':'SSS';
      const answer=kind==='SAS'?'∠BAC = ∠QPR':'BC = QR';
      const options=kind==='SAS'?['∠ABC = ∠PQR','∠BAC = ∠QPR','∠ACB = ∠PRQ']:
        ['BC = QR','∠BAC = ∠QPR','AB = PQ'];
      const offset=G.integer(random,0,2);
      return {kind:'missing-given',criterion:kind,answer,options:[...options.slice(offset),...options.slice(0,offset)],
        figure:G.svg(twoSides,'Triangles with two marked side pairs'),
        prompt:[`圖中已標示兩對相等的對應邊。哪項新條件可用 ${kind} 證明全等？`,
          `Two pairs of corresponding sides are marked equal. Which extra given completes ${kind}?`],
        grade:response=>response===answer,
        solution:kind==='SAS'?['AB、AC 交於 A，PQ、PR 交於 P。兩對已知邊的夾角是 ∠BAC 和 ∠QPR。',
          'AB and AC meet at A. PQ and PR meet at P. Their included angles are ∠BAC and ∠QPR.']:
          ['AB 和 AC 已有對應等邊標記。加入 BC = QR，便有三對相等的對應邊。',
            'AB and AC already have marked equal counterparts. BC = QR supplies the third pair.']};
    }
    const enough=random()<.5;
    const yes=['足夠','Sufficient'],no=['不足','Insufficient'];
    const chosen=enough?yes:no;
    const markings=enough?pairAngles(a,C.purple,[0])+pairAngles(b,C.purple,[0]):'';
    return {kind:'enough-evidence',answer:chosen[1],options:random()<.5?[yes,no]:[no,yes],
      figure:G.svg(twoSides+markings,'Triangles with marked givens'),
      prompt:['只根據圖上標記，是否有足夠條件證明 △ABC ≅ △PQR？',
        'Do the marked givens suffice to prove △ABC ≅ △PQR?'],
      grade:response=>Array.isArray(response)?response[1]===chosen[1]:response===chosen[1],
      solution:enough?['有兩對等邊和一對相等的夾角，可用 SAS。','Two side pairs and their included angle are equal, so SAS applies.']:
        ['只有兩對已知等邊。保持兩邊長度，改變其夾角，仍可得到大小不同的第三邊。',
          'Only two equal side pairs are given. The included angle can change at fixed side lengths, which changes the third side.']};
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
    if(level===1)return measuredFigures(random);
    const int=(a,b)=>G.integer(random,a,b), test=['same','area','perimeter'][int(level===2?1:0,2)], kind=test==='same'?Object.keys(figures)[int(0,2)]:'rectangle';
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
    const figure=G.svg(body+edges,'Two planar figures');
    if(level===2){
      const area=['面積相同，周界不同','Equal area, different perimeters'],perimeter=['周界相同，面積不同','Equal perimeter, different areas'];
      const match=test==='area'?area:perimeter;
      return {kind:'figures',test,points:raw,values,figure,answer:match[1],
        options:[area,perimeter,['周界和面積都相同','Equal perimeter and area'],['周界和面積都不同','Different perimeters and areas']],
        prompt:['根據圖上的邊長，比較兩個長方形的面積和周界。',
          'Use the marked lengths to compare the areas and perimeters of the rectangles.'],
        grade:v=>(Array.isArray(v)?v:[v]).some(value=>match.includes(String(value).trim())),
        solution:[`面積分別是 ${values[0][0]} 和 ${values[1][0]}，周界分別是 ${values[0][1]} 和 ${values[1][1]}。`,
          `The areas are ${values[0][0]} and ${values[1][0]}, and the perimeters are ${values[0][1]} and ${values[1][1]}.`]};
    }
    return {kind:'figures',test,figure,points:raw,values,prompt,answer,options:[['是','Yes'],['否','No']],
      grade:v=>(Array.isArray(v)?v:[v]).some(value=>[answer,answer==='yes'?'是':'否'].includes(String(value).trim().toLowerCase())),
      solution:test==='same'?['全等。剛體變換保持形狀和大小。','Yes. Rigid motions preserve both shape and size.']:
        [`不全等。兩長方形${test==='area'?'面積':'周界'}相同，但對應邊長不完全相同。`,`No. The rectangles have equal ${test==='area'?'areas':'perimeters'}, but the corresponding side lengths do not all match.`]};
  }
  const sections=[
    {path:'12.1-congruent-triangles',title:['全等三角形及其性質','Congruent Triangles and Their Properties'],modules:[overlap],generate:genCorrespondence},
    {path:'12.2-congruence-conditions',title:['三角形全等的條件','Conditions for Triangles to be Congruent'],
      modules:root.S1CongruenceConstructions?[root.S1CongruenceConstructions.workspace,proof,teacherSSA]:[construct,proof],
      generate:genConstruction,practice:genSectionPractice},
    {path:'12.3-congruent-figures',title:['全等平面圖形','Congruent 2-D Figures'],modules:[comparison],generate:genFigures}
  ];
  const chapter={sections,rigid,simpleCongruence,construction,figurePair};
  root.S1Labs ||= {};
  root.S1Labs[12]=chapter;
  if(typeof module!=='undefined'&&module.exports)module.exports=chapter;
})(globalThis);
