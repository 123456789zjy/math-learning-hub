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
    let prompt='',markup='',steps='',answer,kind='number',verify,modelEquation,diagnose;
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
        const parityZh=expectParity===null?'':expectParity?'為奇數，並':'為偶數，並';
        const parityEn=expectParity===null?'':expectParity?'odd and ':'even and ';
        const requirement=text(
          '找出所有可填入的數字，使整個數'+parityZh+'可被 '+divisors.join(' 和 ')+' 整除。',
          'Find all digits that make the whole number '+parityEn+'divisible by '+divisors.join(' and ')+'.');
        const evenDivisor=divisors.find(v=>v%2===0);
        const none=expectParity===1&&evenDivisor?
          text('無解。可被 '+evenDivisor+' 整除的數必為偶數。','No solution. Every multiple of '+evenDivisor+' is even.'):
          text('沒有合適數字','No possible digits');
        task(requirement,display,expected.length?expected.join(', '):none,expected,()=>{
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
      const pair=level===0 || (level===1 && i(0,1)===0);
      const ns=level===0?[a*j,b*j]:pair?[a,b]:[a,b,c];
      const isLCM=level===2 || (level===1 && (pair || i(0,1)===1));
      const ans=isLCM?N.lcm(ns):N.hcf(ns);
      const tree=ns.map(v=>v+' = '+N.primes(v).join(' × ')).join('<br>');
      const primes=N.primes(ans);
      const label=isLCM?'L.C.M.':'H.C.F.';
      const work=tree+'<br>'+label+' = '+(primes.length>1?primes.join(' × ')+' = ':'')+ans;
      const brute=isLCM?Array.from({length:ns.reduce((x,y)=>x*y,1)},(_,k)=>k+1).find(k=>ns.every(v=>k%v===0)):
        Array.from({length:Math.min(...ns)},(_,k)=>Math.min(...ns)-k).find(k=>ns.every(v=>v%k===0));
      const question=level===2?text('三項活動今天一起舉行，分別每隔以下日數重複。多少天後首次再相遇？','Three activities occur together today and repeat at these intervals in days. How many days until the next coincidence?'):
        isLCM?text('求最小公倍數。','Find the L.C.M.'):text('求最高公因數。','Find the H.C.F.');
      rational(question,ns.join(', '),work,F(ans),F(brute));
      diagnose=response=>{
        const q=N.parse(response);
        if(!q||q[0]<=0n||q[1]!==1n)return text('先試一個正整數。','Try a positive integer.');
        const v=q[0],witness=ns.find(n=>(isLCM?v%BigInt(n):BigInt(n)%v)!==0n);
        if(!witness)return isLCM?text('這是公倍數。還有更早的相遇嗎？','This is a common multiple. Could they coincide sooner?'):
          text('這是公因數。還有更大的分組方法嗎？','This is a common factor. Can the groups be larger?');
        const [x,y]=isLCM?[v,BigInt(witness)]:[BigInt(witness),v];
        return text(x+' ÷ '+y+' 餘 '+x%y+'，試試另一個數。',x+' ÷ '+y+' leaves a remainder of '+x%y+'. Try another number.');
      };
    }else if(section==='1.4'){
      const form=level===2?'fraction':level===0?['product','division'][i(0,1)]:['difference','group','nested'][i(0,2)];
      const x=Math.min(c,a+b);
      const first=(a/10).toFixed(1), product=R.fraction(b,c)+' × '+R.fraction(j,k);
      const cases={
        product:[a+' × '+b+' ÷ '+c,a*b+' ÷ '+c,'÷',F(a*b),F(c),F(a*b,c)],
        division:[a*b+' ÷ '+b+' × '+c,a+' × '+c,'×',C('÷',F(a*b),F(b)),F(c),F(a*c)],
        difference:[a+' + '+b+' − '+x,a+b+' − '+x,'−',F(a+b),F(x),F(a+b-x)],
        group:['('+a+' + '+b+') × '+c,(a+b)+' × '+c,'×',F(a+b),F(c),F(a*c+b*c)],
        nested:[a+' ÷ ['+b+' × ('+(j+k)+' − '+k+')]',
          a+' ÷ ['+b+' × '+j+'] = '+a+' ÷ '+b*j,'÷',F(a),C('×',F(b),F(j)),F(a,b*j)],
        fraction:[first+' + '+product,first+' + '+R.fraction(b*j,c*k),'+',F(a,10),C('×',F(b,c),F(j,k)),F(a*c*k+10*b*j,10*c*k)]
      };
      const [display,intermediate,op,left,right,ref]=cases[form],ans=C(op,left,right);
      rational(text('按正確次序計算。','Evaluate in the correct order.'),display,display+' = '+intermediate+' = '+R.number(...ans.map(Number)),ans,ref);
      diagnose=()=>['group','nested'].includes(form)?text('把括號內的部分看成一組，先從最內層算起。','Work out the innermost group first.'):
        form==='fraction'?text('先把兩個分數相乘，再把小數化成分數相加。','Multiply the fractions before adding the decimal as a fraction.'):
        text('同級的運算由左至右，先合併左邊兩個數。','For operations of the same rank, combine the left pair first.');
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
      diagnose=()=>section==='2.2'?
        text('先看加減號，再看括號內的數是正、負還是零，決定位移方向。','Check the operation and the sign of the second number to decide the direction.'):
        op==='÷'?text('把商乘回除數，能否得到原來的被除數？','Does the quotient times the divisor give the original dividend?'):
        text('按每張卡的分值和取放方向核對分數改變量。','Use the score per card and the direction of transfer to check the change.');
      let problem=math(start)+' '+op+' ('+math(B)+')';
      const first=C(op,F(start),F(B));
      const ans=level===2?C('+',first,F(D)):first;
      const ref=(op==='+'?A+B:op==='−'?A-B:op==='×'?A*B:A)+(level===2?D:0);
      if(level===2)problem='('+problem+') + ('+math(D)+')';
      // Each equality must preserve the value of the whole expression, including the last addend.
      const tail=level===2?' + ('+math(D)+')':'';
      const addStep=math(start)+(B<0?' − '+Math.abs(B):' + '+B);
      const productStep=A*B<0?'−('+Math.abs(A)+' × '+Math.abs(B)+')':Math.abs(A)+' × '+Math.abs(B);
      const method=op==='−'?math(start)+' + ('+math(-B)+')'+tail+' = ':
        op==='÷'?math(B)+' × ('+math(A)+') = '+math(start)+'　⇒　':
        op==='+'?addStep+' = ':productStep+' = ';
      rational(text('計算下式。','Evaluate the expression.'),problem,
        method+math(first[0])+tail+(level===2?' = '+math(ans[0]):''),ans,F(ref));
    }else if(section==='3.1'){
      // For x = 1 both reciprocals are defined, and all three distractors
      // produce different values. A witness distinguishes two expressions;
      // the words determine which operation and which order is required.
      const reverse=i(0,1);
      const choices=[
        [a+' − '+x,x+' − '+a],
        [R.fraction(x,b),R.fraction(b,x)],
        [R.fraction(a+' + '+x,b),a+' + '+R.fraction(x,b)]
      ][level];
      const directions=[
        [text('從 '+a+' 減去 x。','Subtract x from '+a+'.'),text('從 x 減去 '+a+'。','Subtract '+a+' from x.')],
        [text('把 x 除以 '+b+'。','Divide x by '+b+'.'),text('把 '+b+' 除以 x。','Divide '+b+' by x.')],
        [text('把 '+a+' 與 x 的和除以 '+b+'。','Divide the sum of '+a+' and x by '+b+'.'),
         text('把 x 除以 '+b+'，再加上 '+a+'。','Divide x by '+b+', then add '+a+'.')]
      ][level];
      const cues=[
        text('從哪個數開始減？它應在減號前。','Which number do you subtract from? Write it first.'),
        text('被除數放在分數線上方，除數放在下方。','Put the dividend above the bar and the divisor below.'),
        text('先找出被除數。是整個和，還是只有 x？','What is divided, the whole sum or just x?')
      ];
      diagnose=()=>cues[level];
      const values=[[F(a-1),F(1-a)],[F(1,b),F(b)],[F(a+1,b),F(a*b+1,b)]][level];
      const right=choices[reverse], wrong=choices[1-reverse];
      const first=i(0,1);
      const pair=first?[wrong,right]:[right,wrong];
      const worked=[
        [a+' − '+x,x+' − '+a],
        [x+' ÷ '+b+' = '+right,b+' ÷ '+x+' = '+right],
        ['('+a+' + '+x+') ÷ '+b+' = '+right,x+' ÷ '+b+' + '+a+' = '+right]
      ][level][reverse];
      const op=['−','÷','÷'][level];
      const input=level===2?F(a+1):F(1);
      const check=level===0?C(op,F(a),input):C(op,input,F(b));
      const other=level===0?C(op,input,F(a)):level===1?C(op,F(b),input):C('+',F(a),C('÷',F(1),F(b)));
      task(directions[reverse],'',worked,first,()=>pair[first]===right&&right!==wrong&&
        N.same(values[0],check)&&N.same(values[1],other)&&!N.same(check,other),'choice');
      verify.options=pair;
    }else if(section==='3.2'){
      const v=level===0?i(1,9):signed(),d=level===2?i(2,5):1;
      const linear=level>0&&i(0,1)?nz():0;
      const input=v<0?'('+math(v)+')':String(v);
      const term=t=>d===1?t:R.fraction(t,d);
      const lead=(t)=>term(a+t);
      const mid=linear?(linear>0?' + ':' − '):'';
      const middle=t=>linear?mid+(Math.abs(linear)===1?'':Math.abs(linear))+t:'';
      const eq=lead(power(x,2))+middle(x)+' + '+b;
      const line=lead(' × '+power(input,2))+(linear?mid+Math.abs(linear)+' × '+input:'')+' + '+b;
      const ans=C('+',F(a*v*v,d),F(linear*v+b));
      const ref=F((a*v+linear*d)*v+b*d,d);
      diagnose=()=>text('每一個 x 都要代入同一個數。負數要連同括號一起平方。','Replace every x by the same number. Square the entire negative value in brackets.');
      rational(text('把所給數值代入公式，求 y。','Substitute the given value to find y.'),
        y+' = '+eq+'　　 '+x+' = '+math(v),y+' = '+line+' = '+R.number(...ans.map(Number)),ans,ref);
    }else if(section==='3.3'){
      const index=i(3,12);
      const cat=level===0?(i(0,1)?'odd':'even'):level===1?(i(0,1)?'square':'triangle'):'linear';
      const formula={odd:'2'+nvar+' − 1',even:'2'+nvar,square:power(nvar,2),triangle:R.fraction(nvar+'('+nvar+' + 1)',2),linear:a+nvar+' + '+b}[cat];
      const nth=k=>'<i>a</i><sub>'+k+'</sub>';
      const part=k=>({odd:'2 × '+k+' − 1',even:'2 × '+k,square:power(k,2),triangle:R.fraction(k+' × ('+k+' + 1)',2),linear:a+' × '+k+' + '+b}[cat]);
      const value=k=>N.dotCount(cat,k,a,b);
      const count=k=>Array.from({length:k},(_,m)=>cat==='triangle'?m+1:cat==='square'?2*m+1:cat==='odd'?(m?2:1):cat==='even'?2:(m?a:a+b)).reduce((x,y)=>x+y,0);
      const working=k=>nth(k)+' = '+part(k)+' = '+value(k);
      diagnose=()=>text('下標是項次。把項次代入通項中每一個 n。','The subscript is a position. Put it in place of every n in the general term.');
      if(level===2&&i(0,1)){
        const other=i(1,index-1),op=['+','−','×'][i(0,2)];
        const result=C(op,F(value(index)),F(value(other)));
        const u=count(index),v=count(other);
        const target=nth(index)+' '+op+' '+nth(other);
        rational(text('用通項求下式的值。','Use the general term to evaluate the expression.'),
          nth(nvar)+' = '+formula+'<br>'+target,
          working(index)+'<br>'+working(other)+'<br>'+target+' = '+u+' '+op+' '+v+' = '+math(result[0]),
          result,F(op==='+'?u+v:op==='−'?u-v:u*v));
      }else{
        rational(text('已知通項，求第 '+index+' 項。','Use the general term to find term '+index+'.'),
          nth(nvar)+' = '+formula,working(index),F(value(index)),F(count(index)));
      }
    }else if(section==='4.1'){
      const grouped=n=>n<0?'('+math(n)+')':math(n);
      const shift=n=>(n<0?' − ':' + ')+Math.abs(n);
      const factor=n=>(n===1?'':n===-1?'−':math(n))+x;
      const solve=text('解方程並代回原式驗算。','Solve the equation and check by substitution.');
      const type=level===0?i(0,2):level===1?3:i(4,6);
      if(type===0){
        const t=i(0,14),sum=t+a;
        diagnose=()=>text('等號兩邊都減去相同的數。','Subtract the same number on both sides.');
        rational(solve,x+' + '+a+' = '+sum,
          x+' = '+sum+' − '+a+' = '+t+'<br>'+t+' + '+a+' = '+sum,F(t),F(sum-a));
      }else if(type===1){
        const shape=i(0,3);
        const given=[a+x+' + '+b,a+power(x,2)+' = '+b,a+x+' = '+b+y,b+' = '+a+x][shape];
        const reason=[
          text('只有代數式，缺少等號。','This expression has no equals sign.'),
          text('未知數的次數是 2。','The unknown is squared.'),
          text('有兩個未知數 x 和 y。','There are two unknowns, x and y.'),
          text('有等號，只有一個未知數 x，次數是 1。','There is an equals sign and only one unknown, x, of degree 1.')
        ][shape];
        diagnose=()=>text('依次檢查等號、不同的未知數和次數。','Check the equals sign, distinct unknowns and degree.');
        task(text('這是一元一次方程嗎？','Is this a linear equation in one unknown?'),given,reason,shape===3,
          ()=> (shape===3)===(given.includes('=')&&!given.includes('<sup>')&&!given.includes(y)),'yes');
      }else if(type===2){
        const t=signed(),trial=t+(i(0,1)?0:i(1,3)),rhs=a*t-b,lhs=a*trial-b;
        diagnose=()=>text('把試值放回 x 的位置，再比較兩邊。','Put the proposed value in place of x and compare the two sides.');
        task(text('這個試值是方程的根嗎？','Is the given value a root of the equation?'),
          a+x+' − '+b+' = '+math(rhs)+'<br>'+x+' = '+math(trial),
          a+' × '+grouped(trial)+' − '+b+' = '+math(lhs)+(lhs===rhs?'':' ≠ '+math(rhs)),
          trial===t,()=> (trial===t)===(lhs===rhs),'yes');
      }else if(type===3){
        const m=nz(),h=nz(),rhs=signed();
        const term=factor(m)+shift(h),line=term+' = '+math(rhs);
        const value=F(rhs-h,m),root=R.number(...value.map(Number));
        const check=(m===1?'':math(m)+' × ')+(value[0]<0n?'('+root+')':root)+shift(h);
        const division=m===1?'':x+' = '+math(rhs-h)+' ÷ '+grouped(m)+' = '+root+'<br>';
        diagnose=()=>text('先在兩邊抵消常數，再除以連符號的係數。','Cancel the constant on both sides. Divide by the signed coefficient.');
        rational(solve,i(0,1)?line:math(rhs)+' = '+term,
          factor(m)+' = '+math(rhs)+shift(-h)+' = '+math(rhs-h)+'<br>'+
          division+check+' = '+math(rhs),
          N.solve([F(m),F(h),F(0),F(rhs)]),value);
      }else if(type===6){
        const d=signed(),all=a*d,candidate=i(0,1)?b:a*b;
        const correct=candidate===b,orig=a+x+' + '+a*b+' = '+math(all);
        const proposed=x+' + '+candidate+' = '+math(d);
        diagnose=()=>text('左邊除了含 x 的項，還有哪一項也要除？','Besides the term in x, which other term on the left must also be divided?');
        task(text('將兩邊同除以 '+a+'，第二行正確嗎？','After dividing both sides by '+a+', is the second line correct?'),
          orig+'<br>'+proposed,
          R.fraction(a+x+' + '+a*b,a)+' = '+R.fraction(math(all),a)+'<br>'+x+' + '+b+' = '+math(d),
          correct,()=>correct===(a*(d-candidate)+a*b===all),'yes');
      }else{
        const h=nz(),mid=signed(),group=x+shift(h);
        const divided=type===4,rhs=divided?mid:mid*a;
        const format=z=>divided?R.fraction(z,a):a+'('+z+')';
        const show=(divided?a*rhs:mid)-h;
        diagnose=()=>text('先找最外層的運算，整組一起還原。','Undo the outermost operation on the whole group first.');
        rational(solve,format(group)+' = '+math(rhs),
          group+' = '+math(rhs)+(divided?' × ':' ÷ ')+a+' = '+math(show+h)+'<br>'+
          x+' = '+math(show+h)+shift(-h)+' = '+math(show)+'<br>'+
          format(math(show)+shift(h))+' = '+math(rhs),F(show),
          N.solve([divided?F(1,a):F(a),divided?F(h,a):F(h*a),F(0),F(rhs)]));
      }
    }else if(section==='4.2'){
      const type=level===0?0:level===1?i(1,3):i(4,5);
      const qty=i(4,18),fixed=i(3,15),rate=level===0?a:level===1?b:c,total=rate*qty+fixed;
      if(type===2){
        const length=a+qty,p=2*(a+length),l=R.variable('l'),w=R.variable('w');
        diagnose=()=>text('先把周界平分，所得代表哪兩段？','Halve the perimeter. Which two lengths does that give?');
        rational(text('長方形周界為 '+p+' cm，闊 '+a+' cm。求長（cm）。','A rectangle has perimeter '+p+' cm and width '+a+' cm. Find its length in cm.'),
          R.variable('P')+' = 2('+l+' + '+w+')',
          '2('+l+' + '+a+') = '+p+'<br>'+l+' = '+p+' ÷ 2 − '+a+' = '+length+' cm<br>2 × ('+length+' + '+a+') = '+p+' cm',
          F(p/2-a),F(length));
      }else if(type===3){
        const first=i(0,1),start=first?2*(qty+j):2*qty+j;
        const story=first?text('先送出一半，再送出 '+j+' 粒糖。','Give away half the sweets, then '+j+' more.'):
          text('先送出 '+j+' 粒糖，再送出餘下的一半。','Give away '+j+(j===1?' sweet':' sweets')+', then half of what remains.');
        const line=z=>first?R.fraction(z,2)+' − '+j:R.fraction(z+' − '+j,2);
        const undo=first?'('+qty+' + '+j+') × 2':qty+' × 2 + '+j;
        diagnose=()=>text('由餘下的糖開始，先還原最後一次送出的數量。','Start with what is left. Undo the last gift first.');
        rational(text(story[0]+'最後剩 '+qty+' 粒。原有多少粒糖？',story[1]+' There are '+qty+' left. How many were there originally?'),
          '',line(x)+' = '+qty+'<br>'+x+' = '+undo+' = '+start+'<br>'+line(String(start))+' = '+qty,
          F(start),N.solve([F(1,2),first?F(-j):F(-j,2),F(0),F(qty)]));
      }else if(type===5){
        const longer=i(0,1),sum=2*qty+fixed,other=longer?' − ':' + ',root=longer?qty+fixed:qty;
        const role=longer?text('長帶','longer'):text('短帶','shorter');
        diagnose=()=>text('先確定 x 是長帶還是短帶。另一條應較 x 長還是短？','Does x stand for the longer or shorter ribbon? How does the other length compare with x?');
        rational(text('兩條絲帶共長 '+sum+' cm，相差 '+fixed+' cm。設'+role[0]+'長 x cm。求 x。','Two ribbons total '+sum+' cm and differ by '+fixed+' cm. Let x cm be the length of the '+role[1]+' ribbon. Find x.'),
          '',x+' + ('+x+other+fixed+') = '+sum+'<br>'+x+' = '+R.fraction(sum+(longer?' + ':' − ')+fixed,2)+' = '+root+'<br>'+
          qty+' + '+(qty+fixed)+' = '+sum+' cm',F(root),F(sum+(longer?fixed:-fixed),2));
      }else{
        const charge=type===4,balls=type===1;
        const promptText=charge?text('設 x 為參加人數。用每人費用、固定費和總費三個已知數直接列方程。','Let x be the number attending. Write an equation showing the per-person charge, fixed fee and total as given.'):
          balls?text('每袋有相同數目的球，另有散裝球。每袋有多少個球？','Each bag holds the same number of balls. There are also some loose balls. How many per bag?'):
          text('每張票同價，整筆訂單只收一次手續費。買了多少張票？','Tickets have the same price. One fee is charged per order. How many tickets were bought?');
        const givens=balls?text(rate+' 袋，散裝 '+fixed+' 個，共 '+total+' 個。',rate+' bags, '+fixed+' loose, '+total+' balls in all.'):
          text((charge?'每人':'每張')+' $'+rate+'，另付 $'+fixed+'，共 $'+total+'。','$'+rate+(charge?' per person':' per ticket')+', fixed fee $'+fixed+', total $'+total+'.');
        const part=rate+x;
        const model=[F(rate),F(fixed),F(0),F(total)],ans=N.solve(model);
        diagnose=response=>{
          if(charge){
            const eq=N.readEquation(response);
            if(N.same(N.parse(response),ans)||(eq&&N.same(N.solve(eq),ans)))
              return text('你找到了人數。再明列題中的三個費用，表示它們的關係。','Your value works. Show the three charges explicitly in the equation.');
          }
          return text('哪部分只算一次？把它從總量扣除後，餘下的是甚麼？','Which part occurs only once? What remains after subtracting it from the total?');
        };
        task(promptText,givens,part+' + '+fixed+' = '+total+'<br>'+total+' − '+fixed+' = '+part+'<br>'+
          x+' = '+R.fraction(total+' − '+fixed,rate)+' = '+qty+'<br>'+rate+' × '+qty+' + '+fixed+' = '+total,
          ans,()=>N.same(ans,F(qty))&&rate*qty+fixed===total,charge?'equation':'number');
        if(charge)modelEquation=model;
      }
    }else throw new Error('Unknown section');
    if(!verify())throw new Error('Failed validation for '+section+' difficulty '+level);
    return {section,level,prompt,markup,steps,answer,kind,options:verify.options,modelEquation,diagnose,verified:true};
  }
  function grade(q,response){
    if(q.kind==='equation'){
      const equation=N.readEquation(response),model=q.modelEquation;
      if(!equation||!model)return false;
      // The question explicitly asks for all three amounts. In particular
      // 19 − 5 = 2x is a direct model but 14 = 2x omits the given amounts.
      const [rate,fee,zero,total]=model;
      const amounts=response.match(/\d+(?:\.\d+)?/g)?.map(N.parse)||[];
      for(const amount of [rate,fee,total]){
        const index=amounts.findIndex(v=>N.same(v,amount));
        if(index<0)return false;
        amounts.splice(index,1);
      }
      const forms=[model,[zero,C('−',total,fee),rate,zero],
        [C('−',zero,rate),total,zero,fee],[F(1),zero,zero,N.solve(model)]];
      return forms.some(form=>[0,2].some(offset=>equation.every((v,i)=>N.same(v,form[(i+offset)%4]))));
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
