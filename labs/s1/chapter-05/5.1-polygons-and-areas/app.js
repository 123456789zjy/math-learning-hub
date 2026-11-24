(() => {
  const M=PolygonMath, lab=document.querySelector('#lab');
  const state={lang:ChapterFive.read(),tab:0,shape:'rectangle',example:'regular',n:5,labels:true,angle:65,b:8,h:4,a:5,s:2,t:0,kind:'L',level:'foundation',zoom:1};
  let points,selected=null,parts=null,show=false,fill=false,addedRegions=new Set(),result='',drag=null,timer=null,q=M.question(state.level);
  const T=(z,e)=>state.lang==='zh'?z:state.lang==='en'?e:z+' / '+e;
  const f=n=>String(+n.toFixed(3));
  const tabs=()=>[T('多邊形','Polygons'),T('公式推導','Discover formulas'),T('切割','Dissect'),T('填補','Complete'),T('錯誤實驗','Test a misconception'),T('獨立練習','Practice')];
  const names=()=>({rectangle:T('長方形','Rectangle'),square:T('正方形','Square'),triangle:T('三角形','Triangle'),parallelogram:T('平行四邊形','Parallelogram'),trapezium:T('梯形','Trapezium'),compare:T('並列比較','Compare'),L:'L',T:'T',roof:T('屋形','House')});
  const regular=()=>Array.from({length:state.n},(_,i)=>[5+4*Math.sin(i*2*Math.PI/state.n),5+4*Math.cos(i*2*Math.PI/state.n)]);
  function resetPolygon(){points=regular();if(state.example==='concave')points[1]=[5,5];if(state.example==='crossed'&&points.length>3)[points[1],points[2]]=[points[2],points[1]];}
  resetPolygon();
  const polygon=(p,color='#a9dcd2',attrs='')=>'<polygon points="'+p.map(v=>v.join(',')).join(' ')+'" fill="'+color+'" stroke="#173042" stroke-width=".065" '+attrs+'/>';
  const line=(a,b,color='#173042',dash='')=>'<line x1="'+a[0]+'" y1="'+a[1]+'" x2="'+b[0]+'" y2="'+b[1]+'" stroke="'+color+'" stroke-width=".075" '+dash+'/>';
  const text=(p,s)=>'<text x="'+p[0]+'" y="'+p[1]+'" font-size=".43" text-anchor="middle">'+s+'</text>';
  const button=(id,label)=>'<button data-do="'+id+'">'+label+'</button>';
  const select=(key,entries)=>'<select data-key="'+key+'" aria-label="'+key+'">'+Object.entries(entries).map(([v,n])=>'<option value="'+v+'" '+(state[key]==v?'selected':'')+'>'+n+'</option>').join('')+'</select>';
  const field=(key,label,min,max,step=1)=>'<label>'+label+' <input data-key="'+key+'" type="number" min="'+min+'" max="'+max+'" step="'+step+'" value="'+state[key]+'"></label>';
  const actions=()=>button('zoomOut','−')+button('zoomIn','＋')+button('resetView',T('重設比例','Reset zoom'));
  function build(){
    document.documentElement.lang=state.lang==='en'?'en':'zh-Hant';
    lab.innerHTML='<div class="controls">'+['zh','en','bi'].map((l,i)=>button(l,['繁中','English','中英'][i])).join('')+'</div><nav class="controls">'+tabs().map((l,i)=>'<button data-do="tab'+i+'" aria-pressed="'+(state.tab===i)+'">'+l+'</button>').join('')+'</nav><section class="work"><div id="controls" class="controls"></div><svg viewBox="-3 -2 22 14" aria-label="'+tabs()[state.tab]+'"></svg><output aria-live="polite"></output><div id="response" class="controls"></div></section>';
    ChapterFive.mount(lab,0,state.lang);
    const controls=lab.querySelector('#controls');
    if(state.tab===0)controls.innerHTML=select('example',{regular:T('正多邊形','Regular polygon'),concave:T('凹多邊形','Concave polygon'),rhombus:T('等邊菱形','Equal-sided rhombus'),open:T('缺口','Open'),curve:T('曲邊','Curved side'),crossed:T('自相交','Self-crossing')})+field('n',T('頂點數','Vertices'),3,9)+field('angle',T('菱形角度','Rhombus angle'),30,150)+button('labels',T('顯示／隱藏標籤','Toggle labels'))+button('predictRegular',T('預測：等邊便一定正多邊形？','Predict: do equal sides guarantee regularity?'));
    if(state.tab===1||state.tab===4)controls.innerHTML=select('shape',namesSubset(['rectangle','square','parallelogram','triangle','trapezium','compare']))+field('b','b',2,10,.5)+field('h','h',1,7,.5)+field('a','a',1,10,.5)+field('s',T('水平偏移','Offset'),-4,10,.5)+button('play',T('播放／暫停','Play / pause'))+'<label>'+T('重組','Rearrange')+' <input type="range" data-key="t" min="0" max="1" step=".01" value="'+state.t+'"></label>'+button('reveal',T('揭示計算','Reveal calculation'))+(state.tab===4?select('error',{slant:T('用斜邊','Use sloping side'),half:T('漏乘一半','Omit half'),one:T('漏一條平行邊','Omit a parallel side'),add:T('把補上的面積相加','Add the cutout'),perimeter:T('混淆周界','Use perimeter'),shear:T('傾斜必改面積','Shear must change area')}):'');
    if(state.tab===2||state.tab===3)controls.innerHTML=select('kind',namesSubset(['L','T','roof']))+field('b',T('外框闊','Outer width'),4,10)+field('h',T('外框高','Outer height'),3,8)+button('reset',T('清除切線及填補','Clear cut and fill'))+(state.tab===3?button('fill',T('選取／移除填補區','Toggle added regions')):'');
    if(state.tab===5)controls.innerHTML=select('level',{foundation:T('基礎','Foundation'),application:T('應用','Application'),challenge:T('挑戰','Challenge')})+button('next',T('新題','New problem'));
    controls.innerHTML+=actions(); draw();
  }
  function namesSubset(keys){return Object.fromEntries(keys.map(k=>[k,names()[k]]));}
  function altitude(s,h,base=state.b){return line([s,0],[s,h],'#6851bc','stroke-dasharray=".16 .12"')+(s<0?line([s,0],[0,0]):s>base?line([base,0],[s,0]):'')+'<polyline points="'+(s+.27)+',0 '+(s+.27)+',.27 '+s+',.27" fill="none" stroke="#6851bc" stroke-width=".06"/>'+text([s-.4,h/2],'h');}
  function formula(svg){
    const {shape,b,h,a,t}=state; const s=shape==='parallelogram'?Math.min(b,Math.max(0,state.s)):state.s;
    if(shape==='compare'){
      return [['rectangle',0,0],['parallelogram',14,0],['triangle',0,10],['trapezium',14,10]].map(([k,x,y])=>'<g transform="translate('+x+' '+y+')">'+polygon(M.simple(k,b,h,a,k==='rectangle'?0:Math.min(2,b/2)))+text([b/2,-.55],names()[k]+(show?' '+f(M.area(M.simple(k,b,h,a,2)))+' cm²':''))+'</g>').join('');
    }
    const p=M.simple(shape,b,h,a,s);
    let art=polygon(p);
    if(shape==='rectangle'||shape==='square'){
      const height=shape==='square'?b:h;
      for(let i=1;i<b;i++)art+=line([i,0],[i,height],'#558782');
      for(let i=1;i<height;i++)art+=line([0,i],[b,i],'#558782');
    }else{
      art+=altitude(s,h);
      if(shape==='parallelogram'&&s>0&&t>0){
        art=polygon(s===b?[[s,0],[s+b,h],[s,h]]:[[s,0],[b,0],[s+b,h],[s,h]])+
          polygon([[0,0],[s,0],[s,h]].map(([x,y])=>[x+b*Math.max(0,Math.min(1,3*t-1)),y-(h+.2)*Math.min(1,3*t,3*(1-t))]),'#f5cc89')+altitude(s,h);
      }else if(shape!=='parallelogram'&&t>0){
        const cx=(b+s+(shape==='trapezium'?a:0))/2,cy=h/2;
        const reach=Math.max(...p.map(v=>Math.hypot(v[0]-cx,v[1]-cy)));
        const gap=Math.max(...p.map(v=>v[0]))-cx+reach+.4;
        const rotation=Math.PI*Math.min(1,t*2);
        const translation=gap*Math.min(1,2*(1-t));
        art+=polygon(p.map(([x,y])=>[
          cx+translation+(x-cx)*Math.cos(rotation)-(y-cy)*Math.sin(rotation),
          cy+(x-cx)*Math.sin(rotation)+(y-cy)*Math.cos(rotation)
        ]),'#f5cc89');
      }
    }
    return art+text([b/2,-.55],'b = '+b)+(shape==='trapezium'?text([s+a/2,h+.6],'a = '+a):'');
  }
  function snapPoints(p){return p.flatMap((a,i)=>{const b=p[(i+1)%p.length];return [a,...[.25,.5,.75].map(t=>a.map((x,k)=>x+(b[k]-x)*t))];});}
  function draw(){
    const svg=lab.querySelector('svg'),out=lab.querySelector('output'),response=lab.querySelector('#response');
    let art='',message='',box=[-6,-9,42,26];response.innerHTML='';
    if(state.tab===0){
      const p=points,check=M.classify(p),special=['curve','open','crossed'].includes(state.example);
      box=[-.8,-.8,12,12];
      art=state.example==='open'?'<polyline points="'+p.map(v=>v.join(',')).join(' ')+'" fill="none" stroke="#173042" stroke-width=".075"/>':state.example==='curve'?'<path d="M '+p.map(v=>v.join(',')).join(' L ')+' Q 0,-1 '+p[0].join(',')+' Z" fill="#f5cc89" stroke="#173042" stroke-width=".075"/>':polygon(p);
      p.forEach((v,i)=>{art+='<circle data-vertex="'+i+'" cx="'+v[0]+'" cy="'+v[1]+'" r=".19" fill="#08786d"/>';if(state.labels)art+=text([v[0],v[1]-.3],String.fromCharCode(65+i));});
      message=special&&state.example!=='crossed'?T('這不是多邊形：需要封閉而且所有邊都是線段。','A polygon needs a closed boundary made of straight segments.'):typeof check==='string'?T('無效或退化：檢查相交、重合或共線頂點。','Invalid or degenerate: check crossings, overlaps or collinear vertices.'): (check.regular?T('正多邊形','Regular polygon'):check.concave?T('凹多邊形','Concave polygon'):T('凸多邊形','Convex polygon'))+' · '+check.lengths.map((n,i)=>String.fromCharCode(65+i)+String.fromCharCode(65+(i+1)%p.length)+' '+f(n)).join(' · ')+'<br>'+check.angles.map((n,i)=>String.fromCharCode(65+i)+' '+f(n)+'°').join(' · ');
    }
    if(state.tab===1||state.tab===4){
      if(state.tab===4&&state.error==='add'){
        const c=M.composite(state.kind,state.b,state.h),added=c.fills.reduce((n,p)=>n+M.area(p),0);
        art=polygon(c.outline)+c.fills.map(p=>polygon(p,'#f5cc89')).join('');
        message=state.b*state.h+' − '+f(added)+' = '+f(M.area(c.outline))+' cm² · '+T('錯式','Incorrect')+' '+state.b*state.h+' + '+f(added);
      }else{
        const p=M.simple(state.shape,state.b,state.h,state.a,state.s),A=M.area(p),P=p.reduce((n,v,i)=>n+M.distance(v,p[(i+1)%p.length]),0);
        art=formula(svg);if(state.shape==='compare')box=[-2,-2,30,21];
        const formulaText={rectangle:'b × h',square:'b × b',parallelogram:'b × h',triangle:'½ × b × h',trapezium:'½ × (a + b) × h'};
        message=show&&state.shape!=='compare'?formulaText[state.shape]+' = '+f(A)+' cm²':T('先預測。改變一個參數，看看面積如何變化。','Predict first. Change one parameter and observe what happens to area.');
        if(['triangle','trapezium','parallelogram'].includes(state.shape))message+=' · h = '+state.h+' cm · '+T('斜邊','Sloping side')+' = '+f(Math.hypot(state.shape==='parallelogram'?Math.min(state.b,Math.max(0,state.s)):state.s,state.h))+' cm';
        if(state.tab===4)message+=' <br>'+T('正確面積','Correct area')+' '+f(A)+' cm² · '+T('比較','Compare')+' '+({slant:f(state.b*Math.hypot(state.s,state.h))+' cm²',half:f(2*A)+' cm²',one:f(state.b*state.h/2)+' cm²',perimeter:f(P)+' cm',shear:T('只改偏移，底與垂直高不變。','Change the offset alone: base and perpendicular height stay fixed.')}[state.error]||'');
      }
    }
    if([2,3,5].includes(state.tab)){
      const c=state.tab===5?q.shape:M.composite(state.kind,state.b,state.h);
      box=[-3,-2,17,13];
      art=c.open?'<polyline points="'+c.outline.map(v=>v.join(',')).join(' ')+'" fill="none" stroke="#173042" stroke-width=".08"/>':polygon(c.outline);
      if((state.tab===2||state.tab===5&&q.type==='cut')){
        if(parts)art=parts.map((p,i)=>polygon(p,['#a9dcd2','#f5cc89'][i])).join('');
        art+=snapPoints(c.outline).map((v,i)=>'<circle data-snap="'+i+'" cx="'+v[0]+'" cy="'+v[1]+'" r=".16" fill="'+(selected===i?'#bf3e52':'#11695f')+'"/>').join('');
        if(state.tab===2)message=parts?parts.map(p=>f(M.area(p))).join(' + ')+' = '+f(M.area(c.outline))+' cm²<br>'+parts.map((p,i)=>(i+1)+': '+p.map((v,j)=>f(M.distance(v,p[(j+1)%p.length]))).join(', ')+' cm').join(' · '):T('選兩個邊界吸附點，切線須留在圖形內。','Select two boundary points. The segment must stay inside the figure.');
      }
      if(state.tab===3){
        art+=c.fills.map((p,i)=>polygon(p,fill||addedRegions.has(i)?'#f5cc89':'transparent','data-fill="'+i+'" stroke-dasharray=".12 .12"')).join('');
        message=T('先選填補區，再預測應加還是減。','Select the added region, then predict whether to add or subtract.');
        response.innerHTML=button('plus',T('加','Add'))+button('minus',T('減','Subtract'));
        if(show){const added=c.fills.reduce((n,p)=>n+M.area(p),0);message+=' · '+state.b*state.h+' − '+f(added)+' = '+f(M.area(c.outline))+' cm²';if(parts)message+=' · '+parts.map(p=>f(M.area(p))).join(' + ');}
      }
      if(state.tab===5){
        const prompts={identify:T('這是多邊形嗎？','Is this a polygon?'),height:T('哪一條是垂直高度？','Which is the perpendicular height?'),area:T('求圖形面積','Find the area'),inverse:T('面積是 '+f(M.area(c.outline))+' cm²，求高。','Area is '+f(M.area(c.outline))+' cm². Find the height.'),shaded:T('求陰影面積','Find shaded area'),cut:T('先選兩點作合法切割，再輸入面積。','Make a valid cut, then enter the area.'),strategy:T('先考慮分割或填補，再求面積。','Consider dissection or completion, then find the area.')};
        message=prompts[q.type];
        if(q.type==='height')art+=line([-2,0],[-2,q.h],'#bc3452','data-answer="vertical" stroke-width=".3"')+line([0,0],[-2,q.h],'#6551a8','data-answer="slant" stroke-width=".3"');
        else if(q.type==='identify')response.innerHTML=button('yes',T('是','Yes'))+button('no',T('否','No'));
        else response.innerHTML='<input id="answer" aria-label="'+T('答案','Answer')+'" type="number" step="any">'+button('check',T('提交','Submit'));
        if(q.type==='area'||q.type==='inverse')art+=text([q.b/2,-.55],'b = '+q.b)+(q.type==='area'?text([q.a/2-2,q.h+.6],'a = '+q.a)+'<g>'+altitude(-2,q.h,q.b)+text([-2.6,q.h/2+.6],q.h+' cm')+'</g>':'');
        if(c.fills)art+=text([q.b/2,-.6],q.b+' × '+q.h+' cm')+c.outline.map((p,i)=>text([p[0],p[1]-.25],'('+p.join(',')+')')).join('');
      }
    }
    const [x,y,w,h]=box;svg.setAttribute('viewBox',[x+w*(1-1/state.zoom)/2,y+h*(1-1/state.zoom)/2,w/state.zoom,h/state.zoom].join(' '));
    svg.innerHTML='<g transform="translate(0 '+(2*y+h)+') scale(1 -1)">'+art.replace(/<text x="([^"]+)" y="([^"]+)"([^>]*)>/g,(_,x,y,a)=>'<text x="'+x+'" y="'+(-Number(y))+'" transform="scale(1 -1)"'+a+'>')+'</g>';
    out.innerHTML=message+(result?'<br><b>'+result+'</b>':'');
  }
  function grade(ok){result=ok?T('正確。','Correct.'):T('再檢查圖形條件、垂直高或各部分是否重疊。','Check closure, perpendicular height and whether the regions overlap.');if(typeof q.answer==='number')result+=' · '+T('答案','Answer')+' '+f(q.answer)+(q.type==='inverse'?' cm':' cm²');draw();}
  lab.addEventListener('input',e=>{const key=e.target.dataset.key;if(!key||!e.target.validity.valid||e.target.value==='')return;state[key]=e.target.type==='number'||e.target.type==='range'?+e.target.value:e.target.value;result='';show=false;if(key==='example'||key==='n')resetPolygon();if(['angle','example'].includes(key)&&state.example==='rhombus')rhombus();if(['kind','b','h','level'].includes(key)){parts=null;selected=null;addedRegions.clear();}if(key==='level')q=M.question(state.level);draw();});
  function rhombus(){const a=state.angle*Math.PI/180,x=4*Math.cos(a),y=4*Math.sin(a);points=[[3,3],[7,3],[7+x,3+y],[3+x,3+y]];}
  lab.addEventListener('click',e=>{
    const snap=e.target.dataset.snap;
    if(snap!==undefined){const c=state.tab===5?q.shape:M.composite(state.kind,state.b,state.h),p=snapPoints(c.outline);if(selected===null)selected=+snap;else{parts=M.split(c.outline,p[selected],p[+snap]);selected=null;result=parts?T('合法切割','Valid cut'):T('切線須在內部，而且不能沿邊或穿過第三個邊界點。','The cut must stay inside and must not follow an edge or cross a third boundary point.');}draw();return;}
    if(e.target.dataset.fill!==undefined){const id=+e.target.dataset.fill;if(addedRegions.has(id))addedRegions.delete(id);else addedRegions.add(id);fill=false;draw();return;}
    if(e.target.dataset.answer){grade(e.target.dataset.answer===q.answer);return;}
    const action=e.target.dataset.do;if(!action)return;
    if(['zh','en','bi'].includes(action)){state.lang=action;ChapterFive.save(action);build();return;}
    if(action.startsWith('tab')){clearInterval(timer);timer=null;state.tab=+action.slice(3);state.zoom=1;show=false;result='';selected=null;if(state.tab===4){state.error='slant';state.shape='parallelogram';}build();return;}
    if(action==='check'){if(q.type==='cut'&&!parts){result=T('請先完成合法切割。','Make a valid cut before submitting.');draw();return;}const input=lab.querySelector('#answer');if(input.value==='')return;grade(Math.abs(+input.value-q.answer)<.001&&(q.type!=='cut'||!!parts));return;}
    if(action==='yes'||action==='no'){grade((action==='yes')===q.answer);return;}
    if(action==='next'){q=M.question(state.level);parts=null;selected=null;result='';}
    if(action==='predictRegular'){result=T('把菱形角度改離 90°，比較四條邊與四個角。','Change the rhombus angle away from 90° and compare its sides and angles.');state.example='rhombus';rhombus();build();return;}
    if(action==='labels')state.labels=!state.labels;
    if(action==='reveal')show=!show;
    if(action==='fill')fill=!fill;
    if(action==='plus'||action==='minus'){show=true;result=action==='minus'?T('正確，補上的部分須扣除。','Correct. Subtract the added region.'):T('大外框已包含新增部分。','The completed outline already includes the added region.');}
    if(action==='reset'){parts=null;selected=null;fill=false;addedRegions.clear();show=false;result='';}
    if(action==='zoomOut')state.zoom=Math.max(.6,state.zoom/1.2);
    if(action==='zoomIn')state.zoom=Math.min(2,state.zoom*1.2);
    if(action==='resetView')state.zoom=1;
    if(action==='play'){if(timer){clearInterval(timer);timer=null;}else{state.t=0;timer=setInterval(()=>{state.t=Math.min(1,state.t+.035);lab.querySelector('[data-key=t]').value=state.t;draw();if(state.t===1){clearInterval(timer);timer=null;}},30);}}
    draw();
  });
  lab.addEventListener('pointerdown',e=>{if(e.target.dataset.vertex===undefined)return;drag=+e.target.dataset.vertex;lab.querySelector('svg').setPointerCapture(e.pointerId);});
  lab.addEventListener('pointermove',e=>{
    if(drag===null)return;
    const svg=lab.querySelector('svg'),p=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());
    if(state.example==='rhombus'){state.angle=Math.max(30,Math.min(150,Math.atan2(3+10-p.y-3,p.x-3)*180/Math.PI));rhombus();lab.querySelector('[data-key=angle]').value=Math.round(state.angle);}
    else points[drag]=[Math.max(0,Math.min(10,p.x)),Math.max(0,Math.min(10,10-p.y))];
    draw();
  });
  for(const event of ['pointerup','pointercancel'])lab.addEventListener(event,()=>drag=null);
  build();
})();
