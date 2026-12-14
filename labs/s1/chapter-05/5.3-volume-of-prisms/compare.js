/* Equal-volume comparison. Unlocking records the quotient, not a slider tick. */
(function(root){
  'use strict';
  const init=()=>({m:{V:60,B:20,h:3,shape:'rectangle',lock:true},
    r:{heights:false,graph:false,result:false,rejected:false,records:[]}});
  const height=m=>m.lock?m.V/m.B:m.h;
  const valid=m=>height(m)>=.3&&height(m)<=30;
  function set(m,key,value){
    const next={...m,[key]:value};
    if(key==='lock'&&!value)next.h=height(m);
    if(!valid(next))return false;
    if(next.lock)next.h=height(next);
    Object.assign(m,next);
    return true;
  }
  function view({T,m,r,group,field,btn,svg}){
    const pair=(id,name)=>'<figure><figcaption id="'+id+'-title"></figcaption>'+svg(id,name,true)+'</figure>';
    return {
      ask:T('底面較大，一定裝得更多嗎？試只改一個條件。','Does a larger base always hold more? Change just one condition.'),
      figure:'<div class="twins53">'+pair('reference',T('甲柱','Reference prism'))+pair('compare',T('乙柱','Explorer prism'))+'</div>'+
        '<output id="b-equation"></output><svg id="inverse" role="img" aria-label="'+T('固定體積下的底面積和高','Base area and height at fixed volume')+'" hidden></svg>',
      tools:'<label class="lock53"><input id="volume-lock" type="checkbox" data-key="lock" '+(m.lock?'checked':'')+'> '+
        T('乙與甲保持同體積','Keep volumes equal')+'</label>'+
        field('V',T('甲體積','Reference'),24,240,1,'cm³')+
        field('B',T('乙底面積','Base B'),4,80,1,'cm²')+
        (m.lock?'':field('h',T('乙柱高','Height'),.3,30,'any')+'<span id="precision-b"></span>')+
        '<label class="shape53">'+T('乙底形','Base shape')+'<select id="base-shape" data-key="shape"><option value="rectangle">'+T('正方形','Square')+
        '</option><option value="triangle" '+(m.shape==='triangle'?'selected':'')+'>'+T('三角形','Triangle')+'</option></select></label>'+
        group(btn('comparison-height',T('兩高','Heights'),r.heights)+btn('comparison-graph',T('比較圖','Graph'),r.graph)+btn('reveal',T('比較體積','Volumes'),r.result))+
        group(btn('counterexample',T('試另一組','Another case'))+btn('record-b',T('記錄比較','Record')))+
        '<div id="b-hint"></div>',
      below:'<div id="b-samples"></div>'+(r.records.length?btn('clear-b',T('清除記錄','Clear records')):'')
    };
  }
  const axes={};
  function solids({$,T,G,M,m,r,measure}){
    const h=height(m),H=m.V/12;
    const left=M.prism(M.areaBase('rectangle',12),H),right=M.prism(M.areaBase(m.shape,m.B),h);
    const middle=Math.max(H,h)/2,cam=G.camera('compare');
    const points=[left,right].flatMap(s=>s.faces.flatMap(face=>face.p.map(([x,y,z])=>G.rotate([x,y-middle,z],cam))));
    const w=$('#compare').clientWidth-46,v=$('#compare').clientHeight-50;
    const extent=2*Math.min(w,v)*Math.max(...points.map(([x,y])=>Math.max(Math.abs(x)/w,Math.abs(y)/v)));
    function draw(id,model){
      const [a,b]=model.points,top=model.h-middle;
      const endOn=Math.abs(Math.cos(cam.pitch))*model.h*Math.min(w,v)/extent*cam.zoom<55;
      const dimensions=r.heights?[{a:[a[0],-middle,a[1]],b:[a[0],top,a[1]],perpendicularTo:[b[0],-middle,b[1]],
        color:'#a7520e',text:'h '+measure(model.h)+' cm',dx:-12,dy:endOn?Math.sin(cam.pitch)<0?-50:50:-8}]:[];
      return G.draw($('#'+id),[{model,center:[0,middle,0]}],{extent,dimensions});
    }
    draw('reference',left);
    const {project}=draw('compare',right);
    const origin=project([0,0,0]);
    const grips=[],svg=$('#compare');
    function handle(key,p,axis,color,label){
      const [u,v]=project(axis),dx=u-origin[0],dy=v-origin[1];
      axes[key]=Math.hypot(dx,dy)>.8?[dx,dy]:null;
      if(!axes[key])return;
      const [x,y]=project(p),width=svg.clientWidth,height=svg.clientHeight;
      const mark=svg.querySelector('[data-right-angle]')?.getBBox();
      const clear=([a,b])=>grips.every(([i,j])=>Math.hypot(a-i,b-j)>=46)&&
        (!mark||Math.abs(a-mark.x-mark.width/2)>mark.width/2+16||Math.abs(b-mark.y-mark.height/2)>mark.height/2+16);
      const contact=[[x,y],[x,y-54],[x,y+54],[x+54,y],[x-54,y],[24,24],[width-24,24]]
        .find(([a,b])=>a>=22&&b>=22&&a<=width-22&&b<=height-22&&clear([a,b]))||[x,y];
      grips.push(contact);
      if(contact[0]!==x||contact[1]!==y)svg.insertAdjacentHTML('beforeend','<line x1="'+x+'" y1="'+y+'" x2="'+contact[0]+'" y2="'+contact[1]+'" stroke="'+color+'" stroke-width="2" stroke-dasharray="3 3"/>');
      G.grip(svg,contact,key,dx,dy,color,label);
    }
    const [x,z]=right.points[1];
    handle('B',[x,-middle,z],[x/Math.sqrt(m.B),0,z/Math.sqrt(m.B)],'#087a73',T('改底面積','Change base area'));
    axes.h=null;
    if(!m.lock)handle('h',[0,h-middle,0],[0,1,0],'#ad570f',T('改柱高','Change prism height'));
    const text=svg.querySelector('text:not([data-right-angle])');
    if(text){
      const box=text.getBBox();
      if(grips.some(([x,y])=>x>=box.x-19&&x<=box.x+box.width+19&&y>=box.y-19&&y<=box.y+box.height+19)){
        text.setAttribute('x',svg.clientWidth/2);
        text.setAttribute('y',grips.every(p=>p[1]>42)?22:svg.clientHeight-9);
      }
    }
  }
  function graph({$,T,m,f}){
    const chart=$('#inverse'),w=chart.clientWidth,h=156;
    chart.setAttribute('viewBox','0 0 '+w+' '+h);
    const cap=Math.max(8,m.V/4,height(m)),x=a=>40+a/80*(w-62),y=b=>121-b/cap*85;
    const path=Array.from({length:153},(_,i)=>{const b=4+i*.5;return (i?'L':'M')+x(b)+','+y(m.V/b);}).join(' ');
    const tag=(u,v,s)=>'<text x="'+u+'" y="'+v+'" fill="#22374d" font-size="16">'+s+'</text>';
    chart.innerHTML='<path d="M40 28V121H'+(w-12)+'" fill="none" stroke="#8799ac"/>'+
      '<path d="'+path+'" fill="none" stroke="#087a73" stroke-width="2.5"/>'+
      '<circle cx="'+x(m.B)+'" cy="'+y(height(m))+'" r="6" stroke="#fff" stroke-width="2" fill="#a7520e"/>'+
      tag(8,19,'h (cm)')+tag(w-125,146,'B (cm²)')+tag(9,42,f(cap))+tag(21,124,'0')+
      tag(x(4)-4,146,'4')+tag(x(80)-10,146,'80')+
      tag(72,19,T('甲等量線','Equal to A')+' · '+m.V+' cm³')+
      tag(Math.min(w-52,x(m.B)+8),Math.max(42,y(height(m))-7),T('乙','B'));
  }
  function paint(ctx){
    const {m,r,$,T,f,measure}=ctx;
    solids(ctx);
    $('#reference-title').textContent=T('甲','A')+' · 12 cm²';
    $('#compare-title').textContent=T('乙','B')+' · '+m.B+' cm²';
    const h=height(m),V=m.lock?m.V:m.B*h;
    $('#inverse').hidden=!r.graph;
    $('#inverse').toggleAttribute('hidden',!r.graph);
    if(r.graph)graph(ctx);
    const term=+f(h)===h?f(h):m.lock?MathRenderer.fraction(m.V,m.B):'<i>h</i>';
    $('#b-equation').innerHTML=r.result?'<div class="math">'+T('甲','A')+'　12 × '+(m.V%3?MathRenderer.fraction(m.V,12):f(m.V/12))+' = '+m.V+' cm³<br>'+
      T('乙','B')+'　'+m.B+' × '+term+' '+measure(V)+' cm³</div>'+
      (Math.abs(V-m.V)<1e-8?T('兩柱同體積。','Equal volumes.'):V<m.V?T('乙裝得較少。','B holds less.'):T('乙裝得較多。','B holds more.')):'';
    if(!m.lock){
      $('#precision-b').textContent=Math.abs(+f(h)-h)>1e-8?T('輸入框顯示近似高，計算保留原值。','Height shown rounded. Calculations keep full precision.'):'';
    }
    $('#b-hint').textContent=r.rejected?T('這組數會令乙柱高超出 0.3 至 30 cm，已保留原值。','This would put B’s height outside 0.3–30 cm. Previous dimensions kept.'):
      Math.abs(Math.cos(ctx.G.camera('compare').pitch))<.08?T('柱高沿視線方向。轉一轉再看。','Height is end-on. Turn to see its length.'):
      !axes.B||!m.lock&&!axes.h?T('轉動立體再拖，或用旁邊的數值。','Rotate to drag or use the fields.'):
      m.lock?T('拖乙的底角。解鎖後可單獨拉柱頂。','Drag a base corner of B. Unlock to move the top independently.'):
      T('拖底角或柱頂，找出能推翻猜想的例子。','Drag the corner or top to test your conjecture.');
    $('#b-samples').innerHTML=r.records.length?'<table><thead><tr><th>'+T('甲體積','A volume')+' (cm³)</th><th>B (cm²)</th><th>h (cm)</th><th>'+T('乙體積','B volume')+
      ' (cm³)</th></tr></thead><tbody>'+r.records.map(a=>'<tr><td>'+a.V+'</td><td>'+a.B+'</td><td>'+(r.heights||r.result?measure(height(a)):'?')+'</td><td>'+(r.result?measure(height(a)*a.B):'?')+'</td></tr>').join('')+'</tbody></table>':'';
  }
  function drag({m,r},key,start){
    const [dx,dy]=axes[key],from=key==='B'?Math.sqrt(m.B):height(m);
    return ([x,y])=>{
      const delta=((x-start[0])*dx+(y-start[1])*dy)/(dx*dx+dy*dy);
      if(!delta)return;
      const v=from+delta;
      r.rejected=!set(m,key,key==='B'?Math.round(Math.min(Math.sqrt(80),Math.max(2,v))**2):Math.min(30,Math.max(.3,Math.round(v*2)/2)));
    };
  }
  function change(ctx,key,v){
    const {m,r}=ctx;
    r.rejected=!set(m,key,v);
    if(key==='lock')ctx.refresh();
  }
  function action({m,r},key){
    r.rejected=false;
    if(key==='comparison-height')r.heights=!r.heights;
    if(key==='comparison-graph')r.graph=!r.graph;
    if(key==='reveal')r.result=!r.result;
    if(key==='counterexample')Object.assign(m,{V:60,B:20,h:2,lock:false});
    if(key==='record-b'){r.records.push({...m});r.records=r.records.slice(-10);}
    if(key==='clear-b')r.records=[];
  }
  const panel={init,view,paint,drag,change,action,height,set};
  if(typeof module==='object'&&module.exports)module.exports=panel;
  else (root.VolumePanels||={}).b=panel;
})(globalThis);
