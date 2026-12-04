(function(root){
  'use strict';
  const T=root.S4LineTools,{G,C,b,row,rev,note}=T;
  const relations=['>','≥','<','≤'];
  const sign=v=>v>0?'+':v<0?'−':'0';
  const holds=(n,op)=>({'>':n>0,'≥':n>=0,'<':n<0,'≤':n<=0}[op]);
  const unique=xs=>[...new Set(xs)].sort((a,b)=>a-b);
  const num=n=>Number(n.toFixed(3)).toString().replace('-','−');
  const factor=p=>p===0?'x':p<0?'(x + '+num(-p)+')':'(x − '+num(p)+')';
  function intervals(roots,predicate){
    const points=[-Infinity,...unique(roots),Infinity],runs=[];
    function add(lo,hi,closedLeft,closedRight,ok){
      if(!ok)return;
      const last=runs.at(-1);
      if(last&&last.hi===lo&&(last.rc||closedLeft)){last.hi=hi;last.rc=closedRight;}
      else runs.push({lo,hi,lc:closedLeft,rc:closedRight});
    }
    for(let i=1;i<points.length;i++){
      const l=points[i-1],r=points[i],sample=!Number.isFinite(l)?Number.isFinite(r)?r-1:0:!Number.isFinite(r)?l+1:(r+l)/2;
      add(l,r,false,false,predicate(sample));
      if(Number.isFinite(r))add(r,r,true,true,predicate(r));
    }
    return runs;
  }
  function label(runs,format=num){
    return runs.map(({lo,hi,lc,rc})=>lo===-Infinity&&hi===Infinity?'ℝ':lo===hi?'{'+format(lo)+'}':
      (lc?'[':'(')+(lo===-Infinity?'−∞':format(lo))+', '+(hi===Infinity?'∞':format(hi))+(rc?']':')')).join(' ∪ ')||'∅';
  }
  const fixedView=G.frame(240,120,24);
  function strip(u,segs,marks,title,view=fixedView){
    let svg='';
    const xmin=view.world([15,120])[0],xmax=view.world([465,120])[0];
    segs.forEach(({y,text,values})=>{
      svg+=G.line(view,[xmin,y],[xmax,y],C.muted,1)+G.label(view,[xmin,y],text,C.ink,12,[3,-10],'start');
      for(const s of values){
        const l=Math.max(xmin,s.lo),r=Math.min(xmax,s.hi);if(l>r)continue;
        svg+=G.line(view,[l,y],[r,y],C.teal,4);
        for(const [p,c] of [[s.lo,s.lc],[s.hi,s.rc]])if(Number.isFinite(p)&&p>=xmin&&p<=xmax){const [cx,cy]=view.point([p,y]);svg+='<circle cx="'+cx+'" cy="'+cy+'" r="4" stroke="'+C.teal+'" stroke-width="2" fill="'+(c?C.teal:C.paper)+'"/>';}
      }
    });
    for(let i=Math.ceil(xmin);i<=xmax;i++){svg+=G.line(view,[i,-.13],[i,.13],C.ink,1);if(i%2===0)svg+=G.label(view,[i,0],String(i),C.ink,13,[0,19]);}
    for(const m of marks)svg+=G.mark(view,[m.x,m.y],m.id,m.color,m.name,6)+G.label(view,[m.x,m.y],m.name,m.color,14,[0,-10]);
    return u.svg(svg,title,480,175,'group');
  }
  const initial=()=>({a:-2,p:-1,q:3,x:0,op:'≥',pred:'',mode:'factor'});
  const roots=s=>s.mode==='factor'?unique([s.p,s.q]):[];
  const value=(s,x)=>s.a*(s.mode==='factor'?(x-s.p)*(x-s.q):(x-s.p)**2+s.q);
  const solution=s=>intervals(roots(s),x=>holds(value(s,x),s.op));
  const clamp=(n,min,max)=>Math.max(min,Math.min(max,n));
  function signBoard(positiveSquare){return {title:positiveSquare?b('沒有實根的二次式','Quadratics without real roots'):b('移動零點，建立符號表','Move zeros and build a sign chart'),
    initial:()=>positiveSquare?{...initial(),mode:'square',a:1,p:0,q:1,op:'>'}:initial(),
    act:(s,k,v)=>({...s,[k]:['op','pred'].includes(k)?v:Number(v),...(k==='pred'?{}:{pred:''})}),
    move(s,k,pt){if(!['p','q','x'].includes(k))return s;const x=Math.round(fixedView.world(pt)[0]*2)/2;return {...s,[k]:clamp(x,k==='x'?-8:-5,k==='x'?8:5),pred:''};},
    render(s,u){
      const f=s.mode==='factor',z=roots(s),vals=solution(s);
      const expr=num(s.a)+(f?factor(s.p)+factor(s.q):'['+factor(s.p)+'² + '+num(s.q)+']');
      const segs=[{y:0,text:'x',values:[]}],marks=[{id:'x',x:s.x,y:0,color:C.orange,name:'x'}];
      if(f)marks.push({id:'p',x:s.p,y:2,color:C.blue,name:'p'},{id:'q',x:s.q,y:3.25,color:C.purple,name:'q'});
      if(u.visible('set'))segs.push({y:1.1,text:u.t('解集','Solution'),values:vals});
      let diagram=u.math(T.fmt(expr+' '+s.op+' 0'))+strip(u,segs,marks,b('符號及解集數線','Sign and solution number line'));
      if(s.pred)diagram+=T.ev(u,'prediction',s.pred===sign(value(s,s.x))?'此處的乘積符號正確。':'再看每個因子的符號，部分因子可能為零。',s.pred===sign(value(s,s.x))?'Your product sign agrees here.':'Check each factor, including a possible zero.');
      if(u.visible('factors')||u.visible('product')){
        const points=z.length?[-Infinity,...z,Infinity]:[-Infinity,Infinity],cells=[];
        for(let i=1;i<points.length;i++){
          const l=points[i-1],r=points[i],probe=l===-Infinity?r===Infinity?s.p:r-1:r===Infinity?l+1:(l+r)/2;
          cells.push([l===-Infinity&&r===Infinity?'ℝ':l===-Infinity?'x < '+num(r):r===Infinity?'x > '+num(l):num(l)+' < x < '+num(r),probe]);
          if(Number.isFinite(r))cells.push(['x = '+num(r),r]);
        }
        const tr=(title,fn)=>'<tr><th>'+title+'</th>'+cells.map(c=>'<td>'+sign(fn(c[1]))+'</td>').join('')+'</tr>';
        diagram+='<div style="overflow-x:auto"><table style="text-align:center;width:100%"><thead><tr><th>x</th>'+cells.map(c=>'<th>'+u.escape(c[0])+'</th>').join('')+'</tr></thead><tbody>'+
          (u.visible('factors')?tr('a',()=>s.a)+(f?tr('x − p',x=>x-s.p)+tr('x − q',x=>x-s.q):tr('(x − p)² + q',x=>(x-s.p)**2+s.q)):'')+
          (u.visible('product')?tr('F(x)',x=>value(s,x)):'')+'</tbody></table></div>';
      }
      if(!f&&u.visible('factors'))diagram+=T.form(u,'discriminant','Δ = −4a²q = '+num(-4*s.a*s.a*s.q)+'　F('+num(s.p)+') = '+num(value(s,s.p)));
      if(u.visible('product'))diagram+=T.form(u,'product','F('+num(s.x)+') = '+num(value(s,s.x)));
      if(u.visible('set'))diagram+=T.form(u,'set','x ∈ '+label(vals));
      const controls=note(u,'預測探針位置的符號，然後移動它，找出符號改變的條件。','Predict the sign at the probe, then move it and find when the sign changes.')+
        row(u.select('a',b('首項係數','Leading coefficient'),s.a,[-3,-2,-1,1,2,3].map(a=>[String(a),String(a)])),u.select('op',b('關係','Relation'),s.op,relations.map(op=>[op,op])))+
        u.range('p',['p','p'],s.p,-5,5,.5)+u.range('q',['q','q'],s.q,f?-5:.5,5,.5)+u.range('x',['x','x'],s.x,-8,8,.5)+
        row(...['+','0','−'].map(v=>u.button('pred',v,v,s.pred===v)))+
        row(rev(u,'factors','各因子的符號','Factor signs'),rev(u,'product','乘積符號','Product signs'),rev(u,'set','解集與端點','Solution and endpoints'))+
        '<a href="../../chapter-14/14.1-quadratic-sign/">'+u.escape(u.t('14.1 圖像驗證','14.1 Graphical check'))+'</a>';
      return G.workspace(diagram,controls);
    }};}
  const frameStart=()=>({L:18,W:10,A:72,x:1,op:'≥'});
  function panel(s){
    const d=Math.sqrt((s.L-s.W)**2+4*s.A),low=(s.L+s.W-d)/4,high=(s.L+s.W+d)/4,limit=Math.min(s.L,s.W)/2;
    const meets=x=>{if(x===low||x===high)return holds(0,s.op);return holds((s.L-2*x)*(s.W-2*x)-s.A,s.op);},physical=x=>x>=0&&x<limit;
    return {low,high,limit,meets,physical,algebra:intervals([low,high],meets),domain:intervals([0,limit],physical),overlap:intervals([low,high,0,limit],x=>meets(x)&&physical(x))};
  }
  function exactEnd(s,n){
    const m=panel(s);if(n!==m.low&&n!==m.high)return num(n);
    const disc=(s.L-s.W)**2+4*s.A, d=Math.sqrt(disc);
    if(Number.isInteger(d))return num(n);
    let outside=1,inside=disc;for(let i=2;i*i<=inside;i++)while(inside%(i*i)===0){outside*=i;inside/=i*i;}
    const gcd=(a,b)=>b?gcd(b,a%b):a;const k=gcd(gcd(s.L+s.W,outside),4),base=(s.L+s.W)/k,r=outside/k,den=4/k;
    const term=(r===1?'':r)+'√'+inside,expr=base+(n===m.low?' − ':' + ')+term;
    return den===1?expr:'('+expr+')/'+den;
  }
  const panelBoard={title:b('邊框與可行範圍','Border and feasible values'),initial:frameStart,
    act(s,k,v){return {...s,[k]:k==='op'?v:Number(v)};},
    move(s,k,p){return {...s,x:clamp(Math.round((p[0]-40)/13*10)/10,0,12)};},
    render(s,u){const m=panel(s),sc=13,left=40,top=19,w=s.L*sc,h=s.W*sc,margin=s.x*sc,valid=m.physical(s.x);
      const rect=(x,y,w,h,color)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+color+'" stroke="'+C.ink+'" stroke-width="2"/>';
      let svg=rect(left,top,w,h,'#c9dce8');
      if(valid)svg+=rect(left+margin,top+margin,w-2*margin,h-2*margin,'#e8f6ee');
      svg+=G.mark(G.frame(left,top+h/2,sc),[s.x,0],'border',C.orange,'x',7);
      let fig=u.svg(svg,b('拖動框邊調整厚度','Drag the border thickness'),350,205,'group')+u.math(T.fmt('L = '+s.L+'　W = '+s.W+'　x = '+num(s.x)));
      fig+=valid?u.math(T.fmt(num(s.L-2*s.x)+' × '+num(s.W-2*s.x))):note(u,'這個厚度沒有正長、正闊的內框。','This thickness leaves no opening of positive length and width.');
      const rows=[];if(u.visible('algebra'))rows.push(['algebra',b('代數解','Algebra'),m.algebra]);if(u.visible('domain'))rows.push(['domain',b('尺寸可行','Physical'),m.domain]);if(u.visible('overlap'))rows.push(['overlap',b('交集','Intersection'),m.overlap]);
      if(rows.length){const vmax=Math.ceil(Math.max(m.high+2,14)),view=G.frame(45,120,405/vmax);
        fig+=strip(u,rows.map(([k,t,r],i)=>({y:(90-28*i)/(405/vmax),text:u.t(...t),values:r})),[],b('同尺度的解集比較','Solution sets on one scale'),view);
        for(const [k,t,r] of rows)fig+=T.ev(u,k,t[0]+'　'+label(r,n=>exactEnd(s,n)),t[1]+'　'+label(r,n=>exactEnd(s,n)));}
      const controls=note(u,'邊框可以為零，內框的長和闊必須為正。面積何時達到目標？','Zero border is allowed; both opening dimensions must be positive. When does the area meet the target?')+
        u.range('L',b('外長','Outer length'),s.L,8,22,1)+u.range('W',b('外闊','Outer width'),s.W,5,13,1)+u.range('x',b('框厚','Border thickness'),s.x,0,12,.1)+u.range('A',b('目標面積','Target area'),s.A,1,150,1)+u.select('op',b('面積與目標','Area versus target'),s.op,relations.map(op=>[op,op]))+row(rev(u,'algebra','代數解','Algebraic solution'),rev(u,'domain','可行尺寸','Feasible dimensions'),rev(u,'overlap','比較交集','Intersect both sets'));
      return G.workspace(fig,controls);}};
  const param={title:b('參數何時保留兩個實根？','When are there two distinct real roots?'),initial:()=>({k:.5}),act:(s,k,v)=>({...s,k:Number(v)}),move:(s,k,p)=>({...s,k:clamp(Math.round(fixedView.world(p)[0]*10)/10,-4,4)}),
    render(s,u){const two=s.k<1&&s.k!==0,rows=[{y:0,text:'k',values:[]}];
      if(u.visible('set'))rows.push({y:2,text:u.t('兩相異實根','Two distinct roots'),values:intervals([0,1],k=>k<1&&k!==0)});
      let fig=u.math(T.fmt(T.expression([s.k,2,1],['x²','x',''])+' = 0'))+strip(u,rows,[{id:'k',x:s.k,y:0,color:C.orange,name:'k'}],b('移動參數','Movable parameter'));
      if(u.visible('degree'))fig+=T.ev(u,'degree',s.k===0?'一次方程，唯一解 x = −½。':'二次項仍在。',s.k===0?'Linear equation with one root x = −½.':'The quadratic term is present.');
      if(u.visible('disc'))fig+=T.form(u,'disc','Δ = 4 − 4k = '+num(4-4*s.k));if(u.visible('set'))fig+=T.ev(u,'set','k < 1 且 k ≠ 0。此處'+(two?'有':'沒有')+'兩相異實根。','k < 1 and k ≠ 0. The current equation '+(two?'has':'does not have')+' two distinct real roots.');
      return G.workspace(fig,note(u,'單看判別式足夠嗎？把參數拖到零，留意原方程。','Is the discriminant sufficient? Move to zero and inspect the original equation.')+u.range('k',['k','k'],s.k,-4,4,.1)+row(rev(u,'degree','方程次數','Equation degree'),rev(u,'disc','判別式','Discriminant'),rev(u,'set','兩相異實根的條件','Two-root condition')));}};
  const titles=[b('代數法解二次不等式','Solving quadratic inequalities algebraically'),b('二次不等式的應用','Applications of quadratic inequalities')];
  const paths=['23.1-sign-analysis','23.2-applications'];
  const normal=s=>String(s).normalize('NFKC').toLowerCase().replace(/\s+/g,'').replace(/[−–]/g,'-').replace(/infinity|infty|inf/g,'∞').replace(/union|u/g,'∪').replace(/emptyset|empty|\{\}/g,'∅').replace(/^r$/,'ℝ');
  function practice(n,r,level,variant=T.rnd(r,0,1)){
    const pick=xs=>T.pick(r,xs),rand=(a,b)=>T.rnd(r,a,b);
    let prompt,fields,answer,hint,work;
    if(n===1){
      const p=rand(-5,2),q=level===2&&variant===0?p:p+rand(1,5),a=pick([-3,-2,1,2]),x=pick([p-1,p,(p+q)/2,q,q+1]),op=pick(relations),s={mode:'factor',a,p,q,op},expr=num(a)+factor(p)+factor(q);
      const set=label(solution(s));
      if(level===0){prompt=b(expr+' 在 x = '+num(x)+' 的符號？填 +、− 或 0。','Enter +, − or 0 for the sign of '+expr+' at x = '+num(x)+'.');fields=[b('乘積符號','Product sign')];answer=[sign(value(s,x))];}
      else if(level===1||variant===0){prompt=b('用區間表示法寫出 '+expr+' '+op+' 0 的解集。','Write the solution of '+expr+' '+op+' 0 in interval notation.');fields=[b('解集','Solution set')];answer=[set];}
      else{const low=p-rand(1,4),high=q+rand(1,4);prompt=b('有人說解集總在兩根之間。在 '+low+' ≤ x ≤ '+high+' 內，有多少個整數滿足 '+expr+' '+op+' 0？','A learner claims the solution always lies between the roots. How many integers from '+low+' to '+high+' satisfy '+expr+' '+op+' 0?');fields=[b('整數個數','Integer count')];answer=[String(Array.from({length:high-low+1},(_,i)=>i+low).filter(v=>holds(value(s,v),op)).length)];}
      hint=b('在每個零點和相鄰區間分別檢查因子的符號。','Check each zero and an interior point of every interval.');work=b('零點 '+unique([p,q]).map(num).join(', ')+'。解集 '+set+'。','Zeros '+unique([p,q]).map(num).join(', ')+'. Solution '+set+'.');
    }else if(level===2&&variant){
      const b0=pick([2,4,6,8]),d=pick([1,2,4]),cut=b0*b0/(4*d);prompt=b('kx² + '+b0+'x + '+d+' = 0 有兩個相異實根。填寫 k 的嚴格上限，以及在上限以下須排除的一個值。','For kx² + '+b0+'x + '+d+' = 0 to have two distinct real roots, give the strict upper bound of k and the value below it that must be excluded.');fields=[b('嚴格上限','Strict upper bound'),b('排除值','Excluded value')];answer=[String(cut),'0'];hint=b('先檢查方程次數，再用判別式。','Check the degree before the discriminant.');work=b('二次項要保留，且判別式必須為正。','The quadratic term must remain and the discriminant must be positive.');
    }else{
      const W=rand(7,13),L=W+rand(1,7),x0=rand(1,3),A=(L-2*x0)*(W-2*x0),op=variant?'>':'≥',s={L,W,A,op},m=panel(s);
      let zh='外框 '+L+' × '+W+' cm，均勻邊框 x ≥ 0，內框長闊均為正。',en='Outer panel '+L+' × '+W+' cm, uniform border x ≥ 0, and positive opening dimensions. ';
      if(level===0){const x=rand(0,Math.ceil(W/2)+1);prompt=b(zh+'x = '+x+' cm 可行嗎？可行填 1，否則填 0。',en+'Is x = '+x+' cm feasible? Enter 1 or 0.');fields=[b('可行性','Feasibility')];answer=[m.physical(x)?'1':'0'];}
      else if(level===1){prompt=b(zh+'若內框面積 '+op+' '+A+' cm²，寫出 x 的可行區間。',en+'For opening area '+op+' '+A+' cm², give the feasible interval for x.');fields=[b('可行區間','Feasible interval')];answer=[label(m.overlap)];}
      else{prompt=b(zh+'若內框面積 '+op+' '+A+' cm²，x 有多少個整數取值？',en+'How many integer border widths give opening area '+op+' '+A+' cm²?');fields=[b('整數個數','Integer count')];answer=[String(Array.from({length:W+1},(_,i)=>i).filter(x=>m.meets(x)&&m.physical(x)).length)];}
      hint=b('分別考慮面積不等式和尺寸限制，再取交集。','Intersect the area inequality with the permitted dimensions.');work=b('0 ≤ x < '+num(W/2)+'。面積條件與可行範圍的交集是 '+label(m.overlap)+'。','0 ≤ x < '+num(W/2)+'. The area condition meets the physical domain on '+label(m.overlap)+'.');
    }
    return {prompt,fields,answer,hint,solution:b(work[0]+' 答案 '+answer.join(', ')+'。',work[1]+' Answer '+answer.join(', ')+'.'),grade:xs=>xs.length===answer.length&&xs.every((x,i)=>normal(x)===normal(answer[i])||T.q(x)&&T.q(answer[i])&&T.eq(x,answer[i]))};
  }
  const sections=titles.map((title,i)=>({number:i+1,path:paths[i],title,modules:i?[panelBoard,param]:[signBoard(false),signBoard(true)],practiceText:T.fmt,generate:(r,l)=>practice(i+1,r,l)}));
  (root.FormLabs||={}).s5||={};root.FormLabs.s5[23]={sections,chapterMock:(r=Math.random)=>[[1,0],[2,0],[1,1],[2,1],[1,2],[2,2]].map(([n,l])=>({source:'upper',info:{section:'23.'+n,topic:titles[n-1]},q:practice(n,r,l)}))};
  if(typeof module!=='undefined')module.exports={intervals,label,solution,value,panel,exactEnd,practice};
})(globalThis);
