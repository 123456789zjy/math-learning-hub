(function(root){
  const N=root.SchoolNumbers,R=root.MathRenderer;
  const {frac:F,calc:C}=N;
  const text=(z,e)=>[z,e];
  const flat=tree=>Array.isArray(tree)?R.number(...tree.map(Number)):'('+flat(tree.left)+' '+tree.op+' '+flat(tree.right)+')';
  const math=v=>v===undefined?'':String(v).replace(/-/g,'−');
  const power=(base,n)=>R.power(base,n);
  const x=R.variable('x'),nvar=R.variable('n'),y=R.variable('y');
  const set=(...v)=>v;
  function build(section,level,random=Math.random){
    const i=(a,b)=>a+Math.floor(random()*(b-a+1));
    const signed=()=>i(-9,9);
    const nz=()=>i(1,8)*(random()<.5?-1:1);
    const a=i(2,8),b=i(2,9),c=i(2,7),j=i(1,6),k=i(1,8);
    let prompt='',markup='',steps='',answer,kind='number',verify,modelEquation;
    function task(p,m,s,v,check,type='number'){[prompt,markup,steps,answer,verify,kind]=[p,m,s,v,check,type];}
    function rational(p,m,s,ans,truth){
      task(p,m,s,ans,()=>N.same(ans,truth));
    }
    if(section==='1.1'){
      const d=[4,6,8,9][i(0,3)],num=i(120,880)*(random()<.6?d:1);
      const digits=[...String(num)],pos=i(0,digits.length-1);
      const divisors=level===2?[d,random()<.5?2:3]:[d];
      if(level===0){
        const quotient=Math.floor(num/d);
        task(text('這個數可否整除？','Is the number divisible?'),num+' ÷ '+d,
          num+' = '+d+' × '+quotient+' + '+(num-quotient*d),num%d===0,
          ()=>((num-quotient*d)===0)===(num%d===0),'yes');
      }else{
        const parity=level===2?i(0,2):2;
        const expectParity=parity===2?null:parity;
        const expected=N.missing(digits,pos,divisors,expectParity);
        const display=digits.map((v,m)=>m===pos?'□':v).join('');
        task(text('找出所有可填入的數字，使下列條件同時成立。','Find all digits satisfying every divisibility condition.'),
          display+'　÷ '+divisors.join(' , ÷ ')+(expectParity===null?'':(expectParity?'　· odd / 奇數':'　· even / 偶數')),expected.length?expected.join(', '):text('沒有合適數字','No possible digits'),expected,()=>{
            const place=10**(digits.length-1-pos),base=num-Number(digits[pos])*place;
            const all=set(0,1,2,3,4,5,6,7,8,9).filter(digit=>{
              const trial=base+digit*place;
              return String(trial).length===digits.length&&divisors.every(div=>Number.isInteger(trial/div))&&(expectParity===null||trial%2===expectParity);
            });
            return JSON.stringify(expected)===JSON.stringify(all);
          },'digits');
      }
    }else if(section==='1.2'){
      if(level===0){
        const number=i(1,55),count=N.factors(number).length;
        const name=number===1?'neither':count===2?'prime':'composite';
        task(text('判斷這個數的類別。','Classify the number.'),number,N.factors(number).join(', '),name,()=>{
          const pair=Array.from({length:Math.max(0,Math.floor(Math.sqrt(number))-1)},(_,m)=>m+2).some(k=>Number.isInteger(number/k));
          return name===(number===1?'neither':pair?'composite':'prime');
        },'prime');
      }else if(level===1){
        const exponent=i(2,5),ans=a**exponent,product=Array(exponent).fill(a);
        rational(text('求此冪的值。','Evaluate the power.'),power(a,exponent),product.join(' × ')+' = '+ans,F(ans),F(product.reduce((x,y)=>x*y,1)));
      }else{
        const number=a*b*c,ans=N.primes(number);
        task(text('輸入所有質因數，包括重複的因數。','Enter all prime factors, including repetitions.'),number,ans.join(' × '),ans,()=>ans.every(p=>p>1&&Array.from({length:p-2},(_,m)=>m+2).every(d=>p/d!==Math.trunc(p/d)))&&ans.reduce((x,y)=>x*y,1)===number,'list');
      }
    }else if(section==='1.3'){
      const ns=level===0?[a*j,b*j]:[a,b,c],isLCM=level>0,ans=isLCM?N.lcm(ns):N.hcf(ns);
      const tree=ns.map(v=>v+' = '+N.primes(v).join(' × ')).join('　;　');
      const brute=isLCM?Array.from({length:ns.reduce((x,y)=>x*y,1)},(_,k)=>k+1).find(k=>ns.every(v=>k/v===Math.floor(k/v))):
        Array.from({length:Math.min(...ns)},(_,k)=>Math.min(...ns)-k).find(k=>ns.every(v=>v/k===Math.floor(v/k)));
      if(level===2)rational(text('三個活動分別每隔以下天數重複。由今天起，多少天後再首次同時進行？','Three activities repeat at the intervals shown. In how many days will they next coincide?'),ns.join(', ')+' '+R.escape('days'),tree+'　⇒　L.C.M. = '+ans,F(ans),F(brute));
      else rational(isLCM?text('求最小公倍數。','Find the L.C.M.'):text('求最高公因數。','Find the H.C.F.'),ns.join(', '),tree+'　⇒　'+ans,F(ans),F(brute));
    }else if(section==='1.4'){
      const A=(op,l,r)=>N.node(op,l,r);
      const tree=level===0?A('÷',A('×',F(a),F(b)),F(c)):level===1?A('−',A('+',F(a),F(b)),F(c)):A('+',F(a,10),A('×',F(b,c),F(j,k)));
      const ans=N.value(tree);
      const ref=level===0?F(a*b,c):level===1?F(a+b-c):F(a*c*k+10*b*j,10*c*k);
      const display=level===0?a+' × '+b+' ÷ '+c:level===1?a+' + '+b+' − '+c:(a/10).toFixed(1)+' + '+R.fraction(b,c)+' × '+R.fraction(j,k);
      const intermediate=level===0?(a*b)+' ÷ '+c:level===1?(a+b)+' − '+c:(a/10).toFixed(1)+' + '+R.fraction(b*j,c*k);
      rational(text('按正確次序計算。','Evaluate in the correct order.'),display,display+' = '+intermediate+' = '+R.number(...ans.map(Number)),ans,ref);
    }else if(section==='2.1'){
      const A=i(-16,16),a1=R.number(A,2);
      if(level===0){
        const result=Math.sign(A),expected=A<0?-1:A>0?1:0;
        task(text('輸入 −1、0 或 1 表示負數、零或正數。','Enter −1, 0 or 1 for negative, zero or positive.'),math(A),math(A)+' → '+math(result),F(result),()=>result===expected);
      }else if(level===1)rational(text('求相反數。','Find the opposite.'),a1,a1+' + ('+R.number(-A,2)+') = 0',F(-A,2),C('−',F(0),F(A,2)));
      else{
        const pool=Array.from({length:33},(_,i)=>i-16);
        const points=Array.from({length:4},()=>pool.splice(i(0,pool.length-1),1)[0]);
        const dir=i(0,1)?1:-1;
        const ids=points.map((_,i)=>i),order=ids.slice().sort((a,b)=>dir*(points[a]-points[b]));
        task(dir===1?text('把數卡按升序排列。','Arrange the cards in ascending order.'):text('把數卡按降序排列。','Arrange the cards in descending order.'),
          '',order.map(id=>R.number(...F(points[id],2).map(Number))).join(dir===1?' &lt; ':' &gt; '),
          order,()=>ids.every(k=>order.includes(k))&&order.every((v,j)=>!j||dir*(points[v]-points[order[j-1]])>0),'order');
        verify.options=points.map(v=>R.number(...F(v,2).map(Number)));
      }
    }else if(section==='2.2'||section==='2.3'){
      const A=signed(),B=section==='2.3'?nz():signed(),D=nz();
      const op=section==='2.2'?(level===0?'+':'−'):(level===0?'×':'÷');
      const start=op==='÷'?A*B:A;
      let problem=math(start)+' '+op+' ('+math(B)+')';
      const first=C(op,F(start),F(B));
      const ans=level===2?C('+',first,F(D)):first;
      const ref=(op==='+'?A+B:op==='−'?A-B:op==='×'?A*B:A)+(level===2?D:0);
      if(level===2)problem='('+problem+') + ('+math(D)+')';
      rational(text('計算下式。','Evaluate the expression.'),problem,
        (op==='−'?math(start)+' + ('+math(-B)+') = ':op==='÷'?math(B)+' × ('+math(A)+') = '+math(start)+'　⇒　':'')+
        math(first[0])+(level===2?' + ('+math(D)+') = '+math(ans[0]):''),ans,F(ref));
    }else if(section==='3.1'){
      const forms=[a+' − '+x,R.fraction(x,b),R.fraction(a+' + '+x,b)];
      const distractors=[x+' − '+a,R.fraction(b,x),a+' + '+R.fraction(x,b)];
      const zh=['從 '+a+' 減去 x。','用 '+b+' 除 x。','把 '+a+' 與 x 的和除以 '+b+'。'];
      const en=['Subtract x from '+a+'.','Divide x by '+b+'.','Divide the sum of '+a+' and x by '+b+'.'];
      const pair=[forms[level],distractors[level]],swap=i(0,1);if(swap)pair.reverse();
      task(text(zh[level],en[level]),'',forms[level],swap,()=>{
        const source=[[a+'-x','x-'+a],['x/'+b,b+'/x'],['('+a+'+x)/'+b,a+'+x/'+b]][level];
        const expected=[[F(-1),F(a)],[F(1,b),F(0)],[F(1,b),F(a,b)]][level];
        const [right,wrong]=source.map(v=>N.readEquation(v+'=0'));
        const matches=eq=>eq&&N.same(eq[0],expected[0])&&N.same(eq[1],expected[1]);
        return pair[swap]===forms[level]&&matches(right)&&!matches(wrong);
      },'choice');
      verify.options=pair;
    }else if(section==='3.2'){
      const s=level===0?a:level===1?nz():nz(),d=level===2?i(2,5):1;
      const ans=N.value(N.node('+',F(a*s*s,d),F(b)));
      rational(text('把所給數值代入公式。','Substitute the supplied value.'),
        y+' = '+(d===1?a+power(x,2):R.fraction(a+power(x,2),d))+' + '+b+'　;　'+x+' = '+math(s),
        (d===1?a+' × '+power('('+math(s)+')',2):R.fraction(a+' × '+power('('+math(s)+')',2),d))+' + '+b+' = '+R.number(...ans.map(Number)),ans,F(a*s*s+b*d,d));
    }else if(section==='3.3'){
      const index=i(3,12),cat=level===0?(i(0,1)?'odd':'even'):level===1?(i(0,1)?'square':'triangle'):'linear';
      const ans=N.dotCount(cat,index,a,b);
      const formula={odd:'2'+nvar+' − 1',even:'2'+nvar,square:power(nvar,2),triangle:R.fraction(nvar+'('+nvar+' + 1)',2),linear:a+nvar+' + '+b}[cat];
      const pieces=Array.from({length:index},(_,m)=>cat==='triangle'?m+1:cat==='square'?2*m+1:cat==='odd'?(m?2:1):cat==='even'?2:(m?a:a+b));
      rational(text('已知通項，求第 '+index+' 項。','Use the general term to find term '+index+'.'),
        formula,formula+'　;　'+nvar+' = '+index+'　⇒　'+ans,F(ans),F(pieces.reduce((x,y)=>x+y,0)));
    }else if(section==='4.1'){
      const solution=level===0?i(0,9):signed(),coef=level===0?1:nz(),shift=level===0?a:nz(),rhs=coef*solution+shift;
      const eq=[coef,shift,0,rhs].map(v=>F(v));
      const factor=(coef===1?'':coef===-1?'−':math(coef))+x;
      const ans=N.solve(eq);
      rational(text('解方程。','Solve the equation.'),factor+(shift<0?' − ':' + ')+Math.abs(shift)+' = '+math(rhs),
        factor+' = '+math(rhs)+' − ('+math(shift)+') = '+math(rhs-shift)+'　⇒　'+x+' = '+math(solution),ans,F(solution));
    }else if(section==='4.2'){
      const rate=level===0?a:level===1?b:c,qty=i(4,18),fixed=i(3,15),total=rate*qty+fixed;
      const ans=N.solve([rate,fixed,0,total].map(v=>F(v)));
      const promptText=level===0?text('每張票同價，另加手續費。求門票數量。','Tickets have the same price plus one booking fee. Find the number of tickets.'):
        level===1?text('每袋裝同樣數量的球，另有散裝球。求每袋球數。','Each bag has the same number of balls, plus loose balls. Find the number per bag.'):
          text('活動費由固定費及每人費用組成。設 x 為參加人數，寫出將總收費與各項費用連起來的方程。',
            'The activity cost is a fixed fee plus a fee per person. Let x be the number of participants. Write an equation relating the total to both charges.');
      const labels=level===0?text('每張票：$','Price per ticket: $'):level===1?text('袋數：','Number of bags: '):text('每人費用：$','Cost per person: $');
      const givens=text(labels[0]+rate+'；'+(level===1?'散裝：':'固定費：$')+fixed+'；總數：'+total,
        labels[1]+rate+'; '+(level===1?'loose balls: ':'fixed fee: $')+fixed+'; total: '+total);
      task(promptText,givens,rate+x+' + '+fixed+' = '+total+'　⇒　'+x+' = '+R.fraction(total+' − '+fixed,rate)+' = '+qty,ans,()=>N.same(ans,F(qty))&&Number.isInteger(qty)&&qty>0&&rate>0&&rate*qty+fixed===total,level===2?'equation':'number');
      if(level===2)modelEquation=[rate,fixed,0,total].map(v=>F(v));
    }else throw new Error('Unknown section');
    if(!verify())throw new Error('Failed validation for '+section+' difficulty '+level);
    return {section,level,prompt,markup,steps,answer,kind,options:verify.options,modelEquation,verified:true};
  }
  function grade(q,response){
    if(q.kind==='equation'){
      const equation=N.readEquation(response),model=q.modelEquation;
      return Boolean(equation&&model&&(equation.every((part,i)=>N.same(part,model[i]))||
        equation.every((part,i)=>N.same(part,model[(i+2)%4]))));
    }
    if(q.kind==='number')return N.same(N.parse(response),q.answer);
    if(q.kind==='order')return Array.isArray(response)&&q.answer.length===response.length&&q.answer.every((id,i)=>id===response[i]);
    if(q.kind==='digits'||q.kind==='list'){
      const values=typeof response==='string'?response.trim().split(/[\s,，×]+/).filter(Boolean).flatMap(v=>{
        const pair=/^(\d{1,3})(?:\^(\d{1,2}))?$/.exec(v);
        if(!pair||(pair[2]&&q.kind!=='list')||Number(pair[2]??1)<1||Number(pair[2]??1)>12)return [NaN];
        return Array(Number(pair[2]??1)).fill(Number(pair[1]));
      }):response;
      return Array.isArray(values)&&JSON.stringify(values.slice().sort((a,b)=>a-b))===JSON.stringify(q.answer);
    }
    return response===q.answer;
  }
  const api={build,grade};
  root.FoundationQuestions=api;
  if(typeof module!=='undefined')module.exports=api;
})(globalThis);
