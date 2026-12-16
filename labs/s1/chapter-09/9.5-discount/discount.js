(function(root){
  'use strict';
  const chapter=root.S1Labs?.[9] || require('../../../../assets/s1-chapter-09');
  const N=root.SchoolNumbers || require('../../../../assets/shared/number-engine');
  const M=root.MathRenderer || require('../../../../assets/shared/math-renderer');

  // All trades are solved in dollars with rational coefficients. The editable
  // percentage 25 means 25%, not 25 times the price.
  const H=N.frac(100);
  const plus=(a,b)=>N.calc('+',a,b),minus=(a,b)=>N.calc('−',a,b);
  const times=(a,b)=>N.calc('×',a,b),over=(a,b)=>N.calc('÷',a,b);
  const share=(value,points)=>times(value,over(points,H));
  const percentOf=(part,base)=>times(over(part,base),H);
  const number=([n,d])=>Number(n)/Number(d);
  const fits=(value,places)=>value && 10n**BigInt(places)%value[1]===0n;
  const magnitude=([n,d])=>[n<0n?-n:n,d];

  function deal(marked,sale,cost) {
    if(marked[0]<=0n)return {error:'zero'};
    if(sale[0]<0n)return {error:'excess'};
    const saved=minus(marked,sale);
    if(saved[0]<0n)return {error:'above'};
    const p=percentOf(saved,marked);
    const result={marked,sale,saved,p,paidRate:minus(H,p),change:minus(sale,marked),changeRate:N.frac(-p[0],p[1])};
    if(cost) {
      const profit=minus(sale,cost);
      Object.assign(result,{cost,profit,target:percentOf(profit,cost),markup:percentOf(minus(marked,cost),cost)});
    }
    return result;
  }
  function recover(amount,p,saved,cost) {
    const fraction=saved?p:minus(H,p);
    if(!fraction[0])return {error:amount[0]?'none':'many'};
    if(!amount[0])return {error:'zero'};
    const marked=times(over(amount,fraction),H);
    return deal(marked,saved?minus(marked,amount):amount,cost);
  }
  function solve(s) {
    const p=N.parse(s.p),cost=N.parse(s.cost),marked=N.parse(s.marked),sale=N.parse(s.sale);
    if(s.mode==='receipt')return recover(N.parse(s.amount),p,s.role==='saved');
    if(s.mode==='marked')return recover(sale,p,false,cost);
    if(s.mode==='sale')return deal(marked,share(marked,minus(H,p)),cost);
    if(s.mode==='prices')return deal(marked,sale,cost);
    if(s.mode==='markup'||s.mode==='amount') {
      const tag=share(cost,plus(H,N.parse(s.markup)));
      const saved=s.mode==='amount'?N.parse(s.amount):share(tag,p);
      return {first:tag,...deal(tag,minus(tag,saved),cost)};
    }
    const price=share(cost,plus(H,N.parse(s.target)));
    return {first:price,...(s.mode==='target'?recover(price,p,false,cost):deal(marked,price,cost))};
  }

  // Only exact, legal givens may cross into a different question. If a number
  // has no representation in the editor, preserve the deal pending a choice.
  const modes={
    prices:['marked','sale'],sale:['marked','p'],marked:['sale','p'],receipt:['amount','p'],
    markup:['cost','markup','p'],amount:['cost','markup','amount'],
    target:['cost','target','p'],rate:['cost','target','marked']
  };
  const starter={
    split:{mode:'prices',marked:240,sale:180,focus:''},
    ticket:{mode:'receipt',amount:90,p:25,role:'paid'},
    compare:{mode:'prices',cost:120,marked:200,sale:150,route:''},
    plan:{mode:'markup',cost:200,markup:25,p:20}
  };
  const isRate=k=>['p','markup','target'].includes(k);
  function limits(s,k) {
    if(isRate(k))return [k==='target'?-100:0,100,.1];
    if(s.mode==='prices'&&k==='sale')return [0,s.marked,.01];
    if(s.mode==='prices'&&k==='marked')return [Math.max(.01,s.sale??0),400,.01];
    if(k==='amount'&&s.mode==='amount')return [0,800,.01];
    return [k==='cost'||k==='marked' ? .01 : 0,400,.01];
  }
  function expressible(s,k,f) {
    if(!fits(f,isRate(k)?1:2))return isRate(k)?'point':'cent';
    const [lo,hi]=limits(s,k);
    return number(f)<lo||number(f)>hi?'range':null;
  }
  const keys=s=>'route' in s ? ['cost',...modes[s.mode]]:modes[s.mode];
  function switchMode(s,mode) {
    if(s.mode===mode)return s;
    const t=solve(s);
    if(t.error)return {...s,pending:mode,reason:'impossible'};
    const out={mode};
    if('route' in s)out.route='';
    if('focus' in s)out.focus='';
    for(const k of keys(out)){
      const f=k==='amount'?t.saved:t[k], reason=expressible(out,k,f);
      if(reason)return {...s,pending:mode,reason};
      out[k]=number(f);
    }
    // No positive marked price can be deduced from "free at 100% off".
    // Carry the zero receipt and 100%, never the old marked price.
    return out;
  }
  const clean=({pending,reason,...rest})=>rest;
  function act(s,k,v) {
    if(k==='mode')return switchMode(s,v);
    if(k==='fresh'&&s.pending) {
      const sample='route' in s?starter.compare:'focus' in s?starter.split:starter.plan;
      return switchMode({...sample},s.pending);
    }
    if(k==='cancel')return clean(s);
    if(k==='drop') {
      const [from,to]=v.split('|');
      if(from==='receipt'&&['paid','saved'].includes(to))return act(s,'role',to);
      if(from==='compare'&&['marked','cost'].includes(to))return act(s,'route',to);
      return s;
    }
    if(k==='focus'||k==='route'||k==='role')return s[k]===v?s:{...clean(s),[k]:v};
    if(!keys(s).includes(k)||expressible(s,k,N.parse(v))||s[k]===Number(v))return s;
    return {...clean(s),[k]:Number(v)};
  }

  const names={
    marked:['標價','Marked price'],sale:['售價','Selling price'],cost:['成本價','Cost price'],
    paid:['實付','Paid'],saved:['節省額','Saved'],p:['折扣率','Discount'],
    markup:['加價率','Mark-up'],target:['目標盈虧率','Target rate'],amount:['折扣額','Amount off']
  };
  const issue={
    range:['所需數值超出輸入範圍。','A required value is outside the range.'],
    point:['所需百分率不能用 0.1% 的步幅準確輸入。','The new rate is not an exact multiple of 0.1%.'],
    cent:['所需金額不是整仙。','The required amount includes a fraction of a cent.'],
    impossible:['這些條件不能確定一筆交易。','The current givens do not determine a unique deal.']
  };
  function explain(s,u,error) {
    if(error==='above')return u.t('所需售價高於標價。單靠減價不能達到目標。','The target price exceeds the marked price. No discount can achieve it.');
    if(error==='excess')return u.t('減額超過標價，售價會是負數。請減少折扣額。','The amount off exceeds the marked price. Reduce it to avoid a negative price.');
    if(error==='zero')return u.t('這段代表正比例，金額卻為零。沒有符合的正標價。','The amount is zero for a nonzero share. No positive marked price fits.');
    if(s.role==='saved')return error==='many'?
      u.t('減 0% 就省 $0，任何正標價都符合，標價不唯一。','At 0% off, any positive price saves $0. The marked price is not unique.'):
      u.t('減 0% 不可能省錢，無解。','A positive saving at 0% off is impossible.');
    return error==='many'?u.t('減 100% 就全免，任何正標價都符合，標價不唯一。','At 100% off, any positive price gives a free item. The marked price is not unique.'):
      u.t('減 100% 必須全免，正售價無解。','A positive selling price at 100% off is impossible.');
  }

  // Whole cents have two decimal places. Exact sub-cent values flow through
  // subsequent steps; round only labelled approximations, including half cents.
  const sign=([n],signed)=>n<0n?'−':n>0n&&signed?'+':'';
  const keep=html=>'<span class="s95-unit">'+html+'</span>';
  function cash(f,signed=false) {
    const cents=N.scaledRounded(magnitude(f),2);
    return (cents?sign(f,signed):'')+'$'+(cents/100n)+'.'+String(cents%100n).padStart(2,'0');
  }
  const price=n=>cash(N.parse(n));
  const label=f=>(fits(f,2)?'':'≈ ')+cash(f);
  function exact(f,signed=false) {
    if(fits(f,2))return keep(cash(f,signed));
    const [n,d]=magnitude(f);
    // A finite decimal is often easier to read than a six-digit numerator
    // inside a second fraction. Preserve the fraction for recurring decimals.
    const digits=fits(f,8)&&n>=1000n ? (n*100000000n/d).toString().padStart(9,'0') : '';
    return keep(sign(f,signed)+'$'+(digits?digits.slice(0,-8)+'.'+digits.slice(-8).replace(/0+$/,''):M.fraction(n,d)));
  }
  const money=(f,signed=false)=>exact(f,signed)+(fits(f,2)?'':' '+keep('≈ '+cash(f,signed)));
  const pct=(f,signed=false)=>keep(sign(f,signed)+(fits(f,4)?number(magnitude(f)):M.fraction(...magnitude(f)))+'%');
  const factor=n=>'(1 '+(n<0?'−':'+')+' '+Math.abs(n)+'%)';
  const offer=p=>'(1 − '+p+'%)';
  const rounding=(u,...amounts)=>amounts.some(f=>f&&!fits(f,2))?
    '<small>'+u.t('不足一仙的部分不能以整仙準確收付。約值只供參考。',
      'Fractions of a cent require rounding for payment.')+'</small>':'';
  const mathRate=(u,part,base,rate,signed=false)=>u.math(M.fraction(exact(part,signed),exact(base))+' × 100% = '+pct(rate,signed));
  const outcome=(u,t)=>t.profit[0]===0n?u.t('回本','Break even'):
    (t.profit[0]>0n?u.t('盈利','Profit'):u.t('虧損','Loss'))+' '+money(magnitude(t.profit));

  const left=110, span=420, width=640;
  function axis(s,key) {
    if(key==='target')return [-100,100];
    if(key==='p')return [100,0]; // Left of the divider is the paid portion.
    if(key==='markup')return [0,100];
    return [0,key==='amount'&&s.mode==='amount'?800:400];
  }
  function xAt(s,key,value=s[key]) {
    const [start,end]=axis(s,key);
    return left+span*(value-start)/(end-start);
  }
  function move(s,key,[x]) {
    if(!keys(s).includes(key))return s;
    const [a,b]=axis(s,key),[lo,hi]=limits(s,key);
    const amount=a+(x-left)*(b-a)/span;
    const snap=key==='sale'&&s.cost && Math.abs(amount-s.cost)<.5;
    return act(s,key,Math.min(hi,Math.max(lo,snap?s.cost:Math.round(amount))));
  }
  const manual={
    act,move,fromDragStart:true,dropAt:(key,[x,y])=>x>=0&&x<=width&&y>=-18&&y<=68,
    resultKeys:['basis','calculation','change','other','first','second'],
    clearRevealsOnChange:(a,b)=>a.mode!==b.mode||a.role!==b.role||a.route!==b.route||a.pending!==b.pending,
    canDrop:(s,from,to)=>from==='receipt' ? ['paid','saved'].includes(to)&&s.role!==to :
      from==='compare' && ['marked','cost'].includes(to)&&s.route!==to,
    dragPreview:(s,from)=>price(from==='receipt'?s.amount:s.sale)
  };

  // Grouped dollar lanes use exactly the same endpoints. A separate coupon
  // represents a whole price proportionally, including 0% and 100% off.
  const ink={marked:'#096b61',sale:'#305f9d',cost:'#67499c',saved:'#9b500c',p:'#9b500c',
    amount:'#9b500c',markup:'#096b61',target:'#67499c'};
  const pos=x=>100*x/width+'%';
  const svgText=(x,y,content,anchor='middle',cls='tick')=>'<text x="'+x+'" y="'+y+'" text-anchor="'+anchor+
    '" class="s95-'+cls+(cls==='caption'?'':' math-label')+'">'+M.escape(content)+'</text>';
  function grip(s,u,k,y,name) {
    const x=xAt(s,k),[min,max]=limits(s,k),[a,b]=axis(s,k);
    const display=isRate(k)?(k==='target'?sign(N.parse(s[k]),true)+Math.abs(s[k]):s[k])+'%':price(s[k]);
    return '<svg x="'+pos(x)+'" y="'+y+'" width="1" height="1" overflow="visible">'+
      '<path fill="'+ink[k]+'" d="M-40 -17 H40 Q44 -17 44 -13 V13 Q44 17 40 17 H5 L0 22 L-5 17 H-40 Q-44 17 -44 13 V-13 Q-44 -17 -40 -17Z"/>'+
      '<path d="M-38 -7 V7 M38 -7 V7" stroke="white" opacity=".6" stroke-dasharray="2 2" stroke-width="2"/>'+
      svgText(0,6,display,'middle','price')+'</svg>'+
      '<svg y="'+(y-24)+'" width="100%" height="48" viewBox="0 0 640 48" preserveAspectRatio="none">'+
      '<g transform="translate('+x+' 0)"><rect data-lab-grip data-lab-point="'+k+'" data-x="'+x+'" data-y="24" data-step="'+span/Math.abs(b-a)+
      '" x="-108" y="0" width="216" height="48" fill="transparent" tabindex="0" role="slider" aria-label="'+
      u.escape(u.t('拖動','Drag')+' '+name)+'" aria-valuemin="'+min+'" aria-valuemax="'+max+'" aria-valuenow="'+s[k]+'"/></g></svg>';
  }
  function line(a,b,y,color,h=3) {
    return '<line x1="'+pos(a)+'" x2="'+pos(b)+'" y1="'+y+'" y2="'+y+'" stroke="'+color+'" stroke-width="'+h+'"/>';
  }
  function arrow(from,to,y,color) {
    const d=Math.sign(to-from)*Math.min(Math.abs(from-to)*.44,8);
    return '<svg y="'+(y-8)+'" width="100%" height="16" viewBox="0 0 640 16" preserveAspectRatio="none">'+
      '<path d="'+(d?'M '+from+' 8 H '+to+' m '+(-d)+' -5 L '+to+' 8 l '+(-d)+' 5':'M '+from+' 2 v12')+
      '" stroke="'+color+'" stroke-width="2.4" stroke-linecap="round" fill="none"/></svg>';
  }
  function svg(u,name,h,html) {
    return '<svg class="upper-diagram s95-chart" style="--s95-h:'+h+'px" height="'+h+'" role="group" aria-label="'+
      u.escape(u.text(name))+'">'+html+'</svg>';
  }
  function ruler(s,u,rows) {
    const pitch=78,h=pitch*rows.length+31;
    const grid=Array.from({length:17},(_,i)=>{
      const x=pos(left+span*i/16),major=i%4===0;
      return '<line x1="'+x+'" x2="'+x+'" y1="'+(major?3:h-29)+'" y2="'+(h-25)+'" stroke="'+
        (major?'#cfdee9':'#90a4b8')+'" stroke-dasharray="'+(major?'4 5':'none')+'"/>'+
        (major?svgText(x,h-6,'$'+i*25):'');
    }).join('');
    const body=rows.map(({key,extra,focus,compare},i)=>{
      const y=i*pitch+45,name=u.text(names[key]),x=xAt(s,key);
      return '<g data-price="'+key+'">'+svgText(7,y-28,name,'start','caption')+
        (extra?svgText('98%',y-28,extra,'end','note'):'')+line(left,left+span,y,'#d6e4ed')+
        line(left,x,y,ink[key],focus?7:4)+grip(s,u,key,y,name)+
        (compare!=null?arrow(x,xAt(s,'sale',compare),y+27,ink[key]):'')+'</g>';
    }).join('');
    return svg(u,['金額尺 · 拖動價牌','Price scale · drag a tag'],h,grid+body);
  }
  const note=html=>'<div class="s95-note" data-lab-result>'+html+'</div>';
  const switchButton=(u,k,id,name,selected,receiver=false)=>u.button(k,name,id,selected)
    .replace('<button ',receiver?'<button data-receiver="'+id+'" ':'<button ');
  const partName={paid:['實付','Paid'],saved:['節省','Saved']};
  const choice=(s,u,role)=>switchButton(u,'focus',role,partName[role],s.focus===role);
  function track(t,focus) {
    const paid=number(t.paidRate),saved=number(t.p);
    return '<div class="s95-track" data-focus="'+focus+'" aria-hidden="true">'+
      '<i class="s95-paid" style="width:'+paid+'%"></i><i class="s95-saved" style="width:'+saved+'%"></i></div>';
  }
  function coupon(s,u) {
    const x=xAt(s,'p'),y=44;
    const top=svgText(7,16,u.t('實付','Paid'),'start','caption')+svgText('98%',16,u.t('節省','Saved'),'end','caption')+
      '<g class="s95-coupon-caption">'+svgText('50%',16,u.t('折扣率','Discount'),'middle','caption')+'</g>';
    return svg(u,['拖動折扣券分界','Drag the boundary of the discount'],91,top+
      line(left,x,y+26,'#92b9e6',18)+line(x,left+span,y+26,'#edbd7e',18)+
      line(left,x,y+26,ink.sale,2)+line(x,left+span,y+26,ink.saved,2)+
      '<line x1="'+pos(x)+'" x2="'+pos(x)+'" y1="58" y2="83" stroke="#764115" stroke-width="2"/>'+
      grip(s,u,'p',y,u.text(names.p)));
  }
  function givenScale(s,u,key) {
    const [a,b]=axis(s,key),x=xAt(s,key),zero=xAt(s,key,0);
    const text=n=>isRate(key)?String(n).replace('-','−')+'%':'$'+n;
    const name=u.text(names[key]);
    return svg(u,names[key],92,svgText(7,17,name,'start','caption')+
      line(left,left+span,43,'#d2e1eb',4)+line(x,zero,43,ink[key],5)+grip(s,u,key,43,name)+
      svgText(pos(left),84,text(a))+svgText(pos(left+span),84,text(b))+
      (a<0?svgText(pos(zero),84,'0%'):''));
  }
  const row=(key,extra='',compare)=>({key,extra,compare,focus:compare!=null});
  function priceBox(u,key,f) {
    return '<div class="s95-box s95-'+key+'"><span>'+u.text(names[key])+'</span><span class="math">'+
      (f?label(f):'?')+'</span></div>';
  }
  function controls(s,u) {
    return keys(s).map(k=>{
      const name=s.mode==='receipt'&&k==='amount'?['收據金額','Receipt']:names[k];
      return u.range(k,u.text(name)+(isRate(k)?' (%)':' ($)'),s[k],...limits(s,k));
    }).join('');
  }
  const toggle=(u,key,zh,en)=>u.reveal(key,[zh,en],[zh,en]);
  const basis=u=>toggle(u,'basis','看基準','Base');
  const calc=u=>u.reveal('calculation',['看計算','Working'],['收起計算','Hide working']);
  function layout(s,u,question,diagram,top,actions,work='') {
    const warning=s.pending?'<div class="s95-warning" role="status">'+u.text(issue[s.reason])+' '+u.t('保留原交易。','Deal unchanged.')+
      '<div class="s95-actions">'+u.button('fresh',['另用一例','Another example'])+u.button('cancel',['取消','Cancel'])+'</div></div>':'';
    return '<div class="s95"><div class="s95-board"><p>'+question+'</p>'+diagram+'</div>'+
      '<div class="s95-tools">'+top+controls(s,u)+warning+'<div class="s95-actions">'+actions+'</div>'+
      (work?'<div class="s95-work" data-lab-result>'+work+'</div>':'')+'</div></div>';
  }

  const priceModes=[['prices',['已知兩價','Two prices']],['sale',['標價與折扣率','Marked price & rate']]];
  const identity=u=>u.t('標價為 100%','Marked price is 100%');
  const formula=(u,t,k)=>u.math(k==='marked'?exact(t.sale)+' ÷ '+offer(number(t.p))+' = '+money(t.marked):
    exact(t.marked)+' × '+offer(number(t.p))+' = '+money(t.sale));
  function reduction(u,t) {
    return u.math(exact(t.marked)+' − '+exact(t.sale)+' = '+exact(t.saved))+
      mathRate(u,t.saved,t.marked,t.p);
  }
  const split={
    ...manual,title:['付了與省了','Paid and saved'],initial:()=>({...starter.split}),
    render(s,u) {
      const t=solve(s),direct=s.mode==='prices',base=u.visible('basis'),show=u.visible('calculation'),signed=u.visible('change');
      const question=direct?u.t('收據上的 '+price(s.sale)+' 是實付還是節省？拖價牌比較兩段。',
        'Does '+price(s.sale)+' show what you paid or saved? Drag the tags.'):
        u.t('拖動折扣券的分界，減價後要付多少？','Drag the coupon divider. What will you pay?');
      const rows=[row('marked',base?'100%':'',signed?number(t.sale):null)];
      if(direct)rows.push(row('sale'));
      let figure=ruler(s,u,rows);
      if(!direct)figure+=coupon(s,u)+priceBox(u,'sale',show||signed?t.sale:null);
      else figure+='<div class="s95-parts">'+track(t,s.focus)+'<div class="s95-choice">'+
        choice(s,u,'paid')+choice(s,u,'saved')+'</div></div>';
      if(base) {
        const chosen=s.focus||'saved';
        const part=chosen==='paid'?t.paidRate:t.p;
        const rate=number(t.paidRate);
        const digit='零一二三四五六七八九'[rate/10];
        const shorthand=rate>0&&digit?' · '+keep(u.t(digit+'折 = 付'+digit+'成（'+rate+'%）',number(t.p)+'% off')):'';
        figure+=note(identity(u)+' · '+u.text(partName[chosen])+' '+pct(part)+shorthand);
      }
      if(signed)figure+=note(u.t('價格變化','Price change')+u.math(exact(t.sale)+' − '+exact(t.marked)+' = '+money(t.change,true))+
        u.t('價格百分變化','Percentage change in price')+' '+pct(t.changeRate)+
        (show?'':rounding(u,t.change)));
      const work=show?(s.focus==='paid'?u.text(names.paid)+mathRate(u,t.sale,t.marked,t.paidRate):u.text(names.saved)+(direct?reduction(u,t):
        u.math(exact(t.marked)+' × '+pct(t.p)+' = '+money(t.saved))+u.text(names.sale)+formula(u,t,'sale')))+
        rounding(u,t.sale,t.saved):'';
      return layout(s,u,question,figure,u.select('mode',['已知資料','Givens'],s.mode,priceModes),
        basis(u)+calc(u)+toggle(u,'change','帶號變化','Signed change'),work);
    }
  };

  // The same receipt can mean the paid or saved amount. Drop only on one
  // destination; cancellation is handled by the shared pointer controller.
  function receiptCard(s,u,t,role,show) {
    const active=s.role===role;
    const value=active?'<span class="s95-slip math" data-object="receipt">'+price(s.amount)+'</span>':
      '<span class="math">'+(show&&!t.error?label(role==='paid'?t.sale:t.saved):'?')+'</span>';
    return '<button type="button" data-lab-action="role" data-value="'+role+'" data-receiver="'+role+
      '" aria-pressed="'+active+'"><span>'+u.text(partName[role])+'</span>'+value+'</button>';
  }
  const ticket={
    ...manual,title:['收據放哪裏？','Match the receipt'],initial:()=>({...starter.ticket}),
    render(s,u) {
      const t=solve(s),base=u.visible('basis'),marked=u.visible('calculation'),other=u.visible('other');
      const saved=s.role==='saved',points=saved?N.parse(s.p):minus(H,N.parse(s.p));
      const question=u.t('減 '+s.p+'%，'+(saved?'省了':'實付')+price(s.amount)+' 佔多少？拖動收據換一邊。',
        s.p+'% off. What share did you '+(saved?'save':'pay')+'? Drag the receipt to the other side.');
      let diagram='<div class="s95-slots">'+receiptCard(s,u,t,'paid',other)+receiptCard(s,u,t,'saved',other)+'</div>'+
        coupon(s,u)+priceBox(u,'marked',marked&&!t.error?t.marked:null);
      let work='';
      if(base)diagram+=note(u.t('實付','Paid')+' '+pct(minus(H,N.parse(s.p)))+'　'+u.t('節省','Saved')+' '+pct(N.parse(s.p))+
        u.math(price(s.amount)+' ↔ '+pct(points)));
      if(t.error) {
        if(marked||other)work=explain(s,u,t.error);
      } else {
        if(marked) {
          const x=M.variable('x');
          work='<span>'+u.t('設標價為 '+x+' 元','Let the marked price be '+keep('$'+x))+'</span>'+
            u.math(number(over(points,H))+x+' = '+s.amount)+
            u.math(price(s.amount)+' ÷ '+pct(points)+' = '+money(t.marked));
        }
        if(other) {
          const rest=saved?t.sale:t.saved;
          const via=marked?exact(t.marked):'('+price(s.amount)+' ÷ '+pct(points)+')';
          work+=u.text(saved?names.sale:names.saved)+u.math(via+' − '+price(s.amount)+' = '+money(rest));
        }
        if(marked||other)work+=rounding(u,t.marked,t.saved,t.sale);
      }
      return layout(s,u,question,diagram,'',toggle(u,'basis','對應比例','Shares')+
        toggle(u,'calculation','求標價','Find marked price')+
        (saved?toggle(u,'other','求實付','Find payment'):toggle(u,'other','求節省額','Find saving')),work);
    }
  };

  const compareModes=[['prices',['比較三價','Compare prices']],['sale',['求售價','Find selling price']],['marked',['求標價','Find marked price']]];
  function routeDock(s,u) {
    const target=(k,label)=>switchButton(u,'route',k,label,s.route===k,true);
    return '<div class="s95-dock">'+target('marked',['顧客 · 標價','Buyer · marked'])+
      '<span data-object="compare" class="s95-slip math" aria-label="'+u.escape(u.t('拖動售價選擇基準','Drag selling price to a base'))+'">'+price(s.sale)+'</span>'+
      target('cost',['店主 · 成本','Seller · cost'])+'</div>';
  }
  function buyer(u,t) {
    return '<section><strong>'+u.t('節省','Saved')+' '+exact(t.saved)+'</strong>'+mathRate(u,t.saved,t.marked,t.p)+'</section>';
  }
  function seller(u,t) {
    return '<section><strong>'+outcome(u,t)+'</strong>'+mathRate(u,t.profit,t.cost,t.target,true)+'</section>';
  }
  const compare={
    ...manual,title:['兩個基準','Two bases'],initial:()=>({...starter.compare}),
    render(s,u) {
      const t=solve(s),direct=s.mode==='prices',reverse=s.mode==='marked',base=u.visible('basis'),show=u.visible('calculation');
      const route=s.route||((base||show)?'marked':'');
      const mark=route==='marked'||route==='both',cost=route==='cost'||route==='both';
      const rows=[row('cost',direct&&cost&&base?'100%':'',direct&&cost?s.sale:null)];
      if(!reverse)rows.push(row('marked',mark&&base?'100%':'',direct&&mark?s.sale:null));
      if(direct||reverse)rows.push(row('sale'));
      const question=direct?u.t('顧客省了錢，店主一定蝕錢嗎？拖收據到要比較的價牌。',
        'A discount for the customer. A loss for the shop? Drag the receipt to a price.'):
        reverse?u.t('實付佔標價多少？原來的標價是多少？','What share of the marked price was paid? Recover the marked price.'):
        u.t('調整折扣率，怎樣令店主回本？','Adjust the discount. When does the shop break even?');
      let diagram=ruler(s,u,rows),work='',actions='';
      if(direct) {
        diagram+=routeDock({...s,route},u);
        actions=switchButton(u,'route','both',['兩者對照','Compare both'],route==='both');
        if(base)diagram+=note((mark?u.t('節省額以標價為準','Saving relative to marked price')+' · '+exact(t.marked):'')+
          (mark&&cost?'<br>':'')+(cost?u.t('盈虧以成本為準','Profit or loss relative to cost')+' · '+exact(t.cost):''));
        if(show)work=(mark?buyer(u,t):'')+(cost?seller(u,t):'');
      } else {
        const unknown=reverse?'marked':'sale';
        diagram+=priceBox(u,unknown,show&&!t.error?t[unknown]:null);
        if(base)diagram+=note(identity(u)+' · '+u.text(names.paid)+' '+pct(minus(H,N.parse(s.p))));
        if(show) {
          if(t.error)work=explain(s,u,t.error);
          else work=u.text(names[unknown])+formula(u,t,unknown)+
            '<span>'+u.t('節省','Saved')+' '+money(t.saved)+'</span>'+seller(u,t)+rounding(u,t.marked,t.sale);
        }
      }
      return layout(s,u,question,diagram,u.select('mode',['同一交易','Same deal'],s.mode,compareModes),
        actions+basis(u)+calc(u),work);
    }
  };

  const planModes=[
    ['markup',['加價後減幅','Mark-up → % off']],
    ['amount',['加價後減額','Mark-up → $ off']],
    ['target',['目標求標價','Target → marked']],
    ['rate',['目標求折扣率','Target → % off']]
  ];
  function chain(u,s,t,first,second,whole) {
    const forward=s.mode==='markup'||s.mode==='amount';
    const start=priceBox(u,'cost',N.parse(s.cost));
    const mark=priceBox(u,'marked',forward?(first?t.first:null):s.mode==='rate'?N.parse(s.marked):second&&!t.error?t.marked:null);
    const sale=priceBox(u,'sale',forward?((second||whole)&&!t.error?t.sale:null):(first?t.first:null));
    return '<div class="s95-chain">'+start+mark+sale+'</div>';
  }
  const plan={
    ...manual,title:['定價與目標','Set a target'],initial:()=>({...starter.plan}),
    render(s,u) {
      const t=solve(s),first=u.visible('first'),second=u.visible('second'),whole=u.visible('calculation');
      const forward=s.mode==='markup'||s.mode==='amount';
      const question=forward?(s.mode==='markup'?u.t('加價率減折扣率，就是盈利率嗎？','Can you subtract the two rates to get the profit rate?'):
        u.t('減同一筆錢，改變成本後折扣率會怎樣？','Keep the amount off fixed. What happens to the discount rate when cost changes?')):
        s.mode==='target'?u.t('要達到目標，應先求售價還是標價？','Which price can you recover from the target first?'):
          u.t('若標價不變，單靠折扣能達到目標嗎？','At this marked price, can a discount alone meet the target?');
      let diagram=chain(u,s,t,first,second,whole)+givenScale(s,u,'cost')+
        givenScale(s,u,forward?'markup':'target')+
        (s.mode==='rate'?givenScale(s,u,'marked'):s.mode==='amount'?givenScale(s,u,'amount'):coupon(s,u));
      const k=forward?'marked':'sale';
      const start=price(s.cost)+' × '+factor(forward?s.markup:s.target);
      const via=first?exact(t.first):'('+start+')';
      let work='';
      if(first)work=u.text(names[k])+u.math(start+' = '+money(t.first));
      if((second||whole)&&t.error)work+=note(explain(s,u,t.error));
      if(second&&!t.error) {
        if(s.mode==='rate') {
          work+=u.text(names.p)+u.math(M.fraction(price(s.marked)+' − '+via,price(s.marked))+' × 100% = '+pct(t.p));
        } else if(s.mode==='target') {
          work+=u.text(names.marked)+u.math(via+' ÷ '+offer(s.p)+' = '+money(t.marked));
        } else {
          work+=u.text(names.sale)+u.math(via+(s.mode==='amount'?' − '+price(s.amount):' × '+offer(s.p))+' = '+money(t.sale));
          if(s.mode==='amount')diagram+=note(u.text(names.p)+' '+pct(t.p));
        }
      }
      if(whole&&!t.error) {
        const result=seller(u,t);
        if(!fits(t.profit,2)&&!forward)diagram+=note(result);
        else work+=result;
      }
      work+=rounding(u,first&&t.first,(second||whole)&&t.sale,second&&t.marked);
      return layout(s,u,question,diagram,u.select('mode',['定價方式','Pricing'],s.mode,planModes),
        toggle(u,'first','第一步','First')+toggle(u,'second','第二步','Second')+toggle(u,'calculation','整筆','Net'),work);
    }
  };
  chapter.sections[4].modules=[split,ticket,compare,plan];
  if(typeof module!=='undefined')module.exports={solve,split,ticket,compare,plan,limits,xAt,money,pct};
})(globalThis);
