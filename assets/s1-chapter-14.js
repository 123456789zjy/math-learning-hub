(function(root){
  const N=root.SchoolNumbers||(typeof module!=='undefined'?require('./shared/number-engine.js'):null);
  const R=root.MathRenderer||(typeof module!=='undefined'?require('./shared/math-renderer.js'):null);
  const clip=(v,a,b)=>Math.max(a,Math.min(b,v));
  const randomInt=(r,a,b)=>a+Math.floor(r()*(b-a+1));
  const times=(a,b)=>N.calc('×',a,b),over=(a,b)=>N.calc('÷',a,b);
  const single=n=>N.frac(n);
  const view=([n,d])=>R.number(Number(n),Number(d));
  const scalar=([n,d])=>Number(n)/Number(d);
  const plain=([n,d])=>d===1n?String(n):n+'/'+d;
  const dash=s=>String(s).replace(/^-/, '−');
  const formula=(u,html)=>u.math(html);

  function unitRate(quantity,measure){
    if(measure<=0||quantity<0)return null;
    return N.frac(quantity,measure);
  }
  function speed(distance,seconds,unit){
    const rate=unitRate(distance,seconds);
    return rate&& (unit==='km/h'?times(rate,N.frac(18,5)):unit==='m/min'?times(rate,single(60)):rate);
  }
  function simplify(values){
    if(!values.length||values.some(n=>!Number.isSafeInteger(n)||n<=0))return null;
    const divisor=N.hcf(values);
    return values.map(v=>v/divisor);
  }
  function join(left,right,shared=1){
    if(!simplify(left)||!simplify(right)||![0,1,2].includes(shared))return null;
    const common=N.lcm([left[1],right[0]]);
    const values=[(left[0]*common)/left[1],common,(right[1]*common)/right[0]];
    const positions=[0,1,2].filter(i=>i!==shared);
    const ordered=Array(3);
    ordered[positions[0]]=values[0];ordered[shared]=values[1];ordered[positions[1]]=values[2];
    return {common,ordered,ratio:simplify(ordered)};
  }
  function scaledLength(actual,numerator,denominator){
    if(actual<0||numerator<=0||denominator<=0)return null;
    return over(times(single(actual),single(numerator)),single(denominator));
  }
  function relation(kind,x,k){
    if(k<=0||x<0||x===0&&kind==='inverse')return null;
    if(kind==='inverse')return N.frac(k,x);
    return single(k*x+(kind==='fee'?5:0));
  }
  function percentage(kind,change){
    if(change<=-100||!['direct','inverse'].includes(kind))return null;
    return kind==='direct'?single(change):N.frac(-100*change,100+change);
  }

  const units=[['m/s','m/s'],['m/min','m/min'],['km/h','km/h']];
  const contexts=[['price',['購物','Shopping']],['exchange',['兌換','Currency exchange']],['work',['生產','Production']]];
  const contextWords={
    price:[['價錢（元）','Price ($)'],['件數','Items'],['目標件數','Target item count'],['元/件','$/item']],
    exchange:[['獲得外幣','Foreign currency received'],['付出港元','HKD paid'],['目標港元','Target HKD amount'],['外幣/港元','foreign currency/HKD']],
    work:[['產量','Items produced'],['所需分鐘','Number of minutes'],['目標分鐘','Target minutes'],['件/分鐘','items/min']]
  };
  const motion={
    title:['速度與單位轉換','Speed and unit conversion'],
    initial:()=>({distance:90,time:12,compare:60,compareTime:6,unit:'m/s',hidden:false}),
    act:(s,key,val)=>key==='reveal'?{...s,hidden:!s.hidden}:{...s,[key]:val},
    move(s,key,[x]){
      return {...s,[key]:clip(Math.round((x-84)*160/493),1,160)};
    },
    render(s,u){
      const tracks=[['distance',s.distance,83,'A'],['compare',s.compare,171,'B']].map(([key,n,y,letter])=>{
        const end=84+n*493/160;
        return '<text x="48" y="'+(y+5)+'" font-size="21" class="math-label">'+letter+'</text>'+
          '<path d="M84 '+y+'H577" stroke="var(--lab-border)" stroke-width="3"/>'+
          '<path d="M84 '+y+'H'+end+'" stroke="var(--lab-accent)" stroke-width="8"/>'+
          '<circle cx="'+end+'" cy="'+y+'" r="16" fill="transparent" tabindex="0" data-step="3.08125" aria-label="'+u.escape(u.t('改變距離','Change distance')+' '+letter)+'" data-lab-point="'+key+'"/>'+
          '<circle cx="'+end+'" cy="'+y+'" r="7" fill="var(--lab-primary)" pointer-events="none"/>'+
          '<text x="'+end+'" y="'+(y-20)+'" text-anchor="middle" class="math-label">'+n+' m</text>';
      }).join('');
      const results=s.hidden?'':formula(u,'A = '+view(speed(s.distance,s.time,s.unit))+' '+s.unit+' B = '+view(speed(s.compare,s.compareTime,s.unit))+' '+s.unit)+
        '<p>'+u.t('同一段運動的速度可以用不同單位表示。比較速度時，先用同一單位。','One speed can have different units. Compare the speeds in the same unit.')+'</p>';
      return '<div class="columns"><div>'+u.svg(tracks,['兩段可調距離','Two adjustable distances'],640,230)+
        formula(u,'A: '+s.distance+' m ÷ '+s.time+' s B: '+s.compare+' m ÷ '+s.compareTime+' s')+results+'</div><div>'+
        u.range('distance',['A 距離（米）','A distance (m)'],s.distance,1,160)+
        u.range('time',['A 時間（秒）','A time (s)'],s.time,1,40)+
        u.range('compare',['B 距離（米）','B distance (m)'],s.compare,1,160)+
        u.range('compareTime',['B 時間（秒）','B time (s)'],s.compareTime,1,40)+
        u.select('unit',['速度單位','Speed unit'],s.unit,units)+
        u.button('reveal',s.hidden?['揭示速度','Show speeds']:['隱藏速度','Hide speeds'])+'</div></div>';
    }
  };
  const rateContext={
    title:['單位率與反求','Unit rate and missing quantities'],
    initial:()=>({context:'price',quantity:84,measure:7,target:11,unknown:'amount'}),
    act:(s,key,val)=>({...s,[key]:val}),
    render(s,u){
      const context=contextWords[s.context],rate=unitRate(s.quantity,s.measure);
      const answers=s.unknown==='amount'?times(rate,single(s.target)):over(single(s.target),rate);
      return '<div class="columns"><div>'+formula(u,s.quantity+' ÷ '+s.measure+' = '+view(rate)+' '+u.text(context[3]))+
        formula(u,s.unknown==='amount'?view(rate)+' × '+s.target+' = '+view(answers):s.target+' ÷ '+view(rate)+' = '+view(answers))+
        '<p>'+u.t('先讀每單位的率。反求時，用單位確認應乘還是應除。','Find the amount per unit. Use the units to decide whether to multiply or divide.')+'</p></div><div>'+
        u.select('context',['情境','Context'],s.context,contexts)+
        u.range('quantity',context[0],s.quantity,1,160)+u.range('measure',context[1],s.measure,1,40)+
        u.select('unknown',['所求','Find'],s.unknown,[['amount',context[0]],['measure',context[1]]])+
        u.range('target',s.unknown==='amount'?context[2]:context[0],s.target,1,100)+'</div></div>';
    }
  };

  function bars(u,values,title,keys=[]){
    const maximum=Math.max(...values,12);
    const barWidth=452/maximum;
    const body=values.map((n,i)=>{
      const y=27+i*54,edge=88+n*barWidth;
      const shade=i===0?'--lab-accent':i===1?'--lab-primary':'--lab-muted';
      const rungs=n<=24?Array.from({length:n-1},(_,j)=>{
        const x=88+(j+1)*barWidth;return '<path d="M'+x+' '+y+'v26" stroke="var(--lab-paper)" stroke-width="1"/>';
      }).join(''):'';
      return '<text x="32" y="'+(y+19)+'" class="math-label" font-size="20">'+String.fromCharCode(65+i)+'</text>'+
        '<rect x="88" y="'+y+'" width="'+(n*barWidth)+'" height="26" fill="var('+shade+')" rx="3"/>'+rungs+
        '<text x="'+(edge+12)+'" y="'+(y+20)+'" class="math-label" font-size="19">'+n+'</text>'+
        (keys[i]?'<circle data-lab-point="'+keys[i]+'" tabindex="0" data-step="'+barWidth+'" aria-label="'+u.escape(u.t('改變份數','Adjust parts')+' '+String.fromCharCode(65+i))+'" cx="'+edge+'" cy="'+(y+13)+'" r="17" fill="transparent"/>':'');
    }).join('');
    return u.svg(body,title,600,values.length*54+28);
  }
  const ratioBar={
    title:['等值比與比例條','Equivalent ratios and bars'],
    initial:()=>({a:3,b:5,factor:2,compare:'parts',change:'multiply'}),
    act:(s,key,val)=>({...s,[key]:val}),
    move(s,key,[x]){
      const max=Math.max(s.a,s.b,12);
      return {...s,[key]:clip(Math.round((x-88)*max/452),1,12)};
    },
    render(s,u){
      const a=s.a,b=s.b,n=s.factor,parts=s.compare==='parts',stretch=s.change==='multiply';
      const changed=stretch?[a*n,b*n]:[a+n,b+n];
      const original=parts?[a,b]:[a,a+b],result=parts?changed:[changed[0],changed[0]+changed[1]];
      const equal=original[0]*result[1]===original[1]*result[0];
      return '<div class="columns"><div>'+bars(u,[a,b],['可拖動的比例條','Draggable ratio bars'],['a','b'])+
        formula(u,original.join(' : ')+(equal?' = ':' ≠ ')+result.join(' : '))+
        '<p>'+u.t(parts?'比較兩個部分。':'整體包含 A 和 B。',parts?'Compare the two parts.':'The whole contains A and B.')+
        ' '+u.t('相同比例條的每一項都以同一倍數改變。','Each term in an equivalent ratio is changed by the same factor.')+'</p></div><div>'+
        u.range('a','A',a,1,12)+u.range('b','B',b,1,12)+u.range('factor',['改變量','Change amount'],n,1,6)+
        u.select('change',['改變兩個部分','Change both parts'],s.change,[['multiply',['同乘','Multiply both']],['add',['同加','Add to both']]])+
        u.select('compare',['比較','Compare'],s.compare,[['parts',['部分比部分','Part to part']],['whole',['部分比整體','Part to whole']]])+'</div></div>';
    }
  };
  const continued={
    title:['先對齊再合併連比','Align the shared part'],
    initial:()=>({a:2,b:3,c:4,d:7,shared:'1',aligned:false}),
    act(s,key,val){return key==='align'?{...s,aligned:!s.aligned}:{...s,[key]:val,aligned:false};},
    render(s,u){
      const idx=Number(s.shared), shared='ABC'[idx],unique=[...'ABC'].filter(x=>x!==shared);
      const result=join([s.a,s.b],[s.c,s.d],idx);
      return '<div class="columns"><div>'+formula(u,unique[0]+' : '+shared+' = '+s.a+' : '+s.b+' '+shared+' : '+unique[1]+' = '+s.c+' : '+s.d)+
        (!s.aligned?formula(u,shared+': '+s.b+' ≟ '+s.c)+
          '<p>'+u.t('把兩組比的共同一項變成相同份數。','Make the shared part equal in both ratios.')+'</p>':
          formula(u,unique[0]+' : '+shared+' = '+(s.a*result.common/s.b)+' : '+result.common+' '+shared+' : '+unique[1]+' = '+result.common+' : '+(s.d*result.common/s.c))+
          bars(u,result.ordered,['共同項對齊後的比例條','Ratios aligned on their shared part'])+
          formula(u,'A : B : C = '+result.ratio.join(' : ')))+'</div><div>'+
        u.select('shared',['共同項','Shared part'],s.shared,[['0','A'],['1','B'],['2','C']])+
        u.range('a',unique[0],s.a,1,8)+u.range('b',shared+' (1)',s.b,1,8)+u.range('c',shared+' (2)',s.c,1,8)+u.range('d',unique[1],s.d,1,8)+
        u.button('align',s.aligned?['還原','Undo alignment']:['對齊共同項','Align shared part'])+'</div></div>';
    }
  };
  const sharingModes=[['total',['已知總量','Given total']],['part',['已知 A 的份量','Given the amount for A']],['difference',['已知 A、B 的差','Given the difference between A and B']]];
  function shares(a,b,c,unit,given){
    const count=given==='total'?a+b+c:given==='part'?a:Math.abs(a-b);
    return {count,amount:count*unit,parts:[a*unit,b*unit,c*unit]};
  }
  const share={
    title:['用比分享','Sharing in a ratio'],
    initial:()=>({a:3,b:5,c:2,unit:9,given:'total',hidden:false}),
    act:(s,key,value)=>key==='reveal'?{...s,hidden:!s.hidden}:{...s,[key]:value},
    render(s,u){
      const {count,amount,parts}=shares(s.a,s.b,s.c,s.unit,s.given);
      return '<div class="columns"><div>'+bars(u,[s.a,s.b,s.c],['各部分的份數','Number of parts in each share'])+
        formula(u,u.text(sharingModes.find(m=>m[0]===s.given)[1])+' = '+amount)+
        (s.hidden?'':count===0?'<p>'+u.t('A、B 份數相同，差為零，不能由此求每份數量。','A and B have equal shares, so the zero difference does not determine one share.')+'</p>':
          formula(u,amount+' ÷ '+count+' = '+s.unit)+formula(u,'A = '+parts[0]+' B = '+parts[1]+' C = '+parts[2]))+'</div><div>'+
        u.range('a','A',s.a,1,9)+u.range('b','B',s.b,1,9)+u.range('c','C',s.c,1,9)+u.range('unit',['每份數量','Quantity per part'],s.unit,1,20)+
        u.select('given',['已知條件','Given information'],s.given,sharingModes)+u.button('reveal',s.hidden?['揭示各部分','Show shares']:['隱藏各部分','Hide shares'])+'</div></div>';
    }
  };

  const scaleDrawing={
    title:['比例尺與面積','Scale drawings and area'],
    initial:()=>({length:12,width:8,numerator:1,denominator:2,area:true}),
    act:(s,key,val)=>key==='area'?{...s,area:!s.area}:{...s,[key]:val},
    render(s,u){
      const {length,width,numerator,denominator}=s;
      const l=scaledLength(length,numerator,denominator),w=scaledLength(width,numerator,denominator);
      const k=Math.min(218/Math.max(length,scalar(l)),129/Math.max(width,scalar(w)));
      const elements=[[160,length,width,'--lab-accent'],[460,scalar(l),scalar(w),'--lab-primary']].map(([cx,a,b,fill])=>
        '<rect x="'+(cx-k*a/2)+'" y="'+(107-k*b/2)+'" width="'+(k*a)+'" height="'+(k*b)+'" rx="2" fill="var('+fill+')" fill-opacity=".24" stroke="var('+fill+')" stroke-width="2"/>').join('');
      const drawing=u.svg('<path d="M310 14V183" stroke="var(--lab-border)"/>'+elements,
        ['以同一顯示尺度比較原物與比例圖','Actual and drawing shown using the same display scale'],620,198);
      return '<div class="columns"><div>'+drawing+
        '<p>'+u.t('左：原物。右：比例圖。兩者採用同一顯示尺度。','Left: actual object. Right: drawing. Both use the same display scale.')+'</p>'+
        formula(u,'('+length+' cm) × ('+width+' cm) → ('+view(l)+' cm) × ('+view(w)+' cm)')+
        formula(u,u.t('比例圖 : 原物','Drawing : actual')+' = '+simplify([numerator,denominator]).join(' : '))+
        (s.area?formula(u,u.t('原面積','Actual area')+' = '+length*width+' cm<sup>2</sup> '+u.t('圖面積','Drawing area')+' = '+view(times(l,w))+' cm<sup>2</sup>'):'')+
        '</div><div>'+u.range('length',['原長（厘米）','Actual length (cm)'],length,1,20)+
        u.range('width',['原闊（厘米）','Actual width (cm)'],width,1,15)+
        u.range('numerator',['比例圖份數','Drawing parts'],numerator,1,10)+
        u.range('denominator',['原物份數','Actual parts'],denominator,1,10)+
        u.button('area',s.area?['隱藏面積','Hide area']:['顯示面積','Show area'])+'</div></div>';
    }
  };
  const scaleUnits={
    title:['跨單位比例尺','Scaling across units'],
    initial:()=>({drawn:5,actual:40,unit:'m'}),
    act:(s,key,val)=>({...s,[key]:val}),
    render(s,u){
      const factor=s.unit==='m'?100:100000;
      const actualCm=s.actual*factor;
      return '<div class="columns"><div>'+formula(u,s.actual+' '+s.unit+' = '+actualCm+' cm')+
        formula(u,s.drawn+' : '+actualCm+' = 1 : '+view(N.frac(actualCm,s.drawn)))+
        '<p>'+u.t('比較同一方向的長度。先把兩個長度寫成同一單位。','Compare corresponding lengths in the same unit before writing the scale.')+'</p></div><div>'+
        u.range('drawn',['圖上長度（厘米）','Length on drawing (cm)'],s.drawn,1,20)+
        u.range('actual',['實際長度','Actual length'],s.actual,1,100)+
        u.select('unit',['實際長度單位','Actual length unit'],s.unit,[['m','m'],['km','km']])+'</div></div>';
    }
  };

  const relationModes=[['direct',['正比例','Direct proportion']],['inverse',['反比例','Inverse proportion']],['fee',['固定費用反例','Fixed-fee counterexample']]];
  const proportion={
    title:['正比例與反比例的圖和表','Graphs and tables of proportion'],
    initial:()=>({kind:'direct',x:4,k:8}),
    act:(s,key,val)=>({...s,[key]:val}),
    move(s,key,[x]){return key==='point'?{...s,x:clip(Math.round((x-58)/41),1,12)}:s;},
    render(s,u){
      const count=12,xp=x=>58+41*x,yMax=s.kind==='inverse'?10:120,yp=y=>245-y*215/yMax;
      const lines=s.kind==='inverse'?Array.from({length:111},(_,i)=>1+i/10).map(x=>xp(x)+','+yp(s.k/x)):
        [0,count].map(x=>xp(x)+','+yp(scalar(relation(s.kind,x,s.k))));
      const ticks=[0,4,8,12].map(x=>'<path d="M'+xp(x)+' 240v10" stroke="var(--lab-border)"/>'+
        '<text x="'+xp(x)+'" y="268" text-anchor="middle" class="math-label">'+x+'</text>').join('')+
        [yMax/4,yMax/2,yMax*3/4,yMax].map(y=>'<path d="M53 '+yp(y)+'h10" stroke="var(--lab-border)"/>'+
        '<text x="49" y="'+(yp(y)+5)+'" text-anchor="end" class="math-label">'+y+'</text>').join('');
      const y=relation(s.kind,s.x,s.k), pos=xp(s.x),height=yp(scalar(y));
      const figure=u.svg('<path d="M58 14V245H570" fill="none" stroke="var(--lab-ink)" stroke-width="2"/>'+
        '<text x="28" y="19" class="math-variable">y</text><text x="584" y="248" class="math-variable">x</text>'+ticks+
        '<polyline points="'+lines.join(' ')+'" fill="none" stroke="var(--lab-accent)" stroke-width="3"/>'+
        '<path d="M58 '+height+'H'+pos+'V245" stroke="var(--lab-muted)" fill="none" stroke-dasharray="4 4"/>'+
        '<circle data-lab-point="point" tabindex="0" data-step="41" aria-label="'+u.escape(u.t('改變 x','Change x'))+'" r="18" cx="'+pos+'" cy="'+height+'" fill="transparent"/>'+
        '<circle r="7" cx="'+pos+'" cy="'+height+'" fill="var(--lab-primary)" pointer-events="none"/>'+
        (![4,8,12].includes(s.x)?'<text x="'+pos+'" y="268" text-anchor="middle" class="math-label">'+s.x+'</text>':''), ['可拖動點的比例圖像','Proportion graph with a draggable point'],620,282);
      const invariant=s.kind==='inverse'?'<i>x</i><i>y</i> = '+view(times(single(s.x),y)):'<i>y</i> ÷ <i>x</i> = '+view(over(y,single(s.x)));
      const eq=s.kind==='inverse'?'<i>x</i><i>y</i> = '+s.k:s.kind==='direct'?'<i>y</i> = '+s.k+'<i>x</i>':'<i>y</i> = '+s.k+'<i>x</i> + 5';
      const xValues=[Math.max(1,s.x-1),s.x,Math.min(13,s.x+1)].filter((n,i,a)=>a.indexOf(n)===i);
      const table='<table><tbody><tr><th scope="row"><i>x</i></th>'+xValues.map(x=>'<td>'+x+'</td>').join('')+
        '</tr><tr><th scope="row"><i>y</i></th>'+xValues.map(x=>'<td class="math">'+view(relation(s.kind,x,s.k))+'</td>').join('')+'</tr></tbody></table>';
      return '<div class="columns"><div>'+figure+formula(u,eq+' '+invariant)+table+'</div><div>'+
        u.select('kind',['關係','Relationship'],s.kind,relationModes)+u.range('x','x',s.x,1,12)+u.range('k',['常數','Constant'],s.k,1,9)+
        '<p>'+u.t(s.kind==='inverse'?'反比例在 x = 0 沒有定義。':'改變 x，查看 y 與 x 的商是否固定。',s.kind==='inverse'?'Inverse proportion is undefined at x = 0.':'Vary x and check whether the quotient is constant.')+'</p></div></div>';
    }
  };
  const rectangleScale=area=>194/Math.max(18,area/3);
  const changeComparison={
    title:['固定面積與百分變化','Fixed area and percentage change'],
    initial:()=>({x:8,area:60,change:25}),
    act:(s,key,val)=>({...s,[key]:val}),
    move(s,key,[x]){
      return key==='width'?{...s,x:clip(Math.round((x-60)/rectangleScale(s.area)),3,18)}:s;
    },
    render(s,u){
      const h=scalar(relation('inverse',s.x,s.area)),scale=rectangleScale(s.area),width=s.x*scale,height=h*scale;
      const svg=u.svg('<rect x="60" y="'+(234-height)+'" width="'+width+'" height="'+height+'" fill="var(--lab-metric)" stroke="var(--lab-accent)" stroke-width="3"/>'+
        '<circle cx="'+(60+width)+'" cy="'+(234-height/2)+'" r="16" data-lab-point="width" tabindex="0" data-step="'+scale+'" aria-label="'+u.escape(u.t('改變闊度','Change width'))+'" fill="transparent"/>'+
        '<circle cx="'+(60+width)+'" cy="'+(234-height/2)+'" r="7" fill="var(--lab-primary)" pointer-events="none"/>'+
        '<text x="'+(60+width/2)+'" y="257" text-anchor="middle" class="math-label">'+s.x+'</text>'+
        '<text x="48" y="'+(234-height/2)+'" text-anchor="end" class="math-variable">y</text>',
        ['可拉闊的固定面積長方形','Draggable fixed-area rectangle'],320,275);
      return '<div class="columns"><div>'+svg+formula(u,'<i>x</i> × <i>y</i> = '+s.x+' × '+view(relation('inverse',s.x,s.area))+' = '+s.area)+
        formula(u,u.t('正比例的 y 變化','Direct change in y')+' = '+view(percentage('direct',s.change))+'%')+
        formula(u,u.t('反比例的 y 變化','Inverse change in y')+' = '+view(percentage('inverse',s.change))+'%')+'</div><div>'+
        u.range('x',['闊','Width'],s.x,3,18)+u.range('area',['固定面積','Fixed area'],s.area,15,90)+
        u.range('change',['x 的百分變化','Percentage change in x'],s.change,-50,100,5)+
        '<p>'+u.t('折半 x 時，反比例的 y 加倍。試比較兩種關係的百分變化。','Halve x and the inverse y doubles. Compare the percentage changes of both relationships.')+'</p></div></div>';
    }
  };

  function numeric(prompt,answer,solution,values){
    const result=Array.isArray(answer)?answer:single(answer);
    return {prompt,answer:plain(result),solution,values,grade:input=>N.same(N.parse(input),result)};
  }
  function ratioAnswer(input,expected){
    const text=String(input).normalize('NFKC').trim();
    if(!/^\d+(?:\s*:\s*\d+)+$/.test(text))return false;
    const values=text.split(':').map(Number),reduced=simplify(values);
    return Boolean(reduced&&values.length===expected.length&&values.every((value,i)=>value===expected[i]));
  }
  function ratioQuestion(prompt,answer,solution,values){
    return {prompt,answer:answer.join(':'),solution,values,grade:input=>ratioAnswer(input,answer)};
  }
  const templates=[
    [
      r=>{
        const t=randomInt(r,4,20),speedValue=randomInt(r,3,14),d=t*speedValue;
        return numeric(['在 '+t+' 秒內行走 '+d+' 米。速度是多少 m/s？','Travel '+d+' m in '+t+' s. Find the speed in m/s.'],
          unitRate(d,t),[d+' ÷ '+t+' = '+speedValue+' m/s。',d+' ÷ '+t+' = '+speedValue+' m/s.'],{t,d});
      },
      r=>{
        const speedMps=randomInt(r,4,25),answer=speed(speedMps,1,'km/h');
        return numeric(['將 '+speedMps+' m/s 化為 km/h。','Convert '+speedMps+' m/s to km/h.'],answer,
          ['乘 3.6，得 '+(speedMps*3.6).toFixed(1)+' km/h。','Multiply by 3.6 to get '+(speedMps*3.6).toFixed(1)+' km/h.'],{speedMps});
      },
      r=>{
        const rate=randomInt(r,2,9),amount=randomInt(r,7,29),value=rate*amount;
        return numeric(['買 '+amount+' 件需 '+value+' 元。按同一價格，'+rate*(amount+7)+' 元可買幾件？',
          amount+' items cost $'+value+'. At the same price, how many items can you buy for $'+rate*(amount+7)+'?'],amount+7,
          ['先求單價 '+rate+' 元，再用總價除以單價。','Find the unit price, $'+rate+', and divide the total by it.'],{rate,amount});
      },
      r=>{
        const exchange=randomInt(r,4,24),hk=randomInt(r,20,80)*10,answer=exchange*hk;
        return numeric(['匯率是每港元兌 '+exchange+' 個外幣單位。'+hk+' 港元可兌多少？',
          'The exchange rate is '+exchange+' foreign currency units per HKD. How many units does HKD '+hk+' buy?'],answer,
          ['將港元乘以匯率，得 '+answer+'。','Multiply HK dollars by the rate to get '+answer+'.'],{exchange,hk});
      }
    ],
    [
      r=>{
        const a=randomInt(r,3,27),b=randomInt(r,5,32),answer=simplify([a,b]);
        return ratioQuestion(['把 '+a+' : '+b+' 化為最簡整數比。','Write '+a+' : '+b+' in simplest integer form.'],answer,
          ['兩項同除最高公因數，得 '+answer.join(' : ')+'。','Divide both terms by their H.C.F. to get '+answer.join(' : ')+'.'],{a,b});
      },
      r=>{
        const a=randomInt(r,2,15),b=randomInt(r,3,13),answer=simplify([a,a+b]);
        return ratioQuestion(['有 '+a+' 個藍球和 '+b+' 個紅球。把藍球比全部球寫成最簡整數比。','There are '+a+' blue balls and '+b+' red balls. Write blue balls to all balls in simplest integer form.'],
          answer,['全部共有 '+(a+b)+' 個球。所求為 '+answer.join(' : ')+'。','There are '+(a+b)+' balls in total, giving '+answer.join(' : ')+'.'],{a,b});
      },
      r=>{
        const a=randomInt(r,1,7),b=randomInt(r,2,9),c=randomInt(r,1,7),d=randomInt(r,2,9),combined=join([a,b],[c,d]);
        return ratioQuestion(['A : B = '+a+' : '+b+'，B : C = '+c+' : '+d+'。求最簡整數比 A : B : C。',
          'A : B = '+a+' : '+b+' and B : C = '+c+' : '+d+'. Give A : B : C in simplest integer form.'],combined.ratio,
          ['兩組比的 B 對齊為 '+combined.common+' 份，化簡得 '+combined.ratio.join(' : ')+'。',
           'Align both B terms to '+combined.common+' parts, then simplify to '+combined.ratio.join(' : ')+'.'],{a,b,c,d});
      },
      ...['total','part','difference'].map(given=>r=>{
        const a=randomInt(r,2,7),b=a+randomInt(r,1,4),c=randomInt(r,1,5),unit=randomInt(r,3,15),item=shares(a,b,c,unit,given);
        const detail=given==='total'?['合共 '+item.amount+' 個','total '+item.amount]:
          given==='part'?['A 有 '+item.amount+' 個','A has '+item.amount]:['B 比 A 多 '+item.amount+' 個','B has '+item.amount+' more than A'];
        return numeric(['A、B、C 的數目之比為 '+[a,b,c].join(' : ')+'，'+detail[0]+'。求 C 的數目。',
          'The quantities of A, B and C are in the ratio '+[a,b,c].join(' : ')+'. Given '+detail[1]+', find the quantity of C.'],item.parts[2],
          ['已知量代表 '+item.count+' 份。每份 '+unit+' 個，C 有 '+item.parts[2]+' 個。','The given quantity represents '+item.count+' parts. One part is '+unit+', so C has '+item.parts[2]+'.'],{a,b,c,given,amount:item.amount});
      })
    ],
    [
      r=>{
        const drawn=randomInt(r,2,12),factor=randomInt(r,4,25)*100,actual=drawn*factor/100;
        return ratioQuestion(['圖長 '+drawn+' cm，實長 '+actual+' m。以 1 : n 表示比例尺。','A drawing is '+drawn+' cm long. The actual length is '+actual+' m. Give the scale as 1 : n.'],
          [1,factor],['實長是 '+(actual*100)+' cm。同除 '+drawn+'，得 1 : '+factor+'。',
          'The actual length is '+(actual*100)+' cm. Divide both terms by '+drawn+' to get 1 : '+factor+'.'],{drawn,actual});
      },
      r=>{
        const factor=randomInt(r,2,40),drawn=randomInt(r,2,13),actual=drawn*factor;
        return numeric(['比例尺為 1 : '+factor+'，圖長 '+drawn+' cm。求實長（cm）。','The scale is 1 : '+factor+' and the drawing length is '+drawn+' cm. Find the actual length in cm.'],
          actual,['圖長乘 '+factor+'，得 '+actual+' cm。','Multiply the drawing length by '+factor+' to get '+actual+' cm.'],{factor,drawn});
      },
      r=>{
        const a=randomInt(r,2,7),b=randomInt(r,2,9),k=randomInt(r,2,7),cost=randomInt(r,40,98),area=a*b*k*k;
        return numeric(['地圖比例尺為 1 : '+(k*100)+'。圖中長方形長 '+a+' cm、闊 '+b+' cm。地板每平方米 '+cost+' 元，求總費用。',
          'A floor plan scale is 1 : '+(k*100)+'. A rectangle on the plan is '+a+' cm by '+b+' cm. Flooring costs $'+cost+' per square metre. Find the total cost.'],
          area*cost,['實際尺寸為 '+a*k+' m 和 '+b*k+' m。面積 '+area+' m²，費用 '+area*cost+' 元。',
          'Actual dimensions: '+a*k+' m by '+b*k+' m. Area: '+area+' m². Cost: $'+area*cost+'.'],{a,b,k,cost});
      }
    ],
    [
      ...['direct','inverse'].map(kind=>r=>{
        const x=randomInt(r,2,8),int=randomInt(r,2,11),newX=randomInt(r,2,10),k=kind==='direct'?int:x*int,y=relation(kind,x,k);
        const answer=relation(kind,newX,k),phrase=kind==='direct'?['成正比例','directly proportional to']:['成反比例','inversely proportional to'];
        return numeric(['y 與 x '+phrase[0]+'。當 x = '+x+' 時，y = '+plain(y)+'。求 x = '+newX+' 時的 y。',
          'y is '+phrase[1]+' x. When x = '+x+', y = '+plain(y)+'. Find y when x = '+newX+'.'],answer,
          ['先由已知值求常數 '+k+'，再代入新 x。','First find the constant '+k+' from the given pair. Substitute the new x.'],{kind,x,k,newX});
      }),
      ...['direct','inverse'].map(kind=>r=>{
        const change=[-50,-20,20,25,60,100][randomInt(r,0,5)],answer=percentage(kind,change);
        const phrase=kind==='direct'?['正比例','direct proportion']:['反比例','inverse proportion'];
        return numeric(['x 與 y 成'+phrase[0]+'。x 變動 '+dash(change)+'%。求 y 的百分變化，只填帶正負的數值。','x and y are in '+phrase[1]+'. x changes by '+dash(change)+'%. Give the signed percentage change in y.'],answer,
          kind==='direct'?['兩者以相同倍數改變，因此 y 也改變 '+dash(change)+'%。','Both variables change by the same factor, so y changes by '+dash(change)+'%.']:
          ['乘積保持不變。y 使用 x 變化倍數的倒數，因此變化 '+dash(plain(answer))+'%。','Keep the product fixed by applying the reciprocal factor to y. Its percentage change is '+dash(plain(answer))+'%.'],{kind,change});
      })
    ]
  ];
  const byLevel=[[[0],[1,3],[2]],[[0,1],[2,3],[4,5]],[[1],[0],[2]],[[0],[1],[2,3]]];
  function choose(section,r,level){
    const table=templates[section];
    const allowed=byLevel[section][level]||table.map((_,i)=>i);
    return table[allowed[randomInt(r,0,allowed.length-1)]](r);
  }
  root.S1Labs ||= {};
  root.S1Labs[14]={sections:[
    {path:'14.1-rate',title:['率','Rate'],modules:[motion,rateContext],generate:(r,level)=>choose(0,r,level)},
    {path:'14.2-ratio',title:['比','Ratio'],modules:[ratioBar,continued,share],generate:(r,level)=>choose(1,r,level)},
    {path:'14.3-scale-drawings',title:['比例圖','Scale Drawings'],modules:[scaleDrawing,scaleUnits],generate:(r,level)=>choose(2,r,level)},
    {path:'14.4-proportion',title:['比例','Proportion'],modules:[proportion,changeComparison],generate:(r,level)=>choose(3,r,level)}
  ]};
  if(typeof module!=='undefined'&&module.exports)module.exports={unitRate,speed,simplify,join,scaledLength,relation,percentage,shares,templates};
})(globalThis);
