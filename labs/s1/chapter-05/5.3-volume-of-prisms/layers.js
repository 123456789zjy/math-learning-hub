/* 5.3A: a row of the plan represents a whole set of vertical columns.
   The visibility filter never participates in the volume calculation. */
(function (root) {
  'use strict';
  function init(){
    return {
      m:{length:3,width:4,rows:[3,3,3,3],layers:2,target:5,plate:false},
      r:{editing:false,rows:false,base:false,result:false,isolate:0,
        prediction:'',checked:false,samples:[],from:0}
    };
  }

  function measures(m){
    const B=m.rows.reduce((sum,n)=>sum+n,0),h=m.plate ? 0.5 : m.layers;
    return {B,h,V:B*h,gaps:m.length*m.width-B};
  }

  function cubes(m,r,M){
    const {h}=measures(m),count=m.plate?1:m.layers;
    const cell=M.prism(M.base('rectangle',1,1),m.plate ? 0.5 : 1);
    const visible=k=>k>=0&&k<count&&(m.plate||!r.isolate||
      (r.isolate>0?k===r.isolate-1:k!==-r.isolate-1));
    const solids=[];
    for(let k=0;k<count;k++){
      if(!visible(k))continue;
      m.rows.forEach((n,j)=>{
        for(let i=0;i<n;i++){
          // Face order follows the winding of VolumeModel.base: −z, +x, +z, −x.
          solids.push({model:cell,center:[0,h/2,0],shift:[i-(m.length-1)/2,k,(m.width-1)/2-j],
            exposed:[!visible(k-1),!visible(k+1),i>=(m.rows[j+1]||0),i===n-1,
              i>=(m.rows[j-1]||0),i===0],
            color:r.editing&&r.focusRow===j?'#f5cc89':m.plate?'#83c6bd':k%2?'#8acbc3':'#a9cdec'});
        }
      });
    }
    return solids;
  }

  const dimensions=m=>m.length+' cm × '+m.width+' cm';
  const label=(T,n)=>T(n+' 層',n+(n===1?' layer':' layers'));
  function view({m,r,T,group,btn,svg,field,running}){
    const grid=r.editing?'<div class="plan53">'+
      '<svg id="footprint53" role="group" aria-label="'+T('俯視格板','Editable plan')+'"></svg>'+
      Array.from({length:6},(_,j)=>'<label class="row-key53">'+T('第 '+(j+1)+' 行','Row '+(j+1))+
        '<input type="range" data-key="row-'+j+'" min="1" max="'+m.length+'" value="'+(m.rows[j]||1)+'"></label>').join('')+
      '<small>'+T('點每行最後要保留的格，或左右拖動。每層一起改。','Tap the last square to keep or drag across a row. Every layer follows.')+'</small></div>':'';
    const frame=group(btn('edit-plan',T('改底','Edit base'),r.editing)+
      (r.editing?btn('full-plan',T('填滿','Fill base')):btn('plate',T('半厘米板','0.5 cm slab'),m.plate)));
    const growth=m.plate?'':field('layers',T('層數','Layers'),1,8,1,'')+
      group(btn('play-layers',running?T('暫停','Pause'):m.layers===m.target?
        T('從一層重播','Replay from one'):T('逐層至 '+m.target+' 層','Build to '+m.target))+
        '<select data-key="isolate" id="isolate" aria-label="'+T('選層','Inspect a layer')+'"></select>');
    const reveal=group(btn('rows',T('每行','Rows'),r.rows)+
      btn('base',m.plate?T('底面積','Base area'):T('每層','One layer'),r.base)+
      btn('reveal',T('體積','Volume'),r.result));
    const sizing='<details id="layer-size53"><summary>'+T('外框','Frame')+' · <span id="outer53">'+dimensions(m)+'</span></summary>'+
      field('length',T('長','Length'),1,6)+field('width',T('闊','Width'),1,6)+
      '<small>'+T('改外框會填滿每一行。','Resizing the frame fills every row.')+'</small></details>';
    const predict=m.plate?'':'<details id="aim53"><summary>'+T('目標與預測','Target and prediction')+'</summary>'+
      field('target',T('目標層數','Target'),1,8,1,'')+
      '<label class="guess53">'+T('預測體積','Predict volume')+' (cm³)'+
      '<input data-key="prediction" id="predict" min="0" step="1" type="number" value="'+
      MathRenderer.escape(r.prediction)+'"></label>'+btn('predict',T('核對預測','Check prediction'))+
      '<p id="prediction-result" aria-live="polite"></p></details>';
    return {
      ask:m.plate?T('底面不變，把一層切薄一半，體積會怎樣？','Keep the same base. What happens if one layer is half as thick?'):
        T('再疊一層會多幾粒？看不見的積木怎樣數？','How many cubes does one more layer add? How can we count the hidden ones?'),
      figure:'<div class="stack53">'+svg('stack',T('積木及層尺','Stack and layer control'))+'</div>'+
        '<div class="layer-unit53" id="layer-unit"></div>'+
        '<output id="count53" aria-live="polite"><span id="row-count53"></span><span id="layer-summary"></span><span id="a-equation"></span></output>',
      tools:frame+grid+(r.editing?'':growth)+reveal+sizing+(r.editing?'':predict),
      below:'<div class="collect53">'+group(btn('record-a',T('記錄這個立體','Record this solid'))+
        (r.samples.length?btn('clear-a',T('清除記錄','Clear records')):''))+
        '<div id="a-samples"></div></div>'
    };
  }

  // A layer dial stays usable even when the prism is viewed from above.
  function ruler(node,m,G,T){
    const x=node.clientWidth-27,y=n=>node.clientHeight-28-(node.clientHeight-56)*(n-1)/7;
    const marks=Array.from({length:8},(_,i)=>
      '<circle cx="'+x+'" cy="'+y(i+1)+'" r="3" fill="'+(i<m.layers?'#0c716d':'#8d9daf')+'"/>').join('');
    node.insertAdjacentHTML('beforeend','<g data-drag="layers">'+
      '<rect x="'+(x-22)+'" y="3" width="44" height="'+(node.clientHeight-6)+'" rx="20" fill="white" fill-opacity=".84"/>'+
      '<path d="M'+x+' '+y(1)+'V'+y(8)+'" stroke="#b5c8d5" stroke-width="3"/>'+
      '<path d="M'+x+' '+y(1)+'V'+y(m.layers)+'" stroke="#0c716d" stroke-width="4"/>'+marks+'</g>');
    G.grip(node,[x,y(m.layers)],'layers',0,-1,'#087a73',T('增減層數','Change number of layers'));
  }

  function footprint({$,m,r}){
    const node=$('#footprint53');
    if(!node)return;
    const w=Math.max(1,Math.min(48,Math.floor(node.clientWidth/m.length)));
    node.style.height=(w*m.width)+'px';
    node.setAttribute('viewBox','0 0 '+node.clientWidth+' '+node.clientHeight);
    const left=(node.clientWidth-w*m.length)/2;
    node.innerHTML=m.rows.map((n,j)=>{
      const cells=Array.from({length:m.length},(_,i)=>{
        const x=left+w*i+2,y=w*j+2;
        return '<rect x="'+x+'" y="'+y+'" rx="4" width="'+(w-4)+'" height="'+(w-4)+'" '+
          (i<n?(r.focusRow===j?'fill="#f5cc89" stroke="#96540e"':'fill="#a5dbd1" stroke="#116862"'):
            'fill="white" stroke="#8293a6" stroke-dasharray="4 3"')+' stroke-width="1.6"/>'+
          (i===n-1?'<path d="M'+(x+w-12)+' '+(y+10)+'v'+(w-24)+'" stroke="#116862" stroke-linecap="round" stroke-width="4"/>':'');
      }).join('');
      return '<g data-drag="row-'+j+'"><rect x="'+left+'" y="'+w*j+'" width="'+(m.length*w)+'" height="'+w+'" fill="transparent"/>'+cells+'</g>';
    }).join('');
    for(let j=0;j<6;j++){
      const control=$('[data-key="row-'+j+'"]');
      control.parentElement.hidden=j>=m.width;
      control.max=m.length;
      control.value=m.rows[j]||1;
    }
  }


  function paint(ctx){
    const {m,r,$,G,M,T,running}=ctx;
    const {B,h,V,gaps}=measures(m);
    const all=cubes(m,r,M),stack=$('#stack');
    // At a layer change the ruler's scale stays fixed. Expand the camera
    // envelope only when the stack would otherwise run out of room.
    const extent=Math.max(6.2,Math.hypot(m.width,m.length,h));
    const x=-m.length/2,z=-m.width/2;
    const dims=r.result?[{a:[x,-h/2,z],b:[x,h/2,z],perpendicularTo:[x+1,-h/2,z],
      text:'h = '+h+' cm',dx:-24,dy:-5,color:'#a7520e',dash:!!r.isolate}]:[];
    if(stack.lockedScale)stack.lockedScale=Math.min(stack.lockedScale,
      Math.min(stack.clientHeight-50,stack.clientWidth-46)/extent);
    G.draw(stack,all,{extent,dimensions:dims});
    if(!m.plate)ruler(stack,m,G,T);
    footprint(ctx);
    const select=$('#isolate');
    if(select){
      if(select.options.length!==1+m.layers*2){
        let options='<option value="0">'+T('全部層','All layers')+'</option>';
        for(let n=1;n<=m.layers;n++){
          options+='<option value="'+n+'">'+T('只看第 '+n+' 層','Only layer '+n)+'</option>'+
            '<option value="'+(-n)+'">'+T('隱藏第 '+n+' 層','Hide layer '+n)+'</option>';
        }
        select.innerHTML=options;
      }
      select.value=r.isolate;
      $('[data-action="play-layers"]').textContent=running?T('暫停','Pause'):
        m.layers===m.target?T('從一層重播','Replay from one'):T('逐層至 '+m.target+' 層','Build to '+m.target);
    }
    $('#outer53').textContent=dimensions(m);
    const hidden= r.isolate>0?T('只看第 '+r.isolate+' 層','Only layer '+r.isolate+' shown'):
      T('已隱藏第 '+(-r.isolate)+' 層','Layer '+(-r.isolate)+' hidden');
    $('#layer-unit').textContent=m.plate?T('每格 1 cm² · 厚 0.5 cm','Each square 1 cm² · Thickness 0.5 cm'):
      label(T,m.layers)+' · '+(r.isolate?hidden+' · '+T('實際層數不變','Layer count unchanged'):
        T('每粒 1 cm³ · 拖右邊的層尺','1 cm³ per cube · Drag the scale on the right'));
    const perRow=m.rows.join(' + ');
    const unit=m.plate?T(' 格',' squares'):T(' 粒',B===1?' cube':' cubes');
    $('#row-count53').textContent=r.rows?T('逐行數','Count by rows')+' · '+m.rows.join('，'):'';
    $('#layer-summary').innerHTML=r.base?
      '<span>'+T('每層','Per layer')+' · '+(gaps?perRow:m.length+' × '+m.width)+' = '+B+unit+'</span>'+
      '<span class="math"><i>B</i> = '+(gaps?m.length+' × '+m.width+' − '+gaps+' = ':'')+B+' cm²</span>':'';
    const result=$('#a-equation');
    result.innerHTML=r.result?
      '<span class="math"><i>V</i> = <i>B</i> × <i>h</i> = '+B+' × '+h+' = '+V+' cm³</span>'+
      '<span>'+(m.plate?T('厚度減半，體積也是整層的一半。','Half the thickness gives half the volume of one full layer.'):
        T('每多 1 cm 厚，增加 ','Each extra 1 cm adds ')+B+' cm² × 1 cm = '+B+' cm³')+'</span>':'';
    $('#count53').hidden=!(r.result||r.base||r.rows);
    const note=$('#prediction-result');
    if(note){
      note.textContent=r.checked?diagnosis(m,r,T):'';
      note.hidden=!r.checked;
    }
    $('#a-samples').innerHTML=r.samples.length?'<table><thead><tr><th>'+T('每行格數','Row sizes')+
      '</th><th><i>B</i> (cm²)</th><th><i>h</i> (cm)</th><th><i>V</i> (cm³)</th></tr></thead><tbody>'+
      r.samples.map(s=>'<tr><td>'+s.rows.join(' · ')+'</td><td>'+(r.base?s.B:'?')+'</td><td>'+s.h+
        '</td><td>'+(r.result?s.V:'?')+'</td></tr>').join('')+'</tbody></table>':'';
  }

  function diagnosis(m,r,T){
    const {B,gaps}=measures(m),p=Number(r.prediction);
    if(!r.prediction.trim()||!Number.isInteger(p)||p<0)return T('請輸入非負整數。','Enter a non-negative whole number.');
    if(p===B*m.target)return T('吻合。多疊一層，體積增加多少？','It matches. What volume would one extra layer add?');
    if(gaps&&p===m.length*m.width*m.target)return T('你數了整個外框嗎？每層有 '+gaps+' 格是空的，試逐行數。',
      'Did you fill the whole frame? Each layer has '+gaps+' empty '+(gaps===1?'square':'squares')+'. Count by rows.');
    if(p===B)return T('這個數量只夠一層。目標有幾層？','That amount fills one layer. How many are needed?');
    return T('抽看一層，把每層的數量重複至目標層數。','Inspect one layer. Repeat its count for the target number of layers.');
  }

  function change(ctx,key,value){
    const {m,r}=ctx;
    if(key==='isolate'){r.isolate=+value;return;}
    if(key==='prediction'){r.prediction=String(value);r.checked=false;return;}
    if(key==='layers'){
      m.layers=value;
      if(Math.abs(r.isolate)>m.layers)r.isolate=0;
      return;
    }
    r.checked=false;
    if(key.startsWith('row-')){
      r.focusRow=+key.slice(4);
      m.rows[r.focusRow]=Math.max(1,Math.min(m.length,Math.round(value)));
    }else if(key==='target'){
      m.target=value;
    }else if((key==='length'||key==='width')&&m[key]!==value){
      m[key]=value;
      m.rows=Array(m.width).fill(m.length);
      r.focusRow=null;
    }
  }

  function action({m,r,play,running},key){
    switch(key){
      case 'edit-plan':r.editing=!r.editing;r.focusRow=null;break;
      case 'plate':m.plate=!m.plate;r.isolate=0;r.checked=false;break;
      case 'full-plan':m.rows.fill(m.length);r.focusRow=null;r.checked=false;break;
      case 'base':case 'rows':r[key]=!r[key];break;
      case 'reveal':r.result=!r.result;break;
      case 'predict':r.checked=true;break;
      case 'play-layers':
        if(!running){
          r.isolate=0;
          if(m.layers===m.target)m.layers=1;
          r.from=m.layers;
        }
        play(running?null:'play-layers');
        break;
      case 'record-a':
        r.samples.push({...measures(m),rows:m.rows.slice()});
        if(r.samples.length>10)r.samples.shift();
        break;
      case 'clear-a':r.samples=[];break;
    }
  }

  function tick({m,r},key,time){
    const step=Math.min(Math.abs(m.target-r.from),Math.floor(time/670));
    m.layers=r.from+Math.sign(m.target-r.from)*step;
    return m.layers===m.target;
  }

  function drag(ctx,key){
    const {m,$}=ctx;
    if(key==='layers'){
      const height=$('#stack').clientHeight;
      return ([,y])=>change(ctx,key,Math.max(1,Math.min(8,Math.round(1+7*(height-28-y)/(height-56)))));
    }
    const node=$('#footprint53'),w=Math.min(48,Math.floor(node.clientWidth/m.length));
    const left=(node.clientWidth-w*m.length)/2;
    return ([x])=>change(ctx,key,Math.floor((x-left)/w)+1);
  }

  const panel={init,view,paint,change,action,drag,tick};
  if(typeof module!=='undefined'&&module.exports)module.exports={...panel,measures,cubes,diagnosis};
  else (root.VolumePanels||={}).a=panel;
})(globalThis);
