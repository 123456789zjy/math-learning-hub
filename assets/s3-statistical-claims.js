(function(root){
  'use strict';
  const G=root.S1Planar,S=root.S3DataMeasures,N=root.SchoolNumbers,C=G.colors;
  const names={mean:['平均數','Mean'],median:['中位數','Median'],mode:['眾數','Mode']};
  const bi=(zh,en)=>[zh,en];
  const note=(u,...label)=>'<p class="lab-caption">'+u.escape(u.t(...label))+'</p>';
  const result=(key,body)=>'<div data-lab-result data-claim="'+key+'">'+body+'</div>';
  const show=(u,key,zh,en)=>u.reveal(key,bi(zh,en),bi('收起'+zh,'Hide '+en));
  const select=(u,...args)=>u.select(...args).replace('<label>','<label class="stats-select">');
  const fmt=x=>x===null?'—':String(G.round(x,4)).replace('-','−');
  const fmtMeasure=(stats,key)=>key==='mode'?(stats.modes.map(fmt).join(', ')||'—'):fmt(stats[key]);
  const number=(r,target)=>N.same(N.parse(r),N.frac(target));
  const row=(...actions)=>G.actions(actions.join(''));
  const colors=[C.teal,C.orange,C.blue,C.purple,C.ink,C.muted];
  const bounded=(raw,min,max)=>G.clamp(Math.round(Number(raw)),min,max);
  function table(u,headers,records){
    return '<table class="stats-table"><thead><tr>'+headers.map(label=>'<th scope="col">'+u.escape(Array.isArray(label)?u.t(...label):label)+'</th>').join('')+'</tr></thead><tbody>'+
      records.map(record=>'<tr>'+record.map((cell,i)=>i?'<td>'+u.escape(cell)+'</td>':'<th scope="row">'+u.escape(cell)+'</th>').join('')+'</tr>').join('')+'</tbody></table>';
  }

  const plot=G.frame(38,144,6),ids='ABCDEF';
  function observations(u,data,selected,interactive){
    const occupied=[];
    const lanes=data.map(value=>{
      let lane=0;
      while(occupied.some(d=>d.lane===lane&&Math.abs(d.x-value)<5))lane++;
      occupied.push({x:value,lane});return lane;
    });
    const extra=Math.max(0,Math.max(...lanes)-3)*26;
    const v=G.frame(plot.cx,plot.cy+extra,plot.scale);
    let body=G.arrow(v,[0,0],[72,0],C.ink,1.5);
    for(let t=0;t<=70;t+=10)body+=G.line(v,[t,0],[t,-1],C.muted,1)+G.label(v,[t,-3.8],String(t),C.ink,14);
    data.forEach((value,i)=>{
      // Nearby, distinct values still need separate, reachable hit areas on the same scale.
      const at=[value,3.7+4.2*lanes[i]];
      body+=G.line(v,[value,0],at,C.thin,1,'2 3').replace('<line','<line pointer-events="none"');
      if(interactive&&selected===i)body+=G.point(v,at,C.orange,10).replace('<circle','<circle pointer-events="none"');
      body+=interactive?G.mark(v,at,'time-'+i,colors[i],u.t('移動觀察 '+ids[i],'Move observation '+ids[i]),6):G.point(v,at,colors[i],5);
      body+=G.label(v,at,ids[i],C.ink,13,[0,-12]);
    });
    return u.svg(body,bi('每次維修所需時間，以分鐘計','Time for each repair in minutes'),490,178+extra,'group');
  }
  const repairBoard={
    title:bi('一次特長的維修','An unusually long repair'),fragment:'outlier',
    initial:()=>({data:[8,9,9,10,14],pinned:null,selected:4,claim:'typical',stat:''}),
    act(s,k,v){
      if(k==='time'){const data=s.data.slice();data[s.selected]=bounded(v,0,70);return {...s,data};}
      if(k==='observe')return {...s,selected:bounded(v,0,s.data.length-1)};
      if(k==='pin')return {...s,pinned:s.data.slice()};
      if(k==='claim'&&['typical','workload','repeat'].includes(v))return {...s,claim:v};
      if(k==='stat'&&(v===''||Object.hasOwn(names,v)))return {...s,stat:v};
      if(k==='extra')return s.data.length===5?{...s,data:[...s.data,70],selected:5}:{...s,data:s.data.slice(0,5),selected:Math.min(s.selected,4)};
      if(k==='weak')return {...s,data:[2,2,6,7,8],selected:4,pinned:null};
      return s;
    },
    move(s,key,xy){
      if(!/^time-[0-5]$/.test(key))return s;
      const selected=Number(key.slice(5));
      return this.act({...s,selected},'time',plot.world(xy)[0]);
    },
    render(s,u){
      const stats=S.describe(s.data),i=s.selected;
      let picture=observations(u,s.data,i,true)+note(u,'每個字母代表一次維修。橫軸單位是分鐘。','Each letter is one repair. The horizontal scale is in minutes.');
      if(s.pinned)picture+=note(u,'固定作比較的樣本','Pinned sample for comparison')+observations(u,s.pinned,-1,false);
      let ctl=note(u,'把其中一次維修延長。哪個量能描述典型的一次？要預留全日的總工時，又應選哪個量？','Extend one repair. Which measure describes a typical visit? Which one helps plan the time for all visits together?')+
        select(u,'observe',bi('選取一次維修','Select a repair'),i,s.data.map((_,j)=>[j,ids[j]]))+u.range('time',bi(ids[i]+' 的時間（分鐘）',ids[i]+' time (min)'),s.data[i],0,70)+
        row(u.button('pin',bi('固定現有樣本','Pin this sample')),u.button('extra',s.data.length===5?bi('加一次維修','Add a repair'):bi('移除第六次','Remove sixth repair')),u.button('weak',bi('試低頻眾數','Try a weak mode')))+
        select(u,'claim',bi('需要解答甚麼？','Which question?'),s.claim,[['typical',bi('典型維修需時','Typical repair time')],['workload',bi('全日總工時','Total workload')],['repeat',bi('最常出現的時間','Most frequent exact time')]])+
        select(u,'stat',bi('用哪個統計量支持？','Which measure supports it?'),s.stat,[['',bi('選擇量數','Choose a measure')],...Object.entries(names)])+
        row(show(u,'measure','所選統計量','Selected statistic'),show(u,'reason','檢驗理由','Test the justification'));
      if((u.visible('measure')||u.visible('reason'))&&!s.stat)ctl+=note(u,'先選一個量數，再檢驗它能否回答所選問題。','Choose a measure to test against the selected question.');
      if(u.visible('measure')&&s.stat){
        const before=s.pinned?fmtMeasure(S.describe(s.pinned),s.stat)+' → ':'';
        ctl+=result('measure',u.math(before+fmtMeasure(stats,s.stat)+' min')+
          (s.stat==='mode'&&!stats.modes.length?note(u,'各時間都只出現一次。','No time occurs twice.'): ''));
      }
      if(u.visible('reason')&&s.stat){
        let explanation;
        if(s.claim==='workload')explanation=s.stat==='mean'?bi('平均數乘以 '+stats.n+' 次就是實際總工時 '+stats.sum+' 分鐘。','Multiplying the mean by '+stats.n+' gives the actual total of '+stats.sum+' minutes.'):bi('全日工時須反映每一次的長短。比較所有時間的總和，並試用平均數乘以次數。','Every visit counts towards workload. Compare the total of the times with the mean multiplied by the number of visits.');
        else if(s.claim==='repeat')explanation=s.stat!=='mode'?bi('請查看每個時間出現幾次；令數量最多的時間可能有多於一個。','Count visits at each time. More than one time may tie for largest count.'):stats.modes.length?bi('在 '+stats.n+' 次維修中，每個眾數各出現 '+stats.frequency.get(stats.modes[0])+' 次。觀察餘下的時間是否亦很接近。','Each mode occurs in '+stats.frequency.get(stats.modes[0])+' of '+stats.n+' visits. Check how close the remaining times are.'):bi('所有時間都只出現一次，這個樣本沒有眾數。','Each time occurs once. This sample has no mode.');
        else if(s.stat==='median')explanation=bi('將時間從短到長排列：'+stats.ordered.join('、')+'。中位數取中間位置；延長最大值時檢查中間位置有否改變。','Order the times: '+stats.ordered.join(', ')+'. The median tracks the middle. Extend the largest value and check whether the middle moves.');
        else if(s.stat==='mode')explanation=bi('重複次數可描述常見的時間。比較它佔全部觀察的比例，才判斷它能否代表典型的一次。','Frequency identifies common times. Compare their counts with the full sample before deciding whether they are representative.');
        else explanation=bi('平均數分攤了全部工時。把最大值拉遠，觀察平均數與其餘大部分維修時間相距多遠。','The mean shares all the time equally. Move the maximum outward and compare the mean with most actual visits.');
        ctl+=result('reason',note(u,...explanation));
      }
      return G.workspace(picture,ctl);
    }
  };

  const servicePlot=G.frame(45,100,3.6);
  const ratesTitle=bi('同一個價格表，兩種平均','One price list, two averages');
  function serviceChart(s,u){
    let b='';
    for(let t=0;t<2;t++){
      const y=36+t*77,[short,long]=s.counts[t],n=short+long,ratio=n?short/n:0;
      b+='<text x="45" y="'+y+'" fill="'+C.ink+'" font-size="15">'+u.escape(u.t('第 '+(t+1)+' 週','Week '+(t+1)))+'</text>';
      const x=45+360*ratio;
      b+='<rect x="45" y="'+(y+7)+'" width="360" height="19" fill="'+C.grid+'"/>';
      if(n)b+='<rect x="45" y="'+(y+7)+'" width="'+(360*ratio)+'" height="19" fill="'+C.teal+'"/><rect x="'+x+'" y="'+(y+7)+'" width="'+(360*(1-ratio))+'" height="19" fill="'+C.blue+'"/>';
      if(n)b+=G.mark(servicePlot,servicePlot.world([x,y+17]),'mix-'+t,C.orange,u.t('轉移第 '+(t+1)+' 週的購買次數','Reallocate visits in week '+(t+1)),6);
      b+='<text x="45" y="'+(y+45)+'" font-size="13" fill="'+C.ink+'">'+u.escape(u.t('基本 '+short+' · 特選 '+long,'Basic '+short+' · Premium '+long))+'</text>';
    }
    return u.svg(b,ratesTitle,450,185,'group');
  }
  function serviceRows(s){return s.rates.map((rates,i)=>({types:S.describe(rates).mean,...S.weighted(rates,s.counts[i])}));}
  const services={
    title:ratesTitle,fragment:'each-type-each-visit',
    initial:()=>({rates:[[4,14],[5,12]],counts:[[90,10],[90,10]],week:0,unit:'type'}),
    act(s,k,v){
      if(k==='week')return {...s,week:bounded(v,0,1)};
      if(k==='unit'&&['type','visit','receipts'].includes(v))return {...s,unit:v};
      if(!['rate0','rate1','count0','count1'].includes(k))return s;
      const col=k.endsWith('1')?1:0,group=k.startsWith('rate')?'rates':'counts',data=s[group].map(r=>r.slice());
      data[s.week][col]=bounded(v,0,group==='rates'?35:150);
      return {...s,[group]:data};
    },
    move(s,k,xy){
      if(!['mix-0','mix-1'].includes(k))return s;
      const week=Number(k.slice(-1)),counts=s.counts.map(r=>r.slice()),n=counts[week][0]+counts[week][1];
      if(!n)return s;
      // The two steppers can also edit totals independently; dragging reallocates a fixed number.
      const low=Math.max(0,n-150),high=Math.min(150,n),basic=G.clamp(Math.round(n*(xy[0]-45)/360),low,high);
      counts[week]=[basic,n-basic];return {...s,week,counts};
    },
    render(s,u){
      const rows=serviceRows(s),week=s.week;
      const data=table(u,[bi('週','Week'),bi('基本價格','Basic price'),bi('特選價格','Premium price')],s.rates.map((r,i)=>[String(i+1),...r.map(x=>'$'+x)]));
      let ctl=note(u,'價格和購買次數都可以改。先預測「平均價格下跌」對每款服務和每次購買是否同樣成立。','Change prices and purchase counts. Predict whether a headline about falling average prices applies to a service type and to a purchase equally.')+
        select(u,'week',bi('編輯哪一週？','Edit week'),week,[[0,'1'],[1,'2']])+
        u.range('rate0',bi('基本價格（元）','Basic price ($)'),s.rates[week][0],0,35)+u.range('rate1',bi('特選價格（元）','Premium price ($)'),s.rates[week][1],0,35)+
        u.range('count0',bi('基本購買次數','Basic visits'),s.counts[week][0],0,150)+u.range('count1',bi('特選購買次數','Premium visits'),s.counts[week][1],0,150)+
        select(u,'unit',bi('觀察單位或總量','Unit or total'),s.unit,[['type',bi('每款服務','Per service type')],['visit',bi('每次購買','Per purchase')],['receipts',bi('全週收入','Total receipts')]])+
        row(show(u,'comparison','比較兩週','Compare weeks'));
      if(u.visible('comparison')){
        const prop={type:'types',visit:'mean',receipts:'total'}[s.unit];
        const unit=s.unit==='type'?bi('兩款各佔一票。','Each of two service types counts once.'):s.unit==='visit'?bi('收入除以當週實際購買次數；零次購買的平均未定義。','Divide receipts by that week’s actual visits. With no visits, the mean is undefined.'):bi('逐款將單價乘以購買次數，再相加。','Multiply each price by its number of purchases and add.');
        ctl+=result('comparison',u.math(rows.map(r=>r[prop]===null?'—':'$'+fmt(r[prop])).join(' → '))+note(u,...unit));
      }
      return G.workspace(data+serviceChart(s,u),ctl);
    }
  };
  const basket={
    title:bi('下架後平均價格下跌？','Does a missing item mean prices fell?'),fragment:'matched-items',
    initial:()=>({p0:[6,10,32],p1:[7,11,34],available:false,sample:'available',item:2}),
    act(s,k,v){
      if(k==='available')return {...s,available:!s.available};
      if(k==='sample'&&['available','matched'].includes(v))return {...s,sample:v};
      if(k==='item')return {...s,item:bounded(v,0,2)};
      if(k==='p0'||k==='p1'){const a=s[k].slice();a[s.item]=bounded(v,0,50);return {...s,[k]:a};}
      return s;
    },
    render(s,u){
      const item=s.item,matching=s.available?[0,1,2]:[0,1],first=s.sample==='matched'?matching:[0,1,2];
      const means=[S.describe(first.map(i=>s.p0[i])).mean,S.describe(matching.map(i=>s.p1[i])).mean];
      const matrix=table(u,[bi('商品','Item'),bi('上週價格','Last week'),bi('本週價格','This week')],s.p0.map((v,i)=>[ids[i],'$'+v,(i<2||s.available)?'$'+s.p1[i]:u.t('下架','Unavailable')]));
      let panel=note(u,'若最昂貴的一款下架，可否據此說同款商品減價？試改變比較名單。','If the most expensive item disappears, can we claim the same products got cheaper? Change the list being compared.')+
        row(u.button('available',s.available?bi('把 C 下架','Withdraw C'):bi('讓 C 恢復發售','Restock C'),undefined,s.available))+
        select(u,'item',bi('修改商品','Edit item'),item,[0,1,2].map(i=>[i,ids[i]]))+
        u.range('p0',bi('上週價格（元）','Last week ($)'),s.p0[item],0,50);
      if(item<2||s.available)panel+=u.range('p1',bi('本週價格（元）','This week ($)'),s.p1[item],0,50);
      panel+=select(u,'sample',bi('列入比較的商品','Comparison basket'),s.sample,[['available',bi('每週所有在售商品','All items on sale each week')],['matched',bi('只比較兩週都有的商品','Only products sold in both weeks')]])+
        row(show(u,'basket','比較平均價格','Compare mean prices'));
      if(u.visible('basket'))panel+=result('basket',u.math('$'+fmt(means[0])+' → $'+fmt(means[1]))+
        note(u,'上週用 '+first.map(i=>ids[i]).join('、')+' 共 '+first.length+' 款；本週用 '+matching.map(i=>ids[i]).join('、')+' 共 '+matching.length+' 款。',
          'Last week uses '+first.map(i=>ids[i]).join(', ')+' ('+first.length+' items); this week uses '+matching.map(i=>ids[i]).join(', ')+' ('+matching.length+' items).'));
      return G.workspace(matrix,panel);
    }
  };
  function practice(rng,level,variant=G.integer(rng,0,1)){
    const pick=(a,b)=>G.integer(rng,a,b),q={};
    if(level===0){
      const a=pick(3,12),extra=pick(2,8),values=[a-1,a,a,a+1,a+5*extra],stats=S.describe(values);
      const workload=variant===1;
      q.prompt=bi('五次維修時間（分鐘）：'+values.join('、')+'。'+(workload?'依平均每次的工時安排全日工作。選可還原總工時的統計量，再求其值。':'要用按大小排列的中間位置描述典型等候時間。選相應量數，並求其值。'),
        'Five repair times (min): '+values.join(', ')+'. '+(workload?'Plan total work using time per visit. Choose the statistic that reproduces the total when multiplied by the number of visits, and give its value.':'Describe a typical wait by the central rank. Choose the corresponding statistic and give its value.'));
      q.fields=[bi('統計量','Measure'),bi('分鐘','Minutes')];q.fieldChoices=[Object.entries(names),null];
      const key=workload?'mean':'median';
      q.grade=r=>r[0]===key&&number(r[1],stats[key]);
      q.hint=workload?bi('哪個量數乘以次數，便等於總和？','Which measure times the count reproduces the total?'):bi('五項中排在第幾位的觀察居中？','Which of five ordered observations is central?');
      q.solution=bi(workload?'總時間 '+stats.sum+' 分鐘，除以 5 得 '+stats.mean+' 分鐘。':'排序後第 3 項是 '+stats.median+' 分鐘。',
        workload?'The '+stats.sum+' minutes shared over five visits give '+stats.mean+' minutes.':'The third observation in order is '+stats.median+' minutes.');
    }else if(level===1){
      const x=pick(32,42),freq=pick(2,5);
      if(!variant){
        const values=[x+3,...Array(freq).fill(x),x+2,x-1];
        q.prompt=bi('售出的鞋碼：'+values.join('、')+'。要補購最常售出的尺碼。寫出該鞋碼，以及它佔全部銷量的分數。',
          'Shoe sizes sold: '+values.join(', ')+'. To restock the most frequently sold size, give that size and its fraction of all sales.');
        q.fields=[bi('鞋碼','Size'),bi('銷量分數','Share of sales')];
        q.grade=r=>number(r[0],x)&&N.same(N.parse(r[1]),N.frac(freq,values.length));
        q.hint=bi('分清鞋碼和售出的雙數。','Distinguish the size itself from the number of pairs.');
        q.solution=bi('尺碼 '+x+' 出現 '+freq+' 次，總數為 '+values.length+' 雙。','Size '+x+' occurs '+freq+' times among '+values.length+' pairs.');
      }else{
        const prices=[x-18,x-12,x+18],step=pick(1,5),matched=(prices[0]+prices[1])/2;
        q.prompt=bi('商品 A、B、C 上週價格為 '+prices.join('、')+' 元。本週 C 下架，A 和 B 各加 '+step+' 元。要比較同款商品，求上週及本週同款的平均價格。',
          'Last week products A, B, C cost '+prices.join(', ')+' dollars. C is now unavailable. A and B each rise by '+step+' dollars. Give the matched-item average for last week and this week.');
        q.fields=[bi('上週','Last week'),bi('本週','This week')];
        q.grade=r=>number(r[0],matched)&&number(r[1],matched+step);
        q.hint=bi('兩週用哪些共同商品作比較？','Which items can be compared in both weeks?');
        q.solution=bi('兩週只比較 A、B，平均由 '+matched+' 元升至 '+(matched+step)+' 元。','A and B appear in both weeks. Their mean rises from $'+matched+' to $'+(matched+step)+'.');
      }
    }else{
      const a=pick(3,8),b=a+pick(7,14),delta=pick(1,3),premium=pick(1,3),basic=premium*pick(4,8);
      // Reverse the order of weeks to vary both the receipts and the direction of the headline.
      const rates=variant?[[a+delta,b-2*delta],[a,b]]:[[a,b],[a+delta,b-2*delta]],n=basic+premium;
      const totals=rates.map(([x,y])=>x*basic+y*premium),typeDelta=(rates[1][0]+rates[1][1]-rates[0][0]-rates[0][1])/2,change=totals[1]-totals[0];
      q.prompt=bi('基本及特選兩款服務：上週單價 '+rates[0].join('、')+' 元，本週 '+rates[1].join('、')+' 元。兩週均有 '+basic+' 次基本及 '+premium+' 次特選。求每款平均價格的有向變化、全週收入的有向變化，以及每次購買平均付款的有向變化。',
        'Basic and premium services cost '+rates[0].join(', ')+' dollars last week and '+rates[1].join(', ')+' this week. Each week has '+basic+' basic and '+premium+' premium visits. Find the signed changes (this week minus last week) in the mean price per type, total receipts, and mean payment per visit.');
      q.fields=[bi('每款平均價格變化','Change per type'),bi('總收入變化','Change in receipts'),bi('每次平均付款變化','Change per visit')];
      q.grade=r=>N.same(N.parse(r[0]),N.parse(String(typeDelta)))&&number(r[1],change)&&N.same(N.parse(r[2]),N.frac(change,n));
      q.hint=bi('先確定分母。平均每款用兩款；平均每次用實際購買次數。','Identify the denominator first. Use the two offered types for a type mean and all actual visits for a purchase mean.');
      q.solution=bi('兩款等權平均改變 '+fmt(typeDelta)+' 元。收入由 '+totals[0]+' 到 '+totals[1]+' 元，每次平均付款改變 '+change+' ÷ '+n+' 元。',
        'Equally weighting the two types gives a change of $'+fmt(typeDelta)+'. Receipts go from $'+totals[0]+' to $'+totals[1]+'. Divide their change by '+n+' visits for the change per purchase.');
    }
    const grade=q.grade;q.grade=r=>Array.isArray(r)&&r.length===q.fields.length&&grade(r);
    return q;
  }
  const count=[0,0,0];root.S3Statistics||={};
  root.S3Statistics[3]={modules:[repairBoard,services,basket],generate:practice,practice:(rng,l)=>practice(rng,l,count[l]++%2)};
  if(typeof module!=='undefined'&&module.exports)module.exports={repairBoard,services,serviceRows,basket,practice};
})(globalThis);
