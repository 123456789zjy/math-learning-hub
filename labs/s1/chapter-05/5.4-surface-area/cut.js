/* P54f. Pull a full-depth piece out of the 12 by 8 end. The offcut,
   remaining prism, boundary, cost and both solution routes share this cut. */
(function(global){
  'use strict';
  const node=typeof module==='object'&&module.exports;
  if(node){
    require('../../../../assets/polygon-geometry.js');
    require('../../../../assets/prism-model.js');
    require('../../../../assets/geometry-renderer.js');
  }
  const P=global.PrismMath, R=global.GeometryRenderer;
  const limits={h:[1,20,.5],width:[.5,11.5,.5],floor:[.5,11.5,.5],depth:[.5,7.5,.5],price:[.01,100,.01],count:[1,100,1]};
  const rectangle=[[0,0],[12,0],[12,8],[0,8]];
  function initial(){
    return {kind:'whole',h:5,width:2,depth:3,floor:6,price:.05,count:80,open:false,
      highlight:false,edge:null,measure:false,method:'',cost:false,camera:{...R.isometric}};
  }
  function allowed(key,value){
    const [min,max,step]=limits[key];
    return Number.isFinite(value)&&value>=min&&value<=max&&
      Math.abs(value/step-Math.round(value/step))<1e-8;
  }
  function surface(s){
    if(!['whole','corner','groove'].includes(s.kind)||Object.keys(limits).some(k=>!allowed(k,s[k])))
      throw new RangeError('Invalid cutting dimensions or pricing');
    const {kind,h,width:w,depth:d,floor:b}=s;
    const x=12-w,left=(12-b)/2,right=12-left;
    let outline=rectangle, chip, fresh=[];
    if(kind==='corner'){
      outline=[[0,0],[x,0],[x,d],[12,d],[12,8],[0,8]];
      chip=[[x,0],[12,0],[12,d],[x,d]];
      fresh=[1,2];
    }else if(kind==='groove'){
      outline=[[0,0],[left,d],[right,d],[12,0],[12,8],[0,8]];
      chip=[[0,0],[12,0],[right,d],[left,d]];
      fresh=[0,1,2];
    }
    const full=P.geometry(rectangle,h), g=P.geometry(outline,h);
    const removed=chip?P.geometry(chip,h):null;
    const ends=s.open?1:2, total=g.T-(s.open?g.B:0),before=full.T-(s.open?full.B:0);
    const loss=removed?removed.B:0;
    const added=fresh.reduce((sum,i)=>sum+g.edges[i],0);
    const lost=kind==='corner'?w+d:kind==='groove'?12:0;
    // All price inputs are integer cents. Apply the rounding only once to the order.
    const cents=Math.round(total*Math.round(s.price*100)*s.count);
    return {g,removed,fresh,loss,ends,total,before,added,lost,cents};
  }
  const api={initial,surface,allowed,limits};
  if(node){module.exports=api;return;}
  global.SurfaceCut={...api,render};
  const num=n=>String(+n.toFixed(3));
  const eq=n=>Math.abs(n-Number(num(n)))<1e-9?' = ':' ≈ ';
  const money=n=>'$'+n.toFixed(2);
  const clamp=(v,min,max)=>Math.max(min,Math.min(max,v));
  const snap=(v,hi)=>clamp(Math.round(v*2)/2,.5,hi);
  const xy=p=>p.slice(0,2).join(',');
  const line=(a,b,color,w=3,more='')=>'<path d="M'+xy(a)+'L'+xy(b)+'" stroke="'+color+'" stroke-width="'+w+'" '+more+'/>';
  const ink='#98420b',accent='#056961';
  const grip=(p,towards,type,label)=>'<g transform="translate('+xy(p)+') rotate('+(Math.atan2(towards[1]-p[1],towards[0]-p[0])*180/Math.PI-90)+')" data-cut-grip="'+type+'"><title>'+label+'</title>'+
    '<circle r="22" fill="transparent"/><circle r="10" fill="#a9500c" stroke="white" stroke-width="2.5"/>'+
    '<path d="'+(type==='groove'?'M-4,-3L0,-6L4,-3M-4,3L0,6L4,3':'M0,-5V5M-4,1L0,5L4,1')+'" fill="none" stroke="white" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/></g>';
  const words=(x,y,label,color=accent)=>'<text x="'+x+'" y="'+y+'" fill="'+color+'" text-anchor="middle">'+label+'</text>';
  function controls(s,T){
    const button=(id,cn,en)=>'<button type="button" data-cut-cmd="'+id+'">'+T(cn,en)+'</button>';
    const field=(key,label,slider=false)=>{
      const [min,max,step]=limits[key],limitsHTML=' min="'+min+'" max="'+max+'" step="'+step+'" data-cut-key="'+key+'" aria-label="'+label+'"';
      return '<div class="cut54-field" data-cut-row="'+key+'"><label for="cut54-'+key+'">'+label+'</label>'+
        (slider?'<input type="range"'+limitsHTML+'>':'')+'<input id="cut54-'+key+'" type="number"'+limitsHTML+'></div>';
    };
    return '<div class="cut54"><h2>'+T('挖走一塊，哪些面消失了？哪些面剛剛露出來？','Which surfaces disappear when we cut away a piece? Which ones appear?')+'</h2>'+
      '<div class="cut54-stage"><div class="cut54-art">'+
        '<svg id="cut54-block" tabindex="0" aria-label="'+T('拖動旋轉，方向鍵轉向。','Drag or use arrow keys to turn the prism.')+'"></svg>'+
        '<div class="cut54-insets"><figure><figcaption>'+T('底面','Base')+' · cm</figcaption><svg id="cut54-plan" tabindex="0" aria-label="'+T('拖動切口。左右鍵選邊。','Drag the cut. Use left and right to select edges.')+'"></svg></figure>'+
        '<div class="cut54-offcut"><figure id="cut54-chip-wrap"><figcaption>'+T('移走部分（另按比例）','Offcut (rescaled)')+'</figcaption><svg id="cut54-chip"></svg></figure>'+
        '<div id="cut54-intro">'+T('把底面小圖的角點或上邊中點向內拖。','Drag the corner or top midpoint into the base diagram.')+'</div></div></div></div>'+
        '<div class="cut54-row">'+button('iso','等軸測','Isometric')+button('top','頂面','Top')+button('front','正面','Front')+button('side','側面','Side')+
          '<button data-cut-cmd="out" aria-label="'+T('縮小','Zoom out')+'">−</button><button data-cut-cmd="in" aria-label="'+T('放大','Zoom in')+'">+</button></div>'+
        '<output id="cut54-pick"></output><output id="cut54-change"></output></div>'+
      '<div class="cut54-tools">'+
        '<div class="cut54-row">'+button('whole','完整','Whole')+button('corner','缺角','Corner')+button('groove','梯形槽','Groove')+'</div>'+
        '<div id="cut54-guide">'+T('拖橙點調整切口。點側面，在底面找出對應邊。','Drag the dot to resize the cut. Tap a side to find its base edge.')+'</div>'+
        field('h',T('柱高','Height')+' h (cm)',true)+
        '<div class="cut54-dims">'+field('width',T('缺口闊','Cut width')+' (cm)')+field('floor',T('槽底闊','Floor width')+' (cm)')+field('depth',T('切入深度','Cut depth')+' (cm)')+'</div>'+
        '<div class="cut54-row">'+button('highlight','追蹤新面','Trace new faces')+button('measure','尺寸','Measures')+button('open','抽走上底','Open top')+'</div>'+
        '<div class="cut54-row">'+button('walk','沿底周計','By perimeter')+button('replace','扣舊補新','By replacement')+'</div>'+
        '<output class="cut54-math" id="cut54-area"></output>'+
        '<details id="cut54-paint"'+(s.cost?' open':'')+'><summary>'+T('塗漆費用','Painting cost')+'</summary>'+
          '<div class="cut54-dims">'+field('price',T('單價','Rate')+' ($/cm²)')+field('count',T('件數','Pieces'))+'</div>'+
          '<output class="cut54-math" id="cut54-fee"></output></details>'+
        '<output class="bad" id="cut54-error" role="status"></output></div></div>';
  }

  function render(ctx){
    const {root,s,T,save}=ctx;
    root.innerHTML=controls(s,T);
    const q=id=>root.querySelector('#cut54-'+id);
    const block=q('block'),plan=q('plan'),chip=q('chip');
    const cmd=k=>root.querySelector('[data-cut-cmd="'+k+'"]');
    const names={corner:T('切去一角','Cut a corner'),groove:T('切出梯形槽','Cut a groove')};
    const pressed=(key,on)=>cmd(key).setAttribute('aria-pressed',String(on));
    let data,planStep,axes;
    function box(svg){
      const w=Math.max(100,svg.clientWidth),h=Math.max(100,svg.clientHeight);
      svg.setAttribute('viewBox','0 0 '+w+' '+h);
      return [w,h];
    }
    function grips(project){
      const {kind,width,depth}=s;
      let art='';
      const x=kind==='corner'?12-width:12,z=kind==='whole'?0:depth;
      if(kind!=='groove')art+=grip(project([x,z]),project([x-1,z+1]),'corner',names.corner);
      if(kind!=='corner')art+=grip(project([6,z]),project([6,z+1]),'groove',names.groove);
      return art;
    }
    function drawPlan(){
      const [w,h]=box(plan),u=planStep=Math.min((w-52)/12,(h-52)/8);
      const project=([x,z])=>[w/2+(x-6)*u,h/2+(z-4)*u];
      const {g,fresh,removed}=data;
      const poly=(p,color,stroke,extra='')=>'<polygon points="'+p.map(a=>xy(project(a))).join(' ')+'" fill="'+color+'" stroke="'+stroke+'" stroke-width="2" '+extra+'/>';
      let art=removed?poly(removed.p,'#fff1d6','#ac6516','stroke-dasharray="4 4"'):'';
      art+=poly(g.p,'#c1e9df',accent);
      g.p.forEach((p,i)=>{
        const a=project(p),b=project(g.p[(i+1)%g.n]);
        if(s.edge===i)art+=line(a,b,ink,6,'stroke-linecap="round"');
        else if(s.highlight&&fresh.includes(i))art+=line(a,b,ink,4,'stroke-dasharray="6 3"');
        art+=line(a,b,'transparent',16,'data-cut-edge="'+i+'"');
      });
      const [x0,y0]=project([0,0]),[,y1]=project([12,8]);
      art+=words(w/2,y1+19,'12')+words(x0-14,h/2+6,'8');
      if(s.kind==='groove'){
        if(u*(8-s.depth)>36)art+=words(w/2,y0+s.depth*u+26,num(s.floor),ink);
        if(s.measure){
          // Anchor the label on the sloping edge, not the line across the mouth.
          const mid=project([3-s.floor/4,s.depth/2]);
          art+=line(mid,[w/2,y0-8],ink,1.3,'pointer-events="none"');
          art+=words(w/2,y0-6,(eq(g.edges[0]).includes('≈')?'≈ ':'')+num(g.edges[0]),ink);
        }
      }
      plan.innerHTML=art+grips(project);
    }
    function draw3D(){
      const {g,fresh,removed}=data;
      const [w,h]=box(block);
      const c=s.camera;
      // Keep the uncut envelope as the reference when either edge is dragged.
      const guides=rectangle.flatMap(([x,z])=>[[x,0,z],[x,s.h,z]]);
      const frame=global.PrismScene.frame([g],c,w,h,guides);
      const view=frame.view(g),pr=view.project;
      const top=R.facesViewer(g.faces[1],c),cap=top?s.h:0;
      const project=([x,z])=>pr([x,cap,z]);
      const [x,y]=project([0,0]);
      const [a,b]=project([1,0]),[u,v]=project([0,1]);
      const det=(a-x)*(v-y)-(b-y)*(u-x);
      axes=Math.abs(det)>(frame.scale*c.zoom)**2*.15?
        (dx,dy)=>[(dx*(v-y)-dy*(u-x))/det,((a-x)*dy-(b-y)*dx)/det]:null;
      // Thin open sheet: both sides can be seen but counted only once.
      const model=!s.open?g:{faces:g.faces.map((f,i)=>i===1?[]:
        R.facesViewer(f,c)?f:f.slice().reverse())};
      const marks=s.edge==null?(s.highlight?fresh:[]):[s.edge];
      let art=view.draw({model,roles:true,selected:marks.map(i=>i+2)});
      if(s.measure){
        const row=g.rows[0].map(pr);
        const i=row.reduce((best,p,k)=>p[0]<row[best][0]?k:best,0);
        const foot=g.rows[0][i],head=g.rows[1][i],f=row[i],t=pr(head);
        const [next,prev]=[g.rows[0][(i+1)%g.n],g.rows[0][(i+g.n-1)%g.n]];
        const along=pr(next)[0]-f[0]>pr(prev)[0]-f[0]?next:prev;
        if(Math.hypot(t[0]-f[0],t[1]-f[1])>10){
          art+='<g pointer-events="none">'+line(f,t,ink,3)+view.rightAngle(foot,head,along,ink)+
            words(clamp(f[0]-20,12,w-12),clamp((t[1]+f[1])/2+5,22,h-12),'h',ink)+'</g>';
        }
      }
      if(axes)art+=grips(project);
      block.innerHTML=art;
      if(removed){
        const [rw,rh]=box(chip);
        const part=global.PrismScene.frame([removed],{...c,zoom:1},rw,rh);
        chip.innerHTML=part.view(removed).draw();
      }else chip.innerHTML='';
    }
    function paintText(){
      const {kind,h,width,depth,floor,edge,method}=s;
      const {g,fresh,before,total,ends,lost,added,cents,loss}=data;
      const corner=kind==='corner',whole=kind==='whole';
      const twice=ends===2?'2 × ':'';
      const area=whole?'12 × 8':corner?'12 × 8 − '+width+' × '+depth:
        '12 × 8 − (12 + '+floor+') × '+depth+' ÷ 2';
      const line=(k,txt)=>'<div>'+k+txt.replace(/([\d.]+ cm²?)$/,'<span style="white-space:nowrap">$1</span>')+'</div>';
      const exact=eq(g.P)===' = ';
      const sideGiven=kind==='groove'?T('兩斜邊各','Each sloping edge')+(exact?' ':' ≈ ')+num(g.edges[0])+' cm':'';
      let result='',change='';
      if(method==='walk'){
        const path=exact?g.edges.map(num).join(' + ')+' = ':'';
        result=line('<i>B</i> = ',area+' = '+num(g.B)+' cm²')+
          line('<i>P</i>'+ (exact?' = ':' ≈ '),path+num(g.P)+' cm')+
          line('<i>T</i> = ',twice+'<i>B</i> + <i>P</i> × '+h+eq(total)+num(total)+' cm²');
      }
      if(method==='replace'){
        result=line(T('原來','Before')+'　',twice+'96 + 40 × '+h+' = '+num(before)+' cm²');
        if(!whole){
          const removedEnd=corner?width+' × '+depth:'(12 + '+floor+') × '+depth+' ÷ 2';
          const newEdges=fresh.map(k=>num(g.edges[k])).join(' + ');
          result+=line(T('每底少','Cut from one base')+'　',removedEnd+' = '+num(loss)+' cm²')+
            line(T('減去','Lost')+'　',twice+num(loss)+' + '+num(lost)+' × '+h+' = '+num(ends*loss+lost*h)+' cm²')+
            line(T('補回','New')+'　',exact?'('+newEdges+') × '+h+' = '+num(added*h)+' cm²':
              T('新邊總長','New length')+' × '+h+eq(added*h)+num(added*h)+' cm²')+
            line('<i>T</i>'+eq(total),num(total)+' cm²');
        }
      }
      if(method&&!whole){
        const more=total>before+1e-8, same=Math.abs(total-before)<1e-8;
        const delta=same?T('一樣多','No change'):
          (more?T('比原來多','More by'):T('比原來少','Less by'))+
          (exact?' ':' ≈ ')+num(Math.abs(total-before))+' cm²';
        result+='<div class="cut54-delta">'+delta+'</div>';
        // The cut passes through the whole block. The ends lose a fixed amount
        // of paper, while the extra strip grows with h. Use one common scale.
        const baseLost=ends*loss,sideGained=(added-lost)*h;
        // Reserve the tallest permitted strip so an unchanged base never
        // appears to shrink as the side gain passes the break-even height.
        const largest=Math.max(baseLost,(added-lost)*limits.h[1]);
        const bar=(label,value)=>'<span>'+label+'</span><span class="cut54-track"><span style="width:'+
          100*value/largest+'%"></span></span><span>'+(eq(value)===' = '?'':'≈ ')+num(value)+' cm²</span>';
        change=bar(s.open?T('一底減少','Lost from base'):T('兩底減少','Lost from bases'),baseLost)+
          bar(T('側面淨增加','Net gain on sides'),sideGained);
      }
      q('area').innerHTML=result;
      q('change').innerHTML=change;
      q('fee').innerHTML=s.cost?line(T('合共','Total')+'　','<i>T</i> × '+money(s.price)+' × '+s.count+
        (Math.abs(total*Math.round(s.price*100)*s.count-cents)>1e-8?' ≈ ':' = ')+money(cents/100)):'';
      q('guide').hidden=whole;
      q('intro').hidden=!whole;
      const pieces=[];
      if(sideGiven)pieces.push(sideGiven);
      if(edge!=null){
        const length=g.edges[edge];
        pieces.push((fresh.includes(edge)?T('新露面','New face'):T('原有側面','Original side'))+
          (s.measure?'　'+T('邊長','Length')+eq(length)+num(length)+' cm':''));
        if(method)pieces.push(T('所選面積','Selected area')+eq(length*h)+num(length*h)+' cm²');
      }
      if(s.measure)pieces.push('<i>h</i> = '+h+' cm');
      if(!axes)pieces.push(T('用底面小圖拖動切口。','Drag the cut on the base diagram.'));
      if(s.open)pieces.push(T('開口薄盒只計一底。','Open sheet box with one base.'));
      if(!exact&&(s.cost||method))pieces.push(T('以未捨入長度計算。','Lengths stay unrounded in calculations.'));
      q('pick').innerHTML=pieces.join(' · ');
    }
    function refresh(){
      data=surface(s);
      for(const k of ['whole','corner','groove'])pressed(k,k===s.kind);
      for(const k of ['measure','open','highlight'])pressed(k,s[k]);
      for(const k of ['replace','walk'])pressed(k,s.method===k);
      cmd('highlight').disabled=s.kind==='whole';
      for(const k of ['width','floor','depth']){
        root.querySelector('[data-cut-row="'+k+'"]').hidden=s.kind==='whole'||
          k==='width'&&s.kind!=='corner'||k==='floor'&&s.kind!=='groove';
      }
      for(const input of root.querySelectorAll('[data-cut-key]')){
        if(input===document.activeElement&&input.type==='number')continue;
        const k=input.dataset.cutKey;
        input.value=k==='price'?s[k].toFixed(2):s[k];
      }
      q('chip-wrap').style.visibility=data.removed?'visible':'hidden';
      cmd('open').textContent=s.open?T('放回上底','Close top'):T('抽走上底','Open top');
      cmd('out').disabled=s.camera.zoom<=.6;
      cmd('in').disabled=s.camera.zoom>=1.13;
      draw3D();drawPlan();paintText();
    }
    function preset(k){
      Object.assign(s,{kind:k,edge:null,depth:k==='groove'?4:3,width:2,floor:6});
    }
    function action(k){
      save();
      q('error').textContent='';
      if(['corner','whole','groove'].includes(k))preset(k);
      else if(['measure','open','highlight'].includes(k)){
        s[k]=!s[k];
        if(k==='highlight')s.edge=null;
      }else if(k==='replace'||k==='walk')s.method=k===s.method?'':k;
      else if(k==='in'||k==='out')s.camera.zoom=clamp(+num(s.camera.zoom+(k==='in' ? .15 : -.15)),.6,1.13);
      else{
        s.camera={...R.isometric};
        if(k!=='iso')Object.assign(s.camera,{yaw:k==='side'?Math.PI/2:0,pitch:k==='top'?-Math.PI/2:0});
      }
      refresh();
    }
    for(const btn of root.querySelectorAll('[data-cut-cmd]'))btn.onclick=()=>action(btn.dataset.cutCmd);
    q('paint').ontoggle=e=>{
      const open=e.currentTarget.open;
      if(open===s.cost||!ctx.active())return;
      save();s.cost=open;refresh();
    };
    for(const input of root.querySelectorAll('[data-cut-key]')){
      const k=input.dataset.cutKey;
      let saved=false;
      input.oninput=()=>{
        const n=input.valueAsNumber,ok=allowed(k,n);
        const [min,max,step]=limits[k];
        q('error').textContent=ok?'':T('有效範圍','Valid range')+' '+min+'–'+max+
          ' · '+T('每格','Step')+' '+step;
        input.setAttribute('aria-invalid',String(!ok));
        if(!ok||s[k]===n)return;
        if(!saved){save();saved=true;}
        s[k]=n;refresh();
      };
      const commit=()=>{
        saved=false;
        input.value=k==='price'?s[k].toFixed(2):s[k];
        input.removeAttribute('aria-invalid');
      };
      input.onchange=commit;
      input.onblur=commit;
      input.onpointercancel=()=>{if(saved)ctx.cancel();saved=false;};
    }
    block.onkeydown=e=>{
      const key=e.key;
      if(!['ArrowUp','ArrowDown','ArrowRight','ArrowLeft','Home'].includes(key))return;
      e.preventDefault();
      if(key==='Home'){action('iso');return;}
      save();
      if(key==='ArrowUp'||key==='ArrowDown')s.camera.pitch=clamp(s.camera.pitch+(key==='ArrowUp'?-.15:.15),-Math.PI/2,Math.PI/2);
      else s.camera.yaw+=key==='ArrowLeft'?-.15:.15;
      refresh();
    };
    function pick(i){
      if(i==null||i<0||i>=data.g.n)return;
      save();s.edge=s.edge===i?null:i;refresh();
    }
    plan.onkeydown=e=>{
      if(!['ArrowRight','ArrowLeft','Escape'].includes(e.key))return;
      e.preventDefault();
      const n=data.g.n;
      if(e.key==='Escape')pick(s.edge);
      else if(e.key==='ArrowRight')pick(s.edge==null?0:(s.edge+1)%n);
      else pick(s.edge==null?n-1:(s.edge+n-1)%n);
    };
    function attach(svg){
      const touches=new Map();
      let drag=null;
      const span=()=>{
        const [a,b]=[...touches.values()];
        return Math.max(1,Math.hypot(b[0]-a[0],b[1]-a[1]));
      };
      svg.onpointerdown=e=>{
        if(e.button!==0||touches.size>=2)return;
        const grip=e.target.closest('[data-cut-grip]')?.dataset.cutGrip;
        const edge=e.target.dataset.cutEdge;
        const face=e.target.dataset.face;
        if(svg===plan&&!grip&&edge==null)return;
        if(touches.size&&svg===plan)return;
        touches.set(e.pointerId,[e.clientX,e.clientY]);
        svg.setPointerCapture(e.pointerId);
        if(touches.size===2){
          drag={span:span(),zoom:s.camera.zoom,saved:drag.saved};
          return;
        }
        drag={grip,x:e.clientX,y:e.clientY,width:s.kind==='whole'?0:s.width,depth:s.kind==='whole'?0:s.depth,
          edge:edge==null?(face==null?null:Number(face)-2):Number(edge),yaw:s.camera.yaw,pitch:s.camera.pitch,
          from:svg===plan?(x,y)=>[x/planStep,y/planStep]:axes,saved:false};
      };
      svg.onpointermove=e=>{
        if(!drag||!touches.has(e.pointerId))return;
        touches.set(e.pointerId,[e.clientX,e.clientY]);
        const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
        if(!drag.saved&&!drag.span&&Math.hypot(dx,dy)<4)return;
        if(!drag.saved){save();drag.saved=true;}
        if(drag.span){
          s.camera.zoom=clamp(drag.zoom*span()/drag.span,.6,1.13);
        }else if(drag.grip&&drag.from){
          const [deltaX,deltaY]=drag.from(dx,dy);
          const w=drag.width-deltaX,d=drag.depth+deltaY;
          const corner=drag.grip==='corner';
          const next=d<.25||(corner&&w<.25)?'whole':drag.grip;
          if(next!==s.kind)s.edge=null;
          s.kind=next;
          if(next!=='whole'){
            s.depth=snap(d,7.5);
            if(corner)s.width=snap(w,11.5);
          }
        }else if(svg===block){
          s.camera.yaw=drag.yaw+dx*.011;
          s.camera.pitch=clamp(drag.pitch+dy*.011,-Math.PI/2,Math.PI/2);
        }
        refresh();
      };
      svg.onpointerup=e=>{
        if(!touches.delete(e.pointerId)||!drag)return;
        if(!drag.saved&&!drag.span&&!drag.grip)pick(drag.edge);
        drag=null;touches.clear();
      };
      svg.onpointercancel=svg.onlostpointercapture=e=>{
        if(!touches.has(e.pointerId))return;
        const restore=drag?.saved;
        drag=null;touches.clear();
        if(restore)ctx.cancel();
      };
    }
    attach(block);attach(plan);refresh();
    if(typeof ResizeObserver!=='undefined'){
      const observer=new ResizeObserver(()=>{
        if(!block.isConnected||!ctx.active()){observer.disconnect();return;}
        if(block.clientWidth){draw3D();drawPlan();paintText();}
      });
      observer.observe(block);observer.observe(plan);
    }
  }
})(typeof window==='undefined'?globalThis:window);
