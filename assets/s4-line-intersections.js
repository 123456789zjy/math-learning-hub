(function(root){
  'use strict';
  const T=root.S4LineTools;
  const {G,P,C,b,q,eq,add,sub,mul,div,neg,str,val,pair,frame,draw,note,rev,row,field,form,ev,standard}=T;
  const count=hit=>hit.point?'one':hit.kind==='coincident'?'many':'none';
  const categories=[['one',b('一個','One')],['none',b('沒有','None')],['many',b('無限多個','Infinitely many')]];
  function initial(){return {L:['2','1','-5'],R:['1','-1','-1'],Q:['0','2'],fit:null,mode:'free',k:'2',d:'0',tilt:'0',factor:'1',op:'add',error:''};}
  function lines(s){
    const R=s.mode==='linked'?s.L.map((v,i)=>add(mul(s.k,v),i===0?s.tilt:i===2?s.d:0)):s.R.map(q);
    return [s.L.map(q),R];
  }
  function anchors(line,p){
    const x=eq(line[1],0)?div(neg(line[2]),line[0]):q(0),y=eq(line[1],0)?q(0):div(neg(line[2]),line[1]);
    const size=Math.abs(val(line[1]))>Math.abs(val(line[0]))?line[1]:line[0];
    const a=p||[x,y];return [a,[add(a[0],div(mul(3,line[1]),size)),sub(a[1],div(mul(3,line[0]),size))]];
  }
  function view(s){return s.fit?P.fit([s.fit.map(val)]):frame();}
  const parsedPoint=v=>{const p=T.parsePair(v);return p&&p.every(x=>Math.abs(val(x))<=10000)?p:null;};
  function act(s,k,v){
    const [L,R]=lines(s);
    if(k==='mode'){
      const next={...s,mode:s.mode==='free'?'linked':'free',R:R.map(str),anchor:null,fit:null,error:''};
      return T.normalize(lines(next)[1])?next:{...s,error:'link'};
    }
    if(k==='Q'){const p=parsedPoint(v);return p?{...s,Q:p.map(str),error:''}:{...s,error:'point'};}
    if(k==='L'||k==='R'){
      const line=T.parseLine(v,true);
      if(!line)return {...s,error:'line'};
      if(k==='L'&&s.mode==='linked'&&!T.normalize([add(mul(s.k,line[0]),s.tilt),mul(s.k,line[1]),add(mul(s.k,line[2]),s.d)]))return {...s,error:'line'};
      return {...s,[k]:line.map(str),anchor:k==='R'?null:s.anchor,fit:null,error:''};
    }
    if(['k','d','tilt','factor'].includes(k)){
      const z=T.small(v);
      if(!z||k==='k'&&eq(z,0))return {...s,error:'number'};
      const next={...s,[k]:str(z),error:''};
      return T.normalize(lines(next)[1])?next:{...s,error:'line'};
    }
    if(k==='op')return {...s,op:v};
    if(k==='fit'){
      const h=T.intersection(L,R);
      if(s.fit)return {...s,fit:null};
      return h.point&&h.point.every(x=>Math.abs(val(x))<=100000)?{...s,fit:h.point.map(str)}:{...s,error:'range'};
    }
    if(k==='near')return {...initial(),mode:'linked',tilt:'-1/100',d:'1'};
    return s;
  }
  function move(s,k,xy){
    const p=T.snap(view(s),xy);
    if(k==='Q')return {...s,Q:p};
    if(s.mode!=='free')return s;
    const line=lines(s)[1],[a]=anchors(line,s.anchor);
    if(k==='slide')return {...s,anchor:p,R:[line[0],line[1],neg(add(mul(line[0],p[0]),mul(line[1],p[1])))].map(str)};
    if(k==='turn'){const l=T.through(a,p);return l?{...s,R:l.map(str)}:s;}
    return s;
  }
  function elimination(s){
    const [L,R]=lines(s),factor=s.op==='subtract'?neg(s.factor):q(s.factor);
    return L.map((v,i)=>add(v,mul(factor,R[i])));
  }
  const lab={title:b('哪個點同時滿足兩式？','Which point satisfies both equations?'),fragment:'common-solutions',initial,act,move,
    render(s,u){
      const [L,R]=lines(s),h=T.intersection(L,R),v=view(s),[a,d]=anchors(R,s.anchor),kind=count(h);
      const points=[{p:s.Q,name:'Q',drag:'Q',color:C.purple}];
      if(s.mode==='free')points.push({p:a,name:'A',drag:'slide',color:C.orange},{p:d,name:'D',drag:'turn',color:C.orange});
      if(u.visible('solution')&&h.point)points.push({p:h.point,name:'S',color:C.ink});
      let pic=draw(u,v,[{l:L,c:C.teal},{l:R,c:C.orange,dash:'6 3'}],points,b('兩個直線條件和探測點 Q','Two straight-line constraints and probe Q'));
      pic+=form(u,'givens','① '+standard(L)+'　　② '+standard(R));
      if(u.visible('residual'))pic+=form(u,'residual','Q'+pair(s.Q)+'　　①: '+str(T.affineValue(L,s.Q))+'　　②: '+str(T.affineValue(R,s.Q)))+note(u,'代入後，等式左邊的值為零表示該點在該直線上。','After substitution, a zero left-hand side means the point lies on that line.');
      if(u.visible('count'))pic+=ev(u,'count','共同點數目：'+categories.find(c=>c[0]===kind)[1][0]+'。','Common points: '+categories.find(c=>c[0]===kind)[1][1]+'.');
      if(u.visible('solution'))pic+=h.point?form(u,'solution','S = '+pair(h.point)):ev(u,'solution',kind==='many'?'解集為直線 ① 上的所有點。':'沒有同時滿足兩式的點。',kind==='many'?'The solution set consists of every point on line ①.':'No point satisfies both equations.');
      if(u.visible('row')){
        const e=elimination(s),zero=e.slice(0,2).every(x=>eq(x,0));
        const eliminated=eq(e[0],0)||eq(e[1],0);
        pic+=form(u,'row','① '+(s.op==='subtract'?'−':' + ')+'('+s.factor+') × ②　⇒　'+(zero?str(e[2])+' = 0':standard(e)));
        pic+=note(u,zero?(eq(e[2],0)?'此式重複了另一個條件，仍須保留原方程 ②。':'所得等式矛盾。'):eliminated?'其中一個未知數已消去。':'兩個未知數仍在，試調整倍數。',zero?(eq(e[2],0)?'This row repeats the other condition. Keep equation ②.':'The resulting equality is inconsistent.'):eliminated?'One unknown has been eliminated.':'Both unknowns remain. Try a different multiplier.');
      }
      let ctl=note(u,'拖動 Q 嘗試同時滿足兩式。移動 A 平移虛線，或拖動 D 改變方向。','Move Q to try to satisfy both equations. Move A to translate the dashed line or D to change its direction.')+
        row(u.button('mode',s.mode==='free'?b('把第二式連結至第一式','Link the second equation to the first'):b('自由移動兩線','Return to free construction')),u.button('near',b('兩線幾乎平行','Nearly parallel case')))+
        row(rev(u,'inputs','準確輸入','Exact inputs'),rev(u,'residual','驗證 Q','Test Q'),rev(u,'count','判斷解數','Count solutions'),rev(u,'solution','揭示解集','Reveal solution set'),rev(u,'row','組合方程','Combine rows'));
      if(s.mode==='linked')ctl+=note(u,'② 由 k × ① 得到，再加 t x + d。保持 t = 0，只改變 d，觀察兩線。','Form ② from k × ①, then add t x + d. Keep t = 0 and vary d to compare the lines.')+row(field('k','k',s.k),field('tilt','t',s.tilt),field('d','d',s.d));
      if(u.visible('inputs'))ctl+=row(field('L','①',standard(L)),s.mode==='free'?field('R','②',standard(R)):'',field('Q','Q',pair(s.Q)));
      if(u.visible('row'))ctl+=row(T.sel(u,'op',b('列運算','Row operation'),s.op,[['add','① + f × ②'],['subtract','① − f × ②']]),field('factor','f',s.factor));
      if(u.visible('solution')&&h.point&&(s.fit||!T.inside(v,h.point.map(val))))ctl+=u.button('fit',s.fit?b('返回標準視窗','Return to standard window'):b('把交點納入視窗','Fit the intersection'));
      if(s.error){const msg={link:b('上次的連結參數使第二式失去兩個變數。已保留原兩線；可更改第一式或選取近乎平行示例。','The previous linked settings cancel both variables in the second equation. The free lines are preserved. Change the first equation or select the nearly parallel example.'),line:b('請輸入一條有效的直線方程，兩個變數的係數不能同時為零。','Enter a valid line equation. Both variable coefficients cannot be zero.'),point:b('請輸入有序坐標。','Enter an ordered pair.'),number:b('請輸入有效的有理數，連結倍數 k 須非零。','Enter a valid rational number. The linked multiplier k must be nonzero.'),range:b('交點超出可縮放範圍；可讀取其準確坐標。','The crossing is outside the zoom range. Its exact coordinates are available.')}[s.error];ctl+=note(u,...msg);}
      return G.workspace(pic,ctl);
    }
  };
  function practice(rng,level,variant=T.rnd(rng,0,1)){
    const r=(lo,hi)=>T.rnd(rng,lo,hi),p=[r(-4,4),r(-3,3)],u=r(1,3),v=r(1,3),scale=r(2,4);
    const at=(a,b,p)=>[q(a),q(b),neg(add(mul(a,p[0]),mul(b,p[1])))];
    let L=at(u,1,p),R=at(1,-v,p),extra=[],prompt,fields,fieldChoices,check,hint,solution;
    const pairOK=(s,p)=>{const ans=T.parsePair(s);return !!ans&&ans.every((x,i)=>eq(x,p[i]));};
    if(level===0&&!variant){
      const relation=T.pick(rng,['one','none','many']);
      if(relation!=='one'){R=L.map(x=>mul(-scale,x));if(relation==='none')R[2]=add(R[2],1);}
      prompt=b('方程 '+standard(L)+' 和 '+standard(R)+' 有多少個共同解？','How many common solutions do '+standard(L)+' and '+standard(R)+' have?');
      fields=[b('解數','Solution count')];fieldChoices=[categories];check=xs=>xs[0]===relation;
      hint=b('比較方向，再檢查常數是否依同一比例改變。','Compare the directions, then check whether the constant scales by the same factor.');
      solution=categories.find(x=>x[0]===relation)[1];
    }else if(level===0){
      const mode=r(0,3),probe=mode===0?p:mode===1?[p[0]+1,p[1]-u]:mode===2?[p[0]+v,p[1]+1]:[p[0]+1,p[1]];
      extra=[{p:probe,name:'Q',color:C.purple}];
      prompt=b('把 Q'+pair(probe)+' 代入 ① '+standard(L)+' 和 ② '+standard(R)+'。哪幾式成立？','Test Q'+pair(probe)+' in ① '+standard(L)+' and ② '+standard(R)+'. Which equations hold?');
      const choices=[['both',b('兩式','Both')],['first',b('只得 ①','Only ①')],['second',b('只得 ②','Only ②')],['neither',b('兩式均不成立','Neither')]];
      fields=[b('成立的方程','Satisfied equations')];fieldChoices=[choices];check=xs=>xs[0]===choices[mode][0];
      hint=b('分別算出兩式的左邊；檢查是否等於零。','Calculate each left-hand side separately and compare it with zero.');
      solution=b('代入值分別為 '+str(T.affineValue(L,probe))+'、'+str(T.affineValue(R,probe))+'。','The left-hand sides are '+str(T.affineValue(L,probe))+' and '+str(T.affineValue(R,probe))+'.');
    }else if(level===1){
      const hit=variant?p:[div(2*p[0]+1,2),div(2*p[1]-1,2)];
      L=at(u,1,hit);R=at(1,-v,hit);
      const anchor=[p[0]+2,p[1]+r(1,3)],transfer=T.through(hit,anchor);
      prompt=b('求 '+standard(L)+' 及 '+standard(R)+' 的交點 S。'+(variant?'再求通過 S 和 P'+pair(anchor)+' 的直線方程。':''),'Find the intersection S of '+standard(L)+' and '+standard(R)+'.'+(variant?' Then find the equation through S and P'+pair(anchor)+'.':''));
      fields=[b('S 的坐標','Coordinates of S')];if(variant){fields.push(b('直線 SP 的方程','Equation of SP'));extra=[{p:anchor,name:'P',color:C.purple}];}
      check=xs=>pairOK(xs[0],hit)&&(!variant||T.equationOK(xs[1],transfer));
      hint=b('選一個未知數消去，再把結果代回另一條原式。','Eliminate one unknown, then substitute the result into an original equation.');
      solution=b('S = '+pair(hit)+(variant?'，SP: '+standard(transfer):'')+'。','S = '+pair(hit)+(variant?', SP: '+standard(transfer):'')+'.');
    }else{
      const d=r(1,4),coeff=u*scale,base=mul(scale,L[2]),constant=variant?base:add(base,d);
      // With b fixed and nonzero, matching the direction determines k uniquely.
      const rhs=variant?'c':str(constant);
      const template='kx + '+scale+'y + ('+rhs+') = 0';
      prompt=b('第一條直線為 '+standard(L)+'，第二條為 '+template+'。'+(variant?'求 k 和 c，使兩式有無限多個共同解。':'求 k，使兩式沒有共同解。'),'The first line is '+standard(L)+' and the second is '+template+'. '+(variant?'Find k and c for infinitely many common solutions.':'Find k for no common solution.'));
      fields=[b('k','k')];if(variant)fields.push(b('c','c'));
      check=xs=>eq(xs[0],coeff)&&(!variant||eq(xs[1],constant));
      hint=b('比較 y 係數，找出兩式的比例，再檢查常數項。','Use the y-coefficients to determine the scale, then test the constant terms.');
      solution=b('k = '+coeff+(variant?'，c = '+str(constant):'，常數項不成同一比例')+'。','k = '+coeff+(variant?', c = '+str(constant):'; the constants do not share the coefficient ratio')+'.');
      R=null;
    }
    const figure=ui=>draw(ui,frame(.6),[{l:L,c:C.teal},...(R?[{l:R,c:C.orange,dash:'6 3'}]:[])],extra,b('方程的坐標圖','Coordinate diagram of the givens'));
    return {prompt,fields,fieldChoices,figure,hint,solution,grade:xs=>Array.isArray(xs)&&xs.length===fields.length&&check(xs)};
  }
  const turn=[0,0,0];
  (root.S4Lines||={})[5]={modules:[lab],generate:practice,practice:(r,l)=>practice(r,l,turn[l]++%2),practiceText:T.fmt};
  if(typeof module!=='undefined'&&module.exports)module.exports={lab,lines,count,elimination,practice};
})(globalThis);
