(function(root){
  'use strict';
  const chapter = root.S1Labs?.[9] || require('../../../../assets/s1-chapter-09');
  const N = root.SchoolNumbers || require('../../../../assets/shared/number-engine');
  const M = root.MathRenderer || require('../../../../assets/shared/math-renderer');
  const families=[['difference','rate'],['magnitude','apply'],['reverse','delta']];
  const contexts=[
    ['水箱的水量','Water volume in a tank','L'],
    ['路線長度','Route length','m'],
    ['物品總重量','Total mass','kg'],
    ['報名人數','Number of registrations','人']
  ];
  const signed = n => n<0?'−'+Math.abs(n):n>0?'+'+n:'0';
  const parse = (source,pct) => {
    const text=String(source??'').normalize('NFKC').trim().replace(/−/g,'-');
    return N.parse(pct?text.replace(/%$/,'').trim():text);
  };
  const matches = (f,n,d=100) => N.same(f,N.frac(n,d));
  // Keep the lengths exact to hundredths. A count is always integral.
  function build(random,kind) {
    const pick=xs=>xs[Math.floor(random()*xs.length)];
    const context=pick(contexts);
    const count=context[2]==='人';
    const unit=count?['人','people']:[context[2],context[2]];
    const byChange=kind==='delta', byNew=kind==='reverse', magnitude=kind==='magnitude';
    const pct=magnitude||kind==='rate';
    const rates=[-90,-80,-60,-50,-40,-35,-30,-25,-20,-15,-10,-5,5,10,15,20,25,30,35,40,50,60,80,100,120,150,200];
    if(!byNew)rates.push(-100);
    if(!magnitude&&!byChange)rates.push(0);
    const p=pick(rates);
    const a=(2+Math.floor(random()*49))*(count?20:5);
    const change=a*p, total=100*a+change; // hundredths
    const b=total/100, d=change/100;
    const phrase=p<0?['減少','decreased by']:p>0?['增加','increased by']:['不變','remained unchanged'];
    const movement=phrase.map((word,i)=>word+(p===0?'':' '+Math.abs(p)+'%'));
    const before=[a+' '+unit[0],a+' '+unit[1]],after=[b+' '+unit[0],b+' '+unit[1]];
    const prompt = {
      difference:['由 '+before[0]+' 變為 '+after[0]+'。求帶正負號的變化量。','From '+before[1]+' to '+after[1]+'. Find the signed change in '+unit[1]+'.'],
      rate:['由 '+before[0]+' 變為 '+after[0]+'。求帶正負號的百分變化。','From '+before[1]+' to '+after[1]+'. Find the signed percentage change.'],
      magnitude:['由 '+before[0]+' 變為 '+after[0]+'。求'+(p<0?'跌幅':'升幅')+'。','From '+before[1]+' to '+after[1]+'. Find the percentage '+(p<0?'decrease':'increase')+'.'],
      apply:['原為 '+before[0]+'，後來'+movement[0]+'。求新值。','The original was '+before[1]+'. It '+movement[1]+'. Find the new value.'],
      reverse:['數量'+movement[0]+'，現為 '+after[0]+'。求原值。','It '+movement[1]+(p===0?' at ':' to ')+after[1]+'. Find the original.'],
      delta:[phrase[0]+'了 '+Math.abs(d)+' '+unit[0]+'，相當於原值的 '+Math.abs(p)+'%。求原值及新值。',
        'It '+phrase[1]+' '+Math.abs(d)+' '+unit[1]+', a change equal in size to '+Math.abs(p)+'% of the original. Find both the original and new values.']
    }[kind].map((sentence,i)=>context[i]+' · '+sentence);
    const hints = {
      difference:['先判斷增加還是減少，再看兩個數相差多少。','Decide whether the quantity rose or fell, then find the gap.'],
      rate:['哪個數代表原來的全部？保留變化方向。','Which value represents the original whole? Keep the sign of the change.'],
      magnitude:['先找出差距，再與原來的全部比較。','Compare the size of the gap with the original whole.'],
      apply:['由原來的 100% 開始。新值佔原來多少？','Start from 100%. What share is left after the change?'],
      reverse:['新值對應哪個百分數？試找回 100%。','Which percentage represents the new value? Work back to 100%.'],
      delta:['已知的一段是改變的部分。先找回代表 100% 的量。','The amount given is the change. Recover the amount representing 100% first.']
    };
    const expected={
      difference:[change],rate:[p*100],magnitude:[Math.abs(p)*100],apply:[total],reverse:[a*100],delta:[a*100,total]
    }[kind];
    const read=values=>(Array.isArray(values)?values:[values]).map(v=>parse(v,pct));
    const fields=(byChange?[['原值','Original'],['新值','New value']]:[['答案','Answer']])
      .map(label=>label.map((text,i)=>text+' ('+(pct?'%':unit[i])+')'));
    function diagnose(values){
      const [f,g]=read(values);
      const absolute=magnitude?Math.abs(change):change;
      if(!f||byChange&&!g)return ['請輸入數值或分數，單位已標在欄上。','Enter a number or fraction. The field already shows the unit.'];
      if((pct||kind==='difference')&&matches(f,-expected[0]))return magnitude?
        ['跌幅或升幅用正數表示，方向已由文字說明。','Give the size as a positive percentage. The word indicates the direction.']:
        ['要保留正負號，變化量用新值減原值。','Use the new value minus the original. Keep the sign.'];
      if(pct&&total&&matches(f,100*absolute,total))return ['分母用變化前的數量。','The denominator is the amount before the change.'];
      if(pct&&matches(f,100+p,1))return ['你找的是新值所佔的百分比。題目問改變的部分。','That describes the new whole. Compare only the change with the original.'];
      if(kind==='apply'&&matches(f,Math.abs(change)))return ['你找到了變化的大小。這和新值有甚麼分別？','You found the size of the change. How does that differ from the new amount?'];
      if(byNew&&matches(f,total*(100-p),10000))return ['反向改同一百分率時，基準已經改變。想一想該用哪個倍數相除。','Reversing the rate changes the base. Which multiplier should you divide by?'];
      if(byChange&&matches(f,a,1))return ['原值正確。檢查要把變化量加上還是減去。','The original is correct. Should the size of the change be added or subtracted?'];
      return hints[kind];
    }
    function solutionHtml(u){
      const multiplier='(1 '+(p<0?'−':'+')+' '+Math.abs(p)+'%)';
      const tag=which=>u.text(which)+' ';
      const line=(name,expression)=>'<div>'+tag(name)+u.math(expression)+'</div>';
      const amount=(name,expression)=>line(name,expression+' '+u.text(unit));
      const first=amount(['變化量','Change'],b+' − '+a+' = '+signed(d));
      const forward=amount(['新值','New value'],a+' × '+multiplier+' = '+b);
      if(kind==='difference')return first;
      if(pct)return first+line(magnitude?(p<0?['跌幅','Percentage decrease']:['升幅','Percentage increase']):['百分變化','Percentage change'],
        M.fraction(magnitude?Math.abs(d):signed(d),a)+' × 100% = '+(magnitude?Math.abs(p):signed(p))+'%');
      if(kind==='apply')return line(['新值佔原值','New share of original'],'100% '+(p<0?'−':'+')+' '+Math.abs(p)+'% = '+(100+p)+'%')+forward;
      if(byNew)return amount(['原值','Original'],b+' ÷ '+multiplier+' = '+a)+forward;
      return amount(['原值','Original'],Math.abs(d)+' ÷ '+Math.abs(p)+'% = '+a)+
        amount(['新值','New value'],a+(d<0?' − ':' + ')+Math.abs(d)+' = '+b)+
        line(['驗算','Check'],M.fraction(signed(d),a)+' × 100% = '+signed(p)+'%');
    }
    const facts={kind,unit,...(byChange?{d,p}:byNew?{b,p}:kind==='apply'?{a,p}:{a,b})};
    return {fields,prompt,facts,retry:true,hint:hints[kind],diagnose,solutionHtml,
      grade(values){
        const responses=read(values);
        return responses.length===expected.length&&expected.every((n,i)=>matches(responses[i],n));
      }
    };
  }
  chapter.sections[2].practice=(random,level)=>build(random,families[level][Math.floor(random()*2)]);
  if(typeof module!=='undefined')module.exports={build,families};
})(globalThis);
