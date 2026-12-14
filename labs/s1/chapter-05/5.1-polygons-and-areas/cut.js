/* 5.1 · Dissection. Keep actual vertices throughout, including saved strategies.
 * Projection, separation, annotations and tentative cuts never alter a piece. */
(function (root) {
  'use strict';
  const M=root.PolygonMath, eps=1e-7;
  const close=(a,b)=>Math.abs(a-b)<eps;
  const add=(a,b)=>[a[0]+b[0],a[1]+b[1]];
  const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]];
  const times=(v,k)=>[v[0]*k,v[1]*k];
  const dot=(a,b)=>a[0]*b[0]+a[1]*b[1];
  const perp=([x,y])=>[-y,x];
  const mid=(a,b)=>times(add(a,b),.5);
  const project=(p,a,b)=>{
    const v=sub(b,a);
    return add(a,times(v,dot(sub(p,a),v)/dot(v,v)));
  };
  const pointKey=([x,y])=>Math.round(x/eps)+','+Math.round(y/eps);
  function snapPoints(parts) {
    const points=new Map(), vertices=parts.flat();
    const save=p=>points.set(pointKey(p),p);
    // Preserve the original quarter points in boundary order.
    for(const poly of parts)poly.forEach((a,i)=>{
      const side=sub(poly[(i+1)%poly.length],a);
      for(let j=0;j<4;j++)save(add(a,times(side,j/4)));
    });
    for(const poly of parts)poly.forEach((a,i)=>{
      const b=poly[(i+1)%poly.length],v=sub(b,a);
      for(const p of vertices){
        const q=project(p,a,b);
        if(dot(sub(q,a),sub(q,b))<-eps)save(q);
      }
      for(let d=0;d<2;d++)if(!close(v[d],0)){
        for(let n=Math.floor(Math.min(a[d],b[d]))+1;n<Math.max(a[d],b[d]);n++)
          save(add(a,times(v,(n-a[d])/v[d])));
      }
    });
    return [...points.values()];
  }
  function divide(parts,a,b) {
    // A chord must be valid in a single leaf. A vertex on the other side
    // of a pre-existing seam may be its endpoint, never its interior.
    for(let i=0;i<parts.length;i++){
      const pair=M.split(parts[i],a,b);
      if(pair)return {index:i,parts:[...parts.slice(0,i),...pair,...parts.slice(i+1)]};
    }
    return null;
  }
  // Choose the simplest readable pair of bases. Sides of a sloped triangle
  // are never used as its height unless that side is actually perpendicular.
  function recognise(p) {
    const n=p.length;
    if(n!==3&&n!==4)return null;
    const candidates=[];
    for(let i=0;i<n;i++){
      const [a,b,c,d]=[...p.slice(i),...p.slice(0,i)];
      const v=sub(b,a),base=M.distance(a,b);
      if(d&&!close(dot(perp(v),sub(c,d)),0))continue;
      const q=d&&M.distance(d,a)<M.distance(c,b)?d:c;
      const foot=project(q,a,b),height=M.distance(q,foot);
      const top=d?M.distance(c,d):0;
      const kind=!d?'triangle':!close(base,top)?'trapezium':
        close(dot(v,sub(c,b)),0)?'rectangle':'parallelogram';
      const score=(close(v[1],0)?4:close(v[0],0)?2:0)+(dot(sub(foot,a),sub(foot,b))<eps?1:0);
      candidates.push({kind,a,b,c,d,q,base,top,foot,height,score,area:height*(base+top)/2});
    }
    return candidates.sort((a,b)=>b.score-a.score||b.base-a.base)[0]||null;
  }
  // Separate descendants of each cut by opposite translations normal to it.
  function shifts(cuts) {
    const result=[[0,0]];
    for(const {index,a,b} of cuts){
      const v=times(perp(sub(b,a)),1/M.distance(a,b));
      const parent=result[index];
      result.splice(index,1,add(parent,v),sub(parent,v));
    }
    return result;
  }

  let draft,undo=[],redo=[],view;
  const shape=({kind,b,h,x,y})=>M.composite(kind,b,h,x,y);
  function fresh({kind='L',b=8,h=4,x=null,y=null}={}){
    return {kind,b,h,x,y,parts:null,cuts:[],saved:null};
  }
  const cleanView=()=>({edit:false,separate:false,index:null,show:false,zoom:1,perimeter:false});
  function mount(host,{T,shared}){
    const copyToShared=()=>{
      const {kind,b,h,x,y,parts}=draft;
      Object.assign(shared,{kind,b,h,x,y,parts});
    };
    if(!draft){draft=fresh(shared);view=cleanView();}
    else if(['kind','b','h','x','y','parts'].some(k=>shared[k]!==draft[k])){
      undo.push(draft);redo=[];
      draft=fresh(shared);view=cleanView();
    }
    host.classList.add('cut51');
    host.dataset.classroomActivity='polygon-dissection';
    const kinds={L:T('L 形','L shape'),T:T('T 形','T shape'),roof:T('尖頂屋','Pointed roof'),flat:T('平頂屋','Flat roof')};
    const labels={rectangle:T('長方形','Rectangle'),triangle:T('三角形','Triangle'),parallelogram:T('平行四邊形','Parallelogram'),trapezium:T('梯形','Trapezium')};
    host.innerHTML='<div class="head51"></div><svg role="group" aria-label="'+T('分割圖形','Dissection board')+'"></svg><div class="tools51"></div><output aria-live="polite"></output>';
    const [head,svg,tools,out]=host.children;
    let start=null,gesture=null,bad=null,notice='',cursor=null;
    const keys=new AbortController();
    const listen=(target,type,handler)=>target.addEventListener(type,handler,{signal:keys.signal});
    const palette=['#b5e5dc','#ffe3b2','#c5dafa','#f1cad8','#d9d0f7'];
    const partsOf=s=>s.parts||[shape(s).outline];
    const maxX=s=>['flat','T'].includes(s.kind)?(s.b-.5)/2:s.b-.5;
    const fmt=n=>String(+n.toFixed(n>0&&n<.001?7:3));
    const eq=n=>close(+fmt(n),n)?' = ':' ≈ ';
    const areaSum=ps=>{
      const vals=ps.map(p=>recognise(p)?.area);
      if(vals.includes(undefined))return '';
      const total=vals.reduce((a,b)=>a+b,0);
      return '<span class="math cut-total">'+vals.map(fmt).join(' + ')+(vals.some(n=>eq(n).includes('≈'))?' ≈ ':eq(total))+fmt(total)+' cm²</span>';
    };
    function work(g) {
      const avg=g.kind==='triangle'||g.kind==='trapezium';
      const bases=g.top&&avg?'('+fmt(g.base)+' + '+fmt(g.top)+')':fmt(g.base);
      const product=bases+' × '+fmt(g.height);
      const rounded=[g.base,g.top,g.height,g.area].some(n=>eq(n).includes('≈'));
      const display=avg?'<math><mfrac><mtext>'+product+'</mtext><mn>2</mn></mfrac></math>':product;
      return '<span class="math">'+display+(rounded?' ≈ ':' = ')+fmt(g.area)+' cm²</span>';
    }
    const button=(id,text,pressed,disabled=false)=>'<button data-cut="'+id+'"'+(pressed==null?'':' aria-pressed="'+pressed+'"')+(disabled?' disabled':'')+'>'+text+'</button>';
    const field=(key,label,value,min,max,step)=>'<label>'+label+' <input type="number" data-key="'+key+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+value+'"></label>';
    function controls(){
      const {kind,b,h,parts,saved}=draft;
      const {x,y}=shape(draft);
      const editing=view.edit;
      const select='<select data-key="kind" aria-label="'+T('圖形','Shape')+'">'+Object.entries(kinds).map(([v,n])=>'<option value="'+v+'" '+(kind===v?'selected':'')+'>'+n+'</option>').join('')+'</select>';
      head.innerHTML='<div>'+select+field('b',T('闊','Width'),b,4,10,.5)+field('h',T('高','Height'),h,3,8,.5)+' <span>cm</span></div>'+
        '<div>'+button('undo',T('復原','Undo'),null,!undo.length)+button('redo',T('重做','Redo'),null,!redo.length)+button('reset',T('重設','Reset'))+'</div>';
      const hint=editing?T('拖圓點改變尺寸。原有切線可按「復原」找回。','Drag a handle to reshape. Undo restores previous cuts.'):
        view.separate?T('找出兩片上同樣長的切口。拼回後還要把切口計入周界嗎？','Which cut edges match? Would you count them in the outer perimeter?'):
        !parts?T('第一刀怎樣切，才可以直接用已知長度？','Which first cut uses just the given lengths?'):
        T('點一片找底和高，或在同一片內再切一刀。','Tap a piece for its base and height, or cut again in one piece.');
      tools.innerHTML='<strong>'+hint+'</strong>'+
        (!editing&&!view.separate?'<div class="cut-hint">'+T('沿邊點兩下或從邊拉到邊。','Tap two boundary points or drag from edge to edge.')+'</div>':'')+
        '<div class="cut-row">'+button('edit',editing?T('返回切割','Back to cuts'):T('改形','Reshape'),editing)+
        (editing?'':button('separate',view.separate?T('拼回','Rejoin'):T('分開看','Separate'),view.separate,!parts))+'</div>'+
        (editing?'<div class="cut-fields">'+field('x',kind==='L'?T('左柱闊','Left arm'):kind==='T'?T('缺口闊','Gap width'):T('左斜邊的水平長','Left roof run'),x,.5,maxX(draft),kind==='flat'?.125:.25)+
          field('y',kind==='L'?T('下臂高','Bottom arm'):kind==='T'?T('缺口高','Gap height'):T('牆高','Wall height'),y,.5,h-.5,.5)+'</div>':
          (parts?'<div class="cut-row cut-parts">'+parts.map((p,i)=>button('p'+i,'<b style="background:'+palette[i%palette.length]+'">'+(i+1)+'</b>',view.index===i)).join('')+'</div>':'')+
          '<div class="cut-row">'+button('save',T('保留切法再試','Keep & retry'),null,!parts)+button('reveal',view.show?T('收起算式','Hide working'):T('顯示算式','Show working'),view.show,!parts)+'</div>')+
        (view.separate?button('perimeter',view.perimeter?T('收起周界','Hide perimeters'):T('比較周界','Compare perimeters'),view.perimeter):'')+
        (saved&&!editing?'<div class="cut-saved"><svg viewBox="-.3 -.3 '+(b+.6)+' '+(h+.6)+'" aria-hidden="true"><g transform="translate(0 '+h+') scale(1 -1)">'+
          saved.parts.map((p,i)=>'<polygon points="'+p.join(' ')+'" fill="'+palette[i%palette.length]+'" stroke="#173042" stroke-width=".07"/>').join('')+
          '</g></svg>'+button('swap',T('換回保留圖','Recall'))+'</div>':'')+
        '<div class="cut-row cut-zoom">'+button('out','−',null,view.zoom<=.7)+button('normal',Math.round(100*view.zoom)+'%')+button('in','＋',null,view.zoom>=1.1)+'</div>';
      for(const b of tools.querySelectorAll('.cut-parts button'))b.setAttribute('aria-label',T('第 '+b.textContent+' 片','Piece '+b.textContent));
      for(const [key,label] of [['out',T('縮小','Zoom out')],['normal',T('重設比例','Reset zoom')],['in',T('放大','Zoom in')]])tools.querySelector('[data-cut="'+key+'"]').setAttribute('aria-label',label);
    }
    // Link a measured length to two givens when a cut follows a notch.
    function derived(g){
      const {b,h,kind}=draft,{x,y}=shape(draft);
      const {a,b:end,c,d,q,foot}=g;
      const horizontal=(u,v,left,right)=>close(u[1],v[1])&&
        close(Math.min(u[0],v[0]),left)&&close(Math.max(u[0],v[0]),right);
      const pairs=d?[[a,end],[c,d]]:[[a,end]];
      const statements=[];
      if(kind==='L'&&pairs.some(pair=>horizontal(...pair,x,b)))
        statements.push(b+' − '+x+' = '+fmt(b-x)+' cm');
      if((kind==='flat'||kind==='T')&&pairs.some(pair=>horizontal(...pair,x,b-x)))
        statements.push(b+' − 2 × '+x+' = '+fmt(b-2*x)+' cm');
      if(close(q[0],foot[0])&&close(Math.max(q[1],foot[1]),h)&&close(Math.min(q[1],foot[1]),y))
        statements.push(h+' − '+y+' = '+fmt(h-y)+' cm');
      return statements.map(t=>'<span class="math">'+t+'</span>').join('　');
    }
    function message(){
      const {parts,saved}=draft;
      const text=bad?'<span class="cut-error">'+T('保留原圖。請在同一片內切，勿沿邊、穿過第三點或越過切線。','Cuts kept. Stay in one piece. Avoid edges, third vertices and earlier cuts.')+'</span>':
        start?T('起點已選。請選另一個邊界點。','Start chosen. Pick another boundary point.'):notice;
      let detail='';
      if(parts&&!view.edit){
        if(view.index!=null){
          const g=recognise(parts[view.index]);
          const bases=g?.kind==='trapezium'?T('兩條平行邊','Parallel sides')+eq(g.base)+fmt(g.base)+' cm'+T(' 及 ',' and ')+fmt(g.top)+' cm':
            g?T('底','Base')+eq(g.base)+fmt(g.base)+' cm':'';
          detail='<div><strong>'+(view.index+1)+' · </strong>'+(g?
            labels[g.kind]+'　'+bases+'　'+T('垂直高','Height')+eq(g.height)+fmt(g.height)+' cm':
            T('可以怎樣再分成基本圖形？','How can you split this into simpler shapes?'))+'</div>'+(g&&view.show?derived(g):'');
        }
        if(view.show){
          detail+='<div class="cut-working">'+parts.map((p,i)=>{
            const g=recognise(p);
            return '<div><b style="background:'+palette[i%palette.length]+'">'+(i+1)+'</b> '+(g?work(g):T('請再分割','Split further'))+'</div>';
          }).join('')+'</div>'+areaSum(parts);
        }
        if(view.separate&&view.perimeter){
          const rim=M.perimeter(shape(draft).outline);
          const extra=draft.cuts.reduce((t,c)=>t+M.distance(c.a,c.b),0);
          const sum=parts.reduce((t,p)=>t+M.perimeter(p),0);
          const sign=[rim,extra,sum].some(n=>eq(n).includes('≈'))?' ≈ ':' = ';
          detail+='<div>'+T('原圖周界','Outer perimeter')+eq(rim)+fmt(rim)+' cm　'+
            T('各片周界之和','Sum of piece perimeters')+sign+
            '<span class="math">'+fmt(rim)+' + 2 × '+fmt(extra)+sign+fmt(sum)+' cm</span></div>'+
            T('每道切口在兩片上各出現一次。','Each cut appears once on each adjoining piece.');
        }
      }
      if(saved&&view.show&&!view.edit)detail+='<div>'+T('保留的切法','Saved cuts')+'　'+(areaSum(saved.parts)||T('仍需分割','Split further'))+'</div>';
      out.innerHTML=text+detail;
      out.hidden=!out.innerHTML;
    }
    // Screen layout is independent of the mathematical scale. Dimensions,
    // handles and right-angle marks retain a readable size when zooming.
    const polygonPoints=p=>p.map(v=>v.join(',')).join(' ');
    const line=(a,b,stroke,w=2,extra='')=>'<path d="M'+a+' L'+b+'" fill="none" stroke="'+stroke+'" stroke-width="'+w+'" '+extra+'/>';
    const circle=(p,r,fill,extra='')=>'<circle cx="'+p[0]+'" cy="'+p[1]+'" r="'+r+'" fill="'+fill+'" '+extra+'/>';
    const tag=(p,text,fill='#173042',extra='')=>'<text x="'+p[0]+'" y="'+p[1]+'" fill="'+fill+'" '+extra+'>'+text+'</text>';
    const placedLabels=new Map();
    function labelPoint(poly) {
      const id=polygonPoints(poly);
      if(placedLabels.has(id))return placedLabels.get(id);
      // A concave piece's arithmetic centre may lie outside it.
      const bounds=[0,1].map(k=>[Math.min(...poly.map(p=>p[k])),Math.max(...poly.map(p=>p[k]))]);
      const midPt=poly.reduce((a,p)=>add(a,times(p,1/poly.length)),[0,0]);
      let best=midPt,r=-1;
      for(let i=0;i<15;i++)for(let j=0;j<15;j++){
        const p=bounds.map(([lo,hi],k)=>lo+(hi-lo)*([i,j][k]+.5)/15);
        let inside=false,margin=Infinity;
        poly.forEach((a,n)=>{
          const b=poly[(n+1)%poly.length],v=sub(b,a);
          if((a[1]>p[1])!==(b[1]>p[1])&&p[0]<a[0]+v[0]*(p[1]-a[1])/v[1])inside=!inside;
          const q=add(a,times(v,Math.max(0,Math.min(1,dot(sub(p,a),v)/dot(v,v)))));
          margin=Math.min(margin,M.distance(p,q));
        });
        const score=margin-.15*M.distance(p,midPt);
        if(inside&&score>r){best=p;r=score;}
      }
      if(placedLabels.size>120)placedLabels.clear();
      placedLabels.set(id,[best,r]);
      return [best,r];
    }
    let transform,points=[];
    function drawing(){
      const {kind,b,h,cuts,parts}=draft;
      const {outline,x,y}=shape(draft);
      const polys=parts||[outline];
      const width=svg.clientWidth||580,height=svg.clientHeight||390;
      svg.setAttribute('viewBox','0 0 '+width+' '+height);
      const gap=view.separate?Math.min(9,22/cuts.length):0;
      const offsets=shifts(cuts).map(v=>times(v,gap));
      // Keep a fixed margin so separation cannot scale the pieces. Include
      // the projected foot, even for an obtuse triangle with an external height.
      const foot=view.index==null?null:recognise(polys[view.index])?.foot;
      const extentX=foot?Math.max(b,2*Math.abs(foot[0]-b/2)):b;
      const extentY=foot?Math.max(h,2*Math.abs(foot[1]-h/2)):h;
      const size=Math.min((width-86)/extentX,(height-90)/extentY)*view.zoom;
      const scale=Math.max(1,Math.min((width-74)/extentX,(height-76)/extentY,size));
      const xy=([u,v])=>[width/2+(u-b/2)*scale,height/2-(v-h/2)*scale];
      transform={xy,back:([u,v])=>[b/2+(u-width/2)/scale,h/2-(v-height/2)/scale],scale};
      const loc=(i,p)=>xy(add(p,times(offsets[i],1/scale)));
      points=snapPoints(polys);
      const vertexKeys=new Set(polys.flat().map(pointKey));
      const active=!!start||gesture?.type==='cut'||cursor!=null;
      let art='',overlay='',hits='',measures='';
      if(view.separate)art+='<polygon points="'+polygonPoints(outline.map(xy))+'" fill="none" stroke="#9faec0" stroke-width="2" stroke-dasharray="4 5"/>';
      polys.forEach((p,i)=>{
        const poly=polygonPoints(p.map(v=>loc(i,v)));
        const selected=view.index===i;
        art+='<polygon points="'+poly+'" class="cut-piece" data-part="'+i+'" stroke="'+(selected?'#087a73':'#173042')+'" stroke-width="'+(selected?4:2.5)+'" fill="'+palette[i%palette.length]+'" opacity="'+(view.index!=null&&!selected?.65:1)+'"/>';
        if(!view.separate&&!view.edit)hits+='<polygon points="'+poly+'" fill="none" stroke="transparent" stroke-width="44" class="cut-hit"/>';
        if(parts){
          const [anchor,r]=labelPoint(p);
          if(r*scale>10)overlay+=tag(loc(i,anchor),i+1,'#173042','class="cut-tag"');
        }
        if(selected){
          const g=recognise(p);
          if(g){
            const pos=q=>loc(i,q);
            const a=pos(g.a),b=pos(g.b),q=pos(g.q),foot=pos(g.foot);
            art+=line(a,b,'#087a73',5);
            if(g.d)art+=line(pos(g.c),pos(g.d),'#087a73',5);
            if(dot(sub(foot,a),sub(foot,b))>eps)
              overlay+=line(M.distance(foot,a)<M.distance(foot,b)?a:b,foot,'#087a73',2,'stroke-dasharray="5 4"');
            const len=Math.min(11,g.height*scale*.35,g.base*scale*.33);
            const v=times(sub(q,foot),len/M.distance(q,foot));
            const u=times(sub(b,a),(M.distance(foot,a)<M.distance(foot,b)?len:-len)/M.distance(a,b));
            overlay+=line(foot,q,'#6641ac',3,'stroke-dasharray="6 4"')+
              '<path data-cut-right d="M'+add(foot,u)+' l'+v+' l'+times(u,-1)+'" stroke="#6641ac" stroke-width="2" fill="none"/>';
          }
        }
      });
      const dash='stroke-dasharray="6 5"';
      if(!view.separate)for(const cut of cuts)art+=line(xy(cut.a),xy(cut.b),'#995612',3,dash);
      else for(const [i,p] of polys.entries())p.forEach((a,j)=>{
        const b=p[(j+1)%p.length];
        for(const c of cuts){
          const v=sub(c.b,c.a);
          if(!close(dot(perp(v),sub(a,c.a)),0)||!close(dot(perp(v),sub(b,c.a)),0))continue;
          const [lo,hi]=[a,b].map(pt=>dot(sub(pt,c.a),v)/dot(v,v)).sort((p,q)=>p-q);
          if(Math.max(0,lo)<Math.min(1,hi))art+=line(loc(i,add(c.a,times(v,Math.max(0,lo)))),loc(i,add(c.a,times(v,Math.min(1,hi)))),'#995612',3,dash);
        }
      });
      if(!view.separate){
        // Four givens placed on different sides of the object.
        const dimension=(a,b,offset,n)=>{
          const A=add(xy(a),offset),B=add(xy(b),offset);
          const tick=times(offset,4/Math.hypot(...offset));
          const label=mid(A,B);
          if(!offset[0]&&(kind==='T'||kind==='flat')&&Math.abs(label[0]-width/2)>eps){
            const delta=label[0]-width/2;
            label[0]=Math.max(38,Math.min(width-38,width/2+Math.sign(delta)*Math.max(37,Math.abs(delta))));
          }
          const rotate=offset[0]?'transform="rotate(-90 '+label.join(' ')+')"':'';
          return line(A,B,'#758aa0',1.25)+line(sub(A,tick),add(A,tick),'#758aa0',1.5)+
            line(sub(B,tick),add(B,tick),'#758aa0',1.5)+tag(label,n+' cm','#213b54',rotate);
        };
        const full=kind==='T'?h:0,partial=h-full;
        const side=kind==='T'?-24:24;
        measures+=dimension([0,full],[b,full],[0,side],b)+dimension([0,0],[0,h],[-24,0],h)+
          dimension([0,partial],[x,partial],[0,-side],fmt(x))+dimension([b,0],[b,y],[24,0],y);
        if(kind==='T'||kind==='flat')measures+=dimension([b-x,partial],[b,partial],[0,-side],fmt(x));
        if(kind==='flat'||kind==='roof')measures+=line(xy([0,y]),xy([0,h]),'#8795a4',1,'stroke-dasharray="3 3"');
        if(kind==='T')for(const edge of [0,b])measures+=line(xy([edge,y]),xy([edge,0]),'#8795a4',1,'stroke-dasharray="3 3"');
      }
      if(view.edit){
        const handles=kind==='roof'||kind==='flat'?[[[x,h],'x'],[[b,y],'y']]:[[[x,y],'xy']];
        for(const [at,axis] of handles){
          overlay+=circle(xy(at),14,'#fff','stroke="#9b560e" stroke-width="2"')+circle(xy(at),8,'#ad600d');
          hits+=circle(xy(at),22,'transparent','class="cut-handle" data-resize="'+axis+'"');
        }
      }else if(!view.separate){
        const nearest=gesture?.type==='cut'?gesture.to:null;
        for(const [i,p] of points.entries()){
          const isVertex=vertexKeys.has(pointKey(p));
          const selected=p===nearest||start&&M.distance(start,p)<eps||i===cursor;
          const pos=xy(p);
          if(isVertex||selected||active){
            const canEnd=start&&M.distance(start,p)>eps&&divide(polys,start,p);
            overlay+=circle(pos,selected?8:isVertex?5.5:3.4,selected?'#ad600d':!active||canEnd?'#0a746c':'#96a5b4','stroke="white" stroke-width="1.5"');
          }
          hits+=circle(pos,4,'transparent','class="cut-hit" data-snap="'+i+'"');
        }
      }
      if(bad)overlay+=line(xy(bad[0]),xy(bad[1]),'#ba283b',4,dash)+circle(xy(bad[1]),7,'none','stroke="#ba283b" stroke-width="3"');
      if(gesture?.type==='cut'&&gesture.moved){
        const ok=gesture.to&&divide(polys,gesture.from,gesture.to);
        overlay+=line(xy(gesture.from),gesture.to?xy(gesture.to):gesture.current,ok?'#995612':'#a02b39',3,dash);
      }
      svg.innerHTML=art+'<g pointer-events="none">'+overlay+measures+'</g>'+hits;
      svg.setAttribute('tabindex',view.separate||view.edit?'-1':'0');
      if(cursor!=null&&points[cursor])svg.setAttribute('aria-label',T('邊界點 '+(cursor+1)+'，用方向鍵轉換，按 Enter 選取。','Boundary point '+(cursor+1)+'. Use the arrow keys and Enter.'));
      else svg.setAttribute('aria-label',T('分割圖形，方向鍵選點，按 Enter 落刀。','Dissect the shape. Choose points with arrows and Enter.'));
    }
    function render(){
      const active=host.contains(document.activeElement)?document.activeElement.dataset:null;
      copyToShared();
      controls();drawing();message();
      if(active?.cut)host.querySelector('[data-cut="'+active.cut+'"]')?.focus({preventScroll:true});
      if(active?.key)host.querySelector('[data-key="'+active.key+'"]')?.focus({preventScroll:true});
    }
    function clear(){
      start=bad=cursor=null;notice='';
    }
    function commit(next,previous=draft){
      undo.push(previous);
      if(undo.length>80)undo.shift();
      redo=[];draft=next;
      clear();view.index=null;view.separate=false;
    }
    function cancel(){
      if(gesture?.type==='resize')draft=gesture.previous;
      if(gesture&&svg.hasPointerCapture(gesture.id))svg.releasePointerCapture(gesture.id);
      gesture=null;clear();
    }
    function cut(a,b){
      const result=divide(partsOf(draft),a,b);
      if(!result){bad=[a,b];start=null;notice='';}
      else {
        // Order the seam so its positive normal points into the first child.
        const p=result.parts[result.index];
        const first=p.find(q=>Math.abs(dot(perp(sub(b,a)),sub(q,a)))>eps);
        const reverse=dot(perp(sub(b,a)),sub(first,a))<0;
        const seam={index:result.index,a:reverse?b:a,b:reverse?a:b};
        commit({...draft,parts:result.parts,cuts:[...draft.cuts,seam]});
      }
      render();
    }
    const choose=p=>{
      if(start)cut(start,p);
      else{bad=null;start=p;drawing();message();}
    };
    function action(id){
      cancel();
      const {parts,cuts,saved}=draft;
      if(id==='undo'||id==='redo'){
        const queue=id==='undo'?undo:redo;
        if(!queue.length)return;
        (id==='undo'?redo:undo).push(draft);draft=queue.pop();
        view.index=null;view.separate=false;view.edit=false;
      }else if(id==='reset'){
        commit(fresh());view=cleanView();
      }else if(id==='edit'){
        view.edit=!view.edit;view.index=null;view.separate=false;
      }else if(id==='separate'){
        view.separate=!view.separate;
      }else if(id==='save'){
        commit({...draft,saved:{parts,cuts},parts:null,cuts:[]});
        view.show=false;
      }else if(id==='swap'){
        commit({...draft,...saved,saved:parts?{parts,cuts}:null});
      }else if(id==='reveal')view.show=!view.show;
      else if(id==='perimeter')view.perimeter=!view.perimeter;
      else if(id.startsWith('p'))view.index=view.index===+id.slice(1)?null:+id.slice(1);
      else if(['out','normal','in'].includes(id))view.zoom=id==='normal'?1:Math.round((view.zoom+(id==='in'?.1:-.1))*10)/10;
      render();
    }
    function changed(next,previous){
      commit(next,previous);
      if(next.kind!==previous.kind)view=cleanView();
      if(previous.parts||previous.saved)notice=T('尺寸或圖形已改。按復原可找回原圖及切線。','Shape changed. Undo restores the original and its cuts.');
      render();
    }
    listen(host,'click',e=>{
      if(e.target.closest('[data-cut]'))action(e.target.closest('[data-cut]').dataset.cut);
      if(!gesture&&!view.edit&&e.target.hasAttribute('data-part')&&draft.parts)action('p'+e.target.dataset.part);
    });
    listen(host,'input',e=>{
      const key=e.target.dataset.key;
      if(!key)return;
      cancel();
      const val=key==='kind'?e.target.value:e.target.valueAsNumber;
      if(!e.target.validity.valid||val==null||Number.isNaN(val))return;
      if(val===(key==='x'||key==='y'?shape(draft)[key]:draft[key]))return;
      const next=fresh({...draft,[key]:val});
      if(['kind','b','h'].includes(key))next.x=next.y=null;
      changed(next,draft);
    });
    listen(host,'focusout',e=>{
      if(e.target.matches('input[data-key]')&&(!e.target.validity.valid||e.target.value==='')){
        const key=e.target.dataset.key;
        e.target.value=draft[key]??shape(draft)[key];
      }
    });
    function position(e){
      return new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());
    }
    function nearest(p){
      let distance=22,candidate=null;
      for(const q of points){
        const dist=M.distance(transform.xy(q),p);
        if(dist<distance){candidate=q;distance=dist;}
      }
      return candidate;
    }
    listen(svg,'pointerdown',e=>{
      if(view.separate||gesture||e.button!==0)return;
      const {x,y}=position(e),origin=[x,y],from=nearest(origin);
      const axis=e.target.dataset.resize;
      if(view.edit?!axis:!from)return;
      e.preventDefault();svg.setPointerCapture(e.pointerId);
      gesture={id:e.pointerId,origin,from,axis,type:view.edit?'resize':'cut',previous:draft};
      bad=null;notice='';cursor=null;
    });
    // Some touch browsers ignore touch-action on individual SVG shapes.
    // Intercept the accepted gesture only. A swipe on empty board still scrolls.
    svg.addEventListener('touchstart',e=>{
      if(gesture&&e.cancelable)e.preventDefault();
    },{passive:false,signal:keys.signal});
    function update(e){
      const {x,y}=position(e);
      const g=gesture;
      g.current=[x,y];
      if(M.distance(g.current,g.origin)>4)g.moved=true;
      if(g.type==='cut'){
        g.to=nearest(g.current);
        if(g.moved)start=g.from;
      }else if(g.moved){
        const {x,y}=shape(g.previous);
        const [dx,dy]=sub(transform.back(g.current),transform.back(g.origin));
        const snap=(v,max)=>Math.min(max,Math.max(.5,Math.round(v*2)/2));
        const sx=g.axis.includes('x')?snap(x+dx,maxX(draft)):x;
        const sy=g.axis.includes('y')?snap(y+dy,draft.h-.5):y;
        draft=sx===x&&sy===y?g.previous:fresh({...g.previous,x:sx,y:sy});
        for(const [key,n] of [['x',sx],['y',sy]])tools.querySelector('[data-key="'+key+'"]').value=n;
      }
    }
    listen(svg,'pointermove',e=>{
      if(gesture?.id!==e.pointerId)return;
      update(e);drawing();
    });
    listen(svg,'pointerup',e=>{
      if(gesture?.id!==e.pointerId)return;
      update(e);
      const g=gesture;
      gesture=null;
      if(g.type==='resize'){
        if(draft!==g.previous)changed(draft,g.previous);
        else render();
      }else if(!g.moved)choose(g.from);
      else if(g.to)cut(g.from,g.to);
      else {
        start=null;
        notice=T('請在邊上的點放手。原有切線已保留。','Release on a boundary point. Existing cuts are unchanged.');
        drawing();message();
      }
    });
    for(const type of ['pointercancel','lostpointercapture'])listen(svg,type,e=>{
      if(gesture?.id===e.pointerId){cancel();render();}
    });
    listen(svg,'keydown',e=>{
      if(view.edit||view.separate)return;
      if(e.key.startsWith('Arrow')){
        e.preventDefault();
        const d=['ArrowDown','ArrowRight'].includes(e.key)?1:-1;
        cursor=cursor==null?0:(cursor+d+points.length)%points.length;
        drawing();
      }else if(['Enter',' '].includes(e.key)){
        e.preventDefault();choose(points[cursor??0]);
      }
    });
    listen(document,'keydown',e=>{
      if(e.key==='Escape'&&(gesture||start||cursor!=null||bad)){cancel();render();}
    });
    const observer=new ResizeObserver(()=>drawing());
    observer.observe(svg);
    render();
    return ()=>{
      cancel();keys.abort();observer.disconnect();host.classList.remove('cut51');
    };
  }
  root.CutLab={mount,recognise,divide,snapPoints};
})(typeof window==='undefined'?globalThis:window);
