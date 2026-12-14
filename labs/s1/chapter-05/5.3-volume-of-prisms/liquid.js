/* P53f. The thumb changes a replay position, never the capacity of a tank. */
(function(root){
  'use strict';
  const init=()=>({
    m:{a:3,b:2,depth:5,A:10,capacity:8,progress:0,mould:false,reverse:false},
    r:{depth:false,result:false,prediction:'',checked:false}
  });
  const round=n=>Math.round(n*1000)/1000;
  function experiment(m,M){
    // A clipped hexagonal mould, scaled from its actual area.
    const hex=[[-2,0],[-1,-1],[1,-1],[2,0],[1,1],[-1,1]];
    const k=Math.sqrt(m.A/M.area(hex));
    const target=m.mould?hex.map(p=>p.map(v=>v*k)):M.areaBase('rectangle',m.A);
    const source=m.reverse?M.base('trapezium',4,3,2):M.base('rectangle',m.a,m.b);
    const base=M.area(source);
    const v=M.transfer(base,1,m.depth,m.A,m.capacity,m.progress/100);
    // Whole-number dimensions and 0.1% steps imply exact thousandths of cm³.
    // Keep tiny floating-point remnants out of the spill indicator.
    for(const key of ['sent','received','left','overflow'])v[key]=round(v[key]);
    v.sourceDepth=v.left/base;
    v.targetDepth=v.received/m.A;
    return {...v,source,target,base,ideal:v.initial/m.A};
  }
  function view({m,r,T,btn,group,field,svg,running}){
    const {reverse,mould}=m;
    const tank=(id,label,area)=>'<figure><figcaption>'+label+
      ' <span id="'+id+'-area">'+area+'</span></figcaption>'+svg(id,label,true)+'</figure>';
    const replay=group(btn('pour',running?T('暫停','Pause'):T('播放','Play'))+
      btn('pour-half',T('一半','Half'))+btn('pour-all',T('全部','All')));
    const setup=reverse?
      '<div class="casting53">'+T('成品底面積 12 cm²，高 3 cm。原料的梯形底面積是 9 cm²，沒有損耗。','The cast has a 12 cm² base and is 3 cm high. The original trapezium has area 9 cm². Nothing is lost.')+'</div>'+
      field('depth',T('試拉原長','Try a length'),1,12):
      replay+field('progress',T('移出','Sent'),0,100,.1,'%')+
      field('A',T('接收底','Base A'),4,80,1,'cm²')+
      field('capacity',T('容器高','Rim height'),2,15);
    const more=reverse?'':'<details id="pour-settings"><summary>'+T('來源尺寸與預測','Source and prediction')+'</summary>'+
      field('a',T('底長','Length'),1,8)+field('b',T('底闊','Width'),1,8)+
      field('depth',T('初深','Depth'),1,12)+
      '<label for="transfer-predict">'+T('若容器夠高，全部倒入後有多深？','With a tall enough receiver, what final depth do you predict?')+'</label>'+
      group('<input id="transfer-predict" type="number" data-key="prediction" min="0" step="any" inputmode="decimal">cm'+
        btn('predict-transfer',T('核對預測','Check')))+
      '<output id="transfer-feedback"></output></details>';
    return {
      ask:reverse?T('倒模前的角柱有多長？拖動原料，令成品剛好到達虛線。','How long was the original prism? Drag it until the cast reaches the dashed line.'):
        mould?T('換成同底面積的六角柱模，材料的深度會變嗎？','Will the depth change in a hexagonal mould of the same base area?'):
        T('倒一半時，兩邊的水會一樣深嗎？','Halfway through pouring, will the depths match?'),
      figure:'<div class="tanks53">'+
        tank('source-tank',reverse?T('倒模前','Before'):T('來源','Source'),'')+
        tank('target-tank',reverse?T('倒模後','After'):mould?T('六角模','Mould'):T('接收','Receiver'),'')+
        '</div><output id="pour-read" aria-live="polite"></output>'+
        '<div id="pour-account" hidden><div id="ledger"></div><div id="d-equation">?</div><div id="overflow"></div></div>',
      tools:setup+group(btn('liquid-depth',reverse?T('標高','Heights'):T('液深','Depths'),r.depth)+
        btn('reveal',reverse?T('逆算','Work back'):T('體積收支','Volumes'),r.result))+
        group((reverse?'':btn('pour-mould',T('換六角模','Hexagon'),mould))+
          btn('pour-reverse',reverse?T('返回轉移','Back to transfer'):T('反求原長','Find original length'),reverse))+
        (reverse?'':'<div class="pour-hint">'+T('拖左圖的圓點移出材料，回拖可重看。','Drag the dot on the left to transfer. Drag back to replay.')+
          (mould?' '+T('假設材料沒有收縮。','Assume no shrinkage.'):'')+'</div>')+more
    };
  }
  // Project the true source level onto a handle just outside the front edge.
  // At a near-axial view use the labelled replay ruler instead of dividing
  // by a vanishing axis or drawing a spurious apparent height.
  let axis;
  function drawHandle({G,T,m},svg,project,v,zero){
    const {width:w,height:h}=svg.viewBox.baseVal;
    const from=project([0,-zero,0]);
    const to=project([0,(m.reverse?12:m.depth)-zero,0]);
    const right=v.source.map(([x,z])=>project([x,(m.reverse?m.depth:v.sourceDepth)-zero,z]))
      .sort((a,b)=>b[0]-a[0])[0];
    let dx=to[0]-from[0],dy=to[1]-from[1];
    const fraction=m.reverse?m.depth/12:1-m.progress/100;
    const low=right[1]-fraction*dy;
    const ruler=Math.hypot(dx,dy)<60||right[0]>w-40||right[0]<5||
      Math.min(low,low+dy)<24||Math.max(low,low+dy)>h-24;
    const pad=27;
    if(ruler){dx=0;dy=2*pad-h;}
    const at=ruler?[w-pad,h-pad+dy*fraction]:[right[0]+18,right[1]];
    const line=(a,b,dash)=>'<line x1="'+a[0]+'" y1="'+a[1]+'" x2="'+b[0]+'" y2="'+b[1]+
      '" stroke="#3d6270" stroke-width="1.8" pointer-events="none" stroke-dasharray="'+dash+'"/>';
    svg.insertAdjacentHTML('beforeend',(ruler?line([w-pad,pad],[w-pad,h-pad],'4 5'):'')+line(right,at,'3 3'));
    G.grip(svg,at,'level',dx,dy,'#086762',m.reverse?T('改原長','Change original length'):T('拖動液面','Move source level'));
    axis=[dx,dy];
  }
  function drawTanks(ctx,v){
    const {m,r,T,G,$,f}=ctx;
    const source=$('#source-tank'),target=$('#target-tank');
    const sourceHeight=m.reverse?12:m.depth;
    const zero=Math.max(sourceHeight,m.capacity)/2;
    const radius=Math.max(...v.source.concat(v.target).map(([x,z])=>Math.hypot(x,z)));
    const extent=Math.hypot(zero,radius)*2;
    const colour=m.mould?'#db9b50':'#69c0e9';
    const opts=x=>({zero,extent,showDepth:r.depth,ticks:false,color:colour,label:
      (Math.abs(round(x)-x)>1e-8?'≈ ':'')+f(x)+' cm'});
    const before=m.reverse?m.depth:v.sourceDepth;
    const left=G.tank(source,v.source,sourceHeight,before,opts(before));
    const right=G.tank(target,v.target,m.capacity,v.targetDepth,opts(v.targetDepth));
    drawHandle(ctx,source,left.project,v,zero);
    if(m.reverse){
      const guide=v.target.map(([x,z])=>right.project([x,3-zero,z]).slice(0,2).join(',')).join(' ');
      target.insertAdjacentHTML('beforeend','<polygon data-cast-target points="'+guide+'" fill="none" stroke="#563c92" stroke-width="2.8" stroke-dasharray="6 4"/>');
    }
    $('#source-tank-area').textContent=m.reverse?'9 cm²':m.a+' cm × '+m.b+' cm';
    $('#target-tank-area').textContent=m.A+' cm²';
  }
  function paint(ctx){
    const {m,r,T,$,M,measure,f}=ctx,v=experiment(m,M);
    drawTanks(ctx,v);
    const ideal=measure(v.ideal)+' cm',spilt=v.overflow>0;
    const stage=$('#pour-read');
    stage.textContent=m.reverse?
      (v.initial===36?T('到達虛線。怎樣用體積核對？','At the line. How can volume check this?'):
        v.initial<36?T('未到虛線。','Below the line.'):T('超過虛線。','Above the line.')):
      spilt?T('容器滿了。多出的材料去了哪裏？','The receiver is full. Where did the rest go?'):'';
    stage.classList.toggle('spilt53',spilt);
    $('#pour-account').hidden=!r.result;
    const labels=[T('剩餘','Left'),T('接收','Received'),T('溢出','Spilt')];
    const amounts=[v.left,v.received,v.overflow];
    $('#ledger').innerHTML=r.result&&!m.reverse?
      '<div class="amounts53" aria-hidden="true">'+amounts.map(a=>'<i style="flex:'+a+'"></i>').join('')+'</div>'+
      '<div class="amountLabels53">'+amounts.map((a,i)=>'<span>'+labels[i]+' '+f(a)+' cm³</span>').join('')+'</div>':'';
    $('#d-equation').innerHTML=!r.result?'?':m.reverse?
      '12 × 3 = 36 cm³ &nbsp; · &nbsp; <i>x</i> = 36 ÷ 9 = 4 cm':
      amounts.map(f).join(' + ')+' = '+f(v.initial)+' cm³<br>'+
      T('接收深度','Depth')+' = '+f(v.received)+' ÷ '+m.A+' '+measure(v.targetDepth)+' cm';
    $('#overflow').textContent=r.result&&!m.reverse?
      T('容器容量','Capacity')+' '+f(v.capacity)+' cm³ · '+T('全量所需深度','Depth for all')+' '+ideal:'';
    if(!m.reverse){
      const playLabel=ctx.running?T('暫停','Pause'):T('播放','Play');
      const playBtn=$('#tools53 [data-action=pour]');
      if(playBtn.textContent!==playLabel)playBtn.textContent=playLabel;
      const draft=$('#transfer-predict');
      if(document.activeElement!==draft)draft.value=r.prediction;
      $('#transfer-feedback').textContent=!r.checked?'':!r.prediction.trim()||!(+r.prediction>0)?
        T('請輸入正數。','Enter a positive depth.'):
        Math.abs(+r.prediction-v.ideal)<.005?
          T('與所需深度吻合。容器夠高嗎？','That depth fits the volume. Is the rim high enough?'):
          T('先求原有體積，再除以接收底面積。','Divide the initial volume by the receiving base area.');
    }
  }
  let anchor=0;
  function action({m,r,play,running},key){
    switch(key){
      case 'liquid-depth':r.depth=!r.depth;break;
      case 'reveal':r.result=!r.result;break;
      case 'pour-half':m.progress=50;break;
      case 'pour-all':m.progress=100;break;
      case 'pour-mould':m.mould=!m.mould;break;
      case 'predict-transfer':r.checked=true;break;
      case 'pour-reverse':
        if(m.reverse){
          const {saved}=m;
          delete m.saved;
          Object.assign(m,saved.m);
          Object.assign(r,saved.r);
        }else{
          m.saved={m:{...m},r:{...r}};
          Object.assign(m,{reverse:true,mould:true,depth:2,A:12,capacity:12,progress:100});
          Object.assign(r,{depth:false,result:false});
        }
        break;
      case 'pour':
        if(running)break;
        if(m.progress===100)m.progress=0;
        anchor=m.progress;
        play('pour');
        break;
    }
  }
  function tick({m},key,time){
    m.progress=Math.min(100,Math.round((anchor+time/48)*10)/10);
    return m.progress>=100;
  }
  function change({m,r},key,value){
    if(key==='prediction')r.prediction=String(value);
    else m[key]=Number(value);
    if(key!=='progress'&&key!=='capacity')r.checked=false;
  }
  function drag({m},key,start){
    const [dx,dy]=axis;
    const before=m.reverse?m.depth:m.progress;
    return p=>{
      const change=((p[0]-start[0])*dx+(p[1]-start[1])*dy)/(dx*dx+dy*dy);
      if(m.reverse)m.depth=Math.max(1,Math.min(12,Math.round(before+12*change)));
      else m.progress=Math.max(0,Math.min(100,Math.round((before-100*change)*10)/10));
    };
  }
  const panel={init,view,paint,action,tick,change,drag,experiment};
  if(typeof module==='object'&&module.exports)module.exports=panel;
  else (root.VolumePanels||={}).d=panel;
})(globalThis);
