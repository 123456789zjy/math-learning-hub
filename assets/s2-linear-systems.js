(function(root){
  const G=root.S1Planar,C=G.colors;
  const val=x=>G.number(G.round(x,4));
  const t=(u,a,b)=>'<p>'+u.t(a,b)+'</p>';
  const rev=(u,k,a,b)=>u.reveal(k,[a,b],['收起'+a,'Hide '+b]);
  const fmtTerm=(coef,variable)=>coef===0?'':(coef<0?'−':'')+(Math.abs(coef)===1?'':Math.abs(coef))+variable;
  function lhs(a,b){const x=fmtTerm(a,'x'),y=fmtTerm(b,'y');return x&&y?x+(b<0?' − ':' + ')+fmtTerm(Math.abs(b),'y'):x||y||'0';}
  const row=(a,b,c)=>lhs(a,b)+' = '+val(c);
  const residual=([a,b,c],x,y)=>a*x+b*y-c;
  function solution(l,r){const [a,b,c]=l,[d,e,f]=r,D=a*e-b*d;
    if(!D)return {kind:a*f===c*d&&b*f===e*c?'all':'none'};
    return {kind:'one',x:(c*e-b*f)/D,y:(a*f-c*d)/D};
  }
  function clipped([a,b,c],k){
    const pts=[];
    function push(x,y){if(Math.max(Math.abs(x),Math.abs(y))<=k+1e-9&&!pts.some(p=>Math.hypot(x-p[0],y-p[1])<1e-8))pts.push([x,y]);}
    for(const s of [-k,k]){if(b)push(s,(c-a*s)/b);if(a)push((c-b*s)/a,s);}
    return pts;
  }
  const frame=k=>G.frame(320,175,137/k);
  function grid(u,rows,s,shown,mark,sol){
    const k=s.zoom||6,v=frame(k);let body='';
    for(let i=-k;i<=k;i++){for(const [p,q] of [[[-k,i],[k,i]],[[i,-k],[i,k]]])body+=G.line(v,p,q,i===0?C.ink:C.grid,i===0?2:1);if(i&&!(i%(k>8?4:2)))body+=G.label(v,[i,0],i,C.muted,12,[0,12])+G.label(v,[0,i],i,C.muted,12,[-13,0]);}
    body+=G.label(v,[k,0],'x',C.ink,16,[13,0])+G.label(v,[0,k],'y',C.ink,16,[0,-14]);
    rows.forEach((r,i)=>{if(!shown[i])return;const pts=clipped(r,k);if(pts.length===2)body+=G.line(v,...pts,i?C.orange:C.teal,3,i?'7 3':'');});
    for(const p of s.pins||[])body+=G.point(v,p,Math.abs(residual(rows[0],...p))<1e-6?C.teal:C.purple,4);
    if(sol?.kind==='one'&&Math.max(Math.abs(sol.x),Math.abs(sol.y))<=k)body+=G.point(v,[sol.x,sol.y],C.orange,6);
    if(mark)body+=G.mark(v,[s.x,s.y],'point',C.blue,u.t('移動有序對','Move ordered pair'));
    return u.svg(body,['直角坐標平面','Cartesian plane'],640,350,'group');
  }
  const range=(u,key,s,title,lo,hi,step=1)=>u.range(key,title,s[key],lo,hi,step);
  const rowsOf=s=>[[s.a,s.b,s.c],[s.d,s.e,s.f]];
  const clamp=(v,k)=>Math.max(-k,Math.min(k,Math.round(v*2)/2));
  function drag(s,key,pt){if(key!=='point')return;const k=s.zoom||6,[x,y]=frame(k).world(pt);return {...s,x:clamp(x,k),y:clamp(y,k)};}
  const single={
    title:['一個條件，哪些點符合？','Which points meet one condition?'],
    initial:()=>({a:1,b:2,c:4,x:0,y:0,pins:[]}),move:drag,
    act(s,k,v){
      if(k==='pin')return {...s,pins:[...s.pins.filter(p=>p[0]!==s.x||p[1]!==s.y),[s.x,s.y]].slice(-8)};
      if(['a','b','c'].includes(k)){const a={...s,[k]:Number(v)};return a.a||a.b?{...a,invalid:false}:{...s,invalid:true};}
      return {...s,[k]:Number(v),invalid:false};
    },
    render(s,u){const line=rowsOf(s)[0],delta=residual(line,s.x,s.y);
      return G.workspace(grid(u,[line],s,[u.visible('line')],true)+u.math(row(...line)),
        t(u,'拖動點並記下猜想。哪些有序對能同時令兩側相等？','Move and pin candidate points. Which ordered pairs make the two sides equal?')+
        range(u,'a',s,['x 的係數','Coefficient of x'],-3,3)+range(u,'b',s,['y 的係數','Coefficient of y'],-3,3)+range(u,'c',s,['右側常數','Right constant'],-6,6)+
        u.math('P = ('+val(s.x)+', '+val(s.y)+')')+u.button('pin',['標記此點','Pin point'])+rev(u,'test','代入驗證','Test point')+rev(u,'line','全部解的直線','Solution line')+
        (s.invalid?t(u,'兩個係數不可同時為零。','At least one coefficient must be nonzero.'):'')+
        (u.visible('test')?u.math(val(s.a*s.x+s.b*s.y)+' − ('+val(s.c)+') = '+val(delta))+t(u,delta===0?'此點符合方程。':'此點未符合方程。',delta===0?'This point satisfies the equation.':'This point fails the equation.'):''));
    }
  };
  const graph={
    title:['兩線的共同解','Common points of two lines'],
    initial:()=>({a:1,b:1,c:2,d:-1,e:1,f:0,x:0,y:0,zoom:6}),move:drag,
    act(s,k,v){if(k==='case'){const pair={cross:[-1,1,0],parallel:[1,1,4],same:[2,2,4],far:[2,1,14]}[v];return {...s,d:pair[0],e:pair[1],f:pair[2]};}
      if(k==='zoom')return {...s,zoom:Number(v),x:clamp(s.x,Number(v)),y:clamp(s.y,Number(v))};
      if(['d','e'].includes(k)&&Number(v)===0&&s[k==='d'?'e':'d']===0)return s;
      return {...s,[k]:Number(v)};},
    render(s,u){const rows=rowsOf(s),ans=solution(...rows),open=u.visible('intersection');
      const message=ans.kind==='one'?u.math('('+exact(ans.x)+', '+exact(ans.y)+')')+(Math.max(Math.abs(ans.x),Math.abs(ans.y))>s.zoom?t(u,'交點在目前視窗之外。','The intersection lies outside this window.'):''):
        ans.kind==='all'?t(u,'兩直線重合，每個線上點都是共同解。','Coincident lines share every point on the line.'):t(u,'兩條不同平行線沒有共同解。','Distinct parallel lines have no common point.');
      return G.workspace(grid(u,rows,s,[true,true],true,open?ans:null)+u.math('Ⅰ　'+row(...rows[0])+'　　 Ⅱ　'+row(...rows[1])),
        t(u,'移動藍點估計交點，或改變第二條虛線。哪一種情況下兩式都成立？','Place the point at your estimated intersection or change the dashed line. When do both equations hold?')+
        ['cross','parallel','same','far'].map((k,i)=>u.button('case',[['相交','平行','重合','視窗外交點'][i],['Intersecting','Parallel','Coincident','Distant crossing'][i]],k)).join('')+
        range(u,'d',s,['Ⅱ：x 係數','II: x coefficient'],-4,4)+range(u,'e',s,['Ⅱ：y 係數','II: y coefficient'],-4,4)+range(u,'f',s,['Ⅱ：常數','II: constant'],-15,15)+
        u.select('zoom',['顯示範圍','Axis extent'],s.zoom,[[6,'±6'],[12,'±12'],[18,'±18']])+rev(u,'test','檢查所選點','Test selected point')+
        (u.visible('test')?u.math('P = ('+val(s.x)+', '+val(s.y)+')　Ⅰ: '+val(residual(rows[0],s.x,s.y))+'　Ⅱ: '+val(residual(rows[1],s.x,s.y)))+t(u,'兩個左側減右側的差須同為零。','Both left-minus-right differences must be zero.'):'')+rev(u,'intersection','精確共同解','Exact common solution')+(open?message:''));
    }
  };
  function exact(x){if(Number.isInteger(x))return n(x);for(let d=2;d<=100;d++)if(Math.abs(x*d-Math.round(x*d))<1e-9)return M.fraction(n(Math.round(x*d)),d);return val(x);}
  const n=G.number,M=root.MathRenderer;
  const algebra={
    title:['消去或代入一個未知數','Eliminate or substitute an unknown'],
    initial:()=>({a:1,b:2,c:7,d:2,e:1,f:8,m:1,n:1,sign:-1,method:'eliminate',variable:'x',done:false}),
    act(s,k,v){
      if(k==='preset'){const r={normal:[2,1,8],fraction:[3,1,4],same:[2,4,14],none:[2,4,13]}[v];return {...s,d:r[0],e:r[1],f:r[2],done:false};}
      if(k==='apply')return {...s,done:true};
      if(['method','variable'].includes(k))return {...s,[k]:v,done:false};
      if(['m','n'].includes(k)&&Number(v)===0)return s;
      return {...s,[k]:Number(v),done:false};
    },
    render(s,u){const [I,II]=rowsOf(s),S=solution(I,II),elim=s.method==='eliminate';
      const j=s.variable==='x'?0:1,j2=1-j,J=['x','y'],p=I.map((v,i)=>v*s.m+s.sign*s.n*II[i]);
      const out=elim?p:[0,0,II[2]*I[j]-II[j]*I[2]];
      if(!elim)out[j2]=II[j2]*I[j]-II[j]*I[j2];
      let worked='';
      if(s.done){
        if(!elim){worked+=u.math(J[j]+' = '+M.fraction(I[2]+' − '+fmtTerm(I[j2],J[j2]),I[j]))+
          u.math(II[j]+' × '+M.fraction(I[2]+' − '+fmtTerm(I[j2],J[j2]),I[j])+' + '+fmtTerm(II[j2],J[j2])+' = '+II[2]);}
        else worked+=u.math('('+n(s.m)+')Ⅰ '+(s.sign===1?'+':'−')+' ('+n(s.n)+')Ⅱ');
        worked+=u.math(row(...out));
        if(out[0]&&out[1])worked+=t(u,'兩個未知數仍存在。改變倍數或加減。','Both unknowns remain. Change the multipliers or operation.');
        else if(u.visible('back'))worked+=S.kind==='one'?u.math((out[0]?'x':'y')+' = '+exact(out[2]/(out[0]||out[1])))+u.math((out[0]?'y':'x')+' = '+(out[0]?M.fraction(n(I[2])+' − ('+I[0]+') × ('+exact(S.x)+')',I[1]):M.fraction(n(I[2])+' − ('+I[1]+') × ('+exact(S.y)+')',I[0]))+' = '+exact(out[0]?S.y:S.x))+u.math('Ⅰ: '+val(I[0]*S.x+I[1]*S.y)+' = '+I[2]+'　Ⅱ: '+val(II[0]*S.x+II[1]*S.y)+' = '+II[2]):t(u,S.kind==='all'?'0 = 0：兩式等價，無限多解。':'出現矛盾，沒有解。',S.kind==='all'?'0 = 0: the two equations are equivalent; infinitely many solutions.':'A contradiction gives no solution.');
      }
      return G.workspace(u.math('Ⅰ　'+row(...I))+u.math('Ⅱ　'+row(...II))+worked,
        ['normal','fraction','same','none'].map((k,i)=>u.button('preset',[['例一','分數解','相依例','矛盾例'][i],['Example 1','Fractional case','Dependent case','Inconsistent case'][i]],k)).join('')+
        u.select('method',['方法','Method'],s.method,[['eliminate',['消元','Elimination']],['sub',['代入','Substitution']]])+
        (elim?range(u,'m',s,['Ⅰ 乘數（非零）','Multiplier I (nonzero)'],-4,4)+range(u,'n',s,['Ⅱ 乘數（非零）','Multiplier II (nonzero)'],-4,4)+u.select('sign',['運算','Combine'],s.sign,[[1,'+'],[-1,'−']]):u.select('variable',['先求出','Isolate first'],s.variable,[['x','x'],['y','y']]))+
        u.button('apply',['寫下我的下一步','Apply my step'])+(s.done&&(!out[0]||!out[1])?rev(u,'back','回代及檢查','Back-substitute and verify'):''));
    }
  };
  const purchases={
    title:['同時滿足數量與價錢','Meet count and cost together'],
    initial:()=>({N:12,p:3,q:5,target:52,x:4}),
    act(s,k,v){
      const next={...s,[k]:Number(v)};next.x=Math.min(next.x,next.N);return next;
    },
    move(s,key,pt){if(key==='share')return this.act(s,'x',Math.max(0,Math.min(s.N,Math.round((pt[0]-65)/510*s.N))));},
    render(s,u){const y=s.N-s.x,spend=s.x*s.p+y*s.q;
      const pos=65+510*s.x/s.N,view=G.frame(0,0,1);
      const image=G.line(view,[65,-92],[575,-92],C.grid,20)+G.line(view,[65,-92],[pos,-92],C.teal,20)+G.line(view,[pos,-92],[575,-92],C.blue,20)+G.mark(view,[pos,-92],'share',C.orange,u.t('分配兩種票','Allocate ticket types')).replace('data-step="1"','data-step="'+510/s.N+'"')+
        G.label(view,[150,-140],'A: '+s.x,C.teal,24)+G.label(view,[470,-140],'B: '+y,C.blue,24);
      const exactX=(s.target-s.N*s.q)/(s.p-s.q);const possible=s.p===s.q?s.target===s.p*s.N:Number.isInteger(exactX)&&exactX>=0&&exactX<=s.N;
      const verdict=possible?(s.p===s.q?u.t('每個符合總數的分配皆成立。','Every allocation with the specified total works.'):'A = '+exactX+' · B = '+(s.N-exactX)):u.t('沒有符合兩個條件的非負整數票數。','No nonnegative whole-ticket allocation satisfies both constraints.');
      return G.workspace(u.svg(image,this.title,640,190,'group')+u.math('A: $'+s.p+'　　 B: $'+s.q+'　　 '+u.t('目標','Target')+' $'+s.target),
        t(u,'拖動分界，把票分成兩類，保持總票數。哪種分配剛好符合收入？','Drag the divider to redistribute tickets at fixed total. Which allocation exactly matches revenue?')+
        range(u,'N',s,['總票數','Total tickets'],2,20)+range(u,'p',s,['A 單價','Unit price A'],1,10)+range(u,'q',s,['B 單價','Unit price B'],1,10)+range(u,'target',s,['收入目標','Target revenue'],2,120)+
        rev(u,'count','數量式','Count equation')+(u.visible('count')?u.math('x + y = '+s.N):'')+rev(u,'cost','收入式與試算','Revenue equation and trial')+
        (u.visible('cost')?u.math(row(s.p,s.q,s.target))+u.math('$'+spend+' − $'+s.target+' = '+n(spend-s.target)):'')+rev(u,'solve','可行分配','Feasible allocation')+(u.visible('solve')?t(u,verdict,verdict):''));
    }
  };
  function question(index,rng,level){const rand=(lo,hi)=>G.integer(rng,lo,hi);
    const a=rand(1,4),b=rand(1,5),x=rand(-4,5),y=rand(-4,5),c=a*x+b*y;
    let answer,prompt,solutionText,hint,figure,kind;
    const textPair=(zh,en)=>[zh,en];
    if(index===0){
      kind=['evaluate','missing-y','intercept'][level];const j=rand(0,1);
      if(level===0){answer=c;prompt=textPair('當 x = '+x+'、y = '+y+'，求 '+lhs(a,b)+'。','For x = '+x+', y = '+y+', evaluate '+lhs(a,b)+'.');}
      else if(level===1){answer=y;prompt=textPair(row(a,b,c)+'，x = '+x+'。求 y。',row(a,b,c)+' with x = '+x+'. Find y.');}
      else{answer=j?x:y;const intercept=j?a*x:b*y;prompt=textPair(row(a,b,intercept)+'。求與 '+(j?'x':'y')+' 軸交點的'+(j?'橫':'縱')+'坐標。',row(a,b,intercept)+'. Find the '+(j?'x':'y')+'-coordinate of the '+(j?'x':'y')+'-intercept.');}
      hint=textPair('代入已知坐標；軸上點有一個坐標是零。','Substitute the given coordinate. On an axis the other coordinate is zero.');
      solutionText=level===0?row(a,b,c)+' at ('+x+', '+y+')':level===1?'y = ('+c+' − ('+(a*x)+')) ÷ '+b+' = '+y:(j?'x':'y')+' = '+answer;
    }else if(index===1||index===2){
      const line=[a,b,c],other=[a+1,b,c+x],j=rand(0,1);
      const kindCase=level===2&&rng()<.5?rand(1,2):0;
      if(kindCase){other.splice(0,3,2*a,2*b,2*c+(kindCase===1?0:1));}
      figure=u=>(index===1?grid(u,[line,other],{zoom:8},[true,true],false):'')+u.math('Ⅰ　'+row(...line)+'　　 Ⅱ　'+row(...other));
      if(kindCase){
        kind='classify';const options=[textPair('唯一解','One'),textPair('無限多解','Infinitely many'),textPair('無解','None')];
        return {kind,figure,options,prompt:textPair('判斷共同解的數目。','Classify the number of common solutions.'),answer:options[kindCase][1],
          hint:textPair('比較整條方程的倍數。','Compare the entire scaled equation.'),solution:kindCase===1?textPair('Ⅱ 正好等於 2 × Ⅰ。','II equals twice I.'):textPair('相同比例的左側，右側卻相差 1。','After scaling, the left sides match but the right sides differ by one.')};
      }
      kind=index===1?'graph':'algebra';answer=j?x:y;
      prompt=textPair('求共同解的 '+(j?'x':'y')+' 坐標。','Find the '+(j?'x':'y')+'-coordinate of the common solution.');
      hint=textPair('同一點須同時滿足兩條方程。比對相同的 y 係數。','A joint solution satisfies both equations. Compare their equal y-coefficients.');
      solutionText='Ⅱ − Ⅰ ⇒ x = '+x+' ; y = '+y;
    }else{
      const A=rand(1,9),B=rand(1,9),p=rand(2,5),q=p+rand(1,4),total=A+B,cost=p*A+q*B;
      if(level<2){kind='purchase';answer=level===0?cost:A;prompt=level===0?textPair(A+' 張 $'+p+' 及 '+B+' 張 $'+q+' 的票，求總收入。',A+' tickets at $'+p+' and '+B+' at $'+q+'. Find revenue.'):textPair('共 '+total+' 張票，票價 $'+p+' 或 $'+q+'，收入 $'+cost+'。平票有幾張？','There are '+total+' tickets at $'+p+' or $'+q+' for $'+cost+'. How many cheaper tickets?');solutionText=A+' × '+p+' + '+B+' × '+q+' = '+cost;}
      else{kind='age';const younger=A+4,diff=B+2;answer=younger;prompt=textPair('兩人相差 '+diff+' 歲，3 年後歲數和為 '+(2*younger+diff+6)+'。年幼者現年多少歲？','Two ages differ by '+diff+'. In three years their sum will be '+(2*younger+diff+6)+'. How old is the younger person now?');solutionText='2x + '+diff+' + 6 = '+(2*younger+diff+6)+' ⇒ x = '+younger;}
      hint=textPair('先分清兩個量，再將總量和第二個條件各寫成一式。','Name both quantities; use the total and the second constraint separately.');
    }
    return {kind,prompt,answer,figure,hint,solution:[solutionText,solutionText],grade:v=>G.gradeNumber(v,answer)};
  }
  const sections=[
    ['9.1-linear-equations',['二元一次方程','Linear Equations in Two Unknowns'],single],
    ['9.2-graphical-method',['圖解聯立方程','Graphical Method'],graph],
    ['9.3-algebraic-methods',['代數法解聯立方程','Algebraic Methods'],algebra],
    ['9.4-applications',['聯立方程的應用','Applications'],purchases]
  ].map(([path,title,mod],i)=>({path,title,modules:[mod],generate:(r,l)=>question(i,r,l)}));
  const chapter={sections,models:{solution,clipped,residual}};
  root.FormLabs ||= {};root.FormLabs.s2 ||= {};root.FormLabs.s2[9]=chapter;
  if(typeof module!=='undefined'&&module.exports)module.exports=chapter;
})(globalThis);
