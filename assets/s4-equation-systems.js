(function(root){
  'use strict';
  const T=root.S4LineTools,{G,C,b,note,rev,row}=T;
  const n=x=>Number(x.toFixed(4)),clamp=(x,a,b)=>Math.min(b,Math.max(a,x)),unique=xs=>[...new Set(xs)].sort((a,b)=>a-b);
  function roots(a,b0,c){const d=b0*b0-4*a*c;if(a===0)return b0?[-c/b0]:[];return d<0?[]:d===0?[-b0/(2*a)]:[(-b0-Math.sqrt(d))/(2*a),(-b0+Math.sqrt(d))/(2*a)].sort((x,y)=>x-y);}
  const V=G.frame(218,140,17),start=()=>({m:2,k:2,c:-1,x:0,y:0,kind:'parabola',slot:'',pick:'',gx:0,gy:0,guesses:[]});
  const crossing=s=>roots(...(s.kind==='circle'?[1+s.m*s.m,2*s.m*s.k,s.k*s.k-25]:[1,-s.m,s.c-s.k])).map(x=>[x,s.m*x+s.k]);
  function systemView(s){
    const ys=crossing(s).map(p=>Math.abs(p[1]));
    return G.frame(218,140,Math.min(16,122/Math.max(8,...ys,Math.abs(s.k+2*s.m))));
  }
  const pair=xy=>'('+xy.map(n).join(', ')+')',line=s=>T.expression([s.m,s.k],['x','']),quadr=s=>s.kind==='circle'?'x² + y² = 25':'y = '+T.expression([1,s.c],['x²','']);
  function system(algebra){return {title:algebra?b('代入並重建坐標','Substitute and recover coordinates'):b('直線與曲線的交點','Intersect a line and a curve'),initial:start,
    move(s,k,pt){const [x,y]=systemView(s).world(pt).map(v=>Math.round(v*10)/10);
      if(k==='offset')return {...s,k:clamp(y,-6,6)};if(k==='slope')return {...s,m:clamp(n((y-s.k)/2),-3,3)};if(k==='guess')return {...s,gx:clamp(x,-10,10),gy:clamp(y,-35,35)};return s;},
    act(s,k,v){if(k==='insert')return {...s,slot:s.pick==='line'?'line':'wrong'};if(k==='add')return {...s,guesses:[...s.guesses,[s.gx,s.gy]]};if(k==='clear')return {...s,guesses:[]};
      if(['pick','kind'].includes(k))return {...s,[k]:v,slot:'',guesses:[]};return {...s,[k]:Number(v),guesses:k==='gx'||k==='gy'?s.guesses:[]};},
    render(s,u){const V=systemView(s),circle=s.kind==='circle',sol=crossing(s),coef=circle?[1+s.m*s.m,2*s.m*s.k,s.k*s.k-25]:[1,-s.m,s.c-s.k],d=coef[1]**2-4*coef[0]*coef[2];
      let plot=G.grid(V,-Math.ceil(218/V.scale),Math.ceil(218/V.scale),-Math.ceil(135/V.scale),Math.ceil(135/V.scale))+'<defs><clipPath id="systemPlot"><rect x="6" y="6" width="434" height="268"/></clipPath></defs><g clip-path="url(#systemPlot)">';
      if(circle)plot+='<circle cx="218" cy="140" r="'+(5*V.scale)+'" fill="none" stroke="'+C.teal+'" stroke-width="2.8"/>';
      else{const xy=[];for(let x=-9;x<=9;x+=.05)xy.push(V.point([x,x*x+s.c]).join(','));plot+='<polyline points="'+xy.join(' ')+'" fill="none" stroke="'+C.teal+'" stroke-width="2.8"/>';}
      plot+=G.line(V,[-16,-16*s.m+s.k],[16,16*s.m+s.k],C.blue,2.5)+G.mark(V,[0,s.k],'offset',C.blue,'k')+G.mark(V,[2,2*s.m+s.k],'slope',C.purple,'m');
      if(!algebra){for(const g of s.guesses)plot+=G.point(V,g,C.orange,4);plot+=G.mark(V,[s.gx,s.gy],'guess',C.orange,'P');}
      if(u.visible('pairs'))for(const g of sol)plot+=G.point(V,g,C.teal,6);plot+='</g>';
      let fig=u.math(T.fmt(quadr(s)+'　　 y = '+line(s)))+u.svg(plot,b('直線與曲線','Line and curve'),440,282,'group');
      if(algebra&&s.slot==='line')fig+=T.form(u,'substitution',circle?'x² + ('+line(s)+')² = 25':'x² + ('+s.c+') = '+line(s));
      if(algebra&&s.slot==='wrong')fig+=note(u,'先選出與 y 相等的整個式子。','Select the entire expression equal to y.');
      if(u.visible('reduced'))fig+=T.form(u,'reduced',T.expression(coef,['x²','x',''])+' = 0');
      if(u.visible('disc'))fig+=T.form(u,'disc','Δ = '+n(d));
      if(u.visible('pairs'))fig+=T.form(u,'pairs','(x, y) ≈ '+(sol.map(pair).join(', ')||'∅'));
      if(u.visible('check')&&!algebra){const left=sol.slice(),extra=[];for(const g of s.guesses){const i=left.findIndex(q=>Math.abs(q[0]-g[0])<=.16&&Math.abs(q[1]-g[1])<=.16);if(i<0)extra.push(g);else left.splice(i,1);}
        fig+=T.ev(u,'check','已配對 '+(sol.length-left.length)+'，遺漏 '+left.length+'，多出 '+extra.length+'（兩坐標容許 0.16）。','Matched '+(sol.length-left.length)+', missing '+left.length+', extra '+extra.length+' (coordinate tolerance 0.16).');}
      const controls=note(u,'移動直線，使它相交、相切或與曲線分離。','Move the line to cross, touch or miss the curve.')+u.select('kind',b('曲線','Curve'),s.kind,[['parabola',b('拋物線','Parabola')],['circle',b('圓','Circle')]])+u.range('m',['m','m'],s.m,-3,3,.1)+u.range('k',['k','k'],s.k,-6,6,.1)+(circle?'':u.range('c',['c','c'],s.c,-5,5,.1))+
        (algebra?row(u.button('pick',line(s),'line',s.pick==='line'),u.button('pick','x²','wrong',s.pick==='wrong'),u.button('insert',b('代入 y','Insert into y'))):u.range('gx',b('估計 x','Estimate x'),s.gx,-10,10,.1)+u.range('gy',b('估計 y','Estimate y'),s.gy,-35,35,.1)+row(u.button('add',b('記錄此點','Record point')),u.button('clear',b('清除記錄','Clear marks')),rev(u,'check','核對讀數','Check readings')))+row(rev(u,'reduced','消去 y','Eliminate y'),rev(u,'disc','判別式','Discriminant'),rev(u,'pairs','揭示交點','Reveal intersections'));
      return G.workspace(fig,controls);}};}
  const construct={
    ...system(false),title:b('在指定曲線上加畫直線','Construct a line on a supplied parabola'),
    initial:()=>({...start(),m:0,k:0,B:-2,D:-3}),
    render(s,u){const neededM=-s.B,neededK=s.c-s.D;
      const core=system(false).render({...s,kind:'parabola'},u);
      const goal=u.math(T.fmt(T.expression([1,s.B,s.D],['x²','x',''])+' = 0'))+
        note(u,'保留曲線 y = x² + c，拖動直線，使交點的橫坐標滿足指定方程。','Keep y = x² + c. Move the line so that its intersection abscissas solve the displayed equation.')+
        row(u.range('B',['B','B'],s.B,-5,5,1),u.range('D',['D','D'],s.D,-5,5,1),rev(u,'design','核對構造','Check constructed line'));
      const correct=Math.abs(s.m-neededM)<1e-8&&Math.abs(s.k-neededK)<1e-8;
      return goal+core+(u.visible('design')?T.ev(u,'design',correct?'直線使兩式相減後等於目標多項式。':'對照 x 項和常數項。所需直線 y = '+T.expression([neededM,neededK],['x',''])+'。',correct?'Subtracting the two graph expressions gives the target polynomial.':'Compare the linear and constant coefficients. The required line is y = '+T.expression([neededM,neededK],['x',''])+'.'):'');
    }
  };
  const modes=[['fraction',b('分式方程','Rational equation')],['quartic',b('代入 u = x²','Substitute u = x²')],['radical',b('根式方程','Radical equation')]];
  function reducible(s){const k=s.k,j=s.j;
    if(s.kind==='fraction'){const proposed=unique([k,j-k]);return {eq:'(x² − '+(k*k)+')/(x − '+k+') = '+j,trans:'(x − '+k+')(x + '+k+' − '+j+') = 0',domain:'x ≠ '+k,proposed,valid:proposed.filter(x=>x!==k),ok:x=>x!==k&&Math.abs((x*x-k*k)/(x-k)-j)<1e-8};}
    if(s.kind==='radical'){const proposed=roots(1,-1,-k);return {eq:'√(x + '+k+') = x',trans:'x² − x − '+k+' = 0',domain:'x ≥ 0, x + '+k+' ≥ 0',proposed,valid:proposed.filter(x=>x>=0),ok:x=>x>=0&&Math.abs(Math.sqrt(x+k)-x)<1e-8};}
    const us=unique([k,j]),proposed=unique(us.flatMap(v=>v<0?[]:[-Math.sqrt(v),Math.sqrt(v)]));return {eq:T.expression([1,-k-j,k*j],['x⁴','x²',''])+' = 0',trans:T.expression([1,-k-j,k*j],['u²','u',''])+' = 0',domain:'u = x² ≥ 0',us,proposed,valid:proposed,ok:x=>Math.abs((x*x-k)*(x*x-j))<1e-8};}
  const candidates={title:b('候選根及原式檢查','Candidate ledger and original-domain test'),initial:()=>({kind:'fraction',k:2,j:4,x:0}),
    act:(s,k,v)=>({...s,[k]:k==='kind'?v:Number(v)}),move:(s,k,pt)=>({...s,x:clamp(Math.round(V.world(pt)[0]*10)/10,-8,8)}),
    render(s,u){const model=reducible(s),digits=xs=>xs.map(n).join(', ')||'∅';let graph=G.line(V,[-9,0],[9,0],C.ink,1);
      for(let i=-8;i<=8;i+=2)graph+=G.label(V,[i,0],String(i),C.ink,13,[0,15]);
      if(u.visible('candidates'))for(const x of model.proposed)graph+=G.point(V,[x,0],C.purple,6);graph+=G.mark(V,[s.x,0],'x',C.orange,'x');
      let fig=u.math(T.fmt(model.eq))+u.svg(graph,b('實根探針','Real root probe'),440,170,'group');
      if(u.visible('transform'))fig+=T.form(u,'transform',model.trans+(model.us?'　u ∈ {'+digits(model.us)+'}':''));
      if(u.visible('domain'))fig+=T.form(u,'domain',model.domain);
      if(u.visible('candidates'))fig+=T.form(u,'candidates','x ≈ {'+digits(model.proposed)+'}');
      if(u.visible('probe'))fig+=T.ev(u,'probe','x = '+s.x+(model.ok(s.x)?' 滿足原式。':' 不滿足原式。'),'x = '+s.x+(model.ok(s.x)?' satisfies the original.':' fails the original.'));
      if(u.visible('solution'))fig+=T.form(u,'solution','x ≈ '+(model.valid.length?'{'+digits(model.valid)+'}':'∅'));
      return G.workspace(fig,note(u,'變換後的解，是否全部能代回原式？','Which candidate roots survive substitution into the original?')+u.select('kind',b('方程種類','Equation family'),s.kind,modes)+u.range('k',['k','k'],s.k,1,6,1)+(s.kind==='radical'?'':u.range('j',['j','j'],s.j,-4,8,1))+u.range('x',['x','x'],s.x,-8,8,.1)+row(rev(u,'domain','原式限制','Original domain'),rev(u,'transform','變換方程','Transform'),rev(u,'candidates','候選根','Candidates'),rev(u,'probe','測試探針','Test probe'),rev(u,'solution','可行根','Surviving roots')));}};
  const wireAreas=(L,x)=>[x*x/16,(L-x)**2/16];
  const wires={title:b('割線圍成兩個正方形','Cut a wire into two square frames'),initial:()=>({L:40,x:12,A:58}),act:(s,k,v)=>({...s,[k]:Number(v),...(k==='L'?{x:Math.min(s.x,Number(v))}:{})}),
    move:(s,k,p)=>({...s,x:clamp(Math.round((p[0]-20)/400*s.L*10)/10,0,s.L)}),
    render(s,u){const [a,b0]=wireAreas(s.L,s.x),target=roots(2,-2*s.L,s.L*s.L-16*s.A).filter(x=>x>0&&x<s.L),v=G.frame(20,40,400/s.L);
      let svg=G.line(v,[0,0],[s.x,0],C.teal,5)+G.line(v,[s.x,0],[s.L,0],C.blue,5)+G.mark(v,[s.x,0],'cut',C.orange,'x');
      const scale=9,show=(left,side,color)=>'<rect x="'+left+'" y="'+(180-side*scale)+'" width="'+(side*scale)+'" height="'+(side*scale)+'" fill="'+color+'" fill-opacity=".25" stroke="'+color+'" stroke-width="2"/>';
      svg+=show(35,s.x/4,C.teal)+show(240,(s.L-s.x)/4,C.blue);
      let fig=u.svg(svg,b('拖動剪口，比較兩個面積','Drag the cut and compare both areas'),440,194,'group')+u.math(T.fmt('x = '+s.x+' cm　 L − x = '+n(s.L-s.x)+' cm'));
      if(u.visible('areas'))fig+=T.form(u,'areas','A₁ + A₂ = '+n(a)+' + '+n(b0)+' = '+n(a+b0)+' cm²');
      if(u.visible('model'))fig+=T.form(u,'model','x² + ('+s.L+' − x)² = 16 × '+s.A+'　 0 < x < '+s.L);
      if(u.visible('roots'))fig+=T.form(u,'roots','x ≈ '+(target.map(n).join(', ')||'∅')+' cm');
      return G.workspace(fig,note(u,'兩個正方形都要有正邊長。移動剪口，找出同一面積和的另一種剪法。','Both squares require positive sides. Move the cut to find another way to achieve the same total area.')+u.range('L',b('線長','Wire length'),s.L,16,56,1)+u.range('x',b('第一段長','First piece'),s.x,0,s.L,.1)+u.range('A',b('目標總面積','Target total area'),s.A,5,160,.5)+row(rev(u,'areas','兩個面積','Both areas'),rev(u,'model','列式','Model'),rev(u,'roots','可行剪口','Feasible cuts')));}};
  const digit={title:b('交換數字的位置','Reverse a two-digit number'),initial:()=>({a:6,b:2,sum:8,diff:36}),act:(s,k,v)=>k==='swap'?{...s,a:s.b||s.a,b:s.b?s.a:s.b}:{...s,[k]:Number(v)},
    render(s,u){const ledger=[];for(let a=1;a<=9;a++)for(let b0=0;b0<=9;b0++)if(a+b0===s.sum&&9*(a-b0)===s.diff)ledger.push(10*a+b0);
      let fig=u.math(T.fmt((10*s.a+s.b)+'　⇄　'+String(s.b)+String(s.a)));
      if(u.visible('model'))fig+=T.form(u,'model','a + b = '+s.sum+'　9(a − b) = '+s.diff);
      if(u.visible('test'))fig+=T.form(u,'test','a + b = '+(s.a+s.b)+'　N − N′ = '+9*(s.a-s.b));
      if(u.visible('roots'))fig+=T.form(u,'roots','N ∈ '+(ledger.length?'{'+ledger.join(', ')+'}':'∅'));
      return G.workspace(fig,note(u,'十位為 1 至 9，個位為 0 至 9。哪些數符合和與差兩項條件？','The tens digit is 1–9 and the units digit is 0–9. Which numbers satisfy both clues?')+u.range('a',b('十位','Tens'),s.a,1,9,1)+u.range('b',b('個位','Units'),s.b,0,9,1)+u.range('sum',b('數字和','Digit sum'),s.sum,1,18,1)+u.range('diff',b('原數減倒序數','Number minus reverse'),s.diff,-72,81,9)+row(rev(u,'model','建立模型','Build model'),rev(u,'test','測試數字','Test digits'),rev(u,'roots','整數解','Integer solution')));}};
  const titles=[b('圖解聯立方程','Graphical simultaneous equations'),b('代數法解聯立方程','Algebraic simultaneous equations'),b('可化為二次方程的方程','Equations reducible to quadratics'),b('應用題','Practical problems')],paths=['9.1-graphical-systems','9.2-algebraic-systems','9.3-reducible-equations','9.4-practical-problems'];
  function practice(sec,r,l,variant=T.rnd(r,0,1)){
    const rand=(a,b)=>T.rnd(r,a,b),pick=xs=>T.pick(r,xs);let prompt,fields,answer,hint,work;
    const single=(z,e,val)=>{fields=[b(z,e)];answer=[val];};
    if(sec<=2){const left=rand(-4,1),right=l===2&&variant?left:left+rand(1,5),m=left+right,c=rand(-4,4),k=c-left*right,
      pts=unique([left,right]).map(x=>[x,m*x+k]),given='y = '+T.expression([1,c],['x²',''])+', y = '+T.expression([m,k],['x',''])+'. ';
      if(l===0){const x=pick([left,right,left-1]);prompt=b(given+'在 x = '+x+' 兩條曲線的高度差（前者減後者）是多少？',given+'Give the signed height difference (first minus second) at x = '+x+'.');single('高度差','Height difference',(x-left)*(x-right));}
      else if(l===2&&sec===2){prompt=b('y = x² + ('+c+') 與 y = '+m+'x + k 相切。求 k。','Find the intercept k for y = '+m+'x + k to touch y = x² + ('+c+').');single('截距','Intercept',c-m*m/4);}
      else {prompt=b(given+'按 x 由小至大，填寫每組解的兩個坐標。',given+'Give both coordinates of every solution in increasing x order.');fields=pts.flatMap((_,i)=>[b('x'+(i+1),'x'+(i+1)),b('y'+(i+1),'y'+(i+1))]);answer=pts.flat();}
      hint=b('在同一個 x 比較兩式，求出 x 後代回。','Compare at the same x, then substitute each x back.');work=b('消去 y，並在兩個原式核對坐標。','Eliminate y and verify each pair in both originals.');
    }else if(sec===3){const k=rand(1,5),j=variant?-rand(1,5):pick([k,rand(1,5)]),model=reducible({kind:l===0?'fraction':'quartic',k,j}),given=model.eq+'。 ';
      if(l===0){prompt=b(given+'哪個 x 不在原式定義域？',model.eq+'. Which x is excluded from the original domain?');single('排除值','Excluded x',k);}
      if(l===1){prompt=b(given+'實根有多少個？',model.eq+'. How many distinct real roots are there?');single('根數','Root count',model.valid.length);}
      if(l===2){const t=rand(1,7),N=t*t+t;prompt=b('√(x + '+N+') = x。平方後得到兩個候選值，先填無效根，再填有效根。','For √(x + '+N+') = x, squaring gives two candidates. Enter the rejected and accepted values respectively.');fields=[b('無效','Rejected'),b('有效','Accepted')];answer=[-t,t+1];}
      hint=b('保留原有的定義域，並把每個候選根代回。','Keep the original domain and substitute each candidate.');work=b('分母不能為零。實數平方及主平方根均非負。','Denominators cannot vanish. Real squares and principal square roots are nonnegative.');
    }else if(l===2&&variant){const a=rand(1,9),d=rand(0,9);prompt=b('兩位數的數字和為 '+(a+d)+'，原數減去倒序數為 '+9*(a-d)+'。求原數。','A two-digit number has digit sum '+(a+d)+' and exceeds its reversal by '+9*(a-d)+' (signed difference). Give the original.');single('兩位數','Original',10*a+d);hint=b('設兩個數字為 a、b。','Call the digits a and b.');work=b('原數與倒序數之差為 9(a−b)。','The signed difference is 9(a−b).');}
    else{const a=rand(1,5),d=rand(a+1,9),L=4*(a+d),A=a*a+d*d;
      if(l===0){prompt=b('長 '+L+' cm 的線剪下 '+4*a+' cm 圍成正方形，其餘圍第二個正方形。第二個面積多少 cm²？','From '+L+' cm of wire, '+4*a+' cm forms the first square. What is the second square’s area in cm²?');single('面積','Area',d*d);}
      else{prompt=b('長 '+L+' cm 的線剪成兩段圍成兩個正方形，其總面積 '+A+' cm²。按升序寫出兩段的長度。','Two squares use all '+L+' cm of wire. Their total area is '+A+' cm². Give both piece lengths in ascending order.');fields=[b('較短','Shorter'),b('較長','Longer')];answer=[4*a,4*d];}
      hint=b('每個正方形的邊長是該段線長的四分之一。','Each side is a quarter of that piece’s length.');work=b('兩段長度的總和等於原線長，而面積相加。','The two perimeters sum to the wire length and the two areas add.');}
    return {prompt,fields,answer:answer.map(String),hint,solution:b(work[0]+' 答案 '+answer.join(', ')+'。',work[1]+' Answer '+answer.join(', ')+'.'),grade:v=>v.length===answer.length&&v.every((x,i)=>T.q(x)&&Math.abs(T.val(x)-answer[i])<1e-8)};
  }
  const modules=[[system(false),construct],[system(true)],[candidates],[wires,digit]];
  const sections=titles.map((title,i)=>({number:i+1,path:paths[i],title,modules:modules[i],practiceText:T.fmt,generate:(r,l)=>practice(i+1,r,l)}));
  (root.FormLabs||={}).s4||={};root.FormLabs.s4[9]={sections,chapterMock:(r=Math.random)=>[[1,0],[2,1],[3,1],[4,2],[2,2],[3,2]].map(([i,l])=>({source:'upper',info:{section:'9.'+i,topic:titles[i-1]},q:practice(i,r,l)}))};
  if(typeof module!=='undefined')module.exports={roots,crossing,reducible,wireAreas,practice};
})(globalThis);
