(function(root){
  'use strict';
  const section=(root.S1Labs?.[8] || require('../../../../assets/s1-chapter-08')).sections[2];
  const types={discrete:['離散數據','Discrete data'],continuous:['連續數據','Continuous data']};
  const units=[100,50,25], ticks=[100,10,1];
  const initial=()=>({cm:200,unit:50,precision:100,mark:null,record:false});
  const metres=cm=>cm/100+' m';
  const reading=(cm,p)=>((Math.floor((cm+p/2)/p)*p)/100).toFixed(ticks.indexOf(p))+' m';
  // Integer centimetres describe where the demonstration pointer can be drawn.
  // They do not constrain the lengths allowed by the continuous model.
  function totals({cm,unit}){
    const count=Math.floor(cm/unit);
    return {count,whole:count*unit,gap:cm%unit};
  }
  function setLength(s,cm){
    return Number.isInteger(cm)&&cm>=0&&cm<=400&&cm!==s.cm?{...s,cm}:s;
  }
  function act(s,key,v){
    if(key==='length'&&String(v).trim()&&Math.abs(v*100-Math.round(v*100))<1e-8)return setLength(s,Math.round(v*100));
    if(key==='unit'&&units.includes(+v)&&s.unit!==+v)return {...s,unit:+v};
    if(key==='precision'&&ticks.includes(+v)&&s.precision!==+v)return {...s,precision:+v};
    if(key==='mark')return s.cm===s.mark?s:{...s,mark:s.cm};
    if(key==='clearMark')return s.mark===null?s:{...s,mark:null};
    if(key==='experiment'&&s.record!==(v==='record'))return {...s,record:v==='record'};
    return s;
  }
  const X=cm=>50+cm*1.5;
  const toCm=x=>Math.max(0,Math.min(400,Math.round((x-50)/1.5)));
  function move(s,key,[x]){return key==='cut'?setLength(s,toCm(x)):s}
  function draw(s,u){
    const {t}=u,{count,whole,gap}=totals(s);
    const x=X(s.cm), old=s.mark===null?null:X(s.mark);
    const guide=u.visible('possible')&&!s.record;
    const first=s.record?t('原剪口','Saved cut'):t('整段出售','Whole pieces');
    const second=s.record?t('新剪口','Current cut'):t('按需剪取','Cut to length');
    let svg='<defs>'+
      '<linearGradient id="r83-teal" x2="0" y2="1"><stop stop-color="#207e7a"/><stop offset=".36" stop-color="#55aaa2"/><stop offset="1" stop-color="#14736f"/></linearGradient>'+
      '<linearGradient id="r83-blue" x2="0" y2="1"><stop stop-color="#265a94"/><stop offset=".45" stop-color="#598acc"/><stop offset="1" stop-color="#2a5e99"/></linearGradient>'+
      '</defs>';
    const band=(a,b,y,colour)=>b<=a?'':'<g data-ribbon-end="'+b+'"><rect x="'+a+'" y="'+y+'" width="'+(b-a)+'" height="42" fill="url(#r83-'+colour+')"/>'+
      '<path d="M'+a+' '+(y+6)+'H'+b+' M'+a+' '+(y+36)+'H'+b+'" stroke="#fff" stroke-opacity=".75" stroke-dasharray="5 4" stroke-width="1.4"/></g>';
    const row=(y,name)=>'<text x="50" y="'+(y-14)+'">'+name+'</text>'+
      '<rect x="50" y="'+y+'" width="600" height="42" fill="#e5ecf3" rx="3"/>';
    svg+=row(58,first)+row(168,second);
    if(s.record){
      if(old!==null)svg+=band(50,old,58,'blue')+'<path d="M'+old+' 49V118 M'+old+' 162V230" stroke="#1c4c7a" stroke-width="3" stroke-dasharray="6 5"/>';
      else svg+='<text x="350" y="87" text-anchor="middle" class="r83-secondary">'+t('可保留一個剪口','Save a cut to compare')+'</text>';
    }else{
      for(let i=0;i<count;i++){
        const end=X((i+1)*s.unit);
        svg+=band(X(i*s.unit),end,58,'teal');
        if(i)svg+='<path d="M'+X(i*s.unit)+' 58v42" stroke="white" stroke-width="3"/>';
      }
      if(gap)svg+='<rect x="'+X(whole)+'" y="58" width="'+(s.unit*1.5)+'" height="42" fill="none" stroke="#16675f" stroke-dasharray="6 4" stroke-width="2.5"/>';
      if(guide){
        for(let i=0;i<=400;i+=s.unit)svg+='<circle data-whole-tick cx="'+X(i)+'" cy="111" r="5" fill="#106c64"/>';
        svg+='<path data-continuum d="M50 221H650" stroke="#21598e" stroke-width="6" stroke-linecap="round"/>';
      }
    }
    svg+=band(50,x,168,'blue');
    svg+='<rect x="39" y="238" width="622" height="54" rx="6" fill="#fff" stroke="#afbdce"/>';
    for(let k=0;k<=40;k++){
      const pos=X(k*10);
      svg+='<path d="M'+pos+' 238v'+(k%10===0?18:k%5===0?13:8)+'" stroke="#405572" stroke-width="2"/>';
      if(k%10===0)svg+='<text class="math-label" x="'+pos+'" y="283" text-anchor="middle">'+k/10+'</text>';
    }
    svg+='<text class="math-label" x="682" y="283" text-anchor="middle">m</text>'+
      '<rect x="33" y="228" width="634" height="100" fill="transparent" data-r83-ruler style="cursor:crosshair"/>'+
      '<g data-lab-point="cut" data-x="'+x+'" data-y="200" data-step="1.5" tabindex="0" role="slider" aria-orientation="horizontal" aria-valuemin="0" aria-valuemax="4" aria-valuenow="'+s.cm/100+'" aria-valuetext="'+metres(s.cm)+'" aria-label="'+t('剪口（米）','Cut position in metres')+'">'+
      '<path d="M'+x+' 156V234" stroke="white" stroke-width="7"/>'+
      '<path d="M'+x+' '+(s.record?'156':'50V117 M'+x+' 162')+'V236" stroke="#9f4a13" stroke-width="3"/>'+
      '<path d="M'+(x-9)+' 228h18l-9 10z" fill="#9f4a13"/>'+
      '<g transform="translate('+x+' 189)"><rect x="-24" y="-19" width="48" height="38" rx="12" fill="#a9470b" stroke="white" stroke-width="3"/>'+
      '<path d="M-6 -6l-6 6 6 6 M6 -6l6 6 -6 6" stroke="white" fill="none" stroke-width="3" stroke-linecap="round"/></g>'+
      '<rect data-grip x="'+Math.min(580,Math.max(0,x-60))+'" y="108" height="120" width="120" fill="transparent"/></g>';
    return u.svg(svg,t('兩條絲帶共用 0 至 4 米的尺','Two ribbons share one ruler from 0 to 4 metres'),700,330,'group');
  }

  const row=items=>'<div class="controls">'+items+'</div>';
  const result=(name,copy)=>'<div data-lab-result class="r83-result" data-r83="'+name+'">'+
    copy.replace(/\d+(?:\.\d+)? m(?![a-z])/g,'<span class="r83-measure">$&</span>')+'</div>';
  function render(s,u){
    const {t,button,reveal,visible}=u,{count,whole,gap}=totals(s);
    const title=s.record?t('剪口移動了，記錄值一定改變嗎？','Does a moving cut always change the reading?'):
      t('同樣長的絲帶，兩種買法都能再多取一點嗎？','Can both orders be made just a little longer?');
    const tabs=row(button('experiment',['兩種買法','Two ways to buy'],'buy',!s.record)+
      button('experiment',['記錄精度','Recording precision'],'record',s.record));
    const field=(key,name,values)=>'<div><b>'+name+'</b>'+row(values.map(n=>button(key,metres(n),n,s[key]===n)).join(''))+'</div>';
    let tools=u.range('length',s.record?['實際長度（m）','Actual length (m)']:['所需長度（m）','Length needed (m)'],s.cm/100,0,4,.01);
    let below='';
    if(s.record){
      const badge=(name,n)=>'<div>'+name+'<b>'+reading(n,s.precision)+'</b></div>';
      tools+=field('precision',t('記至最接近','Record to the nearest'),ticks)+
        '<div class="r83-readings">'+(s.mark===null?'':badge(t('原記錄','Saved'),s.mark))+badge(t('現記錄','Current'),s.cm)+'</div>'+
        row(button('mark',s.mark===null?['保留剪口','Save cut']:['更新剪口','Replace cut'])+
          (s.mark===null?'':button('clearMark',['清除','Clear'])))+
        row(reveal('compare',['比較讀數','Compare readings'],['收起比較','Hide comparison'])+
          reveal('readingType',['辨認所量的量','Identify the variable'],['收起分類','Hide type']));
      if(visible('compare')){
        const line=cm=>'<b>'+metres(cm)+'</b> → '+reading(cm,s.precision);
        below+=result('comparison',t('實際長度 → 記錄值','Actual length → reading')+'<br>'+
          (s.mark===null?'':line(s.mark)+'<br>')+line(s.cm)+'<br>'+
          (s.mark===null||s.mark===s.cm?t('保留一個剪口，再拖到另一個位置。','Save a cut and move to a different position.'):
            reading(s.mark,s.precision)===reading(s.cm,s.precision)?t('剪口不同，記錄相同。','Different cuts give the same reading.'):
            t('兩個剪口的記錄不同。','These cuts give different readings.')));
      }
      if(visible('readingType'))below+=result('reading-type',t('實際長度是連續數據，刻度之間仍可剪取。記錄牌只顯示 '+metres(s.precision)+' 的倍數，這些記錄值是離散的。',
        'Actual length is continuous. You can cut between marks. Recorded values are discrete multiples of '+metres(s.precision)+'.'));
    }else{
      tools+=field('unit',t('每段長度','Length per piece'),units)+
        row(reveal('possible',['看可取長度','Possible lengths'],['收起刻點','Hide marks'])+
          reveal('type',['揭示分類','Classify'],['收起分類','Hide types']));
      if(visible('possible'))below+=result('possible','<b class="math">'+count+' × '+metres(s.unit)+' = '+metres(whole)+'</b>　'+
        (gap?t('整段還差 '+metres(gap)+'，再取一段會到 '+metres(whole+s.unit)+'。','Short by '+metres(gap)+'. One more piece gives '+metres(whole+s.unit)+'.'):
        s.cm?t('剛好符合要求。','Exact fit.'):t('尚未取貨。','No ribbon yet.'))+
        '<br>'+t('按需可剪至 '+metres(s.cm)+'。','Cut to length can give '+metres(s.cm)+'.'));
      if(visible('type'))below+=result('types',t('整段總長是離散數據，只能取 '+metres(s.unit)+' 的倍數。按需剪取的實際長度是連續數據，在範圍內可取任何值。','Whole-piece totals are discrete multiples of '+metres(s.unit)+'. Cut length is continuous and can take any value in the range.'));
    }
    const tip=t('拖剪口或點尺上的刻度。方向鍵每步 0.01 m。','Drag the cut or tap a tick. Arrow keys move by 0.01 m.');
    return '<div class="r83-header">'+tabs+'<h2>'+title+'</h2></div><div class="r83-lab"><div class="r83-bench">'+
      draw(s,u)+'<div class="r83-hint">'+tip+'</div></div><div class="r83-tools">'+tools+'</div></div>'+
      (below?'<div class="r83-feedback">'+below+'</div>':'');
  }
  const ribbon={title:['絲帶店','Ribbon shop'],initial,reset:initial,act,move,render,
    fromDragStart:true,resultKeys:['type','possible','compare','readingType'],
    clearRevealsOnChange:(s,n)=>s.record!==n.record,
    dropAt:(key,[x,y])=>x>=0&&x<=700&&y>=0&&y<=330};
  // Let the existing number editor own history, translation and input validation.
  if(root.document)document.querySelector('[data-s1-lab]').addEventListener('click',e=>{
    const ruler=e.target.closest('[data-r83-ruler]');
    if(!ruler)return;
    const transform=ruler.getScreenCTM();
    if(!transform)return;
    const {x}=new DOMPoint(e.clientX,e.clientY).matrixTransform(transform.inverse());
    const edit=document.querySelector('#lab-model input[type=number][data-lab-control=length]');
    // A tap selects a marked tenth. Dragging and arrow keys allow finer placement.
    edit.value=Math.round(toCm(x)/10)/10;
    edit.dispatchEvent(new Event('change',{bubbles:true}));
  });

  // The card label, target variable and examples remain attached when sorted.
  // Each probe asks about a value between two observations.
  const cards=[
    [['乘客','Riders'],['巴士的乘客人數','Number of passengers on a bus'],'28, 29, 30','29.5','discrete',
      ['每名乘客算一人。不能有 29.5 名乘客。','People are counted one at a time. There cannot be 29.5 passengers.']],
    [['身高','Height'],['實際身高，記至最接近 1 cm','Actual height, recorded to the nearest centimetre'],'176, 178, 179 cm','178.2 cm','continuous',
      ['身高可在兩個刻度之間。178.2 cm 可記成 178 cm。','Height can fall between marks. 178.2 cm can be recorded as 178 cm.']],
    [['加值','Credit'],['每次只可按 $0.50 的倍數加值','Top-ups in multiples of $0.50'],'$3, $3.50, $4','$3.25','discrete',
      ['只能取指定金額。$3.25 位於兩個允許值 $3 和 $3.50 之間。','Only fixed amounts are allowed. $3.25 lies between the allowed amounts $3 and $3.50.']],
    [['用時','Race'],['跑步的實際完成時間','Actual time to finish a race'],'41.9, 42.31, 43 s','42.315 s','continuous',
      ['用時可以是範圍內任何值，包括 42.315 s。','Elapsed time can take any value in the range, including 42.315 s.']],
    [['鉛筆','Pencils'],['一盒內完整鉛筆的數目','Number of whole pencils in a box'],'7, 8, 9','8.1','discrete',
      ['每次數一枝。8.1 枝不是完整鉛筆的數目。','Each whole pencil counts as one. 8.1 is not a whole-pencil count.']],
    [['溫度','Temp.'],['實際氣溫，記至最接近 0.1 °C','Actual air temperature, recorded to the nearest 0.1 °C'],'15.9, 16.0, 16.2 °C','16.04 °C','continuous',
      ['氣溫可介於刻度之間。16.04 °C 可記為 16.0 °C。','Air temperature can lie between marks. 16.04 °C can be recorded as 16.0 °C.']],
    [['入球','Goals'],['一場球賽的入球個數','Number of goals in a game'],'2, 3, 4','3.5','discrete',
      ['每個入球只計一次，3 與 4 之間沒有可取的入球數。','Each goal counts once. No total between 3 and 4 is possible.']],
    [['質量','Mass'],['水果的實際質量，記至最接近 1 g','Actual fruit mass, recorded to the nearest gram'],'260, 263, 265 g','263.3 g','continuous',
      ['質量可取範圍內任何值，263.3 g 可記為 263 g。','Mass can take any value in a range. 263.3 g can be recorded as 263 g.']]
  ].map(([name,title,series,probe,type,why])=>({name,title,series,probe,type,why}));
  const valid=i=>Number.isInteger(i)&&i>=0&&i<cards.length;
  const startCards=()=>({current:0,placed:{}});
  function cardAction(s,key,v){
    const [i,type]=key==='drop'?v.split('|'):[key==='item'?v:s.current,v];
    if(!valid(+i))return s;
    if(key==='item')return +i===s.current?s:{...s,current:+i};
    if(!['drop','place'].includes(key)||!Object.hasOwn(types,type))return s;
    if(+i===s.current&&type===s.placed[i])return s;
    return {...s,current:+i,placed:{...s.placed,[i]:type}};
  }
  function renderCards(s,u){
    const {t,text,button,reveal,visible}=u;
    const selected=cards[s.current],chosen=s.placed[s.current];
    const tile=i=>'<button type="button" data-object="'+i+'" data-lab-action="item" data-value="'+i+'" aria-pressed="'+(i===s.current)+'">'+
       '<b>'+(i+1)+'</b> '+text(cards[i].name)+'</button>';
    const group=type=>cards.map((c,i)=>s.placed[i]===type?tile(i):'').join('');
    const target=type=>'<div class="r83-bin" data-receiver="'+type+'">'+
      button('place',types[type],type,chosen===type)+'<div class="r83-tiles">'+group(type)+'</div></div>';
    const countUnit={0:['人','people'],4:['枝','pencils'],6:['球','goals']}[s.current];
    const unit=countUnit?' '+text(countUnit):'';
    const info='<div class="r83-case"><b>'+(s.current+1)+' · '+text(selected.title)+'</b><div class="math">'+selected.series+unit+'</div>'+
      '<div>'+t('這個量可以是 '+selected.probe+(countUnit?countUnit[0]:'')+' 嗎？','Could this quantity be '+selected.probe+(countUnit?' '+countUnit[1]:'')+'?')+'</div></div>';
    let feedback='';
    if(visible('classification'))feedback='<div class="r83-result" data-lab-result data-classification-result>'+
       (chosen?t('所選','Chosen')+' · '+text(types[chosen])+'<br>':'')+
       '<b>'+t('分類','Type')+' · '+text(types[selected.type])+'</b><br>'+text(selected.why)+'</div>';
    const list=visible('placements')?'<table class="upper-table"><thead><tr><th>'+t('情境','Situation')+'</th><th>'+t('所選','Chosen')+'</th></tr></thead><tbody>'+
      cards.map((c,i)=>'<tr><td>'+(i+1)+' · '+text(c.title)+'</td><td>'+text(types[s.placed[i]]||['未分類','Unclassified'])+'</td></tr>').join('')+'</tbody></table>':'';
    return '<div class="r83-lab"><div class="r83-sort"><div class="r83-hint">'+
      t('拖卡到分類區，或點選一張卡後按類別。','Drag a card to a group or tap a card, then its group.')+'</div>'+
      '<div class="r83-tiles">'+group(undefined)+'</div><div class="r83-bins">'+target('discrete')+target('continuous')+'</div></div>'+
      '<div class="r83-tools">'+info+row(reveal('classification',['核對所選資料','Check this card'],['隱藏分類理由','Hide reasoning'])+
      reveal('placements',['分類總表','Summary'],['收起總表','Hide summary']))+feedback+'</div></div>'+list;
  }
  const sorting={title:['觀察卡分類','Sort observations'],initial:startCards,reset:startCards,
    act:cardAction,render:renderCards,canDrop:(s,from,to)=>valid(+from)&&Object.hasOwn(types,to),
    clearRevealsOnChange:(s,n)=>s.current!==n.current,resultKeys:['classification']};
  section.modules=[ribbon,sorting];
  if(typeof module!=='undefined'&&module.exports)module.exports={section,ribbon,sorting,cards,reading,totals,X,toCm};
})(globalThis);
