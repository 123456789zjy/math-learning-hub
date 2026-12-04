(function(root){
  'use strict';
  const {G,M,N,C,b,q,val,num,fmt,note,row,field,rev}=root.S4EquationTools;
  const ids=['a','b','c'];
  const hcf=(...xs)=>N.hcf(xs);
  function radical(n){
    let factor=1,inside=n;
    for(let k=2;k*k<=inside;k++)while(inside%(k*k)===0){inside/=k*k;factor*=k;}
    return {factor,inside};
  }
  function model(a,b,c){
    if(!a)return {kind:'linear'};
    const D=b*b-4*a*c,den=2*a,centre=-b/den;
    if(D<0)return {kind:'none',D,den,centre};
    const {factor,inside}=radical(D),plus=(-b+Math.sqrt(D))/den,minus=(-b-Math.sqrt(D))/den;
    const k=D?factor:0,divisor=hcf(-b,k,den)||1,orient=Math.sign(den);
    return {kind:D===0?'repeated':'two',D,den,centre,plus,minus,inside,p:-b*orient/divisor,k:k*orient/divisor,d:Math.abs(den)/divisor};
  }
  const ratio=(n,d)=>{const [a,b]=N.frac(n,d);return b===1n?num(a):M.fraction(num(a),String(b));};
  function exact(m,branch){
    const v=branch==='plus'?m.k:-m.k;
    if(!v||m.inside===1)return ratio(m.p+v,m.d);
    const coeff=Math.abs(v),term=(coeff===1?'':String(coeff))+'√'+m.inside;
    const numerator=(m.p?num(m.p)+(v<0?' − ':' + '):v<0?'−':'')+term;
    return m.d===1?numerator:M.fraction(numerator,String(m.d));
  }
  function poly(a,b,c){
    return root.S4EquationTools.termsText([root.S4EquationTools.term(a,'x',2),root.S4EquationTools.term(b,'x',1),root.S4EquationTools.term(c)]);
  }
  const start=()=>({a:3,b:-4,c:-2,offset:0,slots:{a:'',b:'',c:''},picked:'a',guess1:'0',guess2:'1'});
  function setCase(s,a,b,c,offset=0){return {...s,a,b,c,offset,slots:{a:'',b:'',c:''}};}
  const canDrop=(s,from,to)=>ids.includes(from)&&ids.includes(to.replace('slot-',''))&&to.startsWith('slot-');
  function place(s,key,target){return canDrop(s,key,target)?{...s,slots:{...s.slots,[target.slice(5)]:key}}:s;}
  function values(s){
    return {a:s.a,b:s.b,c:s.c};
  }
  const original=s=>poly(s.a,s.b+s.offset,s.c)+' = '+poly(0,s.offset,0);
  const slotCorrect=(s,id)=>ids.includes(s.slots[id])&&values(s)[s.slots[id]]===s[id];
  const svgLine=(s,u,m)=>{
    const r1=q(s.guess1),r2=q(s.guess2),pins=[val(r1),val(r2)];
    const bound=Math.max(6,Math.ceil(Math.max(Math.abs(m.plus||0),Math.abs(m.minus||0),...pins.map(Math.abs))+1));
    const scale=165/bound,x=v=>208+v*scale;
    let body=G.line(G.frame(0,0,1),[30,-72],[386,-72],C.ink,2);
    const tick=Math.max(1,Math.ceil(bound/5));
    for(let i=-Math.floor(bound/tick)*tick;i<=bound;i+=tick){
      body+='<path d="M'+x(i)+' 67 v10" stroke="currentColor"/><text x="'+x(i)+'" y="94" text-anchor="middle" font-size="12">'+num(i)+'</text>';
    }
    for(const [key,i] of [['guess1',0],['guess2',1]]){
      const y=i?59:34;
      body+='<line x1="'+x(pins[i])+'" y1="'+y+'" x2="'+x(pins[i])+'" y2="72" stroke="'+(i?C.purple:C.teal)+'" stroke-dasharray="3 3"/>'+
        G.mark(G.frame(0,0,1),[x(pins[i]),-y],key,i?C.purple:C.teal,u.t('移動預測 '+(i+1),'Move prediction '+(i+1)),7).replace('data-step="1"','data-step="'+scale/4+'"')+
        '<text text-anchor="middle" x="'+x(pins[i])+'" y="'+(y-12)+'" font-size="14">P'+(i+1)+'</text>';
    }
    const merged=m.kind==='repeated'&&u.visible('plus')&&u.visible('minus');
    for(const branch of merged?['both']:['plus','minus']){
      const value=branch==='both'?m.plus:m[branch];
      if((branch!=='both'&&!u.visible(branch))||!Number.isFinite(value))continue;
      const y=branch==='minus'?145:122,col=branch==='minus'?C.blue:C.orange;
      const tag=branch==='both'?'±':branch==='plus'?'+':'−';
      body+='<circle cx="'+x(value)+'" cy="72" r="4" fill="'+col+'"/><circle cx="'+x(value)+'" cy="'+(y-5)+'" r="9" stroke="'+col+'" fill="white"/><text x="'+x(value)+'" y="'+y+'" style="font-size:14px" fill="'+col+'" text-anchor="middle">'+tag+'</text>';
    }
    return {svg:u.svg(body,b('兩個預測和可揭示的根','Two predictions and revealable roots'),416,158,'group'),at:px=>(px-208)/scale};
  };
  const result=(key,html)=>'<div data-lab-result data-formula-step="'+key+'">'+html+'</div>';
  function residual(s,guess){
    const x=q(guess),sq=N.calc('×',x,x);
    const lhs=N.calc('+',N.calc('+',N.calc('×',N.frac(s.a),sq),N.calc('×',N.frac(s.b+s.offset),x)),N.frac(s.c));
    return [lhs,N.calc('×',N.frac(s.offset),x)];
  }
  const lab={
    title:b('係數與兩個公式分支','Coefficients and the two branches'),fragment:'formula-branches',initial:start,canDrop,fromDragStart:true,
    act(s,k,v){
      if(ids.includes(k)||k==='offset'){const n=+v;return Number.isInteger(n)&&Math.abs(n)<=12?{...s,[k]:n}:s;}
      if(k==='pick'&&ids.includes(v))return {...s,picked:v};
      if(k==='slot')return place(s,s.picked,'slot-'+v);
      if(k==='drop'){const [id,dest]=String(v).split('|');return place(s,id,dest);}
      if(k==='guess1'||k==='guess2'){const n=q(v);return n&&Math.abs(val(n))<=40?{...s,[k]:String(v)}:s;}
      if(k==='negate')return {...s,a:-s.a,b:-s.b,c:-s.c,offset:-s.offset};
      if(k==='reflect')return {...s,b:-s.b,offset:-s.offset};
      if(k==='case'){
        const presets={surd:[3,-4,-2],double:[3,-6,3],none:[3,-6,5],missing:[2,-1,0],twoSides:[3,-4,-2,3]};
        if(presets[v])return setCase(s,...presets[v]);
      }
      return s;
    },
    move(s,k,[px]){if(!['guess1','guess2'].includes(k))return s;const m=model(s.a,s.b,s.c),gui={visible:()=>false,t:z=>z,svg:()=>''};const v=G.clamp(Math.round(svgLine(s,gui,m).at(px)*4)/4,-40,40);return {...s,[k]:String(v)};},
    render(s,u){
      const m=model(s.a,s.b,s.c);
      let pic=u.math(fmt(original(s)))+svgLine(s,u,m).svg;
      // The three tiles retain the identity of the original term, even when two signed values coincide.
      const tiles=['c','a','b'].map(id=>u.button('pick',[num(s[id]),num(s[id])],id,s.picked===id).replace('<button','<button data-object="'+id+'"')).join('');
      const slots=ids.map(id=>u.button('slot',[id+' = '+(s.slots[id]?num(s[s.slots[id]]):'□'),id+' = '+(s.slots[id]?num(s[s.slots[id]]):'□')],id).replace('<button','<button data-receiver="slot-'+id+'"')).join('');
      pic+=row(tiles)+row(slots);
      if(u.visible('coeff')){
        const ready=ids.every(id=>slotCorrect(s,id));
        pic+=result('coeff',u.math(fmt(poly(s.a,s.b,s.c)+' = 0'))+note(u,'由左方減右方，(a, b, c) = ('+[s.a,s.b,s.c].map(num).join(', ')+')。','Left minus right gives (a, b, c) = ('+[s.a,s.b,s.c].map(num).join(', ')+').')+
          (ready?note(u,'三個數值都與相應項的係數相同。','All three tiles match their coefficients.'):''));
      }
      if(u.visible('parts')){
        if(m.kind==='linear')pic+=result('parts',note(u,'平方項係數是零。現在不能用二次公式。','The quadratic coefficient is zero. The quadratic formula does not apply.'));
        else pic+=result('parts',u.math('−<i>b</i> = '+num(-s.b)+'　　2<i>a</i> = '+num(m.den))+
          u.math('<i>b</i><sup>2</sup> − 4<i>ac</i> = ('+num(s.b)+')<sup>2</sup> − 4('+num(s.a)+')('+num(s.c)+') = '+num(m.D)));
      }
      if(u.visible('square')&&s.a)pic+=result('square',u.math('(2<i>ax</i> + <i>b</i>)<sup>2</sup> = <i>b</i><sup>2</sup> − 4<i>ac</i>')+
        (m.D>0?note(u,'右方為正，開平方得到兩個相反的值。','The right side is positive; it has two opposite real square roots.'):m.D===0?note(u,'右方是零，正、負兩支在零重合。','The right side is zero; the two branches coincide at zero.'):note(u,'右方為負；實數的平方不會是負數，原方程沒有實根。','The right side is negative. No real square can equal it, so the equation has no real roots.')));
      for(const branch of ['plus','minus'])if(u.visible(branch)){
        if(!s.a||m.D<0){pic+=result(branch,note(u,!s.a?'分母為零，二次公式不適用。':'負數沒有實平方根，數線上沒有對應實根。',!s.a?'The denominator is zero; the formula does not apply.':'A negative radicand has no real square root and there is no real marker.'));continue;}
        const sign=branch==='plus'?'+':'−';
        pic+=result(branch,u.math('<i>x</i> = '+M.fraction(num(-s.b)+' '+sign+' √'+m.D,num(2*s.a))+' = '+exact(m,branch))+
          (m.D===0?note(u,'兩個分支重合在同一個實根。','The two branches coincide at one real root.'):''));
      }
      if(u.visible('formula')&&s.a){
        pic+=result('formula',u.math('<i>x</i> = '+M.fraction('−<i>b</i> ± √(<i>b</i><sup>2</sup> − 4<i>ac</i>)','2<i>a</i>'))+
          (m.D>=0?u.math('−'+M.fraction('<i>b</i>','2<i>a</i>')+' = '+ratio(-s.b,2*s.a))+note(u,'這是兩根的中點。只改 c，兩根會在同一個中點兩旁移動，或在中點重合。','This is the midpoint of the roots. Change only c to move the two real roots around the same point or bring them together.'):''));
      }
      let ctl=note(u,'拖動帶符號的數值至 a、b、c，再預測兩個根在數線的位置。把整條方程乘 −1 後，哪個分支在右邊？','Move the signed values to a, b and c, then predict both roots on the line. Which branch lies on the right after multiplying the entire equation by −1?')+
        row(...[['surd',b('根式','Surd')],['twoSides',b('兩邊有未知數','Two-sided')],['double',b('重合','Coincident')],['none',b('無實根情況','No-real-root case')],['missing',b('常數為零','Zero constant')]].map(([k,label])=>u.button('case',label,k)))+
        rev(u,'edit','調整係數','Edit coefficients')+(u.visible('edit')?ids.map(id=>u.range(id,[id,id],s[id],-12,12)).join(''):'')+row(u.button('negate',b('兩邊乘 −1','Multiply both sides by −1')),u.button('reflect',b('以 −x 代 x','Replace x with −x')))+
        row(field('guess1',u.t('預測 P1','Prediction P1'),s.guess1),field('guess2',u.t('預測 P2','Prediction P2'),s.guess2))+
        row(rev(u,'coeff','核對係數','Check coefficients'),rev(u,'parts','揭示公式的三部分','Show formula components'),rev(u,'square','查看平方關係','Show squared relation'),rev(u,'formula','查看一般公式','Show the general formula'),rev(u,'plus','揭示 + 分支','Show + branch'),rev(u,'minus','揭示 − 分支','Show − branch'),rev(u,'check','代入預測','Test predictions'));
      if(u.visible('check'))for(const key of ['guess1','guess2']){
        const [left,right]=residual(s,s[key]);ctl+=result(key,u.math('P'+key.slice(-1)+':　'+ratio(...left)+(N.same(left,right)?' = ':' ≠ ')+ratio(...right)));
      }
      return G.workspace(pic,ctl);
    }
  };
  const fl=(z,e)=>b(z,e);
  function exercise(rng,level,variant=G.integer(rng,0,1)){
    const r=(min,max)=>G.integer(rng,min,max),signedNonzero=()=>r(1,6)*(r(0,1)?1:-1);
    let a=signedNonzero(),bb=signedNonzero(),c=signedNonzero(),off=r(-3,3),fields,hint,solution,answer,check,figure;
    let prompt,diag;
    if(level===0){
      const m=model(a,bb,c);
      if(variant){
        prompt=b('把方程寫成「左方減右方 = 0」。求 −b、判別式及 2a。','Write the equation as left minus right = 0. Give −b, the discriminant, and 2a.');
        fields=[['−b','−b'],['D','D'],['2a','2a']];answer=[-bb,m.D,m.den];
      }else{
        prompt=b('化為「左方減右方 = 0」，找出三個帶符號係數。','Use left minus right = 0 and identify the three signed coefficients.');
        fields=ids.map(k=>[k,k]);answer=[a,bb,c];
      }
      hint=b('先把右方移至左方。平方一個負係數時，負號也在括號內。','Move the right side first. When squaring a negative coefficient, bracket its sign.');
      solution=b('化簡後的係數為 ('+[a,bb,c].map(num).join(', ')+')，三個所求值為 '+answer.map(num).join(', ')+'。','The reduced coefficients are ('+[a,bb,c].map(num).join(', ')+'). The requested entries are '+answer.map(num).join(', ')+'.');
    }else if(level===1){
      const m=r(1,5),n=r(1,4),u=r(-5,5),v=variant?u:r(-6,6),k=r(0,1)?-1:1;
      // The repeated-root variant duplicates the full factor, including its leading coefficient.
      const t=variant?m:n;
      a=k*m*t;bb=-k*(m*v+t*u);c=k*u*v;
      prompt=b('求原方程所有相異實根。用逗號分隔；重根可只寫一次。','Find all distinct real roots of the original equation. Separate values by commas; a repeated root may be entered once.');
      fields=[fl('實根','Real roots')];const roots=[N.frac(u,m),N.frac(v,t)];
      check=xs=>root.S4EquationTools.rootSetOK(xs[0],roots);
      const names=[...new Set(roots.map(root.S4EquationTools.str))].join(', ');
      solution=b('代入公式的兩支得到 '+names+'。分支重合時只算一個相異根。','The two formula branches give '+names+'. Coincident branches count as one distinct root.');
      hint=b('先分別計算整個分子，再用 2a 除。','Calculate each complete numerator before division by 2a.');
    }else if(!variant){
      // Distinct square-free radicands and signed scalar multiples of a primitive equation.
      const t=[2,3,5,6,7,10,11,13][r(0,7)],u=r(-4,4),v=r(1,3),d=r(1,4),k=r(0,1)?1:-1;
      a=k*d*d;bb=-2*k*d*u;c=k*(u*u-v*v*t);
      const m=model(a,bb,c),nums=[m.p,Math.abs(m.k),m.inside,m.d];
      prompt=b('把兩個解合寫成圖示的最簡根式。填入 p、q、s、d，其中 q、d 為正整數，s 不含平方因子，p、q、d 無公因數。','Give both roots in the simplified form shown. Enter p, q, s and d, with q and d positive, s square-free, and p, q, d sharing no common factor.');
      fields=['p','q','s','d'].map(k=>[k,k]);answer=nums;
      diag=xs=>{if(xs.length===4&&xs.every(x=>/^-?\d+$/.test(String(x).trim()))){
        const [p,k,t,d]=xs.map(Number);
        if(k>0&&t>0&&d>0&&p*m.d===m.p*d&&k*k*t*m.d*m.d===m.k*m.k*m.inside*d*d)return b('這個表示給出相同的根。再提出根號內的平方因子，並約去分子及分母的公因數。','Your expression gives the same roots. Extract square factors and cancel the common factor across the numerator and denominator.');
      }return hint;};
      hint=b('把根號內的平方因子提出，再約簡整個分子與分母。','Extract square factors from the radical; reduce the whole numerator and denominator.');
      solution=b('判別式為 '+m.D+'；最簡四個欄位是 '+nums.map(num).join(', ')+'。','The discriminant is '+m.D+'; the four simplified entries are '+nums.map(num).join(', ')+'.');
      figure=u=>u.math(fmt(original({a,b:bb,c,offset:off})))+u.math('<i>x</i> = '+M.fraction('<i>p</i> ± <i>q</i>√<i>s</i>','<i>d</i>'));
    }else{
      const lead=(r(0,1)?-1:1)*r(1,5),left=r(-7,0),right=r(1,7);
      a=lead;bb=-lead*(left+right);c=lead*left*right;const m=model(a,bb,c);
      prompt=b('一位同學把「+√D」的分支標作右邊的根。檢驗這項聲稱。依次填上公式 + 分支、− 分支的值，並指出數線右邊屬哪一支（+ 或 −）。','A pupil labels the +√D branch as the rightmost root. Test the claim: enter the + branch, the − branch and the sign (+ or −) belonging to the rightmost root.');
      fields=[b('+ 分支','+ branch'),b('− 分支','− branch'),b('右邊的分支','Rightmost branch')];
      check=xs=>N.same(q(xs[0]),N.frac(m.plus))&&N.same(q(xs[1]),N.frac(m.minus))&&String(xs[2]).trim().replace('−','-')===(a<0?'-':'+');
      hint=b('比較兩個分子之後，再考慮分母的符號。','Compare both numerators, then consider the sign of the denominator.');
      solution=b('2a = '+num(2*a)+'。+ 分支為 '+num(m.plus)+'，− 分支為 '+num(m.minus)+'。','The denominator is '+num(2*a)+'. The + branch gives '+num(m.plus)+' and the − branch gives '+num(m.minus)+'.');
    }
    return {prompt,fields,hint,solution,figure:figure||(u=>u.math(fmt(original({a,b:bb,c,offset:off})))),diagnose:diag||(()=>hint),
      grade:xs=>Array.isArray(xs)&&xs.length===fields.length&&(check?check(xs):answer.every((n,i)=>N.same(q(xs[i]),N.frac(n))))};
  }
  const visits=[0,0,0];
  (root.S4Quadratics||={})[4]={modules:[lab],generate:exercise,practice:(r,l)=>exercise(r,l,visits[l]++%2),practiceText:fmt};
  if(typeof module!=='undefined'&&module.exports)module.exports={lab,model,exact,radical,residual,exercise};
})(globalThis);
