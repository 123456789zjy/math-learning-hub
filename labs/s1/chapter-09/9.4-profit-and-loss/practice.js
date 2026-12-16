(function (root) {
  'use strict';
  const chapter = root.S1Labs?.[9] || require('../../../../assets/s1-chapter-09');
  const N = root.SchoolNumbers || require('../../../../assets/shared/number-engine');
  const M = root.MathRenderer || require('../../../../assets/shared/math-renderer');

  // S94e. All prices in the model are integer cents. p is in percentage points.
  const families = [
    ['amount', 'rate', 'loss'],
    ['sale', 'cost', 'rateFromSale'],
    ['saleFromAmount', 'combined', 'combinedInverse']
  ];
  const contexts = [
    ['書店的一套圖書', 'A set of books'], ['運動店的一副球拍', 'A pair of rackets'],
    ['市集的一個背囊', 'A backpack'], ['小店的一盞枱燈', 'A desk lamp'],
    ['文具店的一箱畫紙', 'A box of drawing paper'], ['樂器店的一支直笛', 'A recorder']
  ];
  const dollars = n => '$' + (n / 100).toFixed(n % 100 ? 2 : 0);
  const sign = n => n < 0 ? '−' : n > 0 ? '+' : '';
  const cash = n => sign(n) + dollars(Math.abs(n));
  const percent = n => sign(n) + Math.abs(n) + '%';
  const mul = p => '(1 ' + (p < 0 ? '− ' : '+ ') + Math.abs(p) + '%)';
  const diff = ['盈虧額', 'Signed profit or loss'];
  const rate = ['盈虧率', 'Signed profit or loss percentage'];
  const loss = ['虧損率', 'Percentage loss'];
  const sale = ['售價', 'Selling price'];
  const cost = ['成本價', 'Cost price'];
  const overall = ['整體盈虧率', 'Overall signed percentage'];
  const labels = {amount:diff, rate, loss, sale, cost, rateFromSale:rate, saleFromAmount:sale,
    combined:overall, combinedInverse:overall};
  const hints = {
    amount:['比較兩張價牌。店主付出哪筆錢，收回哪筆錢？', 'Which amount did the shop pay and which did it receive?'],
    rate:['先找相差的金額。交易前，店主付了多少？','Find the change in dollars. How much did the shop pay to start with?'],
    loss:['指出少收的那一段。要跟哪個價錢比較？','Which part was lost? Which price represents the whole?'],
    sale:['把成本看作一整條。售價會比這條長還是短？','Start with a strip for cost. Will the selling price extend it or fall short?'],
    cost:['圖上若以成本代表一整條，收回的錢佔多少？','With cost as one whole strip, what percentage did the shop receive?'],
    rateFromSale:['沿售價退回買入的一刻。要補回還是扣去那筆差額？','Trace the sale back to the purchase. Should you restore or remove the difference?'],
    saleFromAmount:['已知金額是差額。先認清它佔哪個價錢的一部分。','The given amount is the difference. Which price is its reference?'],
    combined:['若把兩張買入單合成一張，應用哪個金額作比較？','Imagine a single purchase receipt. Which amount is the reference now?'],
    combinedInverse:['先還原甲的買入單，再合併兩件貨品的收支。','Reconstruct A’s purchase receipt first. Then combine the two transactions.']
  };

  function draw(random, kind) {
    const pick = xs => xs[Math.floor(random() * xs.length)];
    const int = max => Math.floor(random() * max);
    if (kind === 'combined' || kind === 'combinedInverse') {
      // Include pairs with equal selling prices, equal costs, and neither.
      const [a,b] = pick([[2,3],[3,2],[1,1],[1,2],[1,3],[3,4],[4,3],[2,5]]);
      const unit = 400 * (4 + int(47));
      const c = a * unit, c2 = b * unit;
      const equalSale = a + b === 5 && int(2) === 0;
      const p = equalSale ? (a === 2 ? 20 : -20) : pick([-35,-25,-15,-10,-5,5,10,15,25,35]);
      const totalRate = equalSale ? -4 : pick([-12,-7.5,-5,-2.5,0,2.5,5,7.5,12]);
      const s = c * (100 + p) / 100;
      const s2 = (c + c2) * (100 + totalRate) / 100 - s;
      return {c,s,p,c2,s2,totalRate};
    }
    const c = 400 * (5 + int(246));
    const magnitude = pick([5,7.5,8,10,12,12.5,15,18,20,25,30,32,35,40,45,50,60,75,80]);
    let p = kind === 'loss' || int(2) ? -magnitude : magnitude;
    if (['amount','rate','sale'].includes(kind) && !int(10)) p = 0;
    return {c,p,s:c * (100 + p) / 100};
  }

  // Keep just the information printed on each question. Reconstruct and check
  // the transaction against it before displaying a solution or grading a reply.
  function factsFor(kind, {c,s,p,c2,s2}) {
    switch (kind) {
      case 'sale': return {c,p};
      case 'cost': return {s,p};
      case 'saleFromAmount': return {d:s-c,p};
      case 'rateFromSale': return {s,d:s-c};
      case 'combinedInverse': return {s,p,c2,s2};
      case 'combined': return {c,s,c2,s2};
      default: return {c,s};
    }
  }
  function verify(kind, facts, transaction) {
    let {c,s,p,d,c2=0,s2=0} = facts;
    if (kind === 'saleFromAmount') {
      c = 100*d/p;
      s = c+d;
    } else if (kind === 'rateFromSale') c = s-d;
    else if (c == null) c = 100*s/(100+p);
    else if (s == null) s = c+c*p/100;
    const total = c+c2;
    if (![c,s,c2,s2].every(Number.isSafeInteger) || c<=0 || s<=0 || c!==transaction.c ||
        s!==transaction.s || (s-c)*100!==c*transaction.p || (kind==='loss' && s>=c) ||
        (facts.c2!=null && (c2<=0 || s2<=0 || 100*(s+s2-total)!==total*transaction.totalRate))) {
      throw new Error('Inconsistent profit or loss givens');
    }
  }

  function wording(kind, item, {c,s,p,d,c2,s2}) {
    const outcome = (n, amount) => n<0 ? ['虧損 '+amount,'a loss of '+amount] :
      n>0 ? ['盈利 '+amount,'a profit of '+amount] : ['剛好回本','break-even'];
    const move = p == null ? null : outcome(p,Math.abs(p)+'%');
    const gap = d == null ? null : outcome(d,dollars(Math.abs(d)));
    const A = c == null ? null : dollars(c), B = s == null ? null : dollars(s);
    const signed = ['（盈利為正，虧損為負）',' (positive for profit, negative for loss)'];
    if (c2!=null) {
      const first = kind==='combined' ? ['甲的成本為 '+A+'，售價為 '+B,'Item A cost '+A+' and sold for '+B] :
        ['甲的售價為 '+B+'，'+move[0],'Item A sold for '+B+' at '+move[1]];
      return [first[0]+'。乙的成本為 '+dollars(c2)+'，售價為 '+dollars(s2)+'。求兩件的整體盈虧率'+signed[0]+'。',
        first[1]+'. Item B cost '+dollars(c2)+' and sold for '+dollars(s2)+'. Find the overall signed profit or loss percentage'+signed[1]+'.'];
    }
    let words;
    if (kind==='sale') words = ['成本為 '+A+'，'+move[0]+'。求售價。','cost '+A+' and was sold at '+move[1]+'. Find the selling price.'];
    else if (kind==='cost') words = ['售價為 '+B+'，'+move[0]+'。求成本價。','sold for '+B+' at '+move[1]+'. Find the cost price.'];
    else if (kind==='rateFromSale') words = ['售價為 '+B+'，'+gap[0]+'。求盈虧率'+signed[0]+'。',
      'sold for '+B+' at '+gap[1]+'. Find the signed profit or loss percentage'+signed[1]+'.'];
    else if (kind==='saleFromAmount') words = [gap[0]+'，相當於成本的 '+Math.abs(p)+'%。求售價。',
      'was sold at '+gap[1]+', equal to '+Math.abs(p)+'% of its cost. Find the selling price.'];
    else {
      const ask = kind==='loss' ? ['求虧損率，填非負值。','Find the percentage loss as a non-negative value.'] :
        ['求'+labels[kind][0]+signed[0]+'。','Find the '+labels[kind][1].toLowerCase()+signed[1]+'.'];
      words=['成本為 '+A+'，售價為 '+B+'。'+ask[0],'cost '+A+' and sold for '+B+'. '+ask[1]];
    }
    return [item[0]+words[0],item[1]+' '+words[1]];
  }

  function read(input, money) {
    if (Array.isArray(input) && input.length!==1) return null;
    let str=String((Array.isArray(input) ? input[0] : input) ?? '').normalize('NFKC').trim().replace(/−/g,'-');
    // Permit −$12, $−12, or just −12. Reject duplicated units and signs.
    if (money) str=str.replace(/^([+-])\$\s*(?=\d|\.)/,'$1').replace(/^\$\s*/,'');
    else str=str.replace(/%$/,'').trim();
    return N.parse(str);
  }

  function build(random, kind) {
    const values=draw(random,kind);
    const facts=factsFor(kind,values);
    verify(kind,facts,values);
    const {c,s,p,c2=0,s2=0,totalRate=0} = values;
    const d=s-c, total=c+c2, proceeds=s+s2;
    const money=['amount','sale','cost','saleFromAmount'].includes(kind);
    const target={amount:d,rate:p*100,loss:-p*100,sale:s,cost:c,rateFromSale:p*100,
      saleFromAmount:s,combined:totalRate*100,combinedInverse:totalRate*100}[kind];
    const expected=N.frac(target,100);
    const grade=input=>N.same(read(input,money),expected);
    const prompt=wording(kind,contexts[Math.floor(random()*contexts.length)],facts);
    const fields=[labels[kind].map(label=>label+(money?' ($)':' (%)'))];

    function diagnose(input) {
      const f=read(input,money);
      if(!f) return money ? ['請用元作答，輸入數值或分數。','Enter a number or fraction in dollars.'] :
        ['請填百分數的數值或分數，勿加貨幣符號。','Enter a number or fraction in percent without a currency symbol.'];
      const is=(n,den=100)=>N.same(f,N.frac(n,den));
      if (target && !money && is(-target)) return kind==='loss' ?
        ['「虧損」已指出方向。題目只問損失的幅度。','The word loss gives the direction. Only the size is required.'] :
        ['比較收回和付出的金額。若收少了，帶號盈虧率應是甚麼符號？','Compare receipts and costs. Which sign indicates a loss?'];
      if (kind==='amount' && is(-d)) return ['從收回的錢扣去付出的錢。再檢查正負號。','Subtract the cost from the money received. Check the sign.'];
      if (c2 && is(100*((s-c)*c2+(s2-c2)*c),2*c*c2)) return [
        '試把兩筆盈虧額相加。直接平均兩率時，你假設兩筆成本有甚麼關係？',
        'Add the two cash changes. What does averaging the rates assume about the costs?'];
      if (!money && is(100*(kind==='loss'?-d:proceeds-total),proceeds)) return [
        '你用了售價作分母。交易開始時投入的是哪筆錢？','That uses the selling price as the denominator. Which amount was invested?'];
      if (kind==='sale' && is(Math.abs(d))) return ['你找到了差額。店主實際收回多少？','You found the difference. How much does the shop receive?'];
      if (kind==='cost' && is(s*(100-p),10000)) return [
        '從售價反向加減同一百分率會改變基準。請用你的成本試算一次售價。','Reversing the percentage changes its base. Check your cost by working forwards.'];
      if (kind==='saleFromAmount' && is(c)) return ['這是成本。還要用盈虧額找出實收多少。','That is the cost. Use the profit or loss to find the amount received.'];
      if (!money && is(100*proceeds,total)) return ['你算出的是收回的錢佔成本的百分比。哪一段才是差額？','That compares proceeds with cost. Which part represents the change?'];
      return hints[kind];
    }

    function steps(u) {
      const line=(name,expr)=>'<div><span>'+u.text(name)+'</span>'+u.math(expr)+'</div>';
      const firstCost=()=>line(c2 ? ['甲的成本','Cost of A'] : cost,dollars(s)+' ÷ '+mul(p)+' = '+dollars(c));
      const subtract=(a,b)=>line(diff,dollars(b)+' − '+dollars(a)+' = '+cash(b-a));
      const percentage=(value,base,label,n)=>line(label,
        M.fraction(cash(value),dollars(base))+' × 100% = '+percent(n));
      if (kind==='amount') return subtract(c,s);
      if (kind==='sale') return line(sale,dollars(c)+' × '+mul(p)+' = '+dollars(s));
      if (kind==='cost') return firstCost()+line(['驗算','Check'],dollars(c)+' × '+mul(p)+' = '+dollars(s));
      if (kind==='saleFromAmount') return line(cost,dollars(Math.abs(d))+' ÷ '+Math.abs(p)+'% = '+dollars(c))+
        line(sale,dollars(c)+(d<0?' − ':' + ')+dollars(Math.abs(d))+' = '+dollars(s));
      if (kind==='loss') return line(['虧損額','Amount lost'],dollars(c)+' − '+dollars(s)+' = '+dollars(-d))+
        line(loss,M.fraction(dollars(-d),dollars(c))+' × 100% = '+(-p)+'%');
      if (c2) return (kind==='combinedInverse'?firstCost():'')+
        line(['總成本','Total cost'],dollars(c)+' + '+dollars(c2)+' = '+dollars(total))+
        line(['總售價','Total selling price'],dollars(s)+' + '+dollars(s2)+' = '+dollars(proceeds))+
        subtract(total,proceeds)+percentage(proceeds-total,total,overall,totalRate);
      return (kind==='rateFromSale'?line(cost,dollars(s)+(d<0?' + ':' − ')+dollars(Math.abs(d))+' = '+dollars(c)):'')+
        subtract(c,s)+percentage(d,c,rate,p);
    }
    const solutionHtml=u=>'<div class="s94-steps">'+steps(u)+'</div>';
    return {facts,fields,prompt,retry:true,hint:hints[kind],grade,diagnose,solutionHtml};
  }

  chapter.sections[3].practice=(random,level)=>{
    const pool=families[level];
    return build(random,pool[Math.floor(random()*pool.length)]);
  };
  if(typeof module!=='undefined') module.exports={families,build};
})(globalThis);
