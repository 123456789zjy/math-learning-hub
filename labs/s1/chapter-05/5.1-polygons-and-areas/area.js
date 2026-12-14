// S1 5.1. Distances and rigid motions in cm. Only the viewport converts to pixels.
(function(root){
  'use strict';
  const M=root.PolygonMath;
  const add=([a,b],[x,y])=>[a+x,b+y], sub=([a,b],[x,y])=>[a-x,b-y];
  const scale=([x,y],k)=>[x*k,y*k], mid=(a,b)=>scale(add(a,b),.5);
  const centre=p=>scale(p.reduce(add,[0,0]),1/p.length);
  const turn=([x,y],a)=>[x*Math.cos(a)-y*Math.sin(a),y*Math.cos(a)+x*Math.sin(a)];
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  function altitude(p,i) {
    const a=p[i],b=p[(i+1)%p.length],v=p[(i+p.length-1)%p.length];
    const length=M.distance(a,b),axis=scale(sub(b,a),1/length),d=sub(v,a);
    const x=d[0]*axis[0]+d[1]*axis[1],foot=add(a,scale(axis,x));
    return {a,b,v,length,axis,x,foot,height:M.distance(v,foot)};
  }
  const hinge=(p,end)=>end==='left'?mid(p[0],p.at(-1)):mid(p[1],p[2]);
  function copy(p,end,t,shift=[0,0]) {
    const c=hinge(p,end);
    return p.map(v=>add(shift,t===1?sub(scale(c,2),v):add(c,turn(sub(v,c),Math.PI*t))));
  }
  // A negative offset is the reflection of a positive shear in x=b/2.
  function shear(b,h,s,end,t) {
    if(s>=0)return M.shearPartition(b,h,s,end,t);
    const shape=M.shearPartition(b,h,-s,end==='left'?'right':'left',t);
    if(!shape)return null;
    for(const key of ['original','stationary','moving','target'])shape[key]=shape[key].map(([x,y])=>[b-x,y]);
    shape.cut=b-shape.cut;
    shape.minX=-shape.minX;
    return shape;
  }
  const shapes=['triangle','parallelogram','trapezium','rectangle','square','compare'];
  const fresh=shape=>({shape,b:8,h:4,s:2,a:5,edge:0,flat:false,lock:false,t:0,end:null,
    shift:[0,0],trial:null,zoom:1,mode:'',guides:false,measure:false,perimeter:false,destination:false,result:false});
  const decks=Object.fromEntries(shapes.map(k=>[k,{model:fresh(k),undo:[],redo:[]}]));
  let chosen='triangle';
  const f=n=>String(Number(n.toFixed(3))),exact=n=>Math.abs(n-Number(f(n)))<1e-8;
  const label=n=>(exact(n)?'':'≈ ')+f(n);
  const ink='#203a50',teal='#09776d',purple='#6847b7',ochre='#a75d10',red='#ac2944';
  const half='<span class="frac"><span>1</span><span>2</span></span>';
  const dist=(p,q)=>Math.hypot(...sub(p,q));
  const copyJoin=(p,moving,t,tolerance)=>t===1?['left','right'].find(end=>
    copy(p,end,1).every((q,i)=>dist(q,moving[i])<=tolerance)):undefined;

  function mount(host,{T}){
    const abort=new AbortController();
    const on=(el,type,fn,extra={})=>el.addEventListener(type,fn,{signal:abort.signal,...extra});
    host.classList.add('area51');
    host.innerHTML='<div class="head51"></div><svg role="group"></svg><div class="tools51"></div><output aria-live="polite"></output>';
    const head=host.querySelector('.head51'),svg=host.querySelector('svg'),tools=host.querySelector('.tools51'),out=host.querySelector('output');
    const titles=[T('三角形','Triangle'),T('平行四邊形','Parallelogram'),T('梯形','Trapezium'),T('長方形','Rectangle'),T('正方形','Square'),T('並列比較','Compare')];
    let deck=decks[chosen],s=deck.model,drag=null,view,frame=0,rangeStart=null,editing=null;
    const save=()=>structuredClone(s);
    function commit(before){
      if(JSON.stringify(s)===JSON.stringify(before))return;
      deck.undo.push(before);
      if(deck.undo.length>80)deck.undo.shift();
      deck.redo=[];
    }
    function stop(){cancelAnimationFrame(frame);frame=0}
    function stopAtStart(){
      Object.assign(s,{t:0,end:null,shift:[0,0],mode:'',destination:false});
    }
    function chooseBase(i){
      stopAtStart();
      Object.assign(s,{edge:i,trial:null});
    }
    function begin(end){
      if(!s.end)Object.assign(s,{edge:0,flat:false,trial:null});
      s.end=end;
    }
    function syncShape(){
      // A changed construction has a new seam. Keep a fitted copy at that seam.
      if(s.shape==='parallelogram' && !(Math.abs(s.s)>0&&Math.abs(s.s)<=s.b))stopAtStart();
      s.shift=[0,0];
      s.trial=null;
    }
    function model(){
      const {b,h,a,s:offset,shape,edge,t,end,shift}=s;
      const p=M.simple(shape,b,h,a,offset),alt=altitude(p,edge);
      const para=shape==='parallelogram',tri=shape==='triangle',trap=shape==='trapezium',pair=tri||trap;
      const slice=para&&shear(b,h,offset,end||'left',t);
      const moving=end&&(pair?copy(p,end,t,shift):slice.moving);
      const fit=moving&&(pair?copyJoin(p,moving,t,1e-7):t===1);
      return {p,alt,para,tri,trap,pair,slice,moving,fit};
    }
    function caption(m){
      if(m.pair&&s.end)return T('副本要轉多少，哪條邊才會吻合？','How far should we turn the copy? Which edges will meet?');
      if(m.para&&s.end)return T('把一角移到另一端，甚麼長度保持不變？','Slide one corner across. Which lengths stay fixed?');
      if(m.tri||m.para)return T('換一條邊作底，高應落在哪裏？','Choose a different base. Where does its height meet the line?');
      if(m.trap)return T('哪兩段會拼成新底？','Which two lengths will make the new base?');
      if(chosen==='compare')return T('哪些圖形的面積一定相等？','Which areas must be equal?');
      return T('每行多少格？有多少行？','How many squares per row? How many rows?');
    }
    const button=(key,name,active=undefined,disabled=false)=>'<button data-do="'+key+'"'+
      (active===undefined?'':' aria-pressed="'+!!active+'"')+(disabled?' disabled':'')+'>'+name+'</button>';
    const group=html=>'<div class="a51-row">'+html+'</div>';
    function field(k,name,min,max){
      return '<label><span>'+name+'</span><input type="number" min="'+min+'" max="'+max+'" step=".5" data-key="'+k+'" value="'+s[k]+'"></label>';
    }
    function controls(m){
      const {pair,para,slice,trap,tri,p}=m;
      const square=chosen==='square',compare=chosen==='compare',can=pair||slice;
      head.innerHTML='<select data-key="shape" aria-label="'+T('圖形','Shape')+'">'+shapes.map((k,i)=>
        '<option value="'+k+'" '+(k===chosen?'selected':'')+'>'+titles[i]+'</option>').join('')+'</select>'+
        '<strong>'+caption(m)+'</strong>'+group(button('undo',T('撤銷','Undo'),undefined,!deck.undo.length)+
        button('redo',T('重做','Redo'),undefined,!deck.redo.length)+button('reset',T('重設','Reset')));
      const numbers=field('b',s.edge?'AB':T('底','Base')+' b',2,10)+(square?'':field('h',s.edge?'AB '+T('的高','height'):T('高','Height')+' h',1,8))+
        (trap||compare?field('a',T('上底','Top')+' a',1,10):'')+
        (para||pair||compare?field('s',T('偏移','Offset')+' s',-4,10):'');
      const bases=(tri||para)&&!s.end;
      const buttons=bases?group('<span>'+T('選底','Base')+'</span>'+p.map((_,i)=>button('edge'+i,'ABCD'[i]+'ABCD'[(i+1)%p.length],s.edge===i)).join('')):'';
      const switchBase=bases?group(button('trial',T('試拉高','Try height'),s.trial!==null)+
        button('flat',T('底轉平','Level base'),s.flat,s.edge===0&&!s.flat)+button('lock',T('鎖定','Lock')+' '+(s.edge?'AB '+T('的高','height'):'h'),s.lock)):
        trap&&!s.end?group(button('swap',T('交換上下底','Swap bases'),undefined,s.a<2)+button('lock',T('鎖定','Lock')+' '+(s.edge?'AB '+T('的高','height'):'h'),s.lock)):'';
      const reveals=group((!compare?button('guides',para||pair?T('垂線','Altitude'):T('方格','Grid'),s.guides):'')+
        button('measure',T('量度','Measure'),s.measure)+button('perimeter',T('周界','Perimeter'),s.perimeter)+button('reveal',T('面積','Area'),s.result));
      const join=can?'<div class="a51-assembly">'+group(
        button('leftCut',pair?T('左拼','Join left'):T('左切','Cut left'),s.end==='left')+
        button('rightCut',pair?T('右拼','Join right'):T('右切','Cut right'),s.end==='right')+
        button('whole',T('原圖','Original'),undefined,!s.end)+button('destination',T('虛框','Target'),s.destination))+
        group(button('play',frame?T('暫停','Pause'):T('播放','Play'),!!frame)+
        '<input type="range" data-key="t" min="0" max="1" step=".01" aria-label="'+T('重組進度','Motion')+'" value="'+s.t+'">'+
        (pair?button('turn',s.t===1?T('轉回','Unturn'):s.t===0?T('轉半周','Half-turn'):T('轉至半周','To 180°')):''))+'</div>':'';
      tools.innerHTML='<div class="a51-fields">'+numbers+'</div>'+buttons+switchBase+reveals+join+
        group('<span class="lab-caption">'+T('長度單位','Lengths')+' · cm</span>'+button('zoomOut','−',undefined,s.zoom<=.65)+button('zoomIn','＋',undefined,s.zoom>=1.05)+button('resetView',T('原比例','Fit')));
      const heightField=tools.querySelector('[data-key=h]');
      if(heightField)heightField.readOnly=s.lock;
      tools.querySelector('[data-do=zoomOut]').ariaLabel=T('縮小','Zoom out');
      tools.querySelector('[data-do=zoomIn]').ariaLabel=T('放大','Zoom in');
      host.dataset.classroomActivity='area-'+chosen;
      svg.setAttribute('aria-label',titles[shapes.indexOf(chosen)]+' · '+caption(m));
    }

    // Fitting is independent of guide visibility. Keep the same transform throughout a drag.
    function camera(m){
      const {p,alt,pair}=m;
      const W=svg.clientWidth||600,H=svg.clientHeight||410,angle=s.flat?-Math.atan2(...alt.axis.slice().reverse()):0;
      const cloud=[...p,alt.foot];
      if(s.lock&&!s.end&&!s.flat){
        const right=m.para?s.b:m.trap?s.a:0;
        cloud.push([-4,s.h],[10+right,s.h]);
      }
      if(s.end&&pair){
        // Exact circular envelope for both seams, independent of animation progress.
        for(const c of [mid(p[0],p.at(-1)),mid(p[1],p[2])]){
          for(const v of p){
            const r=M.distance(c,v),start=Math.atan2(v[1]-c[1],v[0]-c[0]);
            for(let i=Math.ceil(start*2/Math.PI);i<=Math.floor(2+start*2/Math.PI);i++)
              cloud.push(add(c,turn([r,0],i*Math.PI/2)));
            cloud.push(sub(scale(c,2),v));
          }
        }
        if(s.shift.some(Boolean))cloud.push(...m.moving);
      }
      const rotated=cloud.map(v=>turn(v,angle));
      const ranges=[0,1].map(i=>[Math.min(...rotated.map(v=>v[i])),Math.max(...rotated.map(v=>v[i]))]);
      const [[x,X],[y,Y]]=ranges;
      const pad=pair&&s.end?60:96;
      const mag=s.zoom*Math.min((W-pad)/(X-x),(H-pad)/(Y-y));
      return {W,H,mag,angle,ox:W/2-(x+X)*mag/2,oy:H/2+(y+Y)*mag/2};
    }
    function project(pt){
      const [x,y]=turn(pt,view.angle);
      return [view.ox+x*view.mag,view.oy-y*view.mag];
    }
    function point(ev){
      const c=new DOMPoint(ev.clientX,ev.clientY).matrixTransform(svg.getScreenCTM().inverse());
      return turn([(c.x-view.ox)/view.mag,(view.oy-c.y)/view.mag],-view.angle);
    }
    const poly=(p,style,attrs='')=>'<polygon points="'+p.map(project).join(' ')+'" class="a51-'+style+'" '+attrs+'/>';
    const path=(p,color,width=2,attrs='')=>'<polyline points="'+p.map(project).join(' ')+'" fill="none" stroke="'+color+'" stroke-width="'+width+'" '+attrs+'/>';
    function line(p,q,color=ink,dash=''){
      const [x,y]=project(p),[X,Y]=project(q);
      return '<line x1="'+x+'" y1="'+y+'" x2="'+X+'" y2="'+Y+'" stroke-width="2.5" stroke="'+color+'" stroke-dasharray="'+dash+'"/>';
    }
    // Keep projected labels clear of the grips, right angle and one another.
    const avoid=[];
    function textAt([x,y],word,color=ink,margin=48){
      const width=Math.max(margin,Math.ceil(word.length*5));
      const options=[[0,0],[0,-23],[0,23],[-27,0],[27,0],[-42,-22],[42,-22],[-42,22],[42,22]];
      const points=options.map(([a,b])=>[clamp(x+a,width,view.W-width),clamp(y+b,15,view.H-14)]);
      const [u,v]=points.find(([a,b])=>avoid.every(([cx,cy,r])=>Math.abs(cx-a)>width+r||Math.abs(cy-b)>22))||points[0];
      avoid.push([u,v,width]);
      return '<text class="math-label" fill="'+color+'" text-anchor="middle" x="'+u+'" y="'+(v+6)+'">'+word+'</text>';
    }
    const attrs=(key,name)=>'data-action51="'+key+'" pointer-events="visiblePainted" tabindex="0" role="button" aria-label="'+name+'"';
    function handle(at,key,name,color=teal){
      const [x,y]=project(at);
      return '<g '+attrs(key,name)+' transform="translate('+x+' '+y+')"><circle r="22" fill="transparent"/><circle class="a51-dot" r="8.5" fill="'+color+'" stroke="white" stroke-width="2.5"/></g>';
    }
    function detail(alt,p,moving){
      // Under steep shear a valid altitude can be just a few pixels long.
      // Enlarge its actual local coordinates, with a labelled scale and the same orientation.
      const {axis,length,x,v,foot,height}=alt;
      const {W,H,mag}=view;
      const px=mag*height;
      if(px>=44||(!s.guides&&!s.measure&&s.trial!==0))return '';
      const k=Math.max(1.25,Math.ceil(32/px*2)/2);
      const u=turn(axis,view.angle),n=turn(scale(sub(v,foot),1/height),view.angle);
      const q=project(foot);
      const candidates=[[69,65],[W-69,65],[69,H-65],[W-69,H-65]];
      const obstacles=avoid.flatMap(([a,b,r])=>[[a,b],[a-r,b],[a+r,b]]);
      for(const poly of [p,moving].filter(Boolean)){
        poly.forEach((a,i)=>{
          const b=poly[(i+1)%poly.length];
          for(let j=0;j<=10;j++)obstacles.push(project(add(a,scale(sub(b,a),j/10))));
        });
      }
      function clearance(pt){
        return Math.min(...obstacles.map(([x,y])=>Math.max(Math.abs(x-pt[0])-62,Math.abs(y-pt[1])-58)))-.04*dist(q,pt);
      }
      const [cx,cy]=candidates.sort((a,b)=>clearance(b)-clearance(a))[0];
      const h=px*k;
      const a=[cx-n[0]*h*.5,cy+n[1]*h*.5];
      const point=(dx,dy)=>[a[0]+dx*u[0]+dy*n[0],a[1]-dx*u[1]-dy*n[1]];
      const rule=(points,c,dashed=false)=>'<polyline points="'+points.join(' ')+'" fill="none" stroke-width="2.5" stroke="'+c+'"'+(dashed?' stroke-dasharray="4 3"':'')+'/>';
      const d=x>length/2?-10:10;
      const lo=clamp(-x*k*mag,-25,25),hi=clamp((length-x)*k*mag,-25,25);
      return '<g data-alt-detail="" pointer-events="none">'+
        '<rect x="'+(cx-62)+'" y="'+(cy-58)+'" width="124" height="116" rx="12" fill="white" stroke="#b8addc"/>'+
        '<text x="'+cx+'" y="'+(cy-35)+'" text-anchor="middle" class="math-label" fill="'+ink+'">× '+k+'</text>'+
        rule([point(-25,0),point(25,0)],teal,true)+rule([point(lo,0),point(hi,0)],teal)+
        rule([a,point(0,h)],purple)+rule([point(d,0),point(d,10),point(0,10)],purple)+
        (s.measure?'<text x="'+cx+'" y="'+(cy+50)+'" text-anchor="middle" class="math-label" fill="'+purple+'">'+label(height)+' cm</text>':'')+'</g>';
    }
    function heightArt(alt){
      const {x,a,b,axis,length,v,foot,height}=alt;
      const baseline=t=>add(a,scale(axis,t));
      const d=s.trial===null?0:s.trial,correct=Math.abs(d)<1e-7;
      let art='';
      const from=Math.min(x+d,x,0),to=Math.max(x+d,x,length);
      if(from<0)art+=line(a,baseline(from),teal,'6 5');
      if(to>length)art+=line(b,baseline(to),teal,'6 5');
      if(s.guides||s.measure||s.trial!==null&&correct){
        const k=Math.min(15/view.mag,height*.35,length*.32);
        const horizontal=scale(axis,x>length/2?-k:k),upright=scale(sub(v,foot),k/height);
        art+=line(foot,v,purple,'6 4')+path([add(foot,horizontal),add(add(foot,horizontal),upright),add(foot,upright)],purple);
        if(s.measure&&height*view.mag>=44){
          const origin=project(mid(foot,v)),[ux,uy]=turn(axis,view.angle);
          const side=(x>length/2?1:-1);
          const d=[53*ux*side,-53*uy*side];
          const pt=add(origin,d);
          art+=textAt(pt[0]>view.W-42||pt[0]<42||pt[1]<14||pt[1]>view.H-14?sub(origin,d):pt,label(height)+' cm',purple);
        }
      }
      if(s.trial!==null){
        if(!correct)art+=line(v,baseline(x+d),red,'5 4')+path([foot,baseline(x+d)],red,4,'stroke-dasharray="2 5"');
        art+=handle(baseline(x+d),'foot',T('移動候選垂足','Move candidate foot'),correct?purple:red);
      }
      return art;
    }
    function compare(){
      const {W,H}=view;
      const ps=['rectangle','parallelogram','triangle','trapezium'].map(k=>M.simple(k,s.b,s.h,s.a,s.s));
      const left=Math.min(0,s.s),right=Math.max(s.b,s.s+s.a,s.s+s.b);
      const k=Math.min((W/2-30)/(right-left),(H/2-50)/s.h)*s.zoom;
      return ps.map((p,i)=>{
        const [x,y]=[W*(i%2+.5)/2,H*(Math.floor(i/2)+.5)/2];
        view.ox=x-k*(Math.min(...p.map(v=>v[0]))+Math.max(...p.map(v=>v[0])))/2;
        view.oy=y+s.h*k/2+11;view.mag=k;
        return poly(p,'original')+path([p[0],p[1]],teal,4)+textAt([x,y-H/4+13],'ABCD'[i]);
      }).join('');
    }
    function draw(m,hold=false){
      if(!hold||!view)view=camera(m);
      svg.setAttribute('viewBox','0 0 '+view.W+' '+view.H);
      avoid.length=0;
      if(chosen==='compare'){svg.innerHTML=compare();return}
      const {p,alt,tri,trap,pair,para,slice,moving,fit}=m;
      const {end,t,b,h}=s;
      if(!end)for(const q of p)avoid.push([...project(q),9]);
      if(s.measure)avoid.push([...project(alt.foot),9]);
      let art=poly(p,'original');
      const pieceAttrs=end=>attrs(end,T('平移切片','Slide piece')+' '+(end==='left'?T('左','Left'):T('右','Right')))+' data-piece="'+end+'"';
      if(para&&end){
        art=poly(slice.stationary,'original')+line([slice.cut,0],[slice.cut,h],purple,'6 5');
        if(s.destination&&!fit)art+=poly(slice.target,'target');
        art+=poly(moving,'copy',pieceAttrs(end)+(t>0&&t<1?' fill-opacity=".52"':''));
        const [x,y]=project(centre(moving));
        art+='<circle data-action51="'+end+'" r="22" fill="transparent" cx="'+x+'" cy="'+y+'"/>';
        art+='<circle data-action51="'+end+'" data-piece="'+end+'" cx="'+x+'" cy="'+y+'" r="8" fill="'+ochre+'" stroke="white" stroke-width="2"/>';
      }else if(slice){
        for(const e of ['left','right'])art+=poly(shear(b,h,s.s,e,0).original,'hit',pieceAttrs(e));
      }
      if(pair&&end){
        if(s.destination&&!fit)art+=poly(copy(p,end,1),'target');
        art+=poly(moving,'copy',attrs('copy',T('拖動副本','Drag copy'))+' data-piece="copy"'+(!fit?' fill-opacity=".58"':''));
        const [x,y]=project(centre(moving));
        art+='<circle cx="'+x+'" cy="'+y+'" r="6" fill="'+ochre+'" stroke="white" stroke-width="2" pointer-events="none"/>';
        const pivot=add(hinge(p,end),s.shift);
        const [cx,cy]=project(pivot);
        art+='<circle r="6" fill="#fff" stroke="'+ochre+'" stroke-width="3" pointer-events="none" cx="'+cx+'" cy="'+cy+'"/>';
        const corner=moving.reduce((u,v)=>dist(v,pivot)>dist(u,pivot)?v:u,moving[end==='left'?1:0]);
        const [tx,ty]=project(corner);
        avoid.push([x,y,7],[cx,cy,8],[tx,ty,14]);
        art+='<g '+attrs('rotate',T('沿圓弧拖動以旋轉副本','Drag around the hinge to rotate'))+' transform="translate('+tx+' '+ty+')">'+
          '<circle r="22" fill="transparent"/><circle class="a51-dot" r="12" stroke="#fff" stroke-width="2.5" fill="'+ochre+'"/>'+
          '<path d="M-6 0a6 6 0 1 1 2 5 M-6 -5v5h5" stroke="white" fill="none" stroke-width="1.8" stroke-linejoin="round"/></g>';
      }
      const foot=para&&end?altitude([[slice.minX,0],[slice.minX+b,0],[slice.minX+b,h],[slice.cut,h]],0):alt;
      const base=pair&&fit?[end==='left'?[-(trap?s.a:0),0]:[0,0],end==='left'?[b,0]:[b+(trap?s.a:0),0]]:[foot.a,foot.b];
      if(!end&&(tri||para)){
        for(let i=0;i<p.length;i++)art+=path([p[i],p[(i+1)%p.length]],'transparent',26,attrs('edge'+i,T('選底','Choose base')+' '+('ABCD'[i]+'ABCD'[(i+1)%p.length])));
      }
      if(!(para&&end&&!fit))art+=path(base,teal,5,'pointer-events="none"');
      if(s.measure&&!(para&&end&&!fit)){
        const [x,y]=turn(foot.axis,view.angle);
        art+=textAt(add(project(mid(...base)),[y*25,x*25]),label(dist(...base))+' cm',teal);
        if(trap&&!fit)art+=textAt(add(project(mid(p[2],p[3])),[0,-23]),s.a+' cm',teal);
      }
      if(!(pair||para)&&s.guides){
        for(let x=1;x<b;x++)art+=line([x,0],[x,alt.height],'#86aba8');
        for(let y=1;y<alt.height;y++)art+=line([0,y],[b,y],'#86aba8');
      }
      if(s.lock&&!end)art+=line([Math.min(0,s.s)-.5,h],[Math.max(b,s.s+(tri?0:para?b:s.a))+.5,h],purple,'4 6');

      if(!pair&&!para&&s.measure)art+=textAt(add(project(mid(p[0],p[3])),[-43,0]),alt.height+' cm',purple);
      if(!end){
        const c=centre(p);
        for(const [i,v] of p.entries()){
          const key=i===1?'base':i===2&&trap?'top':i===p.length-1?'apex':null;
          if(key&&s.trial===null)art+=handle(v,key,{base:T('拖動底邊','Drag base'),top:T('拖動上底','Drag upper base'),apex:T('拖動頂點','Drag vertex')}[key]);
          if(tri||para){
            const dir=sub(project(v),project(c));
            art+=textAt(add(project(v),scale(dir,30/Math.hypot(...dir))),'ABCD'[i],ink,13);
          }
        }
      }
      if((pair||para)&&(s.guides||s.measure||s.trial!==null)){
        art+='<g pointer-events="none">'+heightArt(foot)+'</g>'+detail(foot,p,moving);
      }
      svg.innerHTML=art;
    }

    function explain(m){
      const {p,alt,pair,para,trap,tri,slice,fit}=m;
      const area=M.area(p),per=M.perimeter(p);
      const text=[],values=[];
      const metric=(symbol,n,unit)=>symbol+(exact(n)?' = ':' ≈ ')+f(n)+' '+unit;
      const baseName='ABCD'[s.edge]+'ABCD'[(s.edge+1)%p.length];
      if(chosen==='compare'){
        const rows=['rectangle','parallelogram','triangle','trapezium'].map((k,i)=>{
          const polygon=M.simple(k,s.b,s.h,s.a,s.s);
          const measures=[
            s.measure?'h = '+s.h+' cm':'',
            s.result?'A = '+M.area(polygon)+' cm²':'',
            s.perimeter?metric('P',M.perimeter(polygon),'cm'):''
          ].filter(Boolean);
          return '<div><b>'+('ABCD'[i])+' · '+titles[shapes.indexOf(k)]+'</b><span class="math">'+measures.map(v=>'<span>'+v+'</span>').join('')+'</span></div>';
        });
        out.innerHTML='<div class="a51-legend">'+rows.join('')+'</div>';
        return;
      }
      if(s.trial!==null){
        text.push(Math.abs(s.trial)<1e-7?T('垂線與底邊所在的直線成直角。','The line meets the base line at a right angle.'):
          '<span class="bad">'+T('斜線仍不是高。把紅點沿底邊或延長線移至直角。','Still slanted. Drag the red point along the base line to make a right angle.')+'</span>');
      }else if(para&&!slice){
        text.push(!s.s?T('偏移為零，已是長方形。','No offset. This is already a rectangle.'):
          T('偏移超過底長，這一刀切不到對邊。仍可換底和量高。','This offset exceeds the base length. One vertical cut misses the opposite side. Try another base.'));
      }else if(s.end){
        if(fit){
          text.push((s.mode==='demo'?T('示範','Demo'):T('拼合','Joined'))+' · '+(pair?
            T('兩份剛好拼成平行四邊形。','Two copies fit into a parallelogram.'):
            T('兩塊剛好拼成長方形。','The pieces fit into a rectangle.')));
        }else if(pair){
          text.push(s.t===1?T('拖動副本，讓整條邊吻合。','Slide the copy until the whole edge matches.'):
            T('拖弧箭頭轉半周，或拉出副本轉向再拼合。','Drag the curved arrow for a half-turn, or slide out the copy, turn it and join.'));
        }else text.push(T('沿底邊方向移動切片，中途疊着的輪廓不能當作長方形。','Slide along the base. Overlapping outlines do not form the rectangle yet.'));
      }else if(tri||para){
        text.push(T('點一條邊選底，拖動圓點改變形狀。','Select a base on the figure. Drag a dot to reshape it.'));
      }
      if(trap&&s.a===s.b)text.push(T('兩條平行邊等長，這時是平行四邊形。','The parallel sides have equal lengths. This is now a parallelogram.'));
      if(trap&&s.a<2)text.push(T('下底最短為 2 cm，請先加長上底才交換。','The lower base must be at least 2 cm. Lengthen the top first.'));
      if(s.measure){
        if(pair&&s.end)values.push(T('轉角','Turn')+' '+f(s.t*180)+'°');
        if(pair&&fit)values.push(T('拼合底','Joined base')+' = '+(trap?s.b+' + '+s.a+' = ':'')+(s.b+(trap?s.a:0))+' cm');
        else values.push(metric((tri||para)&&!s.end?baseName:'<i>b</i>',alt.length,'cm'));
        values.push(metric(T('垂直高','Height'),alt.height,'cm'));
      }
      if(s.result){
        const name=chosen==='square'?'b · b':trap?half+' (a + b) · h':(tri?half+' ':'')+'b · h';
        const expr=name.replace(/\b([abh])\b/g,'<i>$1</i>');
        const substitution=exact(alt.length)&&exact(alt.height)?
          (trap?half+' ('+s.a+' + '+s.b+')':(tri?half+' · ':'')+f(alt.length))+' · '+f(alt.height)+' = ':'';
        if(pair&&fit)values.push(T('兩份','Together')+' = '+(s.b+(trap?s.a:0))+' · '+s.h+' = '+f(2*area)+' cm²');
        values.push((s.end&&pair?T('一份','One copy'):'<i>A</i>')+' = '+expr+' = '+substitution+f(area)+' cm²');
      }
      if(s.perimeter)values.push((s.end?T('原圖','Original')+' ':'')+metric('<i>P</i>',per,'cm'));
      if(!s.end&&s.edge!==0){
        text.unshift(T('現以 '+baseName+' 作底。輸入的尺寸以 AB 為準。',baseName+' is the new base. The input lengths refer to AB.'));
      }
      out.innerHTML=(values.length?'<div class="call51"><span class="math">'+values.map(v=>'<span>'+v+'</span>').join('')+'</span></div>':'')+
        (text.length?'<div class="hint51">'+text.join(' ')+'</div>':'');
    }
    function restoreFocus(which){
      if(which)host.querySelector(which)?.focus({preventScroll:true});
    }
    function render(focus,hold=false){
      const m=model();
      controls(m);
      draw(m,hold);
      explain(m);
      restoreFocus(focus);
    }
    function preview(){
      const m=model();
      draw(m,!!drag);
      explain(m);
      for(const field of tools.querySelectorAll('input[data-key]'))if(field!==editing)field.value=s[field.dataset.key];
    }
    function step(focus,fn){
      stop();
      const before=save();
      fn();
      commit(before);
      render(focus);
    }
    function align(){
      const m=model();
      const end=copyJoin(m.p,m.moving,s.t,Math.min(.24*Math.min(s.h,s.b),14/view.mag));
      if(end){s.end=end;s.shift=[0,0]}
    }
    function play(){
      if(frame){stop();render('[data-do=play]');return}
      const before=save();
      begin(s.end||'right');
      if(s.t>=1)s.t=0;
      s.shift=[0,0];s.mode='demo';
      const from=s.t,start=performance.now();
      const tick=now=>{
        s.t=clamp(from+(now-start)/2400,0,1);
        if(s.t===1){frame=0;render('[data-do=play]');return}
        preview();
        frame=requestAnimationFrame(tick);
      };
      if(matchMedia('(prefers-reduced-motion: reduce)').matches)s.t=1;
      else frame=requestAnimationFrame(tick);
      deck.undo.push(before);deck.redo=[];
      render('[data-do=play]');
    }
    function action(key){
      if(key==='play'){play();return}
      const focus='[data-do="'+key+'"]';
      if(key==='undo'||key==='redo'){
        stop();
        if(deck[key].length){
          deck[key==='undo'?'redo':'undo'].push(save());
          s=deck.model=deck[key].pop();
          render(focus);
        }
        return;
      }
      step(focus,()=>{
        if(key==='reset')s=deck.model=fresh(chosen);
        if(key.startsWith('edge'))chooseBase(Number(key.slice(4)));
        if(key==='zoomOut')s.zoom=Math.max(.65,s.zoom-.2);
        if(key==='zoomIn')s.zoom=Math.min(1.05,s.zoom+.2);
        if(key==='resetView')s.zoom=1;
        if(key==='whole'){stopAtStart();Object.assign(s,{guides:false,measure:false,result:false,perimeter:false})}
        if(key==='swap'){
          [s.a,s.b]=[s.b,s.a];syncShape();
        }
        if(['leftCut','rightCut'].includes(key)){
          begin(key==='leftCut'?'left':'right');
          Object.assign(s,{t:0,shift:[0,0],mode:'manual'});
        }
        if(key==='turn'){
          begin(s.end||'right');
          const m=model(),old=centre(m.moving);
          s.t=s.t===1?0:1;
          s.mode='manual';
          s.shift=sub(old,centre(copy(m.p,s.end,s.t)));
          align();
        }
        if(key==='destination'){
          if(!s.end)begin('right');
          s.destination=!s.destination;
        }
        if(key==='trial'){
          const a=model().alt;
          s.trial=s.trial===null?clamp(a.length/2-a.x,-2,2):null;
          if(s.trial!==null&&Math.abs(s.trial)<.25)s.trial=-a.length/3;
        }
        if(['guides','measure','reveal','perimeter','flat','lock'].includes(key)){
          const prop=key==='reveal'?'result':key;
          s[prop]=!s[prop];
        }
      });
    }
    on(host,'click',ev=>{
      const k=ev.target.closest('button')?.dataset.do;
      if(k&&!drag)action(k);
    });
    function finishEdit(){
      if(!editing)return;
      editing=null;
      commit(rangeStart);rangeStart=null;
    }
    on(host,'input',ev=>{
      const input=ev.target,k=input.dataset.key;
      if(!k)return;
      if(frame){
        const btn=host.querySelector('[data-do=play]');
        btn.textContent=T('播放','Play');
        btn.setAttribute('aria-pressed','false');
      }
      stop();
      if(k==='shape'){
        finishEdit();
        chosen=input.value;deck=decks[chosen];s=deck.model;
        render('[data-key=shape]');
        return;
      }
      if(!editing){editing=input;rangeStart=save()}
      if(!input.validity.valid||input.value==='')return;
      if(k==='t'){
        begin(s.end||'right');
        s.mode='demo';s.t=+input.value;s.shift=[0,0];
      }else{
        s[k]=+input.value;
        syncShape();
      }
      preview();
    });
    // Do not replace the next intended target when a number field blurs.
    // Update the controls in place if the structure is unchanged.
    function finishNumber(){
      const field=editing;
      field.value=s[field.dataset.key];
      const newRow=!!model().slice,oldRow=!!tools.querySelector('.a51-assembly');
      finishEdit();
      if(chosen==='parallelogram'&&newRow!==oldRow){render();return}
      const update=(key,disabled)=>{const b=host.querySelector('[data-do="'+key+'"]');if(b)b.disabled=disabled};
      update('undo',!deck.undo.length);
      update('redo',!deck.redo.length);
      update('swap',s.a<2);
      const trial=host.querySelector('[data-do=trial]');
      if(trial)trial.setAttribute('aria-pressed',s.trial!==null);
    }
    on(host,'change',ev=>{
      if(ev.target===editing){
        if(editing.type==='number'){finishNumber();return}
        const focus='[data-key="'+ev.target.dataset.key+'"]';
        finishEdit();
        render(focus);
      }
    });
    on(host,'focusout',ev=>{
      if(ev.target===editing){
        if(editing.type==='number'){finishNumber();return}
        finishEdit();
        render();
      }
    });
    function adjustVertex(key,before,dx,dy){
      const inc=(v,d,a,b)=>clamp(Math.round((v+d)*2)/2,a,b);
      if(key==='base')s.b=inc(before.b,dx,2,10);
      if(key==='top')s.a=inc(before.a,dx,1,10);
      if(key==='apex'){
        if(chosen==='square')s.b=inc(before.b,dy,2,10);
        else if(!s.lock)s.h=inc(before.h,dy,1,8);
        if(chosen!=='rectangle'&&chosen!=='square')s.s=inc(before.s,dx,-4,10);
      }
      syncShape();
    }
    function move(key,before,[dx,dy],pointer){
      const m=model();
      if(key==='rotate'){
        let t;
        if(pointer){
          const pivot=add(hinge(m.p,s.end),s.shift);
          const [x,y]=sub(add(drag.at,[dx,dy]),pivot);
          const theta=Math.atan2(y,x);
          const d=theta-drag.last;
          if(Math.hypot(x,y)*view.mag>8)drag.angle+=Math.atan2(Math.sin(d),Math.cos(d));
          drag.last=theta;
          t=drag.angle/Math.PI;
        }else t=before.t+(dx||dy)*.1;
        const r=Math.max(...m.p.map(v=>dist(v,hinge(m.p,s.end))))*view.mag;
        const snap=Math.min(.05,10/(Math.PI*r));
        s.t=t>=1-snap?1:t<=snap?0:t;
        s.mode='manual';
      }else if(key==='foot'){
        const {x,length,axis}=m.alt;
        const a=clamp(before.trial+dx*axis[0]+dy*axis[1],Math.min(0,-x),Math.max(0,length-x));
        s.trial=Math.abs(a)<(pointer?10/view.mag:.01)?0:a;
      }else if(key==='left'||key==='right'){
        begin(key);
        s.mode='manual';
        const t=before.t+dx/s.b*(key==='left'?1:-1);
        const epsilon=pointer?Math.min(.06,10/view.mag/s.b):1e-7;
        s.t=t>=1-epsilon?1:t<=epsilon?0:t;
      }else if(key==='copy'){
        s.mode='manual';s.shift=add(before.shift,[dx,dy]);
        if(!pointer)align();
      }else adjustVertex(key,before,dx,dy);
    }
    const target=e=>e.target.closest('[data-action51]')?.dataset.action51;
    function cancel(){
      if(!drag)return;
      s=deck.model=drag.before;
      drag=null;
      render();
    }
    on(svg,'touchstart',ev=>{if(target(ev))ev.preventDefault()},{passive:false});
    on(svg,'pointerdown',ev=>{
      const key=target(ev);
      if(!key||drag||ev.button!==0)return;
      stop();
      ev.preventDefault();
      svg.setPointerCapture(ev.pointerId);
      drag={key,id:ev.pointerId,at:point(ev),before:save()};
      if(key==='rotate'){
        const [x,y]=sub(drag.at,add(hinge(model().p,s.end),s.shift));
        drag.angle=s.t*Math.PI;
        drag.last=Math.atan2(y,x);
      }
      if(key==='left'||key==='right')begin(key);
    });
    on(svg,'pointermove',ev=>{
      if(!drag||drag.id!==ev.pointerId||drag.key.startsWith('edge'))return;
      move(drag.key,drag.before,sub(point(ev),drag.at),true);
      preview();
    });
    on(svg,'pointerup',ev=>{
      if(!drag||drag.id!==ev.pointerId)return;
      const {key,before,at}=drag;
      const delta=sub(point(ev),at);
      if(key.startsWith('edge')){
        if(Math.hypot(...delta)*view.mag<12)chooseBase(Number(key.slice(-1)));
      }else{
        move(key,before,delta,true);
        if(key==='copy'||key==='rotate'){
          const moved=model().moving.map(project);
          if(moved.some(([x,y])=>x<0||y<0||x>view.W||y>view.H)){cancel();return}
          align();
        }
      }
      drag=null;
      commit(before);render();
    });
    for(const event of ['pointercancel','lostpointercapture'])on(svg,event,e=>{
      if(drag?.id===e.pointerId)cancel();
    });
    on(window,'keydown',ev=>{if(ev.key==='Escape')cancel()});
    on(svg,'keydown',ev=>{
      const key=target(ev);
      if(!key||!['ArrowRight','ArrowLeft','ArrowUp','ArrowDown','Home','End','Enter',' '].includes(ev.key))return;
      ev.preventDefault();
      step('[data-action51="'+key+'"]',()=>{
        if(key.startsWith('edge')){chooseBase(Number(key.slice(-1)));return}
        const piece=key==='left'||key==='right';
        if(piece){
          begin(key);s.mode='manual';
          if(ev.key==='Home'||ev.key==='End'){s.t=ev.key==='End'?1:0;return}
        }
        if(key==='copy'&&ev.key==='Home'){s.shift=[0,0];return}
        if(key==='rotate'&&['Enter',' ','Home','End'].includes(ev.key)){
          s.mode='manual';
          s.t=ev.key==='Home'?0:ev.key==='End'?1:s.t===1?0:1;
          align();
          return;
        }
        const delta={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[ev.key];
        if(!delta)return;
        let change=scale(delta,piece?s.b*.05:key==='copy'?.25:.5);
        if(key==='foot'){
          const next=s.trial+(delta[0]||delta[1])*.25;
          change=scale(model().alt.axis,next*s.trial<0?-s.trial:(delta[0]||delta[1])*.25);
        }
        move(key,save(),change,false);
        if(key==='rotate')align();
      });
    });
    const resize=new ResizeObserver(()=>{if(!drag&&svg.clientWidth)draw(model())});
    resize.observe(svg);
    render();
    return ()=>{
      abort.abort();resize.disconnect();stop();finishEdit();
      if(drag)s=deck.model=drag.before;
    };
  }
  root.AreaLab={mount,altitude,copy,shear,copyJoin};
})(globalThis);
