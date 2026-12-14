/* S1 5.1 · boundary and measurement. Coordinates are in cm, y points up. */
(function (root) {
  'use strict';
  const M = root.PolygonMath;
  const clamp = (n, a, b) => Math.max(a, Math.min(n, b));
  const equal = (a,b) => Math.abs(a-b) < 1e-7;
  const round = x => +x.toFixed(3);
  const rad = x => x*Math.PI/180;
  const along = (a,b,t) => a.map((x,i)=>x+(b[i]-x)*t);
  const add = (p,q) => p.map((x,i)=>x+q[i]);
  const diff = (p,q) => p.map((x,i)=>x-q[i]);
  const times = (p,k) => p.map(x=>x*k);
  const polar = a => [Math.cos(a),Math.sin(a)];
  const turn = ([x,y],a) => [x*Math.cos(a)-y*Math.sin(a),x*Math.sin(a)+y*Math.cos(a)];
  const cross = ([x,y],[u,v]) => x*v-y*u;
  const perp = ([x,y]) => [-y,x];
  const unit = p => times(p,1/(Math.hypot(...p)||1));
  const pointName = i => String.fromCharCode(65+i);
  const figures = ['regular','concave','rhombus','open','curve','crossed','rectangle'];
  const rigid = k => ['rectangle','rhombus'].includes(k);
  const start = (example='regular',n=5) => {
    const minimum = ['concave','crossed'].includes(example) ? 4 : 3;
    const bumped = n<minimum;
    n = clamp(Math.round(n),minimum,9);
    const points = Array.from({length:n},(_,i) => times(polar(Math.PI/2-i*2*Math.PI/n),4));
    if(example==='concave') points[1]=times(points[1],-.28);
    if(example==='crossed') [points[1],points[2]]=[points[2],points[1]];
    return {example,n,bumped,points,angle:65,width:4,bend:example==='curve'?2:0,
      gap:example==='open'?0.52:0};
  };
  function outline(model) {
    if(!rigid(model.example)) return model.points;
    const shift = model.example==='rectangle' ? [0,4] : times(polar(rad(model.angle)),4);
    return [[0,0],[model.width,0],add([model.width,0],shift),shift];
  }
  function inspect(m) {
    const p=outline(m);
    if(m.gap) return 'open';
    if(m.bend) return 'curve';
    // A point along an existing straight segment does not add a corner.
    const ids=p.map((_,i)=>i);
    for(let i=p.length-1; i>=0; i--){
      const a=p[(i+p.length-1)%p.length],b=p[i],c=p[(i+1)%p.length];
      if(p.some((v,j)=>j<i&&M.distance(v,b)<1e-7))return 'degenerate';
      const [x,y]=diff(a,b),[u,v]=diff(c,b);
      if(Math.abs(x*v-y*u)<1e-7 && x*u+y*v<0) ids.splice(i,1);
    }
    const corners=ids.map(i=>p[i]), report=M.classify(corners);
    return typeof report==='string' ? report : {...report,ids,corners};
  }
  function intersections(p) {
    const found=[];
    p.forEach((a,i)=>{
      const u=diff(p[(i+1)%p.length],a);
      for(let j=i+2;j<p.length;j++){
        if(i===0&&j===p.length-1)continue;
        const v=diff(p[(j+1)%p.length],p[j]), d=diff(p[j],a);
        const det=cross(u,v);
        if(Math.abs(det)<1e-7)continue;
        const t=cross(d,v)/det, r=cross(d,u)/det;
        if(t>=0&&t<=1&&r>=0&&r<=1)found.push(add(a,times(u,t)));
      }
    });
    return found;
  }
  // Keep the dependent dimension exact, even when it is not a half unit.
  function resize(m,axis,value){
    const other=axis==='w'?'h':'w';
    const area=m.w*m.h, sum=m.w+m.h;
    const fixedP=m.lock==='perimeter', fixedA=m.lock==='area';
    const low=fixedP ? sum-10 : fixedA ? area/10 : 1;
    const high=fixedP ? sum-1 : fixedA ? area : 10;
    const side=clamp(Math.round(value*2)/2,Math.max(1,low),Math.min(10,high));
    m[axis]=side;
    if(fixedP) m[other]=sum-side;
    if(fixedA) m[other]=area/side;
    if(m.lock==='square') m[other]=side;
  }
  const box = () => ({w:4,h:3,lock:'free'});
  function tiles({w,h},cols,rows) {
    const result=[];
    for(let x=0;x<Math.min(w,cols);x++) for(let y=0;y<Math.min(h,rows);y++){
      result.push([x,y,Math.min(1,w-x),Math.min(1,h-y)]);
    }
    return result;
  }
  function rope({w,h},length){
    const corners=M.rect(0,0,w,h), points=[corners[0]];
    for(let i=0;i<4&&length>0;i++){
      const next=corners[(i+1)%4], side=M.distance(corners[i],next);
      points.push(along(corners[i],next,Math.min(1,length/side)));
      length-=side;
    }
    return points;
  }
  const initial = mode => mode==='boundary'?start():box();
  const fresh = () => ({pick:null,rotation:0,zoom:1,cols:1,rows:1,thread:1});
  const pane = mode => ({model:initial(mode),view:fresh(),undo:[],redo:[]});
  const panes = {boundary:pane('boundary'),grid:pane('grid')};
  let mode='boundary';

  function mount(host,{T}){
    const nav = document.createElement('div');
    nav.className='head51';
    host.classList.add('boundary51');
    const board=document.createElementNS('http://www.w3.org/2000/svg','svg');
    const tools=document.createElement('div'),output=document.createElement('output');
    tools.className='tools51';
    output.setAttribute('aria-live','polite');
    host.replaceChildren(nav,board,tools,output);
    const events=new AbortController();
    const on=(el,event,callback,options={})=>el.addEventListener(event,callback,{signal:events.signal,...options});
    let current=panes[mode], model=current.model, view=current.view, drag, edit, camera;
    const $=selector=>host.querySelector(selector);
    const select=(key,label,options,value)=>'<select data-key="'+key+'" aria-label="'+label+'">'+
      Object.entries(options).map(([k,v])=>'<option value="'+k+'" '+(k===value?'selected':'')+'>'+v+'</option>').join('')+'</select>';
    const btn=(action,label,pressed,extra='')=>'<button data-do="'+action+'" '+
      (pressed==null?'':'aria-pressed="'+!!pressed+'" ')+extra+'>'+label+'</button>';
    const toggle=(action,label)=>btn(action,label,view[action]||false);
    const field=(key,label,min,max,step=1)=>'<label>'+label+'<input data-key="'+key+'" type="number" value="'+round(model[key])+
      '" min="'+min+'" max="'+max+'" step="'+step+'"></label>';
    const range=(key,label,max,value)=>'<label class="b51-range">'+label+'<input data-b51-range="'+key+'" type="range" min="0" max="'+max+'" value="'+value+'"></label>';
    const approx=x=>equal(x,round(x))?String(round(x)):'≈ '+round(x);
    const measure=x=>(equal(x,round(x))?' = ':' ≈ ')+round(x);
    function controls(){
      const grid=mode==='grid', k=model.example, c=k==='rhombus', rect=k==='rectangle';
      const prompt=grid?T('同一條繩圍出的長方形，能鋪一樣多的地磚嗎？','Does the same length of rope always enclose the same area?'):
        c?T('四條邊保持等長，四個角也一定相等嗎？','If all sides stay equal, must the angles be equal?'):
        rect?T('四個直角保持不變，哪個條件會改變？','Keep four right angles. What could change?'):
        T('把一點推進去，何時才不再是多邊形？','Push a point inwards. When does the figure stop being a polygon?');
      host.dataset.classroomActivity='51-'+mode;
      board.setAttribute('aria-label',grid?T('地磚和量繩','Tiles and rope'):T('拖動頂點，或用方向鍵移動','Drag a point or use the arrow keys'));
      nav.innerHTML='<div class="b51-pair">'+btn('boundary',T('邊界與內角','Boundary & angles'),!grid)+
        btn('grid',T('周界與面積','Perimeter & area'),grid)+'</div><strong>'+prompt+'</strong>';
      let html;
      if(!grid){
        html='<div class="b51-form">'+select('example',T('選擇圖形','Choose a figure'),Object.fromEntries(figures.map((k,i)=>[k,T('圖形 '+pointName(i),'Figure '+pointName(i))])),k)+
          (c?field('angle',T('夾角','Angle')+' (°)',30,150):rect?field('width',T('長','Length')+' (cm)',1,8,.5):field('n',T('點數','Points'),3,9))+'</div>';
        html+='<div class="b51-pair">'+btn('predictRegular',T('固定邊長','Fix sides'),c)+btn('fixAngles',T('固定直角','Fix angles'),rect)+'</div>';
        if(k==='curve'||k==='open') html+=btn('restore',k==='curve'?T('拉直曲邊','Straighten edge'):T('接合端點','Join ends'),null,model.gap||model.bend?'':'disabled');
        html+='<div class="b51-pair">'+toggle('labels',T('頂點標記','Labels'))+toggle('marks',T('等邊刻痕','Side ticks'))+
          toggle('arcs',T('內角弧','Angle arcs'))+toggle('measures',T('量度','Measures'))+'</div>'+
          toggle('reveal',T('辨認圖形','Classify figure'));
      }else{
        html=select('lock',T('哪個量保持不變？','What stays fixed?'),{
          free:T('自由改長闊','Free dimensions'),perimeter:T('固定周界','Fix perimeter'),area:T('固定面積','Fix area'),square:T('保持正方形','Keep square')
        },model.lock);
        html+='<div class="b51-form">'+field('w',T('長','Length')+' (cm)',1,10,'any')+
          (model.lock==='square'?'':field('h',T('闊','Width')+' (cm)',1,10,'any'))+'</div>';
        html+='<div class="b51-pair">'+toggle('tiles',T('鋪地磚','Lay tiles'))+toggle('rope',T('沿邊量度','Trace rope'))+'</div>';
        if(view.tiles)html+='<div class="b51-pair">'+btn('row',T('鋪一行','Lay one row'))+btn('all',T('鋪滿','Fill'))+'</div>';
        if(view.rope)html+=range('thread',T('拉繩','Pull rope'),100,Math.round(view.thread*100));
        html+='<div class="b51-pair">'+toggle('perimeter',T('周界算式','Perimeter'))+toggle('area',T('面積算式','Area'))+'</div>';
      }
      html+='<div class="b51-history">'+btn('undo',T('復原','Undo'),null,current.undo.length?'':'disabled')+
        btn('redo',T('重做','Redo'),null,current.redo.length?'':'disabled')+btn('reset',T('重設','Reset'))+'</div>';
      if(!grid)html+='<div class="b51-opt">'+btn('rotate',T('轉動','Rotate')+' 15°')+
        btn('zoomOut','−',null,'aria-label="'+T('縮小','Zoom out')+'"')+
        btn('zoomIn','＋',null,'aria-label="'+T('放大','Zoom in')+'"')+
        btn('resetView',T('復位','Reset view'))+'</div>';
      tools.innerHTML=html;
    }

    const ink='#173042', teal='#087a73', purple='#6851bc', ochre='#a7520e', red='#a82d48';
    function getCamera() {
      const w=board.clientWidth||320,h=board.clientHeight||260;
      const a=rad(view.rotation),grid=mode==='grid';
      let center=[0,0], extent=9.4/view.zoom;
      if(grid){
        // Use the same physical scale for every example, including 4 × 3 and 6 × 1.
        const k=Math.min((w-90)/10,(h-78)/10);
        return {w,h,a,k,origin:[(w-model.w*k)/2+18,(h+model.h*k)/2-12]};
      }
      const p=outline(model);
      const padding=28;
      if(rigid(model.example)){
        center=[2,2];
        const bounds=(model.example==='rhombus'?M.rect(-3.47,0,10.94,4):M.rect(0,0,8,4));
        const projected=bounds.map(v=>turn(diff(v,center),a));
        const maxX=Math.max(...projected.map(v=>Math.abs(v[0])));
        const maxY=Math.max(...projected.map(v=>Math.abs(v[1])));
        const k=Math.min((w-56)/(2*maxX),(h-56)/(2*maxY),Math.min(w,h)*view.zoom/7);
        const [x,y]=turn(center,a);
        return {w,h,k,a,origin:[w/2-k*x,h/2+k*y]};
      }
      const limits=p.map(v=>turn(v,a));
      if(model.bend){
        const from=limits.at(-1),to=limits[0],normal=unit(perp(diff(to,from)));
        limits.push(add(along(from,to,.5),times(normal,model.bend)));
      }
      const k=Math.min((Math.min(w,h)-padding*2)/extent,
        (w-2*padding)/(2*Math.max(...limits.map(v=>Math.abs(v[0])))),
        (h-2*padding)/(2*Math.max(...limits.map(v=>Math.abs(v[1])))));
      const [cx,cy]=turn(center,a);
      return {w,h,k,a,origin:[w/2-k*cx,h/2+k*cy]};
    }
    function project(p){
      const [x,y]=turn(p,camera.a);
      return add(camera.origin,[x*camera.k,-y*camera.k]);
    }
    function point(e){
      const {x,y}=new DOMPoint(e.clientX,e.clientY).matrixTransform(board.getScreenCTM().inverse());
      const [u,v]=diff([x,y],camera.origin);
      return turn([u/camera.k,-v/camera.k],-camera.a);
    }
    const path=(points,color=ink,width=2.5,attrs='')=>'<polyline points="'+points.join(' ')+'" fill="none" stroke="'+color+'" stroke-width="'+width+'" stroke-linejoin="round" stroke-linecap="round" '+attrs+'/>';
    const label=([x,y],value,color=ink)=>'<text x="'+clamp(x,15,camera.w-15)+'" y="'+clamp(y,15,camera.h-15)+'" fill="'+color+'" text-anchor="middle" dominant-baseline="central">'+value+'</text>';
    function handle([x,y],id,name,color=teal,selected=false,attrs=''){
      return '<g><circle cx="'+x+'" cy="'+y+'" r="'+(selected?10:8)+'" fill="'+color+'" stroke="#fff" stroke-width="2"/>'+
        '<circle data-b51="'+id+'" cx="'+x+'" cy="'+y+'" r="22" fill="transparent" tabindex="0" role="button" aria-label="'+name+'" '+attrs+'/></g>';
    }
    function angleArc(corners,i,degrees,sweep,picked,group){
      const n=corners.length, v=corners[i], u=diff(corners[(i+n-1)%n],v), t=diff(corners[(i+1)%n],v);
      const r=Math.min(29,.35*Math.min(Math.hypot(...u),Math.hypot(...t)));
      const a=add(v,times(unit(u),r)), b=add(v,times(unit(t),r));
      const arc=equal(degrees,90) ? 'L'+add(a,diff(b,v))+' L'+b : 'A'+r+' '+r+' 0 '+(degrees>180?1:0)+' '+sweep+' '+b;
      let art='<path data-b51-angle="'+i+'" d="M'+v+' L'+a+' '+arc+' Z" fill="'+purple+'" fill-opacity="'+(picked?.32:.14)+'"/>'+
        '<path d="M'+a+' '+arc+'" stroke="'+purple+'" stroke-width="'+(picked?3:2)+'" fill="none" '+
        (group===-1&&!picked&&!equal(degrees,90)?'stroke-dasharray="4 3"':'')+'/>';
      if(!equal(degrees,90))for(let j=1;j<=group&&r-j*5>9;j++){
        const rr=r-j*5;
        art+='<path d="M'+add(v,times(unit(u),rr))+' A'+rr+' '+rr+' 0 '+(degrees>180?1:0)+' '+sweep+' '+add(v,times(unit(t),rr))+'" stroke="'+purple+'" stroke-width="2" fill="none"/>';
      }
      return art;
    }
    function matches(values){
      const groups=[];
      values.forEach((v,i)=>{
        let group=groups.find(g=>equal(values[g[0]],v));
        if(!group)groups.push(group=[]);
        group.push(i);
      });
      return groups.filter(g=>g.length>1);
    }
    function ticks(corners,lengths){
      let html='';
      matches(lengths).forEach((g,id)=>g.forEach(i=>{
        const a=corners[i], b=corners[(i+1)%corners.length], tangent=unit(diff(b,a)), across=times(perp(tangent),7);
        for(let j=0;j<=id;j++){
          const mid=add(along(a,b,.5),times(tangent,(j-id/2)*5));
          html+=path([diff(mid,across),add(mid,across)],ochre,2.8,'data-b51-tick="'+i+'"');
        }
      }));
      return html;
    }
    function diagnosis(info,p) {
      const messages=[];
      if(model.bumped)messages.push(T('這個例子最少需要四點，已改用四點。','This example needs at least four points. Now using four.'));
      if(typeof info==='string'){
        const reason={
          crossed:T('邊界有交叉或重疊。拖開相交的邊再檢查。','Edges cross or overlap. Move one crossing edge away.'),
          curve:T('彎曲部分不是直線段。','The curved part is not a straight segment.'),
          open:T('兩端還未接合，不能圍出封閉區域。','The two ends do not meet, leaving a gap.'),
          degenerate:T('點重合或全在同一直線上，無法圍成多邊形。','Points coincide or lie on one line. Move a point away.')
        };
      if(view.reveal || view.pick!=null || view.arcs || view.measures || view.marks)messages.push('<span class="bad">'+reason[info]+'</span>');
      }else{
        const {lengths,angles,ids,regular,concave}=info;
        const j=ids.indexOf(view.pick);
        if(ids.length<p.length && (view.reveal||view.pick!==null||view.measures)) messages.push(T('同一直邊上的中途點不多算一個頂點。','A point along a straight side adds no corner.'));
        if(view.reveal){
          const sameSides=lengths.every(v=>equal(v,lengths[0])), sameAngles=angles.every(v=>equal(v,angles[0]));
          const name=regular?T('正多邊形','Regular polygon'):concave?T('凹多邊形','Concave polygon'):T('非正的凸多邊形','Convex, not regular');
          messages.push('<strong>'+name+'</strong> · '+T(ids.length+' 條邊',ids.length+' sides')+' · '+
            (sameSides?T('各邊等長','Equal sides'):T('邊長不全相等','Unequal sides'))+' · '+
            (sameAngles?T('各角相等','Equal angles'):T('內角不全相等','Unequal angles')));
        }
        if(j>=0){
          const previous=(j+ids.length-1)%ids.length;
          const a=pointName(ids[previous]),b=pointName(view.pick),c=pointName(ids[(j+1)%ids.length]);
          messages.push('<span class="math">'+a+b+(view.measures?measure(lengths[previous])+' cm':'')+' · '+b+c+
            (view.measures?measure(lengths[j])+' cm':'')+' · ∠'+a+b+c+(view.measures?measure(angles[j])+'°':'')+'</span>');
        }else if(view.measures){
          const list=(values,suffix,side)=>values.map((v,i)=>(side?'':'∠')+pointName(ids[i])+(side?pointName(ids[(i+1)%ids.length]):'')+
            measure(v)+suffix).join(' · ');
          messages.push(list(lengths,' cm',true),list(angles,'°',false));
        }
      }
      if(!messages.length)messages.push('<span class="hint51">'+(model.gap?T('把橙點拖到端點。','Drag the orange point to the end.'):
        model.bend?T('拖動橙點，試試改變這段邊界。','Drag the orange point to change this edge.'):
        model.example==='rhombus'?T('拖上方的點，觀察相鄰兩邊和內角。','Drag an upper point to inspect its two sides and angle.'):
        model.example==='rectangle'?T('拖右邊改變長度，闊度保持 4 cm。','Drag the right side. The width stays 4 cm.'):
        T('拖動一點改形，輕點一角看相鄰兩邊。','Drag to reshape. Tap a corner to see its two sides.'))+'</span>');
      return messages.join('<br>');
    }
    function boundary(){
      const p=outline(model), screen=p.map(project), info=inspect(model);
      const a=screen.at(-1), b=screen[0], mid=along(a,b,.5);
      const {origin,k}=camera;
      let art='<g transform="translate('+origin+') scale('+k+' '+(-k)+') rotate('+view.rotation+')">';
      if(!model.gap&&!model.bend)art+='<polygon points="'+p.join(' ')+'" stroke="'+ink+'" stroke-width="2.7" vector-effect="non-scaling-stroke" stroke-linejoin="round" fill="'+(typeof info==='string'?'none':'#b7e3d9')+'"/>';
      art+='</g>';
      let extra='';
      if(model.gap){
        const end=along(a,b,1-model.gap);
        art+=path([...screen,end]);
        extra=handle(end,'gap',T('移動端點','Move end'),ochre);
        if(view.reveal)art+=path([end,b],red,3,'stroke-dasharray="5 6"');
      }
      if(model.bend){
        const normal=unit(perp(diff(b,a))), bulge=times(normal,-k*model.bend);
        art+=path(screen)+'<path fill="none" d="M'+a+' Q'+add(mid,times(bulge,2))+' '+b+'" stroke="'+(view.reveal?red:ink)+'" stroke-width="2.7"/>';
        extra=handle(add(mid,bulge),'bend',T('拉直或彎曲','Bend or straighten'),ochre);
      }
      if(model.example==='rectangle'){
        const r=along(screen[1],screen[2],.5);
        extra=handle(r,'edge',T('改變長度','Change length'),ochre);
      }
      if(info==='crossed'&&view.reveal){
        for(const [x,y] of intersections(screen)){
          art+='<circle cx="'+x+'" cy="'+y+'" r="13" fill="none" stroke="'+red+'" stroke-width="3" data-b51-cross/>';
        }
      }
      if(typeof info==='object'){
        const corners=info.corners.map(project),size=corners.length;
        const groups=matches(info.angles);
        const chosen=info.ids.indexOf(view.pick);
        if(chosen>=0)art+=path([corners[(chosen+size-1)%size],corners[chosen],corners[(chosen+1)%size]],teal,5);
        corners.forEach((_,i)=>{
          if(view.arcs||chosen===i)art+=angleArc(corners,i,info.angles[i],M.signed(info.corners)>0?1:0,chosen===i,view.arcs?groups.findIndex(g=>g.includes(i)):0);
        });
        if(view.marks)art+=ticks(corners,info.lengths);
      }
      const center=times(screen.reduce(add,[0,0]),1/p.length);
      screen.forEach((v,i)=>{
        const selected=view.pick===i;
        const fixed=model.example==='rhombus'?i<2:model.example==='rectangle'?[0,3].includes(i):false;
        const symbol=pointName(i);
        const title=fixed?T('查看角 ','Inspect angle '):T('選擇或移動點 ','Select or move point ');
        art+=handle(v,'p'+i,title+symbol,selected?purple:fixed?ink:teal,selected,'data-vertex="'+i+'" aria-pressed="'+selected+'"');
        if(view.labels||view.measures||view.pick!==null){
          const axis=diff(v,center);
          art+=label(add(v,times(unit(Math.hypot(...axis)?axis:[0,-1]),24)),symbol);
        }
      });
      return [art+extra,diagnosis(info,p)];
    }

    function grid(){
      const {w,h}=model, p=2*(w+h), corners=M.rect(0,0,w,h).map(project);
      const [a,b,c,d]=corners, k=camera.k;
      const messages=[],at=([x,y],width,height,fill)=>'<rect x="'+x+'" y="'+y+'" width="'+width+'" height="'+height+'" fill="'+fill+'" stroke="white" stroke-width="1.6"/>';
      let art=at(d,k*w,k*h,'#e0efed'), badges='';
      if(view.tiles){
        const covered=tiles(model,view.cols,view.rows);
        for(const [x,y,dx,dy] of covered){
          const partial=dx<1||dy<1;
          art+=at(project([x,y+dy]),dx*k,dy*k,partial?'#f5cc89':(x+y)%2?'#76c7b8':'#a0d8cd');
        }
        const whole=covered.filter(([,,dx,dy])=>dx===1&&dy===1).length;
        const area=covered.reduce((sum,[,,dx,dy])=>sum+dx*dy,0);
        messages.push(T('已鋪','Covered')+' · '+whole+' × 1 cm²'+(whole<covered.length?
          ' + '+(equal(area-whole,round(area-whole))?round(area-whole)+' cm²':'<i>S</i>'):'')+
          (equal(area-whole,round(area-whole))?measure(area):' ≈ '+round(area))+' cm²');
        if(whole<covered.length)messages.push(T('不足一格的部分合共','Partial tiles together')+' · '+
          (equal(area-whole,round(area-whole))?'':'<i>S</i> ≈ ')+round(area-whole)+' cm²');
        const corner=project([Math.min(w,view.cols),Math.min(h,view.rows)]);
        // Keep both controls available even with the rectangle completely tiled.
        const offset=Math.min(17,k*.74);
        const adjusted=add(corner,[-offset,offset]);
        badges+=handle(adjusted,'tile',T('鋪一行，再向上鋪','Lay a row, then pull upwards'),ochre);
      }
      art+=path([...corners,a],ink);
      if(view.rope){
        const trace=rope(model,p*view.thread).map(project);
        art+=path(trace,ochre,5);
        for(let i=1;i<Math.ceil(p*view.thread);i++){
          const q=project(rope(model,i).at(-1));
          art+='<circle cx="'+q[0]+'" cy="'+q[1]+'" r="2" fill="white"/>';
        }
        const tail=trace.at(-1);
        art+='<circle cx="'+tail[0]+'" cy="'+tail[1]+'" r="6.5" fill="'+ochre+'" stroke="white" stroke-width="2"/>';
        messages.push(T('繩長','Rope')+' · '+approx(p*view.thread)+' cm');
      }
      const length=add(along(a,b,.5),[0,24]),width=add(along(a,d,.5),[-25,0]);
      art+=label(length,approx(w)+' cm')+'<g transform="rotate(-90 '+width+')">'+label(width,approx(h)+' cm')+'</g>';
      const expression=(quantity,calc,words,value,unit)=>'<span class="math"><i>'+quantity+'</i> = '+
        ([w,h].some(n=>!equal(n,round(n)))?words:calc)+measure(value)+' '+unit+'</span>';
      if((view.perimeter||view.area)&&[w,h].some(n=>!equal(n,round(n)))){
        messages.push('ℓ · '+T('長','Length')+'　<i>w</i> · '+T('闊','Width'));
      }
      if(view.perimeter)messages.push(expression('P','2('+round(w)+' + '+round(h)+')','2(ℓ + <i>w</i>)',p,'cm'));
      if(view.area)messages.push(expression('B',round(w)+' × '+round(h),'ℓ × <i>w</i>',w*h,'cm²'));
      const note=view.tiles?T('拉橙點鋪地磚，每塊完整地磚為 1 cm²。','Pull the orange point. One whole tile covers 1 cm².'):
        T('拖右上角，試試固定一個量再改變另一個。','Drag the upper corner. Hold one measure fixed and vary the other.');
      return [art+badges+handle(c,'size',T('調整長闊','Resize rectangle')),messages.length?messages.join('<br>'):'<span class="hint51">'+note+'</span>'];
    }

    function draw(rebuild=false,focus=''){
      const target=document.activeElement;
      if(board.contains(target)&&target.dataset.b51) focus='[data-b51="'+target.dataset.b51+'"]';
      if(rebuild)controls();
      if(!drag)camera=getCamera();
      else if(mode==='grid'){
        const {w,h}=camera;
        const k=drag.scale;
        camera.k=k;
        camera.origin=[clamp(drag.base[0],60,w-model.w*k-28),clamp(drag.base[1],model.h*k+28,h-45)];
      }
      board.setAttribute('viewBox','0 0 '+camera.w+' '+camera.h);
      const [art,message]=mode==='grid'?grid():boundary();
      board.innerHTML=art;
      if(output.innerHTML!==message)output.innerHTML=message;
      tools.querySelectorAll('input[data-key]').forEach(input=>{
        if(edit?.input!==input)input.value=round(model[input.dataset.key]);
      });
      $('[data-do=undo]').disabled=!current.undo.length;
      $('[data-do=redo]').disabled=!current.redo.length;
      if($('[data-do=restore]'))$('[data-do=restore]').disabled=!(model.gap||model.bend);
      if(focus)$(focus)?.focus({preventScroll:true});
    }
    function record(before){
      if(JSON.stringify(model)===JSON.stringify(before))return;
      current.undo.push(before);
      if(current.undo.length>80)current.undo.shift();
      current.redo.length=0;
    }
    function restore(snapshot){
      current.model=model=snapshot;
      view.pick=null;
    }
    function cancel(repaint=true){
      if(drag){
        current.model=model=drag.before;
        current.view=view=drag.view;
        const id=drag.pointer;
        drag=null;
        if(board.hasPointerCapture(id))board.releasePointerCapture(id);
      }
      if(edit){
        current.model=model=edit.before;
        edit=null;
      }
      if(repaint)draw(true);
    }
    function commitEdit(){
      if(!edit)return;
      const {before}=edit;
      edit=null;
      record(before);
      draw();
    }
    on(host,'input',e=>{
      const input=e.target,key=input.dataset.key,value=input.value;
      if(drag)cancel(false);
      if(input.dataset.b51Range==='thread'){view.thread=+value/100;draw();return;}
      if(input.tagName==='SELECT'){
        const before=structuredClone(model);
        if(key==='example')restore(start(value,model.n));
        if(key==='lock'){
          model.lock=value;
          if(value==='square')model.h=model.w;
        }
        record(before);
        draw(true,'[data-key="'+key+'"]');
        return;
      }
      if(!key)return;
      edit??={before:structuredClone(model),input};
      if(!value||!Number.isFinite(+value)||+value<+input.min||+value>+input.max){
        restore(structuredClone(edit.before));draw();return;
      }
      if(key==='n')restore(start(model.example,+value));
      else if(key==='w'||key==='h')resize(model,key,+value);
      else if(key==='width')model.width=Math.round(+value*2)/2;
      else model.angle=Math.round(+value);
      draw();
    });
    on(host,'change',commitEdit);
    on(host,'focusout',e=>{if(e.target===edit?.input)commitEdit()});
    on(host,'click',e=>{
      const action=e.target.closest('button')?.dataset.do;
      if(!action)return;
      if(drag)cancel(false);
      if(['grid','boundary'].includes(action)){
        mode=action;
        current=panes[mode];
        model=current.model;
        view=current.view;
      }else if(action==='reset'){
        const before=model;
        restore(initial(mode));
        current.view=view=fresh();
        record(before);
      }else if(action==='undo'||action==='redo'){
        const source=current[action],target=current[action==='undo'?'redo':'undo'];
        if(source.length){target.push(model);restore(source.pop())}
      }else if(action==='predictRegular'||action==='fixAngles'||action==='restore'){
        const before=structuredClone(model);
        if(action==='restore')model.gap=model.bend=0;
        else restore(start(action==='predictRegular'?'rhombus':'rectangle',model.n));
        record(before);
      }else if(action==='rotate')view.rotation=(view.rotation+15)%360;
      else if(action==='zoomIn')view.zoom=Math.min(1.5,view.zoom*1.2);
      else if(action==='zoomOut')view.zoom=Math.max(.55,view.zoom/1.2);
      else if(action==='resetView'){view.rotation=0;view.zoom=1}
      else if(action==='all'){view.cols=10;view.rows=10}
      else if(action==='row'){view.cols=10;view.rows=1}
      else view[action]=!view[action];
      draw(true,'[data-do="'+action+'"]');
    });
    function moveVertex(id,delta,before){
      const p=outline(before),i=Number(id.slice(1));
      if(id==='edge'||model.example==='rectangle'){
        if(id==='edge'||i===1||i===2)model.width=clamp(Math.round((before.width+delta[0])*2)/2,1,8);
      }else if(model.example==='rhombus'){
        if(i<2)return;
        const [x,y]=diff(add(p[i],delta),p[3-i]);
        const angle=clamp(Math.round(Math.atan2(y,x)*180/Math.PI),30,150);
        model.angle=Math.abs(angle-90)<=2?90:angle;
      }else if(id==='gap'||id==='bend'){
        const edge=diff(p[0],p.at(-1)),u=unit(edge), length=Math.hypot(...edge)||1;
        if(id==='gap'){
          const gap=before.gap-(delta[0]*u[0]+delta[1]*u[1])/length;
          model.gap=gap*length*camera.k<14?0:clamp(gap,.01,.92);
        }else{
          const bend=before.bend+delta[0]*-u[1]+delta[1]*u[0];
          model.bend=Math.abs(bend)*camera.k<10?0:clamp(bend,-2.6,2.6);
        }
      }else{
        const proposed=add(p[i],delta);
        const v=project(proposed);
        const limit=([x,y])=>[clamp(x,24,camera.w-24),clamp(y,24,camera.h-24)];
        const [dx,dy]=diff(limit(v),v);
        model.points[i]=add(proposed,turn([dx/camera.k,-dy/camera.k],-camera.a));
      }
    }
    function moveGrid(id,delta,before,previous){
      const [x,y]=delta;
      if(id==='tile'){
        const cols=clamp(Math.round(Math.min(before.w,previous.cols)+x),1,Math.ceil(before.w));
        const rows=clamp(Math.round(Math.min(before.h,previous.rows)+y),1,Math.ceil(before.h));
        view.cols=cols>=Math.ceil(before.w)?10:cols;
        view.rows=rows>=Math.ceil(before.h)?10:rows;
      }else{
        Object.assign(model,before);
        if(model.lock==='free'){resize(model,'w',before.w+x);resize(model,'h',before.h+y)}
        else if(Math.abs(x)>=Math.abs(y))resize(model,'w',before.w+x);
        else resize(model,'h',before.h+y);
      }
    }
    on(board,'touchstart',e=>{if(e.target.hasAttribute('data-b51'))e.preventDefault()},{passive:false});
    on(board,'pointerdown',e=>{
      const id=e.target.dataset.b51;
      if(!id||drag||e.button!==0)return;
      e.preventDefault();
      board.setPointerCapture(e.pointerId);
      drag={id,pointer:e.pointerId,origin:point(e),before:structuredClone(model),view:structuredClone(view),base:camera.origin,scale:camera.k};
    });
    function motion(e){
      camera.k=drag.scale;
      camera.origin=drag.base;
      const delta=diff(point(e),drag.origin);
      if(Math.hypot(...delta)*camera.k>3)drag.moved=true;
      if(mode==='grid')moveGrid(drag.id,delta,drag.before,drag.view);
      else if(drag.moved)moveVertex(drag.id,delta,drag.before);
    }
    on(board,'pointermove',e=>{
      if(drag?.pointer!==e.pointerId)return;
      motion(e);
      draw();
    });
    on(board,'pointerup',e=>{
      if(drag?.pointer!==e.pointerId)return;
      motion(e);
      const {id,moved,before}=drag;
      drag=null;
      if(!moved&&id.startsWith('p'))view.pick=view.pick===+id.slice(1)?null:+id.slice(1);
      record(before);
      draw();
    });
    for(const type of ['pointercancel','lostpointercapture'])on(board,type,e=>{if(drag?.pointer===e.pointerId)cancel()});
    on(document,'keydown',e=>{
      if(e.key==='Escape'&&(drag||edit)){e.preventDefault();cancel()}
    });
    on(board,'keydown',e=>{
      const id=e.target.dataset.b51;
      if(!id||drag)return;
      const arrow={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.key];
      if(!arrow&&e.key!=='Enter'&&e.key!==' ')return;
      e.preventDefault();
      const before=structuredClone(model);
      if(!arrow){
        if(id.startsWith('p'))view.pick=view.pick===+id.slice(1)?null:+id.slice(1);
        if(id==='bend'||id==='gap')model[id]=0;
      }else if(mode==='grid')moveGrid(id,times(arrow,id==='tile'?1:.5),before,view);
      else if(model.example==='rhombus'&&+id.slice(1)>=2)model.angle=clamp(model.angle+arrow[1]-arrow[0],30,150);
      else if(model.example==='rectangle')moveVertex(id,times(arrow,.5),before);
      else if(id==='gap')model.gap=clamp(model.gap-.1*(arrow[0]+arrow[1]),0,.92);
      else if(id==='bend')model.bend=clamp(model.bend+.25*(arrow[0]+arrow[1]),-2.6,2.6);
      else moveVertex(id,turn(times(arrow,.25),-camera.a),before);
      record(before);
      draw(false,'[data-b51="'+id+'"]');
    });
    const observer=new ResizeObserver(()=>{if(!drag)draw()});
    observer.observe(board);
    draw(true);
    return ()=>{observer.disconnect();events.abort();cancel(false)};
  }
  root.BoundaryLab={mount};
  if(typeof module!=='undefined'&&module.exports) module.exports={start,outline,inspect,resize,tiles,rope};
})(typeof window==='undefined'?globalThis:window);
