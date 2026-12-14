// 5.1 — counted twice, or removed? Keep the same diagram when the question changes.
((root) => {
  'use strict';
  const M=root.PolygonMath, near=(a,b)=>Math.abs(a-b)<1e-7;
  const fmt=n=>String(+n.toFixed(3));
  const clamp=(n,l,h)=>Math.max(l,Math.min(h,n));
  const mix=(a,b,t=.5)=>a.map((v,i)=>v+t*(b[i]-v));
  const plus=(p,x=0,y=0)=>[p[0]+x,p[1]+y];
  const offset=(p,x)=>p.map(a=>plus(a,x));
  const cross=(p,q)=>p[0]*q[1]-p[1]*q[0];
  const sub=(p,q)=>[p[0]-q[0],p[1]-q[1]];
  const teal='#086c64',navy='#18324d',blue='#275e9a',violet='#6446ac',amber='#a6500e';
  function overlap({b,u,v,shift=0,parallel=false,wings=false}){
    // E lies on the two inner boundaries, including after shearing the two peaks.
    const B=[0,0],C=[b,0],A=[parallel?-b:shift,u],D=[parallel?2*b:b+shift,v];
    const G=parallel?[0,u]:A,F=parallel?[b,v]:D;
    const t=cross(sub(C,B),sub(G,C))/cross(sub(F,B),sub(G,C));
    const E=mix(B,F,t);
    const left=parallel?[B,C,G,A]:[B,C,A],right=parallel?[B,C,D,F]:[B,C,D];
    const common=[B,C,E],outer=parallel?[B,C,D,F,E,G,A]:[B,C,D,E,A];
    const sides=[parallel?[B,E,G,A]:[B,E,A],parallel?[C,D,F,E]:[C,D,E]];
    const values=[left,right,common].map(M.area);
    return {B,C,A,D,E,F,G,left,right,common,outer,sides,values,
      area:wings?sides.reduce((n,p)=>n+M.area(p),0):M.area(outer)};
  }
  function reverse({triangle=false,target,x}){
    const b=triangle?6:10;
    const rim=triangle?null:[[0,0],[10,0],[8,6],[2,6]];
    const apex=[triangle?-2:5,x], piece=[[0,0],[b,0],apex];
    const whole=triangle?0:M.area(rim),area=triangle?M.area(piece):whole-M.area(piece);
    const solution=(triangle?target:whole-target)*2/b;
    return {rim,b,piece,apex,area,whole,solution,valid:triangle?solution>=.5&&solution<=8:solution>0&&solution<6};
  }

  // Pixel labels remain upright. Geometry and the drag inverse use the same scale.
  function frame(svg,bounds,rotate=false){
    const w=svg.clientWidth||550,h=svg.clientHeight||360;
    svg.setAttribute('viewBox','0 0 '+w+' '+h);
    const [l,b,r,t]=bounds;
    const width=r-l,height=t-b;
    const k=Math.min((w-82)/(rotate?height:width),(h-86)/(rotate?width:height));
    const centre=[(l+r)/2,(b+t)/2];
    const pt=([x,y])=>rotate?[w/2+(y-centre[1])*k,h/2+(x-centre[0])*k]:
      [w/2+(x-centre[0])*k,h/2-(y-centre[1])*k];
    const xy=p=>pt(p).join(',');
    const poly=(p,fill,stroke=navy,extra='')=>'<polygon points="'+p.map(xy).join(' ')+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="2.5" stroke-linejoin="round" '+extra+'/>';
    const line=(p,q,color=teal,dash=false)=>'<polyline points="'+xy(p)+' '+xy(q)+'" fill="none" stroke="'+color+'" stroke-width="2.6" '+(dash?'stroke-dasharray="6 4"':'')+'/>';
    const label=(p,s,dx=0,dy=0,color=navy)=>'<text class="math-label" x="'+(pt(p)[0]+dx)+'" y="'+(pt(p)[1]+dy+5)+'" fill="'+color+'" text-anchor="middle" style="font-size:'+(w<460?16:19)+'px;stroke-width:4px">'+s+'</text>';
    function altitude(p,dir=1){
      const base=[p[0],0],z=Math.min(11/k,p[1]*.45);
      return line(p,base,violet,true)+'<polyline data-square points="'+[plus(base,z*dir),plus(base,z*dir,z),plus(base,0,z)].map(xy).join(' ')+'" fill="none" stroke="'+violet+'" stroke-width="2"/>';
    }
    function handle(p,key,name,value,lo,hi,color=teal){
      const [cx,cy]=pt(p);
      return '<g transform="translate('+cx+' '+cy+')"><circle r="8" stroke="white" stroke-width="2" fill="'+color+'"/>'+
        '<circle class="move51" data-pull="'+key+'" role="slider" aria-label="'+name+'" aria-valuemin="'+lo+'" aria-valuemax="'+hi+'" aria-valuenow="'+value+'" aria-orientation="'+(rotate?'horizontal':'vertical')+'" tabindex="0" r="22" fill="transparent"/></g>';
    }
    return {k,pt,poly,line,label,altitude,handle};
  }
  const hatch='<defs><pattern id="twice51" patternUnits="userSpaceOnUse" width="10" height="10" patternTransform="rotate(32)"><rect width="10" height="10" fill="#ffedce"/><path d="M1 0 V10" stroke="#c07724" stroke-width="3"/></pattern></defs>';
  const start={
    overlap:{b:8,u:6,v:3,shift:0,parallel:false,wings:false,open:0},
    notch:{x:3,target:28,triangle:false,rotate:false},
    external:{x:3,target:15,triangle:true,rotate:false}
  };
  const sessions={};
  let inverseMode='notch';
  function mount(host,{T,mode,switches}){
    const isOverlap=mode==='overlap',svgTitle=isOverlap?T('共底圖形','Figures on a common base'):T('已知面積，反求高度','Find a height from an area');
    host.innerHTML='<div class="head51">'+switches()+'<span></span></div><svg aria-label="'+svgTitle+'"></svg><div class="tools51"></div><output aria-live="polite"></output>';
    const title=host.querySelector('.head51 span'),svg=host.querySelector('svg'),tools=host.querySelector('.tools51'),out=host.querySelector('output');
    const key=()=>isOverlap?'overlap':inverseMode;
    const current=()=>sessions[key()]??={model:{...start[key()]},undo:[],redo:[],show:{}};
    const model=()=>current().model;
    const view=()=>current().show;
    let camera,drag=null,pending=null;
    const restoreFocus=selector=>host.querySelector(selector)?.focus({preventScroll:true});
    function record(before){
      if(Object.keys(before).every(k=>before[k]===model()[k]))return;
      current().undo.push(before);
      if(current().undo.length>60)current().undo.shift();
      current().redo=[];
    }
    function adjust(k,val){
      const m=model();
      m[k]=val;
      if(isOverlap){
        // Keep the crossing strictly below both peaks at every allowed height.
        m.shift=clamp(m.shift,-Math.min(2,m.b/4),Math.min(2,m.b/4));
      }
    }
    const button=(action,label,pressed,disabled=false)=>'<button data-r51="'+action+'" '+(pressed==null?'':'aria-pressed="'+!!pressed+'" ')+(disabled?'disabled':'')+'>'+label+'</button>';
    const show=(key,zh,en)=>button(key,T(zh,en),!!view()[key]);
    const band=(...items)=>'<div class="band51">'+items.join('')+'</div>';
    function range(k,label,min,max,step=1){
      const attrs=' data-rkey="'+k+'" aria-label="'+label+'" min="'+min+'" max="'+max+'" step="'+step+'" value="'+model()[k]+'"';
      return '<div class="range51"><span>'+label+'</span><input type="range"'+attrs+'><input type="number"'+attrs+'></div>';
    }
    function toolbar(){
      const m=model(),history=current();
      host.dataset.classroomActivity='region-'+(m.parallel?'parallel':key());
      const historyBar=band(button('undo',T('復原','Undo'),null,!history.undo.length),button('redo',T('重做','Redo'),null,!history.redo.length),button('reset',T('重設','Reset')));
      if(isOverlap){
        title.textContent=T('把兩幅圖疊回去，哪一塊算了兩次？','Which part gets counted twice when the two figures meet?');
        const max=Math.min(2,m.b/4);
        tools.innerHTML=band(button('together',T('合併範圍','Whole region'),!m.wings),button('wings',T('只求兩翼','Wings only'),m.wings))+
          '<div class="band51">'+button('open',m.open?T('疊回','Rejoin'):T('拆開兩幅圖','Separate'),m.open>0)+
          '<input type="range" data-rkey="open" min="0" max="100" value="'+m.open+'" aria-label="'+T('分開程度','Separation')+'" style="flex:1"></div>'+
          band(show('layers','兩個輪廓','Outlines'),show('patch','重疊部分','Overlap'),show('height','量度','Measures'),show('sum','面積算式','Area'))+
          '<p class="hint51">'+T('拖 A 或 D 改變高度。留意交點 E。','Drag A or D vertically. Watch where E moves.')+'</p>'+
          range('b','BC (cm)',4,10,.5)+
          '<details '+(view().details?'open':'')+'><summary>'+T('調整頂點與圖形','Peaks and shapes')+'</summary>'+
          range('u',T('左高','Left height'),2,8,.5)+range('v',T('右高','Right height'),2,8,.5)+
          (!m.parallel?range('shift',T('平移','Shift'),-max,max,.125):'')+
          button('parallel',T('換成兩個平行四邊形','Use two parallelograms'),m.parallel)+'</details>'+historyBar;
        tools.querySelector('details').ontoggle=e=>{view().details=e.currentTarget.open;};
      }else{
        title.textContent=T('把試值增加 1 cm，陰影面積會怎樣變？','How does the shaded area change when the trial height increases by 1 cm?');
        tools.innerHTML=band(button('notch',T('挖走三角形','Cutout'),!m.triangle),button('external',T('外部高','External height'),m.triangle))+
          '<div class="soft51">'+range('target',T('目標面積','Target')+' (cm²)',m.triangle?1.5:13,m.triangle?27:48,m.triangle?1.5:.5)+'</div>'+
          range('x',T('試值','Trial')+' (cm)',m.triangle?.5:.1,m.triangle?8:5.9,m.triangle?.5:.1)+
          '<p class="hint51">'+(m.triangle?T('拖紫點，保持底邊不變。目標每次改變 1.5 cm²。','Drag the purple point. Keep the base fixed. Targets change in steps of 1.5 cm².'):
            T('拖紫點。挖口的頂點必須在梯形內，0 < x < 6。','Drag the purple point. Keep the tip inside the trapezium, 0 < x < 6.'))+'</p>'+
          band(show('compare','試算面積','Trial area'),show('equation','方程','Equation'),show('answer','解及代回','Solve & check'),button('rotate',T('轉向','Turn'),m.rotate))+
          historyBar;
      }
    }
    const lineOfMath=s=>'<span class="math">'+s+'</span>';
    function drawOverlap(m,show){
      const {A,B,C,D,E,G,F,left,right,common,outer,sides,values:[a,d,o],area}=overlap(m);
      const gap=m.open/100*(m.b*.55+1);
      const minX=m.parallel?-m.b:-2,maxX=m.parallel?m.b*2:m.b+2;
      const {poly,line,label,altitude,handle,k}=camera=frame(svg,[minX-gap,0,maxX+gap,8]);
      const leftPeak=plus(A,-gap),rightPeak=plus(D,gap);
      const ink=show.layers||m.open;
      const compact=k*E[1]<66||k*Math.min(Math.hypot(E[0]-A[0],E[1]-A[1]),Math.hypot(E[0]-D[0],E[1]-D[1]))<58;
      const heightValue=fmt(E[1])+' cm';
      const measurement=(near(+fmt(E[1]),E[1])?' = ':' ≈ ')+heightValue;
      let art=hatch;
      if(!m.open){
        art+=m.wings?sides.map(p=>poly(p,'#a7dcd4')).join(''):poly(outer,'#a7dcd4');
        if(show.layers)art+=poly(left,'#8ed8ce',teal,'fill-opacity=".25"')+poly(right,'#afcdf4',blue,'fill-opacity=".48"');
        if(show.patch||m.wings)art+=poly(common,show.patch?'url(#twice51)':'white',amber,'data-counted="common"');
        if(show.height){
          for(const p of [A,D])art+=altitude(p,p===A?1:-1);
          if(A[0]<0||D[0]>m.b)art+=line([Math.min(0,A[0]),0],[Math.max(m.b,D[0]),0],navy,true);
          art+=altitude(E);
          if(!compact)art+=label(mix(E,[E[0],0]),measurement.replace(' = ',''),0,-2,violet);
        }
        art+=line(B,C,teal)+label(B,'B',-12,18)+label(C,'C',12,18)+label(mix(B,C),m.b+' cm',0,23);
        if(ink||show.patch||show.height||m.wings){
          art+='<circle cx="'+camera.pt(E)[0]+'" cy="'+camera.pt(E)[1]+'" r="3.5" fill="'+amber+'"/>';
          art+=label(E,'E',compact?(E[0]>m.b/2?-14:14):0,-17,amber);
        }
      }else{
        art+=poly(offset(left,-gap),'#a7dcd4',teal)+poly(offset(right,gap),'#c0d9f4',blue,'fill-opacity=".83"');
        for(const dx of [-gap,gap]){
          if(show.patch)art+=poly(offset(common,dx),'url(#twice51)',amber,'data-counted="copy"');
          art+=label(plus(mix(B,C),dx),m.b+' cm',0,22);
        }
        if(show.height){
          art+=line([Math.min(A[0],0)-gap,0],[m.b-gap,0],navy,true)+line([gap,0],[Math.max(D[0],m.b)+gap,0],navy,true);
          art+=altitude(leftPeak)+altitude(rightPeak,-1);
        }
      }
      const asLetters=compact&&!m.open;
      art+=label(leftPeak,show.height&&!asLetters?'A · '+m.u+' cm':'A',asLetters?-15:0,-22,teal)+label(rightPeak,show.height&&!asLetters?'D · '+m.v+' cm':'D',asLetters?15:0,-22,blue);
      if(m.parallel&&ink&&!compact)art+=label(plus(G,-gap),'G',0,-20)+label(plus(F,gap),'F',0,-20);
      art+=handle(leftPeak,'u',T('左高','Left height'),m.u,2,8)+handle(rightPeak,'v',T('右高','Right height'),m.v,2,8,blue);
      svg.innerHTML=art;
      const exp=(a,x,q)=>a+(near(x,+fmt(x))?' = ':' ≈ ')+fmt(x)+' '+q;
      let note=m.open?T('在兩幅圖各找出同一塊，再把它們疊回。','Find the same piece in each figure before rejoining them.'):
        m.wings?T('中間的三角形不屬於兩翼。它在兩幅原圖中出現了幾次？','The centre is outside the wings. How many copies do the two original figures contain?'):
        T('陰影內每一處都只算一次。','Count every part of the shaded region once.');

      if(show.sum){
        const divisor=m.parallel?'':' ÷ 2';
        const count=m.wings?2:1;
        const detail=m.b+' × '+m.u+divisor+' + '+m.b+' × '+m.v+divisor;
        // Use the exact common area throughout; a rounded height never feeds the working.
        const exact=near(o,+fmt(o))&&near(E[1],+fmt(E[1]));
        const commonArea=exp((exact?'':'S = ')+m.b+' × '+(exact?fmt(E[1]):'hₑ')+' ÷ 2',o,'cm²');
        note='<div class="call51">'+(m.wings?T('兩翼都不包含中間，扣兩次。','Keep neither copy. Subtract twice.'):
          T('中間只保留一份，扣一次。','Keep one copy. Subtract once.'))+
          lineOfMath(detail+' = '+fmt(a+d)+' cm²')+
          (exact?'':T('重疊三角形的高','Height of the common triangle')+' · hₑ'+measurement)+lineOfMath(commonArea)+
          lineOfMath(fmt(a)+' + '+fmt(d)+' − '+(count===2?'2 × ':'')+(exact?fmt(o):'S')+
            (near(area,+fmt(area))?' = ':' ≈ ')+fmt(area)+' cm²')+'</div>'+
          (exact?'':T('計算用未取近似值的高度。','Calculations use the unrounded height.'));
      }
      const reading=T('至 BC 的垂直高','Heights to BC')+' · A ⟶ '+m.u+' cm, D ⟶ '+m.v+' cm, E ⟶ '+measurement.replace(' = ','');
      out.innerHTML=(show.height?'<div class="hint51">'+reading+'</div>':'')+note;
    }
    // A very short altitude can fit entirely underneath a touch target.
    // Enlarge a local crop about its foot, preserving line slopes and the turn.
    function showFoot(m,apex,b){
      const note=tools.querySelector('.hint51');
      if(!note.querySelector('.magnify51'))note.insertAdjacentHTML('afterbegin','<span class="magnify51"></span>');
      const magnifier=note.querySelector('.magnify51');
      if(m.x*camera.k>=44){magnifier.innerHTML='';return false;}
      const k=50/m.x;
      const extent=[0,b].map(x=>(x-apex[0])*k);
      const tip=(x)=>x+',0';
      const description=T('垂足放大圖','Foot enlarged');
      magnifier.innerHTML='<svg width="110" height="93" viewBox="-55 -69 110 93" aria-label="'+description+'" role="img"><g transform="rotate('+(m.rotate?90:0)+') translate(0 '+(m.rotate?22:0)+')">'+
        '<polyline points="'+tip(extent[0])+' 0,-50 '+tip(extent[1])+'" fill="none" stroke="'+navy+'" stroke-width="2"/>'+
        '<path d="M-100,0H100" stroke="'+teal+'" stroke-width="2" '+(m.triangle?'stroke-dasharray="5 3"':'')+'/>'+
        '<path d="M0 0V-50 M0 -11H11V0" stroke="'+violet+'" stroke-width="2.5" fill="none"/>'+
        '<circle cy="-50" r="4" fill="'+violet+'"/></g><text class="math-variable" x="'+(m.rotate?-3:-19)+'" y="'+(m.rotate?18:-18)+'" font-size="18">x</text></svg><small>'+description+'</small>';
      return true;
    }
    function drawReverse(m,show){
      const {rim,b,piece,apex,area,solution,valid}=reverse(m);
      const {poly,line,label,altitude,handle,k}=camera=frame(svg,m.triangle?[-2,0,6,8]:[0,0,10,6],m.rotate);
      const tiny=showFoot(m,apex,b);
      const length=(p,n,side)=>label(p,n+' cm',m.rotate?22*side:0,m.rotate?0:-23*side);
      let art='';
      if(rim){
        art+=poly(rim,'#a7dcd4')+poly(piece,'white',navy)+length([5,6],6,1)+altitude([2,6],1)+label([2,3],'6 cm',m.rotate?0:-15,m.rotate?-12:0,violet);
      }else art+=poly(piece,'#a7dcd4')+line([apex[0],0],[0,0],violet,true);
      const base=mix(piece[0],piece[1]);
      art+=line([0,0],[b,0])+length(base,b,-1)+altitude(apex)+
        (tiny?'':label(mix(apex,[apex[0],0]),'x',m.rotate?0:-16,m.rotate?-16:0,violet));
      if(show.answer&&valid){
        const target=[apex[0],solution];
        art+=poly([piece[0],piece[1],target],'none',amber,'stroke-dasharray="7 5" data-target-shape');
      }
      art+=handle(apex,'x',T('試值','Trial height'),m.x,m.triangle?.5:.1,m.triangle?8:5.9,violet);
      svg.innerHTML=art;
      let note='';
      if(show.compare){
        note+=lineOfMath((m.triangle?'':'48 − ')+b+' × '+m.x+' ÷ 2 = '+fmt(area)+' cm²');
        note+=near(area,m.target)?T('試算剛好等於目標。','Your trial matches the target.'):
          T('與目標相差 ','Distance from target ')+fmt(Math.abs(m.target-area))+' cm²';
      }
      if(show.equation){
        note+=lineOfMath(m.triangle?'6 × <i>x</i> ÷ 2 = '+m.target:
          '(6 + 10) × 6 ÷ 2 = 48 cm²')+(!m.triangle?lineOfMath('48 − 5<i>x</i> = '+m.target):'');
      }
      if(!valid)note+=T('目標超出可行範圍。','Target out of range. ')+(m.triangle?
        T('這個高最多 8 cm。','Height is at most 8 cm.'):
        T('陰影必須小於 48 cm² 且大於 18 cm²。','The shaded area must be less than 48 cm² and more than 18 cm².'));
      else if(show.answer)note+=lineOfMath('<i>x</i> = '+(m.triangle?m.target+' ÷ 3':'(48 − '+m.target+') ÷ 5')+' = '+fmt(solution)+' cm')+
        lineOfMath((m.triangle?'3 × ':'48 − 5 × ')+fmt(solution)+' = '+m.target+' cm²')+
        T('虛線為目標，紫點保留了試值。','Dashes mark the target. The purple handle keeps your trial.');
      out.innerHTML=note?'<div class="call51">'+note+'</div>':T('紫色線段代表哪一個三角形的高？','Which triangle has the purple altitude?');
    }
    function paint(){
      const focus=svg.contains(document.activeElement)?document.activeElement.dataset.pull:null;
      if(isOverlap)drawOverlap(model(),view());
      else drawReverse(model(),view());
      if(focus)restoreFocus('[data-pull="'+focus+'"]');
      for(const input of tools.querySelectorAll('[data-rkey]')){
        if(input!==document.activeElement||input.type==='range')input.value=model()[input.dataset.rkey];
      }
      for(const key of ['undo','redo'])tools.querySelector('[data-r51="'+key+'"]').disabled=!current()[key].length;
      const open=tools.querySelector('[data-r51=open]');
      if(open){open.textContent=model().open?T('疊回','Rejoin'):T('拆開兩幅圖','Separate');open.setAttribute('aria-pressed',!!model().open);}
    }
    function rebuild(focus){
      toolbar();
      tools.insertAdjacentHTML('beforeend','<div class="invalid51" role="alert"></div>');
      paint();if(focus)restoreFocus(focus);
    }
    function allowed(input){
      const valid=input.validity.valid&&input.value!=='';
      const warning=tools.querySelector('.invalid51');
      warning.textContent=valid?'':T('數值未套用。請輸入 ','Value not applied. Enter ')+input.min+'–'+input.max+
        T('，步距為 ',', in steps of ')+input.step+T('。目前採用 ','. Using ')+model()[input.dataset.rkey]+'.';
      return valid;
    }
    function finish(){
      if(!pending)return;
      record(pending);pending=null;
      rebuild();
    }
    tools.addEventListener('input',e=>{
      const input=e.target,k=input.dataset.rkey;
      if(!k||!allowed(input))return;
      pending??={...model()};
      adjust(k,+input.value);
      paint();
    });
    tools.addEventListener('change',e=>{
      const input=e.target,k=input.dataset.rkey;
      if(!k)return;
      if(pending){record(pending);pending=null;}
      if(k==='b'){
        for(const el of tools.querySelectorAll('[data-rkey=shift]')){el.min=-Math.min(2,model().b/4);el.max=-el.min;}
      }
      input.value=model()[k];paint();
    });
    tools.addEventListener('focusout',e=>{
      if(!e.target.dataset.rkey)return;
      if(pending){record(pending);pending=null;paint();}
      e.target.value=model()[e.target.dataset.rkey];
    });
    tools.addEventListener('click',e=>{
      const act=e.target.dataset.r51;if(!act)return;
      finish();
      const session=current(),m=model();
      if(act==='undo'||act==='redo'){
        if(!session[act].length)return;
        session[act==='undo'?'redo':'undo'].push(m);
        session.model=session[act].pop();
      }else if(act==='reset')delete sessions[key()];
      else if(act==='notch'||act==='external')inverseMode=act;
      else if(['open','rotate','parallel','wings','together'].includes(act)){
        const before={...m};
        if(act==='open')m.open=m.open?0:100;
        else if(act==='wings'||act==='together')m.wings=act==='wings';
        else m[act]=!m[act];
        record(before);
      }else view()[act]=!view()[act];
      rebuild('[data-r51="'+act+'"]');
    });
    svg.addEventListener('pointerdown',e=>{
      const k=e.target.dataset.pull;
      if(!k||e.button!==0||drag)return;
      e.preventDefault();
      const matrix=svg.getScreenCTM().inverse();
      drag={id:e.pointerId,k,before:{...model()},matrix,anchor:new DOMPoint(e.clientX,e.clientY).matrixTransform(matrix)};
      svg.setPointerCapture(e.pointerId);
    });
    function changeHeight(k,n){
      const notch=!isOverlap&&!model().triangle,scale=notch?10:2;
      adjust(k,clamp(Math.round(n*scale)/scale,isOverlap?2:notch?.1:.5,notch?5.9:8));
    }
    svg.addEventListener('pointermove',e=>{
      if(e.pointerId!==drag?.id)return;
      const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(drag.matrix);
      const delta=model().rotate?p.x-drag.anchor.x:drag.anchor.y-p.y;
      changeHeight(drag.k,drag.before[drag.k]+delta/camera.k);
      paint();
    });
    function cancel(){
      if(!drag)return;
      current().model=drag.before;
      drag=null;
      paint();
    }
    svg.addEventListener('pointerup',e=>{
      if(e.pointerId!==drag?.id)return;
      record(drag.before);drag=null;paint();
    });
    svg.addEventListener('pointercancel',cancel);
    svg.addEventListener('lostpointercapture',cancel);
    const escape=e=>{if(e.key==='Escape')cancel();};
    document.addEventListener('keydown',escape);
    svg.addEventListener('keydown',e=>{
      const k=e.target.dataset.pull;
      if(!k||!['ArrowUp','ArrowRight','ArrowDown','ArrowLeft'].includes(e.key))return;
      e.preventDefault();
      const before={...model()};
      changeHeight(k,before[k]+(['ArrowUp','ArrowRight'].includes(e.key)?.5:-.5));
      record(before);paint();restoreFocus('[data-pull="'+k+'"]');
    });
    rebuild();
    const observer=new ResizeObserver(paint);
    observer.observe(svg);
    return ()=>{cancel();if(pending)record(pending);observer.disconnect();document.removeEventListener('keydown',escape);};
  }
  root.RegionLab={overlap,reverse,frame,mount};
})(typeof window==='undefined'?globalThis:window);
