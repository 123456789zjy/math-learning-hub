/* S3 3.4 · fixed nominal-rate contracts; exact fractions until the final cent. */
(function (root) {
  'use strict';
  const G = root.S1Planar, M = root.MathRenderer, N = root.SchoolNumbers;
  const calendars = {1:['每年','Annually'], 2:['每半年','Half-yearly'], 4:['每季','Quarterly'], 12:['每月','Monthly']};
  const frequencies = [1,2,4,12];
  const asFraction = x => N.frac(x);
  const add = (a,b) => N.calc('+',a,b);
  const subtract = (a,b) => N.calc('−',a,b);
  const times = (a,b) => N.calc('×',a,b);
  const perPeriod = (bp,m) => N.frac(bp,10000*m);
  function balance(principal,bp,m,periods) {
    const [numerator,denominator] = add(asFraction(1),perPeriod(bp,m));
    return N.frac(BigInt(principal)*numerator**BigInt(periods),denominator**BigInt(periods));
  }
  const cents = value => Number(N.scaledRounded(value,2));
  const money = value => '$'+(cents(value)/100).toLocaleString('en-HK',{minimumFractionDigits:2,maximumFractionDigits:2});
  const num = value => String(Number(value.toFixed(8)));
  const percentText = ([n,d]) => d===1n ? String(n)+'%' :
    10000n%d===0n ? num(Number(n)/Number(d))+'%' : n+'/'+d+'%';
  const percentHTML = ([n,d]) => d===1n || 10000n%d===0n ? percentText([n,d]) : M.fraction(String(n),String(d))+'%';
  const percent = (bp,m=1) => N.frac(bp,100*m);
  const isFrequency = n => frequencies.includes(n);
  const initial = () => ({principal:1000,bp:1200,years:1,m:1,stage:1,trialCount:null,trialDivisor:null,transfer:null});
  function measures(s) {
    const total=s.years*s.m, principal=asFraction(s.principal), r=perPeriod(s.bp,s.m);
    const opening=balance(s.principal,s.bp,s.m,s.stage-1), periodInterest=times(opening,r);
    const amount=balance(s.principal,s.bp,s.m,total), simpleInterest=times(principal,times(r,asFraction(total)));
    return {total,r,opening,periodInterest,closing:add(opening,periodInterest),amount,interest:subtract(amount,principal),
      firstInterest:times(principal,r),separateAmount:add(principal,simpleInterest),
      annualAmount:balance(s.principal,s.bp,1,s.years)};
  }
  function pairResult(s) {
    const count=s.trialCount, rate=s.trialDivisor===null?null:percent(s.bp,s.trialDivisor);
    return {count,rate,countOK:count===s.years*s.m,rateOK:rate!==null&&N.same(rate,percent(s.bp,s.m))};
  }

  function apply(s,key,val) {
    if(key==='drop'){
      const [from,to]=String(val).split('|');
      if(from.startsWith('cal-')&&to==='timeline')return apply(s,'calendar',from.slice(4));
      if(from.startsWith('count-')&&to==='count-target')return apply(s,'count',from.slice(6));
      if(from.startsWith('rate-')&&to==='rate-target')return apply(s,'rate-card',from.slice(5));
      if(from==='first-interest'&&['capitalise','apart'].includes(to))return apply(s,'transfer',to);
      return s;
    }
    if(val===null || val===undefined || String(val).trim()==='')return s;
    const v=Number(val);
    if(key==='calendar'&&isFrequency(v)&&v!==s.m)return {...s,m:v,stage:Math.min(s.stage,v*s.years),transfer:null};
    if(key==='count'&&Number.isInteger(v)&&v>0&&v<=36)return {...s,trialCount:v};
    if(key==='rate-card'&&isFrequency(v))return {...s,trialDivisor:v};
    if(key==='transfer'&&s.m*s.years>=2&&['apart','capitalise'].includes(val)){
      return s.transfer===val?s:{...s,transfer:val,stage:2};
    }
    if(key==='stage'&&Number.isInteger(v)&&v>=1&&v<=s.m*s.years&&v!==s.stage)return {...s,stage:v};
    if(key==='principal'&&Number.isInteger(v)&&v>=100&&v<=10000&&v!==s.principal)return {...s,principal:v};
    if(key==='nominal'&&Number.isInteger(v)&&v>=0&&v<=24&&v*100!==s.bp)return {...s,bp:100*v,trialDivisor:null};
    if(key==='years'&&[1,2,3].includes(v)&&v!==s.years)return {...s,years:v,stage:Math.min(s.stage,v*s.m),trialCount:null,transfer:null};
    return s;
  }

  const caption = (u,z,e) => '<p class="lab-caption">'+M.escape(u.t(z,e))+'</p>';
  const actions = (...buttons) => G.actions(buttons.join(''));
  const evidence = (key,markup) => '<div data-lab-result data-compound="'+key+'">'+markup+'</div>';
  const asSource = (markup,id) => markup.replace('<button ','<button data-object="'+id+'" ');
  const asReceiver = (markup,id) => markup.replace('<button ','<button data-receiver="'+id+'" ');
  const span = (u,z,e) => '<span>'+M.escape(u.t(z,e))+'</span>';
  const reveal = (u,key,on,off) => u.reveal(key,on,off);
  const captionMath = (u,label,quantity) => '<div>'+span(u,...label)+' '+quantity+'</div>';
  function stageMark(s,u) {
    const total=s.m*s.years,w=432,x0=20,x1=412,y=49,at=i=>x0+(x1-x0)*i/total;
    let body='<line x1="'+x0+'" x2="'+x1+'" y1="'+y+'" y2="'+y+'" stroke="#829b9f" stroke-width="3"/>';
    for(let i=0;i<=total;i++){
      const major=i%s.m===0, x=at(i);
      body+='<line x1="'+x+'" x2="'+x+'" y1="'+(major?37:44)+'" y2="'+(major?62:55)+'" stroke="#305866" stroke-width="'+(major?2.2:1.4)+'"/>';
      if(major)body+='<text x="'+x+'" y="82" text-anchor="middle" fill="#22434c" font-size="16">'+i/s.m+'</text>';
    }
    const marker=at(s.stage);
    body+='<line x1="'+at(s.stage-1)+'" x2="'+marker+'" y1="'+y+'" y2="'+y+'" stroke="#178477" stroke-width="6"/>'+
      '<g tabindex="0" data-lab-point="stage" data-x="'+marker+'" data-y="'+y+'" data-step="'+(x1-x0)/total+
      '" role="slider" aria-label="'+M.escape(u.t('拖動期末標記','Drag the end-of-period marker'))+'" aria-valuemin="1" aria-valuemax="'+total+
      '" aria-valuenow="'+s.stage+'" style="cursor:ew-resize"><circle cx="'+marker+'" cy="'+y+'" r="20" fill="transparent"/><circle cx="'+marker+
      '" cy="'+y+'" r="7.5" fill="#147c71" stroke="white" stroke-width="2"/></g>';
    return '<div data-receiver="timeline" class="algebra-tray"><span>'+M.escape(u.t('年期','Time in years'))+'</span>'+
      u.svg(body,['複利期數時間線','Compounding calendar timeline'],w,94,'group')+'</div>';
  }
  function matchingBoard(s,u) {
    const pair=pairResult(s),counts=frequencies.map(m=>m*s.years);
    const rateChoices=s.bp===0?[1]:frequencies;
    const resultBox=(title,content,receiver)=>'<div class="algebra-tray" data-receiver="'+receiver+'">'+
      span(u,...title)+'　<strong class="math">'+content+'</strong></div>';
    return caption(u,'為這份合約配上總期數和每期利率。點選選項或把卡拖入相應位置。','Match a period count and a rate per period to this contract. Tap a card or drag it to its matching box.')+
      resultBox(['我的總期數','My number of periods'],pair.count===null?'□':pair.count,'count-target')+
      actions(...counts.map(n=>asSource(u.button('count',[String(n),String(n)],n,n===s.trialCount),'count-'+n)))+
      resultBox(['我的每期利率','My rate per period'],pair.rate===null?'□':percentHTML(pair.rate),'rate-target')+
      actions(...rateChoices.map(d=>asSource(u.button('rate-card',[percentText(percent(s.bp,d)),percentText(percent(s.bp,d))],d,
        pair.rate!==null&&N.same(pair.rate,percent(s.bp,d))),'rate-'+d)));
  }
  function cashTransfer(s,u) {
    if(s.m*s.years<2)return caption(u,'改用半年期或增加年數，就能安排第一期利息的去向。','Choose half-yearly payments or more years to decide where the first interest payment goes.');
    const token='<span data-object="first-interest" class="term-card" style="display:inline-block;border:1px solid var(--lab-control-border);border-radius:.5rem" aria-label="'+
      M.escape(u.t('拖動第一期利息','Drag the first interest payment'))+'">'+M.escape(u.t('第一期利息','Period 1 interest'))+'</span>';
    const destination=(key,names)=>'<div class="algebra-tray" data-receiver="'+key+'">'+
      asReceiver(u.button('transfer',names,key,s.transfer===key),key)+(s.transfer===key?' '+token:'')+'</div>';
    return caption(u,'第一期的利息放在哪裏？沿用你的選擇，觀察其後各期。','Where should the first interest payment go? Follow your choice through the later periods.')+
      (s.transfer?'':token)+destination('capitalise',['轉入下一期本金','Add to next principal'])+
      destination('apart',['留在戶口外作比較','Keep interest outside for comparison']);
  }
  function calendarRender(s,u) {
    const x=measures(s),pair=pairResult(s);
    let board=u.math(money(asFraction(s.principal))+'　 '+percentText(percent(s.bp))+' '+M.escape(u.t('名義年利率','nominal p.a.')))+
      caption(u,'若一年分兩期，期利率怎樣改變？第二期用哪筆金額作本金？',
        'If the year has two periods, what happens to the rate per period? Which balance earns interest in period two?')+
      actions(...frequencies.map(m=>asSource(u.button('calendar',calendars[m],m,m===s.m),'cal-'+m)))+
      stageMark(s,u)+matchingBoard(s,u);
    let panel=u.range('principal',['原本金（元）','Initial principal ($)'],s.principal,100,10000)+
      u.range('nominal',['名義年利率（%）','Nominal annual rate (%)'],s.bp/100,0,24)+
      u.range('years',['完整年數','Whole years'],s.years,1,3)+
      (x.total>1?u.range('stage',['觀察期數','Inspect period'],s.stage,1,x.total):'')+cashTransfer(s,u);
    const controls=actions(reveal(u,'pair',['核對配對','Check my match'],['隱藏配對核對','Hide match check']),
      reveal(u,'stage-values',['顯示本期本金與利息','Show period principal and interest'],['隱藏本期款項','Hide period amounts']),
      reveal(u,'amount',['比較到期款項','Compare maturity amounts'],['隱藏到期款項','Hide maturity amounts']));
    let details='';
    if(u.visible('pair')){
      let comparison='';
      if(pair.count!==null)comparison+=caption(u,pair.countOK?'你選的總期數符合年期及付款頻率。':'你選的總期數與年期和付款頻率不符。每年期數乘年數是多少？',
        pair.countOK?'Your period count matches the duration and calendar.':'Your count differs from this timeline. Multiply periods per year by the number of years.');
      if(pair.rate!==null)comparison+=caption(u,pair.rateOK?'你選的期利率與名義年利率相符。':'若每期用 '+percentText(pair.rate)+'，名義年利率會是 '+percentText(times(pair.rate,asFraction(s.m)))+'。',
        pair.rateOK?'Your period rate matches the nominal annual rate.':'Using '+percentText(pair.rate)+' each period implies a nominal annual rate of '+percentText(times(pair.rate,asFraction(s.m)))+'.');
      details+=evidence('pair',captionMath(u,['合約的總期數','Contract period count'],u.math(s.m+' × '+s.years+' = '+x.total))+
        captionMath(u,['合約的每期利率','Contract rate per period'],u.math(percentText(percent(s.bp))+' ÷ '+s.m+' = '+percentHTML(percent(s.bp,s.m))))+comparison);
    }
    if(u.visible('stage-values')){
      let period=caption(u,'複利合約第 '+s.stage+' 期，金額顯示至仙。','Compound contract, period '+s.stage+'. Money is displayed to the nearest cent.')+
        captionMath(u,['期初本金','Opening principal'],u.math(money(x.opening)))+
        captionMath(u,['本期利息','Interest this period'],u.math(money(x.periodInterest)))+
        captionMath(u,['期末本利和','Closing amount'],u.math(money(x.closing)));
      if(s.transfer==='apart')period+=caption(u,'若每次把利息留在戶口外，每期仍用 '+money(asFraction(s.principal))+' 計息，得 '+money(x.firstInterest)+'。',
        'If each payment stays outside, the account earns '+money(x.firstInterest)+' per period on the original '+money(asFraction(s.principal))+'.');
      if(s.transfer==='capitalise')period+=caption(u,'每期利息轉回戶口，上期的期末本利和成為下一期本金。','Each interest payment joins the account. One period’s closing amount becomes the next period’s principal.');
      details+=evidence('stage-values',period);
    }
    if(u.visible('amount')){
      details+=evidence('amount',caption(u,'r 是以小數表示的名義年利率，m 是每年期數，t 是年數。只在顯示款項時取至仙。','Here r is the nominal annual rate as a decimal, m is periods per year, and t is years. Round only the displayed amounts to cents.')+
        u.math(M.variable('A')+' = '+M.variable('P')+M.power('(1 + '+M.fraction(M.variable('r'),M.variable('m'))+')',M.variable('m')+M.variable('t')))+
        u.math(M.variable('A')+' = '+s.principal+M.power('(1 + '+M.fraction(percentText(percent(s.bp)),s.m)+')',x.total)+' ≈ '+money(x.amount))+
        captionMath(u,['所得利息','Interest earned'],u.math(M.variable('I')+' = '+M.variable('A')+' − '+M.variable('P')+' ≈ '+money(x.interest)))+
        caption(u,'同一名義年利率若每年複利一次，到期為 '+money(x.annualAmount)+'。所選期制與它相差 '+money(subtract(x.amount,x.annualAmount))+'。',
          'Annual compounding at the same nominal rate gives '+money(x.annualAmount)+'. The selected calendar differs by '+money(subtract(x.amount,x.annualAmount))+'.')+
        (s.transfer==='apart'?caption(u,'若每期利息都另放，連同本金的總值為 '+money(x.separateAmount)+'。',
          'Keeping every payment outside leaves a total of '+money(x.separateAmount)+' including the original principal.'):''));
    }
    return G.workspace(board,panel)+controls+details;
  }
  const calendarModule={title:['改變複利期制','Change the compounding calendar'],fragment:'compounding-calendar',initial,act:apply,render:calendarRender,
    canDrop(s,from,to){return (/^cal-(1|2|4|12)$/.test(from)&&to==='timeline')||(/^count-\d+$/.test(from)&&to==='count-target')||
      (/^rate-(1|2|4|12)$/.test(from)&&to==='rate-target')||(from==='first-interest'&&s.m*s.years>=2&&['capitalise','apart'].includes(to));},
    move(s,key,pt){return key==='stage'&&Number.isFinite(pt[0])?apply(s,'stage',G.clamp(Math.round((pt[0]-20)/392*s.m*s.years),1,s.m*s.years)):s;}};

  const offerInitial=()=>({principal:2000,years:1,bpA:605,bpB:600,mA:1,mB:4,predict:null});
  function offerResult(s) {
    const a=balance(s.principal,s.bpA,s.mA,s.mA*s.years),b=balance(s.principal,s.bpB,s.mB,s.mB*s.years),diff=subtract(b,a);
    return {a,b,diff,winner:diff[0]===0n?'tie':diff[0]>0n?'B':'A'};
  }
  const offerModule={title:['比較兩份存款合約','Compare two savings offers'],fragment:'compare-offers',initial:offerInitial,
    act(s,key,raw){
      if(key==='predict'&&['A','B','tie'].includes(raw))return {...s,predict:raw};
      const v=Number(raw);
      if(['mA','mB'].includes(key)&&isFrequency(v))return {...s,[key]:v};
      if(['rateA','rateB'].includes(key)&&Number.isFinite(v)&&v>=0&&v<=12)return {...s,['bp'+key.at(-1)]:Math.round(v*100)};
      if(key==='years'&&[1,2,3].includes(v))return {...s,years:v};
      return s;
    },
    render(s,u){
      const read=offerResult(s),names={A:['合約 A','Offer A'],B:['合約 B','Offer B'],tie:['相同','Tie']};
      const predictions=actions(...Object.keys(names).map(k=>u.button('predict',names[k],k,s.predict===k)));
      const board=caption(u,'同一筆 '+money(asFraction(s.principal))+' 存款放入兩份合約，哪份的到期本利和較大？',
        'The same '+money(asFraction(s.principal))+' is deposited under each offer. Which has the larger maturity amount?')+
        ['A','B'].map(k=>u.math(k+'　 '+percentText(percent(s['bp'+k]))+' '+M.escape(u.t('名義年利率','nominal p.a.'))+' · '+M.escape(u.t(...calendars[s['m'+k]])))).join('')+predictions;
      const controls=['A','B'].map(k=>u.range('rate'+k,[k+' 名義年利率（%）',k+' nominal annual rate (%)'],s['bp'+k]/100,0,12,.05)+
        u.select('m'+k,[k+' 複利期制',k+' compounding calendar'],s['m'+k],frequencies.map(m=>[m,calendars[m]]))).join('')+
        u.range('years',['完整年數','Whole years'],s.years,1,3);
      let evidenceText='';
      if(u.visible('offers')){
        const difference=read.diff[0]<0n?N.frac(-read.diff[0],read.diff[1]):read.diff;
        const actual=read.winner==='tie'?['兩者的到期本利和完全相同。','Both maturity amounts are exactly equal.']:
          cents(read.a)===cents(read.b)?['兩個顯示金額取至仙後相同；未取近似值時，'+names[read.winner][0]+' 稍高。','Both displayed amounts agree to the cent. Before rounding, '+names[read.winner][1]+' is slightly larger.']:
          [names[read.winner][0]+' 的到期本利和較高。',names[read.winner][1]+' has the higher maturity amount.'];
        evidenceText=evidence('offers',u.math('A　'+money(read.a)+'　 B　'+money(read.b))+
          caption(u,actual[0]+' 相差 '+money(difference)+'。',actual[1]+' The difference, rounded to cents, is '+money(difference)+'.')+
          (s.predict?caption(u,s.predict===read.winner?'你的預測與精確比較吻合。':'檢查各合約的期利率及期數，再修訂預測。',
            s.predict===read.winner?'Your prediction matches the exact comparison.':'Check the rate per period and the number of periods in each offer, then revise your prediction.'):''));
      }
      return G.workspace(board,controls)+actions(reveal(u,'offers',['核對兩份合約','Check both offers'],['隱藏比較結果','Hide comparison']))+evidenceText;
    }};

  function fieldNumber(raw,unit) {
    let s=String(raw??'').normalize('NFKC').trim();
    if(unit==='$')s=s.replace(/^\$\s*/,'');
    if(unit==='%')s=s.replace(/\s*%$/,'');
    if(s.includes(',')){
      if(!/^\d{1,3}(?:,\d{3})+(?:\.\d+)?$/.test(s))return null;
      s=s.replaceAll(',','');
    }
    return N.parse(s);
  }
  const amountOK=(raw,amount)=>N.same(fieldNumber(raw,'$'),N.frac(cents(amount),100));
  const rateOK=(raw,bp)=>N.same(fieldNumber(raw,'%'),N.frac(bp,100));
  const planName=raw=>{const s=String(raw??'').trim().toUpperCase();return /^(TIE|EQUAL|相同|相等|平手)$/.test(s)?'tie':s;};
  const choose=(rng,list)=>list[G.integer(rng,0,list.length-1)];
  const families=[['amount-interest','interest'],['inverse-rate','inverse-principal'],['compare','advantage']];
  const genericHint=['把名義年利率除以每年期數，年數乘每年期數。各中間金額保留原來精度。','Divide the nominal annual rate by periods per year and multiply years by periods per year. Keep intermediate balances unrounded.'];
  const roundingHint=['逐期取至仙會改變下一期的本金。先用未取近似值的本金計算，最後才取至仙。','Rounding each period changes the next opening balance. Carry the unrounded amount forward and round only the final answer.'];
  function prematurelyRounded(p,bp,m,count) {
    let a=asFraction(p);
    const factor=add(asFraction(1),perPeriod(bp,m));
    for(let i=0;i<count;i++)a=N.frac(cents(times(a,factor)),100);
    return a;
  }
  function prompt(p,bp,m,t) {
    const months=12/m;
    return ['本金 '+money(asFraction(p))+'，名義年利率 '+percentText(percent(bp))+'，每 '+months+' 個月複利一次，共 '+t+' 年。',
      'A principal of '+money(asFraction(p))+' earns a nominal annual rate of '+percentText(percent(bp))+', compounded every '+months+' month'+(months===1?'':'s')+' for '+t+' year'+(t===1?'':'s')+'.'];
  }
  const join=(a,b)=>[a[0]+b[0],a[1]+' '+b[1]];
  function generate(rng,level,forced,canonical=false){
    const kind=forced||choose(rng,families[level]);
    let p=canonical?800:choose(rng,[430,640,800,950,1250,1700]),bp=canonical?500:choose(rng,[325,400,500,650,750,800]),
      m=canonical?1:choose(rng,[1,2,4]),t=canonical?2:choose(rng,[1,2,3]);
    const exactFields=(zh,en)=>[zh,en];
    if(kind==='amount-interest'||kind==='interest'){
      const a=balance(p,bp,m,m*t),i=subtract(a,asFraction(p)),single=kind==='interest',facts=prompt(p,bp,m,t);
      const compound=balance(p,bp*m,m,m*t),wrongInterest=subtract(compound,asFraction(p));
      const wrongRounded=prematurelyRounded(p,bp,m,m*t);
      return {data:{kind,p,bp,m,t},answer:single?money(i):[money(a),money(i)],
        fields:single?undefined:[exactFields('到期本利和（元）','Maturity amount ($)'),exactFields('所得利息（元）','Interest earned ($)')],
        prompt:join(facts,single?['求所得利息，取至最接近的仙。','Find just the interest, to the nearest cent.']:
          ['求到期本利和及所得利息，均取至最接近的仙。','Find both the maturity amount and the interest, to the nearest cent.']),
        grade:raw=>single?amountOK(raw,i):Array.isArray(raw)&&raw.length===2&&amountOK(raw[0],a)&&amountOK(raw[1],i),
        diagnose:raw=>{
          const amount=single?null:raw?.[0],interest=single?raw:raw?.[1];
          if(amountOK(interest,a)||(!single&&amountOK(amount,i)))return ['本利和包括原本金。從到期款項減去本金才得到利息。','The maturity amount includes the deposit. Subtract the principal to find interest.'];
          if(m>1&&(amountOK(interest,wrongInterest)||(!single&&amountOK(amount,compound))))return ['你把名義年利率用在每一期。先除以一年內的複利期數。','You applied the annual rate every period. Divide it by the number of periods in one year.'];
          if(cents(wrongRounded)!==cents(a)&&(amountOK(interest,subtract(wrongRounded,asFraction(p)))||(!single&&amountOK(amount,wrongRounded))))return roundingHint;
          return genericHint;
        },hint:genericHint,solution:['每期利率 '+percentText(percent(bp,m))+'，共 '+m*t+' 期。本利和 '+money(a)+'，減本金 '+money(asFraction(p))+' 後利息為 '+money(i)+'。',
          'The rate is '+percentText(percent(bp,m))+' per period for '+m*t+' period'+(m*t===1?'':'s')+'. The maturity amount is '+money(a)+'. Subtract '+money(asFraction(p))+' to get '+money(i)+' interest.']};
    }
    if(kind==='inverse-rate'||kind==='inverse-principal'){
      p=canonical?2000:choose(rng,[1200,1600,2000,2400,3200,4000]);bp=canonical?500:choose(rng,[400,500,600,800,1000,1200]);m=2;t=1;
      const a=balance(p,bp,m,2),quarter=percentText(percent(bp,m)),rateQuestion=kind==='inverse-rate';
      const ask=rateQuestion?['本金 '+money(asFraction(p))+'，每半年複利一次，一年後成為 '+money(a)+'。求名義年利率，以百分數作答。','A deposit of '+money(asFraction(p))+' compounds half-yearly and becomes '+money(a)+' after one year. Find the nominal annual rate as a percentage.']:
        ['某本金以 '+percentText(percent(bp))+' 名義年利率每半年複利一次，一年後成為 '+money(a)+'。原本金是多少元？',
        'A deposit earns '+percentText(percent(bp))+' nominal per annum compounded half-yearly. After one year it is '+money(a)+'. Find the original principal in dollars.'];
      const reason='('+num(1+bp/20000)+')²';
      return {data:{kind,p,bp,m,t},answer:rateQuestion?num(bp/100):String(p),prompt:ask,grade:raw=>rateQuestion?rateOK(raw,bp):amountOK(raw,asFraction(p)),
        hint:['一年共有兩個相同的複利因數。','One year contains two equal growth factors.'],
        diagnose:raw=>rateQuestion&&rateOK(raw,bp/2)?['這是半年利率。名義年利率是兩期利率的總和。','That is the half-year rate. Multiply it by two for the nominal annual rate.']:
          rateQuestion?['先以本利和除以本金，再開平方找出一期的增長因數。','Divide the maturity amount by the deposit, then take the square root to recover one period’s growth factor.']:
          ['把期末本利和除以兩個相同的增長因數來還原本金。','Divide the maturity amount by both growth factors to recover the deposit.'],
        solution:rateQuestion?['一年增長因數為 '+money(a)+' ÷ '+money(asFraction(p))+' = '+reason+'。半年利率 '+quarter+'，名義年利率 '+percentText(percent(bp))+'。',
          'The annual growth factor is '+money(a)+' ÷ '+money(asFraction(p))+' = '+reason+'. The half-year rate is '+quarter+' and the nominal annual rate is '+percentText(percent(bp))+'.']:
          [money(a)+' ÷ '+reason+' = '+money(asFraction(p))+'。',money(a)+' ÷ '+reason+' = '+money(asFraction(p))+'.']};
    }
    p=canonical?2000:choose(rng,[1250,1600,2000,3000,4500]);t=canonical?1:choose(rng,[1,2,3]);
    const annual=canonical?605:choose(rng,[595,600,605,610,615,625]),quarterly=600;
    const reverse=!canonical&&rng()<.5;
    const s={principal:p,years:t,bpA:reverse?quarterly:annual,mA:reverse?4:1,bpB:reverse?annual:quarterly,mB:reverse?1:4};
    const {a,b,winner,diff}=offerResult(s),adv=diff[0]<0n?N.frac(-diff[0],diff[1]):diff,both=kind==='compare';
    const descZ=k=>'合約 '+k+'：名義年利率 '+percentText(percent(s['bp'+k]))+'，'+calendars[s['m'+k]][0]+'複利一次。';
    const descE=k=>'Offer '+k+' quotes '+percentText(percent(s['bp'+k]))+' nominal p.a., compounded '+calendars[s['m'+k]][1].toLowerCase()+'.';
    const plan=['較高本利和的合約（A、B 或相同）','Larger maturity amount (A, B or Tie)'];
    return {data:{kind,...s},answer:both?[winner,money(a),money(b)]:[winner,money(adv)],
      fields:both?[plan,['A 的本利和（元）','A maturity amount ($)'],['B 的本利和（元）','B maturity amount ($)']]:
        [plan,['兩份合約本利和之差的絕對值（元）','Positive difference in maturity amounts ($)']],
      prompt:['本金 '+money(asFraction(p))+'，存 '+t+' 年。'+descZ('A')+descZ('B')+(both?'比較到期本利和，分別寫出兩個金額，取至仙。':'選擇到期本利和較高的合約，並求兩個未取近似值的本利和之差，答案取至仙。'),
        'Deposit '+money(asFraction(p))+' for '+t+' year'+(t===1?'':'s')+'. '+descE('A')+' '+descE('B')+' '+(both?'Choose the larger maturity amount and give both amounts to the nearest cent.':
          'Choose the larger maturity amount. Subtract the unrounded maturity amounts and give the positive difference to the nearest cent.')],
      grade:raw=>Array.isArray(raw)&&raw.length===(both?3:2)&&planName(raw[0])===winner&&(both?amountOK(raw[1],a)&&amountOK(raw[2],b):amountOK(raw[1],adv)),
      hint:genericHint,diagnose:raw=>{
        if(!Array.isArray(raw)||planName(raw[0])!==winner)return ['只比較名義年利率未計入複利頻率。比較相同存款期的到期本利和。','Comparing nominal rates alone misses the compounding frequency. Compare maturity amounts over the same duration.'];
        if(both&&(amountOK(raw[1],subtract(a,asFraction(p)))||amountOK(raw[2],subtract(b,asFraction(p)))))return ['這是利息。題目要包含本金的本利和。','That is interest earned. Include the deposit in each maturity amount.'];
        const earlyA=prematurelyRounded(p,s.bpA,s.mA,t*s.mA),earlyB=prematurelyRounded(p,s.bpB,s.mB,t*s.mB);
        if(both&&(cents(earlyA)!==cents(a)&&amountOK(raw[1],earlyA)||cents(earlyB)!==cents(b)&&amountOK(raw[2],earlyB)))return roundingHint;
        return genericHint;
      },solution:['A 為 '+money(a)+'，B 為 '+money(b)+'。'+winner+' 較高，未取近似值的金額相減後取至仙，相差 '+money(adv)+'。',
        'A matures to '+money(a)+' and B to '+money(b)+'. '+winner+' is larger. Subtracting before rounding gives a difference of '+money(adv)+'.']};
  }
  const visits=[0,0,0];
  function practice(random,level){const i=visits[level]++,types=families[level];return generate(random,level,types[i%types.length],i===0);}
  const section={number:4,path:'3.4-compound-interest',title:['複利息','Compound interest'],modules:[calendarModule,offerModule],generate,practice,
    models:{balance,measures,pairResult,offerResult,cents}};
  root.S3PercentSections ||= {};root.S3PercentSections[4]=section;
  if(typeof module!=='undefined'&&module.exports)module.exports=section;
})(globalThis);
