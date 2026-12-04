(() => {
  const M=PolygonMath, lab=document.querySelector('#lab');
  const state={lang:ChapterFive.read(),tab:0,shape:'rectangle',error:'slant',example:'regular',n:5,angle:65,b:8,h:4,a:5,s:2,t:0,cutEnd:null,kind:'L',level:'foundation',zoom:1};
  const presentation=Array.from({length:5},()=>({guides:false,result:false,labels:false,completion:false,guess:null}));
  const display=()=>presentation[state.tab];
  let points,selected=null,parts=null,addedRegions=new Set(),result='',drag=null,timer=null,q=M.question(state.level);
  const T=(z,e)=>state.lang==='zh'?z:state.lang==='en'?e:z+' / '+e;
  const f=n=>String(+n.toFixed(3));
  const tabs=()=>[T('多邊形','Polygons'),T('公式推導','Discover formulas'),T('切割','Dissect'),T('填補','Complete'),T('錯誤實驗','Test a misconception'),T('獨立練習','Practice')];
  const names=()=>({rectangle:T('長方形','Rectangle'),square:T('正方形','Square'),triangle:T('三角形','Triangle'),parallelogram:T('平行四邊形','Parallelogram'),trapezium:T('梯形','Trapezium'),compare:T('並列比較','Compare'),L:'L',T:'T',roof:T('屋形','House')});
  const diagnosticShapes={slant:'parallelogram',half:'triangle',one:'trapezium',perimeter:'parallelogram',shear:'parallelogram'};
  const errors=()=>({slant:T('用斜邊','Use sloping side'),half:T('漏乘一半','Omit half'),one:T('漏一條平行邊','Omit a parallel side'),add:T('把補上的面積相加','Add the cutout'),perimeter:T('混淆周界','Use perimeter'),shear:T('傾斜必改面積','Shear must change area')});
  const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
  const regular=()=>Array.from({length:state.n},(_,i)=>[5+4*Math.sin(i*2*Math.PI/state.n),5+4*Math.cos(i*2*Math.PI/state.n)]);
  function resetPolygon(){points=regular();if(state.example==='concave')points[1]=[5,5];if(state.example==='crossed'&&points.length>3)[points[1],points[2]]=[points[2],points[1]];}
  resetPolygon();
  const polygon=(p,color='#a9dcd2',attrs='')=>'<polygon points="'+p.map(v=>v.join(',')).join(' ')+'" fill="'+color+'" stroke="#173042" stroke-width=".065" '+attrs+'/>';
  const line=(a,b,color='#173042',dash='')=>'<line x1="'+a[0]+'" y1="'+a[1]+'" x2="'+b[0]+'" y2="'+b[1]+'" stroke="'+color+'" stroke-width=".075" '+dash+'/>';
  const text=(p,s)=>'<text x="'+p[0]+'" y="'+p[1]+'" font-size=".43" text-anchor="middle">'+s+'</text>';
  const button=(id,label)=>'<button data-do="'+id+'">'+label+'</button>';
  const disclose=(key,id,labels)=>{
    const active=display()[key];
    return '<button data-do="'+id+'" aria-pressed="'+active+'">'+labels[active?1:0]+'</button>';
  };
  const select=(key,entries,label=key)=>'<select data-key="'+key+'" aria-label="'+label+'">'+Object.entries(entries).map(([v,n])=>'<option value="'+v+'" '+(state[key]==v?'selected':'')+'>'+n+'</option>').join('')+'</select>';
  const field=(key,label,min,max,step=1)=>'<label>'+label+' <input data-key="'+key+'" type="number" min="'+min+'" max="'+max+'" step="'+step+'" value="'+state[key]+'"></label>';
  const actions=()=>button('zoomOut','−')+button('zoomIn','＋')+button('resetView',T('重設比例','Reset zoom'));
  const dimensionFields=()=>field('b','b',2,10,.5)+field('h','h',1,8,.5);
  const offsetField=()=>field('s',T('水平偏移','Offset'),-4,10,.5);
  function build(){
    document.documentElement.lang=state.lang==='en'?'en':'zh-Hant';
    const body='<nav class="module-tabs" aria-label="'+T('學習活動','Learning activities')+'">'+tabs().map((l,i)=>'<button data-do="tab'+i+'" aria-pressed="'+(state.tab===i)+'">'+l+'</button>').join('')+'</nav><section class="work lab-panel"><div id="controls" class="controls"></div><svg viewBox="-3 -2 22 14" aria-label="'+tabs()[state.tab]+'"></svg><output aria-live="polite"></output><div id="response" class="controls"></div></section>';
    lab.innerHTML=ChapterFive.render(0,state.lang,body,'data-do');
    const controls=lab.querySelector('#controls');
    if(state.tab===0)controls.innerHTML=select('example',Object.fromEntries(['regular','concave','rhombus','open','curve','crossed'].map((type,i)=>[type,T('圖形 ','Figure ')+String.fromCharCode(65+i)])))+field('n',T('頂點數','Vertices'),3,9)+field('angle',T('菱形角度','Rhombus angle'),30,150)+button('predictRegular',T('預測：等邊便一定正多邊形？','Predict: do equal sides guarantee regularity?'));
    if(state.tab===1)controls.innerHTML=select('shape',namesSubset(['rectangle','square','parallelogram','triangle','trapezium','compare']))+
      dimensionFields()+field('a','a',1,10,.5)+offsetField()+button('play',T('播放／暫停','Play / pause'))+
      '<label>'+T('重組','Rearrange')+' <input type="range" data-key="t" min="0" max="1" step=".01" value="'+state.t+'"></label>';
    if(state.tab===4)controls.innerHTML=select('error',errors(),T('選擇迷思','Choose a misconception'))+
      (state.error==='add'?select('kind',namesSubset(['L','T','roof']))+field('b',T('外框闊','Outer width'),4,10,.5)+field('h',T('外框高','Outer height'),3,8,.5):
        dimensionFields()+(state.error==='one'?field('a','a',1,10,.5):'')+offsetField());
    if(state.tab===2||state.tab===3)controls.innerHTML=select('kind',namesSubset(['L','T','roof']))+field('b',T('外框闊','Outer width'),4,10)+field('h',T('外框高','Outer height'),3,8)+button('reset',T('清除切線及填補','Clear cut and fill'));
    if(state.tab===5)controls.innerHTML=select('level',{foundation:T('基礎','Foundation'),application:T('應用','Application'),challenge:T('挑戰','Challenge')})+button('next',T('新題','New problem'));
    controls.innerHTML+=actions(); draw();
  }
  function namesSubset(keys){return Object.fromEntries(keys.map(k=>[k,names()[k]]));}
  function altitude(s,h,base){
    const corner=s+(s>base/2?-.27:.27);
    return line([s,0],[s,h],'#6851bc','stroke-dasharray=".16 .12"')+
      (s<0?line([s,0],[0,0]):s>base?line([base,0],[s,0]):'')+
      '<polyline points="'+corner+',0 '+corner+',.27 '+s+',.27" fill="none" stroke="#6851bc" stroke-width=".06"/>'+text([s-.4,h/2],'h');
  }
  function formulaModel(){
    const {b,h,a,s}=state,shape=state.tab===4?diagnosticShapes[state.error]:state.shape;
    const vertices=M.simple(shape,b,h,a,s);
    const model={shape,b,h,a,s,vertices,area:M.area(vertices),perimeter:M.perimeter(vertices),slant:M.distance(vertices[0],vertices.at(-1))};
    if(state.tab===1&&(shape==='triangle'||shape==='trapezium')){
      const center=[(b+s+(shape==='trapezium'?a:0))/2,h/2];
      const reach=Math.max(...vertices.map(vertex=>M.distance(vertex,center)));
      const gap=Math.max(...vertices.map(([x])=>x))-center[0]+reach+.4;
      model.motion={center,reach,gap};
    }
    return model;
  }
  function formula(model){
    const {shape,b,h,a,s,vertices:p,motion}=model,t=state.tab===1?state.t:0;
    if(shape==='compare'){
      return [['rectangle',0,0],['parallelogram',14,0],['triangle',0,10],['trapezium',14,10]].map(([k,x,y])=>{
        const vertices=M.simple(k,b,h,a,Math.min(2,b/2));
        return '<g transform="translate('+x+' '+y+')">'+polygon(vertices)+text([b/2,-.55],names()[k]+(display().result?' '+f(M.area(vertices))+' cm²':''))+'</g>';
      }).join('');
    }
    let art=polygon(p);
    if(shape==='rectangle'||shape==='square'){
      const height=shape==='square'?b:h;
      if(display().guides)for(let i=1;i<b;i++)art+=line([i,0],[i,height],'#558782');
      if(display().guides)for(let i=1;i<height;i++)art+=line([0,i],[b,i],'#558782');
    }else{
      if(display().guides)art+=altitude(s,h,b);
      if(state.tab===1&&shape==='parallelogram'&&canRearrange(model)){
        const attrs=end=>'data-piece="'+end+'" tabindex="0" role="button" style="cursor:grab;touch-action:none" aria-label="'+
          (end==='left'?T('選擇或拖移左切片','Select or slide left piece'):T('選擇或拖移右切片','Select or slide right piece'))+'"';
        if(!state.cutEnd){
          for(const end of ['left','right']){
            const piece=M.shearPartition(b,h,s,end);
            art+=polygon(piece.original,'transparent',attrs(end)+' stroke-opacity="0"');
          }
        }else{
          const piece=M.shearPartition(b,h,s,state.cutEnd,t);
          art=polygon(piece.stationary)+line([piece.cut,0],[piece.cut,h],'#6851bc','stroke-dasharray=".16 .12"');
          if(display().destination&&t<1)art+=polygon(piece.target,'none','stroke-dasharray=".18 .12"');
          art+=polygon(piece.moving,'#f5cc89',attrs(state.cutEnd)+(t>0&&t<1?' fill-opacity=".45"':''));
          const centre=piece.moving.reduce(([x,y],[a,b])=>[x+a/3,y+b/3],[0,0]);
          art+='<g data-piece="'+state.cutEnd+'" aria-hidden="true" style="cursor:grab;touch-action:none">'+
            '<circle cx="'+centre[0]+'" cy="'+centre[1]+'" r=".48" fill="transparent" data-piece="'+state.cutEnd+'"/>'+
            '<circle cx="'+centre[0]+'" cy="'+centre[1]+'" r=".14" fill="#775223" stroke="white" stroke-width=".05" data-piece="'+state.cutEnd+'"/></g>';
          if(display().guides)art+=altitude(piece.cut,h,b);
          if(t===1&&display().guides)art+=text([piece.minX+b/2,h+.5],'b = '+b+' cm');
        }
      }else if(motion&&t>0){
        const {center:[cx,cy],gap}=motion;
        const rotation=Math.PI*Math.min(1,t*2);
        const translation=gap*Math.min(1,2*(1-t));
        art+=polygon(p.map(([x,y])=>[
          cx+translation+(x-cx)*Math.cos(rotation)-(y-cy)*Math.sin(rotation),
          cy+(x-cx)*Math.sin(rotation)+(y-cy)*Math.cos(rotation)
        ]),'#f5cc89');
      }
    }
    return art+text([shape==='parallelogram'&&state.tab===1&&state.cutEnd==='left'&&t===1?s+b/2:b/2,-.55],'b = '+b)+(shape==='trapezium'?text([s+a/2,h+.6],'a = '+a):'');
  }
  function canRearrange({shape,b,s}){
    return shape==='triangle'||shape==='trapezium'||(shape==='parallelogram'&&s>0&&s<=b);
  }
  function fitRearrangement(box,{center:[cx,cy],reach,gap}){
    // Include the full rotation and slide envelope at every animation position.
    const x=Math.min(box[0],cx-reach-1),y=Math.min(box[1],cy-reach-1);
    const right=Math.max(box[0]+box[2],cx+gap+reach+1),top=Math.max(box[1]+box[3],cy+reach+1);
    return [x,y,right-x,top-y];
  }
  function snapPoints(p){return p.flatMap((a,i)=>{const b=p[(i+1)%p.length];return [a,...[.25,.5,.75].map(t=>a.map((x,k)=>x+(b[k]-x)*t))];});}
  function draw(){
    const svg=lab.querySelector('.work > svg'),out=lab.querySelector('.work > output'),response=lab.querySelector('#response');
    for(const el of [svg,out,lab.querySelector('#controls')])el.hidden=state.tab===5;
    if(state.tab===5){ChapterAssessmentUI.mount(response,1,state.lang);return;}
    const focusedAction=response.contains(document.activeElement)?document.activeElement.dataset.do:null;
    let art='',message='',box=[-6,-9,42,26];response.innerHTML='';
    if(state.tab===0){
      const rhombusSelected=state.example==='rhombus';
      lab.querySelector('[data-key=angle]').closest('label').hidden=!rhombusSelected;
      lab.querySelector('[data-key=n]').closest('label').hidden=rhombusSelected;
      const p=points,check=M.classify(p),special=['curve','open','crossed'].includes(state.example);
      box=[-.8,-.8,12,12];
      art=state.example==='open'?'<polyline points="'+p.map(v=>v.join(',')).join(' ')+'" fill="none" stroke="#173042" stroke-width=".075"/>':state.example==='curve'?'<path d="M '+p.map(v=>v.join(',')).join(' L ')+' Q 0,-1 '+p[0].join(',')+' Z" fill="#f5cc89" stroke="#173042" stroke-width=".075"/>':polygon(p);
      p.forEach((v,i)=>{
        const label=String.fromCharCode(65+i),movable=state.example!=='rhombus'||i>=2;
        art+='<circle '+(movable?'data-vertex="'+i+'" tabindex="0" role="button" aria-label="'+T('用方向鍵移動頂點 ','Use arrow keys to move vertex ')+label+'" ':'')+
          'cx="'+v[0]+'" cy="'+v[1]+'" r=".19" fill="#08786d"/>';
        if(display().labels)art+=text([v[0],v[1]-.3],label);
      });
      response.innerHTML=disclose('labels','labels',[T('標記頂點','Label vertices'),T('隱藏頂點標記','Hide vertex labels')])+
        disclose('result','reveal',[T('顯示分類與量度','Show classification and measures'),T('隱藏分類與量度','Hide classification and measures')]);
      if(display().result)message=special&&state.example!=='crossed'?T('這不是多邊形：需要封閉而且所有邊都是線段。','A polygon needs a closed boundary made of straight segments.'):typeof check==='string'?T('無效或退化：檢查相交、重合或共線頂點。','Invalid or degenerate: check crossings, overlaps or collinear vertices.'): (check.regular?T('正多邊形','Regular polygon'):check.concave?T('凹多邊形','Concave polygon'):T('凸多邊形','Convex polygon'))+' · '+check.lengths.map((n,i)=>String.fromCharCode(65+i)+String.fromCharCode(65+(i+1)%p.length)+' '+f(n)).join(' · ')+'<br>'+check.angles.map((n,i)=>String.fromCharCode(65+i)+' '+f(n)+'°').join(' · ');
    }
    if(state.tab===1||state.tab===4){
      if(state.tab===4&&state.error==='add'){
        const c=M.composite(state.kind,state.b,state.h),added=c.fills.reduce((n,p)=>n+M.area(p),0);
        const outer=state.b*state.h;
        response.innerHTML=disclose('guides','guides',[T('顯示填補部分','Show added regions'),T('隱藏填補部分','Hide added regions')]);
        art=polygon(c.outline)+(display().guides?c.fills.map(p=>polygon(p,'#f5cc89')).join(''):'');
        message=display().result?outer+' − '+f(added)+' = '+f(M.area(c.outline))+' cm² · '+T('錯式','Incorrect')+' '+outer+' + '+f(added)+' = '+f(outer+added)+' cm²':
          T('先預測，完成大外框後應加還是減？','Predict whether to add or subtract after completing the larger outline.');
      }else{
        const model=formulaModel(),{shape,b,h,s,area,perimeter,slant}=model;
        response.innerHTML=shape==='compare'?'':disclose('guides','guides',[T('顯示輔助線','Show guides'),T('隱藏輔助線','Hide guides')]);
        art=formula(model);if(shape==='compare')box=[-2,-2,30,21];
        if(state.tab===1&&shape==='parallelogram'){
          const minX=Math.min(0,s)-1.25,maxX=Math.max(b,b+s)+1.25;
          box=[minX,-1.3,maxX-minX,h+2.6];
          if(canRearrange(model)){
            response.innerHTML=button('leftCut',T('選左切片','Left piece'))+button('rightCut',T('選右切片','Right piece'))+
              button('whole',T('還原整片','Restore whole'))+disclose('destination','destination',[T('顯示接收位置','Show destination'),T('隱藏接收位置','Hide destination')])+response.innerHTML;
          }
        }
        if(model.motion)box=fitRearrangement(box,model.motion);
        const formulaText={rectangle:'b × h',square:'b × b',parallelogram:'b × h',triangle:'½ × b × h',trapezium:'½ × (a + b) × h'};
        message=display().result&&shape!=='compare'?formulaText[shape]+' = '+f(area)+' cm²':T('先預測。改變一個參數，看看面積如何變化。','Predict first. Change one parameter and observe what happens to area.');
        if(state.tab===4){
          message=names()[shape]+' · '+message;
          if(display().result){
            const comparison={slant:f(b*slant)+' cm²',half:f(2*area)+' cm²',one:f(b*h/2)+' cm²',perimeter:f(perimeter)+' cm'};
            message+='<br>'+(state.error==='shear'?T('只改水平偏移，底與垂直高維持不變，面積亦不變。','Changing the horizontal offset leaves base, perpendicular height and area unchanged.'):
              T('比較','Compare')+' '+comparison[state.error]);
            if(state.error==='slant'&&s===0)message+=' · '+T('此時左邊與底邊垂直。改變偏移再比較。','Here the left side is perpendicular to the base. Change the offset and compare again.');
          }
        }
        if(display().guides&&['triangle','trapezium','parallelogram'].includes(shape))message+=' · h = '+h+' cm · '+T('左邊長','Left side')+' = '+f(slant)+' cm';
        if(state.tab===1){
          const enabled=canRearrange(model);
          lab.querySelector('[data-do=play]').disabled=!enabled;
          lab.querySelector('[data-key=t]').disabled=!enabled;
          if(!enabled&&timer){clearInterval(timer);timer=null;}
          if(shape==='parallelogram'){
            const joined=canRearrange(model)&&state.cutEnd&&state.t===1;
            if(s===0)message=T('水平偏移為零，原圖已是長方形。','With zero offset, the original shape is already a rectangle.')+(display().result?' · '+b+' × '+h+' = '+f(area)+' cm²':'');
            else if(!enabled)message+=' · '+T('這種一次切移須滿足 0 < s ≤ b。','This one-cut construction requires 0 < s ≤ b.');
            else if(joined)message=T('切片已貼合，兩塊正好組成長方形。','The edges meet and the two pieces form a rectangle.')+(display().result?' · '+b+' × '+h+' = '+f(area)+' cm²':'');
            else message=T('選一角，沿底邊方向移到另一端。哪個位置能讓邊完全吻合？','Choose a corner and slide it to the other end. Where do the edges meet exactly?')+
              (display().result?' · '+T('原平行四邊形面積','Original parallelogram area')+' · '+b+' × '+h+' = '+f(area)+' cm²':'');
          }
        }
      }
      response.innerHTML+=disclose('result','reveal',[T('顯示計算','Show calculation'),T('隱藏計算','Hide calculation')]);
    }
    if([2,3,5].includes(state.tab)){
      const c=state.tab===5?q.shape:M.composite(state.kind,state.b,state.h);
      box=[-3,-2,17,13];
      art=c.open?'<polyline points="'+c.outline.map(v=>v.join(',')).join(' ')+'" fill="none" stroke="#173042" stroke-width=".08"/>':polygon(c.outline);
      if((state.tab===2||state.tab===5&&q.type==='cut')){
        if(parts)art=parts.map((p,i)=>polygon(p,['#a9dcd2','#f5cc89'][i])).join('');
        art+=snapPoints(c.outline).map((v,i)=>'<circle data-snap="'+i+'" cx="'+v[0]+'" cy="'+v[1]+'" r=".16" fill="'+(selected===i?'#bf3e52':'#11695f')+'"/>').join('');
        if(parts)response.innerHTML=disclose('result','reveal',[T('顯示各部分的面積','Show component areas'),T('隱藏各部分的面積','Hide component areas')]);
        if(state.tab===2)message=parts&&display().result?parts.map(p=>f(M.area(p))).join(' + ')+' = '+f(M.area(c.outline))+' cm²<br>'+parts.map((p,i)=>(i+1)+': '+p.map((v,j)=>f(M.distance(v,p[(j+1)%p.length]))).join(', ')+' cm').join(' · '):parts?'':T('選兩個邊界吸附點，切線須留在圖形內。','Select two boundary points. The segment must stay inside the figure.');
      }
      if(state.tab===3){
        if(display().completion)art+=c.fills.map((p,i)=>polygon(p,addedRegions.has(i)?'#f5cc89':'transparent','data-fill="'+i+'" stroke-dasharray=".12 .12"')).join('');
        message=display().completion?T('選取要補上的區域，再預測應加還是減。','Select the added regions, then predict whether to add or subtract.'):
          T('先觀察原圖，想像可以補成甚麼圖形。','Inspect the original figure and imagine a shape that would complete it.');
        response.innerHTML=disclose('completion','completion',[T('顯示填補輪廓','Show completion outline'),T('隱藏填補輪廓','Hide completion outline')])+
          (display().completion?button('plus',T('加','Add'))+button('minus',T('減','Subtract')):'')+
          disclose('result','reveal',[T('顯示減法算式','Show subtraction'),T('隱藏減法算式','Hide subtraction')]);
        if(display().result){
          const added=c.fills.reduce((n,p)=>n+M.area(p),0);
          const feedback=display().guess==='minus'?T('正確，補上的部分須扣除。','Correct. Subtract the added region.'):
            display().guess==='plus'?T('大外框已包含新增部分。','The completed outline already includes the added region.'):'';
          message=state.b*state.h+' − '+f(added)+' = '+f(M.area(c.outline))+' cm²'+(feedback?'<br>'+feedback:'');
          if(parts)message+=' · '+parts.map(p=>f(M.area(p))).join(' + ');
        }
      }

    }
    svg.style.touchAction=state.tab===0||(state.tab===1&&state.shape==='parallelogram'&&canRearrange(formulaModel()))?'none':'';
    const [x,y,w,h]=box;svg.setAttribute('viewBox',[x+w*(1-1/state.zoom)/2,y+h*(1-1/state.zoom)/2,w/state.zoom,h/state.zoom].join(' '));
    svg.innerHTML='<g transform="translate(0 '+(2*y+h)+') scale(1 -1)">'+art.replace(/<text x="([^"]+)" y="([^"]+)"([^>]*)>/g,(_,x,y,a)=>'<text x="'+x+'" y="'+(-Number(y))+'" transform="scale(1 -1)"'+a+'>')+'</g>';
    out.innerHTML=message+(result?'<br><b>'+result+'</b>':'');
    if(focusedAction)response.querySelector('[data-do="'+focusedAction+'"]')?.focus({preventScroll:true});
  }
  function grade(ok){result=ok?T('正確。','Correct.'):T('再檢查圖形條件、垂直高或各部分是否重疊。','Check closure, perpendicular height and whether the regions overlap.');if(typeof q.answer==='number')result+=' · '+T('答案','Answer')+' '+f(q.answer)+(q.type==='inverse'?' cm':' cm²');draw();}
  lab.addEventListener('input',e=>{
    const key=e.target.dataset.key;
    if(!key||!e.target.validity.valid||e.target.value==='')return;
    state[key]=e.target.type==='number'||e.target.type==='range'?+e.target.value:e.target.value;
    result='';
    if(key==='shape'){
      clearInterval(timer);timer=null;state.t=0;state.cutEnd=null;Object.assign(display(),{guides:false,result:false,destination:false});
      lab.querySelector('[data-key=t]').value=0;
    }
    if(key==='t'&&state.shape==='parallelogram'&&!state.cutEnd)state.cutEnd='left';
    if(state.tab===1&&state.shape==='parallelogram'&&['b','h','s'].includes(key)&&!canRearrange(formulaModel())){
      setProgress(0);state.cutEnd=null;
    }
    if(key==='error'){
      if(state.error==='add'){state.b=clamp(state.b,4,10);state.h=clamp(state.h,3,8);}
      Object.assign(display(),{guides:false,result:false});
      build();
      lab.querySelector('[data-key=error]').focus({preventScroll:true});
      return;
    }
    if(key==='example'||key==='n')resetPolygon();
    if(['angle','example'].includes(key)&&state.example==='rhombus')rhombus();
    if(['kind','b','h','level'].includes(key)){parts=null;selected=null;addedRegions.clear();if(state.tab===3)display().guess=null;}
    if(key==='level')q=M.question(state.level);
    draw();
  });
  function rhombus(){const a=state.angle*Math.PI/180,x=4*Math.cos(a),y=4*Math.sin(a);points=[[3,3],[7,3],[7+x,3+y],[3+x,3+y]];}
  lab.addEventListener('click',e=>{
    const snap=e.target.dataset.snap;
    if(snap!==undefined){const c=state.tab===5?q.shape:M.composite(state.kind,state.b,state.h),p=snapPoints(c.outline);if(selected===null)selected=+snap;else{parts=M.split(c.outline,p[selected],p[+snap]);selected=null;result=parts?T('合法切割','Valid cut'):T('切線須在內部，而且不能沿邊或穿過第三個邊界點。','The cut must stay inside and must not follow an edge or cross a third boundary point.');}draw();return;}
    if(e.target.dataset.fill!==undefined){const id=+e.target.dataset.fill;if(addedRegions.has(id))addedRegions.delete(id);else addedRegions.add(id);draw();return;}
    if(e.target.dataset.answer){grade(e.target.dataset.answer===q.answer);return;}
    const action=e.target.dataset.do;if(!action)return;
    if(['zh','en','bi'].includes(action)){state.lang=action;ChapterFive.save(action);build();return;}
    if(action.startsWith('tab')){
      clearInterval(timer);timer=null;state.tab=+action.slice(3);state.zoom=1;result='';selected=null;
      if([2,3].includes(state.tab)||(state.tab===4&&state.error==='add')){state.b=clamp(state.b,4,10);state.h=clamp(state.h,3,8);}
      build();return;
    }
    if(action==='check'){if(q.type==='cut'&&!parts){result=T('請先完成合法切割。','Make a valid cut before submitting.');draw();return;}const input=lab.querySelector('#answer');if(input.value==='')return;grade(Math.abs(+input.value-q.answer)<.001&&(q.type!=='cut'||!!parts));return;}
    if(action==='yes'||action==='no'){grade((action==='yes')===q.answer);return;}
    if(action==='next'){q=M.question(state.level);parts=null;selected=null;result='';}
    if(action==='predictRegular'){result=T('把菱形角度改離 90°，比較四條邊與四個角。','Change the rhombus angle away from 90° and compare its sides and angles.');state.example='rhombus';rhombus();build();return;}
    if(action==='leftCut'||action==='rightCut'||action==='whole'){
      clearInterval(timer);timer=null;state.cutEnd=action==='whole'?null:action==='leftCut'?'left':'right';setProgress(0);
      if(action==='whole')Object.assign(display(),{guides:false,result:false,destination:false});
    }
    if(action==='destination')display().destination=!display().destination;
    if(action==='labels')display().labels=!display().labels;
    if(action==='reveal')display().result=!display().result;
    if(action==='guides')display().guides=!display().guides;
    if(action==='completion')display().completion=!display().completion;
    if(action==='plus'||action==='minus'){display().result=true;display().guess=action;}
    if(action==='reset'){parts=null;selected=null;addedRegions.clear();Object.assign(display(),{guides:false,result:false,completion:false,guess:null});result='';}
    if(action==='zoomOut')state.zoom=Math.max(.6,state.zoom/1.2);
    if(action==='zoomIn')state.zoom=Math.min(2,state.zoom*1.2);
    if(action==='resetView')state.zoom=1;
    if(action==='play'){
      if(timer){clearInterval(timer);timer=null;}
      else{
        if(state.shape==='parallelogram'&&!state.cutEnd)state.cutEnd='left';
        if(state.t===1)setProgress(0);
        timer=setInterval(()=>{setProgress(Math.min(1,state.t+.02));draw();if(state.t===1){clearInterval(timer);timer=null;}},45);
      }
    }
    draw();
  });
  function setProgress(t){
    state.t=clamp(t,0,1);
    lab.querySelector('[data-key=t]').value=state.t;
  }
  function moveVertex(index,[x,y]){
    if(state.example==='rhombus'){
      const anchor=points[3-index];
      state.angle=clamp(Math.round(Math.atan2(y-anchor[1],x-anchor[0])*180/Math.PI),30,150);
      rhombus();
      lab.querySelector('[data-key=angle]').value=state.angle;
    }else points[index]=[clamp(x,0,10),clamp(y,0,10)];
    draw();
  }
  function pointerInPolygon(e){
    const g=lab.querySelector('.work > svg > g');
    return new DOMPoint(e.clientX,e.clientY).matrixTransform(g.getScreenCTM().inverse());
  }
  // SVG shapes alone cannot reliably prevent a vertex drag from turning into a page scroll.
  lab.addEventListener('touchstart',e=>{
    if(e.target.dataset.vertex!==undefined||e.target.dataset.piece)e.preventDefault();
  },{passive:false});
  lab.addEventListener('pointerdown',e=>{
    if(e.target.dataset.piece&&!drag&&e.button===0){
      e.preventDefault();clearInterval(timer);timer=null;
      const startX=pointerInPolygon(e).x,oldEnd=state.cutEnd;
      state.cutEnd=e.target.dataset.piece;
      drag={type:'piece',id:e.pointerId,startX,t:state.t,oldEnd};
      lab.querySelector('.work > svg').setPointerCapture(e.pointerId);
      draw();return;
    }
    if(e.target.dataset.vertex===undefined||drag)return;
    const index=+e.target.dataset.vertex,pointer=pointerInPolygon(e);
    drag={id:e.pointerId,index,x:points[index][0]-pointer.x,y:points[index][1]-pointer.y,
      points:points.slice(),angle:state.angle};
    lab.querySelector('.work > svg').setPointerCapture(e.pointerId);
  });
  lab.addEventListener('pointermove',e=>{
    if(drag?.id!==e.pointerId)return;
    const p=pointerInPolygon(e);
    if(drag.type==='piece'){
      const direction=state.cutEnd==='left'?1:-1,next=drag.t+direction*(p.x-drag.startX)/state.b;
      setProgress(next>.985?1:next<.015?0:next);draw();return;
    }
    moveVertex(drag.index,[p.x+drag.x,p.y+drag.y]);
  });
  lab.addEventListener('keydown',e=>{
    if(e.target.dataset.piece&&['Enter',' ','ArrowLeft','ArrowRight','Home','End'].includes(e.key)){
      e.preventDefault();clearInterval(timer);timer=null;state.cutEnd=e.target.dataset.piece;
      const direction=state.cutEnd==='left'?1:-1;
      if(e.key==='Home'||e.key==='End')setProgress(e.key==='End'?1:0);
      if(e.key.startsWith('Arrow'))setProgress(state.t+(e.key==='ArrowRight'?1:-1)*direction*.05);
      draw();lab.querySelector('[data-piece="'+state.cutEnd+'"]').focus({preventScroll:true});return;
    }
    if(e.target.dataset.vertex===undefined)return;
    const delta={ArrowLeft:[-.25,0],ArrowRight:[.25,0],ArrowUp:[0,.25],ArrowDown:[0,-.25]}[e.key];
    if(!delta)return;
    e.preventDefault();
    const index=+e.target.dataset.vertex;
    if(state.example==='rhombus'){
      state.angle=clamp(state.angle+(delta[0]||delta[1])*4,30,150);
      rhombus();
      lab.querySelector('[data-key=angle]').value=state.angle;
      draw();
    }else moveVertex(index,points[index].map((coordinate,i)=>coordinate+delta[i]));
    lab.querySelector('[data-vertex="'+index+'"]').focus({preventScroll:true});
  });
  lab.addEventListener('pointerup',e=>{if(drag?.id===e.pointerId)drag=null;});
  lab.addEventListener('pointercancel',e=>{
    if(drag?.id!==e.pointerId)return;
    if(drag.type==='piece'){setProgress(drag.t);state.cutEnd=drag.oldEnd;drag=null;draw();return;}
    points=drag.points;
    state.angle=drag.angle;
    lab.querySelector('[data-key=angle]').value=state.angle;
    drag=null;
    draw();
  });
  build();
})();
