(function(root){
  'use strict';
  const G=root.S1Planar,M=root.MathRenderer,N=root.SchoolNumbers,C=G.colors,V=G.frame(0,0,1);
  const b=(z,e)=>[z,e],q=v=>Array.isArray(v)?v:N.parse(String(v??'').trim().replace(/−/g,'-'));
  const add=(a,b)=>N.calc('+',q(a),q(b)),sub=(a,b)=>N.calc('−',q(a),q(b)),mul=(a,b)=>N.calc('×',q(a),q(b)),div=(a,b)=>N.calc('÷',q(a),q(b));
  const eq=(raw,target)=>N.same(q(raw),q(target)),str=p=>String(p[0])+(p[1]===1n?'':'/'+p[1]),val=p=>Number(p[0])/Number(p[1]);
  const num=n=>String(n).replace('-','−');
  function fmt(v){
    function plain(s){
      return String(s).replace(/([−-]?\d+|(?<![A-Za-z])p)\/([−-]?\d+|q(?![A-Za-z]))|[A-Za-z]+²?|[^A-Za-z]/g,(token,n,d,offset,source)=>{
        if(n!==undefined)return M.fraction(n==='p'?M.variable(n):num(n),d==='q'?M.variable(d):num(d));
        if(!/^(?:[xyztwkabcmnpqUVDRLPQ]|[akbcpq][xyz]|k[tz]|ac)²?$/.test(token))return M.escape(token);
        if(token==='a'&&/^\s+[A-Za-z]{2,}/.test(source.slice(offset+1)))return token;
        return [...token].map(c=>c==='²'?'<sup>2</sup>':M.variable(c)).join('');
      });
    }
    const s=String(v),pattern=/([−-]?\d+|(?<![A-Za-z])[−-]?b)\/\(/g;let out='',start=0,match;
    while((match=pattern.exec(s))){
      let pos=pattern.lastIndex,depth=1;
      for(;pos<s.length&&depth;pos++){if(s[pos]==='(')depth++;if(s[pos]===')')depth--;}
      if(depth)break;
      out+=plain(s.slice(start,match.index))+M.fraction(plain(match[1]),fmt(s.slice(pattern.lastIndex,pos-1)));
      start=pos;pattern.lastIndex=pos;
    }
    return out+plain(s.slice(start));
  }
  const note=(u,z,e)=>'<p class="lab-caption">'+fmt(u.t(z,e))+'</p>';
  const ev=(u,key,z,e)=>'<div data-lab-result data-quad-evidence="'+key+'">'+fmt(u.t(z,e))+'</div>';
  const formula=(u,key,s)=>'<div data-lab-result data-quad-evidence="'+key+'">'+u.math(fmt(s))+'</div>';
  const row=(...s)=>G.actions(s.join('')),sel=(u,...args)=>u.select(...args).replace('<label>','<label style="display:block;min-width:0;overflow:hidden;padding:2px">');
  const field=(k,name,v)=>'<label>'+M.escape(name)+' <input size="10" type="text" data-lab-control="'+k+'" value="'+M.escape(v)+'"></label>';
  const rev=(u,k,z,e)=>u.reveal(k,b(z,e),b('收起'+z,'Hide '+e.toLowerCase()));
  const lines=(x,y,p,q,col=C.ink,w=2)=>G.line(V,[x,-y],[p,-q],col,w);
  const label=(x,y,t,col=C.ink,sz=15)=>G.label(V,[x,-y],t,col,sz);
  function numberLine(u,points,name){
    const values=points.filter(d=>Number.isFinite(d.v)).map(d=>d.v),lo=Math.min(-5,...values)-1,hi=Math.max(5,...values)+1,scale=342/(hi-lo),x=v=>45+(v-lo)*scale;
    let body=lines(30,68,403,68);const tick=Math.max(1,10**Math.floor(Math.log10((hi-lo)/8)));
    const minSpacing=Math.max(27,8*Math.max(String(Math.round(lo)).length,String(Math.round(hi)).length)+9);
    const step=tick*([1,2,5,10,20,50,100].find(n=>n*tick*scale>=minSpacing)||100);
    for(let v=Math.ceil(lo/step)*step;v<=hi;v+=step)body+=lines(x(v),65,x(v),73,C.muted,1)+label(x(v),88,num(G.round(v,3)),C.muted,13);
    points.filter(d=>!d.hidden&&Number.isFinite(d.v)).forEach((d,i)=>{
      const y=d.y??(d.drag?50:30);body+=lines(x(d.v),y+4,x(d.v),64,d.c||C.teal,1);
      if(d.drag)body+=G.mark(V,[x(d.v),-y],d.drag,d.c||C.teal,d.aria,7).replace('data-step="1"','data-step="'+scale/4+'"');
      else body+=G.point(V,[x(d.v),-y],d.c||C.orange,5);
      const w=String(d.tag).length*7+4;body+=label(G.clamp(x(d.v),w/2+2,431-w/2),y-15,d.tag,d.c||C.ink,14);
    });return {html:u.svg(body,name,432,108,'group'),at:px=>lo+(px-45)/scale};
  }
  function fractionSet(raw){
    const text=String(raw??'').normalize('NFKC').trim().replace(/−/g,'-').replace(/^\{(.*)\}$/,'$1').replace(/(?:^|(?<=[,、; ]))[xytz]\s*=\s*/gi,'');
    const both=/^±\s*(.*)$/.exec(text);if(both){const v=q(both[1]);return v?[v,mul(-1,v)]:null;}
    const ps=text.split(/\s*(?:,|、|;|\bor\b|\band\b|或|及|和)\s*/i).map(q);
    return ps.length&&ps.every(Boolean)?ps:null;
  }
  function rootSetOK(raw,roots){const got=fractionSet(raw);return !!got&&roots.every(r=>got.some(v=>N.same(r,v)))&&got.every(v=>roots.some(r=>N.same(r,v)));}
  const term=(c,letter='',power=letter?1:0)=>({kind:'term',c,letter,power});
  const product=(first,last,sign=1)=>({kind:'product',first,last,sign});
  const reciprocal=(letter,cut)=>({kind:'fraction',letter,cut,sign:1});
  const monoCode=e=>e.letter?(e.letter+(e.power===2?'²':'')):'1';
  function oneTerm(e,source=null){
    const c=Math.abs(e.c),value=source&&e.letter?'('+num(source[e.letter])+')':e.letter;
    return (value?(c===1?'':c+(source?' × ':''))+value+(e.power===2?'²':''):String(c));
  }
  function termsText(xs,source){
    const parts=xs.filter(t=>t.kind!=='term'||t.c!==0);
    return parts.map((e,i)=>{
      const sign=e.kind==='term'?e.c:e.sign,pre=sign<0?(i?' − ':'−'):i?' + ':'';
      if(e.kind==='term')return pre+oneTerm(e,source);
      if(e.kind==='fraction')return pre+'1/('+((source?'('+num(source[e.letter])+')':e.letter))+(e.cut<0?' + ':' − ')+Math.abs(e.cut)+')';
      const left=termsText(e.first,source),right=termsText(e.last,source),factor=(text,parts)=>parts.length===1&&!text.startsWith('−')?text:'('+text+')';
      return pre+(e.first===e.last?'('+left+')²':factor(left,e.first)+(source?' × ':'')+factor(right,e.last));
    }).join('')||'0';
  }
  function multiplyTerms(a,b){
    const v=a.letter||b.letter;return term(a.c*b.c,v,(a.power||0)+(b.power||0));
  }
  function expand(e){if(e.kind==='fraction')return null;if(e.kind==='term')return [e];return e.first.flatMap(a=>e.last.map(b=>{const t=multiplyTerms(a,b);return {...t,c:t.c*e.sign};}));}
  const negate=e=>e.kind==='term'?{...e,c:-e.c}:{...e,sign:-e.sign};
  const lhs=(a,b,c,v)=>[term(a,v,2),term(b,v),term(c)].filter(t=>t.c!==0);
  function equation(id,v='x',k=0){
    const x=term(1,v),x2=term(1,v,2),zero=term(0),one=term(1),lin=(m,n)=>[term(m,v),term(n)].filter(t=>t.c!==0);let left,right;
    if(id==='original'){left=[product([x],lin(1,2))];right=[...lhs(k,3,2,v)];}
    if(id==='cancel'){left=[product([x],lin(1,4))];right=[x2,term(6)];}
    if(id==='identity'||id==='contradiction'){const a=lin(1,1);left=[product(a,a)];right=lhs(1,2,id==='identity'?1:2,v);}
    if(id==='missing'){left=[term(2,v,2)];right=[term(18)];}
    if(id==='two'){left=[x2,term(1,v==='y'?'x':'y')];right=[term(4)];}
    if(id==='domain'){left=[reciprocal(v,1)];right=[term(2)];}
    return {left:left||[zero],right:right||[one],v};
  }
  function collected(e){
    const terms=[...e.left,...e.right.map(negate)].map(expand);if(terms.some(t=>t===null))return null;
    const sums={};for(const t of terms.flat()){const k=monoCode(t);sums[k]=(sums[k]||0)+t.c;}
    return Object.fromEntries(Object.entries(sums).filter(([,n])=>n!==0));
  }
  function classify(e){
    const cs=collected(e);if(!cs)return 'domain';
    const letters=new Set(Object.keys(cs).filter(s=>s!=='1').map(k=>k[0]));
    if(letters.size>1)return 'two';if(!letters.size)return cs['1']?'contradiction':'identity';
    return Object.keys(cs).some(k=>k.endsWith('²'))?'quadratic':'linear';
  }
  function triple(e){const c=collected(e);if(!c||classify(e)==='two')return null;return [c[e.v+'²']||0,c[e.v]||0,c['1']||0];}
  function evaluate(xs,values){
    let result=q(0);for(const e of xs){let n;
      if(e.kind==='term'){n=q(e.c);for(let k=0;k<e.power;k++){if(!values[e.letter])return null;n=mul(n,values[e.letter]);}}
      else if(e.kind==='product'){const a=evaluate(e.first,values),b=evaluate(e.last,values);if(!a||!b)return null;n=mul(e.sign,mul(a,b));}
      else{if(!values[e.letter])return null;const den=sub(values[e.letter],e.cut);if(!den[0])return null;n=div(e.sign,den);}
      result=add(result,n);
    }return result;
  }
  const caseNames={original:b('原例，可變右方平方項','Original, adjustable right square'),cancel:b('平方項抵銷','Squared terms cancel'),identity:b('平方恆等式','Perfect-square identity'),contradiction:b('改變常數','Change the constant'),missing:b('缺一次項','Missing linear term'),two:b('兩個未知數','Two unknowns'),domain:b('未知數在分母','Unknown in denominator')};
  const types={quadratic:b('一元二次','Quadratic in one unknown'),linear:b('一元一次','Linear in one unknown'),identity:b('恆等式','Identity'),contradiction:b('矛盾','Contradiction'),two:b('兩個未知數','Two unknowns'),domain:b('非多項式，有定義域限制','Nonpolynomial with a restricted domain')};
  const original=(e,source)=>termsText(e.left,source)+' = '+termsText(e.right,source);
  const scheme=s=>equation(s.pose,s.v,s.k);
  function board(pose='original',v=pose==='missing'?'y':pose==='domain'?'t':'x',k=0){
    const s={pose,v,k,pick:'',msg:'',claim:'',tokens:[]},e=scheme(s);
    for(const [key,side] of [['left','L'],['right','R']])e[key].forEach((expr,i)=>{if(expr.kind!=='term'||expr.c)s.tokens.push({id:side+i,side,expr});});return s;
  }
  function bins(s){return [s.v+'²',s.v,...(s.pose==='two'?[s.v==='y'?'x':'y']:[]),'1'];}
  function binSum(s,k){return s.tokens.filter(t=>t.side==='B'&&monoCode(t.expr)===k).reduce((a,t)=>a+t.expr.c,0);}
  function canDrop(s,id,to){
    const t=s.tokens.find(x=>x.id===id);if(!t||t.side==='B')return false;
    return to==='expand'?t.expr.kind==='product':to==='other'?true:to.startsWith('bin-')&&t.side==='L'&&t.expr.kind==='term'&&monoCode(t.expr)===to.slice(4);
  }
  function place(s,id,to){
    const t=s.tokens.find(x=>x.id===id);if(!t)return {...s,msg:'pick'};
    if(!canDrop(s,id,to))return {...s,msg:to==='expand'?'not-product':t.side==='R'?'first-left':'unlike'};
    if(to==='expand')return {...s,tokens:s.tokens.flatMap(x=>x===t?expand(t.expr).map((expr,i)=>({id:t.id+'e'+i,side:t.side,expr})):x),pick:'',msg:'expanded'};
    if(to==='other')return {...s,tokens:s.tokens.map(x=>x===t?{...x,side:t.side==='L'?'R':'L',expr:negate(t.expr)}:x),pick:'',msg:'moved',transferred:termsText([t.expr])};
    return {...s,tokens:s.tokens.map(x=>x===t?{...x,side:'B'}:x),pick:'',msg:'binned'};
  }
  const msgMap={pick:b('先選一張有符號的項卡。','Select one signed term first.'),expanded:b('已按分配律展開選取的乘積。','The selected product was expanded by distribution.'),binned:b('這項已收集到同類項欄。','The term has been collected with like terms.'),unlike:b('欄位要有相同未知數和次數；乘積須先展開。','Match the variable and power. Expand a product before collecting its terms.'), 'first-left':b('右方的項要先移到左方，才可加入左方收集欄。','Move a right-hand term to the left before collecting it in a left-hand bin.'),'not-product':b('這張卡沒有待展開的乘積。','This card has no product to expand.')};
  function boardAct(s,k,v){
    if(k==='pose')return board(v);if(k==='v')return board(s.pose,v,s.k);if(k==='k')return board(s.pose,s.v,+v);
    if(k==='pick'||k==='claim')return {...s,[k]:v,msg:''};if(k==='place')return place(s,s.pick,v);
    if(k==='drop'){const [id,target]=v.split('|');return place(s,id,target);}
    if(k==='test')return {...s,msg:'test'};return s;
  }
  const setup=(s,u)=>sel(u,'pose',b('原方程','Original equation'),s.pose,Object.entries(caseNames))+sel(u,'v',b('主要未知數','Principal unknown'),s.v,['x','y','t'].map(v=>[v,v]))+
    (s.pose==='original'?u.range('k',b('右方平方項係數','Right-hand squared coefficient'),s.k,-3,3):'');
  function expressionCard(u,t,s){return '<button type="button" data-object="'+t.id+'" data-lab-action="pick" data-value="'+t.id+'" aria-pressed="'+(s.pick===t.id)+'" class="term-card math" style="touch-action:none">'+fmt(termsText([t.expr]))+'</button>';}
  function target(u,k,name){return '<button type="button" data-lab-action="place" data-value="'+k+'" data-receiver="'+k+'">'+fmt(u.t(...name))+'</button>';}
  function differenceText(e){const cs=collected(e);if(!cs)return null;const terms=Object.entries(cs).sort(([a],[b])=>(b.endsWith('²')?2:b==='1'?0:1)-(a.endsWith('²')?2:a==='1'?0:1)).map(([key,c])=>key==='1'?term(c):term(c,key[0],key.endsWith('²')?2:1));return termsText(terms);}
  const sortLab={title:b('移項、展開與收集次數','Transfer, expand and collect terms'),initial:board,act:boardAct,canDrop:(s,id,to)=>s.tokens.some(t=>t.id===id)&&['expand','other',...bins(s).map(x=>'bin-'+x)].includes(to),
    render(s,u){const e=scheme(s),type=classify(e),working=side=>s.tokens.filter(t=>t.side===side).map(t=>t.expr),left=working('L');
      const collectedTerms=bins(s).map(k=>k==='1'?term(binSum(s,k)):term(binSum(s,k),k[0],k.endsWith('²')?2:1));
      const figure=u.math(fmt(original(e)),true)+note(u,'目前的等式','Current equality')+u.math(fmt(termsText(left.concat(collectedTerms))+' = '+termsText(working('R'))));
      let ctl=note(u,'展開和收集後，哪些次數保留下來？原方程是否為一元二次多項式方程？','Which powers survive expansion and collection? Is the original equation polynomial and quadratic in one unknown after collection?')+setup(s,u);
      let work='';for(const side of ['L','R'])work+='<fieldset class="chance-pouch"><legend>'+M.escape(u.t(side==='L'?'左方':'右方',side==='L'?'Left side':'Right side'))+'</legend>'+row(...s.tokens.filter(t=>t.side===side).map(t=>expressionCard(u,t,s)))+'</fieldset>';
      work+=row(target(u,'expand',b('展開乘積','Expand product')),target(u,'other',b('移至另一方','Move to other side')))+note(u,'左方同類項欄：選項後點欄，或把項拖入。','Left-hand bins: select a term and a bin, or drag the term into its bin.')+
        row(...bins(s).map(k=>target(u,'bin-'+k,b((k==='1'?'常數':k)+'：'+binSum(s,k),(k==='1'?'Constant':k)+': '+binSum(s,k)))));
      ctl+=sel(u,'claim',b('分類預測','Predict classification'),s.claim,[['',b('選擇','Choose')],...Object.entries(types)])+u.button('test',b('核對預測','Check prediction'));
      if(s.msg==='test')work+=ev(u,'claim',s.claim===type?'分類正確。':'把所有多項式項展開，兩邊相減，再檢查剩餘次數、變數及定義域。',s.claim===type?'Classification verified.':'Expand, subtract the two sides, then inspect the surviving degrees, variables and domain.');
      else if(s.msg==='moved')work+=ev(u,'action','在兩邊同減 ('+s.transferred+')，移過等號的整項變號。','Subtract ('+s.transferred+') on both sides; the transferred term changes sign.');
      else if(s.msg)work+=ev(u,'action',...msgMap[s.msg]);
      let revs=row(rev(u,'difference','化簡左減右','Simplified L minus R'),rev(u,'abc','係數列','Coefficient strip'),rev(u,'type','分類依據','Classification'));
      if(u.visible('difference'))revs+=type==='domain'?ev(u,'difference','未知數在分母，並非多項式。','A variable denominator prevents polynomial collection.'):formula(u,'difference',differenceText(e)+' = 0');
      if(u.visible('abc'))revs+=triple(e)?formula(u,'abc','(a, b, c) = ('+triple(e).map(num).join(', ')+')'):ev(u,'abc','沒有對應的一元多項式係數列。','There is no single-variable polynomial coefficient triple.');
      if(u.visible('type'))revs+=ev(u,'type',types[type][0]+'。'+(type==='domain'?s.v+' ≠ 1。':type==='quadratic'?'二次係數非零。':''),types[type][1]+'. '+(type==='domain'?s.v+' ≠ 1.':type==='quadratic'?'The quadratic coefficient is nonzero.':''));
      return G.workspace(figure,ctl)+work+revs;
    }};
  const probeInit=()=>({pose:'original',v:'x',k:0,candidate:'0',second:'0',prediction:'',checked:false});
  function probeAct(s,k,v){
    if(k==='pose'){const p=board(v);return {...probeInit(),pose:v,v:p.v};}
    if(['v','candidate','second','prediction'].includes(k))return {...s,[k]:String(v),checked:false};
    if(k==='k')return {...s,k:+v,checked:false};if(k==='test')return {...s,checked:true};return s;
  }
  function sides(s){
    const e=scheme(s),v=q(s.candidate),w=q(s.second),other=s.v==='y'?'x':'y',vars={[s.v]:v,[other]:w};
    const left=evaluate(e.left,vars),right=evaluate(e.right,vars),valid=!!(v&&(s.pose!=='two'||w));
    return {left,right,valid,residual:left&&right?sub(left,right):null,equal:valid&&left&&right?N.same(left,right):null,other,subs:{[s.v]:s.candidate,[other]:s.second}};
  }
  const probePoints=(s,u)=>q(s.candidate)?[{v:val(q(s.candidate)),tag:s.v,drag:'candidate',aria:u.t('待驗數值','Candidate')+' '+s.v}]:[];
  const candidateLab={title:b('代入原方程檢查候選值','Test a candidate in the original equation'),initial:probeInit,act:probeAct,fromDragStart:true,
    move(s,k,p){if(k!=='candidate')return s;const axis=numberLine({t:(z,e)=>e,svg:()=>''},probePoints(s,{t:(z,e)=>e}),[]);return probeAct(s,'candidate',G.clamp(Math.round(axis.at(p[0])*4)/4,-100,100));},
    render(s,u){const e=scheme(s),d=sides(s),other=d.other;
      const figure=u.math(fmt(original(e)))+numberLine(u,probePoints(s,u),b('精確候選值的數線','Number line for the proposed value')).html+(q(s.candidate)?u.math(fmt(s.v+' = '+str(q(s.candidate)))):'')+(d.valid?u.math(fmt(original(e,d.subs))):'');
      let ctl=note(u,'拖動或輸入一個數，根據原來兩邊的值作預測。兩邊要同為零嗎？','Move or enter an exact candidate and predict what happens on the two original sides. Must both be zero?')+setup(s,u)+field('candidate',u.t('候選值','Candidate')+' '+s.v,s.candidate)+
        (s.pose==='two'?field('second',u.t('另一未知數','Second unknown')+' '+other,s.second):'')+
        sel(u,'prediction',b('對原等式的預測','Predict the original equality'),s.prediction,[['',b('選擇','Choose')],['yes',b('成立','Holds')],['no',b('不成立','Fails')],['undefined',b('無定義','Undefined')]])+u.button('test',b('核對預測','Check prediction'));
      if(!d.valid)ctl+=note(u,'請用整數、小數或分數輸入每個需要的未知數。','Enter an integer, decimal or fraction for each required unknown.');
      if(s.checked&&d.valid){const a=d.equal===null?'undefined':d.equal?'yes':'no';ctl+=ev(u,'claim',s.prediction===a?'預測正確。':'在原方程兩邊分別代入，先檢查分母。',s.prediction===a?'Prediction verified.':'Substitute in both original sides and check any denominator first.');}
      let revs=row(rev(u,'left','原左方值','Original left value'),rev(u,'right','原右方值','Original right value'),rev(u,'residual','左方減右方','Residual'),rev(u,'root','根的判斷','Root verdict'));
      for(const [k,z,en] of [['left','左方','Left'],['right','右方','Right'],['residual','左減右','L minus R']])if(u.visible(k)&&d.valid)revs+=d[k]?ev(u,k,z+' = '+str(d[k]),en+' = '+str(d[k])):ev(u,k,'分母為 0，此值無定義。','The denominator is zero, so this value is undefined.');
      if(u.visible('root')&&d.valid)revs+=d.equal===null?ev(u,'root','此數不在原方程定義域內，不能成為根。','This candidate is outside the original domain and cannot be a root.'):ev(u,'root',s.pose==='two'?(d.equal?'此組數值使原等式成立。':'這組數值不符合原等式。'):(d.equal?'兩邊相等，候選值是根。':'兩邊不等，候選值不是根。'),s.pose==='two'?(d.equal?'The ordered assignment satisfies the equation.':'The ordered assignment fails the equation.'):(d.equal?'Both original sides agree. The candidate is a root.':'The original sides differ. The candidate is not a root.'));
      return G.workspace(figure,ctl)+revs;
    }};
  const rnd=(r,a,b)=>G.integer(r,a,b),pick=(r,arr)=>arr[rnd(r,0,arr.length-1)];
  const banks=[['classify','candidate'],['coefficients','fractional-check'],['parameter','repair']];
  const reasons={quadratic:b('收集後一個變數的二次係數非零','One variable remains with nonzero squared coefficient'),linear:b('二次項抵銷，但一次項保留','Squared terms cancel and a linear term remains'),identity:b('兩邊相減恆為零','The difference is identically zero'),contradiction:b('兩邊相減為非零常數','The difference is a nonzero constant'),two:b('收集後仍有兩個獨立未知數','Two independent unknowns survive collection'),domain:b('原式的未知數出現在分母','The original contains a variable denominator')};
  function randomEquation(r,kind,v){
    const a=rnd(r,1,5),d=pick(r,[-1,1])*rnd(r,1,7),c=pick(r,[-1,1])*rnd(r,1,9),x=term(1,v);
    if(kind==='domain')return {left:[reciprocal(v,d)],right:[term(a)],v};
    if(kind==='two')return {left:[term(a,v,2),term(d,v==='y'?'x':'y')],right:[term(c)],v};
    if(kind==='identity'||kind==='contradiction'){const sides=[x,term(d)];return {left:[product(sides,sides)],right:lhs(1,2*d,d*d+(kind==='identity'?0:a),v),v};}
    return {left:[product([term(a,v)],[x,term(d)])],right:lhs(kind==='linear'?a:a-1,0,c,v),v};
  }
  function practice(r,l,family=pick(r,banks[l]),first=false){
    const p={family},v=first?'x':pick(r,['x','y','t']);let e;
    if(family==='classify'||family==='repair'){
      const kind=first?(family==='repair'?'linear':'quadratic'):pick(r,Object.keys(types));e=first?(family==='repair'?equation('cancel'):equation('original')):randomEquation(r,kind,v);
      const msg=original(e);
      p.prompt=b((family==='repair'?'有人說「只要方程看來有平方或可乘去分母，就是一元二次」。請修正。':'考慮原式。')+' '+msg+'。展開及收集原有多項式項後，選方程類別及原因。',
        (family==='repair'?'Test the claim “a visible square or clearing a denominator always makes the original a quadratic.”':'Consider the original equation.')+' '+msg+'. Classify it after expanding and collecting its polynomial terms, then choose the reason.');
      p.fields=[b('方程類別','Equation class'),b('分類理由','Reason')];p.fieldChoices={0:Object.entries(types),1:Object.entries(reasons)};p.answer=[kind,kind];p.grade=a=>Array.isArray(a)&&a[0]===kind&&a[1]===kind;
      p.hint=b('先保留原定義域，然後比較等號兩邊同類項的差。','Preserve the original domain, then compare like terms across the two sides.');
      p.diagnose=a=>Array.isArray(a)&&a[0]==='quadratic'&&kind!=='quadratic'?b('可見平方項未必保留；展開後核對次數和未知數的個數，分母限制亦不能丟失。','A visible square may cancel. Check the resulting degree and variables, and retain denominator restrictions.'):p.hint;
      p.solution=b((differenceText(e)===null?'分母須非零。':'左減右為 '+differenceText(e)+'。')+reasons[kind][0]+'。',(differenceText(e)===null?'The denominator must be nonzero.':'L minus R is '+differenceText(e)+'.')+' '+reasons[kind][1]+'.');
    }else if(family==='coefficients'){
      const m=first?2:rnd(r,1,4),d=first?-3:pick(r,[-1,1])*rnd(r,1,5),k=first?2:rnd(r,-2,4),j=first?-5:rnd(r,-6,6),c=first?1:rnd(r,-8,8);
      e={left:[product([term(m,v)],[term(1,v),term(d)])],right:lhs(k,j,c,v),v};const t=triple(e);
      p.prompt=b(original(e)+'。按指定方向計左方減右方，寫出 '+v+'²、'+v+' 及常數項的係數；缺項填 0。',original(e)+'. Compute the original left side minus the right side. Give the coefficients of '+v+'², '+v+' and the constant; use zero for missing terms.');
      p.fields=[['a','a'],['b','b'],['c','c']];p.answer=t;p.grade=a=>Array.isArray(a)&&t.every((v,i)=>eq(a[i],v));p.hint=b('把整個右方相反數加到左方，再依次數分組。','Negate the entire right side before grouping terms by degree.');
      p.solution=b('左減右為 '+differenceText(e)+'，所以 (a, b, c) = ('+t.map(num).join(', ')+')。','L minus R is '+differenceText(e)+', giving (a, b, c) = ('+t.map(num).join(', ')+').');
    }else if(family==='parameter'){
      const n=first?2:pick(r,[-1,1])*rnd(r,1,6),a=rnd(r,1,4),k=rnd(r,-5,6),c=rnd(r,-5,7),right=a*n*n+k*n+c;
      p.prompt=b(a+v+'² + k'+v+(c<0?' − '+(-c):' + '+c)+' = '+num(right)+' 在 '+v+' = '+num(n)+' 時成立。求 k，再驗算原左右方。',
        a+v+'² + k'+v+(c<0?' − '+(-c):' + '+c)+' = '+num(right)+' holds at '+v+' = '+num(n)+'. Find k and verify both original side values.');
      p.fields=[['k','k'],b('左方值','Left value'),b('右方值','Right value')];p.answer=[k,right,right];p.grade=a=>Array.isArray(a)&&p.answer.every((v,i)=>eq(a[i],v));
      p.hint=b('將指定非零候選值代入；只餘 k 是未知數。','Substitute the stated nonzero candidate, leaving k as the only unknown.');
      p.solution=b('代入後 '+a*n*n+' + ('+num(n)+')k + ('+num(c)+') = '+num(right)+'，得 k = '+num(k)+'。兩邊都是 '+num(right)+'。','Substitution gives '+a*n*n+' + ('+num(n)+')k + ('+num(c)+') = '+num(right)+', so k = '+num(k)+'. Both sides equal '+num(right)+'.');
    }else{
      let candidate;
      if(family==='candidate'){
        const root=first?-1:pick(r,[-1,1])*rnd(r,1,5),d=first?2:rnd(r,1,6),a=first?3:rnd(r,-3,5),c=root*(root+d)-a*root;e={left:[product([term(1,v)],[term(1,v),term(d)])],right:lhs(0,a,c,v),v};candidate=q(first||r()<.5?root:root+1);
      }else{
        const n=first?3:pick(r,[-1,1])*rnd(r,1,8),d=first?2:rnd(r,2,5),scale=first?4:rnd(r,1,4)*d,off=first?0:pick(r,[0,0,1]);
        candidate=N.frac(n,d);e={left:[product([term(1,v)],[term(1,v),term(scale)])],right:[term(1,v,2),term(scale*n/d+off)],v};
      }
      const L=evaluate(e.left,{[v]:candidate}),R=evaluate(e.right,{[v]:candidate}),ok=N.same(L,R);
      p.prompt=b(original(e)+'。檢查候選值 '+v+' = '+str(candidate)+'，寫原左右方的值，並判斷是否為根。',original(e)+'. Test '+v+' = '+str(candidate)+'. Give both original side values and decide whether it is a root.');
      p.fields=[b('原左方值','Original left value'),b('原右方值','Original right value'),b('是根嗎？','Is it a root?')];p.fieldChoices={2:[['yes',b('是','Yes')],['no',b('否','No')]]};p.answer=[str(L),str(R),ok?'yes':'no'];
      p.grade=a=>Array.isArray(a)&&eq(a[0],L)&&eq(a[1],R)&&a[2]===p.answer[2];p.hint=b('把負數或分數加括號代入原式兩邊。兩邊相等即成立。','Bracket the substituted value in both original sides. Equality of those values is the test.');
      p.diagnose=a=>Array.isArray(a)&&a[2]==='no'&&ok&&L[0]!==0n?b('根不一定令原來每邊為零。比較原左右方是否相等。','A root need not make each original side zero. Compare their values.'):p.hint;
      p.solution=b('左方 '+str(L)+'，右方 '+str(R)+'；'+(ok?'相等，是根。':'不相等，不是根。'),'Left '+str(L)+', right '+str(R)+'. '+(ok?'They agree; it is a root.':'They differ; it is not a root.'));
    }
    p.diagnose||=()=>p.hint;return p;
  }
  function section(number,path,title,modules,banks,build){
    const seen=[0,0,0];return {number,path,title,modules,practiceText:fmt,practiceCardText:fmt,generate:(r,l)=>build(r,l),practice(r,l){const i=seen[l]++,fs=banks[l];return build(r,l,fs[i%fs.length],i<fs.length);}};
  }
  const two=section(2,'1.2-quadratic-equations',b('一元二次方程','Quadratic equations in one unknown'),[sortLab,candidateLab],banks,practice);
  const helpers={G,M,N,C,V,b,q,add,sub,mul,div,eq,str,val,num,fmt,note,ev,formula,row,sel,field,rev,lines,label,numberLine,fractionSet,rootSetOK,term,termsText,lhs,rnd,pick,section};
  root.S4EquationTools=helpers;(root.S4Quadratics||={})[2]=two;
  if(typeof module!=='undefined'&&module.exports)module.exports={two,helpers,board,place,equation,collected,classify,triple,evaluate,original,sides,banks,practice};
})(globalThis);
