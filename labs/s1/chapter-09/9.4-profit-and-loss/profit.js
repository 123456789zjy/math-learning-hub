(function(root) {
  'use strict';
  const chapter = root.S1Labs?.[9] || require('../../../../assets/s1-chapter-09');
  const N = root.SchoolNumbers || require('../../../../assets/shared/number-engine');
  const M = root.MathRenderer || require('../../../../assets/shared/math-renderer');

  // State holds the editable givens only. Convert decimal dollars and percentage
  // points to rationals before any arithmetic. No rounding on the way to a total.
  const hundred = N.frac(100);
  const add = (a,b) => N.calc('+',a,b), sub = (a,b) => N.calc('−',a,b);
  const mul = (a,b) => N.calc('×',a,b), div = (a,b) => N.calc('÷',a,b);
  const abs = ([n,d]) => [n<0n?-n:n,d];
  const numeric = ([n,d]) => Number(n)/Number(d);
  const fits = (f,decimalPlaces) => f && (10n**BigInt(decimalPlaces))%f[1]===0n;
  function account(base,sale) {
    const diff=sub(sale,base);
    return {base,sale,diff,rate:base[0] ? mul(div(diff,base),hundred) : null};
  }
  function solve(s) {
    const sale=N.parse(s.sale), base=N.parse(s.base);
    if(s.mode==='direct')return account(base,sale);
    if(s.mode==='amount') {
      const cost=(s.direction==='loss'?add:sub)(sale,N.parse(s.delta));
      return cost[0]<=0n ? {status:'cost'} : account(cost,sale);
    }
    const rate=N.parse(s.p);
    if(rate[0]<-100n*rate[1])return {status:'excess'};
    const factor=div(add(hundred,rate),hundred);
    if(s.mode==='apply')return base[0] ? account(base,mul(base,factor)) : {status:'zeroBase'};
    const delta=s.mode==='delta';
    const amount=delta ? N.parse(s.delta) : sale;
    const part=delta ? div(abs(rate),hundred) : factor;
    if(!part[0])return {status:amount[0]?'none':'many'};
    if(!amount[0])return {status:'zero'};
    const cost=div(amount,part);
    return account(cost,delta ? mul(cost,factor) : sale);
  }
  function combined(first,second) {
    if(first.status) {
      // A zero sale at a 100% loss permits any positive cost. With another
      // zero sale, every possible combined cost still gives the same rate.
      const fixedRate=first.status==='many' && !second.sale[0] ? N.frac(-100) : null;
      return {first,second,status:first.status,fixedRate};
    }
    const total=account(add(first.base,second.base),add(first.sale,second.sale));
    return {first,second,total};
  }
  const pair = s => combined(solve({mode:s.mode,base:s.a,sale:s.b,p:s.p}),
    solve({mode:'direct',base:s.c,sale:s.d}));
  function equalPair(s) {
    const single = p => solve({mode:s.mode==='sale'?'reverse':'apply',sale:s.price,base:s.price,p});
    return combined(single(s.p),single(-s.p));
  }

  const cost=['成本價','Cost price'],sale=['售價','Selling price'],delta=['盈虧額','Profit or loss'];
  const names={base:cost,sale,delta,a:['甲成本','Cost A'],b:['甲售價','Sale A'],c:['乙成本','Cost B'],d:['乙售價','Sale B'],
    p:['帶號盈虧率','Signed rate']};
  const sameCost=['同成本','Equal costs'],sameSale=['同售價','Equal sales'];
  const directModes=[['direct',['求盈虧率','Find the rate']],['reverse',['反求成本','Find cost']]];
  const pairModes=[['direct',['已知甲成本','Given cost A']],['reverse',['反求甲成本','Find cost A']]];
  const hiddenModes=[['reverse',['售價與率','Sale & rate']],['delta',['盈虧額與率','Gain/loss & rate']],
    ['apply',['成本與率','Cost & rate']],['amount',['售價與盈虧額','Sale & gain/loss']]];
  const equalModes=[['sale',sameSale],['cost',sameCost]];
  const fields={direct:['base','sale'],reverse:['sale','p'],delta:['delta','p'],apply:['base','p'],amount:['sale','delta']};
  const defaults={direct:{base:140,sale:175},reverse:{sale:180,p:-25},delta:{delta:180,p:-25},
    amount:{sale:180,delta:60,direction:'loss'},apply:{base:240,p:-25}};
  const bounds = (key,together=false) => key==='price'?[.01,400,.01]:
    key==='p' ? (together?[0,90,.1]:[-100,120,.1]) : [0,400,.01];

  // A change of question keeps the actual deal, or offers a clearly named new
  // example. In particular, never recall a percentage from a previous example.
  function convert(s,mode,group) {
    const tx=group ? pair(s).first : solve(s);
    if(tx.status || !tx.rate)return {...s,pending:mode,reason:'unknown'};
    const known={base:tx.base,sale:tx.sale,p:tx.rate,delta:abs(tx.diff)};
    const out={mode};
    for(const key of fields[mode]) {
      const f=known[key], [min,max]=bounds(key);
      if(!fits(f,key==='p'?1:2))return {...s,pending:mode,reason:key==='p'?'rate':'cent'};
      if(f[0]<BigInt(min)*f[1] || f[0]>BigInt(max)*f[1])return {...s,pending:mode,reason:'range'};
      out[key]=numeric(f);
    }
    if(mode==='amount')out.direction=tx.diff[0]<0n?'loss':'gain';
    if(group)return mode==='direct'?{mode,a:out.base,b:out.sale,c:s.c,d:s.d}:{mode,p:out.p,b:out.sale,c:s.c,d:s.d};
    return out;
  }
  const clean = ({pending,reason,...s})=>s;
  function act(s,key,value) {
    const together='price' in s, group='b' in s;
    if(key==='mode' && value!==s.mode) {
      if(together)return {...s,mode:value};
      return convert(s,value,group);
    }
    if(key==='cancel')return clean(s);
    if(key==='fresh' && s.pending) {
      const mode=s.pending;
      if(group)return {...(mode==='direct'?{a:100}:{p:50}),mode,b:150,c:s.c,d:s.d};
      return {mode,...defaults[mode]};
    }
    if(key==='even')return {...clean(s),sale:s.base};
    if(key==='repurpose')return s.mode==='reverse'?{mode:'delta',delta:s.sale,p:s.p}:
      {mode:'reverse',sale:s.delta,p:s.p};
    if(key==='direction') {
      if(s.mode==='amount')return {...clean(s),direction:value};
      if(!s.p || (value==='loss' && s.p>100))return s;
      return {...clean(s),p:(value==='loss'?-1:1)*Math.abs(s.p)};
    }
    if(!Object.hasOwn(s,key)||typeof s[key]!=='number')return s;
    const [lo,hi]=bounds(key,together);
    if(!fits(N.parse(value),key==='p'?1:2)||value<lo||value>hi||s[key]===Number(value))return s;
    return {...clean(s),[key]:Number(value)};
  }
  const start=112, span=416, width=640;
  const xFor = n=>start+n*span/400;
  const manual={
    act,fromDragStart:true,resultKeys:['basis','difference','calculation'],
    clearRevealsOnChange:(a,b)=>a.mode!==b.mode || a.pending!==b.pending,
    move(s,key,[x]){
      if(key==='twin')key='price';
      const [lo,hi]=bounds(key);
      const value=(x-start)*400/span;
      const other={sale:'base',base:'sale',a:'b',b:'a',c:'d',d:'c'}[key];
      const snap=s[other]!==undefined && Math.abs(s[other]-value)<.5;
      return act(s,key,snap?s[other]:Math.max(lo,Math.min(hi,Math.round(value))));
    },
    dropAt:(key,[x,y])=>x>=0 && x<=width && y>=-18 && y<=68
  };

  const sign=(n,plus)=>n<0n?'−':plus&&n>0n?'+':'';
  function money(f,plus=false) {
    const cents=N.scaledRounded(abs(f),2);
    return sign(cents===0n?0n:f[0],plus)+'$'+(cents/100n)+'.'+String(cents%100n).padStart(2,'0');
  }
  const cash=n=>money(N.parse(n));
  const unit=html=>'<span class="s94-unit">'+html+'</span>';
  function exact(f,plus=false) {
    return unit(fits(f,2)?money(f,plus):sign(f[0],plus)+'$'+M.fraction(...abs(f)));
  }
  const paid=(f,plus=false)=>exact(f,plus)+(fits(f,2)?'':' '+unit('≈ '+money(f,plus)));
  function percent(f,plus=false) {
    return sign(f[0],plus)+(fits(f,4)?numeric(abs(f)):M.fraction(...abs(f)))+'%';
  }
  const factor=p=>'(1 '+(p<0?'−':'+')+' '+Math.abs(p)+'%)';
  const signedP=p=>percent(N.parse(p),true);
  const roundedNote=(u,...txs)=>txs.some(t=>!fits(t.base,2)||!fits(t.sale,2)) ?
    '<small>'+u.t('理論值有不足一仙的部分，不能以整仙準確支付。只在最後取近似值。',
    'The exact amount includes a fraction of a cent. Round only the final payment.')+'</small>':'';
  const issueText={
    rate:['原率不能以 0.1% 的步幅準確輸入。','The rate cannot be entered exactly in steps of 0.1%.'],
    cent:['換題所需的金額不能用整仙表示。','The required price is not a whole number of cents.'],
    range:['新題所需數值超出輸入範圍。','The required value is outside the input range.'],
    unknown:['原交易未能確定正成本和盈虧率。','The deal does not give a unique positive cost and rate.']
  };
  function problem(u,s,status) {
    const byDelta=s.mode==='delta';
    if(status==='many')return byDelta ? u.t('差額是零，盈虧率也是零。任何正成本都可回本，成本不唯一。',
      'Zero gain at 0% fits any positive cost. The cost is not unique.') :
      u.t('蝕去全部成本，售價為零。任何正成本都符合，成本不唯一。',
      'A 100% loss leaves a zero sale. Any positive cost works. The cost is not unique.');
    if(status==='none')return byDelta ? u.t('零盈虧率只可對應零差額。沒有符合的成本。','At 0% the difference must be zero. No solution.') :
      u.t('蝕去全部成本，售價必為零。正售價無解。','A 100% loss leaves nothing. A positive selling price is impossible.');
    if(status==='zero')return byDelta ? u.t('非零百分率乘正成本，差額不能為零。無解。','A nonzero rate on a positive cost cannot give zero change. No solution.') :
      u.t('仍保留部分成本，售價不能為零。沒有符合的正成本。','A positive portion remains. A zero sale cannot come from a positive cost.');
    if(status==='cost')return u.t('倒推的成本不大於零。請檢查所給的盈虧額，無法求有效盈虧率。','These amounts imply a zero or negative cost. There is no valid rate.');
    return u.t('需要正成本才能套用盈虧率。','A given rate requires a positive cost.');
  }
  function rateLine(u,t) {
    if(!t.rate)return u.t('成本是零，不能除以零。盈虧率沒有定義。','Cost is zero. Division by zero is undefined, so there is no rate.');
    return u.math(M.fraction(exact(t.diff,true),exact(t.base))+' × 100% = '+unit(percent(t.rate,true)));
  }
  function description(u,t) {
    const d=t.diff[0];
    if(!d)return u.t('回本','Break even');
    const name=d<0n?u.t('虧損','Loss'):u.t('盈利','Profit');
    return name+' '+exact(abs(t.diff))+(t.rate?' · '+(d<0n?u.t('虧損率','Loss rate'):u.t('盈利率','Profit rate'))+
      ' '+percent(abs(t.rate)):'');
  }

  // One shared ruler. Stretch the x scale only, leaving labels and tag sizes in
  // CSS pixels. Unknowns get a blank row, never an invisible tag at the answer.
  const px=x=>x/width*100+'%';
  const ink={cost:'#096b61',sale:'#2d5e9d',change:'#934a0b'};
  function tag(u,row,x,y) {
    const [min,max]=bounds(row.key==='twin'?'price':row.key);
    return '<svg x="'+px(x)+'" y="'+y+'" width="1" height="1" overflow="visible">'+
      '<path d="M-42 -14 Q-42 -18 -38 -18 H38 Q42 -18 42 -14 V14 Q42 18 38 18 H5 L0 23 L-5 18 H-38 Q-42 18 -42 14Z" fill="'+ink[row.tone]+'"/>'+
      '<path d="M-37 -8 v16 M37 -8 v16" stroke="white" stroke-opacity=".55" stroke-width="1.5" stroke-dasharray="2 2"/>'+
      '<text class="math-label s94-price" y="6" text-anchor="middle">'+cash(row.n)+'</text></svg>'+
      '<svg width="100%" y="'+(y-24)+'" height="48" viewBox="0 0 640 48" preserveAspectRatio="none">'+
      '<g transform="translate('+x+' 0)"><rect data-lab-grip data-lab-point="'+row.key+'" data-x="'+x+'" data-y="24" data-step="'+(span/400)+'" '+
      'x="-110" y="0" width="220" height="48" fill="transparent" tabindex="0" role="slider" '+
      'aria-label="'+u.escape(u.t('拖動','Drag')+' '+u.text(row.name))+'" aria-valuemin="'+min+'" aria-valuemax="'+max+'" aria-valuenow="'+row.n+'"/></g></svg>';
  }
  function ruler(u,rows,title) {
    const pitch=rows.length===4?70:76;
    const height=rows.length*pitch+38;
    const grid=Array.from({length:17},(_,i)=>{
      const x=px(start+span*i/16);
      const major=i%4===0;
      return '<line x1="'+x+'" x2="'+x+'" y1="'+(major?3:height-32)+'" y2="'+(height-28)+'" stroke="'+
        (major?'#cadbe4':'#8aa2ba')+'" stroke-dasharray="'+(major?'3 4':'none')+'"/>'+
        (major?'<text x="'+x+'" y="'+(height-7)+'" class="math-label s94-tick" text-anchor="middle">$'+i*25+'</text>':'');
    }).join('');
    const lanes=rows.map((row,i)=>{
      const y=47+pitch*i, x=xFor(row.n);
      const line=(a,b,z,stroke,thickness=1)=>'<line x1="'+px(a)+'" x2="'+px(b)+'" y1="'+z+'" y2="'+z+
        '" stroke="'+stroke+'" stroke-width="'+thickness+'"/>';
      let marks='';
      if(row.key) {
        marks=line(start,start+span,y,'#d7e3ed',3)+line(start,x,y,ink[row.tone],4)+tag(u,row,x,y);
        if(row.from!==undefined) {
          const a=xFor(row.from),b=x,tip=Math.sign(b-a)*Math.min(8,Math.abs(b-a)*.46);
          marks+='<svg y="'+(y+15)+'" width="100%" height="22" viewBox="0 0 640 22" preserveAspectRatio="none">'+
            '<path data-s94-difference d="'+(a===b?'M '+a+' 5 v12':'M '+a+' 11 H '+b+' m '+(-tip)+' -5 L '+b+' 11 l '+(-tip)+' 5')+
            '" fill="none" stroke="'+ink.change+'" stroke-width="3" stroke-linecap="round"/></svg>';
        }
      }
      return '<g data-s94-role="'+(row.key||'unknown')+'"><text class="s94-role" x="6" y="'+(y-29)+'">'+u.escape(u.text(row.name))+'</text>'+
        '<text class="math-label s94-addon" x="98%" y="'+(y-29)+'" text-anchor="end">'+(row.extra||'')+'</text>'+
        (row.key?marks:'<rect x="1%" y="'+(y-18)+'" width="98%" height="36" rx="7" fill="#f6f9fc" stroke="#a2b6c8" stroke-dasharray="5 4"/>'+
        '<text class="math-label s94-addon" x="50%" y="'+(y+6)+'" text-anchor="middle">'+(row.answer||'?')+'</text>')+'</g>';
    }).join('');
    return '<svg class="upper-diagram s94-ruler" style="--ruler-height:'+height+'px" height="'+height+'" role="group" aria-label="'+u.escape(u.text(title))+'">'+grid+lanes+'</svg>';
  }
  const row=(key,n,name=names[key],tone='sale',extra='')=>({key,n,name,tone,extra});
  const priceLabel=f=>(fits(f,2)?'':'≈ ')+money(f);
  const disclosure=html=>html?'<div class="s94-reveal" data-lab-result>'+html+'</div>':'';
  const info=html=>'<div class="s94-info">'+html+'</div>';
  const pct=(n,max)=>n/max*100+'%';
  function strip(label,tone,content,html) {
    return '<div class="s94-strip s94-'+tone+'"><div><span>'+label+'</span><span class="math">'+html+'</span></div>'+
      '<div class="s94-track" aria-hidden="true">'+content+'</div></div>';
  }
  const band=(n,max,ghost=false)=>'<i class="'+(ghost?'s94-ghost':'s94-segment')+'" style="width:'+pct(n,max)+'"></i>';
  function difference(base,sale,max) {
    const from=numeric(base),to=numeric(sale);
    const dir=from>to?'left':from<to?'right':'same';
    return '<b data-s94-direction="'+dir+'" style="left:'+pct(Math.min(from,to),max)+';width:'+pct(Math.abs(to-from),max)+'"></b>';
  }
  function fieldsUI(u,s,keys,labels={}) {
    return keys.map(k=>{
      const name=labels[k]||names[k],unit=k==='p'?'%':'$';
      return u.range(k,name.map(str=>str+' ('+unit+')'),s[k],...bounds(k,'price' in s));
    }).join('');
  }
  const reveal=(u,key,zh,en)=>u.reveal(key,[zh,en],[zh,en]);
  function workspace(s,u,question,chart,tools,actions,work) {
    const pending=s.pending?'<div class="s94-issue" role="status">'+u.text(issueText[s.reason])+
      ' '+u.t('保留原交易。','Deal unchanged.')+'<div class="s94-actions">'+
      u.button('fresh',['另用一例','Use another example'])+u.button('cancel',['取消','Cancel'])+'</div></div>':'';
    return '<div class="s94"><div class="s94-board"><p>'+question+'</p>'+chart+'</div><div class="s94-tools">'+
      tools+pending+'<div class="s94-actions">'+actions+'</div>'+
      (work?'<div class="s94-work" data-lab-result>'+work+'</div>':'')+'</div></div>';
  }

  function singleWorking(s,u,t) {
    const equation=u.math;
    if(s.mode==='direct')return equation(cash(s.sale)+' − '+cash(s.base)+' = '+exact(t.diff,true))+
      rateLine(u,t)+'<strong>'+description(u,t)+'</strong>';
    let work='';
    if(s.mode==='amount') {
      work=u.text(cost)+equation(cash(s.sale)+(s.direction==='loss'?' + ':' − ')+cash(s.delta)+' = '+exact(t.base))+
        rateLine(u,t)+'<strong>'+description(u,t)+'</strong>';
    } else if(s.mode==='delta') {
      work=u.text(cost)+equation(cash(s.delta)+' ÷ '+Math.abs(s.p)+'% = '+paid(t.base))+
        u.text(sale)+equation(exact(t.base)+(s.p<0?' − ':' + ')+cash(s.delta)+' = '+paid(t.sale));
    } else {
      const reverse=s.mode==='reverse';
      work=u.text(reverse?cost:sale)+equation((reverse?cash(s.sale)+' ÷ ':cash(s.base)+' × ')+
        factor(s.p)+' = '+paid(reverse?t.base:t.sale));
    }
    return work+roundedNote(u,t);
  }
  function basisStrip(u,t,mode) {
    if(mode==='direct'||mode==='amount')return info(t.rate?
      u.t('成本價是基準','Cost is the base')+' · '+exact(t.base)+' ↔ 100%':
      u.t('零成本不能作百分率的基準。','Zero cost cannot serve as a percentage base.'));
    const parts=add(hundred,t.rate);
    const max=Math.max(100,numeric(parts));
    const label=mode==='delta'?u.text(delta)+' '+exact(abs(t.diff))+' ↔ '+percent(abs(t.rate)):
      mode==='reverse'?u.text(sale)+' '+exact(t.sale)+' ↔ '+percent(parts):u.text(cost)+' '+exact(t.base)+' ↔ 100%';
    return info(label)+strip(u.text(cost),'cost',band(100,max),'100%')+
      strip(u.text(sale),'sale',band(numeric(parts),max)+difference(hundred,parts,max),percent(parts));
  }
  function single(s,u) {
    const direct=s.mode==='direct', byDelta=s.mode==='delta',byAmount=s.mode==='amount';
    const t=solve(s), basis=u.visible('basis'),diff=u.visible('difference'),calc=u.visible('calculation');
    const known=fields[s.mode];
    const gain=byAmount?s.direction==='gain':s.p>0;
    const amount=byAmount||byDelta;
    const name=byDelta&&!s.p ? delta : gain?['盈利額','Profit']:['虧損額','Loss'];
    const rows=[row(known.includes('base')?'base':null,s.base,cost,'cost',basis&&t.rate?'100%':''),
      row(known.includes('sale')?'sale':null,s.sale,sale)];
    if(amount)rows[byDelta?1:0]=row('delta',s.delta,name,'change');
    if(calc&&!t.status) {
      if(!rows[0].key)rows[0].answer=priceLabel(t.base);
      if(!rows[1].key)rows[1].answer=priceLabel(t.sale);
    }
    if(diff&&direct)rows[1].from=s.base;
    let chart=ruler(u,rows,['拖動價牌','Drag the price tags']),work='';
    if(t.status) {
      if(basis||diff||calc)chart+=disclosure(info(problem(u,s,t.status)));
    } else {
      chart+=disclosure((basis?basisStrip(u,t,s.mode):'')+(diff?info(u.t('售價 − 成本價','Sale − cost')+' = '+paid(t.diff,true)):''));
      if(calc)work=singleWorking(s,u,t);
    }
    return {chart,work,name};
  }
  const showCalc=u=>u.reveal('calculation',['揭示計算','Show working'],['收起計算','Hide working']);
  const trade={
    ...manual,title:['兩張價牌','Price tags'],
    initial:()=>({mode:'direct',...defaults.direct}),
    render(s,u) {
      const {chart,work}=single(s,u);
      const direct=s.mode==='direct';
      return workspace(s,u,direct?
        u.t('買入 '+cash(s.base)+'，售出 '+cash(s.sale)+'。拖動售價，在哪裏剛好回本？',
          'Buy at '+cash(s.base)+', sell at '+cash(s.sale)+'. Drag the selling price. Where do you break even?'):
        u.t('售價代表原來成本的多少？怎樣找回成本？','What share of the cost did you receive? Recover the cost.'),
        chart,u.select('mode',['同一筆交易','Same deal'],s.mode,directModes)+fieldsUI(u,s,fields[s.mode]),
        (direct?u.button('even',['回本','Break even'])+reveal(u,'difference','差額','Difference'):'')+
          reveal(u,'basis','基準','Base')+showCalc(u),work);
    }
  };
  const hidden={
    ...manual,title:['遮住一張牌','Hidden price'],
    initial:()=>({mode:'reverse',...defaults.reverse}),
    render(s,u) {
      const {chart,work,name}=single(s,u);
      const byDelta=s.mode==='delta', reverse=s.mode==='reverse', amount=s.mode==='amount';
      const question=amount?u.t('先找出成本，再求帶正負號的盈虧率。','Recover the cost, then find the signed rate.'):
        byDelta?u.t('這筆差額佔成本的多少？求成本和售價。','What share of the cost changed? Find cost and selling price.'):
        reverse?u.t('收回的是成本的多少？原來付了多少？','What share did you recover? How much did you pay originally?'):
        u.t('售價包含哪些部分？賣出時應收多少？','What makes up the selling price? How much do you receive?');
      const reuse=!(reverse||byDelta)?'':u.button('repurpose',byDelta?
        ['改把 '+cash(s.delta)+' 作售價','Use '+cash(s.delta)+' as the sale']:
        ['改把 '+cash(s.sale)+' 作盈虧額','Use '+cash(s.sale)+' as gain/loss']);
      const direction=amount?s.direction:s.p<0?'loss':'gain';
      const way=!amount&&s.p===0?'':'<div class="s94-actions">'+
        u.button('direction',['賺','Profit'],'gain',direction==='gain')+
        (s.p>100?'<small>'+u.t('虧損率不能超過 100%。','Loss cannot exceed 100%.')+'</small>':
          u.button('direction',['蝕','Loss'],'loss',direction==='loss'))+'</div>';
      return workspace(s,u,question,chart,u.select('mode',['同一交易的已知量','Givens for this deal'],s.mode,hiddenModes)+
        fieldsUI(u,s,fields[s.mode],{delta:name})+way,reuse+reveal(u,'basis','基準','Base')+showCalc(u),work);
    }
  };

  // Join two amounts, keeping costs and receipts on one common scale.
  function joined(u,{first,second,total}) {
    const max=Math.max(numeric(total.base),numeric(total.sale),1);
    const item=(label,tone,key)=>strip(u.text(label),tone,band(numeric(first[key]),max)+band(numeric(second[key]),max),paid(total[key]));
    return item(['總成本','Total cost'],'cost','base')+item(['總售價','Total sales'],'sale','sale');
  }
  function totals(u,t) {
    return '<div class="s94-totals">'+u.t('總售價','Total sales')+' '+exact(t.sale)+'　'+
      u.t('總成本','Total cost')+' '+exact(t.base)+'</div>';
  }
  function changes(u,{first,second,total}) {
    const part=(name,html)=>'<span class="s94-sum">'+name+' '+html+'</span>';
    return info(part(u.t('甲','A'),exact(first.diff,true))+'　'+part(u.t('乙','B'),exact(second.diff,true))+'　'+
      part(u.t('合共','Net'),paid(total.diff,true)));
  }
  function overall(u,t) {
    return u.math(exact(t.sale)+' − '+exact(t.base)+' = '+exact(t.diff,true))+rateLine(u,t);
  }
  const portfolio={
    ...manual,title:['兩筆交易','Two deals'],
    initial:()=>({mode:'direct',a:100,b:150,c:300,d:240}),
    render(s,u) {
      const result=pair(s),{first,second,total}=result;
      const reverse=s.mode==='reverse', merge=u.visible('basis'),diff=u.visible('difference'),calc=u.visible('calculation');
      const a=row(reverse?null:'a',s.a,names.a,'cost'), b=row('b',s.b,names.b,'sale',reverse?signedP(s.p):'');
      const c=row('c',s.c,names.c,'cost'), d=row('d',s.d);
      if(reverse&&!result.status&&(merge||calc))a.answer=priceLabel(first.base);
      if(diff&&!result.status) {
        if(!reverse)b.from=s.a;
        d.from=s.c;
      }
      let chart=ruler(u,[a,b,c,d],['拖動兩筆交易的價牌','Drag the two pairs of prices']),work='';
      if(result.status) {
        if(diff||merge||calc)chart+=disclosure(info(u.t('甲','A')+' · '+problem(u,s,result.status)));
        if(calc&&result.status==='many')work=result.fixedRate ?
          u.t('兩件總售價為零，總成本必為正。整體跌去全部成本，盈虧率仍為 −100%。',
            'Both sales are zero and total cost is positive. The overall rate must still be −100%.'):
          u.t('乙的售價為正，總成本卻不確定，整體盈虧率也不唯一。',
            'B has a positive selling price, but total cost varies. The overall rate is not unique.');
      } else {
        chart+=disclosure((diff?changes(u,result):'')+(merge?joined(u,result):calc?totals(u,total):''));
        if(calc)work=(reverse?u.text(names.a)+u.math(cash(s.b)+' ÷ '+factor(s.p)+' = '+exact(first.base)):'')+
          overall(u,total)+roundedNote(u,first,second);
      }
      return workspace(s,u,u.t('兩筆買賣合起來，收回全部成本了嗎？','Together, did the two sales recover the full cost?'),
        chart,u.select('mode',['甲的資料','Given for A'],s.mode,pairModes)+
          fieldsUI(u,s,reverse?['b','p','c','d']:['a','b','c','d'],{p:['甲帶號率','Rate A']}),
        reveal(u,'difference','差額','Changes')+
          u.reveal('basis',['拼合','Join'],['分開','Separate'])+showCalc(u),work);
    }
  };
  function shadows(u,{first,second},bySale,show,diff) {
    const max=Math.max(...[first,second].flatMap(t=>[numeric(t.base),numeric(t.sale)]));
    const item=(label,t)=>strip(u.text(label)+' · '+u.text(bySale?cost:sale),bySale?'sale':'cost',
      band(numeric(bySale?t.sale:t.base),max)+band(numeric(bySale?t.base:t.sale),max,true)+
      (diff?difference(t.base,t.sale,max):''),show?paid(bySale?t.base:t.sale):'?');
    return info(bySale?u.t('虛線框標出兩筆成本，各為自己的 100%。','Dashed outlines show each cost, its own 100%.'):
      u.t('同一成本是 100%，虛線框標出售價。','The same cost is 100%. Dashed outlines show selling prices.'))+
      item(['甲','A'],first)+item(['乙','B'],second);
  }
  const equal={
    ...manual,title:['同幅賺蝕','Equal rates'],
    initial:()=>({mode:'sale',price:120,p:20}),
    render(s,u) {
      const result=equalPair(s),{first,second,total}=result, bySale=s.mode==='sale';
      const known=bySale?sameSale:sameCost;
      const basis=u.visible('basis'),diff=u.visible('difference'),calc=u.visible('calculation');
      const tagName=bySale?[names.b,names.d]:[names.a,names.c];
      const tags=[row('price',s.price,tagName[0],s.mode,signedP(s.p)),row('twin',s.price,tagName[1],s.mode,signedP(-s.p))];
      const chart=ruler(u,tags,['拖動任一牌，兩張同時移動','Drag either price to move both'])+
        disclosure((basis||diff?shadows(u,result,bySale,basis||calc,diff):'')+(diff?changes(u,result):'')+
          (calc?totals(u,total)+roundedNote(u,first,second):''));
      const equation=(t,p)=>u.math(cash(s.price)+(bySale?' ÷ ':' × ')+percent(add(hundred,N.parse(p)))+
        ' = '+(basis||diff?exact:paid)(bySale?t.base:t.sale));
      const work=calc ? (bySale?u.t('甲、乙的成本價','Costs of A and B'):u.t('甲、乙的售價','Selling prices of A and B'))+
        equation(first,s.p)+equation(second,-s.p)+overall(u,total):'';
      return workspace(s,u,u.text(known)+' '+cash(s.price)+' · '+(s.p?
        u.t('一賺一蝕，都是 '+s.p+'%，能抵銷嗎？','Gain and loss are each '+s.p+'%. Will they cancel?'):
        u.t('幅度為零時，兩件各收回多少？','At 0%, how much do you recover on each item?')),
        chart,u.select('mode',['保持相同','Keep equal'],s.mode,equalModes)+
          fieldsUI(u,s,['price','p'],{price:known,p:['共同幅度','Magnitude']}),
        reveal(u,'basis',bySale?'成本剪影':'售價剪影',bySale?'Costs':'Sales')+
          reveal(u,'difference','差額','Changes')+showCalc(u),work);
    }
  };
  chapter.sections[3].modules=[trade,portfolio,hidden,equal];
  if(typeof module!=='undefined')module.exports={trade,portfolio,hidden,equal,solve,pair,equalPair,exact,paid,percent,xFor};
})(globalThis);
