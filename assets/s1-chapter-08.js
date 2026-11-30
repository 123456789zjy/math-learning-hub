(function (root) {
  'use strict';
  const N=root.SchoolNumbers||(typeof require==='function'&&require('./shared/number-engine'));
  const M=root.MathRenderer||(typeof require==='function'&&require('./shared/math-renderer'));
  const teal='#137f79', blue='#376b9e', amber='#975622', ink='#17293a', muted='#5e7183', grid='#d4dfe7';
  const palette=[teal,blue,amber,'#765394'];
  const categories=['A','B','C','D','E','F'];
  const periods=[['一月','Jan'],['二月','Feb'],['三月','Mar'],['四月','Apr'],['五月','May'],['六月','Jun']];
  const labels={
    frequency:['頻數','Frequency'], selected:['觀察資料','Select a datum'], change:['改動所選資料','Change selected datum'],
    total:['總數','Total'], bar:['柱形圖','Bar chart'], line:['折線圖','Broken-line graph'],
    pie:['圓形圖','Pie chart'], unknown:['未分類','Unclassified'], stem:['莖','Stem'],
    leaf:['葉','Leaf'], column:['項目','Category'], time:['月份','Month']
  };
  const sum=values=>values.reduce((a,b)=>a+b,0);
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
  const round=(v,min,max)=>clamp(Math.round(Number(v)||0),min,max);
  const short=n=>String(Number(n.toFixed(2)));
  const oneDecimal=n=>(n/10).toFixed(1);
  const replace=(data,idx,value)=>data.map((n,i)=>i===idx?value:n);
  const indexed=(data,prefix='')=>data.map((value,index)=>[prefix+index,value]);
  const table=(head,rows,u)=>'<table class="upper-table"><thead><tr>'+head.map(x=>'<th scope="col">'+u.escape(u.text(x))+'</th>').join('')+
    '</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(x=>'<td>'+u.escape(u.text(x))+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
  const caption=(pair,u)=>'<p class="caption">'+u.escape(u.text(pair))+'</p>';
  function print(x,y,s,u,extra=''){
    const numeric=typeof s==='number'||(typeof s==='string'&&/^[0-9][0-9. %–−°]*$/.test(s));
    return '<text x="'+x+'" y="'+y+'" fill="'+ink+'" font-size="17"'+(numeric?' class="math-label"':'')+
      ' '+extra+'>'+u.escape(u.text(s))+'</text>';
  }
  const legend=(x,y,label,color,symbol,u)=>'<text x="'+x+'" y="'+y+'" fill="'+color+'" font-size="16" font-weight="600">'+symbol+' '+u.escape(u.text(label))+'</text>';
  const center='text-anchor="middle"';
  const end='text-anchor="end"';
  const left=74,right=564,top=68,bottom=278;
  const chartY=(value,max)=>bottom-(bottom-top)*value/max;
  const chartValue=(y,max)=>round((bottom-y)*max/(bottom-top),0,max);

  function chartCoordinates(values,upper){
    return values.map((value,i)=>({value,x:left+(right-left)*(i+.5)/values.length,y:chartY(value,upper)}));
  }
  function chart(u,{
    bars=null,line=null,barMax=40,lineMax=40,ticks=4,ticksRight=ticks,names,
    leftName=labels.frequency,rightName=null,index=-1,drag=false,chartName,captionText,axisReading=null
  }){
    const split=Boolean(bars&&line&&rightName);
    const leftMax=bars?barMax:lineMax;
    const shownLegend=(name,color,symbol)=>legend(74,34,name,color,symbol,u);
    let svg=bars?shownLegend(leftName,teal,'■'):shownLegend(leftName,blue,'●');
    if(split)svg+=legend(565,34,rightName,blue,'●',u).replace('<text ','<text text-anchor="end" ');
    for(let i=0;i<=ticks;i++){
      const value=leftMax*i/ticks,y=chartY(value,leftMax);
      svg+='<path d="M'+left+' '+y+' H'+right+'" stroke="'+grid+'"/>'+print(left-12,y+6,value,u,end);
    }
    if(split)for(let i=0;i<=ticksRight;i++){
      const value=lineMax*i/ticksRight,y=chartY(value,lineMax);
      svg+=print(right+11,y+6,value,u,'');
    }
    svg+='<path d="M'+left+' '+top+' V'+bottom+' H'+right+(split?' V'+top:'')+'" fill="none" stroke="'+muted+'" stroke-width="2"/>';
    const points=chartCoordinates(bars||line,leftMax);
    const barWidth=(right-left)/names.length*.48;
    if(index>=0&&points[index]){
      const x=points[index].x, width=(right-left)/names.length;
      svg+='<rect x="'+(x-width/2+1)+'" y="'+top+'" width="'+(width-2)+'" height="'+(bottom-top)+'" fill="#e9f3f8"/>';
    }
    function pointHandle(p,i,key,color){
      return '<circle '+(drag?'data-lab-point="'+key+i+'" style="touch-action:none;cursor:ns-resize" ':'')+
        'cx="'+p.x+'" cy="'+p.y+'" r="'+(drag?10:5)+'" fill="white" stroke="'+color+'" stroke-width="3"/>';
    }
    if(bars)svg+=points.map((p,i)=>'<rect '+(drag?'data-lab-point="bar'+i+'" style="touch-action:none;cursor:ns-resize" ':'')+
      'x="'+(p.x-barWidth/2)+'" y="'+p.y+'" width="'+barWidth+'" height="'+(bottom-p.y)+
      '" fill="#8ac6c1" stroke="'+teal+'" stroke-width="2"/>'+(drag?pointHandle(p,i,'bar',teal):'')).join('');
    if(line){
      const series=chartCoordinates(line,lineMax);
      // A missing rate splits the line at that month.
      let connected=false;
      const path=series.map((p,i)=>{
        if(line[i]===null){connected=false;return '';}
        const command=connected?'L':'M';
        connected=true;
        return command+p.x+' '+p.y;
      }).join(' ');
      svg+='<path d="'+path+'" fill="none" stroke="'+blue+'" stroke-width="3"/>'+
        series.map((p,i)=>line[i]===null?'':pointHandle(p,i,'line',blue)).join('');
    }
    if(axisReading){
      const {leftAxis,selected,level}=axisReading;
      if(selected && level!==null){
        const y=chartY(level,1),start=points[index].x,edge=leftAxis?left:right;
        svg+='<path data-axis-trace d="M'+start+' '+y+'H'+edge+'" fill="none" stroke="'+ink+'" stroke-width="2.5" stroke-dasharray="6 4" pointer-events="none"/>';
      }
      [left,right].forEach((x,i)=>{
        const key=i?'right':'left';
        svg+='<rect data-lab-action="readAxis" data-value="'+key+'" role="button" tabindex="0" aria-label="'+
          u.escape(i?u.t('選右軸','Select right axis'):u.t('選左軸','Select left axis'))+
          '" x="'+(i?x-6:x-46)+'" y="'+top+'" width="52" height="'+(bottom-top)+'" fill="transparent" style="cursor:pointer"/>';
      });
    }
    svg+=points.map((p,i)=>print(p.x,bottom+33,names[i],u,center)).join('');
    const graphic=u.svg(svg,u.text(chartName),640,337);
    const figure=drag?'<div class="upper-classroom-chart'+(split?' chart-dual-axis':'')+'">'+graphic+'</div>':graphic;
    return captionText?figure+caption(captionText,u):figure;
  }
  const selectLesson=(u,labels,index)=>u.select('idx',['所選項目','Selected category'],index,labels.map((label,i)=>[i,label]));
  const datasetControls=(u,s,names,max,key='value')=>selectLesson(u,names,s.idx)+
    u.range(key,['調整數值','Edit the value'],s.data[s.idx],0,max);
  const changeData=(s,key,value,max)=>{
    if(key==='idx')return {...s,idx:round(value,0,s.data.length-1)};
    return key==='value'?{...s,data:replace(s.data,s.idx,round(value,0,max))}:s;
  };
  function dataChart(type){
    const isBar=type==='bar',max=40,names=isBar?categories.slice(0,5):periods.slice(0,5);
    return {
      title:labels[type],initial:()=>({data:[12,31,24,36,18],idx:2}),
      act:(s,key,v)=>changeData(s,key,v,max),
      move(s,key,[,y]){
        const i=Number(key.slice(isBar?3:4));
        if(!key.startsWith(type)||!Number.isInteger(i)||i>=s.data.length||i<0)return s;
        return {...s,idx:i,data:replace(s.data,i,chartValue(y,max))};
      },
      render(s,u){
        const highs=Math.max(...s.data),lows=Math.min(...s.data), total=sum(s.data);
        return chart(u,{[isBar?'bars':'line']:s.data,names,index:s.idx,drag:true,chartName:labels[type]})+
          '<div class="controls">'+u.reveal('summary',['揭示數據摘要','Reveal summary'],['隱藏數據摘要','Hide summary'])+'</div>'+
          (u.visible('summary')?u.math(u.escape(u.t('最高','Maximum'))+' = '+highs+'　'+u.escape(u.t('最低','Minimum'))+' = '+lows+
            (isBar?'　'+u.escape(u.t('總數','Total'))+' = '+total:'')):'')+
          datasetControls(u,s,names,max)+table([[isBar?'項目':'月份',isBar?'Category':'Month'],labels.frequency],
            names.map((label,i)=>[label,s.data[i]]),u)+
          caption(isBar?['拖動柱頂，留意柱形從 0 起算。','Drag a bar top. The bars start from zero.']:
            ['拖動點，描述哪段時間上升或下跌。預測仍然有不確定性。','Drag a point. Describe rises and falls in the observed values. A prediction is still uncertain.'],u);
      }
    };
  }
  function sectors(values){
    const total=sum(values);
    let cumulative=0;
    return values.map(value=>{
      const start=total?360*cumulative/total:0;
      cumulative+=value;
      const end=total?360*cumulative/total:0;
      return {start,end,angle:end-start,value};
    });
  }
  function reallocate(data,index,prefix){
    if(index<0||index>=data.length-1)return data;
    const before=sum(data.slice(0,index)), both=data[index]+data[index+1];
    const first=clamp(Math.round(prefix-before),0,both);
    return replace(replace(data,index,first),index+1,both-first);
  }
  const rad=angle=>(angle-90)*Math.PI/180;
  const piePoint=(angle,r=104)=>[201+r*Math.cos(rad(angle)),158+r*Math.sin(rad(angle))];
  function pieBody(u,data,locked,focus=-1){
    const arcs=sectors(data),whole=sum(data);
    let body='<circle cx="201" cy="158" r="104" fill="#e9eff3" stroke="'+grid+'"/>';
    for(const [i,arc] of arcs.entries()){
      const style=' fill="'+palette[i]+'" stroke="'+(focus===i?ink:'white')+'" stroke-width="'+(focus===i?4:2)+'"'+
        (focus===i?' data-pie-focus="'+categories[i]+'"':'');
      if(arc.angle>=360-1e-10)body+='<circle cx="201" cy="158" r="104"'+style+'/>';
      else if(arc.angle>0){
        const a=piePoint(arc.start),b=piePoint(arc.end);
        body+='<path d="M201 158 L'+a.join(' ')+' A104 104 0 '+(arc.angle>180?1:0)+' 1 '+b.join(' ')+' Z"'+style+'/>';
      }
      body+=legend(358,62+i*52,categories[i],palette[i],'■',u);
      if(locked&&i<data.length-1&&whole){
        const [x,y]=piePoint(arc.end,117);
        body+='<circle data-lab-point="division'+i+'" style="touch-action:none;cursor:grab" cx="'+x+'" cy="'+y+'" r="12" fill="white" stroke="'+palette[i]+'" stroke-width="3"/>';
      }
    }
    return body;
  }
  const pie={
    title:labels.pie, initial:()=>({data:[9,16,25,10],idx:1,locked:false}),
    act(s,key,v){
      if(key==='lock')return {...s,locked:!s.locked};
      if(key==='boundary'&&s.locked)return {...s,data:reallocate(s.data,Math.min(s.idx,2),Number(v))};
      return changeData(s,key,v,60);
    },
    move(s,key,[x,y]){
      if(!s.locked||!key.startsWith('division'))return s;
      const index=Number(key.slice(8)),total=sum(s.data);
      if(!total||!Number.isInteger(index)||index<0||index>=3)return s;
      const current=sum(s.data.slice(0,index+1));
      let intended=((Math.atan2(y-158,x-201)*180/Math.PI+450)%360)*total/360;
      if(intended-current>total/2)intended-=total;
      if(current-intended>total/2)intended+=total;
      return {...s,idx:index,data:reallocate(s.data,index,intended)};
    },
    render(s,u){
      const total=sum(s.data),index=Math.min(s.idx,2);
      const controls=s.locked?selectLesson(u,['A / B','B / C','C / D'],index)+
        u.range('boundary',['從起點數到所選分界的頻數','Cumulative count to selected boundary'],
          sum(s.data.slice(0,index+1)),sum(s.data.slice(0,index)),sum(s.data.slice(0,index+2))):datasetControls(u,s,categories.slice(0,4),60);
      const selected=s.locked?index:s.idx, reading=sectors(s.data)[selected];
      const focus=u.visible('focus'),shares=u.visible('shares'),rule=u.visible('rule');
      const figure=u.svg(pieBody(u,s.data,s.locked,focus?selected:-1),u.text(labels.pie),640,315);
      const measurements=(shares&&total?'<div data-pie-reading>'+u.math(categories[selected]+' · '+short(reading.value/total*100)+'% · '+short(reading.angle)+'°')+'</div>':'')+
        (rule&&total?'<div data-pie-rule>'+u.math(M.fraction(reading.value,total)+' × 360° = '+short(reading.angle)+'°')+
          caption(['一整圈的圓心角總和是 360°。','The central angles of the full circle add up to 360° from one complete turn.'],u)+'</div>':'')+
        ((shares||rule)&&!total?caption(['頻數全為 0，無法求出所佔百分率或圓心角。','A total of zero gives no percentage or central angle.'],u):'');
      return '<div class="upper-model-grid"><div>'+figure+measurements+'</div><div><div class="controls">'+
        u.reveal('focus',['標記所選扇形','Mark the selected sector'],['取消標記','Clear the sector mark'])+
        u.reveal('shares',['量度所選扇形','Measure the selected sector'],['隱藏量度','Hide the measurements'])+
        u.reveal('rule',['揭示換算關係','Reveal the conversion rule'],['隱藏換算關係','Hide the conversion rule'])+
        u.button('lock',['固定總頻數','Lock total frequency'],undefined,s.locked)+'</div>'+
        controls+table([labels.column,labels.frequency],s.data.map((value,i)=>[categories[i],value]),u)+
        caption(s.locked?['拖動分界線，只重新分配相鄰兩項。','Drag a boundary to redistribute only its two neighboring sectors.']:
          ['改動其中一項頻數。哪幾個扇形的大小會改變？','Change one frequency. Which sectors will change size?'],u)+'</div></div>';
    }
  };

  const dualNames=periods.slice(0,5);
  const attendance=['到訪人數','Visitors'];
  const rateLabel=['用通行證比例（%）','Pass rate (%)'];
  const dual={
    title:['雙縱軸組合圖','Combined chart with two vertical axes'],
    initial:()=>({bars:[28,48,33,55,40],passes:[7,24,25,14,20],idx:1,readSeries:'line',readAxis:null}),
    act(s,key,v){
      if(key==='idx')return {...s,idx:round(v,0,4)};
      if(key==='readSeries')return {...s,readSeries:v,readAxis:null};
      if(key==='readAxis')return {...s,readAxis:v};
      const n=s.bars[s.idx];
      if(key==='bar'){
        const visitors=round(v,0,60);
        return {...s,bars:replace(s.bars,s.idx,visitors),passes:replace(s.passes,s.idx,Math.min(s.passes[s.idx],visitors))};
      }
      if(key==='line' && n>0)return {...s,passes:replace(s.passes,s.idx,round(n*v/100,0,n))};
      return s;
    },
    move(s,key,[,y]){
      const kind=key.startsWith('bar')?'bar':key.startsWith('line')?'line':'';
      const idx=Number(key.slice(kind.length));
      if(!kind||!Number.isInteger(idx)||idx<0||idx>4)return s;
      return this.act({...s,idx},kind,chartValue(y,kind==='bar'?60:100));
    },
    render(s,u){
      const rates=s.bars.map((n,i)=>n?100*s.passes[i]/n:null);
      const unavailable=u.t('不適用','Not applicable');
      const reading=i=>{
        if(rates[i]===null)return unavailable;
        const approximate=s.passes[i]*1000%s.bars[i]!==0;
        return (approximate?'≈ ':'')+Number(rates[i].toFixed(1))+'%';
      };
      const n=s.bars[s.idx],k=s.passes[s.idx],p=rates[s.idx];
      const calculation=n?(k*1000%n===0?n+' × '+reading(s.idx)+' = '+k:
        k+' ÷ '+n+' × 100% '+reading(s.idx)) : u.t('沒有到訪者，通行證比例不適用。','There are no visitors, so the pass rate is undefined.');
      const line=s.readSeries==='line',leftAxis=s.readAxis==='left';
      const level=line?(p===null?null:p/100):n/60;
      const axisReading=u.visible('axes')?{leftAxis,selected:s.readAxis,level}:null;
      const scaleValue=value=>Math.abs(Math.round(value)-value)<1e-10?String(Math.round(value)):
        (Math.abs(value-Number(value.toFixed(2)))<1e-10?'':'≈ ')+Number(value.toFixed(2));
      const scaleLabel=(left,fraction)=>scaleValue(fraction*(left?60:100))+(left?u.t(' 人',' visitors'):'%');
      let feedback='';
      if(axisReading && level===null)feedback=u.t('這期沒有到訪者，折線沒有資料點。','There are no visitors this month and no pass-rate point to read.');
      else if(axisReading && s.readAxis){
        const chosen=scaleLabel(leftAxis,level);
        feedback=leftAxis===!line?u.t('所選軸的單位正確。','The selected axis has the correct unit.')+' '+chosen:
          u.t('這是同一高度在另一縱軸的刻度。','This reads the same height on the other scale.')+' '+chosen+' · '+
          u.t('題目所求','Requested reading')+' '+scaleLabel(!line,level);
      }
      return chart(u,{bars:s.bars,line:rates,barMax:60,lineMax:100,ticks:3,ticksRight:4,names:dualNames,
        index:s.idx,drag:true,leftName:attendance,rightName:rateLabel,chartName:this.title,axisReading})+
        '<div class="controls">'+u.reveal('derived-count',['揭示通行證人數','Reveal pass-holder count'],['隱藏通行證人數','Hide pass-holder count'])+'</div>'+
        (u.visible('derived-count')?u.math(calculation):'')+
        selectLesson(u,dualNames,s.idx)+
        u.range('bar',['左軸到訪人數','Left axis: visitors'],n,0,60)+
        (p===null?'<p>'+u.escape(unavailable)+'</p>':u.range('line',['調整右軸比例（吸附至整數人數）','Adjust right-axis rate (snaps to a whole visitor)'],Number(p.toFixed(1)),0,100,0.1))+
        table([labels.time,attendance,rateLabel],dualNames.map((name,i)=>[name,s.bars[i],reading(i)]),u)+
        u.reveal('axes',['試讀兩條縱軸','Try reading the two axes'],['收起讀軸活動','Hide axis reading'])+
        (axisReading?u.select('readSeries',['要讀哪組數據？','Which data series?'],s.readSeries,[['bar',attendance],['line',rateLabel]])+
          '<p>'+u.t('點選圖中的左軸或右軸。','Select the left or right axis on the chart.')+'</p>'+
          (feedback?'<p data-axis-feedback role="status">'+u.escape(feedback)+'</p>':'')+
          caption(['同樣高度可以代表不同數值。','Equal heights can represent different readings.'],u):
          caption(['比較兩條縱軸的刻度。','Compare the scales on the two vertical axes.'],u));
    }
  };

  const contexts=[
    {title:['巴士的乘客人數','Number of passengers on a bus'],sample:'29',type:'discrete',why:['每名乘客是可數的一人。','People are counted one at a time.']},
    {title:['量至最接近 1 cm 的高度','Height measured to the nearest centimetre'],sample:'178 cm',type:'continuous',why:['實際高度可以在兩個整數之間。','The actual height can lie between two recorded whole numbers.']},
    {title:['每次以 $0.50 加值的金額','Top-up values in fixed $0.50 increments'],sample:'$3.50',type:'discrete',why:['只能選到固定間隔的金額。','Only separated, fixed increments are allowed.']},
    {title:['跑步完成時間','Finishing time of a race'],sample:'42.31 s',type:'continuous',why:['完成時間是量度值。','Elapsed time is measured.']},
    {title:['一盒內的鉛筆數目','Number of pencils in a case'],sample:'8',type:'discrete',why:['以整枝鉛筆計數。','Record a count of whole pencils.']},
    {title:['溫度計顯示的溫度','Temperature on a thermometer'],sample:'16.0 °C',type:'continuous',why:['所量度的溫度可在刻度之間。','The measured temperature may lie between display ticks.']},
    {title:['一場賽事的入球個數','Number of goals scored in a game'],sample:'3',type:'discrete',why:['入球只有個數。','A goal count takes separated values.']},
    {title:['水果質量（記錄至最接近克）','Mass of a fruit to the nearest gram'],sample:'263 g',type:'continuous',why:['質量可在兩個記錄值之間。','Mass can fall between the recorded values.']}
  ];
  const typeNames={discrete:['離散數據','Discrete data'],continuous:['連續數據','Continuous data']};
  const types=Object.entries(typeNames);
  function sortingTarget(key,[x,y]){
    return key.startsWith('case')&&y>=103&&y<=263&&x>=41&&x<=599&&Math.abs(x-320)>=11?(x<320?'discrete':'continuous'):null;
  }
  function classify(s,key,value){
    const i=round(key,0,contexts.length-1);
    if(!Object.hasOwn(typeNames,value))return s;
    return {...s,current:i,placed:{...s.placed,[i]:value}};
  }
  const sorting={
    title:['按量度或計數的本質分類','Classify by the underlying measurement or count'],
    initial:()=>({current:0,placed:{}}),
    act(s,key,v){
      if(key==='item')return {...s,current:round(v,0,contexts.length-1)};
      return key==='place'?classify(s,s.current,v):s;
    },
    dropAt:(key,point)=>Boolean(sortingTarget(key,point)),
    move(s,key,point){
      const type=sortingTarget(key,point);
      return type?classify(s,Number(key.slice(4)),type):s;
    },
    render(s,u){
      const cards=contexts.map((_,i)=>{
        const type=s.placed[i],still=Object.keys(s.placed).filter(key=>Number(key)<i&&s.placed[key]===type).length;
        const pos=type?[(type==='discrete'?84:365)+(still%4)*55,172+Math.floor(still/4)*44]:[63+i*73,52];
        const [x,y]=pos;
        return '<g data-lab-point="case'+i+'" style="touch-action:none;cursor:grab"><circle cx="'+x+'" cy="'+y+
          '" r="19" stroke="'+(s.current===i?blue:muted)+'" stroke-width="2" fill="white"/>'+
          print(x,y+6,i+1,u,center)+'</g>';
      }).join('');
      const labels=types.map(([key,title],i)=>'<rect x="'+(40+i*290)+'" y="106" width="272" height="150" rx="10" fill="'+
        (key==='discrete'?'#e9f4f3':'#e9f0f9')+'" stroke="'+muted+'" stroke-dasharray="5 5"/>'+
        print(176+i*290,136,title,u,center)).join('');
      const current=contexts[s.current],chosen=s.placed[s.current];
      return u.svg(labels+cards,u.text(this.title),640,275)+
        u.select('item',['觀察卡','Observation card'],s.current,contexts.map((item,i)=>[i,
          ['卡 '+(i+1)+' · '+item.title[0],'Card '+(i+1)+' · '+item.title[1]]]))+
        '<p>'+u.escape(u.text(current.title))+' · '+u.escape(current.sample)+'</p>'+
        '<div class="controls">'+types.map(([key,title])=>u.button('place',title,key,chosen===key)).join('')+'</div>'+
        caption(['將編號卡拖到分類區，或選卡後按分類按鈕。','Drag the numbered card into a category, or select it and press a category button.'],u)+
        u.reveal('classification',['核對所選資料','Check the selected datum'],['隱藏分類理由','Hide the classification'])+
        (u.visible('classification')?'<div data-classification-result>'+
          caption(typeNames[current.type],u)+caption(current.why,u)+'</div>':'')+
        table([['卡','Card'],['資料','Datum'],['已選分類','Your classification']],
          contexts.map((item,i)=>[i+1,item.title,typeNames[s.placed[i]]||labels.unknown]),u);
    }
  };

  function frequency(data,width=1,start=0,count=10){
    if(!Number.isInteger(width)||width<1||!Number.isInteger(start)||!Number.isInteger(count)||count<1)return null;
    const rows=Array.from({length:count},(_,i)=>({lo:start+i*width,hi:start+(i+1)*width-1,count:0}));
    for(const value of data){
      if(!Number.isInteger(value)||value<start||value>=start+width*count)return null;
      rows[Math.floor((value-start)/width)].count++;
    }
    return rows;
  }
  function tallyTable(u,rows,label){
    const tally=n=>{
      const whole=Math.floor(n/5),remainder=n%5,width=24*whole+5*remainder+3;
      const stroke=Array.from({length:whole},(_,i)=>'<path transform="translate('+24*i+' 0)" d="M3 3v14 M8 3v14 M13 3v14 M18 3v14 M1 14 L20 6"/>').join('');
      const last=Array.from({length:remainder},(_,i)=>'<path d="M'+(24*whole+3+5*i)+' 3v14"/>').join('');
      return n?'<svg width="'+width+'" height="20" viewBox="0 0 '+width+' 20" aria-hidden="true" fill="none" stroke="'+ink+'" stroke-width="1.5">'+stroke+last+'</svg>':'';
    };
    return '<table class="upper-table"><thead><tr>'+[label,['點算','Tally'],labels.frequency].map(x=>'<th scope="col">'+u.escape(u.text(x))+'</th>').join('')+
      '</tr></thead><tbody>'+rows.map(([name,n])=>'<tr><td>'+u.escape(name)+'</td><td>'+tally(n)+'</td><td>'+n+'</td></tr>').join('')+'</tbody></table>';
  }
  function frequencyLab(grouped){
    const data=grouped?[18,31,46,53,62,45,62,19,24,87]:[2,4,1,3,0,6,4,2,4,5];
    const initial=()=>({data:[...data],width:grouped?20:1,idx:0,done:{},message:''});
    const count=s=>grouped?Math.ceil(100/s.width):10;
    const bucket=(s,index)=>Math.floor(s.data[index]/s.width);
    const name=(s,i)=>{
      const start=i*s.width;
      return grouped?oneDecimal(start)+'–'+oneDecimal(Math.min(99,start+s.width-1)):String(i);
    };
    function destinationAt(s,key,[x,y]){
      if(!key.startsWith('v')||x<35||x>=605||y<108||y>225)return null;
      const idx=Number(key.slice(1));
      return Number.isInteger(idx)&&idx>=0&&idx<s.data.length?
        [idx,Math.floor((x-35)/(570/count(s)))]:null;
    }
    function place(s,idx,destination){
      if(destination<0||destination>=count(s))return s;
      const valid=bucket(s,idx)===destination;
      return {...s,idx,message:valid?'good':'retry',done:valid?{...s.done,[idx]:true}:s.done};
    }
    return {
      title:grouped?['分組頻數','Grouped frequency']:['不分組頻數','Ungrouped frequency'],
      initial,
      act(s,k,v){
        if(k==='idx')return {...s,idx:round(v,0,s.data.length-1),message:''};
        if(k==='value'){
          const done={...s.done};
          delete done[s.idx];
          return {...s,data:replace(s.data,s.idx,round(Number(v)*(grouped?10:1),0,grouped?99:9)),done,message:''};
        }
        if(k==='width'&&grouped&&[10,20,25,50].includes(Number(v)))return {...s,width:Number(v),done:{},message:''};
        if(k==='destination'&&v!=='')return place(s,s.idx,Number(v));
        return s;
      },
      dropAt(key,point,s){
        const target=destinationAt(s,key,point);
        return Boolean(target&&bucket(s,target[0])===target[1]);
      },
      move(s,key,point){
        const target=destinationAt(s,key,point);
        return target?place(s,...target):s;
      },
      render(s,u){
        const cols=count(s),w=570/cols,counts=frequency(u.visible('complete')?s.data:s.data.filter((_,i)=>s.done[i]),s.width,0,cols);
        const bars=counts.map((row,i)=>{
          const x=35+i*w;
          return '<rect x="'+x+'" y="110" width="'+w+'" height="105" fill="#e8f3f4" stroke="'+muted+'"/>'+
            print(x+w/2,163,row.count,u,center)+print(x+w/2,205,name(s,i),u,center+' style="font-size:14px"');
        }).join('');
        const chips=s.data.map((n,i)=>{
          const x=63+i*56;
          return '<g data-lab-point="v'+i+'" style="touch-action:none;cursor:grab"><rect x="'+(x-23)+
            '" y="37" width="46" height="38" rx="7" fill="'+(s.done[i]?'#e0f2ed':'white')+'" stroke="'+(s.idx===i?blue:muted)+'" stroke-width="2"/>'+
            print(x,62,grouped?oneDecimal(n):n,u,center)+'</g>';
        }).join('');
        return u.svg(bars+chips,u.text(this.title),640,228)+
          u.select('idx',labels.selected,s.idx,s.data.map((value,i)=>[i,(i+1)+'. '+(grouped?oneDecimal(value):value)]))+
          u.range('value',labels.change,s.data[s.idx]/(grouped?10:1),0,grouped?9.9:9,grouped?.1:1)+
          (grouped?u.select('width',['分組間距','Class width'],s.width,[10,20,25,50].map(value=>[value,oneDecimal(value)])):'')+
          u.select('destination',['將所選資料放入組別','Place selected datum in a row'],'',
            [['',['選擇組別','Choose row']],...counts.map((_,i)=>[i,name(s,i)])])+
          u.reveal('complete',['揭示完整分布','Reveal complete distribution'],['隱藏完整分布','Hide complete distribution'])+
          (s.message?caption(s.message==='good'?['已記入一次。','Counted once.']:['核對此數值與組別的上、下限。','Check the datum against the lower and upper limits of that row.'],u):'')+
          tallyTable(u,counts.map((d,i)=>[name(s,i),d.count]),[grouped?'組別':'資料',grouped?'Class interval':'Value'])+
          u.math(u.escape(u.t('表內頻數總和','Frequency total'))+' = '+sum(counts.map(row=>row.count))+' / '+s.data.length);
      }
    };
  }

  function stemRows(a,b=[]){
    const all=a.concat(b);
    if(!all.length||all.some(n=>!Number.isInteger(n)||n<0))return [];
    const min=Math.floor(Math.min(...all)/10),max=Math.floor(Math.max(...all)/10);
    const leaves=(data,stem)=>data.filter(value=>Math.floor(value/10)===stem).map(value=>value%10);
    return Array.from({length:max-min+1},(_,i)=>{
      const stem=min+i;
      return {stem,left:leaves(a,stem).sort((x,y)=>y-x),right:leaves(b,stem).sort((x,y)=>x-y)};
    });
  }
  const reconstruct=(rows,side)=>rows.flatMap(row=>row[side].map(leaf=>row.stem*10+leaf));
  function stemLab(two){
    const a=[28,32,35,47,24,32],b=[30,26,39,42,38,37];
    const getRows=s=>stemRows(s.a,two?s.b:[]);
    function stemAt(s,key,[x,y]){
      if(!/^[ab]\d$/.test(key)||y<110||x<(two?212:307)||x>(two?429:490))return null;
      return getRows(s)[Math.floor((y-110)/33)]?.stem??null;
    }
    function place(s,id,destination){
      const side=id[0],i=Number(id.slice(1)),exists=s[side]?.[i];
      if(!Number.isInteger(exists))return s;
      const correct=Math.floor(exists/10)===destination;
      return {...s,id,message:correct?'good':'retry',done:correct?{...s.done,[id]:true}:s.done};
    }
    return {
      title:two?['背對背莖葉圖','Back-to-back stem-and-leaf diagram']:['莖葉分拆','Split data into stems and leaves'],
      initial:()=>({a:[...a],b:two?[...b]:[],id:'a0',digits:2,done:{},message:''}),
      act(s,key,v){
        if(key==='digits'&&[2,3].includes(Number(v))&&Number(v)!==s.digits){
          const delta=Number(v)===3?100:-100;
          const convert=n=>n+delta;
          return {...s,digits:Number(v),a:s.a.map(convert),b:s.b.map(convert),done:{},message:''};
        }
        if(key==='id'&&/^[ab]\d$/.test(v)&&s[v[0]][Number(v[1])]!==undefined)return {...s,id:v,message:''};
        if(key==='destination'&&v!=='')return place(s,s.id,Number(v));
        if(key==='value'){
          const done={...s.done},side=s.id[0],i=Number(s.id.slice(1));
          delete done[s.id];
          return {...s,[side]:replace(s[side],i,round(v,s.digits===3?100:0,s.digits===3?159:59)),done,message:''};
        }
        return s;
      },
      dropAt(key,point,s){
        const stem=stemAt(s,key,point);
        return stem!==null&&Math.floor(s[key[0]][Number(key.slice(1))]/10)===stem;
      },
      move(s,key,point){
        const stem=stemAt(s,key,point);
        return stem===null?s:place(s,key,stem);
      },
      render(s,u){
        const possible=getRows(s),stems=possible.map(r=>r.stem);
        const selected=s[s.id[0]][Number(s.id.slice(1))];
        const tokens=[...indexed(s.a,'a'),...indexed(s.b,'b')];
        const chips=tokens.map(([id,val],i)=>{
          const x=52+48*i;
          return '<g data-lab-point="'+id+'" style="touch-action:none;cursor:grab"><rect x="'+(x-19)+
            '" y="39" width="38" height="35" rx="6" fill="'+(s.done[id]?'#e0f2ed':'white')+'" stroke="'+(id===s.id?blue:muted)+'" stroke-width="2"/>'+
            print(x,62,(two?id[0].toUpperCase()+' ':'')+val,u,center+' style="font-size:14px"')+'</g>';
        }).join('');
        const filtered=(side)=>u.visible('complete')?s[side]:s[side].filter((_,i)=>s.done[side+i]);
        const rows=stemRows(filtered('a'),filtered('b'));
        const leafText=stems.map((stem,i)=>{
          const data=rows.find(row=>row.stem===stem);
          const lt=data?(two?data.left.join(' '):''):'';
          const rt=data?(two?data.right.join(' '):[...data.left].reverse().join(' ')):'';
          const y=110+i*33;
          return '<rect x="'+(two?210:306)+'" y="'+y+'" width="'+(two?220:187)+'" height="33" fill="'+(i%2?'#edf3f8':'#f7f9fb')+'" stroke="'+grid+'"/>'+
            print(301,y+22,lt,u,end)+print(320,y+22,stem,u,center)+print(339,y+22,rt,u);
        }).join('');
        return u.svg(chips+(two?print(275,99,['甲組','Group A'],u,end):'')+
          print(320,99,labels.stem,u,center)+print(365,99,two?['乙組','Group B']:labels.leaf,u)+leafText,u.text(this.title),640,128+33*stems.length)+
          u.select('id',labels.selected,s.id,tokens.map(([id,n])=>[id,id.toUpperCase()+' · '+n]))+
          u.select('digits',['位數','Number of digits'],s.digits,[[2,['一至兩位數','One or two digits']],[3,['三位數','Three digits']]])+
          u.range('value',labels.change,selected,s.digits===3?100:0,s.digits===3?159:59)+
          u.reveal('place-value',['揭示所選數值的莖和葉','Reveal the selected stem and leaf'],['隱藏所選數值的莖和葉','Hide the selected stem and leaf'])+
          (u.visible('place-value')?u.math(selected+' = '+Math.floor(selected/10)+' × 10 + '+(selected%10)):'')+
          u.select('destination',['將所選資料放入莖','Place selected datum on a stem'],'',
            [['',['選擇莖','Choose a stem']],...stems.map(stem=>[stem,stem])])+
          u.reveal('complete',['揭示完整莖葉圖','Reveal complete diagram'],['隱藏完整莖葉圖','Hide complete diagram'])+
          u.reveal('decode',['還原已放置的數據','Reconstruct plotted data'],['隱藏還原的數據','Hide reconstructed data'])+
          (u.visible('decode')?(two?table([['甲組','Group A'],['乙組','Group B']],[[reconstruct(rows,'left').sort((a,b)=>a-b).join(', '),
            reconstruct(rows,'right').sort((a,b)=>a-b).join(', ')]],u):
            u.math(reconstruct(rows,'left').sort((a,b)=>a-b).join(', ')||'—')):'')+
          u.reveal('key',['顯示圖例','Show the key'],['隱藏圖例','Hide the key'])+
          (u.visible('key')?caption(s.digits===3?['圖例：10 | 3 表示 103。末位為葉，其餘數位作莖。','Key: 10 | 3 means 103. The units digit is the leaf, and the other digits form the stem.']:
            ['圖例：3 | 2 表示 32。相同資料須保留每一個葉。','Key: 3 | 2 means 32. Record a leaf for every observation, including repeats.'],u):'')+
          (s.message?caption(s.message==='good'?['已記入一次。','Counted once.']:
            ['先分開所選資料的個位。','Separate the units digit from the selected datum.'],u):'');
      }
    };
  }

  const int=(random,a,b)=>Math.floor(random()*(b-a+1))+a;
  const pick=(array,random)=>array[int(random,0,array.length-1)];
  const mode=(types,random,level)=>Number.isInteger(level)?types[clamp(level,0,types.length-1)]:pick(types,random);
  const array=(random,size,min,max)=>Array.from({length:size},()=>int(random,min,max));
  const task=(prompt,answer,solution,facts,figure)=>({prompt,answer:String(answer),solution,facts,figure,hint:solution,feedback:solution,
    grade(value){const n=N.parse(String(value).trim().replace(/[°%]$/,''));return Boolean(n&&N.same(n,N.frac(answer)));}});
  function graphTask(random,level){
    const kind=mode(['bar','pie','line'],random,level),values=array(random,5,1,8).map(v=>5*v),i=int(random,0,4);
    if(kind==='bar')return task(['柱形 '+categories[i]+' 的頻數是多少？','What is the frequency of category '+categories[i]+'?'],
      values[i],['由柱頂沿橫向讀到縱軸。','Read across from the top of the selected bar to the vertical scale.'],{kind,values,i},
      u=>chart(u,{bars:values,ticks:8,names:categories.slice(0,5),chartName:labels.bar}));
    if(kind==='pie'){
      const counts=[int(random,2,10),int(random,2,10),int(random,1,4)];
      counts.push(36-sum(counts));
      const j=int(random,0,3);
      return task(['圖中 '+categories[j]+' 有 '+counts[j]+' 項，共 36 項。求其圓心角（°）。',
        'Category '+categories[j]+' has '+counts[j]+' observations out of 36. Find its central angle in degrees.'],
        counts[j]*10,['頻數除以總數後乘以 360°。','Divide the count by the total and multiply by 360°.'],{kind,counts,j},
        u=>u.svg(pieBody(u,counts,false),u.text(labels.pie),640,315));
    }
    const a=int(random,0,3),b=int(random,a+1,4);
    return task(['比較 '+dualNames[a][0]+' 和 '+dualNames[b][0]+'，求兩個讀數相差多少。',
      'Compare '+dualNames[a][1]+' and '+dualNames[b][1]+'. Find the difference between their readings.'],
      Math.abs(values[b]-values[a]),['讀出指定的兩個點，從較大數值減去較小數值。','Read both specified points and subtract the smaller value from the larger.'],{kind,values,a,b},
      u=>chart(u,{line:values,ticks:8,names:dualNames,chartName:labels.line}));
  }
  function dualTask(random,level){
    const kind=mode(['count','rate','pass'],random,level);
    const values=array(random,5,1,6).map(x=>10*x), rates=array(random,5,1,10).map(x=>x*10);
    const i=int(random,0,4),shown=dualNames[i];
    const prompts={
      count:['多少人','visitors were there'],rate:['的通行證百分率是多少','was the pass percentage'],
      pass:['有多少位到訪者使用通行證','visitors used a pass']
    };
    const options={count:values[i],rate:rates[i],pass:values[i]*rates[i]/100};
    return task([shown[0]+prompts[kind][0]+'？',
      kind==='rate'?'What '+prompts[kind][1]+' in '+shown[1]+'?':'How many '+prompts[kind][1]+' in '+shown[1]+'?'],
      options[kind],
      kind==='count'?['由柱頂讀左軸。','Read the top of the bar on the left axis.']:
        kind==='rate'?['由折線上的點讀右軸。','Read the line point on the right axis.']:
          ['左軸人數乘以右軸百分率。','Multiply the visitor count from the left axis by the rate from the right axis.'],
      {kind,values,rates,i},u=>chart(u,{bars:values,line:rates,barMax:60,lineMax:100,ticks:6,ticksRight:10,names:dualNames,
        leftName:attendance,rightName:rateLabel,chartName:dual.title}));
  }
  function sortingTask(random,level){
    const kinds=mode(['general','recorded','why'],random,level);
    const allowed=kinds==='general'?contexts:kinds==='recorded'?contexts.filter((_,i)=>[1,2,3,7].includes(i)):contexts;
    const item=pick(allowed,random),why=kinds==='why';
    const picks=why?[[typeNames[item.type][0]+'，'+item.why[0],typeNames[item.type][1]+': '+item.why[1]],
      [typeNames[item.type][0]+'，由顯示小數位數決定。',typeNames[item.type][1]+': the number of displayed decimal places determines it.'],
      [item.type==='discrete'?'連續數據，因為讀數可改變。':'離散數據，因為讀數已經取近似值。',
        item.type==='discrete'?'Continuous, because the observation can vary.':'Discrete, because the values are rounded.']]:Object.values(typeNames);
    const answer=why?0:item.type==='discrete'?0:1;
    const offset=int(random,0,picks.length-1),options=picks.slice(offset).concat(picks.slice(0,offset));
    const index=(answer-offset+picks.length)%picks.length;
    return {prompt:[item.title[0]+'，例如 '+item.sample+'。'+(why?'哪項說明正確？':'資料屬哪一類？'),
      item.title[1]+', for example '+item.sample+'. '+(why?'Which explanation is correct?':'How should the data be classified?')],
      answer:String(index),options,grade:value=>Array.isArray(value)?
        value.length===2&&value.every((label,i)=>label===options[index][i]):String(value)===String(index)||options[index].includes(value),
      solution:item.why,hint:['想想數據本身的取值。','Think about the possible values of the variable.'],
      feedback:['顯示格式不決定分類。','The display format does not determine the classification.'],facts:{kinds,type:item.type,offset,why}};
  }
  function frequencyTask(random,level){
    const kind=mode(['one','group','threshold'],random,level);
    const d=array(random,12,0,kind==='one'?5:39),width=10;
    const target=int(random,0,kind==='one'?5:3),lo=kind==='one'?target:target*width;
    const hi=kind==='one'?target:kind==='group'?lo+width-1:39;
    const prompt=kind==='one'?['原始數據中，數值 '+lo+' 的頻數是多少？','How often does '+lo+' occur in the raw data?']:
      kind==='group'?['以下資料中，'+lo+' 至 '+hi+' 這組的頻數是多少？','Find the frequency of the class '+lo+'–'+hi+'.']:
        ['以 10 作分組間距。由 '+lo+' 起的組別中，一共有多少個數據？','Using classes of width 10, how many observations are in the classes starting at '+lo+' or above?'];
    return task(prompt,d.filter(n=>n>=lo&&n<=hi).length,
      ['依每個數據的取值逐一點算，包括界線上的值。','Count the observations one at a time, including the stated boundaries.'],
      {kind,d,lo,hi},u=>u.math(d.join('　')));
  }
  function stemTask(random,level){
    const kind=mode(['decode','repeat','compare'],random,level), offset=kind==='decode'?0:int(random,0,1)*100;
    const a=array(random,7,20+offset,49+offset),b=array(random,7,20+offset,49+offset);
    const key=offset?['圖例：12 | 5 表示 125。','Key: 12 | 5 = 125.']:['圖例：3 | 5 表示 35。','Key: 3 | 5 = 35.'];
    const j=int(random,0,6),pick=a[j],stem=Math.floor(pick/10),leaf=pick%10;
    if(kind==='decode')return task(['圖例：3 | 5 表示 35。莖 '+stem+' 和葉 '+leaf+' 表示甚麼數？',
      'The key is 3 | 5 = 35. What value does stem '+stem+' with leaf '+leaf+' represent?'],pick,
      ['將莖乘以 10，再加葉。','Multiply the stem by 10 and add the leaf.'],{kind,stem,leaf});
    const pairs=stemRows(a,kind==='repeat'?[]:b);
    return task(kind==='repeat'?['讀莖葉圖。數值 '+pick+' 在甲組出現多少次？','Read the diagram. How often does value '+pick+' occur in group A?']:
      ['比較甲、乙兩組的最大值。它們相差多少？','Compare the greatest values in the two groups. What is their difference?'],
      kind==='repeat'?a.filter(n=>n===pick).length:Math.abs(Math.max(...a)-Math.max(...b)),
      kind==='repeat'?['莖、葉組合相同的每一筆資料都要計入。','Count every copy of the matching combination of stem and leaf.']:
        ['由最大的莖開始，對照葉的位置找出各組最大數值。','Start with the largest stem and find the greatest leaf in each group.'],
      {kind,a,b,pick},u=>table(kind==='repeat'?[labels.stem,labels.leaf]:
        [['甲組的葉','Group A leaves'],labels.stem,['乙組的葉','Group B leaves']],pairs.map(r=>
          kind==='repeat'?[r.stem,[...r.left].reverse().join(' ')]:[r.left.join(' '),r.stem,r.right.join(' ')]),u)+
        caption(key,u));
  }

  const section=(path,title,modules,generate)=>({path,title,modules,generate});
  const chapter={sections:[
    section('8.1-statistical-diagrams',['簡單統計圖重溫','Review on Simple Statistical Diagrams'],[dataChart('bar'),pie,dataChart('line')],graphTask),
    section('8.2-two-data-sets',['表示兩組不同數據的統計圖','Statistical Diagrams Representing Two Different Sets of Data'],[dual],dualTask),
    section('8.3-classifying-data',['數據分類','Classification of Data'],[sorting],sortingTask),
    section('8.4-organizing-data',['數據整理','Organization of Data'],[frequencyLab(false),frequencyLab(true)],frequencyTask),
    section('8.5-stem-and-leaf',['莖葉圖','Stem-and-leaf Diagrams'],[stemLab(false),stemLab(true)],stemTask)
  ], model:{sum,sectors,reallocate,frequency,stemRows,reconstruct,chartCoordinates,chartY,chartValue} };
  root.S1Labs ||= {};
  root.S1Labs[8]=chapter;
  if(typeof module!=='undefined'&&module.exports)module.exports=chapter;
})(globalThis);
