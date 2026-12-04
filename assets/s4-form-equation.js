(function(root){
  'use strict';
  const H=root.S4EquationTools,{G,M,N,C,b,q,add,mul,sub,div,eq,str,val,num,fmt,note,ev,formula,row,sel,field,rev,numberLine,rnd,pick,section}=H;
  const allowed=v=>{const n=q(v);return n&&Math.abs(val(n))<=10000?n:null;};
  const factorFor=v=>{const [n,d]=q(v);return [String(d),String(-n)];};
  const multiplyFactors=(f,g,k=1)=>[mul(f[0],g[0]),add(mul(f[0],g[1]),mul(f[1],g[0])),mul(f[1],g[1])].map(c=>mul(c,k));
  const primitive=(u,v)=>multiplyFactors(factorFor(u),factorFor(v));
  const valuesAt=(t,x)=>add(mul(add(mul(t[0],x),t[1]),x),t[2]);
  const affine=(f,x)=>add(mul(f[0],x),f[1]);
  function polynomial(xs,vars){
    return xs.map(q).map((c,i)=>({c,v:vars[i]})).filter(({c})=>c[0]).map(({c,v},i)=>{
      const magnitude=c[0]<0n?mul(c,-1):c;return (c[0]<0n?(i?' − ':'−'):i?' + ':'')+(v&&eq(magnitude,1)?'':str(magnitude))+v;
    }).join('')||'0';
  }
  const linear=f=>polynomial(f,['x','']),quad=t=>polynomial(t,['x²','x','']);
  const triple=t=>'('+t.map(x=>num(str(q(x)))).join(', ')+')';
  function assess(raw,u,v,requirement){
    if(!Array.isArray(raw)||raw.length!==3||!raw.every(x=>q(x)))return 'input';const t=raw.map(q),want=primitive(u,v);
    if(!t[0][0])return t.some(p=>p[0])?'degree':'identity';
    const tests=[u,v].map(x=>valuesAt(t,x));if(tests.some(n=>n[0]))return 'roots';
    if(!t.every((c,i)=>eq(mul(c,want[0]),mul(t[0],want[i]))))return 'multiplicity';
    if(requirement==='integer'&&!t.every(c=>c[1]===1n))return 'integer';
    if(requirement==='primitive'&&!t.every((c,i)=>eq(c,want[i])))return 'normal';return 'ok';
  }
  const feedback={input:b('請填齊三個有理數係數。','Enter all three rational coefficients.'),degree:b('首項係數為 0，這並非二次方程。','The leading coefficient is zero, so this is not quadratic.'),identity:b('兩邊恆為零，每個實數皆為解。','Both sides are identically zero, so every real number solves it.'),roots:b('至少一個指定值代入左方後不等於 0。','At least one prescribed value gives a nonzero left side.'),multiplicity:b('這個數是根，但另一個一次因式在此不為零；題目要求二重根。','This value is a root but the other linear factor does not vanish there. A double root is required.'),integer:b('根與重數正確；本題要求所有係數為整數。','The roots and multiplicities agree. Here every coefficient must be integral.'),normal:b('根與重數正確；請約去公因數，並令首項係數為正。','The roots and multiplicities agree. Remove common factors and use a positive leading coefficient.'),ok:b('指定的根及重數全部符合。','The prescribed roots and multiplicities agree.')};
  const presets={rational:['-5/3','1/2'],zero:['0','-2'],repeated:['-3/4','-3/4'],unreduced:['-10/6','3/6']};
  const titles={rational:b('兩個有理根','Two rational roots'),zero:b('其中一根為 0','One root at zero'),repeated:b('重合的根','Coincident roots'),unreduced:b('未約分的根','Unreduced fractions')};
  function initial(pose='rational'){
    const [u,v]=presets[pose],f=factorFor(u),g=factorFor(v);
    const cards=[f,[g[0],String(-Number(g[1]))],g,[f[0],String(-Number(f[1]))]];
    return {pose,u,v,cards,slots:[null,null],pick:'',a:'1',b:'1',k:'1',msg:'',pin:null};
  }
  function place(s,id,slot){const i=Number(id),j=Number(slot);if(s.pick===''&&id==='')return {...s,msg:'pick'};
    if(!Number.isInteger(i)||!s.cards[i]||![0,1].includes(j))return s;const slots=s.slots.slice();slots[j]=i;return {...s,slots,pick:'',msg:''};}
  function work(s){if(s.slots.includes(null)||!allowed(s.k)||!allowed(s.u)||!allowed(s.v))return null;
    const factors=s.slots.map(i=>s.cards[i]),t=multiplyFactors(...factors,s.k),result=assess(t,s.u,s.v);return {factors,t,result};}
  function act(s,k,v){
    if(k==='pose')return initial(v);if(['u','v','a','b','k'].includes(k))return {...s,[k]:String(v),msg:''};
    if(k==='swap')return {...s,u:s.v,v:s.u,msg:''};
    if(k==='pick')return {...s,pick:v,msg:''};if(k==='place')return place(s,s.pick,v);
    if(k==='drop'){const [id,slot]=v.split('|');return place(s,id,slot);}
    if(k==='clear')return {...s,slots:[null,null],pick:'',msg:''};
    if(k==='make'){const f=[s.a,s.b].map(allowed);if(f.some(n=>!n||n[1]!==1n)||!f[0][0])return {...s,msg:'integer-factor'};
      const existing=s.cards.findIndex(card=>f.every((n,i)=>eq(n,card[i])));return existing>=0?{...s,pick:String(existing),msg:'made'}:{...s,pick:String(s.cards.length),cards:s.cards.concat([f.map(str)]),msg:'made'};}
    if(k==='check')return {...s,msg:'check'};if(k==='zero')return {...s,k:'0',msg:'check'};
    if(k==='pin'){if(s.pin)return {...s,pin:null,msg:''};const w=work(s);return w?.result==='ok'?{...s,pin:{u:s.u,v:s.v,t:w.t.map(str)},msg:''}:{...s,msg:'pin-invalid'};}
    return s;
  }
  const markUI={svg:()=>'',t:(z,e)=>e};
  function markers(s,u){return [['u','P',27,C.teal],['v','Q',56,C.purple]].filter(([k])=>allowed(s[k])).map(([key,tag,y,c])=>({v:val(q(s[key])),tag,y,c,drag:key,aria:u.t('指定根','Prescribed root')+' '+tag}));}
  function move(s,key,p){const axis=numberLine(markUI,markers(s,markUI),[]);return ['u','v'].includes(key)?{...s,[key]:String(G.clamp(Math.round(axis.at(p[0])*4)/4,-10000,10000)),msg:''}:s;}
  function rootControls(s,u){return sel(u,'pose',b('根的組合','Root pair'),s.pose,Object.entries(titles))+field('u',u.t('根 P','Root P'),s.u)+field('v',u.t('根 Q','Root Q'),s.v)+u.button('swap',b('交換兩個標記值','Exchange the two marked values'));}
  const rootsFigure=(s,u)=>numberLine(u,markers(s,u),b('兩個可移動的指定根','Two movable prescribed roots')).html+u.math(fmt('P = '+s.u+'　 Q = '+s.v));
  const tile=(text,attrs,pressed)=>'<button type="button" class="term-card math" style="touch-action:none" '+attrs+' aria-pressed="'+pressed+'">'+fmt(text)+'</button>';
  const build={title:b('從根構造兩個零因式','Build a vanishing factor for each root'),initial,act,move,fromDragStart:true,canDrop:(s,id,to)=>!!s.cards[+id]&&['0','1'].includes(to),
    render(s,u){const w=work(s),valid=[s.u,s.v,s.k].every(allowed),fig=rootsFigure(s,u)+u.math(fmt((s.k==='1'?'':s.k+' × ')+s.slots.map(i=>'('+(i===null?'□':linear(s.cards[i]))+')').join('')+' = 0'),true);
      let ctl=note(u,'如何使同一個式在兩個標記處皆等於零？先選或製作一次因式，再放入兩個位置。','How can one expression vanish at both marks? Choose or build a linear factor and put a factor in each slot.')+rootControls(s,u);
      ctl+=row(...s.cards.map((f,i)=>tile(linear(f),'data-object="'+i+'" data-lab-action="pick" data-value="'+i+'"',s.pick===String(i))))+
        row(...s.slots.map((id,i)=>tile(u.t('因式位置','Factor slot')+' '+(i+1)+'　'+(id===null?'□':linear(s.cards[id])),'data-receiver="'+i+'" data-lab-action="place" data-value="'+i+'"',false)));
      ctl+=field('a',u.t('自製因式的 x 係數','New factor x-coefficient'),s.a)+field('b',u.t('自製因式的常數','New factor constant'),s.b)+u.button('make',b('製作並選取因式','Create and select factor'))+
        field('k',u.t('全式乘數','Overall multiplier'),s.k)+row(u.button('zero',b('試乘零','Test zero multiplier')),u.button('check',b('核對兩個根及重數','Check roots and multiplicities')),u.button('clear',b('清空兩個位置','Clear both slots')),u.button('pin',s.pin?b('解除固定','Clear pinned result'):b('固定已驗方程','Pin verified equation')));
      if(!valid)ctl+=note(u,'根及乘數請用絕對值不超過 10000 的有理數。','Enter rational roots and a multiplier with magnitude at most 10000.');
      if(s.msg==='check'){if(w){let why=feedback[w.result];if(w.result==='roots'&&[s.u,s.v].some(r=>w.factors.some(f=>eq(affine(f,mul(r,-1)),0)&&!eq(affine(f,r),0))))why=b('有因式在指定值的相反數為零。檢查因式的常數符號。','A factor vanishes at the opposite of a prescribed value. Check its constant sign.');
          if(w.result==='roots'&&[s.u,s.v].some(r=>q(r)[1]>1n&&w.factors.some(f=>eq(affine(f,String(q(r)[1])),0))))why=b('有因式在分母的數值為零。將指定的整個分數代入，再看是否為零。','A factor vanishes at the denominator. Substitute the entire prescribed fraction to test it.');
          ctl+=ev(u,'check',...why);}else ctl+=note(u,'先填好兩個因式位置與有效的根及乘數。','Fill both factor slots and enter valid roots and a multiplier first.');}
      const msgs={pick:b('先選一張因式卡。','Select a factor card first.'),'integer-factor':b('請以非零整數首項和整數常數製作一次因式。','Use a nonzero integer leading coefficient and an integer constant.'),made:b('已選取這個因式，現在可點選位置。','This factor is selected. Choose its slot.'),'pin-invalid':b('先完成符合兩個指定根及重數的方程。','First build an equation with the prescribed roots and multiplicities.')};if(msgs[s.msg])ctl+=ev(u,'message',...msgs[s.msg]);
      if(s.pin)ctl+=formula(u,'pin','P = '+s.pin.u+', Q = '+s.pin.v+'　 '+quad(s.pin.t)+' = 0');
      let rs=row(...[['values','因式在 P、Q 的值','Factor readings at P and Q'],['expand','部分乘積與展開式','Partial products and expansion'],['normal','本題的最簡整數方程','Target primitive equation'],['verify','原方程的兩次驗算','Verify the constructed equation']].map(a=>rev(u,...a)));
      if(w){if(u.visible('values'))for(const [k,r] of [['P',s.u],['Q',s.v]])rs+=formula(u,'values',k+' = '+r+'　 (U, V) = ('+w.factors.map(f=>str(affine(f,r))).join(', ')+')');
        if(u.visible('expand')){const [f,g]=w.factors;rs+=formula(u,'expand',s.k+' × [('+str(mul(f[0],g[0]))+')x² + ('+str(mul(f[0],g[1]))+')x + ('+str(mul(f[1],g[0]))+')x + ('+str(mul(f[1],g[1]))+')] = '+quad(w.t));}
        if(u.visible('verify'))rs+=formula(u,'verify','P → '+str(valuesAt(w.t,s.u))+'　 Q → '+str(valuesAt(w.t,s.v)))+ev(u,'verification',...feedback[w.result]);}
      if(valid&&u.visible('normal'))rs+=formula(u,'normal',quad(primitive(s.u,s.v))+' = 0');
      return G.workspace(fig,ctl)+rs;
    }};
  const requirements={integer:b('整數係數，准許任何非零整數倍','Integer coefficients, including nonzero multiples'),primitive:b('最簡整數係數，且 a > 0','Primitive integers with a > 0')};
  const verifyInit=(pose='repeated')=>({...initial(pose),coeff:['4','3','0'],norm:'integer'});
  const verify={title:b('檢驗係數與二重根','Test coefficients and repeated-root multiplicity'),initial:verifyInit,fromDragStart:true,move,
    act(s,k,v){if(k==='pose')return verifyInit(v);if(k==='norm')return {...s,norm:v,msg:''};if(/^t[0-2]$/.test(k)){const coeff=s.coeff.slice();coeff[+k[1]]=v;return {...s,coeff,msg:''};}
      if(k==='scale'){if(!s.coeff.every(allowed)||!allowed(s.k))return {...s,msg:'input'};return {...s,coeff:s.coeff.map(c=>str(mul(c,s.k))),msg:''};}
      if(k==='pin'){if(s.pin)return {...s,pin:null};return [s.u,s.v].every(allowed)&&assess(s.coeff,s.u,s.v,s.norm)==='ok'?{...s,pin:{u:s.u,v:s.v,t:s.coeff.slice()},msg:''}:{...s,msg:'bad-pin'};}
      return act(s,k,v);},
    render(s,u){const valid=[s.u,s.v].every(allowed),co=s.coeff.every(allowed),result=valid&&co?assess(s.coeff,s.u,s.v,s.norm):'input';
      const fig=rootsFigure(s,u)+(co?u.math(fmt(quad(s.coeff)+' = 0'),true):'');
      let ctl=note(u,'把兩個指定值代入是否已足夠？當兩個標記重合時，試比較只有一個因式為零和兩個因式都為零。','Is substituting both marked values enough? When the marks coincide, compare one vanishing factor with two.')+rootControls(s,u)+sel(u,'norm',b('係數要求','Coefficient requirement'),s.norm,Object.entries(requirements));
      s.coeff.forEach((v,i)=>ctl+=field('t'+i,['a','b','c'][i],v));ctl+=field('k',u.t('比較乘數','Comparison multiplier'),s.k)+row(u.button('scale',b('全式乘此數','Scale the entire equation')),u.button('check',b('核對方程','Test equation')),u.button('pin',s.pin?b('解除固定','Clear pinned result'):b('固定已驗方程','Pin verified equation')));
      if(s.msg==='check'||s.msg==='input')ctl+=ev(u,'check',...feedback[result]);if(s.msg==='bad-pin')ctl+=note(u,'先滿足指定根與係數要求，再固定你的方程。','Meet the root and coefficient requirements before pinning this equation.');if(s.pin)ctl+=formula(u,'pin',quad(s.pin.t)+' = 0　 P = '+s.pin.u+', Q = '+s.pin.v);
      let rs=row(rev(u,'values','兩個代入值','Substitution at both marks'),rev(u,'pair','目標的兩個一次因式','Two factors for the target'),rev(u,'primitive','最簡整數係數列','Primitive coefficient triple'));
      if(valid&&co&&u.visible('values'))rs+=formula(u,'values','P → '+str(valuesAt(s.coeff,s.u))+'　 Q → '+str(valuesAt(s.coeff,s.v)));
      if(valid&&u.visible('pair'))rs+=formula(u,'pair','('+linear(factorFor(s.u))+')('+linear(factorFor(s.v))+') = 0');
      if(valid&&u.visible('primitive'))rs+=formula(u,'primitive','(a, b, c) = '+triple(primitive(s.u,s.v)));return G.workspace(fig,ctl)+rs;
    }};
  const banks=[['integer-factors','zero-factor'],['integral','primitive'],['compare','repair-double']];
  function practice(r,l,family=pick(r,banks[l]),first=false){
    const p={family},signed=()=>pick(r,[-1,1])*rnd(r,1,7),rational=()=>N.frac(signed(),rnd(r,2,7));
    let u,v;
    if(l===0){u=q(family==='zero-factor'?0:first?-3:signed());v=q(first?2:signed());}
    else {u=first?q(family==='repair-double'?'-3/4':'-5/3'):rational();v=family==='repair-double'||(!first&&r()<.24)?u:first?q('1/2'):rational();}
    const t=primitive(u,v),F=factorFor(u),J=factorFor(v),given=b('指定兩個根（計重數）為 '+str(u)+'、'+str(v)+'。','The prescribed roots, counted with multiplicity, are '+str(u)+' and '+str(v)+'.');
    const fmtSol=b('兩個因式為 ('+linear(F)+')('+linear(J)+')，最簡整數方程為 '+quad(t)+' = 0。','The factors give ('+linear(F)+')('+linear(J)+'), so the primitive integer equation is '+quad(t)+' = 0.');
    if(l===0){
      const opts=Array.from(new Set([str(u),str(v),str(mul(-1,u)),str(mul(-1,v)),str(add(v,1)),str(sub(u,2))])).sort((a,b)=>val(q(a))-val(q(b)));
      p.prompt=b(given[0]+'為第一、第二根各選一個首項係數為 1 的零因式，再求兩因式相乘後的常數項。',given[1]+' Choose a monic vanishing factor for each root in the given order, then find the constant in their product.');
      p.fields=[b('第一根的因式','Factor for the first root'),b('第二根的因式','Factor for the second root'),b('常數項','Constant term')];
      const choices=opts.map(k=>[k,linear([1,mul(-1,k)])]);p.fieldChoices={0:choices,1:choices};p.answer=[str(u),str(v),str(t[2])];p.grade=x=>Array.isArray(x)&&eq(x[0],u)&&eq(x[1],v)&&eq(x[2],t[2]);
      p.diagnose=x=>x&&(!eq(x[0],u)||!eq(x[1],v))?b('把該欄指定的根放回所選因式，應得 0。','Substitute that field’s prescribed root into its selected factor. It should vanish.'):p.hint;
    }else if(l===1){
      const condition=family==='primitive'?'primitive':'integer';p.prompt=b(given[0]+'建立 ax² + bx + c = 0。要求：'+requirements[condition][0]+'。依序填 a、b、c。',given[1]+' Form ax² + bx + c = 0. Use '+requirements[condition][1].toLowerCase()+'. Enter a, b and c in order.');
      p.fields=[['a','a'],['b','b'],['c','c']];p.answer=t.map(str);p.grade=x=>assess(x,u,v,condition)==='ok';p.diagnose=x=>feedback[assess(x,u,v,condition)];
    }else{
      const condition=family==='repair-double'?'primitive':'integer',scale=first?-2:pick(r,[-3,-2,2,3]),scaled=t.map(c=>mul(c,scale)),bad=family==='repair-double'?multiplyFactors(F,factorFor(add(v,first?1:rnd(r,1,4)))):first?t.map(()=>q(0)):r()<.5?t.map(()=>q(0)):multiplyFactors(F,factorFor(sub(v,1)));
      const candidates=!first&&r()<.5?[bad,scaled]:[scaled,bad],verdicts=candidates.map(cs=>assess(cs,u,v)==='ok'?'yes':'no');
      p.prompt=b(given[0]+'甲：'+quad(candidates[0])+' = 0。乙：'+quad(candidates[1])+' = 0。逐一判斷它們是否恰有指定的根及重數，再寫出一組符合要求的 (a, b, c)：'+requirements[condition][0]+'。',given[1]+' A: '+quad(candidates[0])+' = 0. B: '+quad(candidates[1])+' = 0. Does each have exactly the prescribed roots and multiplicities? Then construct a valid triple (a, b, c) with '+requirements[condition][1].toLowerCase()+'.');
      p.fields=[b('甲符合根及重數？','Does A meet the root requirement?'),b('乙符合根及重數？','Does B meet the root requirement?'),b('修正的 (a, b, c)，逗號分隔','Corrected (a, b, c), separated by commas')];
      const yn=[['yes',b('是','Yes')],['no',b('否','No')]];p.fieldChoices={0:yn,1:yn};p.answer=[...verdicts,t.map(str).join(',')];
      const parseTriple=raw=>String(raw??'').normalize('NFKC').replace(/^\s*\((.*)\)\s*$/,'$1').split(/[,、;]/).map(v=>v.trim());
      p.grade=x=>Array.isArray(x)&&x[0]===verdicts[0]&&x[1]===verdicts[1]&&assess(parseTriple(x[2]),u,v,condition)==='ok';
      p.diagnose=x=>{if(x?.[0]!==verdicts[0]||x?.[1]!==verdicts[1])return feedback[assess(bad,u,v)];return feedback[assess(parseTriple(x?.[2]),u,v,condition)];};
      p.solution=b('甲、乙的判斷依次為 '+verdicts.map(v=>v==='yes'?'是':'否').join('、')+'。'+feedback[assess(bad,u,v)][0]+' '+fmtSol[0],
        'The two verdicts in order are '+verdicts.join(', ')+'. '+feedback[assess(bad,u,v)][1]+' '+fmtSol[1]);
    }
    p.solution||=fmtSol;p.hint=b('對根 p/q，可先製作 qx − p。將兩因式相乘，再檢查題設對公因數及首項符號的要求。','For the root p/q, start from qx − p. Multiply the factors, then check the common divisor and the requested leading sign.');return p;
  }
  const six=section(6,'1.6-forming-quadratics',b('建立二次方程','Forming quadratic equations'),[build,verify],banks,practice);
  (root.S4Quadratics||={})[6]=six;if(typeof module!=='undefined'&&module.exports)module.exports={six,primitive,factorFor,multiplyFactors,valuesAt,assess,work,quad,linear,banks,practice};
})(globalThis);
