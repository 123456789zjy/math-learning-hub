(() => {
  const Q=ChapterAssessment,R=GeometryRenderer,C=ChapterFive,P=PrismMath,A=PolygonMath;
  const sessions=new Map();
  const fmt=n=>String(+n.toFixed(2));
  const prompts={
    identify:['這個圖形是多邊形嗎？','Is this figure a polygon?'],
    regular:['這個四邊形是正多邊形嗎？','Is this quadrilateral a regular polygon?'],
    triangle:['求三角形面積。','Find the area of the triangle.'],
    trapezium:['求梯形面積。','Find the area of the trapezium.'],
    shaded:['求陰影部分的面積。','Find the shaded area.'],
    inverseArea:['已知三角形面積，求垂直高 x。','Use the given triangle area to find altitude x.'],
    prism:['這個立體是稜柱嗎？','Is this solid a prism?'],
    name:['按底面邊數命名。請輸入一個底面的邊數。','Count the edges of one base to name the prism. Enter the edge count.'],
    bases:['點選兩個三角底面。','Select the two triangular bases.'],
    heightLine:['哪條線段表示稜柱的垂直高度？','Which segment represents perpendicular prism height?'],
    section:['橙色截面與底面平行。截面與底面全等嗎？','The highlighted section is parallel to the bases. Is it congruent to the base?'],
    classification:['選擇最精確的分類。','Choose the most specific classification.'],
    cubes:['每個單位立方體的體積為 1 cm³。求長方體體積。','Each unit cube has volume 1 cm³. Find the volume of the cuboid.'],
    triangleVolume:['求三角柱的體積。','Find the volume of the triangular prism.'],
    trapeziumVolume:['求梯形柱的體積。','Find the volume of the trapezoidal prism.'],
    inverseVolume:['已知底面積和體積，求柱高 x。','Use the given base area and volume to find prism height x.'],
    transfer:['把下圖長方體容器內的液體全部倒入另一個直柱容器。求新液深。','All liquid in the illustrated cuboid is poured into a second straight-sided container. Find the new liquid depth.'],
    perimeter:['求三角形底面的周界。','Find the perimeter of the triangular base.'],
    side:['求標明闊度及高度的側面面積。','Find the area of the side with both dimensions marked.'],
    surface:['求直稜柱的總表面面積。','Find the total surface area of the right prism.'],
    inverseSurface:['已知總表面面積，求柱高 x。','Use the given total surface area to find prism height x.'],
    open:['省去一個三角底面的盒子，需要多少材料面積？','Find the area of material for a box with one triangular end removed.'],
    composite:['缺角沿整個柱高切去。求剩下立體的總表面面積。','The corner cut runs through the full prism height. Find the remaining solid’s total surface area.'],
    cost:['求製作這批開口盒子的材料費。每個盒子均省去上方三角底面。','Find the total material cost. Each box has its upper triangular end removed.'],
    compare:['兩個長方體體積相同。求 B 的總表面面積減 A 的總表面面積。','The cuboids have equal volumes. Find the total surface area of B minus that of A.']
  };
  const qualitative={identify:['yes','no'],regular:['yes','no'],prism:['yes','no'],section:['yes','no'],classification:['regular','right','oblique'],heightLine:['perpendicular','edge']};
  const labels={yes:['是','Yes'],no:['否','No'],regular:['正稜柱','Regular prism'],right:['非正的直稜柱','Right, non-regular prism'],oblique:['斜稜柱','Oblique prism'],perpendicular:['紅色虛線 h','Red dashed h'],edge:['藍色側棱','Blue lateral edge']};
  const units={triangle:'cm²',trapezium:'cm²',shaded:'cm²',inverseArea:'cm',cubes:'cm³',triangleVolume:'cm³',trapeziumVolume:'cm³',inverseVolume:'cm',transfer:'cm',perimeter:'cm',side:'cm²',surface:'cm²',inverseSurface:'cm',open:'cm²',composite:'cm²',cost:'$',compare:'cm²'};
  function svg(body,caption=''){
    return '<figure style="margin:0"><svg viewBox="0 0 480 320" role="img" aria-label="'+caption+'">'+body+'</svg></figure>';
  }
  const poly=(points,attributes)=>'<polygon points="'+points.map(v=>v.slice(0,2).join(',')).join(' ')+'" '+attributes+'/>';
  const label=([x,y],s)=>'<text class="math-label" x="' +x+'" y="'+y+'" text-anchor="middle" font-size="17" fill="#173042">'+s.replace(/^([a-z])(?= |$)/,'<tspan class="math-variable">$1</tspan>')+'</text>';
  const line=(a,b,attrs='',color='#244259')=>'<line x1="'+a[0]+'" y1="'+a[1]+'" x2="'+b[0]+'" y2="'+b[1]+'" stroke="'+color+'" stroke-width="2" '+attrs+'/>';
  function plane(q){
    const type=q.questionType,m=q.givenMeasurements,p=q.internalGeometry.polygon;
    const extent=Math.max(...p.flat(),6),scale=Math.min(320/extent,210/extent);
    const pr=([x,y])=>[78+x*scale,255-y*scale];
    const region=type==='shaded'||type==='composite';
    const outlined=region?poly(A.rect(0,0,m.b,m.d).map(pr),'fill="none" stroke="#52637a" stroke-dasharray="5 4"'):'';
    let art=outlined+(type==='identify'&&!m.closed?'<polyline points="'+p.map(pr).map(v=>v.join(',')).join(' ')+'" fill="none" stroke="#244259" stroke-width="3"/>':poly(p.map(pr),'fill="#a8dcd3" stroke="#244259" stroke-width="2"'));
    function edge(a,b,text){
      const [x,y]=pr(a),[u,v]=pr(b),len=Math.hypot(u-x,v-y)||1;
      art+=label([(x+u)/2-20*(v-y)/len,(y+v)/2+20*(u-x)/len+5],text);
    }
    if(m.edges)p.forEach((v,i)=>{
      // Dimension the two short cuts on the extension of the full rectangle.
      // Offsetting both labels into the notch puts them on top of one another.
      if(type==='composite'&&(i===2||i===3)){
        const [x,y]=pr([m.b,m.d]);
        const a=i===2?[x-m.cutW*scale/2,y]:[x,y+m.cutH*scale/2];
        const b=i===2?[a[0],y-24]:[x+38,a[1]];
        art+=line(a,b,'stroke-dasharray="3 3"','#5f7586')+label([b[0],b[1]+5],fmt(m.edges[i])+' cm');
      }else edge(v,p[(i+1)%p.length],fmt(m.edges[i])+' cm');
    });
    else if(m.b)edge([0,0],[m.b,0],m.b+' cm');
    if(m.a)edge([1+m.a,m.d],[1,m.d],m.a+' cm');
    if(type==='shaded'||type==='regular'||type==='cubes'||type==='transfer'){
      const d=q.internalGeometry.measurements.d;
      // For a cutout the upper segment is shorter. The full width is already
      // printed on the unbroken bottom edge.
      if(type!=='regular'&&type!=='shaded')edge([m.b,d],[0,d],m.b+' cm');
      if(type==='regular'){
        const inset=11/scale;
        for(const [x,y] of p){
          const dx=x?-inset:inset,dy=y?-inset:inset;
          art+='<polyline data-corner-mark points="'+[[x+dx,y],[x+dx,y+dy],[x,y+dy]].map(pr).map(v=>v.join(',')).join(' ')+'" fill="none" stroke="#6851bc" stroke-width="2"/>';
        }
      }
      edge([0,d],[0,0],d+' cm');
      if(type==='shaded'){
        edge([m.b,m.d],[m.b-m.cutW,m.d],m.cutW+' cm');
        edge([m.b,m.d-m.cutH],[m.b,m.d],m.cutH+' cm');
      }
    }
    if(['triangle','trapezium','triangleVolume','trapeziumVolume','inverseArea','surface','inverseSurface','open','cost','perimeter'].includes(type)){
      const d=q.internalGeometry.measurements.d,x=m.a?1:0;
      if(m.a||type==='inverseArea')art+=line(pr([x,0]),pr([x,d]),'stroke-dasharray="5 4"');
      if(!m.edges)edge([x,d],[x,0],type==='inverseArea'?'x cm':m.d+' cm');
      art+='<polyline points="'+[[x,.4],[x+.4,.4],[x+.4,0]].map(pr).map(v=>v.join(',')).join(' ')+'" fill="none" stroke="#244259" stroke-width="2"/>';
    }
    return svg(art);
  }
  function solid(q,camera,model=q.internalGeometry.model,tag='',active=new Set(),fit=null){
    const type=q.questionType,m=q.givenMeasurements,open=['open','cost'].includes(type);
    const points=model.faces.flat();
    const center=[0,1,2].map(i=>(Math.min(...points.map(v=>v[i]))+Math.max(...points.map(v=>v[i])))/2);
    const shift=p=>p.map((v,i)=>v-center[i]);
    const rotated=points.map(p=>R.rotate(shift(p),camera));
    const scale=fit||Math.min(190/Math.max(1,...rotated.map(p=>Math.abs(p[0]))),115/Math.max(1,...rotated.map(p=>Math.abs(p[1]))));
    const pr=p=>R.project(shift(p),camera,240,160,scale);
    const ordered=model.faces.map((p,i)=>({p,i,z:R.depth(p.map(shift),camera),front:R.facesViewer(p.map(shift),camera)})).sort((a,b)=>b.z-a.z);
    let art=ordered.filter(v=>open?v.i!==1:v.front).map(({p,i,front})=>poly(p.map(pr),'data-face="'+i+'" fill="'+(active.has(i)?'#f1be67':i<2?'#77c9be':front?'#b9d5ee':'#e5eef3')+'" stroke="#244259" stroke-width="2"')).join('');
    if(type==='section')art+=poly(model.section(.6).map(pr),'fill="#f5cc89" fill-opacity=".86" stroke="#a7520e" stroke-dasharray="6 4" stroke-width="2"');
    if(open)art+=poly(model.rows[1].map(pr),'fill="none" stroke="#a7520e" stroke-dasharray="6 4" stroke-width="3"')+label(pr(model.rows[1].reduce((v,p)=>v.map((n,i)=>n+p[i]/model.n),[0,0,0])),'✕');
    if(m.h||type==='inverseSurface'||type==='inverseVolume'||type==='heightLine'){
      const [foot,alongBase]=model.rows[0],[x,,z]=foot,head=[x,model.h,z],a=pr(foot),b=pr(head);
      if(type==='heightLine'){
        const translated=pr(model.rows[1][0]);
        art+=line(b,translated,'stroke-dasharray="6 4" opacity=".55"','#a82d48')+line(a,translated,'','#326d96');
      }
      art+=line(a,b,'stroke-dasharray="6 4"','#a82d48')+
        R.rightAngle(shift(foot),shift(head),shift(alongBase),camera,240,160,scale,.65,'#a82d48')+
        label([(a[0]+b[0])/2-25,(a[1]+b[1])/2],type==='heightLine'?'h':type.startsWith('inverse')?'x cm':model.h+' cm');
    }
    if(type==='side'){const a=pr(model.rows[0][0]),b=pr(model.rows[0][1]);art+=line(a,b)+label([(a[0]+b[0])/2,(a[1]+b[1])/2+24],m.b+' cm');}
    return svg(art+label([35,30],tag));
  }
  function diagram(q,lang,camera={...R.isometric},faces=new Set()){
    const T=(z,e)=>C.text(lang,z,e);
    const type=q.questionType,m=q.givenMeasurements;
    const planeOnly=['identify','regular','triangle','trapezium','shaded','inverseArea','perimeter'].includes(type);
    const needsPlan=['cubes','triangleVolume','trapeziumVolume','surface','inverseSurface','open','cost','composite','transfer'].includes(type);
    let images=planeOnly?plane(q):solid(q,camera,q.internalGeometry.model,'',faces)+(needsPlan?plane(q):'');
    if(type==='compare'){
      const first=q.internalGeometry.model,second=P.geometry(A.rect(0,0,2*m.b,m.d),m.h/2);
      images=solid(q,camera,first,'A',faces,8)+solid(q,camera,second,'B',faces,8);
    }
    let facts='';
    if(type==='inverseArea')facts=T('面積','Area')+' = '+m.area+' cm²';
    if(type==='inverseVolume')facts='B = '+m.area+' cm² · V = '+m.volume+' cm³';
    if(type==='inverseSurface')facts=T('總表面面積','Total surface area')+' = '+m.total+' cm²';
    if(type==='transfer')facts=T('接收容器底面積','Receiving base area')+' = '+m.receiver+' cm²';
    if(type==='cost')facts=T('盒子數量','Number of boxes')+' = '+m.copies+' · $'+m.rate+' / cm² · '+T('橙色虛線為開口','Dashed outline marks the opening');
    if(type==='open')facts=T('橙色虛線為開口','Dashed outline marks the opening');
    if(type==='compare')facts='A: '+m.b+' × '+m.d+' × '+m.h+' cm · B: '+2*m.b+' × '+m.d+' × '+m.h/2+' cm';
    if(type==='composite')facts=T('原長方形','Original rectangle')+' '+m.b+' × '+m.d+' cm · '+T('缺角','Cutout')+' '+m.cutW+' × '+m.cutH+' cm';
    if(type==='regular')facts=T('四個內角都是直角。','All four interior angles are right angles.');
    return {images,facts};
  }
  function mount(host,section,lang){
    if(section===2&&window.PrismTransfer)return window.PrismTransfer.mount(host,lang);
    const T=(z,e)=>C.text(lang,z,e);
    if(!sessions.has(section))sessions.set(section,{level:'foundation',q:null,index:0,score:0,answer:'',checked:false,camera:{...R.isometric},faces:new Set()});
    const state=sessions.get(section);
    const pool=()=>Object.entries(Q.methods).filter(([,rule])=>section===0?review.includes(rule[2]):rule[0]===section&&rule[1]===state.level).map(([type])=>type);
    function next(){
      const list=section===0?reviewTypes:pool();
      const type=section===0?list[state.index%list.length]:list[Math.floor(Math.random()*list.length)];
      state.q=Q.make(type);state.answer='';state.checked=false;state.faces.clear();state.camera={...R.isometric};
    }
    if(!state.q)next();
    function render(){
      const q=state.q,type=q.questionType;
      const planeOnly=['identify','regular','triangle','trapezium','shaded','inverseArea','perimeter'].includes(type);
      const {images,facts}=diagram(q,lang,state.camera,state.faces);
      const buttons=qualitative[type]?.map(key=>'<button data-assess-option="'+key+'" aria-pressed="'+(state.answer===key)+'">'+T(...labels[key])+'</button>').join('');
      const entry=type==='bases'?'<button data-assess-face="0" aria-pressed="'+state.faces.has(0)+'">B₁</button><button data-assess-face="1" aria-pressed="'+state.faces.has(1)+'">B₂</button><button data-assess-face="2" aria-pressed="'+state.faces.has(2)+'">S₁</button>':buttons||'<label>'+T('答案','Answer')+' <input aria-label="'+T('答案','Answer')+'" data-assess-answer type="number" step="any"> '+(units[type]||'')+'</label>';
      const level=section===0?T('題目','Question')+' '+(state.index%reviewTypes.length+1)+' / '+reviewTypes.length:['foundation','application','challenge'].map((key,i)=>'<button data-assess-level="'+key+'" aria-pressed="'+(state.level===key)+'">'+[T('基礎','Foundation'),T('應用','Application'),T('挑戰','Challenge')][i]+'</button>').join('');
      host.innerHTML='<div class="controls">'+level+' · '+T('得分','Score')+' '+state.score+'</div><h3>'+T(...prompts[type])+'</h3><div class="assessment-views">'+images+'</div><p>'+facts+'</p>'+(!planeOnly?'<button data-assess-rotate>'+T('旋轉立體','Rotate solid')+'</button>':'')+'<div class="controls">'+entry+'<button data-assess-check '+(state.checked?'disabled':'')+'>'+T('提交','Submit')+'</button><button data-assess-next>'+T('下一題','Next question')+'</button></div><output aria-live="polite">'+(state.checked?(state.correct?T('正確。','Correct.'):T('請核對所求量與題圖標示。','Check the requested quantity against the diagram.'))+'<ol>'+q.solutionSteps.map(pair=>'<li>'+T(...pair)+'</li>').join('')+'</ol>':'')+'</output>';
      const input=host.querySelector('[data-assess-answer]');if(input)input.value=state.answer;
    }
    host.oninput=e=>{if(e.target.hasAttribute('data-assess-answer'))state.answer=e.target.value;};
    host.onclick=e=>{
      const b=e.target.closest('button,[data-face]');if(!b)return;
      e.stopPropagation();
      if('assessLevel'in b.dataset){state.level=b.dataset.assessLevel;next();}
      else if('assessNext'in b.dataset){state.index++;next();}
      else if('assessRotate'in b.dataset)state.camera.yaw+=Math.PI/4;
      else if('assessOption'in b.dataset&&!state.checked)state.answer=b.dataset.assessOption;
      else if(typeBases()&&!state.checked&&(b.dataset.face!==undefined||b.dataset.assessFace!==undefined)){
        const id=+(b.dataset.face??b.dataset.assessFace);
        if(state.faces.has(id))state.faces.delete(id);else state.faces.add(id);
        state.answer=[...state.faces].sort().join()==='0,1'?'B1+B2':'other';
      }else if('assessCheck'in b.dataset&&!state.checked&&String(state.answer).trim()){
        state.correct=Q.grade(state.q,state.answer);
        state.checked=true;if(state.correct)state.score++;
      }else return;
      render();
    };
    function typeBases(){return state.q.questionType==='bases';}
    render();
  }
  const reviewTypes=['shaded','prism','perimeter','trapeziumVolume','surface','compare','cost','composite','inverseSurface','transfer'];
  const review=reviewTypes.map(type=>Q.methods[type][2]);
  window.ChapterAssessmentUI={mount,diagram,prompts,qualitative,labels,units};
})();
