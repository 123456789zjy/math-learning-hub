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
    initial:()=>({distance:90,time:12,compare:60,compareTime:6,unit:'m/s'}),
    act:(s,key,val)=>({...s,[key]:val}),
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
      const results=!u.visible('speeds')?'':formula(u,'A = '+view(speed(s.distance,s.time,s.unit))+' '+s.unit+' B = '+view(speed(s.compare,s.compareTime,s.unit))+' '+s.unit)+
        '<p>'+u.t('同一段運動的速度可以用不同單位表示。比較速度時，先用同一單位。','One speed can have different units. Compare the speeds in the same unit.')+'</p>';
      return '<div class="columns"><div>'+u.svg(tracks,['兩段可調距離','Two adjustable distances'],640,230)+
        '<p>A: '+s.distance+' m · '+s.time+' s　B: '+s.compare+' m · '+s.compareTime+' s</p>'+results+'</div><div>'+
        u.range('distance',['A 距離（米）','A distance (m)'],s.distance,1,160)+
        u.range('time',['A 時間（秒）','A time (s)'],s.time,1,40)+
        u.range('compare',['B 距離（米）','B distance (m)'],s.compare,1,160)+
        u.range('compareTime',['B 時間（秒）','B time (s)'],s.compareTime,1,40)+
        u.select('unit',['速度單位','Speed unit'],s.unit,units)+
        u.reveal('speeds',['顯示速度','Show speeds'],['隱藏速度','Hide speeds'])+'</div></div>';
    }
  };
  const rateContext={
    title:['單位率與反求','Unit rate and missing quantities'],
    initial:()=>({context:'price',quantity:84,measure:7,target:11,unknown:'amount'}),
    act:(s,key,val)=>({...s,[key]:val}),
    render(s,u){
      const context=contextWords[s.context],rate=unitRate(s.quantity,s.measure);
      const answers=s.unknown==='amount'?times(rate,single(s.target)):over(single(s.target),rate);
      return '<div class="columns"><div><p>'+u.text(context[0])+' '+s.quantity+' · '+u.text(context[1])+' '+s.measure+'</p>'+
        (u.visible('rate')?formula(u,s.quantity+' ÷ '+s.measure+' = '+view(rate)+' '+u.text(context[3])):'')+
        (u.visible('amount')?formula(u,s.unknown==='amount'?view(rate)+' × '+s.target+' = '+view(answers):s.target+' ÷ '+view(rate)+' = '+view(answers)):'')+
        '<p>'+u.t('先比較兩個已知數量，再找每單位的量。','Compare the given quantities, then find the amount per unit.')+'</p></div><div>'+
        u.select('context',['情境','Context'],s.context,contexts)+
        u.range('quantity',context[0],s.quantity,1,160)+u.range('measure',context[1],s.measure,1,40)+
        u.select('unknown',['所求','Find'],s.unknown,[['amount',context[0]],['measure',context[1]]])+
        u.range('target',s.unknown==='amount'?context[2]:context[0],s.target,1,100)+
        u.reveal('rate',['顯示單位率','Show unit rate'],['隱藏單位率','Hide unit rate'])+
        u.reveal('amount',['顯示所求數量','Show missing quantity'],['隱藏所求數量','Hide missing quantity'])+'</div></div>';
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
  // Four rows share one unit length even when the factor changes.
  const ratioOrigin=88,ratioUnit=6.5;
  function comparisonBars(u,original,changed,showValues){
    const rows=[...original,...changed].map((n,i)=>{
      const y=40+36*i+(i>=2?34:0),edge=ratioOrigin+n*ratioUnit,letter=i%2?'B':'A';
      const colour=i%2?'var(--lab-primary)':'var(--lab-accent)';
      const marks=Array.from({length:n-1},(_,index)=>{
        const x=ratioOrigin+(index+1)*ratioUnit;
        return '<path d="M'+x+' '+y+'v20" stroke="var(--lab-paper)" stroke-width=".8"/>';
      }).join('');
      return '<text x="56" y="'+(y+15)+'">'+letter+'</text>'+
        '<rect data-ratio-row="'+i+'" x="'+ratioOrigin+'" y="'+y+'" width="'+n*ratioUnit+'" height="20" fill="'+colour+'"/>'+marks+
        (i<2||showValues?'<text x="'+(edge+9)+'" y="'+(y+15)+'">'+n+'</text>':'')+
        (i<2?'<circle cx="'+edge+'" cy="'+(y+10)+'" r="15" tabindex="0" data-lab-point="'+(i===0?'a':'b')+
          '" data-step="'+ratioUnit+'" fill="transparent" aria-label="'+u.escape(u.t('調整原來份數','Adjust original share')+' '+letter)+'"/>':'');
    }).join('');
    return u.svg('<text x="28" y="25">'+u.t('原來','Original')+'</text><text x="28" y="127">'+
      u.t('改變後','Changed')+'</text>'+rows,['以同一標尺比較原來和改變後的比','Original and changed ratios on one scale'],600,219);
  }

  const ratioBar={
    title:['等值比與比例條','Equivalent ratios and bars'],
    initial:()=>({a:3,b:5,factor:2,compare:'parts',change:'multiply'}),
    act:(s,key,val)=>({...s,[key]:val}),
    move(s,key,[x]){
      return {...s,[key]:clip(Math.round((x-ratioOrigin)/ratioUnit),1,12)};
    },
    render(s,u){
      const a=s.a,b=s.b,n=s.factor,parts=s.compare==='parts',stretch=s.change==='multiply';
      const changed=stretch?[a*n,b*n]:[a+n,b+n];
      const original=parts?[a,b]:[a,a+b],result=parts?changed:[changed[0],changed[0]+changed[1]];
      const equal=original[0]*result[1]===original[1]*result[0];
      return '<div class="columns"><div>'+comparisonBars(u,[a,b],changed,u.visible('parts'))+
        (u.visible('parts')?'<p data-ratio-parts>'+u.t('改變後的份數','Parts after the change')+' · A = '+changed[0]+' · B = '+changed[1]+'</p>':'')+
        (u.visible('comparison')?'<div data-ratio-comparison>'+formula(u,original.join(' : ')+(equal?' = ':' ≠ ')+result.join(' : '))+'</div>':'')+
        '<p>'+u.t(parts?'比較兩個部分。':'整體包含 A 和 B。',parts?'Compare the two parts.':'The whole contains A and B.')+
        ' '+u.t('觀察同乘和同加後的結果。','Compare what happens after multiplication or addition.')+'</p></div><div>'+
        u.range('a','A',a,1,12)+u.range('b','B',b,1,12)+u.range('factor',['改變量','Change amount'],n,1,6)+
        u.select('change',['改變兩個部分','Change both parts'],s.change,[['multiply',['同乘','Multiply both']],['add',['同加','Add to both']]])+
        u.select('compare',['比較','Compare'],s.compare,[['parts',['部分比部分','Part to part']],['whole',['部分比整體','Part to whole']]])+
        '<div class="controls">'+u.reveal('parts',['揭示改變後的份數','Reveal the changed parts'],['隱藏改變後的份數','Hide the changed parts'])+
        u.reveal('comparison',['比較兩個比','Compare the two ratios'],['隱藏比的比較','Hide the ratio comparison'])+'</div></div></div>';
    }
  };
  const continued={
    title:['先對齊再合併連比','Align the shared part'],
    initial:()=>({a:2,b:3,c:4,d:7,shared:'1'}),
    act(s,key,val){return {...s,[key]:val};},
    render(s,u){
      const idx=Number(s.shared), shared='ABC'[idx],unique=[...'ABC'].filter(x=>x!==shared);
      const result=join([s.a,s.b],[s.c,s.d],idx);
      return '<div class="columns"><div>'+formula(u,unique[0]+' : '+shared+' = '+s.a+' : '+s.b+' '+shared+' : '+unique[1]+' = '+s.c+' : '+s.d)+
        (!u.visible('alignment')?formula(u,shared+': '+s.b+' ≟ '+s.c)+
          '<p>'+u.t('把兩組比的共同一項變成相同份數。','Make the shared part equal in both ratios.')+'</p>':
          formula(u,unique[0]+' : '+shared+' = '+(s.a*result.common/s.b)+' : '+result.common+' '+shared+' : '+unique[1]+' = '+result.common+' : '+(s.d*result.common/s.c))+
          bars(u,result.ordered,['共同項對齊後的比例條','Ratios aligned on their shared part']))+
          (u.visible('combined')?formula(u,'A : B : C = '+result.ratio.join(' : ')):'')+'</div><div>'+
        u.select('shared',['共同項','Shared part'],s.shared,[['0','A'],['1','B'],['2','C']])+
        u.range('a',unique[0],s.a,1,8)+u.range('b',shared+' (1)',s.b,1,8)+u.range('c',shared+' (2)',s.c,1,8)+u.range('d',unique[1],s.d,1,8)+
        u.reveal('alignment',['對齊共同項','Align shared part'],['隱藏對齊','Hide alignment'])+
        u.reveal('combined',['顯示連比','Show combined ratio'],['隱藏連比','Hide combined ratio'])+'</div></div>';
    }
  };
  const sharingModes=[['total',['已知總量','Given total']],['part',['已知 A 的份量','Given the amount for A']],['difference',['已知 A、B 的差','Given the difference between A and B']]];
  function shares(a,b,c,unit,given){
    const count=given==='total'?a+b+c:given==='part'?a:Math.abs(a-b);
    return {count,amount:count*unit,parts:[a*unit,b*unit,c*unit]};
  }
  const share={
    title:['用比分享','Sharing in a ratio'],
    initial:()=>({a:3,b:5,c:2,amount:90,given:'total'}),
    act:(s,key,value)=>({...s,[key]:value}),
    render(s,u){
      const {count}=shares(s.a,s.b,s.c,1,s.given),{amount}=s;
      const part=n=>view(N.frac(amount*n,count)),showUnit=u.visible('unit'),showShares=u.visible('shares');
      const results=count===0?(showUnit||showShares?'<p>'+u.t('A、B 份數相同，兩者的差必須是零。所給的正數差與這個比不相容。','A and B have equal shares, so their difference must be zero. The given positive difference is incompatible with this ratio.')+'</p>':''):
        (showUnit?'<div data-ratio-unit>'+formula(u,u.t('每份','Per part')+' · '+amount+' ÷ '+count+' = '+part(1))+'</div>':'')+
        (showShares?'<div data-ratio-shares>'+formula(u,'A = '+part(s.a)+' B = '+part(s.b)+' C = '+part(s.c))+'</div>':'');
      return '<div class="columns"><div>'+bars(u,[s.a,s.b,s.c],['各部分的份數','Number of parts in each share'])+
        formula(u,u.text(sharingModes.find(m=>m[0]===s.given)[1])+' = '+amount)+results+'</div><div>'+
        u.range('a','A',s.a,1,9)+u.range('b','B',s.b,1,9)+u.range('c','C',s.c,1,9)+u.range('amount',['已知數量','Given amount'],s.amount,1,180)+
        u.select('given',['已知條件','Given information'],s.given,sharingModes)+
        '<div class="controls">'+u.reveal('unit',['揭示每份的量','Reveal the amount per part'],['隱藏每份的量','Hide the amount per part'])+
        u.reveal('shares',['顯示各部分','Show shares'],['隱藏各部分','Hide shares'])+'</div></div></div>';
    }
  };

  const scaleDrawing={
    title:['比例尺與面積','Scale drawings and area'],
    initial:()=>({length:12,width:8,numerator:1,denominator:2}),
    act:(s,key,val)=>({...s,[key]:val}),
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
        '<p>'+u.t('原物尺寸','Actual dimensions')+' · '+length+' cm × '+width+' cm</p>'+
        (u.visible('lengths')?formula(u,'('+length+' cm) × ('+width+' cm) → ('+view(l)+' cm) × ('+view(w)+' cm)')+
          formula(u,u.t('比例圖 : 原物','Drawing : actual')+' = '+simplify([numerator,denominator]).join(' : ')):'')+
        (u.visible('areas')?formula(u,u.t('原面積','Actual area')+' = '+length*width+' cm<sup>2</sup> '+u.t('圖面積','Drawing area')+' = '+view(times(l,w))+' cm<sup>2</sup>'):'')+
        '</div><div>'+u.range('length',['原長（厘米）','Actual length (cm)'],length,1,20)+
        u.range('width',['原闊（厘米）','Actual width (cm)'],width,1,15)+
        u.range('numerator',['比例圖份數','Drawing parts'],numerator,1,10)+
        u.range('denominator',['原物份數','Actual parts'],denominator,1,10)+
        u.reveal('lengths',['顯示比例尺和圖上尺寸','Show the scale and drawing dimensions'],['隱藏圖上尺寸','Hide drawing dimensions'])+
        u.reveal('areas',['顯示面積','Show areas'],['隱藏面積','Hide areas'])+'</div></div>';
    }
  };
  const scaleUnits={
    title:['跨單位比例尺','Scaling across units'],
    initial:()=>({drawn:5,actual:40,unit:'m'}),
    act:(s,key,val)=>({...s,[key]:val}),
    render(s,u){
      const factor=s.unit==='m'?100:100000;
      const actualCm=s.actual*factor;
      return '<div class="columns"><div><p>'+u.t('圖上長度','Drawing length')+' '+s.drawn+' cm · '+u.t('實際長度','Actual length')+' '+s.actual+' '+s.unit+'</p>'+
        (u.visible('conversion')?formula(u,s.actual+' '+s.unit+' = '+actualCm+' cm'):'')+
        (u.visible('scale')?formula(u,s.drawn+' : '+actualCm+' = 1 : '+view(N.frac(actualCm,s.drawn))):'')+
        '<p>'+u.t('比較同一方向的長度。先把兩個長度寫成同一單位。','Compare corresponding lengths in the same unit before writing the scale.')+'</p></div><div>'+
        u.range('drawn',['圖上長度（厘米）','Length on drawing (cm)'],s.drawn,1,20)+
        u.range('actual',['實際長度','Actual length'],s.actual,1,100)+
        u.select('unit',['實際長度單位','Actual length unit'],s.unit,[['m','m'],['km','km']])+
        u.reveal('conversion',['顯示單位換算','Show unit conversion'],['隱藏單位換算','Hide unit conversion'])+
        u.reveal('scale',['顯示比例尺','Show scale'],['隱藏比例尺','Hide scale'])+'</div></div>';
    }
  };

  const relationModes=[['direct',['正比例','Direct proportion']],['inverse',['反比例','Inverse proportion']],['fee',['加固定費用','Add a fixed fee']]];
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
        (u.visible('guides')?'<path data-proportion-guides d="M58 '+height+'H'+pos+'V245" stroke="var(--lab-muted)" fill="none" stroke-dasharray="4 4"/>':'')+
        '<circle data-lab-point="point" tabindex="0" data-step="41" aria-label="'+u.escape(u.t('改變 x','Change x'))+'" r="18" cx="'+pos+'" cy="'+height+'" fill="transparent"/>'+
        '<circle r="7" cx="'+pos+'" cy="'+height+'" fill="var(--lab-primary)" pointer-events="none"/>'+
        (![4,8,12].includes(s.x)?'<text x="'+pos+'" y="268" text-anchor="middle" class="math-label">'+s.x+'</text>':''), ['可拖動點的比例圖像','Proportion graph with a draggable point'],620,282);
      const invariant=s.kind==='inverse'?'<i>x</i><i>y</i> = '+view(times(single(s.x),y)):'<i>y</i> ÷ <i>x</i> = '+view(over(y,single(s.x)));
      const eq=s.kind==='inverse'?'<i>x</i><i>y</i> = '+s.k:s.kind==='direct'?'<i>y</i> = '+s.k+'<i>x</i>':'<i>y</i> = '+s.k+'<i>x</i> + 5';
      const xValues=[Math.max(1,s.x-1),s.x,Math.min(13,s.x+1)].filter((n,i,a)=>a.indexOf(n)===i);
      const inverse=s.kind==='inverse';
      const evidence=u.visible('evidence')?'<tr data-proportion-evidence><th scope="row">'+
        (inverse?'<i>x</i> × <i>y</i>':'<i>y</i> ÷ <i>x</i>')+'</th>'+xValues.map(x=>{
          const output=relation(s.kind,x,s.k);
          return '<td class="math">'+view(inverse?times(single(x),output):over(output,single(x)))+'</td>';
        }).join('')+'</tr>':'';
      const table='<table class="upper-table" style="border-spacing:.7rem .25rem"><tbody><tr><th scope="row"><i>x</i></th>'+xValues.map(x=>'<td>'+x+'</td>').join('')+
        '</tr><tr><th scope="row"><i>y</i></th>'+xValues.map(x=>'<td class="math">'+view(relation(s.kind,x,s.k))+'</td>').join('')+
        '</tr>'+evidence+'</tbody></table>';
      const conclusion=inverse?u.t('兩量的乘積保持不變。','The product of the two quantities stays constant.'):
        s.kind==='direct'?u.t('兩量的比值保持不變。','The quotient of the two quantities stays constant.'):
          u.t('加上固定費用後，比值隨 x 改變。','With a fixed fee, the quotient changes with x.');
      return '<div class="columns"><div>'+figure+table+(u.visible('invariant')?'<div data-proportion-invariant>'+formula(u,eq+' '+invariant)+'<p>'+conclusion+'</p></div>':'')+'</div><div>'+
        u.select('kind',['關係','Relationship'],s.kind,relationModes)+u.range('x','x',s.x,1,12)+u.range('k',['參數','Parameter'],s.k,1,9)+
        '<div class="controls">'+u.reveal('guides',['顯示讀值輔助線','Show reading guides'],['隱藏讀值輔助線','Hide reading guides'])+
        u.reveal('evidence',inverse?['比較各組乘積','Compare products']:['比較各組比值','Compare quotients'],['隱藏比較','Hide the comparison'])+
        u.reveal('invariant',['揭示關係式與結論','Reveal the equation and conclusion'],['隱藏結論','Hide the conclusion'])+'</div>'+
        '<p>'+u.t(s.kind==='inverse'?'改變 x，比較不同組數值的乘積。':'改變 x，比較不同組數值的商。',s.kind==='inverse'?'Vary x and compare the products across different pairs.':'Vary x and compare the quotients across different pairs.')+'</p></div></div>';
    }
  };
  function comparisonScale(s) {
    // Both outlines use one scale throughout a percentage-change drag.
    return Math.min(480 / (2 * s.x), 200 / (2 * s.area / s.x));
  }

  const changeComparison={
    title:['固定面積與百分變化','Fixed area and percentage change'],
    initial:()=>({x:8,area:60,change:0}),
    act:(s,key,val)=>({...s,[key]:val}),
    move(s,key,[x]){
      if(key!=='changedWidth')return s;
      const ratio=(x-64)/(comparisonScale(s)*s.x);
      const change=clip(5*Math.round((ratio-1)*20),-50,100);
      return change===s.change?s:{...s,change};
    },
    render(s,u){
      const factor=N.frac(100+s.change,100);
      const initialHeight=N.frac(s.area,s.x);
      const newWidth=times(single(s.x),factor);
      const newHeight=over(initialHeight,factor);
      const scale=comparisonScale(s),left=64,bottom=226;
      function outline(width,height,original){
        const style=original?'stroke="var(--lab-ink)" stroke-dasharray="7 5" fill="none"':
          'stroke="var(--lab-accent)" fill="var(--lab-metric)"';
        return '<rect data-area-outline="'+(original?'original':'changed')+'" x="'+left+'" y="'+(bottom-height*scale)+'" width="'+width*scale+'" height="'+height*scale+'" '+style+' stroke-width="2.5"/>';
      }
      const end=left+scalar(newWidth)*scale,mid=bottom-scalar(newHeight)*scale/2;
      const plot=u.svg(outline(scalar(newWidth),scalar(newHeight),false)+outline(s.x,scalar(initialHeight),true)+
        '<path d="M'+end+' '+(bottom-scalar(newHeight)*scale)+'V'+bottom+'" data-lab-point="changedWidth" stroke="transparent" stroke-width="18"/>'+
        '<circle cx="'+end+'" cy="'+mid+'" r="7" fill="var(--lab-accent)"/>'+
        '<circle cx="'+end+'" cy="'+mid+'" r="17" fill="transparent" tabindex="0" data-lab-point="changedWidth" data-step="'+(scale*s.x/20)+'" aria-label="'+
        u.escape(u.t('拖動改變後的寬','Drag the changed width'))+'"/>',
        ['同面積長方形的寬和高','Widths and heights of equal-area rectangles'],576,247);
      const legend=s.change===0?u.t('兩個長方形重合。','The two rectangles coincide.'):
        u.t('虛線為原來的長方形，實線為改變後的長方形。','Dashed outline: original. Solid outline: changed.');
      const dimensions=formula(u,u.t('原來','Original')+'　'+s.x+' × '+view(initialHeight)+'　'+
        u.t('改變後','Changed')+'　'+view(newWidth)+' × '+view(newHeight));
      const changes=u.visible('percent')?formula(u,u.t('寬的變化','Change in width')+' = '+view(percentage('direct',s.change))+'%')+
        formula(u,u.t('定面積長方形的高','Height at fixed area')+'　('+view(newHeight)+' − '+view(initialHeight)+') ÷ '+view(initialHeight)+' × 100% = '+view(percentage('inverse',s.change))+'%'):'';
      return '<div class="columns"><div>'+plot+'<p>'+legend+'</p>'+dimensions+
        (u.visible('area')?formula(u,s.x+' × '+view(initialHeight)+' = '+view(newWidth)+' × '+view(newHeight)+' = '+s.area):'')+
        changes+'</div><div>'+
        u.range('x',['原來的寬','Original width'],s.x,3,18)+u.range('area',['固定面積','Fixed area'],s.area,15,90)+
        u.range('change',['寬的百分變化','Percentage change in width'],s.change,-50,100,5)+
        '<p>'+u.t('拖動實線右邊。寬增加四分之一，要保持面積，高會減少四分之一嗎？','Drag the right edge. If the width grows by a quarter, must the height shrink by a quarter to preserve area?')+'</p>'+
        u.reveal('area',['顯示面積關係','Show the area relationship'],['隱藏面積關係','Hide the area relationship'])+
        u.reveal('percent',['顯示百分變化','Show percentage changes'],['隱藏百分變化','Hide percentage changes'])+'</div></div>';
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
