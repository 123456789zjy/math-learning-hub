/* 5.3 transfer tasks. Reuse all five chapter generators, with new
   applications confined to the lesson. The review bank is independent. */
(function(root){
  'use strict';
  const Q=root.ChapterAssessment,P=root.PrismMath;
  const levels={foundation:['cubes','gaps','pickHeight'],application:['triangleVolume','trapeziumVolume','notch'],
    challenge:['inverseVolume','transfer','casting','spill']};
  const titles={
    cubes:['長方體體積','Cuboid volume'],gaps:['缺格積木','Missing cubes'],pickHeight:['指出柱高','Locate the height'],
    triangleVolume:['三角柱','Triangular prism'],trapeziumVolume:['梯形柱','Trapezoidal prism'],notch:['分割底面','Split the base'],
    inverseVolume:['反求柱高','Unknown height'],transfer:['轉換容器','Change of container'],casting:['倒模','Casting'],spill:['溢出量','Spillage']
  };
  const prompts={
    gaps:['這堆積木每層一樣，每粒 1 cm³。求總體積。','Each layer has the same pattern of 1 cm³ cubes. Find the total volume.'],
    pickHeight:['要把三角形底面積換算成體積，應乘哪條線段的長度？點選線段。','Which length multiplies the triangular base area to give the volume? Tap a segment.'],
    notch:['從長方體挖去一個貫穿全高的長方體。求餘下體積。','A rectangular notch runs through the full height. Find the remaining volume.'],
    casting:['將一根梯形柱熔化，沒有損耗或收縮。由新模件的尺寸求原柱長 x。','A trapezoidal bar is recast without loss or shrinkage. Find its original length x from the new casting.'],
    spill:['把圖中所有水倒入另一個空直柱容器。多少水會溢出？','Pour all the water shown into another empty right prism. How much spills?']
  };
  function make(type,random=Math.random){
    if(Q.methods[type]){
      const q=Q.make(type,random);
      return {type,g:q.internalGeometry.model,m:q.givenMeasurements,answer:q.expectedAnswer,steps:q.solutionSteps};
    }
    const int=(a,b)=>a+Math.floor(random()*(b-a+1));
    const b=int(4,8),d=int(3,6),h=int(3,8);
    const m={b,d,h};
    let p=[[0,0],[b,0],[b,d],[0,d]],answer;
    if(type==='gaps'||type==='notch'){
      const u=m.u=int(1,b-2),v=m.v=int(1,d-1);
      p=[[0,0],[b,0],[b,d-v],[b-u,d-v],[b-u,d],[0,d]];
      answer=(b*d-u*v)*h;
    }else if(type==='pickHeight'){
      p=[[0,0],[b,0],[0,d]];
      m.order=int(0,2);
      answer='ABC'[m.order];
    }else if(type==='casting'){
      m.a=b-2;
      p=[[0,0],[b,0],[b-1,d],[1,d]];
      m.receiver=(b-1)*h;m.depth=d;
      delete m.h;answer=h;
    }else if(type==='spill'){
      m.receiver=int(b,3*b);
      m.limit=int(2,8);
      answer=Math.max(0,b*d*h-m.receiver*m.limit);
    }else throw Error('Unknown volume task');
    return {type,m,g:P.geometry(p,h),answer};
  }
  function reasoning(q,T){
    const {type,m,g,answer}=q,{a,b,d,h,u,v,receiver,depth,limit}=m;
    if(q.steps)return q.steps.map(pair=>T(...pair));
    if(type==='gaps'||type==='notch')return [
      'B = '+b+' × '+d+' − '+u+' × '+v+' = '+g.B+' cm²','V = '+g.B+' × '+h+' = '+answer+' cm³'];
    if(type==='casting')return ['V = '+receiver+' × '+depth+' = '+g.V+' cm³',
      'B = ('+a+' + '+b+') × '+d+' ÷ 2 = '+g.B+' cm²','x = '+g.V+' ÷ '+g.B+' = '+answer+' cm'];
    if(type==='spill')return ['V = '+b+' × '+d+' × '+h+' = '+g.V+' cm³',
      T('容量','Capacity')+' = '+receiver+' × '+limit+' = '+receiver*limit+' cm³',
      answer?g.V+' − '+receiver*limit+' = '+answer+' cm³':T('容量足夠，溢出 0 cm³。','The capacity suffices. Spillage is 0 cm³.')];
    return [answer+' · '+T('這條線垂直連接兩個三角形底面。其餘兩條都在同一底面上。','This segment joins the triangular bases perpendicularly. Both others lie in one base.')];
  }
  function hint(q,v,T){
    const {type,g,m}=q;
    if(type==='pickHeight')return T('轉一轉，哪條線會到達另一個三角形？','Turn the prism. Which line reaches the other triangle?');
    if(type==='inverseVolume'||type==='casting')return T('體積的單位是 cm³。除以底面積後，才得到長度。','Volume in cm³ divided by base area in cm² gives a length.');
    if(type==='spill'||type==='transfer')return type==='spill'?T('先比較盛得下的體積和原有水量。','Compare capacity with the initial volume.'):
      T('先求水量，再用接收容器的底面積求液深。','Find the water volume first, then use the receiving base area.');
    if(m.u)return T('俯視圖的虛線框包括了空位。每層都缺了同一塊。','The dashed frame includes the gap. It is missing from every layer.');
    if(+v===g.B)return T('這個數和底面積相同。還有哪段長度要用？','That matches the base area. Which length remains to be used?');
    if(type==='triangleVolume'||type==='trapeziumVolume')return T('先在底面找垂距並核對有否除二。柱高連接兩個底面。','Check the altitude and division by two on the base. Prism height joins both bases.');
    return T('數一層有多少粒，再數層數。','Count cubes in one layer, then count layers.');
  }
  const state={level:'foundation',q:null,score:0,attempts:0};
  const line=(a,b,other)=>'<line '+Object.entries(GeometryRenderer.edge(a,b)).map(([k,v])=>k+'="'+v+'"').join(' ')+' '+other+'/>';
  const coords=p=>p.slice(0,2).join(',');
  function draw(svg,q,s,T){
    const {g,type,m}=q,w=svg.clientWidth,h=svg.clientHeight;
    const cam=s.cam,prism=PrismScene.frame([g],cam,w,h).view(g),pr=prism.project;
    svg.setAttribute('viewBox','0 0 '+w+' '+h);
    let art=prism.draw({roles:true});
    const pick=type==='pickHeight',start=pick?1:0;
    const [a,b,c]=g.rows[start],head=g.rows[1-start][0];
    const color=pick?'#172238':'#a7520e';
    const foot=pr(a);
    const segments=pick?[head,b,c]:[head];
    for(const [i,v] of segments.entries()){
      const id='ABC'[(m.order+i)%3],end=pr(v);
      const label=pick?id:['casting','inverseVolume'].includes(type)?'x':m.h+' cm';
      const stroke=pick?(s.checked&&!i?'#087a73':s.answer===id?s.checked?'#a82d48':'#6851bc':color):color;
      const x=Math.min(w-30,Math.max(30,(end[0]+foot[0])/2-12)),y=Math.max(19,(end[1]+foot[1])/2-5);
      art+='<g '+(pick?'data-segment="'+id+'"':'')+'>'+line(foot,end,'stroke="'+stroke+'" stroke-width="3" stroke-dasharray="6 4"')+
        '<text x="'+x+'" y="'+y+'" text-anchor="middle" fill="'+stroke+'">'+label+'</text>'+
        (pick?line(foot,end,'stroke="transparent" stroke-width="26" cursor="pointer"'):'')+'</g>';
    }
    art+=prism.rightAngle(a,head,b,color);
    if(pick)art+=prism.rightAngle(a,c,b,color);
    svg.innerHTML=art;
  }
  function plan(q,s,T){
    const {type,g,m}=q;
    if(type==='pickHeight'||type==='inverseVolume')return '';
    const {b,d,u,v,a}=m,scale=Math.min(206/b,142/d);
    const pos=([x,y])=>[160+(x-b/2)*scale,103+(d/2-y)*scale];
    const outline=p=>p.map(pt=>coords(pos(pt))).join(' ');
    const label=(x,y,text)=>'<text x="'+x+'" y="'+y+'" text-anchor="middle">'+text+'</text>';
    const [l,y]=pos([0,0]),[r,t]=pos([b,d]);
    let art=(u?'<rect x="'+l+'" y="'+t+'" width="'+b*scale+'" height="'+d*scale+'" fill="none" stroke="#56647e" stroke-dasharray="5 4"/>':'')+
      '<polygon points="'+outline(g.p)+'" fill="#b4e3db" stroke="#0b655e" stroke-width="2"/>';
    if(type==='cubes'||type==='gaps'){
      for(let j=0;j<d;j++)for(let i=0;i<b;i++){
        const missing=u&&j>=d-v&&i>=b-u;
        if(missing&&!s.checked)continue;
        const [x,y]=pos([i,j+1]);
        art+='<rect x="'+x+'" y="'+y+'" width="'+scale+'" height="'+scale+'" stroke="#366762" fill="'+(missing?'#faddb5':'none')+'"/>';
      }
    }
    if(a)art+=label(160,t-9,a+' cm');
    if(a||type==='triangleVolume'){
      const x=l+(a?scale:0);
      art+=line([x,t],[x,y],'stroke="#6851bc" stroke-width="2.5" stroke-dasharray="5 4"')+
        '<path d="M'+x+' '+(y-10)+' h10 v10" stroke="#6851bc" fill="none"/>';
    }
    if(u){
      art+=label(r-u*scale/2,t-9,u+' cm')+label(r+25,t+v*scale/2+6,v+' cm');
      if(s.checked)art+=line(pos([b-u,d-v]),pos([b-u,0]),'stroke="#91490c" stroke-width="3" stroke-dasharray="7 4"');
    }
    const depth=a?'<g fill="#593da7">'+label(l+scale+29,108,d+' cm')+'</g>':label(l-26,108,d+' cm');
    return '<figure><figcaption>'+T('底面正視圖','Base seen face-on')+'</figcaption><svg viewBox="0 0 320 208">'+
      art+label(160,y+24,b+' cm')+depth+'</svg></figure>';
  }
  function mount(host,lang){
    const T=(z,e)=>ChapterFive.text(lang,z,e),s=state;
    function next(type){
      const t=type||levels[s.level][0];
      let candidate=make(t);
      for(let i=0;i<8&&s.q?.type===t&&JSON.stringify(s.q.m)===JSON.stringify(candidate.m);i++)candidate=make(t);
      s.q=candidate;s.answer='';s.checked=false;
      s.cam={...GeometryRenderer.isometric,roll:['triangleVolume','pickHeight','casting'].includes(t)?Math.PI/2:0};
    }
    if(!s.q)next();
    function render(){
      const q=s.q,{type,m}=q,pick=type==='pickHeight';
      const unit=type==='inverseVolume'||type==='casting'?'cm':'cm³';
      const btn=(id,label,pressed)=>'<button data-assess-'+id+(pressed==null?'':' aria-pressed="'+pressed+'"')+'>'+label+'</button>';
      const facts={
        inverseVolume:'B = '+m.area+' cm² · V = '+m.volume+' cm³',
        transfer:T('接收底面積','Receiving base area')+' '+m.receiver+' cm²',
        casting:T('新模件','New casting')+' · B = '+m.receiver+' cm² · h = '+m.depth+' cm',
        spill:T('接收底面積','Receiving base area')+' '+m.receiver+' cm² · '+T('容器高','Rim height')+' '+m.limit+' cm',
        pickHeight:T('兩個三角形為底。','Use the triangular bases.'),
        trapeziumVolume:T('底面上、下兩邊平行。','The upper and lower edges in the plan are parallel.'),
        notch:T('虛線框表示原來的底面。','The dashed outline shows the original base.')
      }[type]||'';
      const labels=[T('基礎','Foundation'),T('應用','Application'),T('挑戰','Challenge')];
      const answer=pick?['A','B','C'].map(id=>btn('option="'+id+'"',id,s.answer===id)).join(''):
        '<label>'+T('答案','Answer')+' ('+unit+')<input type="number" step="any" data-assess-answer></label>';
      host.innerHTML='<div class="controls">'+Object.keys(levels).map((v,i)=>btn('level="'+v+'"',labels[i],v===s.level)).join('')+
        '<select aria-label="'+T('題型','Question type')+'" data-assess-type>'+levels[s.level].map(t=>'<option value="'+t+'" '+(t===type?'selected':'')+'>'+T(...titles[t])+'</option>').join('')+
        '</select>'+T('得分','Score')+' '+s.score+' / '+s.attempts+'</div><h3>'+T(...(prompts[type]||ChapterAssessmentUI.prompts[type]))+'</h3>'+
        '<div class="exam53"><div class="plans53"><figure><figcaption>'+T('轉動立體','Turn the solid')+'</figcaption>'+
        '<svg id="item53" tabindex="0" aria-label="'+T('方向鍵轉動','Turn with arrow keys')+'"></svg></figure>'+plan(q,s,T)+'</div><div><p>'+facts+'</p>'+
        '<div class="controls">'+answer+btn('rotate',T('旋轉','Turn'))+'</div><div class="controls">'+btn('check',T('提交','Submit'))+btn('next',T('下一題','Next'))+
        '</div><output aria-live="polite">'+(s.checked?(s.correct?T('正確。','Correct.'):T('再想想。','Try thinking again.'))+
          (s.correct?'':hint(q,s.answer,T))+'<ol>'+reasoning(q,T).map(v=>'<li>'+v+'</li>').join('')+'</ol>':'')+'</output></div></div>';
      const input=host.querySelector('[data-assess-answer]');
      if(input){input.value=s.answer;input.disabled=s.checked;}
      host.querySelectorAll('[data-assess-check],[data-assess-option]').forEach(b=>b.disabled=s.checked);
      const svg=host.querySelector('#item53'),paint=()=>draw(svg,q,s,T);
      paint();
      let drag;
      svg.onpointerdown=e=>{
        svg.setPointerCapture(e.pointerId);
        drag={x:e.clientX,y:e.clientY,yaw:s.cam.yaw,pitch:s.cam.pitch,letter:e.target.closest('[data-segment]')?.dataset.segment};
      };
      svg.onpointermove=e=>{
        if(!drag)return;
        const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
        if(Math.hypot(dx,dy)<5)return;
        drag.letter=null;s.cam.yaw=drag.yaw+dx*.012;s.cam.pitch=drag.pitch+dy*.012;paint();
      };
      svg.onpointerup=()=>{if(drag?.letter&&!s.checked){s.answer=drag.letter;render();}drag=null;};
      svg.onpointercancel=()=>{drag=null;};
      svg.onkeydown=e=>{
        const n=['ArrowLeft','ArrowRight','ArrowUp','ArrowDown'].indexOf(e.key);if(n===-1)return;
        e.preventDefault();s.cam[n<2?'yaw':'pitch']+=n%2?.12:-.12;paint();
      };
    }
    host.oninput=e=>{if(e.target.hasAttribute('data-assess-answer'))s.answer=e.target.value;};
    host.onchange=e=>{if(e.target.hasAttribute('data-assess-type')){next(e.target.value);render();}};
    host.onclick=e=>{
      const d=e.target.closest('button')?.dataset;if(!d)return;
      if(d.assessLevel){s.level=d.assessLevel;next();}
      else if('assessNext'in d)next(s.q.type);
      else if('assessRotate'in d)s.cam.yaw+=.5;
      else if('assessOption'in d&&!s.checked)s.answer=d.assessOption;
      else if('assessCheck'in d&&!s.checked){
        if(!s.answer.trim()){host.querySelector('output').textContent=T('先作答。','Enter an answer.');return;}
        s.correct=Q.grade({expectedAnswer:s.q.answer},s.answer);s.checked=true;s.attempts++;if(s.correct)s.score++;
      }else return;
      render();
    };
    render();
  }
  root.VolumePractice={levels,make,mount,reasoning};
})(globalThis);
