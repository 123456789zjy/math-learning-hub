(() => {
  'use strict';
  const M=PolygonMath, lab=document.querySelector('#lab');
  const shared={kind:'L',b:8,h:4,x:null,y:null,parts:null};
  const diagnostic={error:'slant',kind:'L',b:8,h:4,s:2,a:5};
  const state={lang:ChapterFive.read(),tab:0};
  const modes={3:false,4:false,5:false};
  const fresh=()=>({guides:false,result:false,completion:false,guess:null,zoom:1});
  const views={3:fresh(),4:fresh()};
  const display=()=>views[state.tab];
  const model=()=>state.tab===3?shared:diagnostic;
  const addedRegions=new Set();
  let cleanup,fitShape,drag;
  const T=(z,e)=>ChapterFive.text(state.lang,z,e);
  const f=n=>String(+n.toFixed(3));
  const tabs=()=>[T('多邊形與方格','Polygons & grids'),T('公式推導','Discover formulas'),T('切割','Dissect'),T('填補與重疊','Fill & overlap'),T('錯誤實驗與逆求','Test & reverse'),T('獨立練習','Practice')];
  const alternatives=()=>({
    3:[T('填補','Fill gaps'),T('重疊','Overlap')],
    4:[T('錯誤實驗','Misconceptions'),T('反求尺寸','Find a length')],
    5:[T('基本練習','Core practice'),T('圖形挑戰','Visual challenges')]
  });
  const switches=()=>'<div class="modes51" role="group" aria-label="'+tabs()[state.tab]+'">'+alternatives()[state.tab].map((label,i)=>
    '<button data-scene="'+i+'" aria-pressed="'+(!!i===modes[state.tab])+'">'+label+'</button>').join('')+'</div>';
  const names=()=>({triangle:T('三角形','Triangle'),parallelogram:T('平行四邊形','Parallelogram'),trapezium:T('梯形','Trapezium'),L:'L',T:'T',roof:T('屋形','House'),flat:T('平頂屋','Flat roof')});
  const diagnosticShapes={slant:'parallelogram',half:'triangle',one:'trapezium',perimeter:'parallelogram',shear:'parallelogram'};
  const errors=()=>({slant:T('用斜邊','Use sloping side'),half:T('漏乘一半','Omit half'),one:T('漏一條平行邊','Omit a parallel side'),add:T('把補上的面積相加','Add the cutout'),perimeter:T('混淆周界','Use perimeter'),shear:T('傾斜必改面積','Shear must change area')});
  const clamp=(value,min,max)=>Math.max(min,Math.min(max,value));
  const polygon=(p,color='#a9dcd2',attrs='')=>'<polygon points="'+p.map(v=>v.join(',')).join(' ')+'" fill="'+color+'" stroke="#173042" stroke-width=".065" '+attrs+'/>';
  const line=(a,b,color='#173042',dash='')=>'<line x1="'+a[0]+'" y1="'+a[1]+'" x2="'+b[0]+'" y2="'+b[1]+'" stroke="'+color+'" stroke-width=".075" '+dash+'/>';
  const text=(p,s)=>'<text x="'+p[0]+'" y="'+p[1]+'" font-size=".43" text-anchor="middle">'+s+'</text>';
  const button=(id,label)=>'<button data-do="'+id+'">'+label+'</button>';
  const disclose=(key,id,labels)=>{
    const active=display()[key];
    return '<button data-do="'+id+'" aria-pressed="'+active+'">'+labels[active?1:0]+'</button>';
  };
  const select=(key,entries,label=key)=>'<select data-key="'+key+'" aria-label="'+label+'">'+Object.entries(entries).map(([v,n])=>'<option value="'+v+'" '+(model()[key]==v?'selected':'')+'>'+n+'</option>').join('')+'</select>';
  const field=(key,label,min,max,step=1)=>'<label>'+label+' <input data-key="'+key+'" type="number" min="'+min+'" max="'+max+'" step="'+step+'" value="'+model()[key]+'"></label>';
  const actions=()=>button('zoomOut','−')+button('zoomIn','＋')+button('resetView',T('重設比例','Reset zoom'));

  function build(){
    cleanup?.();
    cleanup=null;
    cancelDrag();
    const body='<nav class="module-tabs" aria-label="'+T('學習活動','Learning activities')+'">'+tabs().map((l,i)=>'<button data-do="tab'+i+'" aria-pressed="'+(state.tab===i)+'">'+l+'</button>').join('')+'</nav><section class="work lab-panel"></section>';
    lab.innerHTML=ChapterFive.render(0,state.lang,body,'data-do');
    const host=lab.querySelector('.work'),tab=state.tab;
    const nav=lab.querySelector('.module-tabs'),active=nav.querySelector('[aria-pressed=true]');
    nav.scrollLeft=Math.max(0,active.offsetLeft-nav.offsetLeft+active.offsetWidth/2-nav.clientWidth/2);
    host.dataset.classroomActivity='polygon-'+tab;
    if(tab<3||modes[tab]){
      const module=[window.BoundaryLab,window.AreaLab,window.CutLab,window.RegionLab,window.RegionLab,window.TransferLab][tab];
      host.classList.add('studio51');
      cleanup=module.mount(host,{lang:state.lang,T,shared,mode:tab===3?'overlap':'inverse',switches});
      return;
    }
    host.innerHTML='<div id="controls" class="controls"></div><svg aria-label="'+tabs()[tab]+'"></svg><output aria-live="polite"></output><div id="response" class="controls"></div>';
    const controls=host.querySelector('#controls');
    if(tab===5){
      host.classList.add('core51');
      for(const el of host.querySelectorAll(':scope > svg, :scope > output'))el.setAttribute('hidden','');
      controls.innerHTML=switches();
      ChapterAssessmentUI.mount(host.querySelector('#response'),1,state.lang);
      return;
    }
    if(tab===3){
      host.classList.add('fitting');
      const key=JSON.stringify([shared.kind,shared.b,shared.h,shared.x,shared.y]);
      if(key!==fitShape){clearFit();fitShape=key;}
      controls.innerHTML=switches()+select('kind',namesSubset(['L','T','roof','flat']),T('形狀','Shape'))+
        field('b',T('外框闊','Width'),4,10,.5)+field('h',T('高','Height'),3,8,.5)+
        button('reset',T('重設填補','Reset gaps'))+actions();
    }else{
      host.classList.add('studio51','diagnostic51');
      host.insertAdjacentHTML('afterbegin','<div class="head51">'+switches()+
        select('error',errors(),T('選擇迷思','Choose a misconception'))+'</div>');
      host.dataset.classroomActivity='error-'+diagnostic.error;
      const tools=document.createElement('div');
      tools.className='tools51';
      host.append(tools);
      tools.append(controls,host.querySelector('#response'));
      controls.innerHTML=(diagnostic.error==='add'?select('kind',namesSubset(['L','T','roof']),T('形狀','Shape'))+field('b',T('外框闊','Width'),4,10,.5)+field('h',T('高','Height'),3,8,.5):
        field('b','b',2,10,.5)+field('h','h',1,8,.5)+(diagnostic.error==='one'?field('a','a',1,10,.5):'')+field('s',T('水平偏移','Offset'),-4,10,.5))+
        '<div class="band51">'+actions()+button('reset',T('重設','Reset'))+'</div>';
    }
    draw();
    if(tab===4){
      const svg=host.querySelector('svg');
      const observer=new ResizeObserver(()=>{if(!drag&&svg.isConnected)sizeDiagnostic(svg);});
      observer.observe(svg);
      cleanup=()=>observer.disconnect();
    }
  }
  function clearFit(){
    addedRegions.clear();
    views[3]=fresh();
  }
  function namesSubset(keys){return Object.fromEntries(keys.map(k=>[k,names()[k]]));}
  function fitting(c,response){
    const {parts}=shared;
    const f=n=>String(+n.toFixed(6));
    const {completion,guess,guides,result:demo}=display();
    const gaps=c.fills.map((points,i)=>({points,id:i,area:M.area(points),chosen:addedRegions.has(i)}));
    const active=demo?gaps:gaps.filter(g=>g.chosen);
    const whole=shared.b*shared.h;
    const adding=!demo&&guess==='plus';
    const value=whole+active.reduce((acc,g)=>acc+(adding?g.area:-g.area),0);
    const complete=active.length===gaps.length;
    const correct=complete&&!adding&&Math.abs(value-M.area(c.outline))<1e-7;
    const showWork=demo||(completion&&guess&&active.length);
    const equation=showWork?[whole,...active.map(g=>f(g.area))].join(adding?' + ':' − ')+' = '+f(value)+' cm²':'';
    let message=T('如果補成一個長方形，哪部分是多出來的？','What would we add to make a rectangle?');
    if(demo)message=T('教師示範　從外框扣去全部補片。','Demonstration · Subtract every added piece.');
    else if(completion){
      if(!active.length)message=T('點選虛線內的缺口，看看要扣去哪一部分。','Choose a dashed gap to identify the extra area.');
      else if(!guess)message=T('這部分已包括在外框內嗎？試加或減。','Is this area already inside the rectangle? Try adding or subtracting.');
      else if(adding)message=T('試算結果比整個外框還大。原圖能比外框大嗎？','This is larger than the rectangle. Can the original shape be that large?');
      else if(!complete)message=T('試算仍包含另一個缺口。這是原圖的面積嗎？','This trial still includes the other gap. Is that the original area?');
      else if(correct)message=T('正確。扣去所有補片後，只剩原圖。','Correct. Removing every added piece leaves the original shape.');
    }
    const tag=id=>id?'②':'①';
    const gapName=id=>tag(id)+' '+(gaps.length===1?T('補片','Piece'):id?T('右','Right'):T('左','Left'));
    let art=polygon(c.outline),measurements='';
    if(completion||demo){
      for(const {id,points,chosen,area} of gaps){
        const selected=chosen||demo;
        const name=gapName(id);
        const attrs=demo?'data-demo-fill="'+id+'"':'data-fill="'+id+'" tabindex="0" role="button" aria-pressed="'+chosen+'" aria-label="'+name+'"';
        art+=polygon(points,selected?'#f5cc89':'#fff',attrs+(selected?'':' stroke-dasharray=".15 .12"'));
        const center=[0,1].map(axis=>points.reduce((sum,p)=>sum+p[axis],0)/points.length);
        art+=text(center,tag(id));
        if(selected&&guides){
          // Rectangle and right triangle gaps both have a horizontal and a
          // vertical side meeting at a corner of the completed rectangle.
          const triangle=points.length===3;
          const corner=points.find(p=>points.some(q=>p!==q&&p[0]===q[0])&&
            points.some(q=>p!==q&&p[1]===q[1]));
          const widthPoint=points.find(p=>p!==corner&&p[1]===corner[1]);
          const heightPoint=points.find(p=>p!==corner&&p[0]===corner[0]);
          const base=M.distance(corner,widthPoint),height=M.distance(corner,heightPoint);
          if(triangle){
            const [x,y]=corner,s=Math.min(base,height)*.13;
            const dx=Math.sign(widthPoint[0]-x)*s,dy=Math.sign(heightPoint[1]-y)*s;
            art+='<path data-fit-corner="'+id+'" d="M'+(x+dx)+' '+y+'v'+dy+'h'+(-dx)+'" fill="none" stroke="#6851bc" stroke-width=".05" pointer-events="none"/>';
          }
          const lengths=T('底 '+base+' cm，高 '+height+' cm','Base '+base+' cm, height '+height+' cm');
          measurements+='<span class="fit-measure" data-fit-size="'+id+'">'+tag(id)+' '+lengths+
            '<span class="math">'+base+' × '+height+(triangle?' ÷ 2':'')+' = '+f(area)+' cm²</span></span>';
        }
      }
    }
    response.innerHTML=(demo?'':disclose('completion','completion',[T('顯示填補輪廓','Show completion outline'),T('隱藏填補輪廓','Hide completion outline')]))+
      (completion&&!demo?'<div class="fit-options">'+gaps.map(g=>'<button data-do="gap'+g.id+'" aria-pressed="'+g.chosen+'">'+gapName(g.id)+'</button>').join('')+
        ['plus','minus'].map((key,i)=>'<button data-do="'+key+'" aria-pressed="'+(guess===key)+'">'+
        (i?T('− 減','− Subtract'):T('＋ 加','＋ Add'))+'</button>').join('')+'</div>':'')+
      ((completion||demo)&&active.length?disclose('guides','guides',[T('補片尺寸與算式','Piece dimensions'),T('收起尺寸','Hide dimensions')]):'')+
      disclose('result','reveal',[T('示範完整減法','Show full subtraction'),T('收起示範','Hide demonstration')]);
    const working=equation?'<span class="math fit-calculation">'+equation+'</span>':'';
    const comparison=demo&&parts?.length>1&&correct&&Math.abs(parts.reduce((n,p)=>n+M.area(p),0)-value)<1e-7?'<span class="math fit-calculation">'+T('切割','Dissection')+' · '+parts.map(p=>f(M.area(p))).join(' + ')+(parts.some(p=>+f(M.area(p))!==M.area(p))?' ≈ ':' = ')+f(value)+' cm²</span>':'';
    return {art,message:measurements+working+comparison+message};
  }
  function misconception(response){
    const {kind,error,b,h,s,a}=diagnostic,{guides,result}=display();
    const reveal=disclose('result','reveal',[T('顯示計算','Show calculation'),T('隱藏計算','Hide calculation')]);
    if(error==='add'){
      const c=M.composite(kind,b,h),added=c.fills.reduce((n,p)=>n+M.area(p),0);
      const outer=b*h;
      response.innerHTML=disclose('guides','guides',[T('顯示填補部分','Show added regions'),T('隱藏填補部分','Hide added regions')])+reveal;
      return {art:polygon(c.outline)+(guides?c.fills.map(p=>polygon(p,'#f5cc89')).join(''):''),
        message:result?outer+' − '+f(added)+' = '+f(M.area(c.outline))+' cm² · '+T('錯式','Incorrect')+' '+outer+' + '+f(added)+' = '+f(outer+added)+' cm²':
          T('補成外框後，還要加上補片嗎？','Once we have the rectangle, should we add the pieces?'),
        box:[-1,-1,b+2,h+2]};
    }
    const shape=diagnosticShapes[error],p=M.simple(shape,b,h,a,s);
    const area=M.area(p),perimeter=M.perimeter(p),slant=M.distance(p[0],p.at(-1));
    const height=s+(s>b/2?-.26:.26);
    let art=polygon(p)+text([b/2,-.55],'b = '+b)+(error==='one'?text([s+a/2,h+.58],'a = '+a):'');
    if(guides){
      art+=line([s,0],[s,h],'#6851bc','stroke-dasharray=".16 .12"')+
        (s<0?line([s,0],[0,0]):s>b?line([b,0],[s,0]):'')+
        '<polyline points="'+height+',0 '+height+',.26 '+s+',.26" fill="none" stroke="#6851bc" stroke-width=".06"/>'+text([s-.4,h/2],'h');
      if(error==='slant')art+=line([0,0],[s,h],'#b15316');
    }
    const hint=T('左右拖動頂點，哪個長度會變？','Drag the vertex sideways. Which length changes?');
    response.innerHTML='<p class="hint51">'+hint+'</p>'+disclose('guides','guides',[T('顯示輔助線','Show guides'),T('隱藏輔助線','Hide guides')])+reveal;
    art+='<circle cx="'+s+'" cy="'+h+'" r=".30" stroke="white" stroke-width=".06" fill="#087a73"/><circle data-shift tabindex="0" role="slider" aria-label="'+hint+'" aria-valuenow="'+s+'" aria-valuemin="-4" aria-valuemax="10" cx="'+s+'" cy="'+h+'" r="1" fill="transparent" style="cursor:grab;touch-action:none"/>';
    const expression={parallelogram:'b × h',triangle:'½ × b × h',trapezium:'½ × (a + b) × h'}[shape];
    const measure=(n,unit)=>(+f(n)===n?' = ':' ≈ ')+f(n)+' '+unit;
    const trial={slant:T('底 × 左邊長','Base × left side')+measure(b*slant,'cm²'),half:'b × h = '+2*area+' cm²',one:'½ × b × h = '+b*h/2+' cm²',perimeter:T('周界','Perimeter')+measure(perimeter,'cm')};
    let message=names()[shape]+' · '+T('先猜想，再找一個能驗證想法的例子。','Predict, then find an example that tests your idea.');
    if(result){
      message='<div class="call51"><span class="math">'+expression+' = '+f(area)+' cm²</span>'+
        (error==='shear'?T('只改水平偏移，底與垂直高維持不變，面積亦不變。','A sideways shift preserves both base and perpendicular height, so area stays fixed.'):
        T('比較','Compare')+' · '+trial[error])+'</div>';
      if(error==='slant'&&s===0)message+=T('此時左邊與底邊垂直。改變偏移再比較。','Here the left side is perpendicular to the base. Change the offset and compare again.');
    }
    if(guides)message+=' h = '+h+' cm · '+T('左邊長','Left side')+measure(slant,'cm');
    const reach=shape==='triangle'?0:shape==='trapezium'?a:b;
    const width=lab.querySelector('.work>svg').clientWidth;
    const pad=width<420?3:1.75;
    return {art,message,box:[-4-pad,-pad,14+reach+2*pad,h+2*pad]};
  }
  function sizeDiagnostic(svg){
    const group=svg.querySelector('g'),point=svg.querySelector('[data-shift]');
    if(!point)return;
    const scale=Math.abs(group.getScreenCTM().a)||1;
    for(const el of group.querySelectorAll('text')){
      el.setAttribute('font-size',18/scale);
      el.style.strokeWidth=3/scale;
      const t=el.textContent;
      if(t.startsWith('b ='))el.setAttribute('y',23/scale);
      if(t.startsWith('a ='))el.setAttribute('y',-diagnostic.h-16/scale);
      if(t==='h')el.setAttribute('x',diagnostic.s-16/scale);
    }
    point.setAttribute('r',22/scale);
    point.previousElementSibling.setAttribute('r',8/scale);
    point.previousElementSibling.setAttribute('stroke-width',2/scale);
  }
  function draw(){
    const svg=lab.querySelector('.work > svg'),out=lab.querySelector('.work > output'),response=lab.querySelector('#response');
    const focusedAction=response.contains(document.activeElement)?document.activeElement.dataset.do:null;
    let scene;
    if(state.tab===3){
      const {kind,b,h,x,y}=shared;
      scene=fitting(M.composite(kind,b,h,x,y),response);
      scene.box=[-.8,-.8,b+1.6,h+1.6];
      if(shared.parts?.length>1) response.insertAdjacentHTML('beforeend','<small>'+T('已保留切法。改形或改尺寸會清除切線。','Cut saved. Changing the shape or dimensions clears the cuts.')+'</small>');
    }else scene=misconception(response);
    const [x,y,w,h]=drag?.box||scene.box;
    const maxZoom=state.tab===3?Math.min(w/(w-1.4),h/(h-1.4)):Math.min(w/(w-1),h/(h-.6));
    const zoom=display().zoom=Math.min(display().zoom,maxZoom);
    lab.querySelector('[data-do=zoomIn]').disabled=zoom>=maxZoom;
    lab.querySelector('[data-do=zoomOut]').disabled=zoom<=.6;
    svg.setAttribute('viewBox',[x+w*(1-1/zoom)/2,y+h*(1-1/zoom)/2,w/zoom,h/zoom].join(' '));
    svg.innerHTML='<g transform="translate(0 '+(2*y+h)+') scale(1 -1)">'+scene.art.replace(/<text x="([^"]+)" y="([^"]+)"([^>]*)>/g,(_,x,y,a)=>'<text x="'+x+'" y="'+(-Number(y))+'" transform="scale(1 -1)"'+a+'>')+'</g>';
    if(state.tab===4)sizeDiagnostic(svg);
    out.innerHTML=scene.message;
    if(focusedAction)response.querySelector('[data-do="'+focusedAction+'"]')?.focus({preventScroll:true});
  }
  function toggleGap(id,keyboard=false){
    if(addedRegions.has(id))addedRegions.delete(id);else addedRegions.add(id);
    draw();
    if(keyboard)lab.querySelector('[data-fill="'+id+'"]').focus({preventScroll:true});
  }
  const own=()=>[3,4].includes(state.tab)&&!modes[state.tab];
  lab.addEventListener('input',e=>{
    const key=e.target.dataset.key;
    if(!own()||!key||!e.target.validity.valid||e.target.value==='')return;
    const next=e.target.type==='number'?+e.target.value:e.target.value;
    if(next===model()[key])return;
    model()[key]=next;
    if(state.tab===3){
      shared.x=shared.y=shared.parts=null;
      fitShape=JSON.stringify([shared.kind,shared.b,shared.h,null,null]);
      addedRegions.clear();
      Object.assign(views[3],{guess:null,result:false,guides:false});
    }
    if(key==='error'){
      if(diagnostic.error==='add'){diagnostic.b=clamp(diagnostic.b,4,10);diagnostic.h=clamp(diagnostic.h,3,8);}
      views[4]=fresh();
      build();
      lab.querySelector('[data-key=error]').focus({preventScroll:true});
      return;
    }
    draw();
  });
  lab.addEventListener('focusout',e=>{
    const input=e.target;
    if(own()&&input.type==='number'&&input.dataset.key)input.value=model()[input.dataset.key];
  });
  lab.addEventListener('click',e=>{
    const {scene,do:action,fill}=e.target.dataset;
    if(scene!==undefined){modes[state.tab]=scene==='1';build();lab.querySelector('[data-scene="'+scene+'"]').focus({preventScroll:true});return;}
    if(['zh','en','bi'].includes(action)){state.lang=action;ChapterFive.save(action);build();return;}
    if(/^tab[0-5]$/.test(action)){state.tab=+action.slice(3);build();lab.querySelector('[data-do="'+action+'"]').focus({preventScroll:true});return;}
    if(!own())return;
    if(fill!==undefined){toggleGap(+fill);return;}
    if(!action)return;
    if(action==='gap0'||action==='gap1'){toggleGap(+action.slice(-1));return;}
    const d=display();
    if(action==='reveal')d.result=!d.result;
    if(action==='guides')d.guides=!d.guides;
    if(action==='completion'){d.completion=!d.completion;d.result=false;}
    if(action==='plus'||action==='minus')d.guess=action;
    if(action==='reset'){
      if(state.tab===3)clearFit();
      else{views[4]=fresh();Object.assign(diagnostic,{kind:'L',b:8,h:4,s:2,a:5});build();return;}
    }
    if(action==='zoomOut')d.zoom=Math.max(.6,d.zoom/1.2);
    if(action==='zoomIn')d.zoom*=1.2;
    if(action==='resetView')d.zoom=1;
    draw();
  });
  function shift(s){
    diagnostic.s=clamp(Math.round(2*s)/2,-4,10);
    lab.querySelector('[data-key=s]').value=diagnostic.s;
    draw();
  }
  function cancelDrag(){
    if(!drag)return;
    diagnostic.s=drag.s;
    drag=null;
    if(state.tab===4&&!modes[4])shift(diagnostic.s);
  }
  lab.addEventListener('keydown',e=>{
    if(!own())return;
    if(e.key==='Escape')cancelDrag();
    if(e.target.dataset.fill!==undefined&&['Enter',' '].includes(e.key)){
      e.preventDefault();if(!e.repeat)toggleGap(+e.target.dataset.fill,true);
    }
    if(e.target.hasAttribute('data-shift')&&['ArrowLeft','ArrowRight'].includes(e.key)){
      e.preventDefault();shift(diagnostic.s+(e.key==='ArrowLeft'?-.5:.5));
      lab.querySelector('[data-shift]').focus({preventScroll:true});
    }
  });
  // Chrome may scroll instead of honouring touch-action on SVG children.
  // Reserve the gesture on handles only, leaving the rest of the board scrollable.
  lab.addEventListener('touchstart',e=>{
    if(e.cancelable&&e.target.matches('[data-shift],[data-pull]'))e.preventDefault();
  },{passive:false});
  document.addEventListener('keydown',e=>{if(e.key==='Escape'&&drag)cancelDrag();});
  lab.addEventListener('pointerdown',e=>{
    if(!own()||!e.target.hasAttribute('data-shift')||drag||e.button!==0)return;
    const svg=e.target.ownerSVGElement,v=svg.viewBox.baseVal,z=display().zoom;
    drag={id:e.pointerId,x:e.clientX,s:diagnostic.s,scale:e.target.getScreenCTM().a,
      box:[v.x+v.width*(1-z)/2,v.y+v.height*(1-z)/2,v.width*z,v.height*z]};
    svg.setPointerCapture(e.pointerId);
  });
  lab.addEventListener('pointermove',e=>{
    if(drag?.id!==e.pointerId)return;
    shift(drag.s+(e.clientX-drag.x)/drag.scale);
  });
  lab.addEventListener('pointerup',e=>{if(drag?.id===e.pointerId){drag=null;draw();}});
  lab.addEventListener('lostpointercapture',e=>{if(drag?.id===e.pointerId)cancelDrag();});
  lab.addEventListener('pointercancel',e=>{if(drag?.id===e.pointerId)cancelDrag();});
  build();
})();
