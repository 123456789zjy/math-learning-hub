(function(root){
  'use strict';
  const chapter=root.S1Labs?.[8] || require('../../../../assets/s1-chapter-08.js');
  const M=root.MathRenderer || require('../../../../assets/shared/math-renderer.js');
  const section=chapter.sections[1];
  const names=['A','B','C','D','E'], months=['Jan','Feb','Mar','Apr','May'];
  const name=(s,i)=>s.shop?names[i]:[(i+1)+' 月',months[i]];
  const initial=shop=>({
    shop,bars:shop?[3,5,6,8,10]:[28,48,33,55,40],
    values:shop?[220,260,290,320,360]:[7,24,25,14,20],
    idx:1,pins:[1,2],pin:0,readAxis:null,readSeries:'line',split:0,scale:false,
    selected:[0,1,2,3,4],limited:false
  });
  const clamp=(n,min,max)=>Math.max(min,Math.min(max,Math.round(n)));
  const replace=(a,i,v)=>a.map((n,j)=>i===j?v:n);
  const rate=(s,i)=>s.shop?s.values[i]:s.bars[i]?100*s.values[i]/s.bars[i]:null;
  const rounded=n=>(Math.abs(n*10-Math.round(n*10))>1e-8?'≈ ':'')+Number(n.toFixed(1));
  const reading=(s,i,u)=>s.shop?'$'+s.values[i]:s.bars[i]?rounded(rate(s,i))+'%':u.t('未定義','undefined');
  const barLabel=s=>s.shop?['售出件數','Units sold']:['到訪人數','Visitors'];
  const lineLabel=s=>s.shop?['收入（元）','Income ($)']:['持證比例','Visitors using a pass (%)'];
  function compareAll(s){
    let compared=0;
    for(let i=0;i<5;i++)for(let j=0;j<5;j++){
      if(s.bars[i]>=s.bars[j])continue;
      compared++;
      if(s.values[i]>=s.values[j])return [i,j];
    }
    return compared?[]:null;
  }
  const focus=(s,idx)=>idx===s.idx?s:{...s,idx,readAxis:null,limited:false};
  function pinAt(s,pin,i){
    if(s.pins[1-pin]===i)return s;
    return {...focus(s,i),pins:replace(s.pins,pin,i),pin:1-pin};
  }
  function act(s,key,v){
    const i=s.idx, n=s.bars[i], k=s.values[i];
    switch(key){
      case 'mark':{
        const j=Number(v.at(-1));
        const picked=s.shop&&!s.pins.includes(j)?pinAt(s,s.pin,j):focus(s,j);
        return {...picked,readSeries:v.slice(0,-1),readAxis:null};
      }
      case 'idx':return focus(s,Number(v));
      case 'pick':return s.shop?pinAt(s,s.pin,Number(v)):focus(s,Number(v));
      case 'pin':return {...focus(s,s.pins[v]),pin:Number(v)};
      case 'scale':return {...s,scale:!s.scale};
      case 'split':return {...s,split:s.split?0:1,readAxis:null};
      case 'readSeries':return {...s,readSeries:v,readAxis:null};
      case 'readAxis':return {...s,readAxis:v};
      case 'all':return {...s,selected:s.selected.length===5?[]:[0,1,2,3,4]};
      case 'include':return {...s,selected:s.selected.includes(+v)?s.selected.filter(j=>j!==+v):s.selected.concat(+v).sort()};
      case 'bar':{
        const b=s.shop?clamp(+v,1,12):clamp(+v,0,60);
        if(b===n)return s;
        return {...s,bars:replace(s.bars,i,b),values:replace(s.values,i,s.shop?k:Math.min(k,b)),limited:!s.shop&&b<k};
      }
      case 'increment':
      case 'line':{
        if(!s.shop&&!n)return s;
        const c=s.shop?10*clamp(v/10,20,40):clamp(key==='line'?v*n/100:k+Number(v),0,n);
        return c===k?s:{...s,values:replace(s.values,i,c),limited:false};
      }
      default:return s;
    }
  }

  // Both plots share a horizontal scale. Only the active axis maps a height to data.
  const xAt=i=>108+96*i, atX=x=>clamp((x-108)/96,0,4);
  function geometry(s){
    const a=s.split*152, bottom=330-a, floor=s.shop&&s.scale?297:330;
    const max=s.shop?12:s.scale?120:60, low=s.shop&&s.scale?200:0, high=s.shop?400:100;
    const barStep=(bottom-64)/max, lineStep=(floor-64-a)/(high-low);
    return {max,low,high,bottom,floor,barStep,lineStep,
      bar:b=>bottom-b*barStep,line:l=>floor-(l-low)*lineStep};
  }
  function move(s,key,[x,y]){
    if(key==='scale')return {...s,scale:y<29};
    if(key==='split')return {...s,split:clamp((x-196)/2.08,0,100)/100,readAxis:null};
    if(key==='month')return focus(s,atX(x));
    if(key.startsWith('pin'))return pinAt(s,Number(key.at(-1)),atX(x));
    if(key==='ruler')return act(s,'readAxis',x<xAt(s.idx)?'left':'right');
    const g=geometry(s), i=Number(key.at(-1));
    if(key.startsWith('bar'))return act(focus(s,i),'bar',(g.bottom-y)/g.barStep);
    const v=g.low+(g.floor-y)/g.lineStep;
    // Round to an integer count once, even at halfway positions on a grid.
    return act(focus(s,i),'line',v+1e-9);
  }
  const label=(x,y,text,extra='')=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" '+extra+'>'+text+'</text>';
  const hit=(key,x,y,step,title)=>'data-lab-point="'+key+'" data-x="'+x+'" data-y="'+y+'" data-step="'+step+'" tabindex="0" role="button" aria-label="'+title+'"';
  const click=(key,v,title)=>'data-lab-action="'+key+'" data-value="'+v+'" tabindex="0" role="button" aria-label="'+title+'"';
  const green='#08786f', blue='#3163ac', amber='#994713';
  function chart(s,u,edit,read){
    const g=geometry(s), left=60, right=540, i=s.idx;
    const points=s.bars.map((_,j)=>rate(s,j)), isBar=s.readSeries==='bar';
    const base=s.shop?s.pins:[i];
    let plot='',bars='',line='',dots='',handles='',targets='';
    for(const j of base){
      plot+='<rect x="'+(xAt(j)-43)+'" y="57" width="86" height="280" fill="#ffefd4" rx="8"/>';
    }
    // Separate ticks, never a shared horizontal grid for unlike scales.
    plot+='<path d="M60 64V'+g.bottom+'H540 M540 '+g.line(g.high)+'V330'+(s.split?'H60':'')+'" fill="none" stroke="#60758a" stroke-width="2"/>';
    const ticks=(side,count)=>{
      const l=side==='left', x=l?left:right;
      let out='';
      for(let j=0;j<=count;j++){
        const value=l?g.max*j/count:g.low+(g.high-g.low)*j/count;
        const y=l?g.bar(value):g.line(value);
        out+='<path stroke="'+(l?green:blue)+'" stroke-width="2" d="M'+x+' '+y+'h'+(l?-7:7)+'"/>';
        out+=label(l?26:575,y+6,value+(l||s.shop?'':'%'),'fill="'+(l?green:blue)+'"');
      }
      if(read)out+='<rect '+click('readAxis',side,l?u.t('左軸','Left axis'):u.t('右軸','Right axis'))+' x="'+(l?0:right)+'" y="53" width="60" height="289" rx="12" stroke="'+(s.readAxis===side?amber:'#a1b5c5')+'" stroke-dasharray="5 4" fill="transparent"/>';
      return out;
    };
    plot+=ticks('left',s.split>.6?3:6)+ticks('right',s.shop?4:s.split>.55?4:5);
    if(s.shop&&s.scale)plot+='<path d="M540 305v18" stroke="#f5f9fc" stroke-width="5"/><path d="M532 315l16 -8M532 322l16 -8" stroke="'+blue+'" stroke-width="3"/>'+label(575,336,0);
    const chartHeight=396;
    s.bars.forEach((n,j)=>{
      const x=xAt(j), y=g.bar(n), r=points[j], z=g.line(r), text=u.text(name(s,j));
      plot+='<rect '+click('pick',j,text)+' x="'+(x-47)+'" width="94" y="60" height="275" fill="transparent"/>';
      bars+='<rect '+click('mark','bar'+j,text+' '+u.text(barLabel(s)))+' x="'+(x-24)+'" y="'+y+'" width="48" height="'+(g.bottom-y)+'" fill="#a1d6ce" stroke="'+green+'" stroke-width="2"/>';
      const barHandle=edit?hit('bar'+j,x,y,g.barStep,text+' '+u.text(barLabel(s))):click('mark','bar'+j,text+' '+u.text(barLabel(s)));
      bars+='<rect x="'+(x-7)+'" y="'+(y-7)+'" width="14" height="14" fill="'+green+'"/>';
      targets+='<circle '+barHandle+' cx="'+x+'" cy="'+y+'" class="dual82-hit" r="26" fill="transparent"/>';
      if(r!==null){
        line+=(!j||points[j-1]===null?'M':'L')+x+' '+z;
        const attr=edit?hit('line'+j,x,z,g.lineStep*(s.shop?10:100/n),text+' '+u.text(lineLabel(s))):click('mark','line'+j,text+' '+u.text(lineLabel(s)));
        dots+='<circle cx="'+x+'" cy="'+z+'" r="9" fill="'+blue+'" stroke="white" stroke-width="2"/><circle '+attr+' cx="'+x+'" cy="'+z+'" class="dual82-hit" r="26" fill="transparent"/>';
      }
      const pin=base.indexOf(j);
      if(pin!==-1){
        handles+='<g '+hit(s.shop?'pin'+pin:'month',x,364,96,u.t('左右拖移','Drag horizontally')+' '+text)+'><rect x="'+(x-43)+'" y="343" width="86" height="48" rx="12" fill="'+amber+'"/>'+label(x,374,(s.shop?(pin+1)+' · ':'↔ ')+(s.shop?text:(u.t('月','')==='月'?j+1+'月':months[j])),'fill="white"')+'</g>';
      }else handles+='<g '+click('pick',j,text)+'><rect x="'+(x-43)+'" y="343" width="86" height="48" fill="transparent"/>'+label(x,374,s.shop?text:(u.t('月','')==='月'?j+1+'月':months[j]))+'</g>';
    });
    // Give the chosen series the top hit target when a square and a dot coincide.
    plot+=bars+'<path d="'+line+'" stroke="'+blue+'" fill="none" stroke-width="3" pointer-events="none"/>'+(isBar?dots+targets:targets+dots);
    if(!s.shop){
      const x=196+208*s.split, sy=s.scale?17:41;
      plot+='<path d="M196 28H404M70 16V42" stroke="#bccbd5" stroke-width="5" stroke-linecap="round"/>'+
        '<g '+hit('split',x,28,208,u.t('左右拖動分合','Drag to separate or combine'))+'><rect x="'+(x-36)+'" y="5" width="72" height="46" rx="14" fill="#dce7ef"/>'+label(x,35,'↔')+'</g>'+
        '<g '+hit('scale',70,sy,25,u.t('上下拖動改刻度','Drag to rescale'))+'><rect x="44" y="0" width="52" height="56" fill="transparent"/><circle cx="70" cy="'+sy+'" r="14" fill="'+green+'"/>'+label(70,sy+6,'↕','fill="white"')+'</g>';
    }
    if(read&&(isBar||points[i]!=null)){
      const y=isBar?g.bar(s.bars[i]):g.line(points[i]), x=xAt(i);
      if(s.readAxis)plot+='<path data-axis-trace d="M'+x+' '+y+'H'+(s.readAxis==='left'?60:540)+'" stroke="'+amber+'" stroke-width="3" stroke-dasharray="7 4" fill="none" pointer-events="none"/>';
      plot+='<circle cx="'+x+'" cy="'+y+'" r="17" stroke="'+amber+'" stroke-width="3" fill="none" pointer-events="none"/>';
      if(!edit)plot+='<circle '+hit('ruler',x,y,96,u.t('拖向左軸或右軸','Drag to either axis'))+' cx="'+x+'" cy="'+y+'" class="dual82-hit" r="26" fill="transparent"/>';
    }
    return u.svg(plot+handles,['雙縱軸組合圖','Combined chart with two vertical axes'],606,chartHeight,'group');
  }
  const controls=body=>'<div class="controls">'+body+'</div>';
  const result=body=>'<div class="dual82-result" data-lab-result>'+body+'</div>';
  function feedback(s,u,edit){
    const i=s.idx, bar=s.readSeries==='bar', p=rate(s,i);
    if(!bar&&p===null)return u.t('本月無到訪者，沒有持證比例點。','No visitors, so there is no percentage point to read.');
    if(!s.readAxis)return edit?'':u.t('把圓環拉向一側，或點選縱軸。','Drag the ring to a scale or tap an axis.');
    const right=s.readAxis==='right', correct=right!==bar, g=geometry(s);
    const count=n=>u.t(n+' 人',n+' visitors');
    const trueValue=bar?count(s.bars[i]):reading(s,i,u);
    if(correct)return u.t('單位正確。','You chose the correct unit. ')+trueValue;
    if(s.split)return u.t('兩圖已分開，請沿同一幅圖的縱軸讀數。','The plots are separate. Follow the scale on this plot.');
    const other=bar?rounded(s.bars[i]/g.max*100)+'%':count(rounded(p*g.max/100));
    return u.t('另一軸同高刻度為 '+other+'。所選記號代表 '+trueValue+'。','The other scale reads '+other+' at this height. The selected mark represents '+trueValue+'.');
  }
  function derived(s,u){
    const n=s.bars[s.idx],k=s.values[s.idx],v=reading(s,s.idx,u);
    if(!n)return result(u.t('沒有到訪者，持證比例未定義。','No visitors. The percentage is undefined.'));
    const exact=k*1000%n===0;
    return result(u.text(name(s,s.idx))+' · '+u.t('持證人數','Pass holders')+
      (exact?'':u.math(k+' ÷ '+n+' × 100% '+v))+
      u.math(n+' × '+(exact?v:M.fraction(k,n))+' = '+k));
  }
  function totals(s,u){
    const chosen=s.selected.map(i=>s.bars[i]), sum=chosen.reduce((a,b)=>a+b,0);
    return controls(months.map((_,i)=>u.button('include',name(s,i),i,s.selected.includes(i))).join('')+
      u.button('all',chosen.length===5?['清除月份','Clear months']:['全部月份','All months']))+
      result(chosen.length?u.math(chosen.join(' + ')+' = '+sum+' '+u.t('人次','visits')):u.t('請選擇月份。','Select months.'));
  }
  function extremes(s,u){
    return result([s.bars,s.bars.map((_,i)=>rate(s,i))].map((series,index)=>{
      const available=series.filter(v=>v!==null);
      return '<strong>'+u.text(index?lineLabel(s):barLabel(s))+'</strong> '+(!available.length?u.t('未定義','undefined'):
        [Math.min(...available),Math.max(...available)].map((value,j)=>{
          const matches=series.flatMap((v,i)=>v===value?[i]:[]);
          return (j?u.t('最高 ','Max '):u.t('最低 ','Min '))+matches.map(i=>u.text(name(s,i))).join(', ')+' ('+(index?reading(s,matches[0],u):value)+')';
        }).join(' · '));
    }).join('<br>'));
  }
  function pairs(s,u,[a,b]){
    const sign=(v,w)=>v===w?' = ':v<w?' &lt; ':' &gt; ';
    return names[a]+' '+u.t('及','and')+' '+names[b]+u.math(s.bars[a]+sign(s.bars[a],s.bars[b])+s.bars[b]+' '+u.t('件','units'))+
      u.math('$'+s.values[a]+sign(s.values[a],s.values[b])+'$'+s.values[b]);
  }
  function counterexample(s,u,comparing){
    const pair=compareAll(s);
    return result(!pair?u.t('件數全相同，無法比較誰賣得更多。','All sold the same number. No unequal pair to test.'):
      pair.length?(comparing&&pair.every(i=>s.pins.includes(i))?'':pairs(s,u,pair))+u.t('這一對賣得更多，收入卻沒有更高。','More units sold here did not bring a higher income.'):
      u.t('在圖中每一對件數不同的攤位，賣得多的收入較高。只限這組資料。','Every pair with different sales fits the claim in this chart. This observation applies only to these data.'));
  }
  function editor(s,u){
    const i=s.idx, n=s.bars[i], p=rate(s,i);
    return u.select('idx',s.shop?['攤位','Stall']:['月份','Month'],i,names.map((_,j)=>[j,name(s,j)]))+
      u.range('bar',barLabel(s),n,s.shop?1:0,s.shop?12:60)+
      (s.shop?u.range('line',lineLabel(s),p,200,400,10):
        (s.limited?'<div class="dual82-warning">'+u.t('持證人數已減至總人數。','Pass holders reduced to the new total.')+'</div>':'')+
        (n?u.range('line',lineLabel(s),+p.toFixed(1),0,100,.1)+controls(u.button('increment',['−1 人','−1 holder'],-1)+u.button('increment',['+1 人','+1 holder'],1)):'')+
        '<strong>'+u.t('持證人數 ','Pass holders ')+s.values[i]+' · '+reading(s,i,u)+'</strong>');
  }
  function render(s,u){
    const {t,visible}=u, edit=visible('edit-inputs'),read=visible('axes')&&!s.shop;
    const toggle=(k,zh,en)=>u.button('reveal',[zh,en],k,visible(k));
    const legends=[['bar',barLabel(s)],['line',lineLabel(s)]];
    const legend=controls(legends.map(([id,l])=>u.button('readSeries',l,id,s.readSeries===id)).join(''));
    let tools='',below='';
    if(s.shop){
      tools+=controls(u.button('pin',['移動夾 1','Move pin 1'],0,s.pin===0)+u.button('pin',['移動夾 2','Move pin 2'],1,s.pin===1))+
        controls(u.button('scale',s.scale?['收入軸 0–400','Income 0–400']:['收入軸斷開 200–400','Break axis · 200–400'],undefined,s.scale))+
        controls(toggle('pair','比較','Compare')+toggle('counter','找反例','Find a counterexample'));
      if(visible('pair'))tools+=result(pairs(s,u,s.pins));
      if(visible('counter'))tools+=counterexample(s,u,visible('pair'));
    }else{
      tools+=controls(u.button('split',s.split?['合圖','Combine']:['分圖','Separate'],undefined,!!s.split)+
        u.button('scale',s.scale?['左軸至 60','Left to 60']:['左軸至 120','Left to 120'],undefined,s.scale))+
        controls(toggle('axes','試讀兩軸','Read axes')+toggle('derived-count','持證人數','Pass holders')+
        toggle('extremes','最高與最低','Highs and lows')+toggle('total','合計','Total visits'));
      if(read){
        tools+=u.select('readSeries',['試讀記號','Read symbol'],s.readSeries,legends);
        below+=result('<div data-axis-feedback>'+feedback(s,u,edit)+'</div><small>'+t('左軸讀柱，右軸讀折線。','Read bars on the left and the line on the right.')+'</small>');
      }
      if(visible('derived-count'))tools+=derived(s,u);
      if(visible('extremes'))tools+=extremes(s,u);
      if(visible('total'))tools+=totals(s,u);
    }
    tools+=controls(toggle('edit-inputs','編輯數據','Edit data')+toggle('table','資料表','Data table'));
    if(edit){
      // Conceal numerical readouts without switching a live chart out of edit mode.
      tools+='<div data-lab-result class="dual82-editor">'+editor(s,u)+'</div>';

      if(read)below+='<small>'+t('編輯時點按縱軸試讀，拖動記號改值。','While editing, tap an axis to read and drag a mark to edit.')+'</small>';
    }
    if(visible('table'))below+=result('<table class="upper-table"><thead><tr><th>'+t(s.shop?'攤位':'月',s.shop?'Stall':'Month')+'</th><th>'+u.text(barLabel(s))+'</th><th>'+u.text(lineLabel(s))+'</th></tr></thead><tbody>'+
      s.bars.map((b,i)=>'<tr><th>'+u.text(name(s,i))+'</th><td>'+b+'</td><td>'+reading(s,i,u)+'</td></tr>').join('')+'</tbody></table>');
    const title=s.shop?t('兩個攤位中，賣得更多的收入一定較高嗎？','Does selling more always mean higher income?'):
      t('同一高度，兩邊的讀數有何不同？','At the same height, how do the two scales differ?');
    const hint=edit?t('拖方塊改柱高，拖圓點改折線。重疊時先選圖例。','Drag a square or dot. Select its legend first if marks overlap.'):
      s.shop?t('拖下方兩個夾，或選夾後點攤位。','Drag the two pins below or choose a pin and tap a stall.'):
        t('拖月份框換月。↔ 分合兩圖，↕ 改左軸刻度。','Drag the month frame. ↔ separates plots and ↕ changes the left scale.');
    return '<div class="dual82" data-classroom-activity="'+(s.shop?'stalls':'visits')+'"><div class="dual82-stage">'+legend+chart(s,u,edit,read)+
      (!s.shop&&!edit?'<div class="dual82-month">'+u.select('idx',['月份','Month'],s.idx,months.map((_,j)=>[j,name(s,j)]))+'</div>':'')+
      '<div class="dual82-note">'+hint+'</div>'+below+'</div><div class="dual82-tools"><p>'+title+'</p>'+tools+'</div></div>';
  }
  section.modules=[false,true].map(shop=>({
    title:shop?['比較兩個攤位','Compare stalls']:['雙軸讀圖與人數','Visitors and percentages'],
    initial:()=>initial(shop), reset:()=>initial(shop), act,move,render,fromDragStart:true,
    resultKeys:['axes','pair','counter','extremes','derived-count','total','table'],
    presentationActions:['readSeries','readAxis','idx','pin','mark'],
    restore:s=>s,
    dropAt(key,[x,y],s){
      if(x<0||y<0||x>606||y>396)return false;
      if(key.startsWith('pin'))return x>=60&&x<=540&&atX(x)!==s.pins[1-key.at(-1)];
      return true;
    }
  }));
  const api={section,act,initial,move,geometry,rate,compareAll};
  root.S1Dual82=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);
