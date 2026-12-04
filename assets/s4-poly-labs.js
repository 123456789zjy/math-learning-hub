(function(root){
  'use strict';
  const T=root.S4LineTools,A=root.S4Poly,{G,C,b,fmt,ev,form,note,field,row,rev}=T;
  const poly=s=>{const p=A.parse(s);return p&&A.degree(p)<=5&&p.every(x=>Math.abs(T.val(x))<=10000)?p:null;};
  const math=(u,s)=>u.math(fmt(s));
  const msg=(s,u)=>s.msg?note(u,...({
    invalid:b('請輸入五次或以下的多項式（係數絕對值不超過 10000）。','Use a polynomial of degree at most five with coefficients of magnitude at most 10000.'),
    zero:b('除式須為非零多項式。','The divisor must be a nonzero polynomial.'),
    wrong:b('此商項未能消去最高次項。比較次數之差及首項係數之比。','That term does not cancel the leading term. Compare the difference in powers and ratio of leading coefficients.'),
    sign:b('加上正的乘積會重複最高次項。改用減法，或先把整行反號。','Adding the unsigned multiple doubles the leading term. Subtract it, or negate every term first.'),
    column:b('有符號的項應放在相同次方的一欄。','Place each signed term in its matching power column.'),
    factor:b('試除後餘數不為零，保留原多項式。','A nonzero remainder prevents extraction. The polynomial is retained.'),
    constant:b('餘下的是常數，沒有可提取的一次因式。','A constant remains; there is no further linear factor to extract.'),
    number:b('輸入絕對值不超過 50 的有理數，分母最多為 1000。','Enter a rational of magnitude at most 50 with denominator at most 1000.')
  })[s.msg]):'';
  const exact=x=>T.q(x)&&Math.abs(T.val(x))<=50&&T.q(x)[1]<=1000n;
  const efield=(k,u,zh,en,value)=>field(k,u.t(zh,en),value);
  const buttons=(u,defs)=>row(...defs.map(d=>rev(u,...d)));
  const start=()=>({F:'2x³ − x + 5',D:'2x − 1',i:0,proposed:'',op:'subtract',selected:'',placed:[],msg:''});
  function assign(s,src,dst){
    if(!/^card[FD]\d$/.test(src)||!/^col[FD]\d$/.test(dst)||src.slice(4)!==dst.slice(3))return {...s,msg:'column'};
    return {...s,placed:[...new Set([...s.placed,dst.slice(3)])],selected:'',msg:''};
  }
  const long={title:b('對齊次方，消去首項','Align powers and cancel a leading term'),initial:start,
    canDrop(s,from,to){return /^card[FD]\d$/.test(from)&&/^col[FD]\d$/.test(to);},
    act(s,key,v){
      if(key==='F'||key==='D'){const p=poly(v);if(!p)return {...s,msg:'invalid'};if(key==='D'&&A.degree(p)<0)return {...s,msg:'zero'};return {...start(),F:s.F,D:s.D,[key]:A.text(p)};}
      if(key==='drop')return assign(s,...v.split('|'));if(key==='place')return assign(s,s.selected,v);
      if(key==='select')return {...s,selected:v,msg:''};
      if(key==='proposed'||key==='op')return {...s,[key]:v,msg:''};
      if(key==='back')return {...s,i:Math.max(0,s.i-1),proposed:'',msg:''};
      const step=A.divide(poly(s.F),poly(s.D)).steps[s.i];
      if(key==='advance'&&step){const proposed=A.parse(s.proposed);if(!A.same(step.t,proposed))return {...s,msg:'wrong'};
        if(s.op==='add')return {...s,msg:'sign'};return {...s,i:s.i+1,proposed:'',msg:''};}
      return s;},
    render(s,u){const F=poly(s.F),D=poly(s.D),result=A.divide(F,D),current=result.steps[s.i],rem=current?.R||result.R;
      const max=Math.max(F.length,D.length)-1,powers=Array.from({length:max+1},(_,i)=>max-i);
      const power=k=>['1','x','x²','x³','x⁴','x⁵'][k];
      let fig=math(u,'('+s.F+') ÷ ('+s.D+')');
      function editableRow(name,p){
        const chips=powers.filter(i=>p[i]!==undefined&&!T.eq(p[i],0)&&!s.placed.includes(name+i)).reverse().map(i=>
          u.button('select',A.text(A.term(p[i],i)),'card'+name+i,s.selected==='card'+name+i).replace('<button','<button class="term-card" style="touch-action:none" data-object="card'+name+i+'"'));
        return (chips.length?row('<b>'+name+'</b>',...chips):'');
      }
      fig+=editableRow('F',F)+editableRow('D',D);
      const cells=p=>powers.map(i=>'<td>'+fmt(p[i]??'0')+'</td>').join('');
      const aligned=(name,p)=>'<tr><th>'+name+'</th>'+powers.map(i=>'<td>'+u.button('place',(T.eq(p[i]??'0',0)?'0':s.placed.includes(name+i)?p[i]:'□'),'col'+name+i).replace('<button','<button style="padding:.2rem;min-width:1.5rem" aria-label="'+name+' '+power(i)+'" data-receiver="col'+name+i+'"')+'</td>').join('')+'</tr>';
      const rows=[aligned('F',F),aligned('D',D),'<tr><th>F'+s.i+'</th>'+cells(rem)+'</tr>'];
      if(current&&u.visible('multiple'))rows.push('<tr><th>'+u.escape(u.t('乘積','Multiple'))+'</th>'+cells(current.multiple)+'</tr>');
      if(current&&u.visible('next'))rows.push('<tr><th>F′</th>'+cells(s.op==='add'?A.add(rem,current.multiple):current.next)+'</tr>');
      fig+='<div style="overflow-x:auto"><table style="width:100%;text-align:center"><thead><tr><th></th>'+powers.map(i=>'<th scope="col">'+power(i)+'</th>').join('')+'</tr></thead><tbody>'+rows.join('')+'</tbody></table></div>';
      fig+=math(u,'F'+s.i+'(x) = '+A.text(rem));
      if(u.visible('lead')&&current)fig+=form(u,'lead',A.text(A.term(rem.at(-1),rem.length-1))+' ÷ ('+A.text(A.term(D.at(-1),D.length-1))+') = '+A.text(current.t));
      if(u.visible('multiple')&&current)fig+=form(u,'multiple','('+A.text(current.t)+')('+s.D+') = '+A.text(current.multiple));
      if(u.visible('next')&&current)fig+=form(u,'next',A.text(rem)+(s.op==='add'?' + (':' − (')+A.text(current.multiple)+') = '+A.text(s.op==='add'?A.add(rem,current.multiple):current.next));
      if(u.visible('answer'))fig+=form(u,'answer','Q(x) = '+A.text(result.Q)+'　R(x) = '+A.text(result.R));
      if(!current)fig+=note(u,'餘式已為零或次數低於除式，可停止。','Stop here: the remainder vanishes or has lower degree than the divisor.');
      const ctl=note(u,'先把各項放入同次方的欄。哪個商項能令目前的首項消失？','Place terms in the matching power columns. Which quotient term will cancel the current leading term?')+
        row(field('F','F(x)',s.F),field('D','D(x)',s.D))+(current?row(efield('proposed',u,'試作商項','Proposed quotient term',s.proposed),u.select('op',b('行運算','Row operation'),s.op,[['subtract',b('減去乘積','Subtract the multiple')],['add',b('加上乘積','Add the multiple')]]),u.button('advance',b('執行此步','Apply this step'))):'')+
        (s.i?u.button('back',b('返回上一步','Return one row')):'')+buttons(u,[['lead','比較首項','Compare leading terms'],['multiple','展開乘積','Show multiple'],['next','檢查運算','Inspect row operation'],['answer','商及餘式','Show quotient and remainder']])+msg(s,u);
      return G.workspace(fig,ctl);
    }};
  const algStart=()=>({F:'x² + 1',D:'x + 1',Q:'x − 1',R:'2',transfer:'1',msg:''});
  function algebra(rebuild){return {title:rebuild?b('由除式、商及餘式還原','Rebuild a dividend'):b('在商與餘式之間轉移','Transfer between quotient and remainder'),initial:algStart,
    act(s,k,v){if(k==='shift'||k==='canonical'){const D=poly(s.D),Q=A.parse(s.Q),R=A.parse(s.R);
        if(k==='canonical'){const x=A.divide(A.parse(s.F),D);return {...s,Q:A.text(x.Q),R:A.text(x.R),msg:''};}
        const move=poly(s.transfer);if(!move)return {...s,msg:'invalid'};
        return {...s,Q:A.text(A.add(Q,move)),R:A.text(A.sub(R,A.mul(D,move))),msg:''};}
      const p=poly(v);if(!p)return {...s,msg:'invalid'};if(k==='D'&&A.degree(p)<0)return {...s,msg:'zero'};
      return {...s,[k]:A.text(p),msg:''};},
    render(s,u){const D=A.parse(s.D),Q=A.parse(s.Q),R=A.parse(s.R),F=A.parse(s.F),rebuilt=A.add(A.mul(D,Q),R);
      let fig=math(u,'D = '+s.D+'　Q = '+s.Q+'　R = '+s.R)+(rebuild?'':math(u,'F = '+s.F));
      if(rebuild){
        const product=A.mul(D,Q),powers=Array.from({length:Math.max(product.length,R.length)},(_,i)=>i).reverse();
        const strip=(name,p)=>'<tr><th>'+name+'</th>'+powers.map(i=>'<td>'+fmt(p[i]??'0')+'</td>').join('')+'</tr>';
        fig+='<div style="overflow-x:auto"><table style="width:100%;text-align:center"><thead><tr><th></th>'+powers.map(i=>'<th>'+fmt(A.text(A.term('1',i)))+'</th>').join('')+'</tr></thead><tbody>'+strip('DQ',product)+strip('R',R)+strip('DQ + R',rebuilt)+'</tbody></table></div>'+math(u,'D × Q + R = '+A.text(rebuilt));}
      if(u.visible('identity'))fig+=ev(u,'identity',A.same(F,rebuilt)?'每個次方的係數都相等，恆等式成立。':'與指定 F 的差為 '+A.text(A.sub(rebuilt,F))+'。',A.same(F,rebuilt)?'All coefficients agree: the identity holds.':'Difference from the proposed F: '+A.text(A.sub(rebuilt,F))+'.');
      if(u.visible('degree'))fig+=ev(u,'degree',A.degree(R)<A.degree(D)?'餘式符合次數限制。':'餘式次數仍大於或等於除式。',A.degree(R)<A.degree(D)?'The remainder satisfies the degree condition.':'The remainder degree is still at least that of the divisor.');
      const ctl=note(u,rebuild?'改變商的一個係數，哪幾欄的被除式係數會同時改變？':'若恆等式成立，商及餘式便一定正確嗎？',rebuild?'Change one quotient coefficient. Which dividend coefficients change together?':'Does a true identity already certify the quotient and remainder?')+
        row(...['F','D','Q','R'].map(k=>field(k,k+'(x)',s[k])))+
        (rebuild?'':row(field('transfer','T(x)',s.transfer),u.button('shift',b('Q 加 T，R 減 DT','Add T to Q; subtract DT from R'))))+
        buttons(u,[['identity','逐項檢查恆等式','Test identity coefficientwise'],['degree','檢查餘式次數','Check remainder degree']])+u.button('canonical',b('換成真正的商及餘式','Construct canonical quotient and remainder'))+msg(s,u);
      return G.workspace(fig,ctl);}
  };}
  const numberAxis=(u,s,marks)=>{const v=T.frame(.76),range=v.bounds;return u.svg(Pgrid(v)+G.arrow(v,[range.xmin,0],[range.xmax,0],C.ink,1.6)+marks.filter(m=>T.inside(v,m.p)).map(m=>G.mark(v,m.p,m.drag,m.color,m.name,7)+G.label(v,m.p,m.name,m.color,16,[0,-18])).join(''),b('可移動的數值探針','Movable number probe'),T.P.W,T.P.H,'group')};
  function Pgrid(v){let x='';for(let i=Math.ceil(v.bounds.xmin);i<=v.bounds.xmax;i++){x+=G.line(v,[i,-.15],[i,.15],C.muted,1.4);if(i%2===0)x+=G.label(v,[i,-.35],String(i),C.ink,14,[0,10]);}return x;}
  const rStart=()=>({F:'2x³ − x + 5',m:'2',n:'-1',x:'0',shift:'1',pin:null,msg:''});
  const remainder={title:b('使除式的值變成零','Make the divisor vanish'),initial:rStart,fromDragStart:true,
    move(s,k,p){return {...s,x:T.snap(T.frame(.76),p)[0],msg:''};},
    act(s,k,v){if(k==='F'||k==='shift'){const p=poly(v);return p?{...s,[k]:A.text(p),msg:''}:{...s,msg:'invalid'};}
      if(k==='pin')return {...s,pin:s.pin?null:s.F};
      if(k==='addQuotient')return {...s,F:A.text(A.add(A.parse(s.F),A.mul([s.n,s.m],poly(s.shift)))),msg:''};
      if(k==='flip')return {...s,m:T.str(T.neg(s.m)),n:T.str(T.neg(s.n)),msg:''};
      if(k==='snap')return T.eq(s.m,0)?s:{...s,x:T.str(T.div(T.neg(s.n),s.m)),msg:''};
      return exact(v)?{...s,[k]:T.str(v),msg:''}:{...s,msg:'number'};},
    render(s,u){const D=A.clean([s.n,s.m]),F=A.parse(s.F),lin=A.degree(D)===1,c=lin?T.div(T.neg(s.n),s.m):null,r=lin?A.evaluate(F,c):null;
      let fig=math(u,'F(x) = '+s.F+'　D(x) = '+A.text(D))+numberAxis(u,s,[{p:[T.val(s.x),0],drag:'x',name:'x',color:C.orange}])+math(u,'x = '+s.x);
      if(!lin)fig+=ev(u,'domain',A.degree(D)<0?'零多項式不能作除式。':'常數除式沒有零點；此處的定理需要一次除式。',A.degree(D)<0?'The zero polynomial cannot divide.':'A nonzero constant has no zero. This experiment requires a linear divisor.');
      if(u.visible('D'))fig+=form(u,'D','D('+s.x+') = '+A.evaluate(D,s.x));
      if(u.visible('F'))fig+=form(u,'F','F('+s.x+') = '+A.evaluate(F,s.x));
      if(lin&&u.visible('residual')){fig+=form(u,'residual','c = '+T.str(c)+'　R = F(c) = '+r);if(s.pin)fig+=form(u,'pinned','F₀(c) = '+A.evaluate(A.parse(s.pin),c));}
      if(lin&&u.visible('identity')){
        const q=A.divide(F,D).Q,product=T.str(T.mul(A.evaluate(D,s.x),A.evaluate(q,s.x)));
        fig+=form(u,'identity','F(x) = ('+A.text(D)+')('+A.text(q)+') + ('+r+')')+form(u,'probeIdentity','F('+s.x+') = '+product+' + ('+r+') = '+A.evaluate(F,s.x));}
      const ctl=note(u,'試改動 x。在哪個位置，即使不知道商，也可得出餘數？','Move x. Where does the value of F give the remainder without knowing the quotient?')+
        field('F','F(x)',s.F)+row(field('m','m',s.m),field('n','n',s.n),field('x','x',s.x))+row(u.button('snap',b('移至除式零點','Move to divisor zero')),u.button('flip',b('除式反號','Negate divisor')))+
        row(field('shift','T(x)',s.shift),u.button('addQuotient',b('在 F 加上 DT','Add DT to F')),u.button('pin',s.pin?b('清除參照','Clear reference'):b('固定此 F 作比較','Pin current F')))+
        buttons(u,[['D','探針的 D 值','Evaluate D'],['F','探針的 F 值','Evaluate F'],['residual','零點及餘數','Zero and remainder'],['identity','揭示除法恆等式','Reveal division identity']])+msg(s,u);
      return G.workspace(fig,ctl);}
  };
  const fStart=()=>({original:'(2x − 1)(x + 2)²',work:['-4','4','7','2'],m:'1',c:'0',used:[],msg:''});
  function fInit(){const s=fStart();return {...s,work:A.parse(s.original)};}
  const factor={title:b('檢驗、取出及再試因式','Test, extract and retest a factor'),initial:fInit,fromDragStart:true,
    move(s,k,p){return {...s,c:T.snap(T.frame(.76),p)[0],msg:''};},
    act(s,k,v){
      if(k==='original'){const p=poly(v);return p?{...s,original:A.text(p),work:p,used:[],msg:''}:{...s,msg:'invalid'};}
      if(k==='case'){const p=v==='repeat'?A.parse('(2x-1)(x+2)^2'):A.parse('(x-1)(x^2-2)');return {...s,original:A.text(p),work:p,used:[],msg:''};}
      if(k==='restore')return {...s,work:A.parse(s.original),used:[],msg:''};
      if(k==='extract'){if(A.degree(s.work)<=0)return {...s,msg:'constant'};const D=[T.str(T.neg(T.mul(s.c,s.m))),s.m],result=A.divide(s.work,D);
        return A.degree(result.R)<0?{...s,work:result.Q,used:[...s.used,D],msg:''}:{...s,msg:'factor'};}
      if(!exact(v))return {...s,msg:'number'};if(k==='m'&&T.eq(v,0))return {...s,msg:'zero'};return {...s,[k]:T.str(v),msg:''};},
    render(s,u){const F=s.work,D=[T.neg(T.mul(s.m,s.c)),s.m],r=A.evaluate(F,s.c),result=A.divide(F,D);
      let fig=math(u,'F(x) = '+A.text(F)+'　D(x) = '+A.text(D))+numberAxis(u,s,[{p:[T.val(s.c),0],drag:'c',name:'c',color:C.orange}])+math(u,'c = '+s.c);
      if(s.used.length)fig+=math(u,s.original+' = '+s.used.map(p=>'('+A.text(p)+')').join('')+'('+A.text(F)+')');
      if(u.visible('eval'))fig+=form(u,'eval','F('+s.c+') = '+r);
      if(u.visible('verdict'))fig+=ev(u,'verdict',T.eq(r,0)?'試作一次式是因式。':'餘數非零，這個一次式不是因式。',T.eq(r,0)?'The trial linear polynomial is a factor.':'A nonzero remainder excludes the trial factor.');
      if(u.visible('div'))fig+=form(u,'div','Q(x) = '+A.text(result.Q)+'　R = '+A.text(result.R));
      const ctl=note(u,'移動 c，試選有理數上的因式。成功取出後，在同一位置再試一次。','Move c to test a rational linear factor. After extraction, try the same zero again.')+
        field('original','F₀(x)',s.original)+row(field('m','m',s.m),field('c','c',s.c))+row(u.button('extract',b('取出此因式','Extract trial factor')),u.button('restore',b('還原所有因式','Restore all factors')))+
        row(u.button('case',b('含重因式','Repeated factor'),'repeat'),u.button('case',b('測試有理因式限制','Test rational factor limits'),'irrational'))+
        buttons(u,[['eval','探針的函數值','Evaluate at probe'],['verdict','核對因式','Check divisibility'],['div','揭示商及餘式','Reveal quotient and remainder']])+msg(s,u);
      return G.workspace(fig,ctl);}
  };
  const constraints={title:b('用兩個餘數重建係數','Reconstruct coefficients from two remainders'),
    initial:()=>({x:'-1',y:'2',r:'0',s:'9',a:'0',b:'0',msg:''}),fromDragStart:true,
    act(s,k,v){return exact(v)?{...s,[k]:T.str(v),msg:''}:{...s,msg:'number'};},
    move(s,k,p){return {...s,[k]:T.snap(T.frame(.76),p)[0],msg:''};},
    render(s,u){const f=[s.b,s.a,'1'],rhs1=T.sub(s.r,T.mul(s.x,s.x)),rhs2=T.sub(s.s,T.mul(s.y,s.y)),dx=T.sub(s.y,s.x);
      let fig=math(u,'F(x) = x² + ax + b')+numberAxis(u,s,[{p:[T.val(s.x),0],drag:'x',name:'P',color:C.orange},{p:[T.val(s.y),0],drag:'y',name:'Q',color:C.teal}])+math(u,'F('+s.x+') = '+s.r+'　F('+s.y+') = '+s.s);
      if(u.visible('test'))fig+=form(u,'test','Fₜ('+s.x+') = '+A.evaluate(f,s.x)+'　Fₜ('+s.y+') = '+A.evaluate(f,s.y));
      if(u.visible('system'))fig+=form(u,'system','('+s.x+')a + b = '+T.str(rhs1)+'　('+s.y+')a + b = '+T.str(rhs2));
      if(u.visible('solve')){
        if(T.eq(dx,0))fig+=ev(u,'solve',T.eq(s.r,s.s)?'同一條條件重複，係數未定。':'同一輸入指定不同餘數，沒有解。',T.eq(s.r,s.s)?'The repeated condition leaves infinitely many coefficient pairs.':'Different remainders at the same input are inconsistent.');
        else{const a=T.div(T.sub(rhs2,rhs1),dx),b0=T.sub(rhs1,T.mul(s.x,a));fig+=form(u,'solve','a = '+T.str(a)+'　b = '+T.str(b0));}}
      const ctl=note(u,'拖動兩個條件的位置，然後試作 a、b。若把兩點重合，還能確定一對係數嗎？','Move the two constraints and propose a and b. If their inputs coincide, is a unique pair still determined?')+
        row(field('x','P: x',s.x),field('r','F(P)',s.r))+row(field('y','Q: x',s.y),field('s','F(Q)',s.s))+row(field('a','a',s.a),field('b','b',s.b))+
        buttons(u,[['test','檢查試作','Test proposed coefficients'],['system','寫出條件','Inspect conditions'],['solve','核對解','Reveal solution set']])+msg(s,u);
      return G.workspace(fig,ctl);}
  };
  function practice(sec,r,level,variant=T.rnd(r,0,1)){
    const rand=(a,b)=>T.rnd(r,a,b),m=T.pick(r,[-3,-2,1,2,3]),n=T.pick(r,[-3,-2,-1,1,2,3]),x=T.pick(r,[-3,-2,-1,1,2,3]);
    const D=variant&&sec<3?[String(n),'0','1']:[String(n),String(m)],Q=variant?[String(x),String(m)]:[String(x),'0',String(m)],R=D.length===3?[String(rand(-4,4)),String(rand(1,3))]:[String(rand(-5,5))],F=A.add(A.mul(D,Q),R);
    let prompt,fields,answers,solution,grade;
    const pol=(raw,p)=>A.same(A.parse(raw),p),role=(z,e)=>[z,e];
    if(sec===1){
      if(level===0){const next=A.divide(F,D).steps[0].t;prompt=b('('+A.text(F)+') ÷ ('+A.text(D)+')。哪個單項式應首先寫入商？','In ('+A.text(F)+') ÷ ('+A.text(D)+'), which monomial should be written first in the quotient?');
        fields=[b('第一個商項','First quotient term')];answers=[A.text(next)];grade=v=>pol(v[0],next);solution=b('只把兩個首項相除得 '+answers[0]+'。','Divide leading terms to obtain '+answers[0]+'.');}
      else if(level===1){prompt=b('以 '+A.text(D)+' 除 '+A.text(F)+'。寫出商及餘式。','Divide '+A.text(F)+' by '+A.text(D)+'. Give the quotient and remainder.');fields=[['Q','Q'],['R','R']];answers=[A.text(Q),A.text(R)];grade=v=>pol(v[0],Q)&&pol(v[1],R);solution=b('乘回除式後，距離原被除式還差 '+A.text(R)+'；商為 '+A.text(Q)+'。','The quotient is '+A.text(Q)+'. Multiplying back leaves the difference '+A.text(R)+'.');}
      else{const step=A.divide(F,D).steps[0],bad=A.add(F,step.multiple);
        prompt=b('長除法中目前為 '+A.text(F)+'，要減去 '+A.text(step.multiple)+'，有人寫出 '+A.text(bad)+'。求正確下一行及錯行減去正確行的差。','The current row is '+A.text(F)+' and the multiple to subtract is '+A.text(step.multiple)+'. A pupil writes '+A.text(bad)+'. Give the correct row and the excess of the pupil’s row over it.');
        const diff=A.sub(bad,step.next);fields=[b('正確行','Correct row'),b('錯行減正確行','Excess')];answers=[A.text(step.next),A.text(diff)];grade=v=>pol(v[0],step.next)&&pol(v[1],diff);solution=b('必須將整行反號。正確行 '+answers[0]+'，差 '+answers[1]+'。','Negate the entire multiple. Correct row: '+answers[0]+'. Excess: '+answers[1]+'.');}
    }else if(sec===2){
      if(level===0||level===1){const hide=level===1&&variant;
        prompt=b(hide?'已知 F = '+A.text(F)+'，D = '+A.text(D)+'，Q = '+A.text(Q)+'。求 R。':'已知 D = '+A.text(D)+'，Q = '+A.text(Q)+'，R = '+A.text(R)+'。重建 F。',
          hide?'Given F = '+A.text(F)+', D = '+A.text(D)+' and Q = '+A.text(Q)+', find R.':'Given D = '+A.text(D)+', Q = '+A.text(Q)+' and R = '+A.text(R)+', reconstruct F.');
        const expected=hide?R:F;fields=[[hide?'R':'F',hide?'R':'F']];answers=[A.text(expected)];grade=v=>pol(v[0],expected);solution=b('使用 F = DQ + R，得 '+answers[0]+'。','Using F = DQ + R gives '+answers[0]+'.');}
      else{const badQ=A.add(Q,[String(x)]),badR=A.sub(R,A.scale(D,x));
        prompt=b('等式 F = ('+A.text(D)+')('+A.text(badQ)+') + ('+A.text(badR)+') 成立。除式為 '+A.text(D)+'，求符合次數限制的商及餘式。',
          'The identity F = ('+A.text(D)+')('+A.text(badQ)+') + ('+A.text(badR)+') holds. For divisor '+A.text(D)+', find the quotient and remainder satisfying the degree condition.');
        fields=[['Q','Q'],['R','R']];answers=[A.text(Q),A.text(R)];grade=v=>pol(v[0],Q)&&pol(v[1],R);solution=b('把餘式中的整個除式倍數移回商，得到 Q = '+answers[0]+'，R = '+answers[1]+'。','Transfer the divisor multiple back to the quotient to get Q = '+answers[0]+', R = '+answers[1]+'.');}
    }else if(level<2){
      const c=T.div(-n,m),d=[String(n),String(m)],r0=level===0&&sec===4&&!variant?'0':String(variant?T.pick(r,[-4,-2,1,3]):rand(-4,4)),f=A.add(A.mul(d,Q),[r0]);
      const given='F(x) = '+A.text(f)+', D(x) = '+A.text(d);
      if(sec===3){prompt=b(given+'。找出使 D 為零的輸入'+(level?'，並求餘數。':'。'),given+'. Find the zero of D'+(level?' and the remainder.':'.'));
        fields=[role('輸入','Input')];answers=[T.str(c)];if(level){fields.push(role('餘數','Remainder'));answers.push(r0);}grade=v=>answers.every((s,i)=>T.eq(s,v[i]));solution=b('D 的零點是 '+T.str(c)+'，此時 F 的值是 '+r0+'。','D vanishes at '+T.str(c)+', where F equals '+r0+'.');}
      else{const divides=T.eq(r0,0);prompt=b(given+'。求 F 在 D 的零點的值，'+(level?'再求整個商。':'然後填 yes 或 no 判斷 D 是否因式。'),given+'. Evaluate F at the zero of D, then '+(level?'give the quotient.':'enter yes or no for whether D is a factor.'));
        fields=[role('函數值','Function value'),level?role('商','Quotient'):role('因式？','Factor?')];answers=[r0,level?A.text(Q):divides?'yes':'no'];grade=v=>T.eq(v[0],r0)&&(level?pol(v[1],Q):[answers[1],divides?'是':'否'].includes(String(v[1]).trim().toLowerCase()));solution=b('F('+T.str(c)+') = '+r0+'；除法得商 '+A.text(Q)+'。','F('+T.str(c)+') = '+r0+' and division gives quotient '+A.text(Q)+'.');}
    }else{
      const z=x+rand(1,4),aa=rand(-4,4),bb=sec===4?-x*x-aa*x:rand(-6,6),at=t=>t*t+aa*t+bb,r1=at(x),r2=at(z);
      const cond=sec===4?'('+A.text([-x,'1'])+')':'F('+x+') = '+r1;
      prompt=b('F(x) = x² + ax + b。'+cond+(sec===4?' 是 F 的因式。':'。')+'F('+z+') = '+r2+'。求 a、b。','F(x) = x² + ax + b. '+cond+(sec===4?' is a factor of F.':'.')+' F('+z+') = '+r2+'. Find a and b.');
      fields=[['a','a'],['b','b']];answers=[aa,bb];grade=v=>T.eq(v[0],aa)&&T.eq(v[1],bb);solution=b('在 '+x+' 及 '+z+' 代入兩條獨立條件並相減，得到 a = '+aa+'，b = '+bb+'。','Subtract the independent conditions at '+x+' and '+z+' to get a = '+aa+', b = '+bb+'.');}
    return {prompt,fields,answer:answers,solution,grade:v=>Array.isArray(v)&&v.length===fields.length&&grade(v),hint:sec<3?b('把商乘回除式，再比較每個次方的係數及餘式的次數。','Multiply the quotient back and compare every coefficient and the remainder degree.'):b('令整個一次除式等於零，再把該輸入代回原多項式。','Set the entire linear divisor equal to zero and substitute its zero into the original polynomial.')};
  }
  const store=root.S4PolyLabs||={};
  [[1,[long]],[2,[algebra(false),algebra(true)]],[3,[remainder]],[4,[factor,constraints]]].forEach(([n,modules])=>{store[n]={modules,practiceText:T.fmt,generate:(rng,level)=>practice(n,rng,level)};});
  if(typeof module!=='undefined'&&module.exports)module.exports={long,algebra,remainder,factor,constraints,practice};
})(globalThis);
