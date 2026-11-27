(function (root) {
  'use strict';
  const N = root.SchoolNumbers || (typeof require === 'function' && require('./shared/number-engine'));
  const M = root.MathRenderer || (typeof require === 'function' && require('./shared/math-renderer'));
  const whole = N.frac(100);
  const rate = (part, base) => base > 0 ? N.frac(part, base) : null;
  const apply = (base, fraction) => N.calc('×', N.frac(base), fraction);
  const divide = (part, fraction) => fraction[0] ? N.calc('÷', N.frac(part), fraction) : null;
  const numeric = fraction => Number(fraction[0]) / Number(fraction[1]);
  const change = (original, current) => ({difference: current - original, fraction: rate(current - original, original)});
  const reverse = (current, signedPercent) => divide(current, N.frac(100 + signedPercent, 100));
  const discount = (marked, sale) => ({amount: marked - sale, fraction: rate(marked - sale, marked)});
  const combined = deals => change(deals.reduce((a,d) => a+d[0],0), deals.reduce((a,d) => a+d[1],0));
  const clamp = (n,min,max) => Math.max(min,Math.min(max,n));
  const number = (v,min,max) => clamp(Math.round(Number(v)||0),min,max);
  const signed = n => (n>0?'+':n<0?'−':'')+decimal(Math.abs(n));
  const decimal = n => Number.isFinite(n)?String(Number(n.toFixed(8))):'—';
  const str = n => decimal(n).replace(/^-/, '−');
  const factor = percent => '1 '+(percent<0?'−':'+')+' '+Math.abs(percent)+'%';
  const equation = f => f ? M.number(Number(f[0]), Number(f[1])) : '—';
  const money = cents => '$'+(cents/100).toFixed(2);
  const moneyExact = cents => (cents[1]>1?'≈ ':'')+money(numeric(cents));
  const percent = f => f ? equation(N.calc('×',f,whole))+'%' : '—';
  function textPercent(fraction){
    if(!fraction)return '—';
    const value=N.calc('×',fraction,whole), displayed=decimal(numeric(value));
    return (N.same(value,N.parse(displayed))?'':'≈ ')+displayed+'%';
  }
  const tones = ['#137f79','#376b9e','#95613f'];
  const aliases = {
    whole:['整體','Whole'], part:['部分','Part'], rate:['百分率','Percentage'],
    original:['原值','Original'], current:['新值','New value'],
    cost:['成本價','Cost price'], marked:['標價','Marked price'], sale:['售價','Selling price'],
    discount:['折扣率','Discount rate']
  };
  const x0=36, length=566;
  const dragValue = (x,max,step=1) => clamp(Math.round((x-x0)/length*max/step)*step,0,max);
  function bars(u, rows, max, label, reference, changeRange) {
    const refs=reference==null||!u.visible('basis')?[]:(Array.isArray(reference)?reference:[reference]);
    const scale=value=>x0+length*value/max;
    const ticks=refs.map(scale);
    const lines=ticks.map(x=>'<path data-percent-reference d="M '+x+' 36 V '+(rows.length*61+10)+'" fill="none" stroke="#384f64" stroke-width="2" stroke-dasharray="6 5"/>').join('');
    const difference=changeRange&&u.visible('basis')?(()=>{
      const from=scale(changeRange[0]),to=scale(changeRange[1]),y=rows.length*61+17;
      return '<path data-percent-change d="M '+from+' '+(y-7)+' V '+y+' H '+to+' V '+(y-7)+'" fill="none" stroke="#8a4b18" stroke-width="3"/>';
    })():'';
    const body=rows.map(([label,value,key,display,hide=!key,revealAt='calculation'],i)=>{
      const y=31+i*61, end=scale(value);
      const revealed=key||u.visible('calculation')||u.visible(revealAt);
      const readout=hide&&!u.visible('calculation')&&(key||!u.visible(revealAt))?'':display;
      return '<text x="'+x0+'" y="'+y+'" font-size="16" fill="#17283a">'+u.escape(u.text(label))+'</text>'+
        '<text x="602" y="'+y+'" text-anchor="end" font-size="17" class="math-label" fill="#17283a">'+u.escape(readout)+'</text>'+
        '<rect x="'+x0+'" y="'+(y+8)+'" width="'+length+'" height="21" rx="4" fill="#e4edf2"/>'+
        (revealed?'<rect x="'+x0+'" y="'+(y+8)+'" width="'+Math.max(0,end-x0)+'" height="21" rx="4" fill="'+tones[i%tones.length]+'"/>':'')+
        (key?'<circle data-lab-point="'+key+'" cx="'+end+'" cy="'+(y+18)+'" r="12" fill="white" stroke="'+tones[i%tones.length]+'" stroke-width="3" style="touch-action:none;cursor:ew-resize"/>':'');
    }).join('');
    return u.svg(body+'<g pointer-events="none">'+lines+difference+'</g>',u.text(label),640,rows.length*61+49);
  }
  const report=(u,math,words)=>u.reveal('calculation',['顯示百分數算式','Show percentage calculation'],['隱藏百分數算式','Hide percentage calculation'])+
    (u.visible('calculation')?'<div>'+u.math(math)+(words?'<p>'+u.escape(u.text(words))+'</p>':'')+'</div>':'');
  const basis=(u,words)=>u.reveal('basis',['顯示比較基準','Show reference quantity'],['隱藏比較基準','Hide reference quantity'])+
    (u.visible('basis')&&words?'<p>'+u.escape(u.text(words))+'</p>':'');
  const unsupported=['基準量為 0，百分率沒有定義。','A zero reference gives no defined percentage.'];
  const dragInfo=['拖動圓形手柄，或使用滑桿。','Drag a circular handle or use a slider.'];
  const relationship=['有關數量及公用尺度','Related quantities on a common scale'];

  const conversion = {
    title:['三種表示','Three representations'], initial:()=>({ticks:7500}),
    act:(s,key,value)=>key==='ticks'?{ticks:number(value,0,22000)}:s,
    move:(s,key,[x])=>key==='ticks'?{ticks:dragValue(x,22000,10)}:s,
    render(s,u){
      const f=N.frac(s.ticks,10000);
      const labels=['比例（每 10000 格代表一個整體）','Proportion (one whole per 10,000 units)'];
      return bars(u,[[['所選比例','Proportion'],s.ticks,'ticks',textPercent(f),true]],22000,relationship,[10000,20000])+
        u.range('ticks',labels,s.ticks,0,22000,10)+
        basis(u,['虛線標示一個整體及兩個整體。','The dashed lines mark one whole and two wholes.'])+
        report(u,equation(f)+' = '+str(numeric(f))+' = '+percent(f),dragInfo);
    }
  };
  const operators=[['+',['加','Add']],['−',['減','Subtract']],['×',['乘','Multiply']],['÷',['除','Divide']]];
  const operations = {
    title:['百分數四則','Operations with percentages'], initial:()=>({a:65,b:25,operation:'+'}),
    act(s,key,v){
      if(key==='operation'&&operators.some(([op])=>op===v))return {...s,operation:v};
      return ['a','b'].includes(key)?{...s,[key]:number(v,0,200)}:s;
    },
    render(s,u){
      const a=N.frac(s.a,100),b=N.frac(s.b,100),legal=s.operation!=='÷'||s.b!==0;
      return u.select('operation',['運算','Operation'],s.operation,operators)+
        u.range('a',['首個百分數（%）','First percentage (%)'],s.a,0,200)+u.range('b',['第二個百分數（%）','Second percentage (%)'],s.b,0,200)+
        report(u,s.a+'% '+s.operation+' '+s.b+'% = '+equation(a)+' '+s.operation+' '+equation(b)+(legal?' = '+equation(N.calc(s.operation,a,b)):''),
          legal?['先把兩個百分數轉成相同表示。','Write both percentages in the same form before calculating.']:
            ['第二個百分數等於 0，不能作除數。','The second percentage is zero and cannot be a divisor.']);
    }
  };

  const cases=[['rate',['求百分率','Find percentage']],['part',['求部分','Find part']],['whole',['求整體','Find whole']]];
  const proportion = {
    title:['整體、部分與百分率','Whole, part and percentage'],
    initial:()=>({base:120,part:45,p:60,mode:'rate'}),
    act(s,k,v){
      if(k==='mode'&&cases.some(([id])=>id===v))return {...s,mode:v};
      if(k==='base'||k==='part')return {...s,[k]:number(v,0,200)};
      return k==='p'?{...s,p:number(v,0,200)}:s;
    },
    move(s,k,[x]){
      return k==='base'||k==='part'?{...s,[k]:Math.min(200,dragValue(x,Math.max(220,partScale(s))))}:s;
    },
    render(s,u){
      const {a,b,f}=partValues(s),max=Math.max(220,partScale(s)),label=s.mode==='whole'?aliases.whole:aliases.part;
      const shown=f===null?null:s.mode==='rate'?N.calc('×',f,whole):s.mode==='part'?b:a;
      const barsShown=bars(u,[
        [aliases.whole,a?numeric(a):0,s.mode==='whole'?null:'base',a?str(numeric(a)):'—'],
        [aliases.part,b?numeric(b):0,s.mode==='part'?null:'part',b?str(numeric(b)):'—']
      ],max,relationship,a?numeric(a):null);
      const symbols=s.mode==='rate'?M.fraction(s.part,s.base)+' × 100%':
        s.mode==='part'?s.base+' × '+s.p+'%':s.part+' ÷ '+s.p+'%';
      const controls=(s.mode==='whole'?'':u.range('base',aliases.whole,s.base,0,200))+
        (s.mode==='part'?'':u.range('part',aliases.part,s.part,0,200))+
        (s.mode==='rate'?'':u.range('p',['已知百分率（%）','Given percentage (%)'],s.p,0,200));
      return u.select('mode',['要求的量','Find'],s.mode,cases)+barsShown+controls+
        (s.mode==='whole'?'':basis(u,['整體是比較基準（100%）。','The whole is the reference (100%).']))+
        report(u,shown===null?u.escape(u.t('未能求值','Undefined')):symbols+' = '+equation(shown)+(s.mode==='rate'?'%':''),
          shown? (s.mode==='rate'?dragInfo:label):
          s.mode==='whole'?(s.part===0?['0 是任何整體的 0%，因此無法求出唯一答案。','Zero is 0% of any whole, so the whole is undetermined.']:
            ['整體的 0% 必須等於 0。','Zero percent of a whole must equal zero.']):unsupported);
    }
  };
  function partValues(s){
    const f=s.mode==='rate'?rate(s.part,s.base):N.frac(s.p,100);
    return {f,a:s.mode==='whole'?divide(s.part,f):N.frac(s.base),b:s.mode==='part'?apply(s.base,f):N.frac(s.part)};
  }
  function partScale(s){
    const {a,b}=partValues(s);
    return Math.ceil(Math.max(a?numeric(a):0,b?numeric(b):0,220)/20)*20;
  }
  const compare = {
    title:['互換比較基準','Swap the reference'],
    initial:()=>({a:80,b:125,reference:'a'}),
    act(s,key,v){
      if(key==='reference')return v==='a'||v==='b'?{...s,reference:v}:s;
      return key==='a'||key==='b'?{...s,[key]:number(v,0,200)}:s;
    },
    move(s,key,[x]){return key==='a'||key==='b'?{...s,[key]:dragValue(x,200)}:s;},
    render(s,u){
      const comparable=s.reference==='a'?'b':'a',base=s[s.reference],amount=s[comparable];
      return bars(u,[[['長度 A','Length A'],s.a,'a',s.a+' cm'],[['長度 B','Length B'],s.b,'b',s.b+' cm']],200,relationship,base)+
        u.select('reference',['100% 的基準','Reference for 100%'],s.reference,[['a',['長度 A','Length A']],['b',['長度 B','Length B']]])+
        u.range('a',['長度 A（cm）','Length A (cm)'],s.a,0,200)+u.range('b',['長度 B（cm）','Length B (cm)'],s.b,0,200)+
        basis(u,['以長度 '+s.reference.toUpperCase()+' 作比較基準。','Use length '+s.reference.toUpperCase()+' as the reference.'])+
        report(u,base?M.fraction(amount,base)+' × 100% = '+percent(rate(amount,base)):u.escape(u.t('未能求值','Undefined')),base?dragInfo:unsupported);
    }
  };

  const changeModes=[['direct',['以原值和新值求變化','Find change from original and new']],
    ['apply',['以原值和百分變化求新值','Find new value from original and rate']],
    ['reverse',['以新值和百分變化求原值','Find original from new and rate']]];
  const transition = {
    title:['原值、變化和新值','Original, change and new value'],
    initial:()=>({original:80,current:102,p:25,mode:'direct'}),
    act(s,key,v){
      if(key==='mode'&&changeModes.some(([id])=>id===v))return {...s,mode:v};
      if(key==='p')return {...s,p:number(v,-100,150)};
      return ['original','current'].includes(key)?{...s,[key]:number(v,0,240)}:s;
    },
    move(s,key,[x]){
      return ['original','current'].includes(key)?{...s,[key]:Math.min(240,dragValue(x,transitionScale(s)))}:s;
    },
    render(s,u){
      const {a,b}=transitionValues(s),orig=a?numeric(a):null,next=b?numeric(b):null;
      const d=a?next-orig:null;
      const f=s.mode==='direct'?change(s.original,s.current).fraction:a&&orig>0?N.frac(s.p,100):null;
      const max=transitionScale(s);
      const calculation=d===null?u.escape(u.t('不能由新值求出唯一原值','The original is not uniquely determined')):
        s.mode==='apply'?str(orig)+' × ('+factor(s.p)+') = '+equation(b):
        s.mode==='reverse'?str(next)+' ÷ ('+factor(s.p)+') = '+equation(a):
        str(next)+' − '+str(orig)+' = '+signed(d)+(f?'　·　'+M.fraction(signed(d),str(orig))+' × 100% = '+percent(f):'');
      return u.select('mode',['計算方式','Find'],s.mode,changeModes)+bars(u,[
        [aliases.original,orig||0,s.mode==='reverse'?null:'original',orig===null?'—':str(orig)],
        [aliases.current,next||0,s.mode==='apply'?null:'current',str(next)]
      ],max,relationship,orig,s.mode==='direct'?[orig,next]:null)+
        (s.mode==='reverse'?'':u.range('original',aliases.original,s.original,0,240))+
        (s.mode==='apply'?'':u.range('current',aliases.current,s.current,0,240))+
        (s.mode==='direct'?'':u.range('p',['百分變化（%）','Percentage change (%)'],s.p,-100,150))+
        (s.mode==='direct'?basis(u,['以原值 '+str(orig)+' 作基準。變化量為 '+signed(d)+'。','Use '+str(orig)+' as the original reference. The change is '+signed(d)+'.']):'')+
        report(u,calculation,d===null?(s.current===0?['減至 0% 時無法辨認原值。','When 0% remains, zero does not identify the original.']:
            ['減幅為 100% 時，新值必須為 0。','A decrease of 100% requires the new value to be zero.']):
          s.mode==='apply'?['用原值乘以變化後所佔的比例。','Multiply the original by the final proportion.']:
          s.mode==='reverse'?['把新值除以變化後所佔的比例。','Divide the new value by the final proportion.']:
          f?dragInfo:unsupported);
    }
  };
  function transitionValues(s){
    const multiplier=N.frac(100+s.p,100);
    return {a:s.mode==='reverse'?reverse(s.current,s.p):N.frac(s.original),
      b:s.mode==='apply'?apply(s.original,multiplier):N.frac(s.current)};
  }
  function transitionScale(s){
    const {a,b}=transitionValues(s);
    return Math.ceil(Math.max(240,a?numeric(a):0,b?numeric(b):0)/20)*20;
  }
  const successive = {
    title:['同率先加後減','Increase then decrease by the same rate'], initial:()=>({original:100,p:30}),
    act(s,key,v){if(key==='p')return {...s,p:number(v,0,100)};return key==='original'?{...s,original:number(v,1,160)}:s;},
    move(s,key,[x]){return key==='original'?{...s,original:Math.max(1,Math.min(160,dragValue(x,320)))}:s;},
    render(s,u){
      const more=apply(s.original,N.frac(100+s.p,100));
      const final=N.calc('×',more,N.frac(100-s.p,100));
      return bars(u,[ [aliases.original,s.original,'original',str(s.original)],
        [['增加後','After increase'],numeric(more),null,str(numeric(more)),true,'basis'],
        [['再減少後','After decrease'],numeric(final),null,str(numeric(final))] ],320,relationship,s.original)+
        u.range('original',aliases.original,s.original,1,160)+u.range('p',['兩次變化使用的比率（%）','Rate used for both changes (%)'],s.p,0,100)+
        basis(u,['第一次以原值作基準，第二次以增加後的值作基準。','Use the original for the first change and the increased value for the second.'])+
        report(u,s.original+' × (1 + '+s.p+'%) × (1 − '+s.p+'%) = '+equation(final),
          ['減少時以增加後的數值為基準。','The decreased amount uses the already increased value as its reference.']);
    }
  };

  const priceModes=[['direct',['比較價格','Compare prices']],['reverse',['反求成本價','Find the cost price']]];
  const trade = {
    title:['成本價、售價和盈虧','Cost, selling price and profit or loss'],initial:()=>({base:14000,sale:17500,p:25,mode:'direct'}),
    act(s,key,v){
      if(key==='mode'&&priceModes.some(([id])=>id===v))return {...s,mode:v};
      if(key==='p')return {...s,p:number(v,-100,120)};
      return ['base','sale'].includes(key)?{...s,[key]:number(v,key==='base'?100:0,40000)}:s;
    },
    move(s,key,[x]){
      const mapped=Math.min(40000,dragValue(x,tradeScale(s),100));
      return ['base','sale'].includes(key)?{...s,[key]:key==='base'?Math.max(100,mapped):mapped}:s;
    },
    render(s,u){
      const base=s.mode==='direct'?N.frac(s.base):reverse(s.sale,s.p);
      const cents=base?numeric(base):null;
      const gain=base?s.sale-cents:null;
      const f=s.mode==='direct'?rate(gain,s.base):base&&cents>0?N.frac(s.p,100):null;
      const calculation=!base?u.escape(u.t('未能求出成本價','Cost price is not determined')):
        s.mode==='reverse'?money(s.sale)+' ÷ ('+factor(s.p)+') '+(base[1]>1n?'≈':'=')+' '+money(numeric(base)):
        money(s.sale)+' − '+moneyExact(base)+' = '+signed(gain/100)+(f?'　·　'+percent(f):'');
      return u.select('mode',['計算方式','Find'],s.mode,priceModes)+bars(u,[
        [aliases.cost,cents||0,s.mode==='direct'?'base':null,base?moneyExact(base):'—'],
        [aliases.sale,s.sale,'sale',money(s.sale)]
      ],tradeScale(s),relationship,cents,s.mode==='direct'?[cents,s.sale]:null)+(s.mode==='direct'?u.range('base',['成本價（仙）','Cost price (cents)'],s.base,100,40000):
          u.range('p',['盈虧百分率（%）','Profit or loss rate (%)'],s.p,-100,120))+
        u.range('sale',['售價（仙）','Selling price (cents)'],s.sale,0,40000)+
        (s.mode==='direct'?basis(u,['成本價是比較基準。','Cost price is the reference.']):'')+
        report(u,calculation,
          base&&s.mode==='reverse'?['售價除以成本所佔的倍數，便得成本價。','Divide the selling price by the cost-price multiplier.']:
          f?['百分率用成本價作基準。負數表示虧損。','The rate uses cost price. A negative rate is a loss.']:
          !base?(s.sale===0?['全部成本均虧損時，無法只由零售價反求成本。','A total loss yields a zero selling price and does not identify the cost price.']:
            ['虧損率為 100% 時，售價必須為零。','A 100% loss requires a selling price of zero.']):unsupported);
    }
  };
  function tradeScale(s){
    const b=s.mode==='direct'?N.frac(s.base):reverse(s.sale,s.p);
    return Math.max(40000,b?numeric(b):0);
  }
  const portfolio = {
    title:['兩件貨品的整體盈虧','Overall profit or loss on two items'],
    initial:()=>({a:10000,b:15000,c:30000,d:24000}),
    act:(s,key,v)=>Object.hasOwn(s,key)?{...s,[key]:number(v,key==='a'||key==='c'?100:0,40000)}:s,
    move(s,key,[x]){return Object.hasOwn(s,key)?this.act(s,key,dragValue(x,40000,100)):s;},
    render(s,u){
      const {a,b,c,d}=s,total=combined([[a,b],[c,d]]);
      const rows=[['a','甲的成本','Cost A'],['b','甲的售價','Sale A'],['c','乙的成本','Cost B'],['d','乙的售價','Sale B']];
      return bars(u,rows.map(([k,zh,en])=>[[zh,en],s[k],k,money(s[k])]),40000,relationship)+
        rows.map(([k,zh,en])=>u.range(k,[zh+'（仙）',en+' (cents)'],s[k],k==='a'||k==='c'?100:0,40000)).join('')+
        basis(u,['兩件貨品的總成本是 '+money(a+c)+'。','The combined cost is '+money(a+c)+'.'])+
        report(u,M.fraction(signed(total.difference/100),(a+c)/100)+' × 100% = '+percent(total.fraction),
          ['先合併成本及售價，再計算整體百分率。','Add the costs and selling prices before finding the overall rate.']);
    }
  };

  const discountModes=[['sale',['由標價求售價','Find selling price']],['marked',['由售價反求標價','Find marked price']]];
  const offer = {
    title:['成本、標價和折後售價','Cost, marked and discounted prices'],initial:()=>({cost:12000,marked:20000,sale:15000,p:25,mode:'sale'}),
    act(s,key,v){
      if(key==='mode'&&discountModes.some(([id])=>id===v))return {...s,mode:v};
      if(key==='p')return {...s,p:number(v,0,100)};
      return ['cost','marked','sale'].includes(key)?{...s,[key]:number(v,key==='sale'?0:100,40000)}:s;
    },
    move(s,key,[x]){
      if(!['cost','marked','sale'].includes(key))return s;
      return this.act(s,key,Math.min(40000,dragValue(x,offerScale(s),100)));
    },
    render(s,u){
      const {marked,sale}=offerValues(s),m=marked?numeric(marked):null,z=numeric(sale);
      const profit=N.calc('÷',N.calc('−',sale,N.frac(s.cost)),N.frac(s.cost));
      const displayProfit=textPercent(profit);
      const answer=s.mode==='sale'?sale:marked;
      const formula=marked&&m?(s.mode==='sale'?moneyExact(marked)+' × ('+factor(-s.p)+')':
          moneyExact(sale)+' ÷ ('+factor(-s.p)+')')+(answer[1]>1n?' ≈ ':' = ')+money(numeric(answer)):null;
      return u.select('mode',['計算方式','Find'],s.mode,discountModes)+bars(u,[
        [aliases.cost,s.cost,'cost',money(s.cost)],
        [aliases.marked,m||0,s.mode==='sale'?'marked':null,marked?moneyExact(marked):'—'],
        [aliases.sale,z,s.mode==='marked'?'sale':null,moneyExact(sale)]
      ],offerScale(s),relationship,m)+
        u.range('cost',['成本價（仙）','Cost price (cents)'],s.cost,100,40000)+
        (s.mode==='sale'?u.range('marked',['標價（仙）','Marked price (cents)'],s.marked,100,40000):
          u.range('sale',['售價（仙）','Selling price (cents)'],s.sale,0,40000))+
        u.range('p',['折扣率（%）','Discount rate (%)'],s.p,0,100)+
        (s.mode==='sale'?basis(u,['標價是求折扣的基準，成本價是求盈虧的基準。','Marked price is the reference for discount and cost price is the reference for profit or loss.']):'')+
        report(u,formula||u.escape(u.t('未能由售價求出折扣','Discount cannot be recovered from the selling price')),
          marked&&m?[ '折扣金額 '+moneyExact(N.calc('−',marked,sale))+'，以標價為基準。盈虧百分率 '+displayProfit+'，以成本價為基準。',
            'The discount of '+moneyExact(N.calc('−',marked,sale))+' uses marked price. The '+displayProfit+' profit/loss rate uses cost price.' ]:
            (s.p===100?(s.sale===0?['當折扣為 100% 時，售價為零，無法由此決定標價。','With a 100% discount, the zero selling price does not determine the marked price.']:
              ['折扣為 100% 時，售價必須為零。','A 100% discount requires a selling price of zero.']):
              ['標價為零時，以標價為基準的折扣率沒有定義。','With a zero marked price, a percentage discount relative to it is undefined.']));
    }
  };
  function offerValues(s){
    return {marked:s.mode==='sale'?N.frac(s.marked):reverse(s.sale,-s.p),
      sale:s.mode==='sale'?apply(s.marked,N.frac(100-s.p,100)):N.frac(s.sale)};
  }
  function offerScale(s){
    const {marked}=offerValues(s);
    return Math.max(40000,marked?numeric(marked):0);
  }

  const int=(random,min,max)=>Math.floor(random()*(max-min+1))+min;
  const choose=(types,random,level)=>types[Number.isInteger(level)?clamp(level,0,types.length-1):int(random,0,types.length-1)];
  function task(prompt, expected, solution, facts, suffix=''){
    const answer=expected[1]===1n?String(expected[0]):decimal(numeric(expected));
    return {prompt,answer,solution,expected,facts,hint:solution,feedback:solution,
      grade(input){
        let value=String(input).trim().replace(/[−–]/g,'-');
        if(suffix&&value.endsWith(suffix))value=value.slice(0,-suffix.length);
        if(facts.currency&&value.startsWith('$'))value=value.slice(1);
        const response=N.parse(value);
        return Boolean(response && N.same(response,expected));
      }};
  }
  const row=(id,title,modules,generate)=>({path:id,title,modules,generate});
  function conversionTask(random,level){
    const kind=choose(['decimal','percent','remainder'],random,level);
    const hundredth=int(random,1,220),tenth=int(random,1,9);
    if(kind==='decimal'){
      const ticks=hundredth*100+tenth*10, label=decimal(ticks/100)+'%';
      return task(['把 '+label+' 寫成小數。','Write '+label+' as a decimal.'],N.frac(ticks,10000),
        ['除以 100，將百分數寫成小數。','Divide by 100 to express the percentage as a decimal.'],{kind,ticks});
    }
    if(kind==='percent'){
      const ticks=hundredth*100+tenth*10, input=decimal(ticks/10000);
      return task(['把 '+input+' 寫成百分數。','Write '+input+' as a percentage.'],N.frac(ticks,100),
        ['乘以 100，再加上百分號。','Multiply by 100 and add the percent sign.'],{kind,ticks},'%');
    }
    const a=int(random,18,46),b=int(random,3,17);
    return task(['計算 1 − '+a+'% − '+b+'%。以小數作答。','Evaluate 1 − '+a+'% − '+b+'%. Give a decimal.'],N.frac(100-a-b,100),
      ['把兩個百分數除以 100，然後相減。','Divide each percentage by 100 before subtracting.'],{kind,a,b});
  }
  function proportionTask(random,level){
    const kind=choose(['rate','part','whole'],random,level),b=int(random,2,12),p=int(random,2,22)*5;
    const reference=20*b,portion=b*p/5;
    if(kind==='rate')return task(
      ['A 長 '+portion+' cm，B 長 '+reference+' cm。A 是 B 的百分之幾？','A is '+portion+' cm long and B is '+reference+' cm long. Express A as a percentage of B.'],
      N.frac(p), ['以 B 作分母：'+portion+' ÷ '+reference+' × 100%。','Use B as the reference: '+portion+' ÷ '+reference+' × 100%.'],{kind,reference,portion},'%');
    if(kind==='part')return task(
      ['求 '+reference+' cm 的 '+p+'%。','Find '+p+'% of '+reference+' cm.'],N.frac(portion),
      ['整體乘以百分率。','Multiply the whole by the given fraction.'],{kind,reference,p},'cm');
    return task(['某長度的 '+p+'% 是 '+portion+' cm。求原長度（cm）。','A length is '+portion+' cm after taking '+p+'% of it. Find the whole length in cm.'],
      N.frac(reference),['部分除以百分率，得到整體。','Divide the part by the given fraction to recover the whole.'],{kind,p,portion},'cm');
  }
  function changeTask(random,level){
    const kind=choose(['rate','new','original'],random,level),original=20*int(random,2,16);
    const p=int(random,1,8)*5*(random()<.5?1:-1),current=original*(100+p)/100;
    if(kind==='rate')return task(
      ['數值由 '+original+' 變為 '+current+'。求帶正負號的百分變化。','A value changes from '+original+' to '+current+'. Find the signed percentage change.'],
      N.frac(p),['用變化量除以原值，再乘以 100%。','Divide the signed change by the original value before converting to a percentage.'],{kind,original,current},'%');
    if(kind==='new')return task(
      ['原值是 '+original+'，百分變化是 '+signed(p)+'%。求新值。','The original value is '+original+' and the signed change is '+signed(p)+'%. Find the new value.'],
      N.frac(current),['新值是原值乘以 1 加上帶正負號的百分變化。','Multiply the original by one plus the signed percentage change.'],{kind,original,p});
    return task(['百分變化是 '+signed(p)+'%，新值為 '+current+'。求原值。','After a signed change of '+signed(p)+'%, the new value is '+current+'. Find the original.'],
      N.frac(original),['用新值除以最後保留的比例。','Divide the new value by the final multiplier.'],{kind,current,p});
  }
  function profitTask(random,level){
    const kind=choose(['rate','sale','combined'],random,level), cost=20*int(random,4,25),p=int(random,1,8)*5*(random()<.5?1:-1);
    const sale=cost*(100+p)/100;
    if(kind==='rate')return task(['成本是 $'+cost+'，售價是 $'+sale+'。求帶正負號的盈利或虧損百分率。',
      'Cost is $'+cost+' and the selling price is $'+sale+'. Find the signed profit or loss percentage.'],N.frac(p),
      ['差額除以成本價。','Divide the signed difference by the cost price.'],{kind,cost,sale},'%');
    if(kind==='sale')return task(['成本是 $'+cost+'，價格百分變化是 '+signed(p)+'%。求售價。',
      'Cost is $'+cost+' and the signed percentage price change is '+signed(p)+'%. Find the selling price.'],N.frac(sale),
      ['用成本價乘以 1 加上帶正負號的盈虧率。','Multiply cost by one plus the signed profit/loss rate.'],{kind,cost,p,currency:true});
    const other=cost*2,offset=15*int(random,-2,2);
    const otherSale=other*(200-p+2*offset)/200;
    return task(['兩件貨品的成本分別是 $'+cost+' 和 $'+other+'，售價分別是 $'+sale+' 和 $'+decimal(otherSale)+'。求整體帶正負號的盈虧百分率。',
      'Two items cost $'+cost+' and $'+other+' and sell for $'+sale+' and $'+decimal(otherSale)+' respectively. Find the overall signed profit or loss percentage.'],
      N.frac(offset*2,3),['先以總售價減總成本，再除以總成本。','Subtract total cost from total selling price, then divide by total cost.'],{kind,cost,sale,other,otherSale},'%');
  }
  function discountTask(random,level){
    const kind=choose(['sale','rate','marked'],random,level),marked=20*int(random,7,47),p=int(random,1,16)*5,sale=marked*(100-p)/100;
    if(kind==='sale')return task(['標價是 $'+marked+'，折扣率是 '+p+'%。求售價。','The marked price is $'+marked+' and the discount is '+p+'%. Find the selling price.'],
      N.frac(sale),['用標價乘以保留的百分率。','Multiply the marked price by the fraction that remains.'],{kind,marked,p,currency:true});
    if(kind==='rate')return task(['標價是 $'+marked+'，售價是 $'+sale+'。求折扣率。','The marked price is $'+marked+' and the selling price is $'+sale+'. Find the discount percentage.'],
      N.frac(p),['先求正的折扣金額，再除以標價。','Find the positive discount amount, then divide by the marked price.'],{kind,marked,sale},'%');
    return task(['折扣率是 '+p+'%，售價是 $'+sale+'。求標價。','The discount is '+p+'% and the selling price is $'+sale+'. Find the marked price.'],
      N.frac(marked),['以售價除以保留的百分率。','Divide the selling price by the remaining fraction.'],{kind,sale,p,currency:true});
  }
  const chapter={sections:[
    row('9.1-percentages-review',['百分數重溫','Revision on Percentages'],[conversion,operations],conversionTask),
    row('9.2-percentage-problems',['百分數簡易問題','Simple Problems on Percentages'],[proportion,compare],proportionTask),
    row('9.3-percentage-change',['百分變化','Percentage Change'],[transition,successive],changeTask),
    row('9.4-profit-and-loss',['盈利與虧損','Profit and Loss'],[trade,portfolio],profitTask),
    row('9.5-discount',['折扣','Discount'],[offer],discountTask)
  ], model:{rate,apply,divide,change,reverse,discount,combined} };
  root.S1Labs ||= {};
  root.S1Labs[9]=chapter;
  if(typeof module!=='undefined'&&module.exports)module.exports=chapter;
})(globalThis);
