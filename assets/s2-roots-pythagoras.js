(function(root){
  const G=root.S1Planar,M=root.MathRenderer,C=G.colors;
  const write=x=>G.number(G.round(x,4)),sgn=n=>n<0?'−':'+',letter='ABCDEF';
  const note=(u,zh,en)=>'<p>'+u.t(zh,en)+'</p>';
  const res=html=>'<div data-lab-result>'+html+'</div>';
  const show=(u,key,zh,en)=>u.reveal(key,[zh,en],['收起 · '+zh,'Hide · '+en]);
  const buttons=(...s)=>G.actions(s.join(''));
  function simplifyRoot(n){
    if(n===0)return [0,1];
    let out=1,inRad=n;
    for(let i=2;i*i<=inRad;i++)while(inRad%(i*i)===0){inRad/=i*i;out*=i;}
    return [out,inRad];
  }
  function radical(c,n){
    if(!c)return '0';
    if(n===1)return G.number(c);
    return (c===1?'':c===-1?'−':G.number(c))+M.radical('<mn>'+n+'</mn>');
  }
  function roots(target,exponent){
    if(target===0)return [0];
    if(target<0&&exponent%2===0)return [];
    const magnitude=Math.abs(target)**(1/exponent);
    return exponent%2?[Math.sign(target)*magnitude]:[-magnitude,magnitude];
  }
  const coord=G.frame(0,0,1);
  const mark=(x,y,k,step,label)=>G.mark(coord,[x,-y],k,C.orange,label).replace('data-step="1"','data-step="'+step+'"');
  const text=(x,y,t,size=17,color=C.ink)=>G.label(coord,[x,-y],t,color,size);
  function axis(y,min,max,step){
    const toX=n=>64+(n-min)*512/(max-min);
    let body=G.line(coord,[64,-y],[576,-y],C.ink);
    for(let x=min;x<=max+.001;x+=step)body+=G.line(coord,[toX(x),-y+4],[toX(x),-y-4])+text(toX(x),y+18,write(x),14);
    return {body,toX};
  }
  function powerLab(nth){
    return {
      title:nth?['正負數的冪與原像','Signed powers and their preimages']:['平方與平方根','Squares and square roots'],
      initial:()=>({exponent:nth?3:2,x:nth?-2:3,target:nth?-8:9}),
      act(s,key,raw){
        if(key==='reflect')return {...s,x:-s.x};
        if(key==='use')return {...s,target:s.x**s.exponent};
        if(['target','x','exponent'].includes(key))return {...s,[key]:Number(raw)};
      },
      move(s,key,pt){const range=Math.max(4,Math.ceil(Math.abs(s.target)**(1/s.exponent)));if(key==='x')return {...s,x:G.clamp(Math.round(((pt[0]-64)*range/256-range)*2)/2,-4,4)};},
      render(s,u){
        const bound=Math.max(4,Math.ceil(Math.abs(s.target)**(1/s.exponent)));
        const a=axis(91,-bound,bound,Math.ceil(bound/4)),limit=Math.max(Math.abs(s.target),4**s.exponent),p=axis(208,-limit,limit,limit/2);
        const output=s.x**s.exponent,solutions=roots(s.target,s.exponent);
        let body=text(110,35,'t',22)+a.body+mark(a.toX(s.x),91,'x',128/bound,u.t('移動 t','Move t'))+text(115,155,'t'+['','','²','³','⁴','⁵'][s.exponent],22)+p.body+
          text(p.toX(s.target),184,'a',19,C.purple)+G.point(coord,[p.toX(s.target),-208],C.purple,4);
        if(u.visible('image'))body+=G.point(coord,[p.toX(output),-208],C.orange,6)+text(325,254,'('+write(s.x)+')'+['','','²','³','⁴','⁵'][s.exponent]+' = '+G.number(output),21);
        if(u.visible('pre'))for(const t of solutions)body+=G.point(coord,[a.toX(t),-91],C.teal,6);
        const controls=note(u,'先改變 t 的正負。能否找到另一個輸入，令它的冪仍等於同一個目標？','Reflect t. Can a second input have the same target power?')+
          (nth?u.select('exponent',['指數','Exponent'],s.exponent,[2,3,4,5].map(n=>[n,n])):'')+
          u.range('x',['輸入 t','Input t'],s.x,-4,4,.5)+buttons(u.button('reflect',['把 t 反射到零的另一側','Reflect t about zero']),u.button('use',['以目前冪作目標','Use current power as target']))+
          u.range('target',['目標 a','Target a'],s.target,-limit,limit,nth?.03125:.25)+
          buttons(show(u,'image','顯示輸出','Show output'),show(u,'pre','找出所有實根','Find real roots'),show(u,'principal','顯示根號的值','Principal radical'));
        const values=solutions.length?solutions.map(write).join(', '):u.t('沒有實數解','No real solutions');
        const principal=solutions.at(-1),symbol=s.exponent===2?M.radical('<mn>'+G.number(s.target)+'</mn>'):M.structure('<mroot><mn>'+G.number(s.target)+'</mn><mn>'+s.exponent+'</mn></mroot>');
        const exact=principal!==undefined&&Math.abs(principal-G.round(principal,4))<1e-10;
        return G.workspace(u.svg(body,this.title,640,280,'group'),controls+
          (u.visible('pre')?res(u.math('t<sup>'+s.exponent+'</sup> = '+G.number(s.target)+'　⇒　'+(solutions.length?'t '+(exact?'= ':'≈ '):'')+values)):'' )+
          (u.visible('principal')?res(u.math(symbol+(principal===undefined?' · '+u.t('沒有實數值','No real value'):(exact?' = ':' ≈ ')+write(principal)))):''));
      }
    };
  }
  function outerSquare(a,b){
    const d=G.sub(b,a),out=[d[1],-d[0]];
    return [a,b,G.add(b,out),G.add(a,out)];
  }
  function fit(points){
    const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]),min=Math.min,max=Math.max;
    const xl=min(...xs),xr=max(...xs),yl=min(...ys),yr=max(...ys);
    const scale=min(540/Math.max(1,xr-xl),258/Math.max(1,yr-yl));
    return G.frame(320-scale*(xl+xr)/2,156+scale*(yl+yr)/2,scale);
  }
  function triDiagram(u,points,name,edgeLabels,marker,options={}){
    const v=fit(points),p=points;
    let body=G.poly(v,p,C.teal,C.teal,.09);
    const center=G.mul(p.reduce(G.add,[0,0]),1/3);
    p.forEach((q,i)=>{
      const r=G.sub(q,center),len=G.norm(r)||1;
      body+=G.label(v,q,letter[i],C.ink,17,[16*r[0]/len,-16*r[1]/len]);
      const mid=G.midpoint(q,p[(i+1)%3]),ray=G.sub(mid,center),l=G.norm(ray);
      if(edgeLabels[i]!=null)body+=G.label(v,mid,edgeLabels[i],C.blue,18,[17*ray[0]/l,-17*ray[1]/l]);
    });
    if(marker!=null){
      const a=G.inner(p,marker);body+=G.right(v,p[marker],a.start,Math.min(...p.map((q,i)=>G.norm(G.sub(q,p[(i+1)%3]))))*.1);
    }
    if(options.extra)body+=options.extra(v);
    return u.svg(body,name,640,316);
  }
  const theorem={
    title:['比較三個正方形','Compare the three squares'],
    initial:()=>({a:3,b:4,turn:15,proof:0}),
    fromDragStart:true,
    move(s,key,screen){
      if(!['a','b'].includes(key)||s.proof)return;
      const p=[[0,0],[s.a,0],[0,s.b]].map(q=>G.rotate(q,s.turn));
      const frame=fit(p.flatMap((q,i)=>outerSquare(q,p[(i+1)%3])));
      const pos=G.rotate(frame.world(screen),-s.turn);
      return {...s,[key]:G.clamp(Math.round(pos[key==='a'?0:1]),1,9)};
    },
    act(s,key,raw){
      if(['a','b','turn','proof'].includes(key))return {...s,[key]:Number(raw)};
    },
    render(s,u){
      const a=s.a,b=s.b,positions=[[0,0],[a,0],[0,b]].map(p=>G.rotate(p,s.turn));
      const squares=positions.map((p,i)=>outerSquare(p,positions[(i+1)%3]));
      const v=fit(squares.flat()),colors=[C.teal,C.orange,C.blue],names=[a+'²','c²',b+'²'];
      let body=squares.map((q,i)=>G.poly(v,q,colors[i],colors[i],.15)+G.label(v,G.midpoint(q[0],q[2]),u.visible('areas')?write([a*a,a*a+b*b,b*b][i])+' cm²':names[i],colors[i])).join('')+
        G.poly(v,positions,C.ink,'none')+G.right(v,positions[0],s.turn,Math.min(a,b)*.15);
      body+=G.mark(v,positions[1],'a',C.teal,u.t('拖動直角邊 a','Drag leg a'))+G.mark(v,positions[2],'b',C.blue,u.t('拖動直角邊 b','Drag leg b'));
      if(s.proof){
        const w=a+b,k=G.frame(168,286,Math.min(235/w,35)),base=[[0,0],[w,0],[w,w],[0,w]];
        body=G.poly(k,base,C.ink,'none');
        const pieces=s.proof===1?[[[0,0],[a,0],[0,b]],[[w,0],[w,a],[a,0]],[[w,w],[b,w],[w,a]],[[0,w],[0,b],[b,w]]]:
          [[[a,0],[w,0],[a,a]],[[w,a],[a,a],[w,0]],[[0,a],[a,a],[0,w]],[[a,w],[0,w],[a,a]]];
        for(const q of pieces)body+=G.poly(k,q,C.teal,C.teal,.18);
        if(u.visible('areas'))body+=s.proof===1?G.label(k,[w/2,w/2],'c²'):
          G.label(k,[a/2,a/2],'a²')+G.label(k,[a+b/2,a+b/2],'b²');
      }
      const tools=note(u,'旋轉後，哪條邊仍在直角對面？比較四個全等三角形放入同一外框後的剩餘面積。','Which side remains opposite the right angle after a turn? Compare the uncovered area after arranging four congruent triangles in the same frame.')+
        u.range('a',['直角邊 a（cm）','Leg a (cm)'],a,1,9)+u.range('b',['直角邊 b（cm）','Leg b (cm)'],b,1,9)+u.range('turn',['旋轉（°）','Rotation (°)'],s.turn,-180,180,5)+
        u.select('proof',['面積比較','Area comparison'],s.proof,[[0,['三個正方形','Three squares']],[1,['留下斜邊正方形','Leave the hypotenuse square']],[2,['留下兩個直角邊正方形','Leave both leg squares']]])+
        buttons(show(u,'areas','顯示面積','Show areas'),show(u,'rule','推導與反求','Derivation and missing leg'));
      return G.workspace(u.svg(body,this.title,640,320,'group'),tools+(u.visible('rule')?res(u.math('c² = a² + b² = '+(a*a+b*b)+' cm²')+u.math('a² = c² − b²')+
        note(u,'兩次移去四個全等三角形，留下的面積相等。','Removing four congruent triangles from the same square leaves equal areas.')):''));
    }
  };
  function sidesModel(rods){
    const [a,b,c]=[...rods].sort((x,y)=>x-y);
    if(a+b<=c)return {valid:false};
    const x=(b*b+c*c-a*a)/(2*c);
    return {valid:true,p:[[0,0],[c,0],[x,Math.sqrt(b*b-x*x)]],residual:c*c-a*a-b*b,a,b,c};
  }
  const converse={
    title:['三條棒能閉合成直角嗎？','Can the rods close at a right angle?'],
    initial:()=>({a:6,b:8,c:11}),
    act(s,key,val){
      if(key==='sample'){const list=val.split(',').map(Number);return {a:list[0],b:list[1],c:list[2]};}
      if(['a','b','c'].includes(key))return {...s,[key]:Number(val)};
    },
    render(s,u){
      const m=sidesModel([s.a,s.b,s.c]),reveal=u.visible('check');
      const no=note(u,'最短兩棒的和不大於最長棒，不能圍成三角形。','The two shorter lengths do not sum to more than the longest. The rods cannot enclose a triangle.');
      const rods=u.svg([s.a,s.b,s.c].map((d,i)=>G.line(coord,[70,-(50+i*42)],[70+22*d,-(50+i*42)],C.blue,5)+text(500,50+i*42,d+' cm')).join(''),this.title,640,185);
      const fig=m.valid?triDiagram(u,m.p,this.title,[m.c+' cm',m.a+' cm',m.b+' cm'],reveal&&m.residual===0?2:null):rods+no;
      const tools=note(u,'先找最長棒。交換三個輸入的次序後，哪個角才需要檢查？','Find the longest rod. If you permute the inputs, which angle must you test?')+
        ['a','b','c'].map((key,i)=>u.range(key,['第 '+(i+1)+' 條棒（cm）','Rod '+(i+1)+' (cm)'],s[key],1,15)).join('')+
        buttons(...['6,8,10','10,6,8','6,8,11','2,3,5'].map(sample=>u.button('sample',sample,sample)))+
        show(u,'check','驗證直角條件','Check right-angle condition');
      return G.workspace(fig,tools+(m.valid&&reveal?res(u.math(m.c+'² − '+m.a+'² − '+m.b+'² = '+write(m.residual))+
        note(u,m.residual===0?'最長邊所對的角是直角。':'此三角形沒有直角。',m.residual===0?'The angle opposite the longest side is right.':'This triangle has no right angle.')):''));
    }
  };

  const classify={
    title:['在數線上夾出精確數值','Bracket an exact value'],
    initial:()=>({n:13,kind:'root',digits:0}),
    act(s,key,raw){
      if(key==='kind')return {...s,kind:raw};
      if(key==='n'||key==='digits')return {...s,[key]:Number(raw)};
    },
    render(s,u){
      const isRoot=s.kind==='root',square=Number.isInteger(Math.sqrt(s.n));
      const val=isRoot?Math.sqrt(s.n):s.kind==='pi'?Math.PI:s.kind==='frac'?.75:1/3;
      const expr=isRoot?M.radical('<mn>'+s.n+'</mn>'):s.kind==='pi'?'π':s.kind==='frac'?M.fraction(3,4):'0.<span style="text-decoration:overline">3</span>';
      const shift=10**s.digits,low=Math.floor(val*shift)/shift,hi=low+1/shift;
      const a=axis(132,low,hi,(hi-low)/5);
      let body=a.body;
      if(u.visible('position'))body+=G.point(coord,[a.toX(val),-132],C.teal,7)+text(305,84,write(val),23);
      const tools=note(u,'收窄有理數的界限，再判斷哪些數可用分數精確表示。','Tighten the rational bounds, then decide which numbers have an exact fractional representation.')+
        u.select('kind',['精確數','Exact number'],s.kind,[['root',['整數的平方根','Square root of an integer']],['pi','π'],['frac',['分數','Fraction']],['repeat',['循環小數','Recurring decimal']]])+
        (isRoot?u.range('n',['被開方數','Radicand'],s.n,1,50):'')+u.range('digits',['細分位數','Decimal places in bounds'],s.digits,0,3)+
        buttons(show(u,'position','界限與近似位置','Bounds and approximate position'),show(u,'category','分類與根據','Classification and reason'));
      const rational=square&&isRoot||['repeat','frac'].includes(s.kind);
      return G.workspace(u.math(expr)+u.svg(body,this.title,640,216),tools+(u.visible('position')?res(isRoot?u.math(write(low)+'² ≤ '+s.n+' &lt; '+write(hi)+'²'):u.math(write(low)+' ≤ '+expr+' &lt; '+write(hi))):'')+
        (u.visible('category')?res(rational?note(u,isRoot?'完全平方數的平方根是整數，屬有理數。':s.kind==='repeat'?'循環小數等於三分之一，是有理數。':'兩個整數之比，是有理數。',
          isRoot?'A perfect square has an integer square root, hence is rational.':s.kind==='repeat'?'The recurring decimal equals one third and is rational.':'A ratio of integers is rational.'):
          note(u,isRoot?'非完全平方整數的平方根是無理數，亦是根式。':'π 是無理數。π 本身不屬這裏所指的根式。',
            isRoot?'The square root of a nonsquare positive integer is irrational and is a surd.':'Pi is irrational. It is not itself a surd.')):''));
    }
  };
  function quotient(n,d){
    const [a,s]=simplifyRoot(n*d);
    let factor=1;for(let t=2;t<=Math.min(a,d);t++)if(a%t===0&&d%t===0)factor=t;
    return d/factor===1?radical(a/factor,s):M.fraction(radical(a/factor,s),d/factor);
  }
  const surds={
    title:['提取平方因子與根式運算','Extract square factors and operate'],
    initial:()=>({a:12,b:27,op:'+',pick:1}),
    act(s,key,raw){
      if(key==='op')return {...s,op:raw,pick:1};
      if(['a','b','pick'].includes(key))return {...s,[key]:Number(raw),...(key==='a'?{pick:1}:{})};
    },
    render(s,u){
      const {a,b,op}=s,[m,n]=simplifyRoot(a),[p,q]=simplifyRoot(b);
      const factors=[1,2,3,4,5,6].filter(k=>k*k<=a);
      const valid=a%(s.pick*s.pick)===0,sub=op==='−';
      const raised=op==='rational'?M.fraction(1,radical(1,b)):radical(1,a)+' '+op+' '+radical(1,b);
      let worked='';
      if(op==='+'||sub){
        worked=radical(m,n)+' '+op+' '+radical(p,q)+(n===q?' = '+radical(m+(sub?-p:p),n):'');
        if(n!==q)worked+='　'+u.t('不同根式，保留兩項。','Unlike radicals remain separate.');
      }else if(op==='×'){const [k,r]=simplifyRoot(a*b);worked=radical(1,a*b)+' = '+radical(k,r);}
      else if(op==='÷')worked=quotient(a,b);
      else worked=M.fraction('1 × '+radical(1,b),radical(1,b)+' × '+radical(1,b))+' = '+quotient(1,b);
      const tools=note(u,'先提出平方因子，再比較剩下的被開方數。選不同運算，測試能否用同一條規則。','Extract square factors and compare the remaining radicands. Does changing the operation change what you may combine?')+
        u.select('op',['運算','Operation'],op,[['+','+'],['−','−'],['×','×'],['÷','÷'],['rational',['分母有理化','Rationalize denominator']]])+
        (op==='rational'?'':u.range('a',['第一個被開方數','First radicand'],a,1,40)+
          u.select('pick',['嘗試取出的平方因子','Try a square factor'],s.pick,factors.map(k=>[k,k*k+''])))+
        u.range('b',['第二個被開方數','Second radicand'],b,1,40)+buttons(show(u,'test','檢查平方因子','Check square factor'),show(u,'operation','揭示運算','Reveal operation'));
      return G.workspace(u.math(raised)+(s.pick!==1&&op!=='rational'&&u.visible('test')?valid?u.math(radical(1,a)+' = '+radical(s.pick,a/(s.pick*s.pick))):
        note(u,'該平方數不能整除被開方數。','The selected square does not divide the radicand.'):''),
        tools+(u.visible('test')&&s.pick===1&&op!=='rational'?res(u.math(radical(1,a)+' = '+radical(m,n))):'')+
        (u.visible('operation')?res(u.math(worked)):''));
    }
  };
  const powerNames=[null,'','²','³','⁴','⁵'];
  function practice(section,rng,level){
    const int=(a,b)=>G.integer(rng,a,b),a=int(2,8),sign=rng()<.5?-1:1;
    let answer,prompt,html,solution,hint,figure,data;
    if(section===0||section===5){
      const exp=section===0?2:int(2,5),seed=level===1&&section===0?a/2:a;
      const target=level===2&&rng()<.3?0:sign*seed**exp,vals=roots(target,exp);
      html='t'+powerNames[exp]+' = '+write(target);
      if(level===0||!vals.length){
        answer=vals.length;prompt=['有多少個不同的實數解？','How many distinct real solutions are there?'];
      }else if(level===1){
        answer=vals.at(-1);prompt=['求最大的實數解。','Find the greatest real solution.'];
      }else{
        answer=vals[0];prompt=['求最小的實數解。','Find the least real solution.'];
      }
      solution=vals.length?'t ∈ { '+vals.map(write).join(', ')+' }':'∅';
      hint=['先看冪的奇偶，再看目標的正負及是否為零。','Check the parity of the power and whether the target is positive, negative or zero.'];
      data={exp,target};
    }else if(section===1||section===2){
      const k=int(1,4),triple=rng()<.5?[3*k,4*k,5*k]:[5*k,12*k,13*k],alter=section===2&&rng()<.55?1:0;
      const [b,h,c]=triple;
      if(section===2){
        const rods=[b,h,c+alter],valid=sidesModel(rods);
        figure=u=>triDiagram(u,valid.p,['待判斷的三角形','Triangle under test'],[valid.c,valid.a,valid.b],null);
        answer=valid.residual;prompt=['以 c 表示最長邊。求 c² − a² − b² 的值，檢驗直角條件。','Taking c as the longest side, compute c² − a² − b² to test the right angle.'];
        solution=(c+alter)+'² − '+b+'² − '+h+'² = '+answer;
        if(level===0){prompt=['圖中最長邊長是多少？','What is the longest side length?'];answer=c+alter;solution='c = '+answer;}
        if(level===2){prompt=['把最長棒換成多少 cm 的棒，才能使它成為兩短棒的斜邊？','What replacement length (cm) would make the longest rod the hypotenuse of the other two?'];answer=c;solution='c² = '+b+'² + '+h+'² = '+c*c+' · c = '+c+' cm';}
        data={rods,kind:'converse'};
      }else if(level===1&&rng()<.5){
        const m=int(1,4),legs=[2*m,3*m];
        figure=u=>triDiagram(u,[[0,0],[legs[0],0],[0,legs[1]]],['直角三角形','Right triangle'],[legs[0]+' cm','?',legs[1]+' cm'],0);
        html='';answer=m;prompt=['斜邊的精確長度是 k√13 cm。求 k。','The hypotenuse has exact length k√13 cm. Find k.'];
        solution='c² = '+(13*m*m)+' · c = '+m+'√13 cm';data={legs,kind:'exact'};
      }else if(level===2&&rng()<.5){
        const ext=int(2,8),p=[[0,0],[b,0],[0,h]],d=[-ext,0];
        figure=u=>triDiagram(u,[d,p[1],p[2]],['兩個共用高度的直角三角形','Right triangles with a shared altitude'],[null,c+' cm','?'],null,{extra:view=>
          G.line(view,p[0],p[2],C.orange,2,'5 4')+G.right(view,p[0],0,.12*Math.min(b,h))+G.label(view,p[0],'D',C.ink,17,[0,16])+
          G.label(view,[b/2,0],b+' cm',C.blue,16,[0,-13])+G.label(view,[-ext/2,0],ext+' cm',C.blue,16,[0,-13])});
        answer=h*h+ext*ext;prompt=['CD 垂直 AB。先找共用的高，再求 AC²（cm²）。','CD is perpendicular to AB. Find the common altitude first, then AC² (cm²).'];
        solution='CD² = '+c+'² − '+b+'² = '+h*h+' · AC² = '+h*h+' + '+ext+'² = '+answer+' cm²';data={kind:'shared',h,ext};
      }else if(level===2){
        const p=[[0,h],[-b,0],[b,0]];
        figure=u=>triDiagram(u,p,['等腰三角形的高','Altitude of an isosceles triangle'],[c+' cm',2*b+' cm',c+' cm'],null,{extra:view=>G.line(view,[0,0],p[0],C.orange,2,'5 4')+G.right(view,[0,0],0,.1*b)});
        answer=h;prompt=['求等腰三角形的高（cm）。','Find the altitude (cm) of the isosceles triangle.'];
        solution='h² = '+c+'² − ('+2*b+' ÷ 2)² = '+h*h+' · h = '+h+' cm';data={triple,kind:'altitude'};
      }else{
        const p=[[0,0],[b,0],[0,h]].map(v=>G.rotate(v,sign*16));
        figure=u=>triDiagram(u,p,['直角三角形','Right triangle'],[b+' cm',level===0?'?':c+' cm',level===1?'?':h+' cm'],0);
        answer=level===0?c:h;prompt=['求標為 ? 的邊長（cm）。','Find the side marked ? (cm).'];
        solution=level===0?'c² = '+b+'² + '+h+'² · c = '+c+' cm':'h² = '+c+'² − '+b+'² · h = '+h+' cm';data={triple,kind:'side'};
      }
      hint=['確認哪一邊在直角對面；逆定理先找最長棒。','Identify the side opposite the right angle; for the converse, find the longest rod first.'];
    }else if(section===3){
      const sq=level===0&&rng()<.5,n=sq?a*a:a*a+int(1,2*a);
      if(level===0){html=radical(1,n);answer=sq?1:0;prompt=['如為有理數，輸入 1；如為無理數，輸入 0。','Enter 1 for rational, 0 for irrational.'];solution=sq?'√'+n+' = '+a:a+'² < '+n+' < '+(a+1)+'²';}
      else{const places=level===1?0:1;html=radical(1,n);answer=Math.floor(Math.sqrt(n)*10**places)/10**places;
        prompt=places?['求不大於此數、最接近它的一位小數。','Find the greatest tenth not exceeding this number.']:['求不大於此數的最大整數。','Find the greatest integer not exceeding this number.'];
        solution=write(answer)+' ≤ √'+n+' < '+write(answer+10**-places);}
      hint=['把候選界限平方後比較。','Square the proposed bounds and compare.'];data={n,kind:'bounds'};
    }else{
      const n=[2,3,5,7][int(0,3)],b=int(1,5);
      if(level===0){html=radical(1,a*a*n)+' = k'+radical(1,n);answer=a;solution='k = '+a;}
      else if(level===1){html=radical(1,a*a*n)+(sign<0?' − ':' + ')+radical(1,b*b*n)+' = k'+radical(1,n);answer=a+sign*b;solution='k = '+a+(sign<0?' − ':' + ')+b+' = '+write(answer);}
      else{html=M.fraction(a,radical(1,n))+' = '+M.fraction('k'+radical(1,n),n);answer=a;solution='k = '+a;}
      prompt=['求精確係數 k。','Find the exact coefficient k.'];hint=['分子與分母同乘非零根式，或先從被開方數取出平方因子。','Multiply both parts of the fraction by a nonzero radical, or first extract a square factor.'];
      data={a,b,n,sign,kind:'operations'};
    }
    return {prompt,answer,figure:figure||((u)=>u.math(html)),hint,solution:[solution,solution],data,grade:v=>G.gradeNumber(v,answer)};
  }
  const sections=[
    ['10.1-square-roots',['平方根','Square Roots'],powerLab(false)],
    ['10.2-pythagoras-theorem',['畢氏定理及其應用','Pythagoras’ Theorem and Its Applications'],theorem],
    ['10.3-converse',['畢氏定理的逆定理及其應用','Converse of Pythagoras’ Theorem'],converse],
    ['10.4-irrational-numbers',['有理數、無理數與根式','Rational Numbers, Irrational Numbers and Surds'],classify],
    ['10.5-surds',['根式運算','Operations of Surds'],surds],
    ['10.6-nth-roots',['n 次方根','Nth Roots'],powerLab(true)]
  ].map(([path,title,module],i)=>({path,title,modules:[module],generate:(r,level)=>practice(i,r,level)}));
  const chapter={sections,models:{roots,simplifyRoot,quotient,sidesModel,outerSquare}};
  root.FormLabs||={};root.FormLabs.s2||={};root.FormLabs.s2[10]=chapter;
  if(typeof module!=='undefined'&&module.exports)module.exports=chapter;
})(globalThis);
