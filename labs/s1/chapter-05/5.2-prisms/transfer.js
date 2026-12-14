// P52g. Face numbers and the displayed pose belong to this problem, never to the camera.
(function(root){
  'use strict';
  const P=root.PrismMath;
  const types={
    prism:['foundation','translation','稜柱辨認','Recognise a prism'],
    name:['foundation','countSides','按底命名','Name a prism'],
    bases:['foundation','congruentParallel','找兩底面','Find both bases'],
    heightLine:['application','perpendicular','標柱高','Identify height'],
    section:['application','parallelSection','平行截面','Compare a section'],
    whichPrism:['application','translation','比較三個立體','Compare three solids'],
    classification:['challenge','rightRegular','分類','Classify a prism'],
    wrongClaim:['challenge','counterexample','反駁錯誤說法','Find a false claim']
  };
  const prompts={
    prism:['這個立體是稜柱嗎？沿側面追蹤兩個標示端面的對應頂點。','Is this a prism? Trace the path between matching vertices on the two outlined ends.'],
    name:['要為這個稜柱命名，一個底面有幾條邊？','To name this prism, how many edges does one base have?'],
    bases:['哪兩個面可以作底面？點選一組，轉動立體找背面。','Tap a valid pair of bases. Turn the solid to find hidden faces.'],
    heightLine:['哪條線段表示兩個標示底面之間的柱高？選一條即可。','Which segment shows the height between the marked bases? Choose any one.'],
    section:['金色截面平行於標示的底面。這一刀的截面與底面全等嗎？','The amber section is parallel to the outlined base. Is this section congruent to the base?'],
    whichPrism:['哪一個是稜柱？點選立體。拖動任何一個可一起轉動。','Tap the prism. Drag any solid to turn all three together.'],
    classification:['按標示的兩底和側棱，哪個描述最準確？','Which description fits the marked bases and lateral edges?'],
    wrongClaim:['對照兩端及正中央的截面，選出錯誤的說法。','Compare the ends and the middle section. Which statement is false?']
  };
  const names={3:['三角柱','Triangular prism'],4:['四角柱','Quadrilateral prism'],5:['五角柱','Pentagonal prism'],6:['六角柱','Hexagonal prism']};
  const descriptions={
    yes:['是','Yes'],no:['否','No'],
    regular:['正稜柱','Regular prism'],right:['底面非正多邊形的直稜柱','Right prism with a non-regular base'],
    oblique:['斜稜柱','Oblique prism'],
    same:['兩端的面全等。','The two ends are congruent.'],
    planes:['兩端所在的平面平行。','The two end planes are parallel.'],
    middle:['正中央的截面與起始端面全等。','The middle section is congruent to the starting end.'],
    straight:['每對對應頂點之間都有一條筆直的棱。','A single straight edge joins each pair of matching vertices.'],
    prism:['這個立體是稜柱。','This solid is a prism.']
  };
  const reasons={
    prism:['兩端全等、平行。每個頂點沿同一方向移動相同距離，側面連接對應的邊。','The ends are congruent and parallel. All vertices move the same distance in one direction, joining matching edges.'],
    frustum:['一端縮小了，兩端不全等。','One end is smaller. The two ends are not congruent.'],
    pinched:['兩端雖然全等，但中間收窄。一刀切在正中央，截面便比端面小。','The ends match, but the solid narrows. A cut through the middle gives a smaller section.'],
    bend:['各平行截面雖全等，連接對應頂點的路徑卻在中途轉向，無法沿同一方向拉出。','The parallel sections match, but the path between matching vertices bends halfway. One straight translation cannot produce it.']
  };
  const letters=['A','B','C'];
  const pairKey=ids=>[...ids].sort().join('+');
  const near=(a,b)=>Math.abs(a-b)<1e-7;
  const pointsMatch=(a,b)=>a.length===b.length&&a.every((v,i)=>near(P.hypot(v,b[i]),0));
  const equalShape=(a,b)=>a.length===b.length&&a.every((v,i)=>a.every((w,j)=>near(P.hypot(v,w),P.hypot(b[i],b[j]))));
  const wordsFor=(kind,key)=>({
    prism:['same','planes','middle','straight','prism'],
    frustum:['planes','straight'],pinched:['same','planes'],bend:['same','planes','middle']
  })[kind].includes(key);

  function make(type,random=Math.random){
    const [level,method]=types[type];
    const pick=xs=>xs[Math.floor(random()*xs.length)];
    const shuffle=xs=>{
      const list=xs.slice();
      for(let i=list.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[list[i],list[j]]=[list[j],list[i]];}
      return list;
    };
    const w=pick([5,6,7,8]),d=pick([3,4,4.5]),h=pick([3,4,5,6,7,8]);
    const counter=shuffle(['frustum','pinched','bend']);
    const solids=type==='whichPrism'?shuffle(['prism',...counter.slice(0,2)]):
      [type==='wrongClaim'?counter[0]:type==='prism'||type==='section'?pick(['prism',counter[0]]):'prism'];
    // An x-shifted, bent rectangle could still be a prism with a bent
    // hexagonal base in the depth direction. Keep global claims unambiguous.
    const general=solids.includes('bend')?['triangle']:
      ['triangle','rectangle','trapezium','pentagon','hexagon'];
    const shape=pick({
      bases:['triangle','rectangle','square','trapezium','house','notch','slot','fork'],
      classification:['regular3','square','hexagon','triangle','rectangle','trapezium','irregular'],
      heightLine:['triangle','rectangle','trapezium']
    }[type]||general);
    const shear=pick(type==='heightLine'?[0,2,-2]:[0,0,2,-2,3]);
    const polygon=P.base(shape,w,d),models=solids.map(k=>P.geometry(polygon,h,shear,k)),g=models[0];
    const labels=shuffle(g.faces.map((_,i)=>'F'+(i+1)));
    const t=type==='section'?pick([.25,.5,.75]):.5;
    // Segment endpoints are true 3D points. In a right prism either lateral edge works.
    const lines=type!=='heightLine'?[]:shuffle([
      [g.rows[0][0],g.rows[1][0]],
      shear?[[w/2,0,0],[w/2,h,0]]:[g.rows[0][1],g.rows[1][1]],
      [g.rows[0][1],g.rows[1][0]]
    ]);
    const kind=solids[0];
    const facts=['same','planes','middle','straight','prism'];
    const wrong=type==='wrongClaim'?pick(facts.filter(k=>!wordsFor(kind,k))):null;
    const choices={
      prism:['yes','no'],section:['yes','no'],classification:shuffle(['regular','right','oblique']),
      whichPrism:letters,heightLine:letters,wrongClaim:shuffle([wrong,...shuffle(facts.filter(k=>wordsFor(kind,k))).slice(0,2)])
    }[type]||[];
    const regular=['regular3','square','pentagon','hexagon'].includes(shape);
    const given={kind,shape,t,labels,regular,upright:shear===0};
    const answers={
      prism:[kind==='prism'?'yes':'no'],
      section:[kind==='prism'||kind==='bend'?'yes':'no'],
      name:[String(polygon.length)],
      bases:g.bases.map(ids=>pairKey(ids.map(i=>labels[i]))),
      heightLine:lines.flatMap(([a,b],i)=>a[0]===b[0]?[letters[i]]:[]),
      classification:[shear?'oblique':regular?'regular':'right'],
      whichPrism:[letters[solids.indexOf('prism')]],wrongClaim:[wrong]
    }[type];
    const camera={...root.GeometryRenderer.isometric,yaw:pick([-.48,.55,2.7,3.6]),pitch:pick([-.58,-.42,.52]),roll:pick([0,Math.PI/2])};
    const q={questionType:type,section:2,level,learningObjective:method,prerequisiteSkills:['polygon sides','right angles'],
      allowedSolutionMethods:[method],internalGeometry:{models,solids,lines},givenMeasurements:given,diagramLabels:labels.slice(),
      unknownMeasurement:type,expectedAnswer:answers,misconceptionTags:[method],
      validationRules:['kind','shape','t','labels','regular','upright'],choices,camera};
    const exemplar={q,correct:true,answer:type==='bases'?answers[0].split('+'):answers[0]};
    q.solutionSteps=[[feedback(exemplar,zh=>zh),feedback(exemplar,(_,en)=>en)]];
    if(!pedagogy(q)||!mathematics(q))throw new Error('Invalid prism practice '+type);
    return q;
  }

  function pedagogy(q){
    const rule=types[q.questionType],m=q.givenMeasurements;
    return !!rule&&q.level===rule[0]&&q.allowedSolutionMethods.join()===rule[1]&&q.solutionSteps.length>0&&
      q.validationRules.every(k=>m[k]!==undefined)&&q.diagramLabels.join()===m.labels.join()&&
      q.expectedAnswer.length>0&&q.choices.length===new Set(q.choices).size&&
      (!q.choices.length||q.expectedAnswer.every(a=>q.choices.includes(a)));
  }

  function mathematics(q){
    const {models,lines}=q.internalGeometry,g=models[0],{labels,t,regular,upright}=q.givenMeasurements;
    if(!models.every((m,i)=>m.h>0&&m.B>0&&m.kind===q.internalGeometry.solids[i])||
      q.givenMeasurements.kind!==g.kind||regular!==g.regular||upright!==near(g.s,0)||labels.length!==g.faces.length||
      new Set(labels).size!==labels.length||!(t>0&&t<1))return false;
    const ends=equalShape(g.rows[0],g.rows.at(-1)),middle=equalShape(g.rows[0],g.section(.5));
    const straight=pointsMatch(g.section(.5),g.rows[0].map((p,i)=>p.map((x,j)=>(x+g.rows.at(-1)[i][j])/2)));
    const facts={same:ends,planes:true,middle,straight,prism:g.bases.length>0};
    let valid;
    switch(q.questionType){
      case 'prism':valid=[facts.prism?'yes':'no'];break;
      case 'name':valid=[String(g.faces.length-2)];break;
      case 'bases':
        valid=[];
        for(let i=0;i<g.faces.length;i++)for(let j=0;j<i;j++){
          if(P.checkBases(g,i,j).valid)valid.push(pairKey([labels[i],labels[j]]));
        }
        break;
      case 'heightLine':valid=lines.flatMap(([a,b],i)=>near(P.hypot(a,b),g.h)?[letters[i]]:[]);break;
      case 'classification':valid=[near(P.hypot(g.rows[0][0],g.rows[1][0]),g.h)?g.regular?'regular':'right':'oblique'];break;
      case 'section':valid=[equalShape(g.rows[0],g.section(t))?'yes':'no'];break;
      case 'whichPrism':valid=models.flatMap((m,i)=>m.bases.length?[letters[i]]:[]);break;
      case 'wrongClaim':valid=q.choices.filter(key=>!facts[key]);break;
      default:return false;
    }
    return valid.length>0&&valid.slice().sort().join(',')===q.expectedAnswer.slice().sort().join(',');
  }
  function grade(q,answer){
    if(q.questionType==='bases')return Array.isArray(answer)&&answer.length===2&&q.expectedAnswer.includes(pairKey(answer));
    if(q.questionType==='name')return /^\d+$/.test(String(answer).trim())&&q.expectedAnswer.includes(String(Number(answer)));
    return q.expectedAnswer.includes(answer);
  }

  const coords=p=>p.slice(0,2).join(',');
  const path=(points,attrs='')=>'<polyline points="'+points.map(coords).join(' ')+'" fill="none" stroke-linecap="round" stroke-linejoin="round" '+attrs+'/>';
  const outline=(row,project,attrs)=>path([...row,row[0]].map(project),attrs);
  function segments(view,lines,state){
    const marks=[],tags=[],occupied=[];
    const projections=lines.map(line=>line.map(view.project));
    const separation=([x,y],[[a,b],[c,d]])=>{
      const dx=c-a,dy=d-b;
      const t=Math.max(0,Math.min(1,((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy||1)));
      return Math.hypot(x-a-dx*t,y-b-dy*t);
    };
    const strokes=lines.map(([a,b],i)=>{
      const value=letters[i],chosen=state.answer===value,ok=state.q.expectedAnswer.includes(value);
      const [from,to]=projections[i];
      const color=state.checked&&ok?'#a7520e':chosen?(state.checked?'#922b3b':'#6754ae'):'#24425d';
      if(ok){
        const base=state.q.internalGeometry.models[0].rows[0];
        marks.push(view.rightAngle(a,b,a[0]>0?base[0]:base[1]));
      }
      // Reserve distinct on-line labels, including after turning edge-on.
      const candidates=[.68,.32,.85,.16,.52].map(t=>from.map((v,j)=>v+(to[j]-v)*t));
      const distance=p=>Math.min(...projections.map((s,j)=>i===j?Infinity:separation(p,s)+13),
        ...occupied.map(q=>Math.hypot(p[0]-q[0],p[1]-q[1])));
      const [x,y]=candidates.sort((a,b)=>Math.min(35,distance(b))-Math.min(35,distance(a)))[0];
      occupied.push([x,y]);
      tags.push('<g data-segment="'+value+'"><circle cx="'+x+'" cy="'+y+'" r="13" fill="white" stroke="'+color+'" stroke-width="2"/>'+
        '<text x="'+x+'" y="'+(y+6)+'" fill="'+color+'" text-anchor="middle">'+value+'</text></g>');
      return '<g data-segment="'+value+'">'+path([from,to],'stroke="transparent" stroke-width="25"')+
        path([from,to],'stroke="white" stroke-width="7"')+path([from,to],'stroke="'+color+'" stroke-width="'+(chosen?5:3)+'"')+'</g>';
    });
    return strokes.join('')+marks.join('')+tags.join('');
  }
  function drawSolid(view,g,i,state){
    const {q,answer,checked}=state,type=q.questionType;
    const {t,labels}=q.givenMeasurements;
    const selected=type==='bases'?answer.map(l=>labels.indexOf(l)):[];
    const endMarks='stroke="#076b64" stroke-width="3" stroke-dasharray="9 4" pointer-events="none"';
    const sideMarks='stroke="#6754ae" stroke-width="4" pointer-events="none"';
    const cutting=['section','wrongClaim'].includes(type);
    const finding=type==='bases',showBase=['classification','heightLine','prism','whichPrism'].includes(type)||checked&&type==='name';
    let art=view.draw({selected,labels:finding?labels:null,roles:showBase||cutting,wire:cutting});
    const pr=view.project;
    if(showBase||cutting)art+=outline(g.rows[0],pr,endMarks);
    if(showBase||type==='wrongClaim')art+=outline(g.rows.at(-1),pr,endMarks);
    if(finding&&checked){
      const ids=state.correct?selected:g.bases[0];
      for(const id of ids)art+=outline(g.faces[id],pr,endMarks);
    }
    if(cutting||checked&&['pinched','frustum'].includes(g.kind)){
      art+='<polygon points="'+g.section(t).map(pr).map(coords).join(' ')+'" fill="#ffcd6a" fill-opacity=".64" stroke="#91520f" stroke-width="3"/>';
    }
    if(type==='heightLine')art+=segments(view,q.internalGeometry.lines,state);
    if(type==='classification'){
      const [a,b]=g.rows[0],c=g.rows[1][0];
      art+=path([a,c].map(pr),sideMarks);
      if(!g.s)art+=view.rightAngle(a,c,b);
    }
    if(checked&&['prism','whichPrism','wrongClaim','section'].includes(type)){
      art+=path(g.rows.map(r=>pr(r[0])),sideMarks);
      if(g.rows.length>2){
        const [x,y]=pr(g.rows[1][0]);
        art+='<circle cx="'+x+'" cy="'+y+'" r="5.5" fill="#6754ae" stroke="white" stroke-width="2"/>';
      }
    }
    if(type==='whichPrism'){
      const id=letters[i],good=checked&&q.expectedAnswer.includes(id);
      art+='<text x="16" y="26" fill="#172238">'+id+(good?' ✓':checked&&id===answer?' ×':'')+'</text>';
    }
    return art;
  }

  // Compare in the plane, at equal scale. Recentring removes only the translation.
  function comparison(q,T){
    const g=q.internalGeometry.models[0],t=q.givenMeasurements.t;
    const flat=row=>{
      const mean=j=>row.reduce((sum,p)=>sum+p[j],0)/row.length;
      const cx=mean(0),cz=mean(2);
      return row.map(([x,,z])=>[x-cx,z-cz]);
    };
    const a=flat(g.rows[0]),b=flat(g.section(t)),scale=52/Math.max(...[...a,...b].flat().map(Math.abs));
    return '<div class="pt-comparison">'+[a,b].map((row,i)=>{
      const points=row.map(([x,y])=>[66+x*scale,66-y*scale]);
      return '<div><svg viewBox="0 0 132 132" aria-hidden="true">'+
        '<polygon points="'+points.map(coords).join(' ')+'" stroke="'+(i?'#91520f':'#076b64')+'" stroke-width="2" fill="'+(i?'#ffe2a6':'#b8e3df')+'"/></svg>'+
        (i?T('截面','Section'):T('底面','Base'))+'</div>';
    }).join('')+'</div>';
  }
  function facePlan(g,T){
    const bounds=[0,1].map(i=>g.p.map(v=>v[i]));
    const extent=bounds.map(xs=>Math.max(...xs)-Math.min(...xs));
    const scale=102/Math.max(...extent);
    const p=g.p.map(v=>v.map((x,i)=>66+(x-Math.min(...bounds[i])-extent[i]/2)*scale));
    const marks=!g.regular?'':p.map(([x,y],i)=>{
      const [x1,y1]=p[(i+1)%p.length],[x0,y0]=p[(i+p.length-1)%p.length];
      const dx=x1-x,dy=y1-y,length=Math.hypot(dx,dy);
      const tick=k=>[x+dx/2+k*dy/length,y+dy/2-k*dx/length];
      const start=[x+11*(x0-x)/length,y+11*(y0-y)/length],end=[x+11*dx/length,y+11*dy/length];
      return path([tick(-5),tick(5)],'stroke="#076b64" stroke-width="2"')+
        '<path d="M'+coords(start)+'A11 11 0 0 0 '+coords(end)+'" fill="none" stroke="#076b64" stroke-width="1.8"/>';
    }).join('');
    return '<svg class="pt-plan" viewBox="0 0 132 132" aria-label="'+T('底面正視圖','Base seen face on')+'">'+
      '<polygon points="'+p.map(coords).join(' ')+'" fill="#b8e3df" stroke="#076b64" stroke-width="2"/>'+marks+'</svg>';
  }
  function evidence(q,T){
    const {shape,regular,upright}=q.givenMeasurements;
    if(q.questionType==='section')return T('兩圖比例相同。','Both outlines use the same scale.')+comparison(q,T);
    if(q.questionType==='heightLine')return T('兩圈虛線標示底面。直角記號表示線段垂直於底面。','Dashed outlines mark the bases. A right-angle mark indicates a perpendicular to the base plane.');
    if(q.questionType==='classification'){
      const base=regular?T('底面各邊等長，各內角相等。','All sides of the base have equal length. Its interior angles are equal too.'):
        shape==='rectangle'?T('底面是長、闊不等的長方形。','The base is a rectangle with unequal length and width.'):
          T('底面至少有兩條邊長度不同。','At least two base edges differ in length.');
      return '<div class="pt-evidence">'+facePlan(q.internalGeometry.models[0],T)+'<span>'+base+' '+
        (upright?T('側棱垂直於標示的底面。','The lateral edges are perpendicular to the marked base.'):
        T('側棱不垂直於標示的底面。','The lateral edges are not perpendicular to the marked base.'))+'</span></div>';
    }
    return '';
  }
  function feedback(state,T){
    const {q,answer,correct}=state,{labels,kind,upright,regular}=q.givenMeasurements;
    const {models,solids}=q.internalGeometry,g=models[0],id=q.expectedAnswer[0];
    const reason=k=>T(...reasons[k]);
    switch(q.questionType){
      case 'prism':return T(...descriptions[id])+' · '+reason(kind);
      case 'name':return T(...names[g.n])+' · '+T('沿虛線只數一個底面，共有 '+g.n+' 條邊。','Count only one dashed base. It has '+g.n+' edges.');
      case 'bases':{
        const ids=answer.map(v=>labels.indexOf(v)),check=P.checkBases(g,...ids);
        const failure=correct?'':!check.parallel?T('所選兩個面不在相異的平行平面上。','The chosen faces do not lie in distinct parallel planes.'):
          !check.congruent?T('這兩面不全等。','These faces are not congruent.'):
          !check.translation?T('只靠平移不能使兩面重合。','Translation alone cannot match these faces.'):
          T('其餘面沒有逐一連接對應邊。','The remaining faces do not join all matching edges.');
        return failure+' '+(correct?answer.join(' + '):id.replace('+',' + '))+' · '+reason('prism')+
          (g.bases.length>1?' '+T('試轉動立體，找另外兩組可作底面的面。','Turn the solid and look for two other possible pairs.'):'');
      }
      case 'heightLine':return q.expectedAnswer.join(' / ')+' · '+(upright?
        T('兩條側棱都垂直於底面，任選一條即可。斜跨側面的線不是柱高。','Both lateral edges shown are perpendicular to the bases. Either works. The diagonal is not a height.'):
        T('只有標有直角的線段垂直連接兩個底面。側棱斜了，不能用它量柱高。','Only the marked perpendicular measures the distance between the bases. A sloping lateral edge does not.'));
      case 'section':return T(...descriptions[id])+' · '+(kind==='bend'?T('這一刀與底面全等，但追蹤頂點可見途中轉向。','This cut matches the base, yet the vertex path bends.'):
        kind==='prism'?T('平行切出的圖形可平移至與底面重合。','Translate this parallel section onto the base. It fits exactly.'):
        T('對照兩個原比例輪廓。截面形狀相同，邊長卻較短。','Compare the outlines at equal scale. The section has the same shape but shorter sides.'));
      case 'whichPrism':return (correct?'':answer+' · '+reason(solids[letters.indexOf(answer)])+' ')+id+' · '+reason('prism');
      case 'classification':return T(...descriptions[id])+' · '+(!upright?
        T('側棱不垂直於底面，即使底面是正多邊形，也不能稱為正稜柱。','The lateral edges are not perpendicular. Even a regular base cannot make this a regular prism.'):
        regular?T('底面是正多邊形，側棱又垂直於底面，兩個條件都成立。','The base is regular and the lateral edges are perpendicular to it. Both conditions hold.'):
        T('柱是直的，但底面並非各邊等長，欠缺正多邊形底面的條件。','The prism is right, but the unequal sides rule out a regular polygon base.'));
      case 'wrongClaim':return T('錯誤說法','False claim')+' · '+T(...descriptions[id])+' '+reason(kind);
    }
  }

  const session={score:0,tried:0};
  function mount(host,lang){
    const T=(zh,en)=>root.ChapterFive.text(lang,zh,en),s=session;
    const pool=level=>Object.keys(types).filter(key=>types[key][0]===level);
    function next(type){
      Object.assign(s,{q:make(type),answer:type==='bases'?[]:'',checked:false,correct:false});
      s.camera={...s.q.camera};
    }
    if(!s.q)next('prism');
    function ready(){
      if(s.checked)return false;
      if(s.q.questionType==='bases')return s.answer.length===2;
      if(s.q.questionType==='name')return /^\d+$/.test(s.answer.trim());
      return !!s.answer;
    }
    function draw(){
      const {models}=s.q.internalGeometry,small=models.length>1;
      const frame=root.PrismScene.frame(models,s.camera,small?270:440,small?235:318);
      host.querySelectorAll('[data-pt-solid]').forEach((svg,i)=>{
        const g=models[i];
        svg.innerHTML=drawSolid(frame.view(g),g,i,s);
        svg.classList.toggle('pt-chosen',small&&s.answer===letters[i]);
      });
    }
    function render(focus=''){
      const {level,questionType:type,choices,diagramLabels,internalGeometry:{models}}=s.q;
      const large=type==='whichPrism',disabled=s.checked?' disabled':'';
      const trial=type==='name'?'<label>'+T('底面邊數','Edges of one base')+
        ' <input type="number" inputmode="numeric" min="1" data-assess-answer'+disabled+'></label>':
        type==='bases'?diagramLabels.slice().sort((a,b)=>+a.slice(1)-(+b.slice(1))).map(label=>{
          const i=diagramLabels.indexOf(label);
          return '<button data-assess-face="'+i+'" aria-pressed="'+s.answer.includes(label)+'"'+disabled+'>'+label+'</button>';
        }).join(''):
        choices.map(key=>'<button data-assess-option="'+key+'" aria-pressed="'+(s.answer===key)+'"'+disabled+'>'+
          (descriptions[key]?T(...descriptions[key]):key)+'</button>').join('');
      const levels=['foundation','application','challenge'].map((key,i)=>
        '<button data-assess-level="'+key+'" aria-pressed="'+(key===level)+'">'+
          T(['基礎','應用','挑戰'][i],['Foundation','Application','Challenge'][i])+'</button>').join('');
      const select=pool(level).map(key=>'<option value="'+key+'" '+(key===type?'selected':'')+'>'+T(...types[key].slice(2))+'</option>').join('');
      const entry=type==='bases'?T('已選','Selected')+' '+s.answer.length+' / 2':'';
      const explanation=s.checked?'<output class="'+(s.correct?'good':'wrong')+'" aria-live="polite"><strong>'+
        (s.correct?T('正確','Correct'):T('再看圖中的證據','Check the evidence'))+'</strong><br>'+feedback(s,T)+'</output>':'';
      const givens=evidence(s.q,T);
      host.innerHTML='<div class="pt-practice">'+
        '<div class="controls pt-menu">'+levels+'<select data-assess-type aria-label="'+T('題型','Task')+'">'+select+'</select>'+
        '<span data-pt-score>'+T('得分','Score')+' '+s.score+' / '+s.tried+'</span></div>'+
        '<h3>'+T(...prompts[type])+'</h3>'+
        '<div class="pt-work'+(large?' pt-trio':'')+'"><div class="pt-model">'+
        '<div class="pt-stage">'+models.map((_,i)=>'<svg data-pt-solid="'+i+'" tabindex="0" viewBox="0 0 '+(large?'270 235':'440 318')+
          '" aria-label="'+T('拖動或用方向鍵轉動立體','Drag or use arrow keys to rotate')+(large?' '+letters[i]:'')+'"></svg>').join('')+'</div>'+
        '<div class="controls pt-rotate"><button data-assess-rotate>'+T('轉動','Rotate')+'</button>'+
        '<button data-pt-lay>'+T('轉向 90°','Roll 90°')+'</button><button data-pt-reset>'+T('重設視角','Reset view')+'</button></div></div>'+
        '<div class="pt-task">'+(givens?'<div class="pt-facts">'+givens+'</div>':'')+
        '<div class="controls pt-response">'+trial+'</div><div class="controls pt-submit"><button class="primary" data-assess-check'+
          (ready()?'':' disabled')+'>'+T('提交','Submit')+'</button>'+
          '<button data-assess-next>'+T('下一題','Next question')+'</button><span>'+entry+'</span></div>'+explanation+'</div></div></div>';
      const input=host.querySelector('[data-assess-answer]');
      if(input)input.value=s.answer;
      draw();
      if(focus)host.querySelector(focus)?.focus({preventScroll:true});
    }
    function chooseFace(index){
      const label=s.q.diagramLabels[index];
      if(!label)return;
      if(s.answer.includes(label))s.answer=s.answer.filter(v=>v!==label);
      else s.answer=[...s.answer.slice(-1),label];
    }
    function rotate(dx,dy){
      const c=Math.cos(s.camera.roll),v=Math.sin(s.camera.roll);
      s.camera.yaw+=dx*c-dy*v;
      s.camera.pitch=Math.max(-1.55,Math.min(1.55,s.camera.pitch+dx*v+dy*c));
      draw();
    }
    let drag;
    host.onpointerdown=e=>{
      const svg=e.target.closest('[data-pt-solid]');
      if(!svg||e.button!==0||drag)return;
      e.stopPropagation();
      drag={id:e.pointerId,svg,x:e.clientX,y:e.clientY,camera:{...s.camera},moved:false,
        face:e.target.closest('[data-face]')?.dataset.face??e.target.closest('[data-face-label]')?.dataset.faceLabel,
        segment:e.target.closest('[data-segment]')?.dataset.segment};
      svg.setPointerCapture(e.pointerId);
    };
    host.onpointermove=e=>{
      if(!drag||e.pointerId!==drag.id)return;
      const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
      if(!drag.moved&&Math.hypot(dx,dy)<5)return;
      drag.moved=true;
      s.camera={...drag.camera};
      rotate(dx*.012,dy*.012);
    };
    host.onpointercancel=host.onlostpointercapture=e=>{
      if(!drag||e.pointerId!==drag.id)return;
      s.camera=drag.camera;drag=null;draw();
    };
    host.onpointerup=e=>{
      if(!drag||e.pointerId!==drag.id)return;
      const {face,segment,moved,svg}=drag;
      drag=null;
      if(moved||s.checked)return;
      const type=s.q.questionType;
      if(type==='bases'&&face!==undefined)chooseFace(+face);
      else if(type==='heightLine'&&segment)s.answer=segment;
      else if(type==='whichPrism')s.answer=letters[+svg.dataset.ptSolid];
      else return;
      render('[data-pt-solid="'+svg.dataset.ptSolid+'"]');
    };
    host.onkeydown=e=>{
      const svg=e.target.closest('[data-pt-solid]');
      if(!svg)return;
      if(e.key==='Home'){s.camera={...s.q.camera};draw();}
      else if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].includes(e.key)){
        rotate(e.key==='ArrowLeft'?-.22:e.key==='ArrowRight'?.22:0,e.key==='ArrowUp'?-.22:e.key==='ArrowDown'?.22:0);
      }else if(!s.checked&&s.q.questionType==='whichPrism'&&['Enter',' '].includes(e.key)){
        s.answer=letters[+svg.dataset.ptSolid];render('[data-pt-solid="'+svg.dataset.ptSolid+'"]');
      }else return;
      e.preventDefault();e.stopPropagation();
    };
    host.oninput=e=>{
      if(!s.checked&&e.target.matches('[data-assess-answer]')){
        s.answer=e.target.value;
        host.querySelector('[data-assess-check]').disabled=!ready();
      }
    };
    host.onchange=e=>{
      if(!e.target.matches('[data-assess-type]'))return;
      e.stopPropagation();
      next(e.target.value);render('[data-assess-type]');
    };
    host.onclick=e=>{
      const button=e.target.closest('button');
      if(!button)return;
      e.stopPropagation();
      const d=button.dataset;
      if('assessRotate' in d){s.camera.yaw+=Math.PI/4;draw();return;}
      if('ptLay' in d){s.camera.roll+=Math.PI/2;draw();return;}
      if('ptReset' in d){s.camera={...s.q.camera};draw();return;}
      if(d.assessLevel){
        if(d.assessLevel===s.q.level)return;
        next(pool(d.assessLevel)[0]);
      }else if('assessNext' in d)next(s.q.questionType);
      else if('assessOption' in d&&!s.checked)s.answer=d.assessOption;
      else if('assessFace' in d&&!s.checked)chooseFace(+d.assessFace);
      else if('assessCheck' in d&&ready()){
        s.checked=true;s.correct=grade(s.q,s.answer);s.tried++;
        if(s.correct)s.score++;
        render('[data-assess-next]');return;
      }else return;
      const key=button.getAttributeNames().find(x=>x.startsWith('data-'));
      render('['+key+'="'+button.getAttribute(key)+'"]');
    };
    render();
  }
  root.PrismTransfer={make,grade,mathematics,pedagogy,types,mount};
})(typeof window==='undefined'?globalThis:window);
