(function(root){
  'use strict';
  const H=root.S4EquationTools,{G,M,N,C,V,b,q,add,sub,mul,div,eq,str,val,num,fmt,note,ev,formula,row,sel,field,rev,lines,label,numberLine,rootSetOK,rnd,pick,section}=H;
  const kindNames={distinct:b('兩個相異實根','Two distinct real roots'),repeated:b('一個二重實根','One repeated real root'),none:b('沒有實根','No real roots'),real:b('至少一個實根','At least one real root')};
  const cmp=(a,d)=>{const z=sub(a,d)[0];return z<0n?-1:z>0n?1:0;};
  const bounded=v=>{const n=q(v);return n&&Math.abs(val(n))<=10000?n:null;};
  function nature(a,b,c){
    if(eq(a,0))return {kind:eq(b,0)?eq(c,0)?'identity':'contradiction':'linear',D:null};
    const D=sub(mul(b,b),mul(4,mul(a,c))),sign=cmp(D,0);
    return {D,kind:sign===0?'repeated':sign<0?'none':'distinct'};
  }
  function poly(a,b,c){
    const terms=[[a,'x²'],[b,'x'],[c,'']].filter(([s])=>!eq(s,0));
    return terms.map(([s,x],i)=>{const neg=cmp(s,0)<0,v=neg?mul(-1,s):q(s);return (neg?(i?' − ':'−'):i?' + ':'')+(x&&eq(v,1)?'':str(v))+x;}).join('')||'0';
  }
  const initial=()=>({a:'2',b:'-8',c:'6',p:'0',t:'4',pin:null,check:''});
  function boardAct(s,k,v){
    if(['a','b','c','p','t'].includes(k))return {...s,[k]:String(v),check:''};
    if(k==='pin')return s.pin?{...s,pin:null}:['a','b','c'].every(k=>bounded(s[k]))?{...s,pin:[s.a,s.b,s.c]}:s;
    if(k==='check')return {...s,check:'trial'};
    if(k==='flip')return ['a','b','c'].every(k=>bounded(s[k]))?{...s,...Object.fromEntries(['a','b','c'].map(k=>[k,str(mul(-1,s[k]))])),check:''}:s;
    return s;
  }
  const zeroAt=(a,b,c,x)=>add(mul(x,add(mul(a,x),b)),c);
  function squareRoot(v){
    const intRoot=n=>{if(n<2n)return n;let x=n,y=(x+1n)/2n;while(y<x){x=y;y=(x+n/x)/2n;}return x;};
    const n=intRoot(v[0]),d=intRoot(v[1]);return n*n===v[0]&&d*d===v[1]?N.frac(n,d):null;
  }
  function rootData(a,b,c){
    const h=nature(a,b,c);if(!h.D)return h.kind==='linear'?[{value:val(div(mul(-1,c),b)),text:str(div(mul(-1,c),b))}]:[];
    if(h.kind==='none')return [];const sd=squareRoot(h.D),signs=h.kind==='repeated'?[1]:[-1,1];
    return signs.map(sign=>{const exact=sd&&div(add(mul(-1,b),mul(sign,sd)),mul(2,a)),value=exact?val(exact):(-val(q(b))+sign*Math.sqrt(val(h.D)))/(2*val(q(a)));
      return {value,text:exact?str(exact):'≈ '+num(G.round(value,4))};}).sort((l,r)=>l.value-r.value);
  }
  function candidates(s,u,show){const pts=[];for(const [k,tag,y] of [['p','P',26],['t','Q',55]])if(bounded(s[k]))pts.push({v:val(q(s[k])),tag,y,drag:k,c:k==='p'?C.teal:C.purple,aria:u.t('候選位置','Proposed root')+' '+tag});
    if(show&&[s.a,s.b,s.c].every(bounded))rootData(s.a,s.b,s.c).forEach((r,i)=>pts.push({v:r.value,tag:'',y:65,c:C.orange}));return pts;}
  const cpoints=s=>bounded(s.c)?[{v:val(q(s.c)),tag:'c',drag:'c',y:45,aria:'c',c:C.blue}]:[];
  const cleanUI={t:(z,e)=>e,svg:()=>''};
  const verdict={...kindNames,linear:b('一次方程','A linear equation'),identity:b('恆等式','An identity'),contradiction:b('矛盾','A contradiction')};
  const rootLab={title:b('改變常數，追蹤相遇的根','Change the constant and track the meeting roots'),initial,act:boardAct,fromDragStart:true,
    move(s,key,xy){const pts=key==='c'?cpoints(s):candidates(s,cleanUI,false),axis=numberLine(cleanUI,pts,[]),raw=axis.at(xy[0]);let n=String(G.clamp(Math.round(raw*4)/4,-10000,10000));
      if(key==='c'&&bounded(s.a)&&!eq(s.a,0)&&bounded(s.b)){const bound=div(mul(s.b,s.b),mul(4,s.a));if(Math.abs(val(bound)-raw)<.15)n=str(bound);}
      return boardAct(s,key,n);
    },
    render(s,u){const valid=[s.a,s.b,s.c].every(bounded),g=valid&&nature(s.a,s.b,s.c);
      let fig=valid?u.math(fmt(poly(s.a,s.b,s.c)+' = 0'),true):'';
      const proposed=candidates(s,u,false);fig+=numberLine(u,proposed,b('候選根的數線','Proposed positions on the x-axis')).html;
      if(u.visible('roots')&&valid){const r=rootData(s.a,s.b,s.c);
        if(r.length)fig+=numberLine(u,r.map((d,i)=>({v:d.value,tag:'x'+(i+1),y:25+i*21,c:C.orange})),b('已核對實根的數線','Verified real roots')).html;}
      fig+=numberLine(u,cpoints(s),b('常數項的調節數線','Adjust the constant on its own scale')).html;
      let ctl=note(u,'只改常數，兩個不同的實根會在哪裏相遇？再移過相遇點會怎樣？拖動 P、Q 作預測。','Can changing only the constant make two different real roots meet or disappear? Place P and Q where you predict the roots will be.');
      for(const [key,title] of [['a','a'],['b','b'],['c','c'],['p','P'],['t','Q']])ctl+=field(key,title,s[key]);
      ctl+=row(u.button('check',b('代入兩個猜想','Test both proposals')),u.button('pin',s.pin?b('解除固定','Clear pinned equation'):b('固定此方程','Pin this equation')),u.button('flip',b('兩邊乘 −1','Multiply both sides by −1')));
      if(!valid)ctl+=note(u,'係數請輸入絕對值不超過 10000 的有理數。','Enter rational coefficients with magnitude at most 10000.');
      if(s.pin)ctl+=formula(u,'pinned',poly(...s.pin)+' = 0');
      if(s.check&&valid){if([s.p,s.t].every(bounded))ctl+=ev(u,'trial','P、Q 代入左方分別得 '+[s.p,s.t].map(v=>str(zeroAt(s.a,s.b,s.c,v))).join('、')+'。','The left side at P and Q gives '+[s.p,s.t].map(v=>str(zeroAt(s.a,s.b,s.c,v))).join(', ')+'.');else ctl+=note(u,'兩個位置都要輸入有理數。','Enter rational values for both proposals.');}
      let out=row(...[['coef','簡化係數','Collected coefficients'],['D','根號內的數 D','Discriminant D'],['sign','D 的符號','Sign of D'],['kind','根的性質','Nature of roots'],['roots','實根位置','Real root positions']].map(a=>rev(u,...a)));
      if(valid){if(u.visible('coef'))out+=formula(u,'coef','(a, b, c) = ('+[s.a,s.b,s.c].map(v=>str(q(v))).join(', ')+')');
        if(u.visible('D'))out+=g.D?formula(u,'D','D = ('+s.b+')² − 4 × ('+s.a+') × ('+s.c+') = '+str(g.D)):ev(u,'D','a = 0，方程不屬二次，不用二次判別式。','With a = 0 this is outside the quadratic discriminant test.');
        if(u.visible('sign')&&g.D)out+=formula(u,'sign','D '+(cmp(g.D,0)>0?'>':cmp(g.D,0)<0?'<':'=')+' 0');
        if(u.visible('kind'))out+=ev(u,'kind',...verdict[g.kind]);if(u.visible('roots')){const r=rootData(s.a,s.b,s.c);
          out+=r.length?ev(u,'roots','實根：'+r.map(d=>d.text).join('、'),'Real roots: '+r.map(d=>d.text).join(', ')):ev(u,'roots',g.kind==='identity'?'每個實數都是解。':'沒有實根。',g.kind==='identity'?'Every real number is a solution.':'No real roots.');}}
      return G.workspace(fig,ctl)+out;
    }};
  const specs={constant:{type:'c',a:2,b:-8,shift:0,hole:null},leading:{type:'a',b:-6,c:1,hole:0},both:{type:'b',a:1,c:4,hole:null},excluded:{type:'c',a:1,b:-6,shift:2,hole:2}};
  const coeffAt=(f,k)=>f.type==='c'?[f.a,f.b,add(k,f.shift)]:f.type==='a'?[k,f.b,f.c]:[f.a,k,f.c];
  function familyText(f){
    if(f.type==='a')return 'kx²'+(f.b<0?' − ':' + ')+(Math.abs(f.b)===1?'':Math.abs(f.b))+'x'+(f.c<0?' − ':' + ')+Math.abs(f.c)+' = 0';
    if(f.type==='b')return poly(f.a,0,0)+' + kx'+(f.c<0?' − ':' + ')+Math.abs(f.c)+' = 0';
    return poly(f.a,f.b,0)+' + k'+(f.shift?(f.shift<0?' − ':' + ')+Math.abs(f.shift):'')+' = 0';
  }
  function unique(xs){return xs.map(q).sort(cmp).filter((v,i,a)=>!i||cmp(v,a[i-1])!==0);}
  function breaks(f){
    if(f.type==='b'){const n=squareRoot(mul(4,mul(f.a,f.c)));return unique([mul(-1,n),n]);}
    const edge=f.type==='a'?div(mul(f.b,f.b),mul(4,f.c)):sub(div(mul(f.b,f.b),mul(4,f.a)),f.shift);return unique([edge,...(f.hole===null?[]:[f.hole])]);
  }
  const status=(f,k)=>f.hole!==null&&eq(k,f.hole)?'excluded':nature(...coeffAt(f,k)).kind;
  const accepts=(f,kind,k)=>{const v=status(f,k);return kind==='real'?v==='repeated'||v==='distinct':v===kind;};
  const samples=cuts=>cuts.length?[sub(cuts[0],1),...cuts.flatMap((x,i)=>i+1<cuts.length?[x,div(add(x,cuts[i+1]),2)]:[x,add(x,1)])]:[q(0)];
  function describe(cuts,flags){
    const chunk=[];for(let i=0;i<flags.length;i++){if(!flags[i])continue;let j=i;while(j+1<flags.length&&flags[j+1])j++;
      if(i===j&&i%2)chunk.push('{'+str(cuts[(i-1)/2])+'}');
      else {const lo=i===0?'−∞':str(cuts[Math.floor((i-1)/2)]),hi=j===2*cuts.length?'∞':str(cuts[Math.floor(j/2)]);
        chunk.push((i%2?'[':'(')+lo+', '+hi+(j%2?']':')'));}i=j;}return chunk.join(' ∪ ')||'∅';
  }
  function region(f,kind){const c=breaks(f);return describe(c,samples(c).map(x=>accepts(f,kind,x)));}
  function readRegion(raw){
    const s=String(raw??'').normalize('NFKC').replace(/−/g,'-').toLowerCase().replace(/(?:infinity|infty|inf)/g,'∞').replace(/<=/g,'≤').replace(/>=/g,'≥').replace(/!=|<>/g,'≠').replace(/(?:\\setminus|∖|\\|except)\s*\{\s*([^}]+)\}/g,(_,members)=>members.split(',').map(n=>'&k≠'+n).join('')).replace(/except\s+([+-]?\d+(?:\/\d+)?)/g,'&k≠$1').replace(/(?:\b(?:and|except)\b|且|及)/g,'&').replace(/\s*(?:\bor\b|\bunion\b|或|∪|\bu\b)\s*/g,'|').replace(/\s/g,'').replace(/^[kt]∈/,'');
    if(!s||s.length>180)return null;if(['∅','empty','none','{}'].includes(s))return {cuts:[],test:()=>false};
    const cuts=[],atoms=[];const boundary=t=>{const x=q(t);if(!x)throw 0;cuts.push(x);return x;};
    const comp=(token,test)=>{const edge=boundary(token);return x=>test(cmp(x,edge));};
    const signPred=sign=>n=>({'<':n<0,'>':n>0,'≤':n<=0,'≥':n>=0,'=':n===0,'≠':n!==0})[sign];
    try{for(const part of s.split('|')){
      const exprs=part.replace(/(,|;)(?=[kt]≠)/,'&').split('&'),tests=[];for(const atom of exprs){if(atom==='r'||atom==='ℝ'){tests.push(()=>true);continue;}let m;
        if((m=atom.match(/^([[(])([^,]+),([^,]+)([\])])$/))){const lower=m[2]==='-∞'?null:boundary(m[2]),upper=m[3]==='∞'||m[3]==='+∞'?null:boundary(m[3]);
          if((!lower&&m[1]!=='(')||(!upper&&m[4]!==')')||(lower&&upper&&cmp(lower,upper)>0))throw 0;
          tests.push(x=>(!lower||cmp(x,lower)>(m[1]==='['?-1:0))&&(!upper||cmp(x,upper)<(m[4]===']'?1:0)));continue;}
        if((m=atom.match(/^\{([^}]+)\}$/))){const vs=m[1].split(',').map(boundary);tests.push(x=>vs.some(y=>eq(x,y)));continue;}
        if((m=atom.match(/^([kt])([<>≤≥=≠])(.+)$/))){tests.push(comp(m[3],signPred(m[2])));continue;}
        if((m=atom.match(/^([^<>≤≥=≠]+)([<>≤≥=≠])[kt](?:([<>≤≥=≠])(.+))?$/))){const l=boundary(m[1]),r=m[4]&&boundary(m[4]);tests.push(x=>signPred(m[2])(cmp(l,x))&&(!r||signPred(m[3])(cmp(x,r))));continue;}
        throw 0;
      }atoms.push(x=>tests.every(fn=>fn(x)));}return {cuts:unique(cuts),test:x=>atoms.some(fn=>fn(x))};
    }catch{return null;}
  }
  function regionOK(raw,f,kind){const r=readRegion(raw);return !!r&&samples(unique(breaks(f).concat(r.cuts))).every(x=>r.test(x)===accepts(f,kind,x));}
  const names={constant:b('移動常數','Vary the constant'),leading:b('首項係數可降為零，限定 k ≠ 0','Leading coefficient can vanish; k ≠ 0'),both:b('移動一次係數','Vary the linear coefficient'),excluded:b('另有限制 k ≠ 2','An additional restriction k ≠ 2')};
  const rangeInit=()=>({family:'leading',goal:'real',left:'0',right:'6',parts:[],w:'1',check:''});
  function draftCuts(s){return unique([s.left,s.right].filter(x=>x.trim()).map(bounded).filter(Boolean));}
  function rangeAct(s,k,v){
    if(k==='family')return {...rangeInit(),family:v,goal:s.goal};
    if(k==='goal'||k==='w')return {...s,[k]:v,check:''};if(k==='left'||k==='right')return {...s,[k]:String(v),parts:[],check:''};
    if(k==='toggle'){const n=+v;return {...s,parts:s.parts.includes(n)?s.parts.filter(i=>i!==n):s.parts.concat(n),check:''};}
    if(k==='test')return {...s,check:v};return s;
  }
  function rangeDetails(s){const cs=draftCuts(s),pts=samples(cs),flags=pts.map((_,i)=>s.parts.includes(i));return {cs,pts,flags,text:describe(cs,flags)};}
  function paramLine(s,u){
    const d=rangeDetails(s),edges=Array.from({length:d.cs.length+2},(_,i)=>26+380*i/(d.cs.length+1)),y=51;
    let svg=lines(24,y,407,y,C.ink)+label(22,79,'−∞',C.muted,13)+label(409,79,'∞',C.muted,13);
    const tag=(i,body,desc)=>'<g data-lab-action="toggle" data-value="'+i+'" tabindex="0" role="button" aria-pressed="'+s.parts.includes(i)+'" aria-label="'+M.escape(desc)+'" style="cursor:pointer">'+body+'</g>';
    for(let i=0;i+1<edges.length;i++){const a=edges[i],b=edges[i+1];svg+=tag(2*i,'<rect x="'+a+'" y="32" width="'+(b-a)+'" height="39" fill="transparent"/>'+lines(a,y,b,y,s.parts.includes(2*i)?C.teal:C.thin,s.parts.includes(2*i)?7:3),u.t('區間','Interval')+' '+(i+1));}
    d.cs.forEach((n,i)=>{const px=edges[i+1],selected=s.parts.includes(2*i+1);svg+=tag(2*i+1,'<circle cx="'+px+'" cy="51" r="12" fill="transparent"/><circle cx="'+px+'" cy="51" r="6.5" stroke="'+C.teal+'" stroke-width="2" fill="'+(selected?C.teal:C.paper)+'"/>',u.t('端點','Endpoint')+' '+str(n))+label(px,i%2?19:84,'K'+(i+1),C.muted,14);});
    return u.svg(svg,b('可標記區間及端點的參數線','Mark intervals and endpoints on the parameter line'),432,102,'group')+note(u,'參數集分區示意（不按比例）。','Parameter-set partitions (not to scale).')+(d.cs.length?u.math(fmt(d.cs.map((v,i)=>'K'+(i+1)+' = '+str(v)).join('　 '))):'');
  }
  const rangeLab={title:b('在參數線上標記整個解集','Mark the full admissible parameter set'),initial:rangeInit,act:rangeAct,
    render(s,u){const f=specs[s.family],d=rangeDetails(s),goal=kindNames[s.goal],w=bounded(s.w);
      const fig=u.math(fmt(familyText(f)),true)+(f.hole!==null?u.math(fmt('k ≠ '+f.hole)):'')+paramLine(s,u)+u.math(fmt('k ∈ '+d.text));
      let ctl=note(u,'自訂分界值。按區間選取整段，按圓點決定端點是否包括，可留下缺口。','Set your own boundaries. Select intervals and individual endpoint circles to include them in your proposed set.')+sel(u,'family',b('方程族','Equation family'),s.family,Object.entries(names))+sel(u,'goal',b('要求的根','Required roots'),s.goal,Object.entries(kindNames))+
        field('left',u.t('第一分界值','First cut'),s.left)+field('right',u.t('第二分界值，可留空','Second cut (optional)'),s.right);
      const cuts=['−∞',...d.cs.map(str),'∞'];ctl+=row(...d.pts.map((_,i)=>u.button('toggle',i%2?'{'+cuts[(i+1)/2]+'}':'('+cuts[i/2]+', '+cuts[i/2+1]+')',String(i),s.parts.includes(i))));
      ctl+=field('w',u.t('測試一個參數值','Test a parameter value'),s.w)+row(u.button('test',b('檢驗測試值','Test this value'),'w'),u.button('test',b('檢驗已標範圍','Test my marked set'),'set'));
      if(s.check==='w'&&w){const h=nature(...coeffAt(f,w)),allowed=accepts(f,s.goal,w),type=status(f,w);
        ctl+=ev(u,'w',type==='excluded'?'這個值違反題設限制。'+(h.kind==='linear'?'代入原式是一次方程。':''):'代入得'+verdict[h.kind][0]+'，'+(allowed?'符合':'不符合')+'要求。',type==='excluded'?'This value is excluded by the stated restriction.'+(h.kind==='linear'?' Substitution gives a linear equation.':''):'Substitution gives '+verdict[h.kind][1].toLowerCase()+'. It '+(allowed?'meets':'fails')+' the requirement.');
      }else if(s.check==='w')ctl+=note(u,'請輸入可測試的有理數。','Enter a rational witness.');
      if(s.check==='set'){const ok=regionOK(d.text,f,s.goal);ctl+=ev(u,'set',ok?'已標範圍正確。':'檢查每個區間、分界值及題設排除的值。',ok?'Your marked set is correct.':'Test the intervals, the boundary points and every stated exclusion.');}
      let rs=row(rev(u,'test-rule','判別式條件','Discriminant condition'),rev(u,'range','完整參數範圍','Full parameter set'));
      if(u.visible('test-rule'))rs+=formula(u,'test-rule','D = '+(f.type==='a'?num(f.b*f.b)+' − '+num(4*f.c)+'k':f.type==='b'?'k² − '+num(4*f.a*f.c):num(f.b*f.b)+' − '+num(4*f.a)+'(k'+(f.shift?' + '+f.shift:'')+')')+' '+({real:'≥',distinct:'>',repeated:'=',none:'<'})[s.goal]+' 0');
      if(u.visible('range'))rs+=formula(u,'range','k ∈ '+region(f,s.goal));return G.workspace(fig,ctl)+rs;
    }};
  const banks=[['collect','sign'],['one-boundary','two-boundaries'],['degree-hole','explicit-hole']];
  const witnessNames={included:b('符合條件','Admissible'),excluded:b('題設排除','Excluded by the stated restriction'),fails:b('不具所需的根','Fails the root requirement')};
  function practice(r,l,family=pick(r,banks[l]),first=false){
    const p={family};let f;
    if(l===0){
      const a=first?2:pick(r,[-3,-2,-1,1,2,3]),h=first?2:rnd(r,-4,4),c=a*h*h+(family==='sign'?0:first?-2:rnd(r,-5,5)),bb=-2*a*h,shift=first?3:pick(r,[-3,-2,1,2,4]);
      const eqn=poly(a,bb,c+shift)+' = '+num(shift),g=nature(a,bb,c);
      p.prompt=b(eqn+'。以原左方減右方作標準式，求判別式 D，再判斷根的性質。',eqn+'. Use the original left side minus the right for standard form. Find D and classify the roots.');
      p.fields=[b('判別式 D','Discriminant D'),b('根的性質','Nature of roots')];p.fieldChoices={1:Object.entries(kindNames).filter(([k])=>k!=='real')};p.answer=[str(g.D),g.kind];
      p.grade=a=>Array.isArray(a)&&eq(a[0],g.D)&&a[1]===g.kind;
      p.diagnose=x=>x?.[1]==='none'&&g.kind==='repeated'?b('D = 0 時，兩個公式分支在同一個實數相遇。','At D = 0 the two formula branches meet at one real number.'):p.hint;
      p.solution=b('左減右的 (a, b, c) = ('+[a,bb,c].map(num).join(', ')+')。D = '+str(g.D)+'，'+kindNames[g.kind][0]+'。','The coefficient triple is ('+[a,bb,c].map(num).join(', ')+'). D = '+str(g.D)+', giving '+kindNames[g.kind][1].toLowerCase()+'.');
    }else if(l===1){
      if(family==='two-boundaries'){const a=first?1:rnd(r,1,4),n=first?2:rnd(r,1,6);f={type:'b',a,c:a*n*n,hole:null};}
      else {f={type:'c',a:first?2:pick(r,[-4,-3,-2,1,2,3]),b:first?-6:pick(r,[-1,1])*rnd(r,2,9),shift:first?0:rnd(r,-3,3),hole:null};}
      const edges=breaks(f),rr=edges.map(k=>str(div(mul(-1,coeffAt(f,k)[1]),mul(2,coeffAt(f,k)[0])))),target=edges[0];
      p.prompt=b(familyText(f)+'。列出所有令方程有二重實根的 k（可用逗號分隔）。再求最小的這個 k 所對應的二重根 x。',
        familyText(f)+'. List every value of k giving a repeated real root, separated by commas. Then find that root x when k is the least of those values.');
      p.fields=[b('全部 k 值','All values of k'),b('最小 k 對應的根 x','Repeated x at the least k')];p.answer=[edges.map(str).join(','),rr[0]];
      p.grade=x=>Array.isArray(x)&&rootSetOK(x[0],edges)&&eq(x[1],rr[0]);
      p.diagnose=x=>family==='two-boundaries'&&H.fractionSet(x?.[0])?.length===1?b('k² 的正、負兩種 k 都要檢查。','Check both signs of k when solving for k².'):p.hint;
      p.solution=b('令 D = 0 得 k = '+edges.map(str).join(' 或 ')+'。在 k = '+str(target)+' 時，x = −b/(2a) = '+rr[0]+'。',
        'D = 0 gives k = '+edges.map(str).join(' or ')+'. At k = '+str(target)+', x = −b/(2a) = '+rr[0]+'.');
    }else{
      if(family==='degree-hole')f={type:'a',b:first?-6:pick(r,[-1,1])*rnd(r,2,9),c:first?1:pick(r,[-3,-2,-1,1,2,3]),hole:0};
      else {f={type:'c',a:first?1:pick(r,[-3,-1,1,2,3]),b:first?-6:rnd(r,-8,8),shift:first?2:rnd(r,-4,4),hole:0};
        const edge=sub(div(mul(f.b,f.b),mul(4,f.a)),f.shift);f.hole=first?2:(f.a>0?Math.floor(val(edge))-rnd(r,1,4):Math.ceil(val(edge))+rnd(r,1,4));}
      const goal=first?(family==='degree-hole'?'real':'distinct'):pick(r,['distinct','real']),cs=breaks(f),w=first?q(f.hole):pick(r,samples(cs)),type=status(f,w),answer=type==='excluded'?'excluded':accepts(f,goal,w)?'included':'fails',sign=goal==='real'?'≥':'>';
      const eqn=familyText(f)+', k ≠ '+num(f.hole);
      p.prompt=b(eqn+'。求使方程有'+kindNames[goal][0]+'的完整 k 範圍（可用不等式、區間、∪、and 或 ≠）。選判別式條件，再檢驗 k = '+str(w)+'。',eqn+'. Find the full set of k giving '+kindNames[goal][1].toLowerCase()+'. Use inequalities or intervals; unions, and, and ≠ are allowed. Select the discriminant condition and test k = '+str(w)+'.');
      p.fields=[b('參數範圍','Parameter set'),b('判別式條件','Discriminant condition'),b('測試值結果','Specified witness')];
      p.fieldChoices={1:['>','≥','=','≤','<'].map(s=>[s,'D '+s+' 0']),2:Object.entries(witnessNames)};p.answer=[region(f,goal),sign,answer];
      p.grade=x=>Array.isArray(x)&&regionOK(x[0],f,goal)&&x[1]===sign&&x[2]===answer;
      p.diagnose=x=>{const r=readRegion(x?.[0]);if(r&&r.test(q(f.hole)))return b('你的範圍仍包括題目排除的 k。','Your set includes the explicitly excluded parameter.');const edge=cs.find(v=>!eq(v,f.hole));if(r&&edge&&r.test(edge)!==accepts(f,goal,edge))return b('檢查 D = 0 時是否符合這個題目的要求。','Check whether D = 0 meets this particular root requirement.');return p.hint;};
      p.solution=b('由 D '+sign+' 0 及 k ≠ '+num(f.hole)+' 得 k ∈ '+p.answer[0]+'。測試值 '+str(w)+'：'+witnessNames[answer][0]+'。',
        'D '+sign+' 0 together with k ≠ '+num(f.hole)+' gives k ∈ '+p.answer[0]+'. The test value '+str(w)+' is '+witnessNames[answer][1].toLowerCase()+'.');
    }
    p.hint=b('先移項成標準式，核對首項非零，再使用 D = b² − 4ac；參數題還要保留所有限制。','Collect standard form and check the leading coefficient before using D = b² − 4ac. Keep any parameter exclusions.');
    return p;
  }
  const five=section(5,'1.5-nature-of-roots',b('根的性質','Nature of the roots'),[rootLab,rangeLab],banks,practice);
  (root.S4Quadratics||={})[5]=five;if(typeof module!=='undefined'&&module.exports)module.exports={five,nature,rootData,coeffAt,familyText,breaks,accepts,status,samples,specs,region,regionOK,readRegion,describe,rangeDetails,banks,practice,poly};
})(globalThis);
