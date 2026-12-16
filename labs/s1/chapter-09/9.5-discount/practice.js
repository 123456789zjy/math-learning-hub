(function (root) {
  'use strict';
  const chapter = root.S1Labs?.[9] || require('../../../../assets/s1-chapter-09');
  const N = root.SchoolNumbers || require('../../../../assets/shared/number-engine');
  const M = root.MathRenderer || require('../../../../assets/shared/math-renderer');

  // S95e. Prices are integer cents, rates are in percentage points.
  const families = [
    ['saved','discount','paid','change'],
    ['marked','unpaid','fromSaved','profit'],
    ['markup','fixed','targetMark','targetRate']
  ];
  const products = [
    ['一個背囊','backpack'], ['一副耳機','pair of headphones'], ['一盞檯燈','desk lamp'],
    ['一套圖書','set of books'], ['一張書枱','desk'], ['一件外套','jacket']
  ];
  const sign = n => n < 0 ? '−' : n > 0 ? '+' : '';
  const money = n => '$' + (n/100).toFixed(n%100 ? 2 : 0);
  const cash = n => sign(n) + money(Math.abs(n));
  const rate = n => sign(n) + Math.abs(n) + '%';
  const labels = {
    m:['標價','Marked price'], s:['實付金額','Amount paid'], d:['折扣率','Discount percentage'],
    a:['節省額','Amount saved'], diff:['價格變化','Change in price'],
    change:['價格百分變化','Percentage change in price'], net:['盈虧額','Signed profit or loss'],
    profit:['盈虧率','Signed profit or loss percentage'], sale:['售價','Selling price']
  };
  const unknown = {saved:'a',discount:'d',paid:'s',change:'change',marked:'m',unpaid:'a',
    fromSaved:'s',profit:'profit',markup:'net',fixed:'profit',targetMark:'m',targetRate:'d'};
  const givens = {saved:'ms',discount:'ms',paid:'md',change:'ms',marked:'sd',unpaid:'sd',
    fromSaved:'ad',profit:'cms',markup:'cud',fixed:'cua',targetMark:'ctd',targetRate:'ctm'};
  const hints = {
    saved:['把付款段和節省段拼起來，會回到哪個價？','Which price do the paid and saved parts make together?'],
    discount:['先指出顧客少付的一段。要用哪一個價錢作整體？','Identify the saving. Which price represents the whole?'],
    paid:['優惠券標出的是減去的部分。顧客付的是哪一段？','The coupon describes what comes off. Which part is paid?'],
    change:['哪個是原價？從原價移到售價，箭嘴指向哪一邊？','Which price came first? Which way does the price move?'],
    marked:['收據寫的是實付。它佔標價的百分之幾？','What fraction of the marked price is on the receipt?'],
    unpaid:['先由實付找回整張價牌，再想想還欠哪一段。','Use the amount paid to reconstruct the whole price tag. Which part is missing?'],
    fromSaved:['這筆錢指的是售價，還是標價與售價的差？','Does this amount represent the payment or the gap between the two prices?'],
    profit:['想像你是店主。你付出了多少，又收回多少？','As the shopkeeper, what did you pay and what did you collect?'],
    markup:['先找出兩個百分率各自的基準。','Identify the reference price for each percentage.'],
    fixed:['減去的是金額。店主怎樣由標價走到實收的金額？','The discount is in dollars. How do you get from the price tag to the receipt?'],
    targetMark:['先想店主需要收回多少。這筆錢佔標價多大部分？','How much must the shop collect, and what share of the marked price is that?'],
    targetRate:['先按店主的目標找出售價。從標價到這個售價，相差多少？','Find the selling price the shop needs. How far below the marked price is it?']
  };

  function draw(random, kind) {
    const pick = a => a[Math.floor(random()*a.length)];
    const int = n => Math.floor(random()*n);
    const discount = () => pick([5,7.5,10,12,12.5,15,16,20,22.5,25,30,35,40,45,50,60,75,80]);
    let m,s,d,c,u,t;
    if (kind==='targetMark' || kind==='targetRate') {
      // Choose compatible bases, then recover one of them from the printed data.
      d=pick([5,10,12,15,20,25,30,35,40,45,50]);
      t=kind==='targetMark' ? pick([5,8,10,12,15,20,25,30]) : pick([-20,-15,-10,-5,-4,5,8,10,15,20]);
      const unit=100*(1+int(12));
      c=unit*(100-d);
      m=unit*(100+t);
      s=c*(100+t)/100;
    } else if (kind==='markup' || kind==='fixed' || kind==='profit') {
      c=2000*(2+int(36));
      u=pick([10,15,20,25,30,35,40,50,60]);
      m=c*(100+u)/100;
      if (kind==='markup') {
        if (!int(6)) {u=25;m=5*c/4;d=20;}
        else d=pick([5,10,12,15,20,25,30,35,40,50]);
        s=m*(100-d)/100;
      } else {
        // An exact signed rate avoids a hidden rounding rule in the task.
        const p=pick([-35,-25,-20,-15,-10,-5,0,5,7.5,10,12.5,15,20,25,30].filter(x=>x<u));
        s=c*(100+p)/100;
      }
    } else {
      m=(10+int(201))*400;
      d=families[0].includes(kind) && !int(12) ? pick([0,100]) : discount();
      s=m*(100-d)/100;
    }
    const deal={m,s,c,d,u,t,a:m-s};
    const given=Object.fromEntries([...givens[kind]].map(k=>[k,deal[k]]));
    const result=solve(given);
    if(result.m!==m || result.s!==s || result.a!==m-s || result.c!==c)
      throw Error('Discount problem does not reconstruct the intended transaction');
    return {given,result};
  }

  // Solve from the public givens only. Do not grade using a hidden amount
  // that was used to generate the question. Reject underdetermined inverses.
  function solve({m,s,a,c,u,d,t}) {
    if (t!=null) s=c*(100+t)/100;
    if (u!=null) m=c*(100+u)/100;
    if (m==null) {
      if (s!=null && d<100) m=100*s/(100-d);
      else if (a!=null && d>0) m=100*a/d;
      else throw Error('No unique marked price');
    }
    if (s==null) s=a!=null ? m-a : m*(100-d)/100;
    if (!(Number.isSafeInteger(m) && Number.isSafeInteger(s) && m>0 && s>=0 && s<=m) ||
      (c!=null && !(Number.isSafeInteger(c) && c>0)) ||
      (a!=null && a!==m-s) || (d!=null && d*m!==100*(m-s))) throw Error('Invalid discount transaction');
    return {m,s,c,u,t,a:m-s,net:s-(c??0)};
  }

  function question(kind, [zh,en], g) {
    const {c,u,d,t}=g;
    const dollars=k=>money(g[k]);
    const item='A '+en;
    const pair=()=>[zh+'標價 '+dollars('m')+'，售價 '+dollars('s')+'。',item+' is marked at '+dollars('m')+' and sold for '+dollars('s')+'. '];
    const receipt=()=>['購買'+zh+'，實付 '+dollars('s')+'，折扣率為 '+d+'%。','A customer paid '+dollars('s')+' for a '+en+' after a discount of '+d+'%. '];
    const raised=()=>[zh+'的成本為 '+money(c)+'，店主按成本加價 '+u+'% 定出標價，','A shop buys a '+en+' for '+money(c)+' and marks it up by '+u+'%. '];
    const target=()=>[zh+'的成本為 '+money(c)+'，店主打算'+(t>0?'賺':'蝕')+Math.abs(t)+'%。',
      item+' costs the shop '+money(c)+'. The shop plans to sell it at a '+(t>0?'profit':'loss')+' of '+Math.abs(t)+'%. '];
    const howMuch=['求帶號盈虧額，以元作答，盈利為正，虧損為負。','Find the signed profit or loss in dollars (profit positive, loss negative).'];
    const howMany=['求帶號盈虧率，盈利為正，虧損為負。','Find the signed profit or loss percentage (profit positive, loss negative).'];
    const join=(...parts)=>[0,1].map(i=>parts.map(p=>p[i]).join(''));
    switch (kind) {
      case 'saved': return join(pair(),['顧客節省了多少元？','Find the amount saved.']);
      case 'discount': return join(pair(),['求折扣率，填非負值。','Find the discount percentage as a non-negative value.']);
      case 'paid': return [zh+'標價 '+dollars('m')+'，折扣率為 '+d+'%。顧客實付多少元？',
        item+' is marked at '+dollars('m')+' with a discount of '+d+'%. Find the amount paid.'];
      case 'change': return join(pair(),['由標價到售價，求帶正負號的價格百分變化。','Find the signed percentage change from the marked price to the selling price.']);
      case 'marked': return join(receipt(),['求標價。','Find the marked price.']);
      case 'unpaid': return join(receipt(),['顧客節省了多少元？','Find the amount saved.']);
      case 'fromSaved': return ['購買'+zh+'時節省了 '+dollars('a')+'，折扣率為 '+d+'%。顧客實付多少元？',
        'A customer saved '+dollars('a')+' on a '+en+' at a discount of '+d+'%. Find the amount paid.'];
      case 'profit': return join([zh+'的成本為 '+money(c)+'，標價 '+dollars('m')+'，售價 '+dollars('s')+'。',
        item+' costs the shop '+money(c)+', is marked at '+dollars('m')+' and sells for '+dollars('s')+'. '],howMany);
      case 'markup': return join(raised(),['再按標價減 '+d+'% 出售。','The shop then gives a '+d+'% discount. '],howMuch);
      case 'fixed': return join(raised(),['再從標價減去 '+dollars('a')+' 出售。','The shop then takes '+dollars('a')+' off the marked price. '],howMany);
      case 'targetMark': return join(target(),['若承諾減價 '+d+'%，應定出多少元的標價？','With a '+d+'% discount, what marked price is needed?']);
      case 'targetRate': return join(target(),['若標價為 '+dollars('m')+'，求折扣率。','The marked price is '+dollars('m')+'. Find the discount percentage.']);
    }
  }

  function parse(raw, currency) {
    if(Array.isArray(raw) && raw.length!==1)return null;
    let str=String((Array.isArray(raw)?raw[0]:raw)??'').normalize('NFKC').trim().replace(/−/g,'-');
    if(currency)str=str.replace(/^([+-])\$\s*(?=\d|\.)/,'$1').replace(/^\$\s*/,'');
    else str=str.replace(/%$/,'').trim();
    return N.parse(str);
  }

  function build(random,kind) {
    const {given,result}=draw(random,kind);
    const {m,s,a,u,t,c,net}=result;
    const key=unknown[kind], currency=['m','s','a','net'].includes(key);
    const expected=currency ? N.frac(result[key],100) :
      key==='profit' ? N.frac(100*net,c) : N.frac((key==='change'?-100:100)*a,m);
    if(100n%expected[1])throw Error('Practice expects a terminating answer within two decimal places');
    const prompt=question(kind,products[Math.floor(random()*products.length)],given);
    const fields=[labels[key].map(label=>label+(currency?' ($)':' (%)'))];
    const grade=raw=>N.same(parse(raw,currency),expected);

    function diagnose(raw) {
      const f=parse(raw,currency);
      if(!f)return currency?['請以元作答，可輸入數值或分數。','Enter a number or fraction in dollars.']:
        ['請輸入百分數的數值或分數，勿加貨幣符號。','Enter a number or fraction in percent without a currency symbol.'];
      if(N.same(f,expected))return null;
      // A printed rate can include half a percentage point. Scale both sides
      // before constructing an integer fraction, including for wrong guesses.
      const is=(n,den=100)=>den!==0 && N.same(f,N.frac(n*10,den*10));
      const flipped=N.same(f,[-expected[0],expected[1]]);
      if(flipped && key==='change')return ['你找到了減幅。從標價移到售價時，應用甚麼符號？','That is the size of the reduction. Which sign shows the direction of the price change?'];
      if(flipped && (key==='profit'||key==='net'))return ['比較售價和成本，店主收回的錢比付出的多還是少？','Compare the sale with the cost. Did the shop receive more or less than it paid?'];
      if(f[0]<0n && !['profit','net','change'].includes(key))return ['題目問金額或折扣幅度。檢查減法的方向。','The requested price or size of a discount cannot be negative. Check the order of subtraction.'];
      if((key==='d'||key==='change') && is(100*s,m))return ['你找的是實付佔標價的比例。哪一段代表減去的部分？','You found the share paid. Which part represents the reduction?'];
      if((key==='d'||key==='change') && is((key==='change'?-100:100)*a,s))return ['你用售價作基準。減價前的價牌寫着多少？','That uses the selling price. Which price was on the tag before the reduction?'];
      if(key==='profit' && is(net))return ['你找到了盈虧額。把它除以成本再乘 100%，才是盈虧率。','You found the cash change. Divide by cost and multiply by 100% to find the rate.'];
      if(key==='profit' && is(100*net,m))return ['你以標價為分母。計算店主盈虧時，哪一筆才是投入的錢？','You used the marked price. How much did the shop invest?'];
      if(key==='profit' && is(100*net,s))return ['你用的是售價。店主買入時付了多少？','That uses the selling price. What did the shop pay?'];
      if(kind==='fixed' && is(u*100-a))return ['折扣券寫的是元。先從標價扣除金額，再與成本比較。','The coupon gives dollars. Subtract it from the marked price before comparing with cost.'];
      if(kind==='markup' && is(c*(u-given.d),10000))return ['兩個百分率的基準不同。請指出加價及減價各用哪張價牌。','The two percentages have different bases. Point to the price each one uses.'];
      if(kind==='unpaid' && is(s*given.d,10000))return ['你以實付金額乘折扣率。這個百分率原本是按哪個價錢計算？','You took a fraction of the payment. Which price does the discount percentage refer to?'];
      if((kind==='unpaid'||kind==='fromSaved') && is(m))return ['這是標價。題目要的是整條還是其中一段？','That is the marked price. Does the question ask for the whole strip or just part of it?'];
      if(kind==='fromSaved' && is(a,100-given.d))return ['給的是節省額。它對應折扣率還是付款率？','The given amount is the saving. Does it represent the percentage saved or paid?'];
      if((kind==='marked'||kind==='targetMark') && is(s*(100-given.d),10000))return ['你的標價比售價低。由實付退回標價，應乘還是除以付款率？','Your price tag is below the payment. Should you multiply or divide to undo the discount?'];
      if(key==='m' && is(s))return ['這是售價。標價還要包括哪一段？','That is the selling price. What else belongs in the marked price?'];
      if((key==='a' && is(s))||(key==='s' && is(a)))return ['請分清付款段和節省段。兩段拼起來才是標價。','Distinguish the paid and saved parts. They make up the marked price together.'];
      if(key==='net' && is(s))return ['店主收到的是售價。還需要扣去哪一項？','That is the sale. Which expense has the shop still to subtract?'];
      return hints[kind];
    }

    function solutionHtml(ui) {
      const lines=[];
      const line=(name,expr)=>lines.push('<div><span>'+ui.text(labels[name])+'</span>'+ui.math(expr)+'</div>');
      const minus=(name,x,y)=>line(name,money(x)+' − '+money(y)+' = '+money(x-y));
      const signed=(name,x,y)=>line(name,money(x)+' − '+money(y)+' = '+cash(x-y));
      const percent=(x,y)=>line(key,M.fraction(key==='d'?money(x):cash(x),money(y))+' × 100% = '+
        (key==='d'?(100*x/y)+'%':rate(100*x/y)));
      const complement=given.d==null?'':'(1 − '+given.d+'%)';
      if (kind==='markup'||kind==='fixed') {
        line('m',money(c)+' × (1 + '+u+'%) = '+money(m));
        if(kind==='fixed')minus('sale',m,a);
        else line('sale',money(m)+' × '+complement+' = '+money(s));
      } else if (kind==='targetMark'||kind==='targetRate') {
        line('sale',money(c)+' × (1 '+(t<0?'− ':'+ ')+Math.abs(t)+'%) = '+money(s));
      }
      if(key==='net'||key==='profit') {
        signed('net',s,c);
        if(key==='profit')percent(net,c);
      } else if (key==='change') {
        signed('diff',s,m);percent(-a,m);
      } else if (kind==='paid') {
        line('s',money(m)+' × '+complement+' = '+money(s));
      } else if (kind==='fromSaved') {
        line('m',money(a)+' ÷ '+given.d+'% = '+money(m));minus('s',m,a);
      } else {
        if (given.m==null)line('m',money(s)+' ÷ '+complement+' = '+money(m));
        if(key==='a'||key==='d')minus('a',m,s);
        if(key==='d')percent(a,m);
      }
      return '<div class="s95-steps">'+lines.join('')+'</div>';
    }
    return {fields,prompt,hint:hints[kind],grade,diagnose,retry:true,solutionHtml};
  }

  chapter.sections[4].practice=(random,level)=>{
    const pool=families[level];
    return build(random,pool[Math.floor(random()*pool.length)]);
  };
  if(typeof module!=='undefined')module.exports={families,build};
})(globalThis);
