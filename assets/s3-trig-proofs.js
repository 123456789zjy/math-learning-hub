(function(root){
  'use strict';
  const M=root.MathRenderer,G=root.S1Planar,N=root.SchoolNumbers;
  const add=(a,b)=>['+',a,b],sub=(a,b)=>['-',a,b],mul=(a,b)=>['*',a,b],div=(a,b)=>['/',a,b],sq=a=>['sq',a];
  const is=(x,op)=>Array.isArray(x)&&x[0]===op,leaf=x=>!Array.isArray(x);
  const complementary={s:'C',c:'S',S:'c',C:'s'},sides={t:['s','c'],T:['S','C']};
  const one='1',theta='θ';
  function parts(e,op){return is(e,op)?[...parts(e[1],op),...parts(e[2],op)]:[e];}
  function key(e){
    if(leaf(e))return e;
    if(e[0]==='+'||e[0]==='*')return e[0]+'('+parts(e,e[0]).map(key).sort().join(',')+')';
    return e[0]+'('+e.slice(1).map(key).join(',')+')';
  }
  const same=(a,b)=>key(a)===key(b);
  const plainEqual=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
  function walk(e,at='r'){
    return [{path:at,e},...(leaf(e)?[]:e.slice(1).flatMap((child,i)=>walk(child,at+(i+1))))];
  }
  function at(e,path){
    if(!/^r[12]*$/.test(path))return undefined;
    for(const i of path.slice(1)){if(leaf(e)||e[+i]===undefined)return undefined;e=e[+i];}
    return e;
  }
  function replace(e,path,next){
    if(path==='r')return next;
    const index=+path[1],copy=e.slice();copy[index]=replace(copy[index],'r'+path.slice(2),next);return copy;
  }
  const positive=e=>leaf(e)?/^(?:[sctSCT]|[1-9]\d*)$/.test(e):['*','/','+','sq'].includes(e[0])&&e.slice(1).every(positive);
  function product(xs){return xs.length?xs.reduce(mul):one;}
  const squaredProduct=(a,b)=>a===one?b:b===one?a:same(a,b)?sq(a):mul(a,b);
  function factors(x){return parts(x,'*').flatMap(y=>is(y,'sq')?[y[1],y[1]]:[y]);}
  function factorQuotient(top,bottom){
    const a=factors(top),b=factors(bottom);let changed=false;
    for(let i=a.length-1;i>=0;i--){
      const j=b.findIndex(y=>same(y,a[i]));
      if(j<0||!positive(a[i]))continue;
      a.splice(i,1);b.splice(j,1);changed=true;
    }
    if(!changed)return null;
    return !b.length?product(a):div(product(a),product(b));
  }
  function weighted(x){
    if(is(x,'*')&&/^\d+$/.test(x[1]))return [+x[1],x[2]];
    if(is(x,'*')&&/^\d+$/.test(x[2]))return [+x[2],x[1]];
    return [1,x];
  }
  const RULE={
    complement:['互餘角關係','Complementary angles'],quotient:['正切商式','Tangent quotient'],
    reciprocal:['互餘正切互為倒數','Reciprocal complementary tangents'],pyth:['平方和恆等式','Squared-sum identity'],
    expandOne:['將 1 展開成平方和','Expand 1 as a squared sum'],difference:['由平方和移項','Rearrange the squared sum'],
    product:['乘積與分數相乘','Multiply into the fraction'],splitSquare:['拆出平方中的因子','Split off a factor of the square'],
    combine:['通分相加','Combine over a common denominator'],distribute:['分配分母並約分','Distribute the denominator and simplify'],
    collect:['合併同類項','Collect like terms'],cancel:['約去共同非零因子','Cancel a common nonzero factor'],
    invert:['除以分數即乘其倒數','Divide by a fraction using its reciprocal'],commute:['交換因子或加數','Commute factors or addends'],
    factor:['抽出每個加項的公因子','Factor a common factor from every term'],
    cancelPart:['只從分子的一個加項約去因子','Cancel from just one numerator term'],divideZero:['兩端除以 sin θ − cos θ','Divide by sin θ − cos θ'],
    equalTan:['兩個互餘正切相等','Equate complementary tangents'],example:['以同一數值作為證明','Use one matching value as proof']
  };
  const VALID=Object.keys(RULE).slice(0,15);
  function applyRule(e,id){
    const a=leaf(e)?null:e[1],b=leaf(e)?null:e[2];
    switch(id){
      case 'complement':return leaf(e)?complementary[e]||null:null;
      case 'quotient':
        if(leaf(e)&&sides[e])return div(...sides[e]);
        for(const [name,pair] of Object.entries(sides))if(is(e,'/')&&same(a,pair[0])&&same(b,pair[1]))return name;
        return null;
      case 'reciprocal':
        if(e==='t'||e==='T')return div(one,e==='t'?'T':'t');
        if(is(e,'/')&&a===one&&(b==='t'||b==='T'))return b==='t'?'T':'t';
        return null;
      case 'pyth':
        return [add(sq('s'),sq('c')),add(sq('S'),sq('C'))].some(x=>same(e,x))?one:null;
      case 'expandOne':return e===one?add(sq('s'),sq('c')):null;
      case 'difference':
        if(is(e,'-')&&a===one&&is(b,'sq')){
          const x={s:'c',c:'s',S:'C',C:'S'}[b[1]];if(x)return sq(x);
        }
        return null;
      case 'product':
        if(!is(e,'*'))return null;
        if(a===one||b===one)return a===one?b:a;
        if(is(a,'/')&&positive(a[2]))return div(squaredProduct(a[1],b),a[2]);
        if(is(b,'/')&&positive(b[2]))return div(squaredProduct(a,b[1]),b[2]);
        if(same(a,b))return sq(a);
        return null;
      case 'splitSquare':return is(e,'/')&&is(a,'sq')&&positive(b)?mul(a[1],div(a[1],b)):null;
      case 'combine':{
        if(!is(e,'+'))return null;
        const f=is(a,'/')?a:is(b,'/')?b:null;if(!f||!positive(f[2]))return null;
        const other=f===a?b:a;
        return div(add(f[1],squaredProduct(other,f[2])),f[2]);
      }
      case 'distribute':
        if(is(e,'/')&&is(a,'+')&&positive(b)){
          const share=x=>factorQuotient(x,b)||div(x,b);return add(share(a[1]),share(a[2]));
        }
        return null;
      case 'collect':{
        if(!is(e,'+'))return null;const [m,x]=weighted(a),[n,y]=weighted(b);
        return same(x,y)?mul(String(m+n),x):null;
      }
      case 'cancel':return is(e,'/')?factorQuotient(a,b):null;
      case 'invert':return is(e,'/')&&is(b,'/')&&positive(b[1])&&positive(b[2])?
        a===one?div(b[2],b[1]):div(squaredProduct(a,b[2]),b[1]):null;
      case 'factor':{
        if(!is(e,'+'))return null;
        const x=parts(a,'*'),y=parts(b,'*');
        const i=x.findIndex(v=>v!==one&&y.some(w=>same(v,w)));if(i<0)return null;
        const common=x.splice(i,1)[0],j=y.findIndex(w=>same(w,common));y.splice(j,1);
        return mul(common,add(product(x),product(y)));
      }
      case 'commute':return (is(e,'*')||is(e,'+'))&&!same(a,b)?[e[0],b,a]:null;
      default:return null;
    }
  }
  const startLeft=add(mul('t','C'),'c'),startRight=div(one,'c');
  const domain=['0° < θ < 90°，sin θ、cos θ 及 tan θ 均為正數。','For 0° < θ < 90°, sin θ, cos θ and tan θ are all positive.'];
  const errs={
    scope:['這個理由不適用於所選子式。請檢查該子式的運算及兩個因子。','This reason does not apply to the selected expression. Inspect its operation and factors.'],
    cancelPart:['分子是一個和。公因子必須屬於每一項，才能從整個分子約去；也可把分母分配到各項。','The numerator is a sum. Cancellation needs a factor common to every term. You can also distribute the denominator.'],
    divideZero:['θ = 45° 時 sin θ − cos θ = 0。這一步會失去定義域內的一個角。','At θ = 45°, sin θ − cos θ = 0. This division would discard an angle in the domain.'],
    equalTan:['互餘正切互為倒數。45° 是數值碰巧相等的特例；在 3–4–5 圖中比較兩個方向。','Complementary tangents are reciprocal. They coincide at 45°. Compare the two directions in the 3–4–5 triangle.'],
    example:['一次相等只檢查一個角。證明需要對整個銳角範圍有效的理由。','A matching value checks one angle. A proof needs a step valid throughout the acute domain.'],
    choose:['請先選擇一端、其中一個子式及理由。','Select a side, a subexpression and a reason.'],
    limit:['此路徑已展開很多層。撤回一步或收合平方和，再選另一個子式。','This route has expanded many layers. Undo a step or collapse a squared sum, then select another expression.']
  };
  function text(e,v=theta,parent=''){
    if(leaf(e)){
      if(/^\d+$/.test(e))return e;
      const name={s:'sin',c:'cos',t:'tan'}[e.toLowerCase()];
      return name+(e===e.toUpperCase()?'(90°−'+v+')':' '+v);
    }
    if(is(e,'sq')){
      const a=e[1];if(leaf(a)&&!/\d/.test(a))return text(a,v).replace(/^(sin|cos|tan)/,'$1²');
      return '('+text(a,v)+')²';
    }
    const wrap=(a,op)=>text(a,v,op),join={'+':' + ','-':' − ','*':' · ','/':' / '};
    let result=wrap(e[1],e[0])+join[e[0]]+wrap(e[2],e[0]);
    if(parent==='/'||parent==='*'&&(is(e,'+')||is(e,'-'))||parent==='-'&&!leaf(e))result='('+result+')';
    return result;
  }
  function formula(e,v=theta){
    if(leaf(e)){
      if(/^\d+$/.test(e))return e;
      return {s:'sin',c:'cos',t:'tan'}[e.toLowerCase()]+(e===e.toUpperCase()?'(90° − '+M.variable(v)+')':' '+M.variable(v));
    }
    if(is(e,'sq')){
      if(leaf(e[1])&&!/^\d+$/.test(e[1]))return formula(e[1],v).replace(/^(sin|cos|tan)/,a=>M.power(a,2));
      return M.power('('+formula(e[1],v)+')',2);
    }
    if(is(e,'/'))return M.fraction(formula(e[1],v),formula(e[2],v));
    const part=x=>is(e,'*')&&(is(x,'+')||is(x,'-'))?'('+formula(x,v)+')':formula(x,v);
    return part(e[1])+({'+':' + ','-':' − ','*':' · '})[e[0]]+part(e[2]);
  }
  function focusedFormula(e,path,here='r'){
    if(!path||!path.startsWith(here)||leaf(e)&&here!==path)return formula(e);
    if(here===path)return '<span style="border-bottom:3px solid var(--lab-accent,#087a73)">'+formula(e)+'</span>';
    const a=focusedFormula(e[1],path,here+'1');
    if(is(e,'sq'))return M.power('('+a+')',2);
    const b=focusedFormula(e[2],path,here+'2');
    if(is(e,'/'))return M.fraction(a,b);
    const bracket=(x,printed)=>is(e,'*')&&(is(x,'+')||is(x,'-'))?'('+printed+')':printed;
    return bracket(e[1],a)+({'+':' + ','-':' − ','*':' · '})[e[0]]+bracket(e[2],b);
  }
  function scopeLabel(e,path,u){
    if(path==='r')return u.t('整式','Whole expression');
    const location=[];
    for(const index of path.slice(1)){
      const n=+index,word={
        '/':[['分子','numerator'],['分母','denominator']],
        '+':[['第一加項','first term'],['第二加項','second term']],
        '-':[['被減項','first term'],['減項','subtracted term']],
        '*':[['第一因子','first factor'],['第二因子','second factor']],
        sq:[['底數','base']]
      }[e[0]][n-1];
      location.push(u.t(...word));e=e[n];
    }
    return location.join(' › ');
  }
  function initial(){
    return {left:startLeft,right:startRight,side:'',path:'',reason:'',history:[],error:'',height:4,claim:'identity'};
  }
  function completed(s){return s.history.length>0&&same(s.left,s.right);}
  function operate(s,kind,value){
    if(kind==='side')return {...s,side:value,path:'r',reason:'',error:''};
    if(kind==='node')return {...s,path:value,reason:'',error:''};
    if(kind==='reason')return {...s,reason:value,error:''};
    if(kind==='apply'){
      if(!s.side||!s.path||!s.reason)return {...s,error:'choose'};
      const e=at(s[s.side],s.path);if(e===undefined)return {...s,error:'scope'};
      const next=applyRule(e,s.reason);
      if(!next)return {...s,error:errs[s.reason]?s.reason:'scope'};
      const result=replace(s[s.side],s.path,next);
      if(walk(result).length>55||s.history.length>=48)return {...s,error:'limit'};
      const step={side:s.side,before:s[s.side],after:result,source:e,next,rule:s.reason,path:s.path};
      return {...s,[s.side]:result,path:'r',reason:'',error:'',history:[...s.history,step]};
    }
    if(kind==='undo-proof'&&s.history.length){
      const last=s.history.at(-1);return {...s,[last.side]:last.before,side:last.side,path:last.path,reason:'',error:'',history:s.history.slice(0,-1)};
    }
    if(kind==='height'||kind==='pose')return {...s,height:G.clamp(Number(value),.5,8)};
    if(kind==='claim')return {...s,claim:value};
    return s;
  }
  const mainLeft=[['C','complement'],['t','quotient'],[mul(div('s','c'),'s'),'product'],[add(div(sq('s'),'c'),'c'),'combine'],[add(sq('s'),sq('c')),'pyth']];
  const mainRight=[[one,'expandOne'],[div(add(sq('s'),sq('c')),'c'),'distribute'],[div(sq('s'),'c'),'splitSquare'],[div('s','c'),'quotient'],['s','complement']];
  function trace(start,steps){
    let current=start;const result=[];
    for(const [find,rule] of steps){
      const node=walk(current).find(o=>same(find,o.e));if(!node)throw Error('Unreachable proof step '+text(find));
      const after=applyRule(node.e,rule);if(!after)throw Error('Invalid proof reason '+rule);
      const next=replace(current,node.path,after);result.push({source:node.e,rule,next:after,before:current,after:next,path:node.path});current=next;
    }
    return result;
  }
  const leftTrace=trace(startLeft,mainLeft),rightTrace=trace(startRight,mainRight);
  function suggestion(s){
    if(!s.side)return null;
    const source=s[s.side],path=s.side==='left'?leftTrace:rightTrace;
    const expected=path.find(st=>same(st.before,source));
    if(expected)return expected;
    const list=s.side==='left'?mainLeft:mainRight;
    for(const [pattern,rule] of list){const at=walk(source).find(o=>same(o.e,pattern));if(at){const next=applyRule(at.e,rule);if(next)return {source:at.e,next,rule};}}
    const node=walk(source).find(o=>o.path===s.path);
    if(node)for(const rule of VALID.filter(r=>r!=='commute')){const next=applyRule(node.e,rule);if(next)return {source:node.e,next,rule};}
    return null;
  }
  const V=G.frame(86,186,19);
  function probe(s,u){
    const a=[0,0],b=[4,0],p=[4,s.height],v=V,side=Math.hypot(4,s.height),to3=Math.abs(s.height-3)<1e-10;
    const triangle=G.poly(v,[a,b,p],G.colors.ink,G.colors.teal,.07)+G.right(v,b,90,.4,G.colors.purple)+G.arc(v,a,0,G.bearing(p),.7,G.colors.teal)+
      G.label(v,a,'θ',G.colors.ink,15,[20,-6])+G.label(v,G.midpoint(a,b),'4',G.colors.ink,15,[0,16])+G.label(v,G.midpoint(b,p),String(s.height),G.colors.ink,15,[19,0])+
      G.mark(v,p,'peak',G.colors.teal,u.t('改變三角形高度','Change triangle height'),6).replace(/data-step="[^"]+"/,'data-step="5"');
    const digits=n=>G.number(G.round(n,5)),t=s.height/4;
    const correct=s.claim==='identity',l=correct?t*s.height/side+4/side:t,r=correct?side/4:4/s.height;
    let out=G.workspace(u.svg(triangle,['用來驗算的直角三角形','Right triangle for a numerical test'],280,220,'group'),
      u.select('claim',['驗算對象','Claim to test'],s.claim,[['identity',['原恆等式','Original identity']],['tan',['互餘正切相等？','Equal tangents?']]]).replace('<label>','<label style="min-width:0;overflow:hidden;padding:2px">')+
      G.actions(u.button('pose',['45° 特例','45° case'],'4')+u.button('pose',['3–4–5 三角形','3–4–5 triangle'],'3'))+
      u.range('height',['對邊長度','Opposite side length'],s.height,.5,8,.1));
    if(u.visible('values')){
      const fraction=(n,d)=>{const [a,b]=N.frac(n,d);return b===1n?String(a):M.fraction(a,b);};
      const left=to3?(correct?fraction(5,4):fraction(3,4)):digits(l),right=to3?(correct?fraction(5,4):fraction(4,3)):digits(r);
      out+='<div data-trig-proof="values" data-lab-result>'+u.math((correct?'LHS':'tan '+M.variable(theta))+' '+(to3?'=':'≈')+' '+left+'　 '+(correct?'RHS':'tan(90° − '+M.variable(theta)+')')+' '+(to3?'=':'≈')+' '+right)+
        note(u,Math.abs(l-r)<1e-9?['此角的兩個值相同。證明板仍需符號步驟。','The values agree at this angle. The proof board still requires symbolic steps.']:['此角的兩個值不同，是反例。','The two values differ at this angle, giving a counterexample.'])+'</div>';
    }
    return out;
  }
  const note=(u,t)=>'<p class="lab-caption">'+M.escape(u.t(...t))+'</p>';
  const reveal=(u,k,z,e)=>u.reveal(k,[z,e],['收起'+z,'Hide '+e.toLowerCase()]);
  function mathButton(key,value,body,active,label){
    return '<button type="button" data-lab-action="'+key+'" data-value="'+M.escape(value)+'" aria-pressed="'+Boolean(active)+'"'+(label?' aria-label="'+M.escape(label)+'"':'')+'>'+body+'</button>';
  }
  const sideName=(side,u)=>side==='left'?u.t('左端','Left'):u.t('右端','Right');
  const line=(u,step)=>u.math(formula(step.source)+' → '+formula(step.next))+'<span>'+M.escape(u.t(...RULE[step.rule]))+'</span>';
  const identityList=()=>[div('s','c'),add(sq('s'),sq('c')),'C','S',div(one,'T')].map((x,i)=>M.equation(formula(['t',one,'s','c','t'][i])+' = '+formula(x))).join('');
  function render(s,u){
    const current=s.side?s[s.side]:null,selected=current&&at(current,s.path);
    let board='<div data-trig-proof="board">'+note(u,['對任意銳角 θ，從哪一端開始？哪個因子可以先換成同一個角的比值？','For every acute θ, which side will you start from? Which factor could use the same angle as the others?'])+
      '<div style="display:flex;align-items:center;justify-content:center;flex-wrap:wrap;gap:.65rem" class="math">'+
      mathButton('side','left',focusedFormula(s.left,s.side==='left'?s.path:''),s.side==='left',u.t('選左端','Choose left side')+' · '+text(s.left))+'<span>≡</span>'+
      mathButton('side','right',focusedFormula(s.right,s.side==='right'?s.path:''),s.side==='right',u.t('選右端','Choose right side')+' · '+text(s.right))+'</div>';
    if(s.side){
      board+=note(u,[sideName(s.side,{t:(z)=>z})+'：點選要改寫的整式、項或因子。',sideName(s.side,{t:(_,e)=>e})+' side: select the whole expression, a term or a factor.'])+
        '<div class="controls math" data-trig-proof="nodes">'+walk(current).map(({e,path})=>{
          const location=scopeLabel(current,path,u),twins=walk(current).filter(o=>same(o.e,e)).length>1;
          return mathButton('node',path,formula(e)+(twins?'<br><small style="font-family:var(--font-ui, sans-serif)">'+M.escape(location)+'</small>':''),s.path===path,location+' · '+text(e));
        }).join('')+'</div>';
      const choices=VALID.filter(rule=>selected&&applyRule(selected,rule));
      // Include scoped mismatches so that a learner must justify the chosen replacement.
      const unfit=['complement','quotient','pyth'].find(r=>!choices.includes(r));
      if(unfit)choices.push(unfit);
      const errors=is(selected,'/')?['cancelPart','divideZero']:selected==='t'||selected==='T'?['equalTan','example']:['example','divideZero'];
      const reasons=[...choices,...errors];
      board+=note(u,['選擇這個子式可用的理由，再套用。','Choose a reason for this particular expression, then apply it.'])+
        '<div class="controls" data-trig-proof="reasons">'+reasons.map(r=>{
          const next=applyRule(selected,r),math=next?formula(selected)+' → '+formula(next):null;
          return mathButton('reason',r,M.escape(u.t(...RULE[r]))+(math?'<br><span class="math">'+math+'</span>':''),s.reason===r);
        }).join('')+'</div>'+G.actions(u.button('apply',['套用理由','Apply reason'])+(s.history.length?u.button('undo-proof',['撤回上一個證明步驟','Undo last proof step']):''));
      if(s.error)board+='<div role="status" data-trig-proof="diagnosis">'+note(u,errs[s.error])+'</div>';
    }
    if(s.history.length){
      board+='<ol data-trig-proof="ledger">'+s.history.map(st=>'<li>'+M.escape(sideName(st.side,u))+' · '+M.escape(u.t(...RULE[st.rule]))+u.math(formula(st.after))+'</li>').join('')+'</ol>';
      if(completed(s))board+='<p role="status" data-trig-proof="complete">'+M.escape(u.t('兩端已化為相同的式。每一步在銳角定義域內有效，恆等式得證。','Both sides now have the same expression. Each step holds on the acute domain, proving the identity.'))+'</p>';
    }
    let extra=G.actions(reveal(u,'identities','五條基本恆等式','Five basic identities')+reveal(u,'hint','此子式提示','Selected-term hint')+reveal(u,'step','一個有理據的步驟','One justified step')+reveal(u,'chain','完整證明','Complete chain')+reveal(u,'probe','獨立數值驗算','Numerical probe'));
    if(u.visible('identities'))extra+='<div data-trig-proof="identities" data-lab-result>'+identityList()+'</div>';
    if(u.visible('hint')){
      const h=!selected?['先選擇一端，再指向其中一個子式。','Choose a side and select a subexpression.']:selected===one?['可把 1 看成哪兩個平方的和？','Which two squares sum to 1?']:is(selected,'/')?['檢查整個分子和分母。哪些因子在銳角範圍內不為零？','Inspect the entire numerator and denominator. Which factors are nonzero on the acute domain?']:
        leaf(selected)?['看角和函數名稱，檢查能否改作同角的商式或互餘函數。','Read the function and angle. Could its quotient or complementary function help?']:
        ['要通分或乘入分數，先辨認分母及每一個完整的加項。','Identify the denominator and each whole term before combining or distributing.'];
      extra+='<div data-lab-result>'+note(u,h)+'</div>';
    }
    if(u.visible('step')){
      const st=suggestion(s);
      extra+='<div data-trig-proof="step" data-lab-result>'+(st?line(u,st):note(u,[s.side?'選擇另一個可改寫的子式。':'先選起始端。',s.side?'Select a different subexpression to rewrite.':'Choose a starting side.']))+'</div>';
    }
    if(u.visible('chain')){
      const steps=s.side==='right'?rightTrace:leftTrace;
      extra+='<div data-trig-proof="chain" data-lab-result>'+note(u,domain)+u.math(formula(steps[0].before))+
        '<ol>'+steps.map(st=>'<li>'+M.escape(u.t(...RULE[st.rule]))+u.math('= '+formula(st.after))+'</li>').join('')+'</ol></div>';
    }
    if(u.visible('probe'))extra+=G.actions(reveal(u,'values','驗算的左右值','Numerical values'))+probe(s,u);
    return board+'</div>'+extra;
  }
  const lab={title:['建立有理據的恆等變換','Build a justified identity proof'],initial,act:operate,render,
    move(s,key,point){if(key!=='peak')return s;return operate(s,'height',G.round(V.world(point)[1],1));}};
  const tagged=new Map();
  function quote(e,v){
    const source=text(e,v);if(!tagged.has(source))tagged.set(source,formula(e,v));
    return '“'+source+'”';
  }
  function formatted(s){
    return String(s).split(/(“[^”]+”)/g).map(piece=>{
      const math=piece.startsWith('“')&&tagged.get(piece.slice(1,-1));
      return math?'<span class="math">'+math+'</span>':M.escape(piece);
    }).join('');
  }
  function flip(e){
    if(leaf(e))return /^\d+$/.test(e)?e:e===e.toUpperCase()?e.toLowerCase():e.toUpperCase();
    return [e[0],...e.slice(1).map(flip)];
  }
  const times=(n,x)=>n===1?x:mul(String(n),x);
  function design(kind,m){
    let start,end,paths=[];
    const eye=add(sq('s'),sq('c')),tan=div('s','c'),inverse=div('c','s');
    if(kind==='collect'){
      const n=String(m+1),den=mul(n,'c'),sum=add(times(m,'s'),'s');
      start=div(add(times(m,'C'),'s'),den);end='t';
      paths=[[['C','complement'],[sum,'collect'],[div(mul(n,'s'),den),'cancel'],[tan,'quotient']]];
    }else if(kind==='difference'){
      const diff=sub(one,sq('C')),den=times(m,'c');start=div(times(m,diff),den);end='c';
      const done=[div(times(m,sq('c')),den),'cancel'];
      paths=[[['C','complement'],[sub(one,sq('s')),'difference'],done],[[diff,'difference'],['S','complement'],done]];
      if(m>1)paths.push([[start,'cancel'],['C','complement'],[sub(one,sq('s')),'difference'],[div(sq('c'),'c'),'cancel']]);
    }else if(kind==='reciprocal'){
      start=add(times(m,mul('s','T')),'S');end=mul(String(m+1),'c');
      const final=[[mul('s',inverse),'product'],[div(mul('s','c'),'s'),'cancel'],[add(times(m,'c'),'c'),'collect']];
      paths=[
        [['S','complement'],['T','reciprocal'],['t','quotient'],[div(one,tan),'invert'],...final],
        [['T','quotient'],['S','complement'],['C','complement'],['S','complement'],...final]
      ];
    }else if(kind==='unit-product'){
      const middle=mul(startLeft,'c');start=times(m,middle);end=String(m);
      const steps=[...mainLeft,[mul(startRight,'c'),'product'],[div('c','c'),'cancel']];
      if(m>1)steps.push([mul(String(m),one),'product']);paths=[steps];
    }else if(kind==='challenge'){
      const diff=sub(one,sq('S')),bottom=mul('C','t'),top=times(m,sq('s')),single=times(m,'s');
      start=div(times(m,diff),bottom);end=times(m,'c');
      const changeTop=[['S','complement'],[sub(one,sq('c')),'difference']];
      const otherTop=[[diff,'difference'],['C','complement']];
      const changeBottom=[['C','complement'],['t','quotient'],[mul('s',tan),'product']];
      const full=[[div(top,div(sq('s'),'c')),'invert'],[div(mul(top,'c'),sq('s')),'cancel']];
      paths=[[...changeTop,...changeBottom,...full],[...otherTop,...changeBottom,...full],
        [...changeTop,['C','complement'],[div(top,mul('s','t')),'cancel'],['t','quotient'],[div(single,tan),'invert'],[div(mul(single,'c'),'s'),'cancel']]];
    }else{
      const n=String(m),sum=add(mul(n,sq('C')),mul(n,sq('c'))),den=mul(n,'c');start=div(sum,den);end=div(one,'c');
      const fact=[add(mul(n,sq('s')),mul(n,sq('c'))),'factor'],collapse=[eye,'pyth'],unit=[mul(n,one),'product'];
      paths=[[['C','complement'],fact,collapse,unit,[div(n,den),'cancel']],
        [[sum,'factor'],[div(mul(n,add(sq('C'),sq('c'))),den),'cancel'],['C','complement'],collapse]];
    }
    return {start,end,paths};
  }
  const banks=[['collect','difference'],['reciprocal','unit-product'],['challenge','factor']];
  function evaluateProof(q,raw){
    const input=Array.isArray(raw)?raw[0]:raw;
    const codes=String(input??'').trim().split(/[\s,，、]+/).filter(Boolean);
    let expression=q.start;
    const earned=new Set(),steps=[];
    for(let i=0;i<codes.length;i++){
      const c=q.cards.find(c=>c.code===codes[i]);let error='';
      if(!c)error='unknown';
      else if(errs[c.rule])error=c.rule;
      else{
        const node=walk(expression).find(o=>same(o.e,c.source));
        const after=node&&applyRule(node.e,c.rule);
        if(!after)error='scope';
        else{
          const next=replace(expression,node.path,after);
          steps.push({before:expression,source:node.e,rule:c.rule,after:next});expression=next;
          if(c.rule==='complement'||c.rule==='reciprocal')earned.add('complement');
          if(['quotient','pyth','difference'].includes(c.rule))earned.add('identity');
          if(['factor','cancel','collect','combine','product','distribute','invert'].includes(c.rule))earned.add('algebra');
        }
      }
      if(error)return {ok:false,error,position:i+1,earned:[...earned],steps,expression};
    }
    const ok=steps.length>0&&same(expression,q.end);
    if(ok)earned.add('complete');
    const domainMissing=ok&&q.requiresDomain&&(!Array.isArray(raw)||raw[1]!=='positive');
    if(ok&&q.requiresDomain&&!domainMissing)earned.add('domain');
    return {ok:ok&&!domainMissing,error:domainMissing?'domain':ok?'':'unfinished',position:steps.length+1,steps,earned:[...earned],expression};
  }
  function generate(rng,level,forced,first=false){
    const pool=banks[level],kind=forced||pool[G.integer(rng,0,pool.length-1)];
    const amount=kind==='factor'?G.integer(rng,2,8):first?1:G.integer(rng,1,6),mirror=!first&&rng()<.5;
    const v=first?theta:['α','β','x','t','θ'][G.integer(rng,0,4)];
    const d=design(kind,amount),map=e=>mirror?flip(e):e,start=map(d.start),end=map(d.end);
    const paths=d.paths.map(path=>path.map(([e,k])=>[map(e),k]));
    const cards=[];
    function addCard(source,rule){
      if(cards.some(c=>c.rule===rule&&same(c.source,source)))return;
      cards.push({source,rule,next:applyRule(source,rule)});
    }
    paths.forEach(path=>path.forEach(([e,k])=>addCard(e,k)));
    addCard(start,level===0?'example':level===1?'equalTan':'cancelPart');
    if(level===2)addCard(start,'divideZero');
    for(let i=cards.length-1;i>0;i--){const j=G.integer(rng,0,i);[cards[i],cards[j]]=[cards[j],cards[i]];}
    cards.forEach((c,i)=>{
      c.code=String(i+1);
      const formula=c.next?quote(c.source,v)+' → '+quote(c.next,v):'';
      const label=RULE[c.rule].map(s=>s.replaceAll('θ',v));
      c.title=label.map(t=>formula?t+' · '+formula:t);
    });
    const codePath=path=>path.map(([e,k])=>cards.find(c=>c.rule===k&&same(c.source,e)).code).join(' ');
    const sequences=paths.map(codePath),promptEq=quote(start,v)+' ≡ '+quote(end,v);
    const q={family:kind,variable:v,start,end,cards,proofCards:cards,fields:[['我的有理據步驟（可點選或輸入代號）','My justified steps (select or enter codes)']],
      prompt:['對每一個銳角 '+v+'，由左端證明 '+promptEq+'。按現在式中存在的子式選取轉換及理由。相同步驟卡可再使用。','For every acute '+v+', prove '+promptEq+' from the left. Choose a rewrite and reason for a subexpression that currently exists. A card may be used again.'],
      answer:[sequences[0]],alternatives:sequences,hint:['找出仍帶有互餘角的三角函數，或先檢查分子與分母能否獨立整理。','Look for a complementary argument, or examine whether the numerator and denominator can be simplified independently.']};
    if(level===2){
      q.requiresDomain=true;
      q.fields.push(['約分的定義域理由','Domain reason for cancellation']);
      const options=[
        ['positive',['銳角的正弦和餘弦都大於零，題中的正整數因子也非零。','Sine and cosine are positive for an acute angle, and the positive integer factors are nonzero.']],
        ['sample',['在 45° 試算時，分母不為零。','The denominator is nonzero in a test at 45°.']],
        ['difference',['任何銳角的正弦和餘弦都不同。','Sine and cosine differ at every acute angle.']]
      ];
      for(let i=options.length-1;i>0;i--){const j=G.integer(rng,0,i);[options[i],options[j]]=[options[j],options[i]];}
      q.fieldChoices={1:options};q.answer.push('positive');
    }
    const route=trace(start,paths[0]);
    const explains=lang=>route.map(st=>quote(st.after,v)+' ('+RULE[st.rule][lang]+')').join(' → ');
    q.solution=[explains(0)+'。在銳角範圍內各三角比均為正數。',explains(1)+'. The ratios are positive on the acute domain.'];
    q.grade=raw=>evaluateProof(q,raw).ok;
    q.diagnose=raw=>{
      const r=evaluateProof(q,raw),status=['已完成 '+r.steps.length+' 個有效步驟。','Valid steps completed: '+r.steps.length+'.'];
      if(r.error==='domain')return ['整條符號證明成立。約分還需在每一個允許的角下分母都非零；45° 的正弦與餘弦相等。','Your symbolic chain is complete. The cancelled factors must be nonzero for every acute angle. Sine and cosine do coincide at 45°.'];
      const reason=errs[r.error]||(r.error==='unfinished'?['目前式還未到達右端，請檢查還需哪一個恆等變換或約分。','The expression has not yet reached the right side. Check which identity or full cancellation remains.']:['請使用列出的步驟代號，而非數值或目標式。','Use the listed step codes. A number or copied target cannot supply a proof.']);
      const progress=[['互餘','complement'],['恆等式','identity'],['代數','algebra']].filter((_,i)=>r.earned.includes(['complement','identity','algebra'][i]));
      return reason.map((s,i)=>status[i]+' '+(progress.length?progress.map(p=>p[i]).join(' / ')+' · ':'')+(r.error==='unfinished'?'':(i?'Step ':'第 ')+r.position+(i?' · ':' 步 · '))+s.replaceAll('θ',v));
    };
    return q;
  }
  const seen=[0,0,0],section={number:6,path:'7.6-simple-identity-proofs',title:['簡單三角恆等式的證明','Proofs of Simple Trigonometric Identities'],
    modules:[lab],practiceText:formatted,practiceCardText:formatted,generate:(r,l)=>generate(r,l),
    practice(r,l){const list=banks[l],n=seen[l]++;return generate(r,l,list[n%list.length],n<list.length);}};
  (root.S3TrigSections||={})[6]=section;
  if(typeof module!=='undefined'&&module.exports)module.exports={section,applyRule,walk,at,replace,same,positive,completed,operate,generate,evaluateProof,banks,trace,text,formula,startLeft,startRight,mainLeft,mainRight,design,VALID};
})(globalThis);
