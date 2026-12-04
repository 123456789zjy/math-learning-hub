(function(root){
  'use strict';
  const T=root.S4LineTools;
  const {b,q,add,sub,mul,eq,val,str,G,C,P,ev,form,field,note,row,rev,sel}=T;
  const polynomial=(a,b,c,v)=>T.expression([a,b,c],[v+'²',v,'']);
  const evaluate=([a,b,c],t)=>add(mul(add(mul(a,t),b),t),c);
  function expansion(s,pos){
    const {a,b,c,k,d}=s;
    return pos==='in'?[mul(a,mul(k,k)),mul(k,add(mul(2,mul(a,d)),b)),evaluate([a,b,c],d)]:[mul(k,a),mul(k,b),add(mul(k,c),d)];
  }
  function expression(s,arg){const term=T.expression([s.k,s.d],[arg,'']);return s.pos==='in'?'f('+term+')':T.expression([s.k,s.d],['f('+arg+')','']);}
  const origin=()=>({a:'1',b:'-2',c:'3',k:'1',d:'1',t:'1',pos:'in',error:false});
  function set(s,k,v){
    if(k==='pos')return {...s,pos:v};
    if(k==='token'){const [a,b]=v.split(',');return {...s,k:a,d:b};}
    if(['a','b','c','k','d','t'].includes(k))return T.small(v)&&Math.abs(val(v))<=20?{...s,[k]:str(v),error:false}:{...s,error:true};
    return s;
  }
  const board={title:b('運算放在輸入還是輸出？','Operate on input or output?'),initial:origin,act:set,
    move(s,k,xy){return k==='card'?set(s,'pos',xy[0]<220?'in':'out'):s;},
    render(s,u){const input=T.expression([s.k,s.d],['t','']),applied=evaluate([0,s.k,s.d],s.t),rule=polynomial(s.a,s.b,s.c,'x');
      const cx=s.pos==='in'?95:340,labels=[u.t('輸入','Input'),u.t('函數','Function'),u.t('輸出','Output')];
      const svg=u.svg('<rect x="12" y="31" width="155" height="92" fill="#e4f2ee" rx="12"/><rect x="270" y="31" width="155" height="92" fill="#e4edf8" rx="12"/>'+
        [[90,labels[0]],[216,labels[1]],[348,labels[2]]].map(([x,txt])=>'<text x="'+x+'" y="25" text-anchor="middle" font-size="14">'+T.M.escape(txt)+'</text>').join('')+
        '<text x="218" y="88" text-anchor="middle" font-size="22">→ f →</text><g data-lab-point="card" data-x="'+cx+'" data-y="81" data-step="260" tabindex="0" role="button" aria-label="'+u.t('移動運算卡','Move operation card')+'" style="touch-action:none;cursor:grab"><rect x="'+(cx-58)+'" y="58" width="116" height="46" fill="#fff" stroke="#136f68" stroke-width="2" rx="8"/><text x="'+cx+'" y="88" text-anchor="middle">'+T.M.escape(T.expression([s.k,s.d],['□','']))+'</text></g>',b('把運算卡拖到函數前或後','Drag the operation before or after f'),440,140,'group');
      let pic=svg+u.math(T.fmt('f(x) = '+rule+'　　'+expression(s,'t')));
      if(u.visible('sub')){const term=s.pos==='in'?'('+input+')':'t',raw=T.expression([s.a,s.b,s.c],[term+'²',term,'']);
        pic+=form(u,'sub',s.pos==='in'?raw:T.expression([s.k,s.d],['('+raw+')','']));}
      const coeff=expansion(s,s.pos),alt=expansion(s,s.pos==='in'?'out':'in');
      if(u.visible('expand'))pic+=form(u,'expand',expression(s,'t')+' = '+polynomial(...coeff,'t'));
      if(u.visible('evaluate')){const inside=s.pos==='in'?applied:s.t,terms=[mul(s.a,mul(inside,inside)),mul(s.b,inside),s.c];
        pic+=form(u,'evaluate','t = '+s.t+'　 f('+str(inside)+') = ('+terms.map(str).join(') + (')+')　 '+expression(s,'t')+' = '+str(evaluate(coeff,s.t)));}
      if(u.visible('compare')){pic+=form(u,'compare',polynomial(...coeff,'t')+'　 |　 '+polynomial(...alt,'t'));
        pic+=form(u,'values','t = '+s.t+'　 '+str(evaluate(coeff,s.t))+'　 |　 '+str(evaluate(alt,s.t)));
        const identical=coeff.every((n,i)=>eq(n,alt[i]));
        pic+=ev(u,'identity',identical?'三個係數都相同，因此對所有 t 相等。':'兩式的係數不同；即使某次代入相等，亦非恆等。',identical?'All three coefficients agree, so the expressions agree for every t.':'Their coefficients differ. Equality at a particular input does not establish an identity.');}
      let ctl=note(u,'把同一張運算卡拖到 f 前後。若 t = 1 時得到相同答案，另一個 t 也一樣嗎？','Move the same operation card across f. If both positions agree at t = 1, will they still agree at another input?')+
        sel(u,'pos',b('運算位置','Operation position'),s.pos,[['in',b('函數前','Before f')],['out',b('函數後','After f')]])+
        row(u.button('token',['2t','2t'],'2,0'),u.button('token',['t + 1','t + 1'],'1,1'),u.button('token',['−2','−2'],'0,-2'),u.button('token',['t','t'],'1,0'))+
        field('k','k　(k□ + d)',s.k)+field('d','d　(k□ + d)',s.d)+field('t',u.t('代入 t','Test t'),s.t)+
        rev(u,'coeff','調整原函數係數','Edit function coefficients');
      if(u.visible('coeff'))ctl+=['a','b','c'].map(k=>field(k,k+'　(ax² + bx + c)',s[k])).join('');
      if(s.error)ctl+=note(u,'請輸入 −20 至 20 的有理數。','Enter a rational number between −20 and 20.');
      ctl+=row(rev(u,'sub','顯示括號','Show brackets'),rev(u,'expand','整理同類項','Collect coefficients'),rev(u,'evaluate','逐項代入','Evaluate each term'),rev(u,'compare','比較兩種位置','Compare both positions'));return G.workspace(pic,ctl);}
  };
  const targetStart=()=>({h:2,c:1,y:5,side:'all',guess:'',checked:false});
  const admissible=(s,t)=>s.side==='all'||t>=s.h;
  function roots(s){const delta=s.y-s.c;if(delta<0)return [];const a=Math.sqrt(delta);return [...new Set([s.h-a,s.h+a])].filter(t=>admissible(s,t));}
  const rootText=(h,n,sign)=>Number.isInteger(Math.sqrt(n))?String(h+sign*Math.sqrt(n)):(h===0?'':h+' ')+(sign===-1?'− ':h===0?'':'+ ')+'√'+n;
  const labels=s=>roots(s).map(t=>rootText(s.h,s.y-s.c,t<s.h?-1:1));
  const editTarget=(s,k,v)=>k==='check'?{...s,checked:true}:k==='guess'?{...s,guess:v,checked:false}:['h','c','y','side'].includes(k)?{...s,[k]:k==='side'?v:Number(v),checked:false}:s;
  function exactCandidate(raw){
    const token=String(raw).trim().replace(/\s/g,'').replace(/[−–]/g,'-').replace(/sqrt\((\d+)\)/i,'√$1');
    if(q(token))return str(token);
    const parts=token.match(/^(?:([+-]?(?:\d+(?:\.\d+)?|\d+\/\d+))(?=[+-]))?([+-]?)(\d+(?:\/\d+)?|\d*\.\d+)?\*?√(\d{1,6})$/);
    if(!parts)return null;
    const offset=q(parts[1]||0),coef=q((parts[2]||'')+(parts[3]||'1'));if(!offset||!coef)return null;
    let rad=Number(parts[4]),scale=1;
    if(rad===0||eq(coef,0))return str(offset);
    for(let factor=2;factor*factor<=rad;factor++)while(rad%(factor*factor)===0){scale*=factor;rad/=factor*factor;}
    const simplified=mul(scale,coef);
    return rad===1?str(add(offset,simplified)):[str(offset),str(simplified),rad].join(':');
  }
  function rootSetOK(raw,expected){
    const s=String(raw??'').trim().replace(/^\{(.*)\}$/,'$1');if(!expected.length)return ['none','沒有','無','∅','empty'].includes(s.toLowerCase());
    const entries=s.split(/[,，、]/).map(exactCandidate);
    return entries.every(x=>x!==null)&&entries.length===expected.length&&expected.every(n=>entries.includes(exactCandidate(n)));
  }
  const targetView=()=>T.frame(.66);
  const inverse={title:b('由輸出尋找全部輸入','Find every input for a target output'),initial:targetStart,act:editTarget,
    move(s,k,p){return k==='y'?editTarget(s,'y',Math.round(G.clamp(targetView().world(p)[1],-4,8))):s;},
    render(s,u){const v=targetView();let path='';
      for(let j=0;j<=450;j++){const x=v.bounds.xmin+(v.bounds.xmax-v.bounds.xmin)*j/450,y=(x-s.h)**2+s.c;if(!admissible(s,x)||y>v.bounds.ymax)continue;path+=(path?'L':'M')+v.point([x,y]).join(' ')+' ';}
      const shape='<path d="'+path+'" stroke="'+C.blue+'" fill="none" stroke-width="2.6"/>'+G.line(v,[v.bounds.xmin,s.y],[v.bounds.xmax,s.y],C.orange,2,'6 4');
      const marks=[{p:[-7,s.y],drag:'y',name:'Y',color:C.orange}],rr=roots(s);
      if(u.visible('hits'))rr.forEach((x,i)=>marks.push({p:[String(Number(x.toFixed(7))),s.y],name:'P'+(i+1),color:C.teal}));
      let pic=T.draw(u,v,[],marks,b('函數圖像與指定輸出水平線','Rule graph and target output'),shape)+u.math(T.fmt('q(x) = (x − ('+s.h+'))² + ('+s.c+')　　q(x) = '+s.y));
      if(u.visible('solutions'))pic+=form(u,'solutions','x ∈ {'+labels(s).join(', ')+'}');
      let ctl=note(u,'拖動水平線。每個交點代表一個輸入；限制定義域會移去哪個答案？','Drag the horizontal line. Which input can disappear when you restrict the domain?')+
        u.range('y',b('目標輸出','Target output'),s.y,-4,8)+u.range('h',b('頂點的 x 坐標','Vertex x-coordinate'),s.h,-3,3)+u.range('c',b('最低輸出','Minimum output'),s.c,-3,3)+
        sel(u,'side',b('定義域','Domain'),s.side,[['all',b('所有實數','All real numbers')],['right','x ≥ '+s.h]])+
        field('guess',u.t('全部輸入（逗號分隔，無解填 none，可用 √ 或 sqrt）','All inputs (commas; none, √ or sqrt accepted)'),s.guess)+u.button('check',b('核對輸入集合','Check input set'));
      if(s.checked){const ok=rootSetOK(s.guess,labels(s));ctl+=ev(u,'checked',ok?'已包含全部可行輸入。':'檢查交點數目及定義域。',ok?'Every admissible input is present.':'Check the number of crossings and the domain.');}
      ctl+=row(rev(u,'hits','標示交點','Mark intersections'),rev(u,'solutions','揭示所有輸入','Reveal every input'));return G.workspace(pic,ctl);}
  };
  const banks=[['signed','argument'],['expand','preimages'],['recover','garden']];
  function practice(r,l,f=T.pick(r,banks[l])){
    const a=T.rnd(r,1,4),c=T.rnd(r,-3,6),k=T.pick(r,[-3,-2,2,3]),d=T.pick(r,[-2,-1,1,2]),t=T.pick(r,['-3','-1/2','0','3/2','2']),F=polynomial(a,k,c,'x');
    let prompt,fields,ans,fn,solution;
    if(f==='signed'||f==='argument'){
      const x=f==='argument'?add(t,d):q(t),value=str(evaluate([a,k,c],x)),call=f==='argument'?'f('+T.expression([1,d],['t',''])+')':'f(t)';
      prompt=b('f(x) = '+F+'，t = '+t+'。求 '+call+' 的輸入與輸出。','f(x) = '+F+', t = '+t+'. Give the input and output of '+call+'.');fields=[b('輸入','Argument'),b('輸出','Output')];ans=[str(x),value];solution=b('把每個 x 替換為 ('+str(x)+')，輸出 '+value+'。','Replace each x with ('+str(x)+'). The output is '+value+'.');}
    else if(f==='expand'){const pos=r()<.5?'in':'out',s={a,b:k,c,k:d,d},name=expression({...s,pos},'t');ans=expansion(s,pos).map(str);
      prompt=b('f(x) = '+F+'。將 '+name+' 寫成 At² + Bt + C，依次求 A、B、C。','f(x) = '+F+'. For '+name+' = At² + Bt + C, give A, B and C.');fields=['A','B','C'];solution=b('展開後為 '+polynomial(...ans,'t')+'。','Collecting coefficients gives '+polynomial(...ans,'t')+'.');}
    else if(f==='preimages'){const h=k,n=T.pick(r,[-1,0,1,4,9]),y=c+n,side=r()<.5?'all':'right',s={h,c,y,side};
      const rule='q(x) = (x − ('+h+'))² + ('+c+')',domain=side==='right'?'x ≥ '+h:'x ∈ ℝ';
      prompt=b(rule+'，'+domain+'。求 q(x) = '+y+' 的全部 x，以逗號分隔，無解填 none。',rule+', '+domain+'. Find all x for q(x) = '+y+'; separate answers with commas, or enter none.');fields=[b('全部 x','All x')];ans=[roots(s).join(',')||'none'];fn=xs=>rootSetOK(xs[0],roots(s));solution=b('先比較目標與頂點高度，再按定義域保留解，得 '+ans[0]+'。','Compare target and vertex height, then apply the domain: '+ans[0]+'.');}
    else if(f==='recover'){const y=k*d+c;prompt=b('g(x) = mx + ('+c+')，g('+d+') = '+y+'。求 m，再求 g('+t+')。','g(x) = mx + ('+c+'), g('+d+') = '+y+'. Find m and g('+t+').');fields=['m','g('+t+')'];ans=[k,str(add(mul(k,t),c))];solution=b('代入已知的一對輸入和輸出得 m = '+k+'，再代入 '+t+' 得 '+ans[1]+'。','Use the known input/output pair to find m = '+k+'. Substituting '+t+' yields '+ans[1]+'.');}
    else{const width=a,length=a+Math.abs(k),sum=width+length,short=r()<.5;
      prompt=b('長方形周界 '+(2*sum)+' m，面積 '+(width*length)+' m²。'+(short?'若 w 指較短邊':'若 w 可指任一邊')+'，求所有可行 w（m），逗號分隔。','A rectangle has perimeter '+(2*sum)+' m and area '+width*length+' m². '+(short?'w denotes the shorter side.':'w may denote either side.')+' List every possible w in metres, separated by commas.');fields=[b('所有可能邊長','All admissible lengths')];const expected=short?[width]:[width,length];ans=[expected.join(',')];fn=xs=>rootSetOK(xs[0],expected);
      solution=b('w('+sum+' − w) = '+width*length+'。按題目的邊長限制得 '+ans[0]+' m。','Solve w('+sum+' − w) = '+width*length+'. The stated side restriction leaves '+ans[0]+' m.');}
    return {family:f,prompt,fields,answer:ans,hint:b('先決定輸入槽內的整個式子，再核對定義域。','Identify the complete argument, then check the admissible domain.'),solution,grade:xs=>Array.isArray(xs)&&xs.length===fields.length&&(fn?fn(xs):ans.every((v,i)=>eq(v,xs[i])))};
  }
  (root.S4Functions||={})[2]=T.section(2,'3.2-function-notation',b('函數記號','Function notation'),[board,inverse],banks,practice);
  if(typeof module!=='undefined')module.exports={board,inverse,expansion,roots,rootSetOK,practice,banks};
})(globalThis);
