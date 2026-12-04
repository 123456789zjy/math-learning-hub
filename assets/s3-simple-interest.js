(function (root) {
  'use strict';
  const G = root.S1Planar, N = root.SchoolNumbers;
  const asMoney = n => Array.isArray(n) ? n : N.parse(n);
  const dollars = n => '$' + (Number(N.scaledRounded(asMoney(n),2))/100).toLocaleString('en-HK',{minimumFractionDigits:2,maximumFractionDigits:2});
  const interestFor = (principal,rate,months) => N.calc('×',asMoney(principal),N.frac(rate*months,1200));
  const amount = (p,rate,months) => N.calc('+',asMoney(p),interestFor(p,rate,months));
  const relation = ([n,d]) => (100n*n)%d===0n ? ' = ' : ' ≈ ';
  const monetaryValue = n => relation(asMoney(n))+dollars(n);
  const sourceNames = {principal:['原本金','Initial principal'], current:['年初本利和','Opening balance for this year']};
  const initial = () => ({principal:1200, rate:5, months:24, basis:'', selected:''});
  const transferInitial = () => ({principal:1000, rate:4, months:24, secondRate:5, secondMonths:12, transferred:false});
  const range = {principal:[100,10000],rate:[0,20],months:[0,36],secondRate:[0,20],secondMonths:[0,36]};
  function setParameter(s,key,value) {
    if (!(key in range) || !Number.isInteger(+value) || +value<range[key][0] || +value>range[key][1]) return s;
    return +value===s[key]?s:{...s,[key]:+value};
  }
  function lastPeriod(s) {
    const earlier = Math.max(0,12*(Math.ceil(s.months/12)-1));
    const elapsed = s.months-earlier;
    const opening = amount(s.principal,s.rate,earlier);
    return {earlier,elapsed,opening,actual:interestFor(s.principal,s.rate,elapsed),
      trial:interestFor(s.basis==='current'?opening:s.principal,s.rate,elapsed)};
  }
  function sourceCard(u,key,text,selected) {
    return u.button('select-source',text,key,selected).replace('<button ','<button data-object="'+key+'" style="touch-action:none" ');
  }
  function socket(u,key,text) {
    return u.button('place-source',text,key).replace('<button ','<button data-receiver="'+key+'" ');
  }
  function monthBoard(s,u,key,letter) {
    const month=s[key], x=36+10*month;
    const ticks=Array.from({length:37},(_,i)=>{
      const cx=36+10*i;
      return '<path d="M'+cx+' 54v'+(i%6===0?12:5)+'" stroke="var(--lab-muted)" stroke-width="'+(i%6===0?2:1)+'"/>'+
        (i%6===0?'<text x="'+cx+'" y="86" text-anchor="middle" fill="var(--lab-muted)" font-size="16">'+i+'</text>':'');
    }).join('');
    return u.svg('<text x="34" y="19" font-size="16" fill="var(--lab-ink)">'+u.escape(u.t('合約 '+letter+' · 月','Contract '+letter+' · months'))+'</text>'+
      '<path d="M36 53H396" stroke="var(--lab-control-border)" stroke-width="4"/>'+ticks+
      '<path d="M36 53H'+x+'" stroke="var(--lab-accent)" stroke-width="5"/>'+
      '<g role="slider" data-lab-point="'+key+'" tabindex="0" data-step="10" data-x="'+x+'" data-y="52" aria-valuenow="'+month+
      '" aria-valuemin="0" aria-valuemax="36" aria-label="'+u.escape(u.t('合約 '+letter+' 的月數','Months in contract '+letter))+'" style="cursor:ew-resize;touch-action:none">'+
      '<circle cx="'+x+'" cy="52" r="22" fill="transparent"/><circle cx="'+x+'" cy="52" r="9" fill="var(--lab-accent)" stroke="white" stroke-width="2"/>'+
      '</g>', ['拖動時間標記','Drag the time marker'],435,100,'group');
  }
  const move = (s,k,pt) => ['months','secondMonths'].includes(k)?setParameter(s,k,G.clamp(Math.round((pt[0]-36)/10),0,36)):s;
  const pControls=(s,u)=>u.range('principal',['原本金（元）','Initial principal ($)'],s.principal,100,10000,1)+
    u.range('rate',['A 的年單利率（%）','Annual simple rate for A (%)'],s.rate,0,20);
  const disclose=(u,key,name,hidden)=>u.reveal(key,name,hidden);
  const result=(key,text)=>'<div data-lab-result data-simple="'+key+'">'+text+'</div>';
  const para=text=>'<p>'+text+'</p>';
  const contract = {
    title:['哪一筆金額賺取利息？','Which amount earns interest?'],fragment:'interest-base',initial,move,
    canDrop:(s,from,to)=>Object.hasOwn(sourceNames,from)&&to==='interest-slot',
    act(s,k,v) {
      if(k==='select-source'&&Object.hasOwn(sourceNames,v)) return {...s,selected:v};
      if(k==='place-source'&&v==='interest-slot'&&s.selected) return {...s,basis:s.selected,selected:''};
      if(k==='drop') {
        const [from,to]=v.split('|');
        return this.canDrop(s,from,to)?{...s,basis:from,selected:''}:s;
      }
      return setParameter(s,k,v);
    },
    render(s,u) {
      const period=lastPeriod(s),month=s.months,interest=interestFor(s.principal,s.rate,month);
      const question=para(u.t('這份合約以單利計息。把你認為應用的本金移到所選時段。','This account pays simple interest. Place the amount you think earns interest in the selected interval.'));
      const tray=G.actions(Object.entries(sourceNames).map(([k,v])=>sourceCard(u,k,v,s.selected===k)).join(''))+
        socket(u,'interest-slot',s.basis?sourceNames[s.basis]:['放入計息基準','Place an interest base']);
      const position=para(u.t('已過 '+month+' 個月｜觀察第 '+period.earlier+' 至 '+month+' 個月。','After '+month+' months · inspect months '+period.earlier+' to '+month+'.'));
      const compare=u.visible('basis')? result('basis',s.basis?
        para(u.t('你的基準為 '+dollars(s.basis==='current'?period.opening:s.principal)+'，這段時間預測可賺 '+dollars(period.trial)+'。','Your reference is '+dollars(s.basis==='current'?period.opening:s.principal)+', predicting '+dollars(period.trial)+' in this interval.'))+
          para(u.t('合約每期按原本金 '+dollars(s.principal)+' 計息，本段利息 '+dollars(period.actual)+'。','This contract uses the initial '+dollars(s.principal)+' each period. The interest for this interval is '+dollars(period.actual)+'.')):
        para(u.t('單利合約每期根據原本金 '+dollars(s.principal)+' 計息。可放入另一張卡作比較。','Each period earns interest on the initial '+dollars(s.principal)+'. Place a different card to compare your prediction.'))):'';
      return G.workspace(question+monthBoard(s,u,'months','A')+position+tray,pControls(s,u)+u.range('months',['存款月數','Months elapsed'],month,0,36))+
        G.actions(disclose(u,'basis',['比較計息基準','Compare references'],['收起基準','Hide references'])+
          disclose(u,'interest',['揭示累積利息','Reveal accumulated interest'],['收起利息','Hide interest'])+
          disclose(u,'amount',['揭示本利和','Reveal amount'],['收起本利和','Hide amount']))+
        compare+(u.visible('interest')?result('interest',u.math('I = '+s.principal+' × '+s.rate+'% × '+root.MathRenderer.fraction(month,12)+monetaryValue(interest))):'')+
        (u.visible('amount')?result('amount',u.math('A = P + I'+monetaryValue(amount(s.principal,s.rate,month)))):'');
    }
  };
  const reinvest = {
    title:['轉存到新合約','Reinvest in a new contract'],fragment:'redeposit',initial:transferInitial,move,
    canDrop:(s,from,to)=>from==='matured'&&to==='new-principal',
    act(s,k,v) {
      if((k==='drop'&&v==='matured|new-principal')||(k==='place-source'&&v==='new-principal'&&s.selected==='matured'))
        return {...s,transferred:true,selected:''};
      if(k==='select-source'&&v==='matured') return {...s,selected:v};
      if(k==='withdraw') return {...s,transferred:false,selected:''};
      return setParameter(s,k,v);
    },
    render(s,u) {
      const matured=amount(s.principal,s.rate,s.months);
      const board=para(u.t('合約 A 到期。將整筆本利和移到另一份單利合約 B，觀察第二份合約使用哪個本金。','Contract A matures. Transfer its entire balance to simple-interest contract B and identify the new principal.'))+
        monthBoard(s,u,'months','A')+G.actions(sourceCard(u,'matured',['A 的到期款項','Matured funds from A'],s.selected==='matured')+
        socket(u,'new-principal',s.transferred?['B 已收取轉存款項','Funds received by B']:['轉入 B 作本金','Transfer to B as principal']))+
        (s.transferred?monthBoard(s,u,'secondMonths','B')+u.button('withdraw',['撤回轉存','Withdraw transfer']):'');
      const controls=pControls(s,u)+u.range('months',['A 的存款月數','Months in A'],s.months,0,36)+
        u.range('secondRate',['B 的年單利率（%）','Annual simple rate for B (%)'],s.secondRate,0,20)+
        u.range('secondMonths',['B 的存款月數','Months in B'],s.secondMonths,0,36);
      const final=amount(matured,s.secondRate,s.secondMonths);
      return G.workspace(board,controls)+G.actions(disclose(u,'first',['揭示 A 的到期款項','Reveal A’s matured amount'],['收起 A 的款項','Hide amount A'])+
        (s.transferred?disclose(u,'second',['揭示 B 的利息及本利和','Reveal interest and amount B'],['收起 B 的款項','Hide amount B']):''))+
        (u.visible('first')?result('first',u.math('A = '+dollars(s.principal)+' × (1 + '+s.rate+'% × '+root.MathRenderer.fraction(s.months,12)+')'+monetaryValue(matured))):'')+
        (s.transferred&&u.visible('second')?result('second',para(u.t('B 以 A 的全部到期款項作新本金。','B starts with the entire matured amount from A.'))+u.math('P₂'+monetaryValue(matured))+
          u.math('I₂'+monetaryValue(interestFor(matured,s.secondRate,s.secondMonths))+'　　A₂'+monetaryValue(final))):'');
    }
  };

  const families = [['interest-amount','find-months'],['annual-rate','principal'],['redeposit','reverse-transfer']];
  function question(random,level,requested) {
    const pick=(a,b)=>G.integer(random,a,b);
    const kind=requested||families[level][pick(0,1)];
    // Multiples of 1200 keep the first contract's monthly interest exact.
    const principal=1200*pick(1,8), rate=pick(2,12), months=pick(3,17);
    const earned=principal/1200*rate*months, total=principal+earned;
    const secondRate=pick(2,9), secondYears=pick(1,3);
    const secondTotal=Number(N.scaledRounded(amount(total,secondRate,secondYears*12),2))/100;
    let prompt, fields, shown, expected, method, traps=[];
    const moneyField=['金額（元）','Amount ($)'], principalField=['原本金（元）','Initial principal ($)'];
    const terms=months+' mo';
    switch(kind){
      case 'interest-amount':
        shown=dollars(principal)+'　'+rate+'% p.a.　'+terms;
        prompt=['這筆存款按單利計息。求所賺利息及到期本利和。','A deposit earns simple interest. Find the interest and the total amount at maturity.'];
        fields=[['利息（元）','Interest ($)'],['本利和（元）','Amount at maturity ($)']];expected=[earned,total];
        method=['把月數除以 12，求出利息後加回原本金。','Convert months to years. Add the interest to the original principal for the amount.'];
        traps=[[earned*12,'months'],[total,'balance']];break;
      case 'find-months':
        shown='P = '+dollars(principal)+'　'+rate+'% p.a.　 I = '+dollars(earned);
        prompt=['存款按單利計息。需要多少個月才賺得所示利息？','How many months of simple interest earn the interest shown?'];
        fields=[['存款月數','Number of months']];expected=[months];
        method=['先求一個月所賺的利息，再把總利息除以這個數。','Divide the interest earned by the interest earned each month.'];
        traps=[[months/12,'months']];break;
      case 'annual-rate':
        shown='P = '+dollars(principal)+'　 A = '+dollars(total)+'　'+terms;
        prompt=['這份單利合約的年利率是多少？輸入百分數。','Find the simple annual interest rate for this contract. Enter a percentage.'];
        fields=[['年利率（%）','Annual rate (%)']];expected=[rate];
        method=['利息是本利和與本金之差。以本金及年期計算年利率。','Subtract principal from amount. Divide the interest by the initial principal and time in years, then express the rate as a percentage.'];
        traps=[[rate/12,'months'],[rate/100,'percent']];break;
      case 'principal':
        shown='A = '+dollars(total)+'　'+rate+'% p.a.　'+terms;
        prompt=['已知到期本利和、年單利率及存款月數。求原本金。','Given the amount at maturity, annual simple rate and number of months, find the principal.'];
        fields=[principalField];expected=[principal];
        method=['把本利和除以相應的單利增長因子。','Divide the amount by its simple-interest growth factor.'];
        traps=[[total,'balance'],[total*(1-rate*months/1200),'inverse']];break;
      case 'redeposit':
      case 'reverse-transfer': {
        const reverse=kind==='reverse-transfer';
        shown=(reverse?'A₂ = '+dollars(secondTotal):'P₁ = '+dollars(principal))+'　 A: '+rate+'% p.a. · '+terms+'　 B: '+secondRate+'% p.a. · '+secondYears+' y';
        prompt=reverse?['兩份合約均以單利計息，第一份到期後將整筆款項轉存。根據第二份合約的最終本利和，求 A 的原本金。','Both contracts pay simple interest. All funds from A are redeposited into B. Use B’s final amount to recover A’s original principal.']:
          ['合約 A 到期後，整筆本利和轉存到合約 B。兩份合約均以單利計息。求 B 的新本金及到期本利和。','Transfer the whole matured amount from A into B. Both contracts earn simple interest. Find B’s starting principal and its amount at maturity.'];
        fields=reverse?[principalField]:[['B 的本金（元）','Principal in B ($)'],moneyField];
        expected=reverse?[principal]:[total,secondTotal];
        method=reverse?['由最後一份合約倒推：先除以 B 的增長因子，再除以 A 的。','Undo contract B by dividing by its factor, then divide by A’s factor.']:
          ['A 的全部本利和成為 B 的新本金。用新本金計算 B 的利息。','All of A’s matured amount becomes B’s principal. Calculate B’s interest on that sum.'];
        traps=reverse?[[total,'new-base']]:[[principal,'new-base']];break;
      }
    }
    const feedback={
      months:['年利率以一年為單位。核對月數與年數的換算。','The rate is per year. Check the conversion between months and years.'],
      balance:['分清原本金、已賺利息及到期本利和。','Distinguish the starting principal, interest earned and total at maturity.'],
      percent:['這個欄位以百分數作答。','Express the annual rate as a percentage.'],
      inverse:['逆推原值時應除以增長因子。','Recover an original value by dividing by its growth factor.'],
      'new-base':['轉存當日，A 的整筆本利和成為 B 的本金。','On transfer, the whole matured amount from A becomes B’s new principal.']
    };
    function match(value,number) {
      let raw=String(value??'').normalize('NFKC').trim();
      if(kind==='annual-rate')raw=raw.replace(/%$/,'');
      else if(kind!=='find-months')raw=raw.replace(/^\$/,'');
      if (/^[+-]?\d{1,3}(?:,\d{3})+(?:\.\d+)?$/.test(raw)) raw=raw.replace(/,/g,'');
      return N.same(N.parse(raw),N.parse(String(+number.toFixed(8))));
    }
    function submitted(raw) {return Array.isArray(raw)?raw:[raw];}
    return {kind,prompt,fields,answer:expected.map(String),figure:u=>u.math(shown),
      grade:raw=>submitted(raw).length===expected.length&&expected.every((v,i)=>match(submitted(raw)[i],v)),
      diagnose:raw=>{
        const entries=submitted(raw);
        for(const [wrong,key] of traps) if(!match(entries[0],expected[0])&&match(entries[0],wrong))return feedback[key];
        if(entries.length>1&&match(entries[0],expected[0])) return feedback[kind==='redeposit'?'new-base':'balance'];
        return method;
      },hint:method,
      solution:[method[0]+'　'+expected.map((n,i)=>fields[i][0]+' = '+n).join('，')+'。',
        method[1]+' '+expected.map((n,i)=>fields[i][1]+' = '+n).join(', ')+'.']};
  }
  const visit=[0,0,0];
  const section={modules:[contract,reinvest],generate:question,
    practice:(r,level)=>question(r,level,families[level][visit[level]++%2])};
  root.S3PercentSections ||= {};
  root.S3PercentSections[3]=section;
  if(typeof module!=='undefined'&&module.exports) module.exports={contract,reinvest,lastPeriod,amount,question};
})(globalThis);
