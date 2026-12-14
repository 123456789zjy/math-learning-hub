/* P54e. The two packages share a camera. The two strips share a ruler. */
(function (root) {
  'use strict';
  const {GeometryRenderer:R, PrismMath:M, PrismScene:S}=root;
  const initial=()=>({
    mode:'area', kind:'rectangle', w:3, d:4, h:7, camera:{...R.isometric,panX:0,panY:0},
    measures:false, details:false, paper:[false,false], picked:[-1,-1], views:false
  });
  const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
  const near=(x,y)=>Math.abs(x-y)<1e-8;
  const fmt=v=>String(+v.toFixed(3));
  const measure=v=>(near(+fmt(v),v)?' = ':' ≈ ')+fmt(v);
  const bounds={w:[2,10],d:[2,8],h:[1,12]};
  function build(kind,w,d,h){
    const p=kind==='triangle'?[[0,0],[w,0],[0,d]]:M.base('rectangle',w,d);
    return {...M.geometry(p.map(([x,z])=>[x-w/2,z-d/2]),h),w,d};
  }
  function pair(s){
    if(!['rectangle','triangle'].includes(s.kind))return null;
    const tri=s.kind==='triangle';
    let {w,d,h}=s,a;
    if(s.mode==='height'){
      a=build(s.kind,3,4,5);
      w=a.w; d=a.d;
    }else if(s.mode==='volume'){
      a=build(s.kind,2,5,6);
      h=a.V/(w*d*(tri?.5:1));
    }else if(s.mode==='area'){
      a=build(s.kind,2,6,5);
      d=a.B/(w*(tri?.5:1)); h=a.h;
    }else if(s.mode==='perimeter'){
      a=build(s.kind,2,tri?4.8:5,5);
      // For right triangles resolve the given perimeter internally. No
      // missing side is asked of the class. The sloping length is supplied.
      d=tri?a.P*(a.P-2*w)/(2*(a.P-w)):a.P/2-w;
      h=a.h;
    }else return null;
    if(![w,d,h].every(Number.isFinite)||w<2||w>10||d<2||d>8||h<1||h>12)return null;
    return [a,build(s.kind,w,d,h)];
  }
  const fields=mode=>mode==='height'?['h']:mode==='volume'?['w','d']:['w'];
  function change(s,key,value){
    if(!fields(s.mode).includes(key)||!Number.isInteger(2*value)||!pair({...s,[key]:value}))return false;
    s[key]=value;
    return true;
  }
  function limits(s,key){
    const [lo,hi]=bounds[key];
    const allowed=[];
    for(let x=lo;x<=hi;x+=.5)if(pair({...s,[key]:x}))allowed.push(x);
    return [allowed[0],allowed.at(-1)];
  }
  function choose(s,key,value){
    const next={...s,[key]:value,w:3,d:4,h:7,picked:[-1,-1]};
    if(!pair(next))return false;
    Object.assign(s,next);
    return true;
  }

  function render({root:host,s,T,save,cancel,active}){
    const names=[T('甲','A'),T('乙','B')];
    const scenarios={
      area:T('同底面積、同高','Equal base area and height'),
      perimeter:T('同周界、同高','Equal perimeter and height'),
      volume:T('同體積','Equal volume'),
      height:T('同底改高','Same base, vary height')
    };
    const questions={
      area:T('兩柱底面積相等，柱高也相同，哪裏還可能多用紙？','The bases have equal area and the heights match. Where might one need extra paper?'),
      perimeter:T('沿底部走一圈一樣長，兩張包裝紙一定一樣大嗎？','The distances around the bases match. Will the packages need the same amount of paper?'),
      volume:T('能裝下同樣多的水，是否用同樣多的紙？','Same capacity. Does that mean the same amount of paper?'),
      height:T('只拉高乙柱，包裝紙的哪幾塊會變大？','Raise the top of B. Which pieces of paper grow?')
    };
    const dimensions={
      w:T('乙底邊','B · base edge'),d:T('乙另一底邊','B · other edge'),h:T('乙柱高','B · height')
    };
    const views={iso:T('等軸測','Isometric'),front:T('正面','Front'),side:T('側面','Side'),top:T('頂面','Top'),minus:'−',plus:'+'};
    const options=obj=>Object.entries(obj).map(([key,name])=>'<option value="'+key+'">'+name+'</option>').join('');
    const button=(key,txt)=>'<button type="button" data-package="'+key+'">'+txt+'</button>';
    const caption=i=>'<div class="pack-title"><strong>'+names[i]+'</strong>'+button('paper'+i,T('側面帶','Strip'))+'</div>';
    const shape=i=>'<div>'+caption(i)+'<svg role="group" tabindex="0" data-solid="'+i+'" aria-label="'+names[i]+' · '+T('方向鍵旋轉，Home 復位','Arrows to rotate, Home to reset')+'"></svg><div class="pack-size"></div></div>';
    const input=key=>'<div class="pack-input" data-dimension="'+key+'"><label for="pack-'+key+'">'+dimensions[key]+' (cm)</label>'+
      '<input type="range" step=".5" aria-label="'+dimensions[key]+'"><input type="number" id="pack-'+key+'" step=".5" inputmode="decimal"></div>';
    host.innerHTML='<div class="pack54"><p class="pack-question"></p><div class="pack-layout">'+
      '<div class="pack-stage"><div class="pack-solids">'+shape(0)+shape(1)+'</div>'+
      '<div class="pack-strips"></div></div>'+
      '<div class="pack-tools"><label>'+T('比較條件','Compare')+'<select data-key="compare">'+options(scenarios)+'</select></label>'+
      '<div class="pack-hint"></div><div class="pack-reveal">'+button('paper',T('對齊兩帶','Align strips'))+
      button('measures',T('尺寸','Lengths'))+button('details',T('比較用紙','Compare areas'))+'</div>'+
      '<div class="pack-error" role="status"></div>'+Object.keys(dimensions).map(input).join('')+'<output class="pack-results"></output>'+
      '<label>'+T('兩柱底形','Both bases')+'<select data-key="pack-kind">'+options({rectangle:T('長方形','Rectangle'),triangle:T('直角三角形','Right triangle')})+'</select></label>'+
      '<div class="pack-row">'+button('restore',T('原來尺寸','Original sizes'))+button('views',T('共同視角','Shared view'))+'</div>'+
      '<div class="pack-cameras">'+Object.entries(views).map(([key,name])=>button(key,name)).join('')+'</div></div></div></div>';
    const wrap=host.querySelector('.pack54'), q=sel=>wrap.querySelector(sel);
    const camera=s.camera, two=Array.from(wrap.querySelectorAll('svg[data-solid]'));
    const mode=q('[data-key=compare]'),kind=q('[data-key=pack-kind]');
    const control=key=>q('[data-package="'+key+'"]');
    control('minus').ariaLabel=T('縮小','Zoom out');
    control('plus').ariaLabel=T('放大','Zoom in');
    const show=(key,on)=>control(key).setAttribute('aria-pressed',String(on));
    const eachInput=k=>q('[data-dimension="'+k+'"]');
    let axis, current, error='';
    function draw(){
      const models=pair(s);
      const w=two[0].clientWidth,h=two[0].clientHeight;
      if(!w||!h)return;
      current=models;
      // Project relative to a common ground origin, even for unequal heights.
      const ground=models.flatMap(m=>m.faces.flat());
      const frame=S.frame(models,camera,w-26,h-26,ground);
      const n=s.mode==='height'?'h':'w';
      axis=null;
      models.forEach((m,i)=>{
        const v=frame.view(m), p=v.project;
        const grip=n==='h'?m.rows[1][1]:m.rows[0][1];
        let art=v.draw({roles:true,highlight:s.paper[i]&&s.picked[i]>=0?s.picked[i]+2:null});
        if(s.measures){
          // Choose a visible foot with space for the right angle. The handle
          // lives at vertex 1 so prefer the other end of its bottom edge.
          const front=m.rows[0].map((a,j)=>{
            const b=m.rows[1][j], [x,y,z]=p(a);
            const exposed=!v.hiddenAt(a)&&!v.hiddenAt(b);
            return {a,b,j,x,y,score:(exposed?1e3:0)+(j!==1?100:0)-z};
          }).sort((a,b)=>b.score-a.score)[0];
          const {a,b,j,x,y}=front,[u,t]=p(b);
          const candidates=[m.rows[0][(j+1)%m.n],m.rows[0][(j+m.n-1)%m.n]];
          const marks=candidates.map(c=>v.rightAngle(a,b,c));
          const mark=marks.find(k=>k.includes('square'))||marks[0];
          const labelX=clamp(x+(x<(w-26)/2?-13:13),3,w-29);
          art+='<g pointer-events="none" stroke="#a7520e"><path d="M'+x+','+y+'L'+u+','+t+'" stroke-width="3"/>'+
            '<g stroke="none">'+mark+'</g>'+(Math.abs(t-y)>30?'<text x="'+labelX+'" y="'+((y+t)/2+4)+'" class="math-variable" font-size="19" text-anchor="middle" fill="#974406" stroke="#fff" stroke-width="3" paint-order="stroke">h</text>':'')+'</g>';
        }
        if(i===1){
          const [x,y]=p(grip);
          const [lo,hi]=limits(s,n), step=s[n]+.5>hi?-.5:.5;
          const other=pair({...s,[n]:s[n]+step})?.[1];
          const [u,t]=other?p(other.rows[n==='h'?1:0][1]):[x,y];
          const dx=(u-x)/step,dy=(t-y)/step,L=Math.hypot(dx,dy);
          if(L>1.5&&hi>lo){
            axis={dx,dy,n,lo,hi};
            const angle=Math.atan2(dy,dx)*180/Math.PI;
            art+='<g data-package-grip="'+n+'" transform="translate('+x+' '+y+') rotate('+angle+')" cursor="grab">'+
              '<circle r="22" fill="transparent"/><circle r="13" stroke="#fff" stroke-width="2" fill="'+(n==='h'?'#a7520e':'#087a73')+'"/>'+
              '<path d="M-3 -4L-7 0L-3 4M3 -4L7 0L3 4" stroke="white" stroke-linecap="round" stroke-width="2" fill="none"/></g>';
          }
        }
        const svg=two[i];
        svg.setAttribute('viewBox','0 0 '+w+' '+h);
        svg.innerHTML='<g transform="translate(13 13)">'+art+'</g>';
        const caption=svg.nextElementSibling;
        caption.hidden=!s.measures;
        const edgeList=m.edges.map(x=>'<span>'+(near(+fmt(x),x)?'':'≈ ')+fmt(x)+'</span>').join(', ');
        caption.innerHTML=edgeList+' cm<br><span><i>P</i>'+measure(m.P)+' cm</span>　<span><i>h</i>'+measure(m.h)+' cm</span>';
      });
      const hint=q('.pack-hint');
      hint.textContent=Math.abs(Math.cos(camera.pitch))<.04?T('柱高沿視線方向。轉動兩柱可再看到柱高。','The heights point towards you. Turn the prisms to see their lengths.'):
        !axis?T('轉動立體再拖，或用下面的尺寸。','Turn the solids or use the size controls.'):
        n==='h'?T('拖乙柱頂。點側面，找回對應的包裝紙。','Drag the top of B. Tap a side to locate its paper.'):
        T('拖乙的底角。點側面，找回對應的包裝紙。','Drag the base corner of B. Tap a side to locate its paper.');
      drawStrips(models);
    }

    function drawStrips(models){
      const box=q('.pack-strips');
      box.hidden=!s.paper.some(Boolean);
      if(box.hidden)return;
      // Leave both rows on exactly the same scale even if one strip is hidden.
      // Their two caps are placed beside them for counting, not joined as a net.
      const w=box.clientWidth,maxP=Math.max(...models.map(m=>m.P));
      const baseW=Math.max(...models.map(m=>m.w));
      const high=models.map(m=>Math.max(m.h,m.d));
      const scale=Math.min((w-98)/(maxP+2*baseW),156/(high[0]+high[1]));
      const x0=54+(w-98-(maxP+2*baseW)*scale)/2;
      const capX=x0+maxP*scale+18, end=x0+models[0].P*scale;
      let html='',y=8;
      for(const [i,m] of models.entries()){
        if(!s.paper[i])continue;
        const h=m.h*scale,mid=y+Math.max(44,high[i]*scale)/2,top=mid-h/2;
        let x=x0;
        html+='<g data-cycle="'+i+'" cursor="pointer" role="button" aria-label="'+names[i]+' · '+T('下一側面','Next panel')+'">'+
          '<rect x="'+(x0-52)+'" y="'+(mid-22)+'" width="44" height="44" rx="10" fill="white" stroke="#bac7d8"/>'+
          '<text font-size="16" x="'+(x0-30)+'" y="'+(mid+6)+'" font-weight="650" text-anchor="middle">'+names[i].split(' / ')[0]+' ›</text></g>';
        for(const [k,len] of m.edges.entries()){
          const width=len*scale,selected=k===s.picked[i];
          html+='<g data-band="'+i+'" data-panel-index="'+k+'" cursor="pointer">'+
            '<rect x="'+x+'" y="'+top+'" width="'+width+'" height="'+h+'" fill="'+
            (selected?'#77b6fa':k%2?'#cae3fa':'#b0d5f4')+'" stroke="'+(selected?'#185baf':'#345a7d')+
            '" stroke-width="'+(selected?3:1.5)+'"/>';
          if(selected)html+='<circle cx="'+(x+width/2)+'" cy="'+mid+'" r="4" fill="#173a54"/>';
          if(width>17)html+='<rect x="'+x+'" y="'+(mid-Math.max(44,h)/2)+'" width="'+width+'" height="'+Math.max(44,h)+'" fill="transparent"/>';
          html+='</g>';x+=width;
        }
        for(const offset of [0,1]){
          const cx=capX+offset*(baseW*scale+8);
          html+='<polygon points="'+m.p.map(([u,v])=>(cx+(u+m.w/2)*scale)+','+(mid+v*scale)).join(' ')+
            '" fill="#a4ded3" stroke="#086961" stroke-width="1.7"/>';
        }
        y+=Math.max(44,high[i]*scale)+10;
      }
      if(s.paper.every(Boolean)){
        html+='<path d="M'+x0+' 2V'+(y-4)+' M'+end+' 2V'+(y-4)+'" fill="none" stroke="#1d4868" stroke-width="2" stroke-dasharray="4 4" pointer-events="none"/>';
      }
      const bands=q('.pack-bands');
      bands.setAttribute('viewBox','0 0 '+w+' '+y);
      bands.style.height=y+'px';
      bands.innerHTML=html;
      q('.pack-legend').textContent=T('側面帶與兩底同尺。點紙帶的一格找回側面。','Strips and paired bases to scale. Tap a panel to locate its face.');
    }
    q('.pack-strips').innerHTML='<svg class="pack-bands" role="group" tabindex="0" aria-label="'+
      T('各柱側面帶與兩個底面。左右鍵選面，上下鍵換柱。','Side strips and pairs of bases. Left and right select a panel, up and down switch prisms.')+'"></svg><div class="pack-legend"></div>';

    function result(){
      const out=q('.pack-results');
      out.hidden=!s.details;
      if(!s.details)return;
      const [a,b]=current;
      const lines=current.map((m,i)=>{
        const left=m.B*2,right=m.P*m.h;
        const exact=[left,right,m.T].every(x=>near(x,+fmt(x)));
        const expression=exact?fmt(left)+' + '+fmt(right)+' = '+fmt(m.T):
          '2<i>B</i> + <i>Ph</i>'+measure(m.T);
        return '<div><strong>'+names[i]+'</strong><div class="math"><i>T</i> = '+expression+
         ' cm²</div><div class="pack-quantities">'+['B','P','h','V'].map((key,j)=>
           '<span><i>'+key+'</i>'+measure(m[key])+' cm'+['²','','','³'][j]+'</span>').join('')+'</div></div>';
      });
      const difference=(val,key)=>'<span>'+key+' <b>'+(near(val,0)?'0':(near(+fmt(val),val)?'':'≈ ')+
        (val>0?'+':'−')+fmt(Math.abs(val)))+' cm²</b></span>';
      const delta=2*(b.B-a.B), band=b.P*b.h-a.P*a.h;
      out.innerHTML='<div class="pack-rule">'+T('兩底面積 + 側面積','Two bases + side strip')+
        '　<span class="math"><i>T</i> = 2<i>B</i> + <i>Ph</i></span></div><div class="pack-totals">'+lines.join('')+'</div><div class="pack-difference">'+
        '<strong>'+names[1]+' − '+names[0]+'</strong>'+
        difference(delta,T('兩底','Bases'))+difference(band,T('側面帶','Strip'))+
        difference(b.T-a.T,T('總面積','Total'))+'</div>';
    }
    function refresh(){
      mode.value=s.mode;kind.value=s.kind;
      q('.pack-question').textContent=questions[s.mode];
      const keys=fields(s.mode);
      for(const key of Object.keys(bounds)){
        const row=eachInput(key);row.hidden=!keys.includes(key);
        if(row.hidden)continue;
        const [min,max]=limits(s,key);
        for(const field of row.querySelectorAll('input')){
          field.min=min;field.max=max;
          if(field.value!==String(s[key]))field.value=s[key];
        }
      }
      for(const key of ['measures','details','views'])show(key,s[key]);
      s.paper.forEach((on,i)=>show('paper'+i,on));show('paper',s.paper.every(Boolean));
      q('.pack-cameras').hidden=!s.views;
      q('.pack-error').textContent=error;
      q('.pack-error').hidden=!error;
      draw();result();
    }
    function select(i,k){
      save();
      s.picked[i]=s.picked[i]===k?-1:k;
      s.paper[i]=true;refresh();
    }
    q('.pack-bands').addEventListener('click',e=>{
      const hit=e.target.closest('[data-band]');
      if(hit)select(+hit.dataset.band,+hit.dataset.panelIndex);
      const cycle=e.target.closest('[data-cycle]');
      if(cycle){
        const i=+cycle.dataset.cycle;
        select(i,(s.picked[i]+1)%current[i].n);
      }
    });
    let keyboardBand=s.paper[0]?0:1;
    q('.pack-bands').addEventListener('keydown',e=>{
      if(!e.key.startsWith('Arrow'))return;
      e.preventDefault();
      const key=e.key.slice(5);
      const switchBand=['Up','Down'].includes(key);
      if(!s.paper[keyboardBand]||(switchBand&&s.paper.every(Boolean)))keyboardBand=1-keyboardBand;
      const k=s.picked[keyboardBand], count=current[keyboardBand].n;
      const next=k<0?0:(k+count+(key==='Left'?-1:1))%count;
      if(!switchBand||k<0)select(keyboardBand,switchBand?0:next);
    });
    function setView(key){
      const {yaw,pitch}=R.isometric;
      const poses={iso:{yaw,pitch},front:{yaw:0,pitch:0},side:{yaw:Math.PI/2,pitch:0},top:{yaw:0,pitch:-Math.PI/2}};
      if(poses[key])Object.assign(camera,R.isometric,poses[key],{panX:0,panY:0});
      else camera.zoom=clamp(camera.zoom*(key==='plus'?1.15:1/1.15),.65,2.5);
    }
    wrap.addEventListener('click',e=>{
      const key=e.target.closest('[data-package]')?.dataset.package;
      if(!key)return;
      save();error='';
      if(key==='restore')choose(s,'mode',s.mode);
      else if(key==='paper')s.paper.fill(!s.paper.every(Boolean));
      else if(key.startsWith('paper'))s.paper[+key.at(-1)]=!s.paper[+key.at(-1)];
      else if(key in views)setView(key);
      else s[key]=!s[key];
      refresh();
    });
    for(const [el,key] of [[mode,'mode'],[kind,'kind']]){
      el.addEventListener('input',()=>{
        if(el.value===s[key])return;
        save();error='';choose(s,key,el.value);refresh();
      });
    }
    for(const key of Object.keys(bounds)){
      const [slider,box]=eachInput(key).querySelectorAll('input');
      let sliding=false, recorded=false;
      const apply=(v,record)=>{
        if(v===s[key])return;
        const [lo,hi]=limits(s,key);
        if(Number.isFinite(v)&&v>=lo&&v<=hi&&Number.isInteger(2*v)){
          if(record)save();
          change(s,key,v);error='';
        }else{
          error=T('請輸入 '+lo+' 至 '+hi+' cm，以 0.5 cm 為一格。原尺寸不變。',
            'Use '+lo+'–'+hi+' cm in steps of 0.5. Previous size kept.');
        }
        refresh();
      };
      let typed=false;
      box.addEventListener('input',()=>{
        if(!box.value||!box.validity.valid||box.valueAsNumber===s[key])return;
        apply(box.valueAsNumber,!typed);
        typed=true;
      });
      box.addEventListener('change',()=>apply(box.valueAsNumber,!typed));
      box.addEventListener('blur',()=>{typed=false;});
      slider.addEventListener('pointerdown',()=>{sliding=true;recorded=false;});
      slider.addEventListener('input',()=>{
        apply(slider.valueAsNumber,!sliding||!recorded);
        recorded=sliding;
      });
      slider.addEventListener('pointerup',()=>{sliding=recorded=false;});
      slider.addEventListener('pointercancel',()=>{
        if(recorded)cancel();
        sliding=recorded=false;
      });
    }

    // Keep the SVG, pointer capture and drag axis stable across redraws.
    const touches=new Map();
    const midpoint=([a,b])=>({x:(a.x+b.x)/2,y:(a.y+b.y)/2,length:Math.hypot(b.x-a.x,b.y-a.y)});
    let gesture;
    function saveMove(){
      if(!gesture.moved){save();gesture.moved=true;}
    }
    two.forEach((svg,i)=>{
      svg.addEventListener('pointerdown',e=>{
        if(e.button!==0||touches.size>=2)return;
        const x=e.clientX,y=e.clientY;
        touches.set(e.pointerId,{x,y});
        svg.setPointerCapture(e.pointerId);
        if(touches.size===2){
          gesture.multi=midpoint([...touches.values()]);
          gesture.at={...camera};
          return;
        }
        gesture={x,y,at:{...camera},pin:e.target.closest('[data-package-grip]')&&axis,
          start:axis?s[axis.n]:0,pan:e.shiftKey,face:e.target.closest('[data-face]')?.dataset.face};
      });
      svg.addEventListener('pointermove',e=>{
        if(!touches.has(e.pointerId))return;
        touches.set(e.pointerId,{x:e.clientX,y:e.clientY});
        const {multi,at,pin,pan,x,y,start}=gesture;
        if(multi){
          if(touches.size!==2||multi.length<2)return;
          const now=midpoint([...touches.values()]);
          saveMove();
          camera.zoom=clamp(at.zoom*now.length/multi.length,.65,2.5);
          camera.panX=at.panX+now.x-multi.x;camera.panY=at.panY+now.y-multi.y;
        }else{
          const u=e.clientX-x,v=e.clientY-y;
          if(!gesture.moved&&Math.hypot(u,v)<4)return;
          if(pin){
            const {dx,dy,n,lo,hi}=pin;
            const target=start+(dx*u+dy*v)/(dx*dx+dy*dy);
            const next=clamp(Math.round(target*2)/2,lo,hi);
            if(next===s[n])return;
            saveMove();error='';change(s,n,next);
          }else if(pan){
            saveMove();camera.panX=at.panX+u;camera.panY=at.panY+v;
          }else{
            saveMove();camera.yaw=at.yaw+u*.012;camera.pitch=clamp(at.pitch+v*.012,-Math.PI/2,Math.PI/2);
          }
        }
        refresh();
      });
      svg.addEventListener('pointerup',e=>{
        if(!touches.delete(e.pointerId)||touches.size)return;
        const {multi,moved,face,pin}=gesture;gesture=null;
        if(!multi&&!moved&&!pin&&face>=2)select(i,+face-2);
      });
      const abort=e=>{
        if(!touches.has(e.pointerId))return;
        touches.clear();
        if(gesture?.moved)cancel();
        gesture=null;
      };
      svg.addEventListener('pointercancel',abort);
      svg.addEventListener('lostpointercapture',abort);
      svg.addEventListener('keydown',e=>{
        const keys=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Home','+','-'];
        if(!keys.includes(e.key))return;
        e.preventDefault();save();
        if(e.key==='Home')setView('iso');
        else if(!e.key.startsWith('Arrow'))setView(e.key==='+'?'plus':'minus');
        else {
          const k=e.key.slice(5);
          if(['Up','Down'].includes(k))camera.pitch=clamp(camera.pitch+(k==='Up'?-.15:.15),-Math.PI/2,Math.PI/2);
          else camera.yaw+=k==='Left'?-.15:.15;
        }
        draw();
      });
    });
    refresh();
    const observer=new ResizeObserver(()=>{if(active())draw();});
    observer.observe(two[0]);
    return ()=>observer.disconnect();
  }
  const api={initial,pair,fields,limits,choose,change,render};
  if(typeof module==='object'&&module.exports)module.exports=api;
  else root.SurfaceCompare=api;
})(globalThis);
