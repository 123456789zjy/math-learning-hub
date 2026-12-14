(function(){
  'use strict';
  const P=PaperModel, R=GeometryRenderer;
  const f=n=>String(+n.toFixed(3)), exact=n=>Math.abs(+f(n)-n)<1e-8;
  const eq=n=>(exact(n)?' = ':' ≈ ')+f(n);
  const len=n=>(exact(n)?'':'≈ ')+f(n);
  const clamp=(v,a,b)=>Math.min(b,Math.max(a,v));
  const mid=(a,b)=>a.map((v,i)=>(v+b[i])/2);
  const xy=p=>p.slice(0,2).join(',');
  const label=(p,t,attrs='')=>'<text x="'+p[0]+'" y="'+(p[1]+6)+'" text-anchor="middle" '+attrs+'>'+t+'</text>';
  const line=(a,b,color,w,extra='')=>'<path d="M'+xy(a)+'L'+xy(b)+'" stroke="'+color+'" stroke-width="'+w+'" fill="none" '+extra+'/>';
  function hit(a,b,attr){
    const dx=b[0]-a[0],dy=b[1]-a[1],distance=Math.hypot(dx,dy);
    if(distance<2)return '';
    const r=Math.min(12,distance*.22)/distance;
    const shift=(p,k)=>xy([p[0]-k*dy*r,p[1]+k*dx*r]);
    return '<path d="M'+shift(a,1)+'L'+shift(b,1)+'L'+shift(b,-1)+'L'+shift(a,-1)+'Z" fill="transparent" '+attr+'/>';
  }
  const button=(id,name,pressed)=>'<button data-action="'+id+'"'+(pressed==null?'':' aria-pressed="'+pressed+'"')+'>'+name+'</button>';
  const band=body=>'<div class="band54">'+body+'</div>';
  const math=text=>'<div class="math">'+text+'</div>';
  const sum=text=>'<div class="sum54">'+text+'</div>';
  const grip=(p,key,color,sign)=>'<g data-drag="'+key+'"><circle cx="'+p[0]+'" cy="'+p[1]+'" r="23" fill="transparent"/>'+
    '<circle cx="'+p[0]+'" cy="'+p[1]+'" r="14" fill="'+color+'" stroke="#fff" stroke-width="2"/>'+
    '<path d="'+sign+'" transform="translate('+xy(p)+')" fill="none" stroke="white" stroke-linecap="round" stroke-width="2"/></g>';
  const field=(k,title,v,min,max,step=.5)=>'<div class="row54"><span>'+title+'</span><input aria-label="'+title+'" data-key="'+k+
    '" type="range" min="'+min+'" max="'+max+'" step="'+step+'" value="'+v+'"><input aria-label="'+title+'" data-num="'+k+
    '" type="number" min="'+min+'" max="'+max+'" step="'+step+'" value="'+v+'"></div>';
  function render({s,T,tab,root,save,cancel,active}){
    const $=sel=>root.querySelector(sel);
    const paint=tab===0,fold=tab===1,strip=tab===2,errorLab=tab===7;
    const v=s.view[errorLab?0:tab];
    const from=()=>s.reverse?(s.from+1)%g.n:s.from;
    const names={triangle:T('直角三角形','Right triangle'),rectangle:T('長方形','Rectangle'),square:T('正方形','Square'),
      trapezium:T('直角梯形','Right trapezium'),parallel:T('平行四邊形','Parallelogram'),
      pentagon:T('正五邊形','Regular pentagon'),hexagon:T('正六邊形','Regular hexagon'),notch:T('缺角底','Notched base')};
    const claims={base:T('兩端只算一次？','Count the ends once?'),open:T('開口盒仍算兩底？','Two ends on an open box?'),
      perimeter:T('用底面積作帶長？','Base area as strip length?'),volume:T('容量就是紙量？','Capacity as paper area?'),
      edge:T('側棱就是柱高？','Is a lateral edge the height?'),oblique:T('斜柱也可直接用 Ph？','Does Ph work for oblique prisms?')};
    const choose=(key,name,options,value)=>'<label class="label54">'+name+'<select data-key="'+key+'">'+
      Object.entries(options).map(([k,l])=>'<option value="'+k+'"'+(String(value)===k?' selected':'')+'>'+l+'</option>').join('')+'</select></label>';
    let g=P.model(s),halves=[],motion=null,gesture,edit,projections={},observer;
    const pointers=new Map();
    const segName=(i,top=false)=>P.vertex(i+(top?g.n:0),g.n)+P.vertex((i+1)%g.n+(top?g.n:0),g.n);
    const walkName=i=>s.reverse?P.vertex((i+1)%g.n,g.n)+P.vertex(i,g.n):segName(i);
    const orderedSides=()=>P.order(g.n,strip?s.from:s.cut,strip&&s.reverse);
    const focusName=(e)=>faceName(e.id)+' · '+e.name;
    const faceName=id=>v.roles?id<2?'B'+(id+1):'S'+(id-1):'F'+(id+1);
    const disclose=(k,z,e)=>button('display-'+k,T(z,e),!!v[k]);
    function endpoints(){
      const available=P.order(g.n,0);
      return choose('cut',T('剪口','Seam'),available.map(i=>P.vertex(i,g.n)+P.vertex(i+g.n,g.n)),s.cut)+
        [0,1].filter(i=>i!==s.missing).map(j=>choose(j?'top':'bottom',j?T('上底鉸邊','Top hinge'):T('下底鉸邊','Lower hinge'),
          available.map(i=>segName(i,!!j)),j?s.top:s.bottom)).join('');
    }
    function rememberDetails(){
      root.querySelectorAll('details').forEach(el=>{s.expanded[el.id]=el.open;});
    }
    function build(){
      rememberDetails();
      const lock=s.t>0&&fold;
      const ask=paint?T('看得見的面都塗好了，還有漏掉的嗎？','If we paint every face we can see, have we missed any?'):
        fold?T('沿哪一條棱剪開？摺回時，哪兩條邊會再碰在一起？','Where should we cut? Which two edges will meet again?'):
        strip?T('沿底面走一圈，走過的路成了紙帶的哪一邊？','Trace the base. Which dimension of the strip have we walked?'):
        T('請指着圖，說明這個做法哪裏有問題。','Point to the part that makes this claim fail.');
      const dimensions=field('w',s.kind==='trapezium'?T('長底','Long edge'):['pentagon','hexagon'].includes(s.kind)?T('外接圓直徑','Diameter'):T('底邊','Base edge'),s.w,2,10)+
        (['pentagon','hexagon','square'].includes(s.kind)?'':field('d',T('底內高','Base altitude'),s.d,2,8))+
        field('h',T('柱高','Height'),s.h,1,12);
      const group=paint?band(button('paint',T('塗面','Paint'),s.mode==='paint')+button('remove',T('抽走一底','Remove an end'),s.mode==='remove')+
        button('clear',T('洗去顏色','Clear paint'))):
        fold?'<div class="tip54">'+T('拖橙色把手展開。閉合時可點側棱換剪口，點底邊換鉸位。','Pull the orange handle. When closed, tap a side edge to cut or an end edge to hinge.')+'</div>':
        strip?band(disclose('strip','顯示側面帶','Show strip')+button('reverseWalk',T('反向','Reverse walk'),s.reverse)+button('cleanWalk',T('清除足跡','Clear trail'))):
        choose('claim',T('說法','Claim'),claims,s.claim);
      const foldBar=(fold||strip)?'<div id="motion54">'+field('t',T('展開 %','Open %'),s.t,0,100,1)+band(
        button('stepBack','−25%')+button('reverse',T('摺回','Fold'))+button('play',T('展開','Unfold'))+button('step','＋25%'))+'</div>':'';
      const mainTools=band((paint?disclose('gaps','找漏面','Find gaps'):'')+
        (!errorLab?disclose('roles','底面與側面','Face roles'):'')+
        (fold?disclose('letters','頂點','Vertices')+disclose('hinges','鉸線','Hinges'):'')+
        (fold||strip?disclose('measureNet','尺寸','Measures'):'')+
        (strip?disclose('inner','底內高','Base altitude'):'')+
        disclose('details',paint?'已塗面積':errorLab?'驗證':'面積算式',paint?'Painted area':errorLab?'Check claim':'Area'));
      const tools=(fold?'<details id="access54"><summary>'+T('選面與配邊','Select faces and edges')+'</summary>':'')+
        '<div id="face-tools" class="band54"></div>'+
        (paint?'<div id="removed54"></div>':fold?'<div id="matches54"></div></details>':strip?
        choose('from',T('起始邊','Start edge'),P.order(g.n,0).map(walkName),s.from):'');
      const options=fold?'<details id="hinge54"><summary>'+T('選擇剪口及鉸邊','Choose cut and hinges')+'</summary><fieldset '+(lock?'disabled':'')+'>'+endpoints()+'</fieldset></details>':'';
      root.classList.add('paper');
      root.innerHTML='<h2>'+ask+'</h2><div class="visual"><div id="views">'+
        '<svg id="main-view" tabindex="0" role="group" aria-label="'+T('可拖轉立體','Rotate with drag or arrow keys')+'"></svg>'+
        (strip?'<svg id="net-view" tabindex="0" aria-label="'+T('側面帶','Lateral strip')+'" hidden></svg>':'')+'</div>'+
        '<div class="band54 cam54">'+button('iso',T('等軸測','Iso'))+button('front',T('正面','Front'))+button('side',T('側面','Side'))+
        button('topView',T('頂面','Top'))+(fold?button('flat',T('正看紙帶','Face strip')):'')+button('pan',T('移圖','Pan'),s.pan)+
        button('out','−')+button('in','＋')+button('home',T('重設視角','Reset view'))+'</div></div>'+
        '<aside>'+choose('kind',T('底形','Base'),names,s.kind)+group+
        (strip?'<div class="tip54">'+T('沿底邊滑動或點選側面。拖柱頂只改柱高。','Trace a rim or tap a side. Pull the top to change the height.')+'</div>':'')+
        foldBar+mainTools+'<div class="error54" role="alert"></div></aside><output aria-live="polite"></output><div class="extras54">'+tools+options+
        '<details id="dims54"><summary>'+T('調整尺寸','Dimensions')+' (cm)</summary>'+dimensions+
        (errorLab&&g.s?field('shift',T('平移','Offset'),s.shift,1,6):'')+'</details></div>';
      root.querySelectorAll('details').forEach(el=>{
        el.open=!!s.expanded[el.id];el.ontoggle=()=>{if(el.isConnected)s.expanded[el.id]=el.open;};
      });
      draw();
    }
    function draw(){
      if(!active())return;
      g=P.model(s);
      halves=P.seams(g.n,s);
      projections={};
      if(strip)$('#net-view').toggleAttribute('hidden',!v.strip);
      diagram($('#main-view'),false);
      if(strip&&v.strip)diagram($('#net-view'),true);
      if(strip)$('[data-action=display-strip]').setAttribute('aria-pressed',String(!!v.strip));
      root.querySelectorAll('[data-key],[data-num]').forEach(el=>{
        const k=el.dataset.key||el.dataset.num;
        if(el!==edit&&String(s[k])!==el.value)el.value=s[k];
      });
      const show=k=>root.querySelector('[data-action="'+k+'"]');
      if(fold||strip){
        if(fold)$('fieldset').disabled=!!s.t;
        show('play').textContent=motion?T('暫停','Pause'):T('展開','Unfold');
        show('step').disabled=s.t===100;show('stepBack').disabled=s.t===0;
        show('display-measureNet').disabled=s.t!==100||strip&&!v.strip;
      }
      const error={support:T('新底形不支承原鉸邊，請重新選擇。','The old hinge cannot support this base. Choose another.'),shape:T('面數改變，已清除舊側面的記號。','The face count changed. Previous side marks were cleared.'),
        hinge:T('這條邊兩側都有底面，摺開時會重疊。請選外緣。','The base lies on both sides of this edge. Choose a supporting edge to avoid overlap.'),
        side:T('這樣會開在側面。請選其中一個底面。','That opens a side. Select one of the two ends.'),
        invalid:T('請按指定範圍及步幅輸入。','Check the range and step size.'),
        missing:T('這個底面已經移走。','This end has been removed.')}[s.error];
      $('.error54').textContent=error||'';
      if(!errorLab){
        const html=strip?P.order(g.n,s.from,s.reverse).map(i=>button('walk-'+i,walkName(i),s.trace.includes(i))).join(''): g.faces.map((_,i)=>'<button data-pick="'+i+'" data-face="'+i+'" aria-pressed="'+(strip?s.trace.includes(i-2):s.ink.includes(i))+'"'+(s.missing===i?' disabled':'')+'>'+
          faceName(i)+(s.ink.includes(i)&&!strip?' ✓':'')+'</button>').join('');
        if($('#face-tools').innerHTML!==html)$('#face-tools').innerHTML=html;

        if(paint)$('#removed54').innerHTML=s.missing<0?'':button('replace',T('放回','Restore')+' '+faceName(s.missing));
        if(fold){
          const items=halves.filter(h=>h.cut);
          $('#matches54').innerHTML=s.t>0?'<div class="tip54">'+T('點兩條剪開的邊，看看能否接回。','Pick two cut edges to test a join.')+'</div>'+
            band(items.map((h,i)=>button('pair-'+h.token,focusName(h),s.match.includes(h.token))).join('')+button('unpair',T('清除','Clear'))):'';
        }

      }
      output();
    }
    function formula(){
      const ends=s.missing<0?2:1,side=g.P*g.h,all=side+ends*g.B;
      const shown=orderedSides().map(i=>g.edges[i]*g.h);
      return sum(math('B'+eq(g.B)+' cm²')+math((shown.every(exact)?shown.map(f).join(' + ')+eq(side)+' cm²<br>':'')+
        'Ph'+(exact(g.P)?' = '+f(g.P)+' × '+s.h:'')+eq(side)+' cm²')+
        math((ends===2?'2':'')+'B + Ph'+eq(all)+' cm²')+
        '<small>'+T(ends===2?'封閉直稜柱':'直柱，移去一底',ends===2?'Closed right prism':'Right prism with one end removed')+'</small>');
    }
    function output(){
      let html='';
      if(paint){
        html=T('已塗','Painted')+' '+s.ink.length;
        if(s.missing>=0)html+=' · '+T('開口','Opening')+' '+faceName(s.missing);
        if(s.mode==='remove')html+=' · '+T('點一個底面開口。','Tap an end to open it.');
        if(v.gaps){
          const gaps=g.faces.flatMap((_,i)=>s.ink.includes(i)||i===s.missing?[]:[faceName(i)]);
          html+='<br>'+T('漏面','Unpainted')+' '+(gaps.join(' · ')||T('沒有','None'));
        }
        if(v.details)html+=sum(s.ink.map(i=>faceName(i)+eq(P.area(g,i))).join(' · ')+math(
          T('已塗面積','Painted area')+eq(s.ink.reduce((a,i)=>a+P.area(g,i),0))+' cm²'));
      }else if(errorLab){
        const a=g.T-g.B;
        if(v.details){
          if(g.s)html=math('h = '+s.h+' cm · e'+eq(Math.hypot(s.h,g.s))+' cm')+
            T('沿垂線量兩底的距離。斜柱的側面並非全是高為 h 的長方形，不能直接用 Ph。','Measure the perpendicular distance. The side faces here are not all rectangles of height h. The Ph rule does not apply.');
          else html=({base:T('只算一底漏了另一端。','One end is missing.')+math('B + Ph'+eq(a)+' cm²'),
            open:T('盒口沒有紙，只保留另一底。','No paper across the opening. Count just the other end.')+math('B + Ph'+eq(a)+' cm²'),
            perimeter:T('帶長沿着底面外周。面積不能當長度。','Trace the outside. An area cannot be the length of the strip.'),
            volume:T('容量要數立方單位。紙量要數平方單位。','Capacity counts cubic units. Paper covers square units.')+math('Bh'+eq(g.V)+' cm³')})[s.claim]+
            math(T('封閉','Closed')+' · 2B + Ph'+eq(g.T)+' cm²');
        }
      }else{
        if(strip&&s.trace.length)html=s.trace.map(walkName).join(' → ');
        if(strip&&v.inner&&s.kind==='parallel'&&s.w<=3)html+='<br>'+(s.w<3?
          T('垂足在底邊的延長線上。紫線是高，不是周界的一部分。','The foot lies on the extended base. The purple height is outside the perimeter.'):
          T('垂足在底邊的端點上。紫線是高，不屬於周界。','The altitude ends at a vertex. It is not a boundary edge.'));
        else if(strip&&v.inner)html+='<br>'+T(['triangle','trapezium'].includes(s.kind)?'這條高也在外周上，只沿這裏走一次。':s.kind==='parallel'?'這條紫線在面內，沿周界不會經過它。':'這裏只追蹤外周，試換平行四邊形。',['triangle','trapezium'].includes(s.kind)?'Here the altitude is a boundary edge. Count it once.':s.kind==='parallel'?'The purple altitude lies inside the base. It is not on the perimeter.':'Follow the boundary. Try the parallelogram.');
        if(fold&&s.t>0&&!s.match.length&&!projections['main-view']?.edgeOn)html=T('點兩條剪開的邊，試試摺回時能否相接。','Tap two loose edges. Will they meet when folded?');
        if(fold&&s.match.length===1)html=!s.t?T('再展開，選第二條剪邊。','Open the net again to choose the second edge.'):T('已選一條邊，請選另一條。','One edge selected. Pick another.');
        if(fold&&s.match.length===2)html=P.matched(halves,s.match)?
          T('同一條原棱，摺回時兩端都吻合。','One original edge. Both ends coincide when folded.'):
          T('來自不同的棱。等長也未必能接回。','Different original edges. Equal lengths alone do not guarantee a match.');
        if(v.measureNet&&s.t===100&&(!strip||v.strip)){
          const list=orderedSides().map(i=>g.edges[i]);
          html+=math('P = '+(list.every(exact)?list.map(f).join(' + ')+eq(g.P):list.map((_,i)=>'ℓ'+('₁₂₃₄₅₆'[i])).join(' + ')+eq(g.P))+' cm');
        }
        if(v.details)html+=formula();
      }
      const tip=projections['main-view']?.tip;
      $('output').innerHTML=(tip?'<div class="tip54">'+tip+'</div>':'')+html;
    }
    const ringXY=ring=>ring.map(xy).join(' ');
    const facing=()=>Math.atan2(g.p[(s.cut+1)%g.n][1]-g.p[s.cut][1],g.p[(s.cut+1)%g.n][0]-g.p[s.cut][0]);
    function diagram(svg,bandOnly){
      const width=svg.clientWidth,height=svg.clientHeight;
      if(!width||!height)return;
      svg.setAttribute('viewBox','0 0 '+width+' '+height);
      const state=bandOnly?{...s,cut:from()}:s;
      const opened=fold||bandOnly,progress=opened?s.t:0;
      const model=opened?P.layout(g,state):g;
      const omit=bandOnly?[0,1]:errorLab&&s.claim==='open'?[1]:[s.missing];
      const shape=m=>({faces:m.faces.filter((_,id)=>!omit.includes(id))});
      const netAngle=Math.atan2(g.p[(state.cut+1)%g.n][1]-g.p[state.cut][1],g.p[(state.cut+1)%g.n][0]-g.p[state.cut][0]);
      const cam=bandOnly?{yaw:netAngle+(s.reverse?Math.PI:0),pitch:-.5*(1-s.t/100),zoom:.88}:s.cam;
      const frames=[shape(model)];
      // One scale for the entire unfolding. Recentre each projected footprint
      // without snapping to a different camera at the last frame.
      if(opened)for(let i=0;i<=100;i+=5)frames.push(shape(P.layout(g,state,i)));
      const frame=PrismScene.frame(frames,cam,width,height);
      const view=frame.view(frames[0]),pr=view.project,pts=model.faces.map(r=>r.map(pr));
      const edgeOn=fold&&s.t===100&&Math.abs(Math.cos(cam.pitch)*Math.cos(cam.yaw-netAngle))<.12;
      const projection=projections[svg.id]={pr,scale:frame.scale,pts,edgeOn};
      if(edgeOn)projection.tip=T('紙帶正側向你。轉動圖形或按「正看紙帶」再配邊。','The net is edge-on. Rotate it or choose Face strip to match edges.');
      const patterned=paint||fold,omitted=omit.some(i=>i>=0);
      const marks=(id,ring)=>{
        let ink='';
        if((paint||fold)&&omitted&&!R.facesViewer(model.faces[id],cam))
          return '<polygon pointer-events="none" data-inner-face="'+id+'" points="'+ringXY(ring)+'" stroke="#52687f" fill="#dfeaf3"/>';
        const pattern=patterned&&s.ink.includes(id)?'paint54':paint&&v.gaps?'gap54':
          errorLab&&v.details&&s.claim==='base'&&id===1?'gap54':null;
        if(pattern)ink='<polygon pointer-events="none" points="'+ringXY(ring)+'" fill="url(#'+pattern+')" />';
        if(strip&&s.trace.includes(id-2))ink+='<polygon pointer-events="none" points="'+ringXY(ring)+'" fill="#ffdc98" stroke="#a5580c" stroke-width="3"/>';
        if(edgeOn||!fold&&(!strip||bandOnly))return ink;
        for(const half of halves.filter(e=>e.id===id)){
          const a=ring[half.k],b=ring[(half.k+1)%ring.length];
          if(strip){
            if(!half.vertical&&half.lid===1){
              const traced=s.trace.includes(half.edge);
              ink+=line(a,b,traced?'#944708':'#076b62',traced?5:3,'pointer-events="none"')+
                hit(a,b,'data-trace="'+half.edge+'"');
            }
            continue;
          }
          const pickIndex=s.match.indexOf(half.token);
          if(pickIndex!==-1){
            ink+=line(a,b,pickIndex?'#6440ae':'#ae4306',5,'pointer-events="none"')+
              (pickIndex?line(a,b,'#fff',1.8,'stroke-dasharray="5 4" pointer-events="none"'):'');
          }else if(half.hinge&&v.hinges)ink+=line(a,b,'#086b60',4,'stroke-dasharray="7 4" pointer-events="none"');
          else if(half.vertical&&half.cut)ink+=line(a,b,'#af540c',4,'stroke-dasharray="6 3" pointer-events="none"');
          if(!s.t||half.cut)ink+=hit(a,b,'data-edge="'+half.token+'"');
        }
        return ink;
      };
      const showRoute=strip&&(s.trace.length||v.strip);
      const labels=edgeOn?null:(v.roles||showRoute)?g.faces.map((_,i)=>{
        if(showRoute&&i>=2)return walkName(i-2);
        return v.roles?faceName(i):null;
      }):null;
      const used=[];
      const handle=fold?mid(pts[s.cut+2][2],mid(pts[s.cut+2][1],pts[s.cut+2][2])):null;
      if(handle){
        handle[0]=clamp(handle[0],19,width-19);handle[1]=clamp(handle[1],19,height-19);
        used.push([handle[0],handle[1],18]);
      }
      let art='<defs><pattern id="paint54" width="9" height="9" patternTransform="rotate(35)" patternUnits="userSpaceOnUse"><path d="M1 0V9" stroke="#895117" stroke-width="2" opacity=".55"/></pattern>'+
        '<pattern id="gap54" width="14" height="14" patternUnits="userSpaceOnUse"><circle cx="6" cy="6" r="2.8" fill="#ad364a"/></pattern></defs>';
      art+=view.draw({model,omit,paper:!!progress||omitted,panelInk:marks,labels,labelBoxes:used,roles:!!v.roles,
        selected:patterned?s.ink:[],highlight:strip?s.trace.at(-1)+2:null});
      if(edgeOn){
        for(const [i,ring] of pts.entries())if(!omit.includes(i))art+='<polygon fill="none" points="'+ringXY(ring)+'" stroke="#244259" stroke-width="2"/>';
      }
      if((paint||fold)&&s.missing>=0&&progress===0&&R.facesViewer(g.faces[s.missing],cam)){
        art+='<polygon data-opening="'+s.missing+'" fill="none" stroke="#156b65" points="'+ringXY(pts[s.missing])+'" stroke-width="4" stroke-dasharray="6 5" pointer-events="none"/>';
      }
      function annotate(anchor,txt,attr='',offset=[0,-18]){
        const half=txt.length*5.5+5,center=[anchor[0]+offset[0],anchor[1]+offset[1]];
        const candidate=(x,y)=>x>=half+2&&x<=width-half-2&&y>=12&&y<=height-12&&
          used.every(([u,v,r])=>Math.abs(x-u)>r+half+2||Math.abs(y-v)>26);
        let pos=candidate(...center)?center:null;
        for(let r=15;r<width&&!pos;r+=10)for(let j=0;j<12;j++){
          const x=center[0]+r*Math.cos(j*Math.PI/6),y=center[1]+r*Math.sin(j*Math.PI/6);
          if(candidate(x,y)){pos=[x,y];break;}
        }
        if(!pos)return;
        used.push([...pos,half]);
        if(Math.hypot(pos[0]-anchor[0],pos[1]-anchor[1])>24)art+=line(anchor,pos,'#536b80',1.2);
        art+=label(pos,txt,attr);
      }
      if(opened&&!edgeOn&&v.measureNet&&s.t===100){
        const order=P.order(g.n,bandOnly?s.from:s.cut,bandOnly&&s.reverse);
        const i=order[0]+2,[q,p,r]=model.faces[i];
        const a=pr(p),b=pr(r);
        art+=line(a,b,'#a7520e',3)+view.rightAngle(p,r,q);
        annotate(mid(a,b),f(g.h)+' cm','data-net-measure="height"',[a[0]>width/2?32:-32,0]);
        for(const j of order){
          const side=pts[j+2];
          const toward=mid(side[2],side[3])[1]>mid(side[0],side[1])[1]?1:-1;
          const onHinge=fold&&s.missing!==0&&j===s.bottom;
          annotate(mid(side[0],side[1]),len(g.edges[j])+' cm','data-net-measure="width"',[0,onHinge?toward*26:-toward*16]);
        }
      }
      if(fold){
        art+=grip(handle,'t','#a55300','M-9 0H9M-4 -5L-9 0L-4 5M4 -5L9 0L4 5');
        if(!edgeOn&&(v.letters||s.match.length)){
          const done=[];
          for(const e of halves){
            const ring=pts[e.id],a=ring[e.k],b=ring[(e.k+1)%ring.length];
            if(!v.letters&&!s.match.includes(e.token))continue;
            for(const [p,id] of [[a,e.a],[b,e.b]]){
              if(done.some(([t,u])=>id===t&&Math.hypot(p[0]-u[0],p[1]-u[1])<2))continue;
              if(view.hiddenAt(model.faces[e.id][p===a?e.k:(e.k+1)%ring.length]))continue;
              done.push([id,p]);
              annotate(p,P.vertex(id,g.n),'data-corner="'+id+'"',[0,-13]);
            }
          }
        }
      }
      if(strip&&!bandOnly){
        const crown=g.rows[1],top=crown.map(pr),i=top.reduce((k,p,j)=>p[1]<top[k][1]?j:k,0);
        const a=top[i],b=pr(g.rows[0][i]);
        if(Math.abs(a[1]-b[1])>14){
          art+=grip(a,'h','#a55300','M0 -9V9M-5 -4L0 -9L5 -4M-5 4L0 9L5 4');
        }
        if(Math.abs(Math.sin(cam.pitch))<.12&&(v.inner||showRoute))
          projection.tip=T('這個方向看不清底面，按「等軸測」或「頂面」追蹤底邊。','Choose Iso or Top to see the base outline.');
        else if(v.inner&&['triangle','trapezium','parallel'].includes(s.kind)){
          const tip=crown[s.kind==='triangle'?2:3],foot=[tip[0],g.h,0],corner=crown[1][0]===tip[0]?crown[0]:crown[1];
          if(s.kind==='parallel'&&s.w<3)art+=line(pr(crown[1]),pr(foot),'#6851bc',2,'stroke-dasharray="4 3" data-extension="base"');
          art+=line(pr(foot),pr(tip),'#6851bc',3,'stroke-dasharray="5 4"')+view.rightAngle(foot,tip,corner,'#6851bc');
          annotate(mid(pr(foot),pr(tip)),f(s.d)+' cm','',[18,0]);
        }
      }
      if(errorLab&&v.details&&g.s){
        const end=g.rows[1][0],start=g.rows[0][0],foot=[end[0],0,end[2]],base=[foot[0]-1.8,0,foot[2]];
        if(Math.abs(Math.cos(cam.pitch)*Math.cos(cam.yaw))<.15){
          projection.tip=T('這個角度看不清垂距。按「正面」比較柱高 h 和側棱 e。','Choose Front to distinguish the height h from the lateral edge e.');
        }else{
        art+=line(pr(start),pr(end),'#6851bc',3)+line(pr(start),pr(foot),'#a7520e',2,'stroke-dasharray="4 3"')+
          line(pr(foot),pr(end),'#a7520e',3,'stroke-dasharray="7 4"')+view.rightAngle(foot,end,base);
        annotate(mid(pr(foot),pr(end)),'h','',[18,0]);annotate(mid(pr(start),pr(end)),'e','',[-17,0]);
        }
      }
      svg.innerHTML=art;
    }
    function stop(){
      if(motion)cancelAnimationFrame(motion.id);
      motion=null;
    }
    function animate(sign){
      if(sign>0&&s.t===100)s.t=0;
      if(sign<0&&!s.t)s.t=100;
      const start=s.t;
      motion={};
      function tick(time){
        if(!motion||!active())return;
        motion.time??=time;
        s.t=clamp(Math.round(start+sign*(time-motion.time)/40),0,100);
        if(s.t===(sign===1?100:0))motion=null;
        else motion.id=requestAnimationFrame(tick);
        draw();
      }
      motion.id=requestAnimationFrame(tick);
    }
    function pick(id){
      if(strip){if(id>=2)walk(id-2);return;}
      if(errorLab)return;
      if(s.missing===id){s.error='missing';return;}
      if(paint&&s.mode==='remove'){
        if(id>1){s.error='side';return;}
        s.missing=id;s.ink=s.ink.filter(i=>i!==id);
        s.match=[];s.mode='paint';
      }else if(s.ink.includes(id))s.ink=s.ink.filter(i=>i!==id);
      else s.ink.push(id);
    }
    function walk(i){
      P.trace(s,g.n,i);v.strip=true;
      s.t=Math.round(100*s.trace.length/g.n);
    }
    function edge(token){
      const half=halves.find(h=>h.token===token);
      if(!half)return;
      if(s.t){
        if(!half.cut)return;
        if(s.match.length===2)s.match=[token];
        else if(s.match.includes(token))s.match=[];
        else s.match.push(token);
      }else changeSeam(half.vertical?'cut':half.lid?'top':'bottom',half.edge);
    }
    function changeSeam(key,i){
      if(s.t||i<0||i>=g.n)return;
      if(key!=='cut'&&!P.supports(g.p,i)){s.error='hinge';return;}
      s[key]=i;s.match=[];
    }
    function camera(key){
      if(key==='pan'){s.pan=!s.pan;return;}
      const c=s.cam;
      if(key==='in'||key==='out')c.zoom=clamp(c.zoom*(key==='in'?1.16:1/1.16),.55,3.2);
      else if(['front','side','home','iso','topView','flat'].includes(key)){
        Object.assign(c,R.isometric,{panX:0,panY:0});
        if(key!=='home'&&key!=='iso'){
          c.pitch=key==='topView'?-Math.PI/2:0;
          c.yaw=key==='side'?Math.PI/2:key==='flat'?facing():0;
        }
        s.pan=false;
      }
    }
    function action(key){
      const running=!!motion;
      stop();s.error='';
      if(key.startsWith('display-')){
        const k=key.slice(8);v[k]=!v[k];
      }else if(key==='clear'){s.ink=[];s.mode='paint';}
      else if(key==='paint'||key==='remove')s.mode=key;
      else if(key==='replace')s.missing=-1;
      else if(key==='unpair')s.match=[];
      else if(key.startsWith('pair-'))edge(key.slice(5));
      else if(key.startsWith('walk-'))walk(+key.slice(5));
      else if(key==='reverseWalk'||key==='cleanWalk'){
        if(key==='reverseWalk')s.reverse=!s.reverse;
        s.trace=[];s.t=0;
      }else if(['play','reverse','step','stepBack'].includes(key)){
        if(strip){v.strip=true;s.trace=[];}
        if(key==='play'||key==='reverse'){
          if(!running||key==='reverse')animate(key==='play'?1:-1);
        }else s.t=clamp(s.t+(key==='step'?25:-25),0,100);
      }else camera(key);
    }
    root.onclick=e=>{
      const el=e.target.closest('button');
      if(!el)return;
      const {action:k,pick:id}=el.dataset;
      if(!k&&id==null)return;
      rememberDetails();
      save();s.error='';
      if(k)action(k);else{stop();pick(+id);}
      const focus=k?'[data-action="'+k+'"]':'[data-pick="'+id+'"]';
      build();$(focus)?.focus({preventScroll:true});
    };
    root.oninput=e=>{
      const el=e.target,k=el.dataset.key||el.dataset.num;
      if(!k)return;
      rememberDetails();
      stop();s.error='';
      if(el.tagName==='SELECT'){
        save();
        if(k==='kind'){P.change(s,el.value);}
        else if(k==='claim'){s.claim=el.value;v.details=false;}
        else if(k==='from'){s.from=+el.value;s.t=0;s.trace=[];}
        else changeSeam(k,+el.value);
        build();$('[data-key="'+k+'"]')?.focus({preventScroll:true});return;
      }
      if(!el.value||!el.validity.valid){s.error='invalid';edit=el;draw();return;}
      if(edit!==el||!el.dataset.editing){save();edit=el;el.dataset.editing='1';}
      if(k==='t'&&strip){v.strip=true;s.trace=[];}
      s[k]=el.valueAsNumber;draw();
    };
    root.onchange=root.onfocusout=e=>{
      if(edit!==e.target)return;
      const input=edit;edit=null;
      delete input.dataset.editing;
      input.value=s[input.dataset.key||input.dataset.num];
    };
    const moveCam=(dx,dy,pan)=>{
      if(pan||s.pan){s.cam.panX+=dx;s.cam.panY+=dy;}
      else{s.cam.yaw+=dx*.011;s.cam.pitch+=dy*.011;}
    };
    const dist=()=>{const [a,b]=pointers.values();return Math.max(1,Math.hypot(a[0]-b[0],a[1]-b[1]));};
    root.onpointerdown=e=>{
      const svg=e.target.closest('#main-view,#net-view');
      if(!svg||e.button!==0||gesture&&gesture.svg!==svg||pointers.size===2)return;
      e.preventDefault();stop();
      const p=[e.clientX,e.clientY];
      pointers.set(e.pointerId,p);svg.setPointerCapture(e.pointerId);
      if(gesture){gesture.kind='pinch';gesture.dist=dist();gesture.moved=true;return;}
      const hit=e.target.closest('[data-face],[data-face-label],[data-edge],[data-drag],[data-trace]')?.dataset||{};
      const id=hit.face??hit.faceLabel;
      const kind=hit.drag||(hit.trace!=null?'walk':svg.id==='net-view'?'t':'camera');
      save();s.error='';
      const {pr}=projections[svg.id];
      gesture={kind,svg,origin:p,id,edge:hit.edge,start:s.t,h:s.h,dy:pr([0,1,0])[1]-pr([0,0,0])[1],moved:false};
      if(kind==='walk'){walk(+hit.trace);draw();}
    };
    root.onpointermove=e=>{
      if(!gesture||!pointers.has(e.pointerId))return;
      const [x,y]=pointers.get(e.pointerId),[ax,ay]=gesture.origin;
      const dx=e.clientX-ax,dy=e.clientY-ay;
      if(!gesture.moved&&Math.hypot(dx,dy)<4)return;
      pointers.set(e.pointerId,[e.clientX,e.clientY]);gesture.moved=true;
      if(gesture.kind==='pinch'){
        if(pointers.size<2)return;
        const d=dist();
        s.cam.zoom=clamp(s.cam.zoom*d/gesture.dist,.55,3.2);gesture.dist=d;
      }else if(gesture.kind==='t'){
        s.t=clamp(Math.round(gesture.start+dx*165/gesture.svg.clientWidth),0,100);
        if(strip)s.trace=[];
      }else if(gesture.kind==='h'){
        s.h=clamp(Math.round(2*(gesture.h+dy/gesture.dy))/2,1,12);
      }else if(gesture.kind==='walk'){
        const trace=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-trace]');
        if(trace)walk(+trace.dataset.trace);
      }else moveCam(e.clientX-x,e.clientY-y,e.shiftKey);
      draw();
    };
    root.onpointerup=e=>{
      if(!gesture||!pointers.delete(e.pointerId)||pointers.size)return;
      const last=gesture;gesture=null;
      if(!last.moved){
        if(last.edge)edge(last.edge);
        else if(last.id!=null)pick(+last.id);
        else if(last.kind==='t'&&fold)s.t=clamp(s.t+(s.t===100?-25:25),0,100);
      }
      build();
    };
    root.onpointercancel=root.onlostpointercapture=e=>{
      if(gesture&&pointers.has(e.pointerId)){gesture=null;pointers.clear();cancel();}
    };
    root.onwheel=e=>{
      if(!e.target.closest('#main-view'))return;
      e.preventDefault();save();camera(e.deltaY>0?'out':'in');draw();
    };
    root.onkeydown=e=>{
      if(!e.target.matches('#main-view,#net-view'))return;
      const key={Home:'home','+':'in','-':'out'}[e.key];
      if(!key&&!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key))return;
      e.preventDefault();save();
      if(key)camera(key);
      else moveCam(((e.key==='ArrowRight')-(e.key==='ArrowLeft'))*12,((e.key==='ArrowDown')-(e.key==='ArrowUp'))*12,e.shiftKey);
      draw();
    };
    build();
    observer=new ResizeObserver(()=>draw());
    observer.observe(root);
    const pause=()=>{if(document.hidden&&motion){stop();draw();}};
    document.addEventListener('visibilitychange',pause);
    return ()=>{stop();observer.disconnect();document.removeEventListener('visibilitychange',pause);};
  }
  window.SurfacePaper={initial:P.initial,render};
})();
