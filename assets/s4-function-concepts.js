(function(root){
  'use strict';
  const T=root.S4LineTools;
  const {G,P,C,b,q,eq,str,val,pair,draw,frame,note,form,ev,field,row,rev,sel}=T;
  const within=x=>T.small(x)&&Math.abs(val(x))<=8;
  const list=xs=>'{'+xs.join(', ')+'}';
  const distinct=xs=>Array.from(new Set(xs));
  const axes=()=>frame(.8);
  function start(){return {domain:['-2','0','2'],points:[['-2','4'],['0','0'],['2','4']],probe:'2',selected:2,draft:'(2, 3)',msg:''};}
  function hits(s,x){return distinct(s.points.filter(p=>p[0]===x).map(p=>p[1]));}
  function result(s,x){return !s.domain.includes(x)?'outside':(['missing','one'][hits(s,x).length]||'conflict');}
  const reasons={outside:b('輸入不屬於定義域。','The input is outside the declared domain.'),missing:b('此輸入屬於定義域，但缺少輸出。','This admitted input has no output.'),one:b('此輸入恰有一個輸出。','This input has exactly one output.'),conflict:b('同一輸入有不同的輸出。','This input has conflicting outputs.')};
  function commitPoint(s,p,index){
    if(!p||!p.every(within))return {...s,msg:'range'};
    const xy=p.map(str);
    if(!s.domain.includes(xy[0]))return {...s,msg:'outside'};
    const points=s.points.slice(),duplicate=points.findIndex((v,i)=>i!==index&&v[0]===xy[0]&&v[1]===xy[1]);
    if(index==null&&duplicate>=0)return {...s,selected:duplicate,msg:'duplicate'};
    if(index!=null&&duplicate<0)points[index]=xy;
    else if(index!=null)points.splice(index,1);
    else points.push(xy);
    return {...s,points,selected:points.findIndex(v=>v[0]===xy[0]&&v[1]===xy[1]),msg:''};
  }
  function action(s,k,v){
    if(k==='domain'){const tokens=String(v).split(/[,，]/).map(x=>x.trim());if(tokens.length>12||!tokens.every(within))return {...s,msg:'range'};
      const domain=distinct(tokens.map(str)).sort((a,b)=>val(a)-val(b));
      if(s.points.some(p=>!domain.includes(p[0])))return {...s,msg:'occupied'};
      return {...s,domain,msg:''};}
    if(k==='probe')return within(v)?{...s,probe:str(v),msg:''}:{...s,msg:'range'};
    if(k==='pick')return {...s,selected:Number(v),msg:''};
    if(k==='edit')return commitPoint(s,T.parsePair(v),s.selected);
    if(k==='draft')return {...s,draft:v};
    if(k==='add')return commitPoint(s,T.parsePair(s.draft),null);
    if(k==='remove'){const points=s.points.filter((_,i)=>i!==s.selected);return {...s,points,selected:Math.max(0,Math.min(s.selected,points.length-1)),msg:''};}
    return s;
  }
  const messages={range:b('請使用 −8 至 8 的有理數；定義域最多 12 個值。','Use rational values from −8 to 8, with up to 12 domain values.'),outside:b('先把橫坐標加入定義域，再放置點。','Add the x-coordinate to the domain before placing the point.'),occupied:b('先移除該輸入的有序對，才可從定義域刪除它。','Remove the pairs at that input before removing it from the domain.'),duplicate:b('同一有序對已存在，集合只保留一份。','This ordered pair already belongs to the set; it appears once.')};
  const relation={title:b('一個輸入有幾個輸出？','How many outputs for one input?'),initial:start,act:action,fromDragStart:true,
    move(s,k,p){const [x,y]=T.snap(axes(),p).map(t=>Math.max(-8,Math.min(8,Number(t))));if(k==='probe')return action(s,'probe',x);
      if(!/^p\d+$/.test(k))return s;
      const nearest=s.domain.reduce((a,v)=>Math.abs(val(v)-x)<Math.abs(val(a)-x)?v:a);
      return commitPoint(s,[nearest,y],Number(k.slice(1)));},
    render(s,u){const v=axes(),outputs=hits(s,s.probe),bad=s.domain.filter(x=>result(s,x)!=='one');
      const marks=s.points.map((p,i)=>({p,drag:'p'+i,name:'P'+(i+1),color:C.blue}));
      marks.push({p:[s.probe,0],drag:'probe',name:'x',color:C.orange});
      const trace=G.line(v,[val(s.probe),v.bounds.ymin],[val(s.probe),v.bounds.ymax],C.orange,1.5,'5 4');
      const extra=u.visible('hits')?outputs.map(y=>G.point(v,[val(s.probe),val(y)],C.teal,8)).join(''):'';
      let pic=draw(u,v,[],marks,b('有限關係的有序對與垂直探針','Ordered pairs and vertical probe'),trace+extra);
      pic+=u.math(T.fmt('D = '+list(s.domain)+'　 '+s.probe+' → '+(u.visible('hits')?list(outputs):'□')));
      if(u.visible('reason'))pic+=ev(u,'reason',...reasons[result(s,s.probe)]);
      if(u.visible('verdict'))pic+=ev(u,'verdict',bad.length?'未構成函數。檢查輸入 '+list(bad)+'。':'每個定義域輸入恰有一個輸出，構成函數。',bad.length?'The relation fails the function test at '+list(bad)+'.':'Each admitted input has exactly one output. This relation is a function.');
      let ctl=note(u,'移動探針或拖動點。不同輸入可否對應同一高度？','Move the probe or drag a point. Can different inputs share a height?')+
        field('domain',u.t('定義域（用逗號分隔）','Domain (comma-separated)'),s.domain.join(', '))+field('probe',u.t('探針 x','Probe x'),s.probe);
      if(s.points.length)ctl+=sel(u,'pick',b('選擇有序對','Select an ordered pair'),String(s.selected),s.points.map((p,i)=>[String(i),'P'+(i+1)+' '+pair(p)]))+field('edit',u.t('移動所選點','Move selected point'),pair(s.points[s.selected]))+u.button('remove',b('移除所選點','Remove selected pair'));
      ctl+=field('draft',u.t('新有序對','New ordered pair'),s.draft)+u.button('add',b('加入有序對','Add pair'));
      if(s.msg)ctl+=note(u,...messages[s.msg]);
      ctl+=row(rev(u,'hits','顯示命中點','Trace outputs'),rev(u,'reason','解釋此輸入','Explain this input'),rev(u,'verdict','核對整個定義域','Check the whole domain'));
      return G.workspace(pic,ctl);}
  };
  const rules={affine:b('按重量計費','Charge by mass'),root:b('平方根','Square root'),inverse:b('倒數','Reciprocal')};
  const ruleBoard={title:b('由規則預測輸出','Probe a stated rule'),initial:()=>({rule:'affine',x:'1',m:2,c:3}),act(s,k,v){if(k==='x')return within(v)?{...s,x:str(v),badInput:false}:{...s,badInput:true};return ['m','c','rule'].includes(k)?{...s,[k]:k==='rule'?v:+v}:s;},
    move(s,k,p){return k==='x'?{...s,x:String(G.clamp(Number(T.snap(axes(),p)[0]),-8,8))}:s;},
    render(s,u){const v=axes(),x=val(s.x),fn=t=>s.rule==='affine'?(t<0?NaN:s.m*t+s.c):s.rule==='root'?Math.sqrt(6-t):t===-2?NaN:1/(t+2),radicand=T.sub(6,s.x),denominator=T.add(s.x,2);
      const valid=s.rule==='affine'?q(s.x)[0]>=0n:s.rule==='root'?radicand[0]>=0n:denominator[0]!==0n;
      const y=!valid?NaN:s.rule==='root'?Math.sqrt(val(radicand)):s.rule==='inverse'?val(T.div(1,denominator)):fn(x);
      const samples=[];let branch='';
      for(let i=0;i<=480;i++){const t=v.bounds.xmin+(v.bounds.xmax-v.bounds.xmin)*i/480,z=fn(t);if(!Number.isFinite(z)||z<v.bounds.ymin||z>v.bounds.ymax){branch='';continue;}const [sx,sy]=v.point([t,z]);samples.push((branch?'L':'M')+sx+' '+sy);branch='drawing';}
      const curve='<path d="'+samples.join(' ')+'" fill="none" stroke="'+C.blue+'" stroke-width="2.5"/>';
      const label=s.rule==='affine'?'C(x) = '+T.expression([s.m,s.c],['x',''])+'　 (x ≥ 0)':s.rule==='root'?'f(x) = √(6 − x)':'g(x) = 1/(x + 2)';
      const marks=[{p:[s.x,0],name:'x',drag:'x',color:C.orange}];
      const shown=u.visible('output'),display=s.rule==='affine'?str(T.add(T.mul(s.x,s.m),s.c)):s.rule==='inverse'&&Number.isFinite(y)?str(T.div(1,T.add(s.x,2))):Number.isInteger(y)?String(y):'≈ '+Number(y.toPrecision(6));
      if(shown&&Number.isFinite(y)&&T.inside(v,[x,y]))marks.push({p:[s.x,String(Number(y.toFixed(6)))],name:'F',color:C.teal});
      let pic=draw(u,v,[],marks,b('規則圖像及輸入探針','Rule graph and input probe'),curve)+u.math(s.rule==='inverse'?'g(x) = '+T.M.fraction('1','x + 2'):T.fmt(label));
      if(u.visible('sub'))pic+=form(u,'sub',s.rule==='affine'?s.m+' × ('+s.x+') + '+s.c:s.rule==='root'?'√(6 − ('+s.x+'))':'1 ÷ (('+s.x+') + 2)');
      if(shown)pic+=Number.isFinite(y)?form(u,'output',s.rule==='affine'?'C('+s.x+') = '+display:(s.rule==='root'?'f':'g')+'('+s.x+') '+(display.startsWith('≈')?'':'= ')+display):ev(u,'outside','輸入超出定義域。','This input is outside the domain.');
      let ctl=sel(u,'rule',b('選擇規則','Choose a rule'),s.rule,Object.entries(rules))+field('x',u.t('輸入 x','Input x'),s.x);
      if(s.rule==='affine')ctl+=note(u,'x 是重量（kg），C 是收費（元）。固定起步費後，怎樣改變每公斤單價？','x is mass (kg); C is cost ($). How does changing the rate affect cost at a fixed starting fee?')+u.range('m',b('每公斤單價','Rate per kg'),s.m,1,4)+u.range('c',b('起步費','Initial charge'),s.c,0,6);
      if(s.badInput)ctl+=note(u,'請輸入 −8 至 8 的有理數。','Enter a rational number from −8 to 8.');
      ctl+=row(rev(u,'sub','顯示代入','Show substitution'),rev(u,'output','揭示輸出','Reveal output'));return G.workspace(pic,ctl);}
  };
  const banks=[['witness','variables'],['rate','boundary'],['repair','interpolate']];
  function practice(r,l,f=T.pick(r,banks[l])){
    const n=T.rnd(r,1,5),m=T.rnd(r,2,6),c=T.rnd(r,1,6);
    let prompt,fields,answer,check,hint,solution;
    if(f==='witness'){const missing=r()<.5,points=[[n,c],[n+1,c]].concat(missing?[]:[[n+2,c],[n+2,c+1]]);
      prompt=b('定義域 '+list([n,n+1,n+2])+'，有序對 '+points.map(pair).join('、')+'。哪個輸入未能恰有一個輸出？','Domain '+list([n,n+1,n+2])+', pairs '+points.map(pair).join(', ')+'. Which input fails the exactly-one-output test?');
      answer=[n+2];fields=[b('輸入','Input')];solution=b('輸入 '+(n+2)+(missing?' 沒有輸出。':' 有兩個不同輸出。'),'Input '+(n+2)+(missing?' is missing its output.':' has two distinct outputs.'));}
    else if(f==='variables'){prompt=b('運費 C = '+m+'w + '+c+'，由重量 w 決定。依次輸入自變量及因變量的符號。','Shipping cost C = '+m+'w + '+c+' depends on weight w. Enter the independent variable, then the dependent variable.');fields=[b('自變量','Independent'),b('因變量','Dependent')];answer=['w','C'];check=a=>a[0].trim()==='w'&&a[1].trim()==='C';solution=b('重量 w 決定收費 C。','Weight w determines cost C.');}
    else if(f==='rate'){const y=m*n+c,z=y+2*m;prompt=b('費用與重量成一次函數。'+n+' kg 收 '+y+' 元，'+(n+2)+' kg 收 '+z+' 元。求每公斤單價與起步費。','Cost is affine in mass. '+n+' kg costs $'+y+' and '+(n+2)+' kg costs $'+z+'. Find the rate per kg and initial fee.');fields=[b('每公斤單價','Rate per kg'),b('起步費','Initial fee')];answer=[m,c];solution=b('兩公斤差額為 '+(z-y)+'，每公斤 '+m+' 元，扣除按重收費後起步費為 '+c+' 元。','Two extra kilograms cost '+(z-y)+', giving '+m+' per kg. Subtract the variable charge to obtain '+c+'.');}
    else if(f==='boundary'){const sqrt=r()<.5;prompt=b(sqrt?'f(x) = √('+n+' − x)。求最大的實數輸入，以及該處的輸出。':'g(x) = 1 ÷ (x + '+n+')。哪個輸入必須排除？再求 g(0)。',sqrt?'For f(x) = √('+n+' − x), give the greatest real input and its output.':'For g(x) = 1 ÷ (x + '+n+'), give the excluded input and g(0).');fields=[b('輸入','Input'),b('輸出','Output')];answer=sqrt?[n,0]:[-n,'1/'+n];solution=b('在邊界檢查根號內的值或分母。兩欄依次為 '+answer.join('、')+'。','Check the radicand or denominator at the boundary. The entries are '+answer.join(', ')+'.');}
    else if(f==='repair'){prompt=b('定義域 '+list([n,n+1])+'，有序對 '+[[n,c],[n,c+m]].map(pair).join('、')+'。只刪一對、加一對以修成函數。填上你刪除和加入的有序對。','Domain '+list([n,n+1])+', pairs '+[[n,c],[n,c+m]].map(pair).join(', ')+'. Repair by deleting one pair and adding one pair. Give both ordered pairs.');fields=[b('刪除','Delete'),b('加入','Add')];answer=[pair([n,c]),pair([n+1,0])];check=a=>{const d=T.parsePair(a[0]),p=T.parsePair(a[1]);return !!(d&&p&&eq(d[0],n)&&(eq(d[1],c)||eq(d[1],c+m))&&eq(p[0],n+1));};solution=b('保留輸入 '+n+' 的其中一個輸出。為 '+(n+1)+' 加入任一個輸出。','Retain one output for '+n+'. Add any one output for '+(n+1)+'.');}
    else{const value=m*n+c;prompt=b('表中只有 ('+(n-1)+','+(value-m)+') 和 ('+(n+1)+','+(value+m)+')。若給定一次函數，x = '+n+' 的輸出是多少？若只給這兩對，能唯一決定嗎（yes/no）？','The only pairs given are ('+(n-1)+','+(value-m)+') and ('+(n+1)+','+(value+m)+'). Assuming an affine rule, find the output at '+n+'. Do these pairs alone determine it (yes/no)?');fields=[b('一次規則的輸出','Affine output'),b('只用兩對（yes/no）','Pairs alone (yes/no)')];answer=[value,'no'];check=a=>eq(a[0],value)&&['no','否'].includes(a[1].trim().toLowerCase());solution=b('一次規則下中間值是 '+value+'。沒有規則時亦可能取其他值。','The affine midpoint value is '+value+'. Without a rule other values are possible.');}
    hint=b('逐一核對每個指定輸入，以及題目有否提供規則。','Check each admitted input and whether a rule is actually given.');
    return {family:f,prompt,fields,answer,solution,hint,grade:a=>Array.isArray(a)&&a.length===fields.length&&(check?check(a.map(String)):answer.every((v,i)=>eq(v,a[i])))};
  }
  (root.S4Functions||={})[1]=T.section(1,'3.1-functions',b('函數的基本概念','Basic concepts of functions'),[relation,ruleBoard],banks,practice);
  if(typeof module!=='undefined')module.exports={relation,ruleBoard,result,practice,banks};
})(globalThis);
