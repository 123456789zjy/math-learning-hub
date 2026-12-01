(function(root){
  const A=root.Algebra,O=root.PolynomialOperations,G=root.S1Planar,T=A.term;
  const equation=html=>root.MathRenderer.equation(html);
  const poly=terms=>O.show(O.simplify(terms));
  const first=(t,signed=false)=>A.display(t,signed);
  const gcd=(a,b)=>b?gcd(b,a%b):Math.abs(a);
  const div=(a,b)=>a.n%b.n===0&&a.x>=b.x&&a.y>=b.y?T(a.n/b.n,a.x-b.x,a.y-b.y):null;
  const one=T(1),unit=t=>t.n===1&&!t.x&&!t.y;
  const product=(factor,bracket)=> (unit(factor)?'':first(factor))+'('+bracket+')';
  const less=(a,b)=>a.n===b.n&&a.x===b.x&&a.y===b.y;
  function common(terms){
    const sorted=O.simplify(terms);
    return T(Math.sign(sorted[0].n)*terms.map(t=>Math.abs(t.n)).reduce(gcd),Math.min(...terms.map(t=>t.x)),Math.min(...terms.map(t=>t.y)));
  }
  const actions=(...buttons)=>G.actions(buttons.join(''));
  const prompt=(u,zh,en)=>'<p>'+u.t(zh,en)+'</p>';
  const toggle=(u,key,zh,en)=>u.reveal(key,[zh,en],['收起 · '+zh,'Hide · '+en]);
  const output=html=>'<div data-lab-result>'+html+'</div>';
  function chip(key,value,html,selected=false,attrs=''){
    return '<button type="button" class="term-card" data-lab-action="'+key+'" data-value="'+value+'" aria-pressed="'+selected+'" '+attrs+'>'+html+'</button>';
  }
  const chips=[T(2),T(3),T(-1),T(1,1),T(1,0,1),T(1,2),T(5),T(7),T(11)];
  const originals=s=>[T(2*s.m,2,1),T(-3*s.m,1,2)];
  const extract={
    title:['提取公因式','Extract common factors'],
    initial:()=>({m:6,f:one,attempt:false,bad:-1}),
    canDrop:(s,src,dst)=>dst==='factor-tray',
    act(s,key,raw){
      if(key==='drop'){key='extract';raw=raw.split('|')[0];}
      if(key==='m')return {...this.initial(),m:Number(raw)};
      if(key==='empty')return {...s,f:one,attempt:false,bad:-1};
      if(key==='extract'){
        const f=O.multiply(s.f,chips[Number(raw)]);
        const bad=originals(s).findIndex(t=>!div(t,f));
        return {...s,f:bad===-1?f:s.f,attempt:true,bad};
      }
    },
    render(s,u){
      const orig=originals(s),remaining=orig.map(t=>div(t,s.f)),factor=common(remaining);
      const parts=orig.map((t,i)=>'<span class="term-card" '+(s.bad===i?'style="outline:2px solid var(--lab-error,#ae3030)"':'')+'>'+first(t,i>0)+'</span>').join(' ');
      const tray='<div class="lab-panel" data-receiver="factor-tray">'+u.t('共同因式','Common factor')+'　'+equation(first(s.f))+'</div>';
      const picture=parts+tray+(s.attempt&&s.bad===-1?equation(product(s.f,poly(remaining))):'');
      const message=s.bad!==-1?prompt(u,'第 '+(s.bad+1)+' 項不能再整除所選因式。','Term '+(s.bad+1)+' cannot be divided by the selected factor with an integer monomial remainder.'):'';
      const complete=Math.abs(factor.n)===1&&!factor.x&&!factor.y;
      const tools=prompt(u,'把一個因式拖到共同因式區，或直接點選。兩項各會剩下甚麼？','Drag a chip to the common factor or select it. What remains in each term?')+
        actions(...chips.map((t,i)=>chip('extract',i,first(t),false,'data-object="'+i+'" style="touch-action:none"')))+message+
        u.range('m',['改變兩項的數值倍數','Common numerical multiplier'],s.m,1,12)+u.button('empty',['重新選取','Clear selection'])+
        actions(toggle(u,'check','核對是否提盡','Check completeness'),toggle(u,'expand','分配驗算','Verify by distribution'));
      const result=(u.visible('check')?output(prompt(u,complete?'剩餘兩項已無須再提出公因式。':'兩項仍有共同因子 '+G.number(Math.abs(factor.n))+'，或共同變數，檢查下式。',
        complete?'The remaining terms have no further non-unit common monomial.':'A common monomial remains inside the bracket.')+(complete?'':equation(first({...factor,n:Math.abs(factor.n)})))):'')+
        (u.visible('expand')?output(equation('('+first(s.f)+')('+first(remaining[0])+') + ('+first(s.f)+')('+first(remaining[1])+') = '+poly(orig))):'');
      return G.workspace(picture,tools+result);
    }
  };

  const bracket={
    title:['把括號當作一個因式','Treat a bracket as one factor'],
    initial:()=>({a:3,b:2,reverse:true,normalize:false}),
    act(s,key,raw){
      if(key==='reverse')return {...s,reverse:!s.reverse,normalize:false};
      if(key==='normalize')return {...s,normalize:!s.normalize};
      if(key==='a'||key==='b')return {...s,[key]:Number(raw)};
    },
    render(s,u){
      const firstTerm=first(T(s.a,1)),secondTerm=first(T(s.b,0,1));
      const second=(s.reverse&&!s.normalize?'(y − x)':'(x − y)');
      const negative=s.reverse&&s.normalize;
      const original=firstTerm+'(x − y) + '+secondTerm+(s.reverse?'(y − x)':'(x − y)');
      const rhs='(x − y)('+poly([T(s.a,1),T((s.reverse?-1:1)*s.b,0,1)])+')';
      return G.workspace(equation(original)+(s.normalize?equation(firstTerm+'(x − y)'+(negative?' − ':' + ')+secondTerm+second):''),
        prompt(u,'先決定兩個括號是否相同。調轉相減次序時，外面的符號怎樣變？','Compare the brackets. What sign must change when subtraction is reversed?')+
        actions(u.button('reverse',['調轉第二個括號','Reverse the second bracket']),u.button('normalize',['統一括號方向','Align the brackets'],undefined,s.normalize))+
        u.range('a',['首項倍數','First multiplier'],s.a,1,8)+u.range('b',['次項倍數','Second multiplier'],s.b,1,8)+
        toggle(u,'factor','揭示乘積','Reveal the product')+(u.visible('factor')?output(equation(rhs)):''));
    }
  };

  function groupTerms(s){
    // Deliberately separate the terms that share x in the initial order.
    return [T(s.a*s.c,1,1),T(s.b*s.c,0,1),T(s.a*s.d,1),T(s.b*s.d)];
  }
  function groupResult(s){
    if(s.picks.length!==2)return null;
    const left=[],right=[];
    groupTerms(s).forEach((t,i)=>(s.picks.includes(i)?left:right).push(t));
    const factors=[common(left),common(right)];
    const residual=[left,right].map((group,i)=>O.simplify(group.map(t=>div(t,factors[i]))));
    return {factors,residual,match:residual[0].every((t,i)=>less(t,residual[1][i]))};
  }
  const grouping={
    title:['選擇分組','Choose a grouping'],
    initial:()=>({a:2,b:-3,c:3,d:4,picks:[]}),
    act(s,key,raw){
      if(key==='choose'){
        const i=Number(raw);
        return {...s,picks:s.picks.includes(i)?s.picks.filter(j=>j!==i):[...s.picks,i].slice(-2)};
      }
      if(key==='variant')return {...s,b:-s.b,d:s.d===4?1:4,picks:[]};
    },
    render(s,u){
      const terms=groupTerms(s),gr=groupResult(s);
      const picture=actions(...terms.map((t,i)=>chip('choose',i,first(t,true),s.picks.includes(i))))+
        (gr?equation(gr.factors.map((f,i)=>product(f,poly(gr.residual[i]))).join(' + ').replace(' + −',' − ')):'');
      const tools=prompt(u,'選兩張項卡為第一組，其餘自成第二組。試找另一種也能提出相同括號的分法。','Select two signed terms for the first group. Can a different grouping also expose a common bracket?')+
        u.button('variant',['改變係數','Change coefficients'])+
        actions(toggle(u,'common','核對括號','Compare brackets'),toggle(u,'product','揭示乘積','Reveal product'),toggle(u,'expand','展開核對','Expand to check'));
      let result='';
      if(gr&&u.visible('common'))result+=gr.match?output(equation('('+poly(gr.residual[0])+')')):output(prompt(u,'兩組的括號不同。保留各項的正負號，再試其他分組。','The brackets differ. Keep the signs with the terms and regroup.'));
      if(gr?.match&&u.visible('product'))result+=output(equation('('+poly(gr.factors)+')('+poly(gr.residual[0])+')'));
      if(gr?.match&&u.visible('expand'))result+=output(equation(poly(gr.factors.flatMap(f=>gr.residual[0].map(t=>O.multiply(f,t))))));
      return G.workspace(picture,tools+result);
    }
  };

  const ruleTarget=s=>[T(s.a*s.a,2),T(s.mid,1,1),T(s.tail*s.b*s.b,0,2)].filter(t=>t.n);
  function trial(s){
    const left=[T(s.aTry,1),T(s.sign1*s.bTry,0,1)],right=[T(s.aTry,1),T(s.sign2*s.bTry,0,1)];
    const result=O.simplify(left.flatMap(x=>right.map(y=>O.multiply(x,y))));
    const expect=O.simplify(ruleTarget(s));
    const mismatch=[[2,0],[1,1],[0,2]].find(([x,y])=>
      (result.find(t=>t.x===x&&t.y===y)?.n||0)!==(expect.find(t=>t.x===x&&t.y===y)?.n||0));
    return {left,right,result,mismatch};
  }
  const identities={
    title:['建構因式並驗證','Build and verify the factors'],
    initial:()=>({a:3,b:4,mid:24,tail:1,aTry:1,bTry:1,sign1:1,sign2:1}),
    act(s,key,v){
      if(['mid','aTry','bTry'].includes(key))return {...s,[key]:Number(v)};
      if(key==='sign1'||key==='sign2')return {...s,[key]:-s[key]};
      if(key==='swap')return {...s,sign1:s.sign2,sign2:s.sign1};
      if(key==='target'){
        const [mid,tail]={plus:[24,1],minus:[-24,1],difference:[0,-1],sum:[0,1],near:[23,1]}[v];
        return {...s,mid,tail};
      }
    },
    render(s,u){
      const {left,right,result,mismatch}=trial(s);
      const pair=(l,r)=>'('+poly(l)+')('+poly(r)+')';
      const target=poly(ruleTarget(s));
      const options=[['plus',['正中項','Positive middle term']],['minus',['負中項','Negative middle term']],['difference',['平方差','Difference of squares']],['sum',['平方和','Sum of squares']],['near',['改動中項','Altered middle term']]];
      let read='';
      if(u.visible('verify')){
        const index=mismatch?.join(',');
        read+=output(equation(pair(left,right)+' ≡ '+poly(result))+prompt(u,mismatch?'需再核對 '+{'2,0':'x²','1,1':'xy','0,2':'y²'}[index]+' 項的係數。':'所有對應項的係數相同，乘積成立。',
          mismatch?'Compare the coefficient of '+{'2,0':'x²','1,1':'xy','0,2':'y²'}[index]+'.':'All coefficients agree, so the product is correct.'));
      }
      if(u.visible('answer')){
        const sign=s.mid<0?-1:1,match=s.tail===-1?s.mid===0:Math.abs(s.mid)===2*s.a*s.b;
        read+=match?output(equation(target+' ≡ '+pair([T(s.a,1),T(sign*s.b,0,1)],[T(s.a,1),T(s.tail*sign*s.b,0,1)]))):
          output(prompt(u,'這個目標不符合所試的平方差或完全平方模式。','This target does not match the difference-of-squares or perfect-square pattern.'));
      }
      return G.workspace(equation(target)+equation(pair(left,right)),
        prompt(u,'選擇兩個基本項及每個括號的符號。核對中間項能否由兩個交叉乘積組成。','Build both binomials. Which middle coefficient do the two cross-products give?')+
        actions(...options.map(([k,title])=>u.button('target',title,k)))+u.range('mid',['目標的 xy 係數','Target coefficient of xy'],s.mid,-30,30)+
        u.range('aTry',['試用 x 項係數','Trial coefficient of x'],s.aTry,-6,6)+
        u.range('bTry',['試用 y 項係數','Trial coefficient of y'],s.bTry,-6,6)+
        actions(u.button('sign1',['換左括號符號','Flip left sign']),u.button('sign2',['換右括號符號','Flip right sign']),u.button('swap',['交換兩括號','Swap factors']))+
        actions(toggle(u,'verify','展開我的乘積','Expand my product'),toggle(u,'answer','揭示目標的結構','Reveal target structure'))+read);
    }
  };

  function exercise(section,random,level){
    const int=(lo,hi)=>G.integer(random,lo,hi);
    const k=int(2,9),a=int(2,6),b=int(2,6),sign=random()<.5?-1:1;
    let expr,ask,answer,options,hint,reason,data;
    if(section===1){
      if(level===0){
        const m=int(1,3),n=int(1,3);
        const orig=[T(2*k,m+1,n),T(3*k*sign,m,n+1)];
        expr=poly(orig)+' = '+product(T(k,m,n),'2x + cy');
        answer=3*sign;ask=['求括號內的有號係數 c。','Find the signed coefficient c in the bracket.'];
        reason=['將第二項除以已提出的因式，得到 '+G.number(answer)+'y。','Divide the second term by the outside factor to get '+G.number(answer)+'y.'];
        data={type:'quotient',k,sign};
      }else if(level===1){
        const choice=int(0,2),f=choice===1?T(k,1):T(1,1),orig=[T(2*k,2),T(sign*3*k,1,1)];
        const remainder=orig.map(t=>div(t,f));
        if(choice===2)remainder[1]=T(-remainder[1].n,0,1);
        expr=poly(orig)+'　　'+product(f,poly(remainder));
        options=[['相等且已提盡','Equivalent and complete'],['相等但仍有公因式','Equivalent with a common factor remaining'],['兩式不相等','Not equivalent']];
        answer=options[choice===0?1:choice===1?0:2][1];
        ask=['判斷右式與左式的關係。','Judge the proposed product on the right.'];
        reason=choice===2?['再展開時，第二項的符號與原式相反。','Expansion reverses the sign of the second term.']:choice===0?
          ['右式展開正確，但括號內的係數仍可除以 '+k+'。','The expansion matches, but both inside coefficients are divisible by '+k+'.']:
          ['展開等於左式，括號內剩下的項已無公因式。','The expansion matches and the remaining terms have no common non-unit factor.'];
        data={type:'completeness',choice};
      }else{
        const second=T(sign*b,0,1);
        expr=first(T(a,1))+'(x − y) + ('+first(second)+')(y − x) = (x − y)('+first(T(a,1))+' + cy)';
        answer=-sign*b;ask=['反向括號歸一後，求 c。','After aligning the brackets, find c.'];
        reason=['y − x = −(x − y)，所以 c = '+G.number(answer)+'。','y − x = −(x − y), giving c = '+G.number(answer)+'.'];
        data={type:'opposite',b,sign};
      }
      hint=['把候選因式分別乘回每一項，檢查指數與正負號。','Multiply the factor back into each term, checking powers and signs.'];
    }else{
      if(level===0){
        expr=poly([T(a*a,2),T(-b*b,0,2)])+' = ('+first(T(a,1))+' + '+first(T(b,0,1))+')('+first(T(a,1))+' + cy)';
        ask=['填入 c，令交叉項抵消。','Find c so that mixed products cancel.'];answer=-b;
        reason=['兩因式的 y 項必須互為相反數，c = '+G.number(answer)+'。','The two y terms must be opposites, giving c = '+G.number(answer)+'.'];
        data={type:'conjugate',b};
      }else if(level===1){
        const shift=int(0,1),mid=2*a*b*sign+shift;
        expr=poly([T(a*a,2),T(mid,1,1),T(b*b,0,2)]);
        ask=['此式是兩項和或差的完全平方嗎？','Is this polynomial the perfect square of a binomial?'];
        options=[['是','Yes'],['否','No']];answer=shift?'No':'Yes';
        reason=['中間項的係數應是 ±'+2*a*b+'，題目的係數為 '+G.number(mid)+'。','The middle coefficient must be ±'+2*a*b+'; the given coefficient is '+G.number(mid)+'.'];
        data={type:'test-square',shift};
      }else{
        const move=int(1,5),z='('+poly([T(1,1),T(move)])+')';
        expr=k+'['+a*a+z+'<sup>2</sup> − '+b*b+'] = '+k+'['+a+z+' + '+b+']['+first(T(a,1))+' + c]';
        answer=a*move-b;ask=['先提取共同數值因式，再用平方差求 c。','Use the common numerical factor and the difference of squares to find c.'];
        reason=['第二因式展開為 '+a+'(x + '+move+') − '+b+'，故 c = '+answer+'。','The second factor is '+a+'(x + '+move+') − '+b+', so c = '+answer+'.'];
        data={type:'compound',a,b,move};
      }
      hint=['先還原平方所用的基本項，再展開候選乘積核對中項。','Identify the base terms of the squares, then expand the proposed product to check its middle term.'];
    }
    return {prompt:ask,figure:u=>u.math(expr),answer,options,hint,solution:reason,data,grade:typeof answer==='number'?v=>G.gradeNumber(v,answer):undefined};
  }
  const sections=[
    ['4.1-simple-factorization',['簡單因式分解','Simple Factorization'],[extract,bracket,grouping]],
    ['4.2-factorization-by-identities',['利用平方差及完全平方式分解因式','Factorization by Identities'],[identities]]
  ].map(([path,title,modules],i)=>({path,title,modules,generate:(random,level)=>exercise(i+1,random,level)}));
  const chapter={sections,models:{div,common,groupResult,trial,ruleTarget}};
  root.FormLabs||={};root.FormLabs.s2||={};root.FormLabs.s2[4]=chapter;
  if(typeof module!=='undefined'&&module.exports)module.exports=chapter;
})(globalThis);
