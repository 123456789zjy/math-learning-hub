(function(root){
  'use strict';
  const G=root.S1Planar,M=root.MathRenderer,N=root.SchoolNumbers;
  const pair=(zh,en)=>[zh,en];
  const note=(u,zh,en)=>'<p class="lab-caption">'+u.escape(u.t(zh,en))+'</p>';
  const result=(key,html)=>'<div data-lab-result data-number-evidence="'+key+'">'+html+'</div>';
  const actions=(...buttons)=>G.actions(buttons.join(''));
  const reveal=(u,key,zh,en)=>u.reveal(key,pair(zh,en),pair('收起'+zh,'Hide '+en));
  const signed=n=>String(n).replace('-','−');
  function fraction(q){
    const [n,d]=q;
    return d===1n?signed(n):(n<0n?'−':'')+M.fraction(String(n<0n?-n:n),String(d));
  }
  const power=n=>10n**BigInt(n);
  function decimalValue({whole,negative,prefix,period}){
    const p=BigInt(prefix||0),factor=power(prefix.length),repeat=period?power(period.length)-1n:1n;
    const num=(BigInt(whole||0)*factor+p)*repeat+BigInt(period||0);
    return N.frac(negative?-num:num,factor*repeat);
  }
  function expansion(n,d){
    if(d===0)return null;
    const [a,b]=N.frac(n,d),num=a<0n?-a:a;
    let rem=num%b,digits='';
    const seen=new Map(),rows=[];
    while(rem!==0n&&!seen.has(rem)){
      seen.set(rem,digits.length);
      const dividend=rem*10n,digit=dividend/b,next=dividend%b;
      rows.push([Number(rem),Number(digit),Number(next)]);digits+=String(digit);rem=next;
    }
    const pos=rem?seen.get(rem):digits.length;
    return {negative:a<0n,whole:String(num/b),prefix:digits.slice(0,pos),period:digits.slice(pos),rows,rem:Number(rem)};
  }
  function notation(u,s){
    const mark=s.period?'<span class="s4-repetend" aria-label="'+u.escape(u.t('循環數字 '+s.period,'repeating digits '+s.period))+'">'+s.period+'</span>':'';
    return (s.negative?'−':'')+(s.whole||'0')+(s.prefix||s.period?'.'+s.prefix+mark:'');
  }
  function digitAt(s,i){return i<s.prefix.length?s.prefix[i]:s.period?s.period[(i-s.prefix.length)%s.period.length]:'0';}
  function shifted(s,n){
    const front=(s.whole||'0')+Array.from({length:n},(_,i)=>digitAt(s,i)).join('');
    const len=s.period?7:Math.max(0,s.prefix.length-n);
    return {left:(s.negative?'−':'')+(front.replace(/^0+(?=\d)/,'')||'0'),right:Array.from({length:len},(_,i)=>digitAt(s,n+i)).join('')+(s.period?'…':'')};
  }
  function shiftEvidence(s){
    const q=decimalValue(s),mult=power(s.upper)-power(s.lower),diff=N.calc('×',q,N.frac(mult));
    const scan=s.prefix.length+2*Math.max(s.period.length,1);
    const first=Array.from({length:scan},(_,i)=>i+1).find(i=>digitAt(s,s.upper+i-1)!==digitAt(s,s.lower+i-1));
    return {q,mult,diff,first};
  }
  const field=(u,key,label,value,max)=>'<label>'+u.escape(u.t(...label))+' <input type="text" inputmode="numeric" size="4" maxlength="'+max+'" data-lab-control="'+key+'" value="'+u.escape(value)+'"></label>';
  const benchInitial=()=>({whole:'0',negative:false,prefix:'1',period:'27',upper:1,lower:0,num:1,den:12});
  function shiftSVG(s,u){
    const px=k=>30+36*k;
    let body='';
    for(const [key,y] of [['upper',67],['lower',149]]){
      const n=s[key],row=shifted(s,n),x=px(n);
      if(s.period&&!u.visible('digits')&&!u.visible('cancel')){
        const entered=s.prefix+s.period;
        row.right=entered.slice(n)+'…';
      }
      const size=Math.min(20,Math.floor(147/Math.max(1,row.left.length)));
      body+='<text x="156" y="'+(y-12)+'" text-anchor="end" font-size="'+size+'">'+row.left+'</text><text x="160" y="'+(y-12)+'">.</text><text x="175" y="'+(y-12)+'">'+(row.right||'0')+'</text>'+
        '<text x="12" y="'+(y-41)+'" class="shift-power">10<tspan baseline-shift="super" font-size="9">'+n+'</tspan> × x</text>'+
        '<path d="M30 '+(y+7)+' H318" fill="none" stroke="currentColor" opacity=".3"/>';
      for(let k=0;k<=8;k++)body+='<path d="M'+px(k)+' '+(y+3)+' v8" stroke="currentColor" opacity=".45"/>';
      body+='<g data-lab-point="'+key+'" data-step="36" data-x="'+x+'" data-y="'+(y+7)+'" role="slider" aria-label="'+u.escape(u.t(...(key==='upper'?pair('上列移位','Upper row shift'):pair('下列移位','Lower row shift'))))+'" aria-valuemin="0" aria-valuemax="8" aria-valuenow="'+n+'" tabindex="0"><rect x="'+(x-14)+'" y="'+(y-6)+'" width="28" height="26" fill="transparent"/><circle cx="'+x+'" cy="'+(y+7)+'" r="7" fill="'+(key==='upper'?G.colors.teal:G.colors.purple)+'"/></g>';
    }
    return u.svg(body,pair('拖動兩列的移位點，比較小數點右邊的尾數','Slide both decimal rows and compare the fractional tails'),350,174,'group').replace('upper-diagram','upper-diagram s4-shifts');
  }
  const bench={
    title:pair('讓循環尾數對齊','Align the recurring tails'),fragment:'decimal-shifts',initial:benchInitial,
    act(s,key,value){
      if(['period','prefix','whole'].includes(key)&&/^\d{0,4}$/.test(value))return {...s,[key]:value};
      if(key==='negative')return {...s,negative:!s.negative};
      if(['upper','lower','num','den'].includes(key)){
        const n=Number(value),[min,max]=key==='num'?[-99,99]:key==='den'?[0,99]:[0,8];
        return Number.isInteger(n)&&n>=min&&n<=max?{...s,[key]:n}:s;
      }
      if(key==='case'){
        const cases={mixed:['0','1','27',false],finite:['0','127','',false],zeroes:['0','','042',false],nines:['0','24','9',false],one:['0','','9',true]};
        if(cases[value]){const [whole,prefix,period,negative]=cases[value];return {...s,whole,prefix,period,negative,upper:1,lower:0};}
      }
      if(key==='loadDivision'){const v=expansion(s.num,s.den);if(v&&v.prefix.length<=4&&v.period.length<=4)return {...s,whole:v.whole,negative:v.negative,prefix:v.prefix,period:v.period,upper:1,lower:0};}
      return s;
    },
    move(s,key,[x]){return ['upper','lower'].includes(key)?{...s,[key]:G.clamp(Math.round((x-30)/36),0,8)}:s;},
    render(s,u){
      const evidence=shiftEvidence(s);
      let picture=u.math('x = '+notation(u,s))+shiftSVG(s,u);
      if(u.visible('digits'))picture+=result('digits',note(u,'同一前綴，看看第八個小數位。有限小數可在末端補零。','Compare matching prefixes through the eighth place. A terminating decimal can be padded with zeroes.')+u.math((s.negative?'−':'')+(s.whole||'0')+'.'+Array.from({length:8},(_,i)=>digitAt(s,i)).join('')+(s.period?'…':'')));
      if(u.visible('cancel')){
        let reason;
        if(!evidence.mult)reason=note(u,'兩列是同一個倍數，相減只會得到 0 = 0。移動其中一列。','The two rows use the same multiplier, so subtraction gives 0 = 0. Move one row.');
        else if(evidence.diff[1]!==1n)reason=note(u,'兩列的小數部分在第 '+evidence.first+' 位開始不同。試把一整個循環節移過小數點。','The fractional tails first differ at place '+evidence.first+'. Try shifting a whole recurring block.');
        else reason=note(u,'小數部分相消，右方留下整數。用左方 x 的係數除兩邊。','The fractional tails cancel. Divide both sides by the coefficient of x.')+u.math('('+String(power(s.upper))+' − '+String(power(s.lower))+')x = '+fraction(evidence.diff));
        picture+=result('cancel',reason);
      }
      if(u.visible('fraction'))picture+=result('fraction',u.math('x = '+fraction(evidence.q)));
      let control=note(u,'比較 0.127 和小數位 27 循環的情況。先預測下一位，再拖動兩列使尾數相同。','Compare 0.127 with a decimal whose 27 repeats. Predict the next digit, then slide the rows to match their tails.')+
        actions(...[['mixed',pair('循環 27','Repeating 27')],['finite',pair('有限小數','Finite decimal')],['zeroes',pair('循環節首位零','Leading zero in block')],['nines',pair('循環 9','Recurring nines')],['one',pair('負數','Negative case')]].map(([k,label])=>u.button('case',label,k)))+
        '<div class="s4-digit-fields">'+field(u,'whole',pair('整數部分（絕對值）','Whole part (magnitude)'),s.whole,4)+field(u,'prefix',pair('非循環小數位','Nonrecurring digits'),s.prefix,4)+field(u,'period',pair('循環節（可留空）','Repeating block (optional)'),s.period,4)+u.button('negative',pair('負號','Negative sign'),undefined,s.negative)+'</div>'+
        actions(reveal(u,'digits','查看後續數位','Show following digits'),reveal(u,'cancel','檢驗兩列相減','Test subtraction'),reveal(u,'fraction','顯示最簡分數','Show reduced fraction'),reveal(u,'division','由分數做長除','Explore long division'));
      if(u.visible('division')){
        control+=u.range('num',pair('分子','Numerator'),s.num,-99,99)+u.range('den',pair('分母','Denominator'),s.den,0,99);
        const ex=expansion(s.num,s.den);
        if(!ex)control+=result('division',note(u,'分母為零，除法無定義。','Division by zero is undefined.'));
        else{
          const chain=ex.rows.length?[ex.rows[0][0],...ex.rows.map(r=>r[2])]:[0];
          control+=result('division',u.math(fraction(N.frac(s.num,s.den))+' = '+notation(u,ex))+note(u,'餘數：'+chain.join(' → '),'Remainders: '+chain.join(' → '))+
            note(u,ex.rem?'同一餘數再出現，之後的商數字會再循環。':'餘數為零，除法終止。',ex.rem?'A remainder repeats, so the following quotient digits repeat.':'The remainder is zero, so division terminates.'));
          if(ex.prefix.length<=4&&ex.period.length<=4)control+=u.button('loadDivision',pair('把這個小數放到兩列','Send this decimal to the rows'));
        }
      }
      return G.workspace(picture,control);
    }
  };
  const families={
    integer:pair('整數','Integer'),rational:pair('有理數','Rational'),irrational:pair('無理數','Irrational'),
    real:pair('實數','Real'),undefined:pair('無定義','Undefined')
  };
  const signedInt=value=>Number.isInteger(value)?'integer':'rational';
  const familyInitial=()=>({rad:35,scalar:2,numerator:12,denominator:4,selected:'radical',placements:{},order:['radical','ratio','scaled','pi','approx','repeat','zero']});
  function familyCards(s){
    const square=Number.isInteger(Math.sqrt(s.rad));
    return {
      radical:['√'+s.rad,square?'integer':'irrational',square?pair('被開方數是完全平方數。','The radicand is a perfect square.'):pair('正整數若非完全平方數，它的平方根是無理數。','The square root of a nonsquare positive integer is irrational.')],
      ratio:[M.fraction(signed(s.numerator),signed(s.denominator)),s.denominator?signedInt(s.numerator/s.denominator):'undefined',s.denominator?pair('先看分母能否整除分子；分數寫法也可以表示整數。','Test whether the denominator divides the numerator. A fraction can represent an integer.'):pair('不能除以零。','Division by zero is undefined.')],
      scaled:[signed(s.scalar)+' × √3',s.scalar?'irrational':'integer',s.scalar?pair('用非零整數乘 √3；若積為有理數，除回該整數便會推出 √3 是有理數。','A nonzero integer times √3 is irrational: division by that integer would otherwise make √3 rational.'):pair('零乘以 √3 等於零，零是整數。','Zero times √3 is zero, an integer.')],
      pi:['π','irrational',pair('π 是無理數，無法寫成兩整數之比。','π is irrational and has no exact integer-ratio representation.')],
      approx:['3.14','rational',pair('3.14 正好是 314 個百分之一。它是 π 的近似值。','3.14 is exactly 314 hundredths and approximates π.')],
      repeat:['0.<span class="s4-repetend">042</span>','rational',pair('循環節有三位。用 1000x 減 x，可以把尾數消去。','The repeating block has three digits. Subtract x from 1000x to cancel its tail.')],
      zero:['0','integer',pair('零是整數，亦屬有理數和實數。','Zero is an integer and belongs to the rational and real sets.')]
    };
  }
  function belongs(small,set){return small===set||small==='integer'&&set==='rational'||small!=='undefined'&&set==='real';}
  function put(s,id,set){
    if(!s.order.includes(id)||!Object.hasOwn(families,set))return s;
    return {...s,selected:id,placements:{...s.placements,[id]:set}};
  }
  const familyLab={
    title:pair('數系分類盤','Number families'),fragment:'number-families',initial:familyInitial,
    canDrop:(s,from,to)=>s.order.includes(from)&&Object.hasOwn(families,to),
    act(s,k,v){
      if(k==='pick'&&s.order.includes(v))return {...s,selected:v};
      if(k==='place')return put(s,s.selected,v);
      if(k==='drop'){const [id,set]=String(v).split('|');return put(s,id,set);}
      if(['rad','scalar','numerator','denominator'].includes(k)){
        const limits={rad:[0,64],scalar:[-6,6],numerator:[-18,18],denominator:[-8,8]},n=+v;
        if(Number.isInteger(n)&&n>=limits[k][0]&&n<=limits[k][1])return {...s,[k]:n};
      }
      if(k==='shuffle'){
        const order=s.order.slice();
        for(let i=order.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[order[i],order[j]]=[order[j],order[i]];}
        return {...s,order,placements:{}};
      }
      return s;
    },
    render(s,u){
      const cards=familyCards(s);
      function card(id){return '<button class="s4-number-card math" data-object="'+id+'" data-lab-action="pick" data-value="'+id+'" aria-pressed="'+(id===s.selected)+'">'+cards[id][0]+'</button>';}
      function region(id,children=''){
        const inside=s.order.filter(k=>s.placements[k]===id).map(card).join('');
        return '<div class="number-region" data-set="'+id+'" data-receiver="'+id+'">'+u.button('place',families[id],id)+'<div class="number-tray">'+inside+'</div>'+children+'</div>';
      }
      const regions=region('real',region('rational',region('integer'))+region('irrational'))+region('undefined');
      const pic='<div class="number-tray">'+s.order.filter(k=>!s.placements[k]).map(card).join('')+'</div>'+regions;
      let ctrl=note(u,'把數卡拖入最小而適用的區域。也可先點一張卡，再點區域名稱。改一個數值，原先的分類仍適用嗎？','Place each card in its smallest suitable region. You can also select a card and then a region name. Does its placement survive a change in value?')+u.math(cards[s.selected][0]);
      if(s.selected==='radical')ctrl+=u.range('rad',pair('被開方數','Radicand'),s.rad,0,64);
      if(s.selected==='scaled')ctrl+=u.range('scalar',pair('√3 的倍數','Multiplier of √3'),s.scalar,-6,6);
      if(s.selected==='ratio')ctrl+=u.range('numerator',pair('分子','Numerator'),s.numerator,-18,18)+u.range('denominator',pair('分母','Denominator'),s.denominator,-8,8);
      ctrl+=actions(reveal(u,'membership','檢驗所選卡','Check selected card'),u.button('shuffle',pair('重新洗牌','Shuffle cards')));
      if(u.visible('membership')){
        const [,small,why]=cards[s.selected],set=s.placements[s.selected];
        const message=!set?pair('先替這張卡選一個區域。','Choose a region for this card first.'):small===set?pair('這是最小而適用的區域。','This is the smallest applicable region.'):belongs(small,set)?pair('它屬於這個集合。能否再放到更小的區域？','Membership is true here. Which smaller region also contains it?'):pair('這張卡所表示的值不屬於這個區域。','The value on this card does not belong to that region.');
        ctrl+=result('membership',note(u,...message)+(set?note(u,...why):''));
      }
      return G.workspace(pic,ctrl);
    }
  };
  const ask=(z,e)=>pair(z,e);
  const numericField=pair('精確值','Exact value');
  function practice(rng,level,variant=G.integer(rng,0,1)){
    const rand=(a,b)=>G.integer(rng,a,b);
    let prompt,fields,answer,hint,solution,fieldChoices,figure;
    const diagram=html=>u=>u.math(html);
    if(level===0){
      const familySet=['integer','rational','irrational','undefined'];
      const digit=rand(2,10),kind=rand(0,3),den=rand(2,8),sign=rand(0,1)?1:-1;
      let card;
      if(!variant){card=[['√'+digit**2,'integer'],[M.fraction(String(digit*den+1),String(den)),'rational'],['√'+(digit**2+1),'irrational'],[M.fraction(String(digit),'0'),'undefined']][kind];}
      else{card=[[signed(sign*digit)+' × √'+(den*den),'integer'],['0.<span class="s4-repetend">'+String(rand(1,8))+String(rand(0,8))+'</span>','rational'],[signed(sign*digit)+'π','irrational'],[M.fraction(String(digit),'('+den+' − '+den+')'),'undefined']][kind];}
      answer=[card[1]];figure=diagram(card[0]);fields=[pair('最具體的類別','Most specific category')];
      fieldChoices=[familySet.map(k=>[k,families[k]])];prompt=ask('化簡圖中的數，選最具體的類別。','Simplify the displayed expression and choose its most specific category.');
      hint=pair('先檢查分母，再檢查能否恰好化為整數。','Check the denominator and whether the expression simplifies exactly to an integer.');
      solution=pair('最具體的類別是「'+families[card[1]][0]+'」。','The most specific category is '+families[card[1]][1]+'.');
    }else if(level===1){
      const s={whole:String(rand(0,3)),prefix:variant?'':String(rand(0,9)),period:String(rand(1,98)).padStart(rand(1,2),'0'),negative:!!rand(0,1)};
      const q=decimalValue(s),m=s.prefix.length,k=s.period.length;
      figure=u=>u.math('x = '+notation(u,s));fields=[pair('上列乘以多少？','Upper multiplier'),numericField];answer=[N.frac(power(m+k)),q];
      prompt=ask('下列是 '+(m?String(power(m))+'x':'x')+'。上列需再移一個完整循環節。求上列相對 x 的倍數及 x 的精確分數。','The lower row is '+(m?String(power(m))+'x':'x')+'. Shift the upper row by one more complete block. Give its multiplier relative to x and the exact value of x as a fraction.');
      hint=pair('把整個循環節移過小數點，每一位對應乘 10。','Move the entire recurring block past the decimal point. Each place contributes a factor of ten.');
      solution=pair('兩列的尾數相消，所得最簡分數為 '+String(q[0])+' ÷ '+String(q[1])+'。','The aligned tails cancel; the reduced fraction is '+String(q[0])+' ÷ '+String(q[1])+'.');
    }else if(!variant){
      const d=rand(1,8),w=rand(0,3),s={whole:String(w),prefix:String(d),period:'9',negative:!!rand(0,1)},q=decimalValue(s);
      const offset=rand(-1,1),comparison=N.calc('+',q,N.frac(offset,10)),finite=Number(comparison[0])/Number(comparison[1]);
      figure=u=>u.math('A = '+notation(u,s)+'　 ·　 B = '+signed(finite.toFixed(1)));
      prompt=ask('把兩個數放在同一條數線。哪個較大，還是兩者相等？再求它們的距離。','Place both numbers on one number line. Which is greater, or are they equal? Give the distance between them.');
      fields=[pair('比較','Comparison'),pair('距離','Distance')];
      fieldChoices=[[['A',pair('A 較大','A is greater')],['B',pair('B 較大','B is greater')],['equal',pair('兩者相等','Equal')]],null];
      answer=[offset<0?'A':offset>0?'B':'equal',N.frac(Math.abs(offset),10)];
      hint=pair('把相同的循環尾數移到同一欄，再相減。','Align the repeating nines in the two rows and subtract.');
      solution=pair('A 的精確值是 '+signed((Number(q[0])/Number(q[1])).toFixed(1))+'。數線上的距離取兩數差的絕對值。','The exact value of A is '+signed((Number(q[0])/Number(q[1])).toFixed(1))+'. The distance is the absolute difference.');
    }else{
      const d=rand(2,9),k=rand(1,7),target=rand(1,8);
      figure=u=>u.math('x = '+M.fraction(String(target*k),String(9*k))+' = 0.<span class="s4-repetend">?</span>');
      prompt=ask('選一個數字，令所示純循環小數恰好等於 x。再求 '+d+'x 的精確值。','Choose one digit so that the purely recurring decimal shown equals x. Then give the exact value of '+d+'x.');
      fields=[pair('循環的一位','Repeating digit'),numericField];answer=[N.frac(target),N.frac(target*d,9)];
      hint=pair('設循環數字為 a，考慮 10x 與 x 的差。','Let a be the repeating digit. Compare 10x with x.');
      solution=pair('9x 等於循環的一位。先確定該位，再用原分數計算倍數。','The digit equals 9x. Use the original fraction to calculate the multiple.');
    }
    function diagnose(v){
      if(level===0&&Array.isArray(v)&&v[0]==='rational'&&answer[0]==='integer')return pair('它確實是有理數。題目要求最具體的類別，試把式子化簡。','Rational membership is true. Simplify further to find the most specific category.');
      if(level===1&&Array.isArray(v)&&N.same(N.parse(v[0]),answer[0]))return pair('移位正確。相減後，請用兩個倍數的差除右方。','Your shift is correct. Divide the right-hand side by the difference of the two multipliers.');
      return hint;
    }
    return {prompt,fields,fieldChoices,figure,hint,solution,diagnose,grade:v=>Array.isArray(v)&&v.length===answer.length&&answer.every((a,i)=>Array.isArray(a)?N.same(N.parse(v[i]),a):a===v[i])};
  }
  const count=[0,0,0];
  root.S4Quadratics||={};root.S4Quadratics[1]={modules:[bench,familyLab],generate:practice,practice:(rng,l)=>practice(rng,l,count[l]++%2)};
  if(typeof module!=='undefined'&&module.exports)module.exports={decimalValue,expansion,shiftEvidence,shifted,bench,familyLab,familyCards,belongs,practice};
})(globalThis);
