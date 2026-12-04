(function(root){
  'use strict';
  const H=root.S4EquationTools,{G,M,N,C,V,b,q,add,sub,mul,div,eq,str,val,num,fmt,note,ev,formula,row,sel,field,rev,lines,label,numberLine,rootSetOK,term,termsText,lhs,rnd,pick,section}=H;
  const nonzero=a=>q(a)[0]!==0n,lin=(a,c,v='x')=>termsText(lhs(0,a,c,v));
  const productText=(f,v='x')=>'('+lin(f[0],f[1],v)+')('+lin(f[2],f[3],v)+')';
  const coeffs=f=>[mul(f[0],f[2]),add(mul(f[0],f[3]),mul(f[1],f[2])),mul(f[1],f[3])];
  const evalLin=(a,c,x)=>add(mul(a,x),c);
  const unique=xs=>xs.filter((v,i)=>xs.findIndex(w=>N.same(v,w))===i);
  function zeros(f){
    if((!nonzero(f[0])&&!nonzero(f[1]))||(!nonzero(f[2])&&!nonzero(f[3])))return {all:true,roots:[]};
    return {all:false,roots:unique([[f[0],f[1]],[f[2],f[3]]].filter(([a])=>nonzero(a)).map(([a,c])=>div(mul(-1,c),a)))};
  }
  function expressionGrade(raw,expected,letter='x'){
    const fail={ok:false,reason:'syntax'};if(typeof raw!=='string'||raw.length>150)return fail;
    const text=raw.replace(/²/g,'^2').normalize('NFKC').replace(/[−–]/g,'-').replace(/[×·]/g,'*').replace(/÷/g,'/').replace(/\s/g,'');
    const tokens=text.match(/\d+(?:\.\d+)?|\.\d+|[a-z()+*/^\-]/g)||[];if(!tokens.length||tokens.join('')!==text)return fail;
    let pos=0;const poly=(vals=[0,0,0],factored=false)=>({a:vals.map(q),factored}),degree=p=>p.a[2][0]?2:p.a[1][0]?1:0;
    function multiply(p,t){const d=degree(p),e=degree(t);if(d+e>2)throw 0;const out=poly();for(let i=0;i<=d;i++)for(let j=0;j<=e;j++)out.a[i+j]=add(out.a[i+j],mul(p.a[i],t.a[j]));out.factored=(d===1&&e===1)||(d===0&&t.factored)||(e===0&&p.factored);return out;}
    function atom(){
      const tok=tokens[pos++];let a;
      if(tok==='('){a=sum();if(tokens[pos++]!==')')throw 0;}
      else if(tok===letter)a=poly([0,1,0]);else if(tok&&/^\d|^\.\d/.test(tok))a=poly([q(tok),0,0]);else throw 0;
      if(tokens[pos]==='^'){pos++;if(tokens[pos++]!=='2')throw 0;a=multiply(a,a);}return a;
    }
    function signed(){if(tokens[pos]==='+'||tokens[pos]==='-'){const f=tokens[pos++]==='-'?-1:1;return multiply(poly([f,0,0]),signed());}return atom();}
    function product(){let a=signed();while(pos<tokens.length){const tok=tokens[pos];if(tok==='/'||tok==='*'){pos++;const t=signed();if(tok==='/'){if(degree(t)!==0||!t.a[0][0])throw 0;a=multiply(a,poly([div(1,t.a[0]),0,0]));}else a=multiply(a,t);}
      else if(tok==='('||tok===letter)a=multiply(a,atom());else break;}return a;}
    function sum(){let a=product();while(tokens[pos]==='+'||tokens[pos]==='-'){const sign=tokens[pos++],t=product();a=poly(a.a.map((c,i)=>sign==='+'?add(c,t.a[i]):sub(c,t.a[i])));}return a;}
    try{const p=sum();if(pos!==tokens.length)return fail;const matches=p.a.slice().reverse().every((c,i)=>N.same(c,q(expected[i])));
      return {ok:matches&&p.factored,reason:!matches?'mismatch':p.factored?'correct':'expanded'};
    }catch{return fail;}
  }
  const start=()=>({f:[2,-3,1,4],target:0,x:'0',pin:null,branch:'U',guess:'',check:'',trials:{}});
  function readings(s){
    const x=q(s.x);if(!x)return null;
    const U=evalLin(s.f[0],s.f[1],x),V=evalLin(s.f[2],s.f[3],x),product=mul(U,V);return {x,U,V,product,match:eq(product,s.target)};
  }
  function fAct(s,k,v){
    if(k==='x'||k==='guess'||k==='branch')return {...s,[k]:String(v),check:''};
    if(k==='target')return {...s,target:+v,trials:{},check:''};
    if(/^f[0-3]$/.test(k)){const f=s.f.slice();f[+k[1]]=+v;return {...s,f,check:'',trials:{}};}
    if(k==='pin'){const g=readings(s);return g?{...s,pin:s.pin?null:{x:s.x,U:str(g.U),V:str(g.V)},check:''}:s;}
    if(k==='test-branch'){
      const guess=q(s.guess),f=s.branch==='U'?s.f.slice(0,2):s.f.slice(2);
      if(s.target!==0)return {...s,check:'nonzero'};if(!guess)return {...s,check:'input'};
      const ok=evalLin(...f,guess)[0]===0n;return {...s,check:ok?'correct':'branch',trials:ok?{...s.trials,[s.branch]:str(guess)}:s.trials};
    }
    if(k==='pose'){
      const presets={original:[[2,-3,1,4],0],vary:[[2,-5,1,4],0],nonzero:[[1,-1,1,1],3],repeated:[[3,2,3,2],0],linear:[[0,2,1,4],0],identity:[[0,0,1,4],0]};
      return {...start(),f:presets[v][0],target:presets[v][1]};
    }return s;
  }
  function points(s,u,show=false){
    const g=readings(s),p=[];if(g)p.push({v:val(g.x),tag:'x',drag:'x',aria:u.t('移動輸入值','Move input'),c:C.teal,y:51});
    if(show&&s.target===0){
      const markers=new Map();for(const [a,c,L] of [[s.f[0],s.f[1],'U'],[s.f[2],s.f[3],'V']])if(a){const r=str(div(-c,a));markers.set(r,markers.has(r)?'U, V':L);}
      [...markers].forEach(([r,L],i)=>p.push({v:val(q(r)),tag:L+' = 0',y:23+i*17,c:C.orange}));
    }return p;
  }
  const probe={title:b('沿一條數線追蹤兩個因式','Track both signed factors at one input'),initial:start,act:fAct,fromDragStart:true,
    move(s,k,xy){const axis=numberLine({t:(z,e)=>e,svg:()=>''},points(s,{t:(z,e)=>e},true),[]);return k==='x'?fAct(s,'x',G.clamp(Math.round(axis.at(xy[0])*4)/4,-100,100)):s;},
    render(s,u){const g=readings(s),f=s.f,sol=zeros(f),degenerated=!f[0]||!f[2];
      const labels=b('實數輸入及因式零點','Real input and factor-zero locations');
      const xpoints=points(s,u,false),roots=points(s,u,true).filter(p=>!p.drag).map(p=>({...p,hidden:!u.visible('roots')}));
      let fig=u.math(fmt(productText(f)+' = '+s.target))+numberLine(u,xpoints.concat(roots),labels).html;
      if(g){const vplot=[{v:val(g.U),tag:'U',c:C.teal,y:24},{v:val(g.V),tag:'V',c:C.orange,y:48}];fig+=numberLine(u,vplot,b('同一輸入的兩個有號因式值','Signed factor values at the same input')).html;}
      let controls=note(u,'先預測哪個輸入令一個因式為零。此時另一因式也必須是零嗎？','Predict an input that makes one factor zero. Must the other factor vanish at the same input?')+
        field('x',u.t('精確輸入 x','Exact input x'),s.x)+u.button('pin',s.pin?b('清除原試值','Clear pinned trial'):b('固定這次試值和因式值','Pin trial and factor readings'))+
        row(...[['original','原例','Original'],['vary','移動第一因式零點','Change the first factor'],['nonzero','兩因式乘積為 3','Product equals 3'],['repeated','重複因式','Repeated factors']].map(([k,z,e])=>u.button('pose',b(z,e),k)))+
        sel(u,'branch',b('選取一個因式','Choose a factor'),s.branch,[['U','U = '+lin(f[0],f[1])],['V','V = '+lin(f[2],f[3])]])+
        field('guess',u.t('這一分支的候選值','Candidate for this branch'),s.guess)+u.button('test-branch',b('把候選值放入分支','Place candidate on branch'));
      if(s.check){const msg={input:b('請輸入一個整數、小數或分數。','Enter an integer, decimal or fraction.'),nonzero:b('右方非零，任何一個零因式都令左方變為零，不能在此建立零分支。','With a nonzero target, a zero factor makes the product zero and cannot produce the target.'),correct:b('候選值使所選因式為零，已記錄。','That candidate makes the selected factor vanish and is recorded.'),branch:b('將候選值代入所選的線性因式，檢查是否為零。','Substitute your candidate into the selected linear factor and test for zero.')};controls+=ev(u,'branch-check',...msg[s.check]);}
      if(Object.keys(s.trials).length)controls+=note(u,'你的已驗分支：'+Object.entries(s.trials).map(([k,v])=>k+' = 0 → x = '+v).join('，'),'Your verified branches: '+Object.entries(s.trials).map(([k,v])=>k+' = 0 → x = '+v).join(', '));
      if(s.pin){const nowU=evalLin(f[0],f[1],s.pin.x),nowV=evalLin(f[2],f[3],s.pin.x);controls+=ev(u,'pin','固定 x = '+s.pin.x+'；U：'+s.pin.U+' → '+str(nowU)+'；V：'+s.pin.V+' → '+str(nowV),'At pinned x = '+s.pin.x+', U: '+s.pin.U+' → '+str(nowU)+', V: '+s.pin.V+' → '+str(nowV));}
      let edits=sel(u,'target',b('原式的乘積目標','Product target'),s.target,[0,3].map(i=>[i,String(i)]));
      for(let i=0;i<4;i++)edits+=u.range('f'+i,b((i<2?'U':'V')+(i%2?' 常數':' 的 x 係數'),(i<2?'U':'V')+(i%2?' constant':' x-coefficient')),f[i],-8,8);
      let revs=row(...[['U','第一因式值','First factor value'],['V','第二因式值','Second factor value'],['product','乘積與原式核對','Product and original equality'],['branches','零因式分支','Zero-factor branches'],['roots','零分支的解集','Zero-branch solution set']].map(([k,z,e])=>rev(u,k,z,e)));
      if(!g)revs+=note(u,'輸入須為實數整數、小數或分數。','Enter a real integer, decimal or fraction.');
      for(const [i,k] of [[0,'U'],[2,'V']])if(g&&u.visible(k))revs+=formula(u,k,k+' = ('+f[i]+') × ('+s.x+') + ('+f[i+1]+') = '+str(g[k]));
      if(g&&u.visible('product'))revs+=ev(u,'product','乘積 '+str(g.product)+'，'+(g.match?'等於':'不等於')+'目標 '+s.target+'。','Product '+str(g.product)+(g.match?' equals ':' differs from ')+'target '+s.target+'.');
      if(u.visible('branches')||u.visible('roots')){
        if(s.target!==0)revs+=ev(u,'restriction','乘積非零，不可把此方程拆成「U = 0 或 V = 0」。','A nonzero product target cannot be split into U = 0 or V = 0.');
        else{
          if(u.visible('branches'))revs+=ev(u,'branches',lin(f[0],f[1])+' = 0 或 '+lin(f[2],f[3])+' = 0。',lin(f[0],f[1])+' = 0 or '+lin(f[2],f[3])+' = 0.');
          if(u.visible('roots'))revs+=sol.all?ev(u,'roots','其中一因式恆為 0，所有實數均符合。','One factor is identically zero. Every real input satisfies the equation.'):ev(u,'roots',sol.roots.length?'相異解：'+sol.roots.map(str).join('、'):'沒有解。',sol.roots.length?'Distinct solutions: '+sol.roots.map(str).join(', '):'There is no solution.');
        }
      }
      if(degenerated)revs+=note(u,'至少一個因式不含 x，這個乘積不再是二次式。','At least one factor is constant, so this product is no longer quadratic.');
      return G.workspace(fig,controls)+edits+revs;
    }};
  const constructive=()=>({case:'standard',trial:[2,3,1,-4],edit:0,moved:false,cancel:false,check:'',candidate:'-2'});
  const targetF={standard:[2,-3,1,4],common:[1,2,1,-5],square:[3,2,3,2],signed:[-2,1,3,1]};
  const expandedText=(a,v='x')=>termsText(lhs(...a.map(t=>Number(q(t)[0])/Number(q(t)[1])),v));
  function buildAct(s,k,v){
    if(k==='case')return {...constructive(),case:v};
    if(k==='edit')return {...s,edit:+v};
    if(k==='value'){const x=q(v);if(!x||Math.abs(val(x))>40)return {...s,check:'invalid'};const t=s.trial.slice();t[s.edit]=str(x);return {...s,trial:t,check:''};}
    if(k==='swap')return {...s,trial:s.trial.slice(2).concat(s.trial.slice(0,2)),check:''};
    if(k==='move')return {...s,moved:true,check:''};
    if(k==='cancel')return {...s,cancel:true,check:'cancel'};
    if(k==='candidate')return {...s,candidate:String(v),check:''};
    if(k==='check')return {...s,check:v};return s;
  }
  function prettyLinear(a,b,v='x'){
    const ta=q(a),tb=q(b),coef=str(ta),cs=str(tb);let first=ta[0]===0n?'':coef==='1'?v:coef==='-1'?'−'+v:num(coef)+v;
    if(!tb[0])return first||'0';if(!first)return num(cs);return first+(tb[0]<0n?' − ':' + ')+str(N.frac(tb[0]<0n?-tb[0]:tb[0],tb[1]));
  }
  const assemble={title:b('重建配對並找出不當約去的根','Rebuild a product and test a cancellation'),initial:constructive,act:buildAct,
    render(s,u){const target=targetF[s.case],want=coeffs(target),got=coeffs(s.trial),matches=want.every((a,i)=>N.same(a,got[i])),common=s.case==='common',v='x';
      const [m,n,p,d]=s.trial,[leftCross,rightCross]=[mul(m,d),mul(n,p)],trial='('+prettyLinear(m,n)+')('+prettyLinear(p,d)+')';
      const raw=common?'x(x + 2) = 5(x + 2)':expandedText(want)+' = 0';
      let fig=u.math(fmt(raw))+note(u,'你的兩個有號因式','Your signed factor pair')+u.math(fmt(trial));
      const cells=[[mul(m,p),'x²'],[leftCross,'x'],[rightCross,'x'],[mul(n,d),'']];
      let grid='<table class="stats-table" style="width:100%;text-align:center;table-layout:fixed"><caption>'+M.escape(u.t('有號乘法表','Signed multiplication table'))+'</caption><thead><tr><td>×</td><th>'+fmt(prettyLinear(p,0))+'</th><th>'+fmt(num(d))+'</th></tr></thead><tbody>';
      for(let i=0;i<2;i++){grid+='<tr><th>'+fmt(i===0?prettyLinear(m,0):num(n))+'</th>';for(let j=0;j<2;j++){
        const [c,suffix]=cells[i*2+j],on=u.visible(i===j?'outer':'cross');grid+='<td style="border:1px solid var(--lab-border);padding:.4em">'+(on?fmt(num(str(c))+suffix):'□')+'</td>';
      }grid+='</tr>';}fig+=grid+'</tbody></table>';
      let ctl=sel(u,'case',b('目標方程','Target equation'),s.case,[['standard',b('非首一二次式','Nonmonic quadratic')],['common',b('兩邊有公因式','Common factor on both sides')],['square',b('完全平方','Perfect square')],['signed',b('負首項','Negative leading term')]])+
        note(u,'兩個外項相符時，中間的兩個乘積是否也合適？逐一改動帶符號的係數再檢查。','Matching the outside terms still leaves the cross terms to check. Edit signed coefficients and test the product.')+
        sel(u,'edit',b('編輯因式項','Edit a signed factor term'),s.edit,[['0',b('第一因式 x 係數','First x-coefficient')],['1',b('第一因式常數','First constant')],['2',b('第二因式 x 係數','Second x-coefficient')],['3',b('第二因式常數','Second constant')]])+
        field('value',u.t('有號係數或分數 (−40 至 40)','Signed coefficient or fraction (−40 to 40)'),s.trial[s.edit])+row(u.button('swap',b('交換兩個因式','Swap the factors')),u.button('check',b('核對展開式','Check expansion'),'build'));
      if(common){ctl+=row(u.button('move',b('兩邊同減右方再提公因式','Subtract the right side and extract the common factor')),u.button('cancel',b('比較直接除以 x + 2','Compare division by x + 2')));if(s.moved)ctl+=formula(u,'moved','x(x + 2) − 5(x + 2) = (x + 2)(x − 5) = 0');
        if(s.cancel)ctl+=note(u,'已固定比較：直接除以 x + 2 得 x = 5，但要先假設 x + 2 ≠ 0。把另一候選值代回原式。','Pinned comparison: division gives x = 5 under x + 2 ≠ 0. Test the excluded case in the original equation.')+field('candidate',u.t('核對原式的候選值','Candidate to check in the original'),s.candidate)+u.button('check',b('代回原式','Substitute in original'),'cancel-test');
      }
      if(s.check==='invalid')ctl+=ev(u,'check','輸入 −40 至 40 的整數、小數或分數。','Enter an integer, decimal or fraction from −40 to 40.');
      if(s.check==='build')ctl+=ev(u,'check',common&&!s.moved?'先把右方移到左方，使零乘積法有合適條件。':matches?'展開後三個係數都相同。':N.same(got[0],want[0])&&N.same(got[2],want[2])?'首尾項都正確，但兩個交叉乘積的和不符。':'至少一個首項或常數乘積不符。',common&&!s.moved?'First move the right side to the left so the zero-product property applies.':matches?'The three expanded coefficients agree.':N.same(got[0],want[0])&&N.same(got[2],want[2])?'The leading and constant terms agree, but the middle cross-term sum differs.':'A leading-term or constant product differs from the target.');
      if(s.check==='cancel-test'){const x=q(s.candidate);if(x){const both=add(x,2),left=mul(x,both),right=mul(5,both);ctl+=ev(u,'cancel-test','原左、右方為 '+str(left)+'、'+str(right)+'。'+(!both[0]?'原式成立，而直接約去遺失了此根。':N.same(left,right)?'此候選也在除法所得的分支。':'候選不符合原式。'),'Original left and right sides: '+str(left)+', '+str(right)+'. '+(!both[0]?'The original holds; division discarded this root.':N.same(left,right)?'This root also belongs to the division branch.':'This candidate fails the original equality.'));}else ctl+=note(u,'輸入一個有理數候選。','Enter a rational candidate.');}
      let rs=row(rev(u,'outer','首尾乘積','Leading and constant products'),rev(u,'cross','兩個交叉乘積','Two cross products'),rev(u,'coeff','三個試算係數','Trial coefficients'),rev(u,'solutions','由已核對因式得到的解','Solutions from verified factors'));
      if(u.visible('cross'))rs+=formula(u,'cross','('+str(leftCross)+')x + ('+str(rightCross)+')x = ('+str(got[1])+')x');
      if(u.visible('coeff'))rs+=formula(u,'coeff','(a, b, c) = ('+got.map(str).join(', ')+')');
      if(u.visible('solutions'))rs+=matches&&(!common||s.moved)?ev(u,'solutions','x = '+zeros(s.trial).roots.map(str).join(' 或 '),'x = '+zeros(s.trial).roots.map(str).join(' or ')):ev(u,'solutions','先完成相等的因式分解，並使右方為零。','First match the factorization and put zero on the right.');
      return G.workspace(fig,ctl)+rs;
    }};
  const squareInit=()=>({a:2,b:-1,d:9,x:'0',guess:''});
  const squareLab={title:b('平方的兩個有號分支','Trace both signed branches of a square'),initial:squareInit,
    act(s,k,v){if(['a','b','d'].includes(k))return {...s,[k]:+v,check:false};if(k==='x'||k==='guess')return {...s,[k]:String(v),check:false};if(k==='test')return {...s,check:true};return s;},
    move(s,k,p){const a=q(s.x),pts=a?[{v:val(a),tag:'x',drag:'x',aria:'x'}]:[],axis=numberLine({svg:()=>''},pts,[]);return k==='x'?{...s,x:String(G.clamp(Math.round(axis.at(p[0])*4)/4,-100,100)),check:false}:s;},fromDragStart:true,
    render(s,u){const a=q(s.x),U=a&&evalLin(s.a,s.b,a),sq=U&&mul(U,U),r=Math.sqrt(s.d),solutions=s.a&&s.d>=0?unique([div(r-s.b,s.a),div(-r-s.b,s.a)]):[],construct='('+lin(s.a,s.b)+')² = '+num(s.d);
      const fig=u.math(fmt(construct))+numberLine(u,a?[{v:val(a),tag:'x',drag:'x',aria:u.t('移動輸入','Move input')}]:[],b('移動輸入以試驗平方','Move the input to test a square')).html+
        (U?numberLine(u,[{v:val(U),tag:'U',c:C.orange}],b('平方前的有號值','Signed value before squaring')).html:'');
      let ctl=note(u,'平方前的量是 U。試著從零的兩側取得同一個平方。若目標等於零，兩個分支會怎樣？','The signed input to the square is U. Approach from either side of zero to obtain the same square. What happens when the target is zero?')+
        field('x',u.t('輸入 x','Input x'),s.x)+sel(u,'a',b('線性係數','Linear coefficient'),s.a,[-3,-2,-1,1,2,3].map(n=>[n,String(n)]))+u.range('b',b('常數','Constant'),s.b,-6,6)+
        sel(u,'d',b('目標平方','Target square'),s.d,[-4,0,1,4,9,16,25].map(n=>[n,String(n)]))+field('guess',u.t('所有相異實根（逗號分隔，沒有填 none）','All distinct real roots (commas; none if absent)'),s.guess)+u.button('test',b('核對解集','Check solution set'));
      if(s.check){const good=s.d<0?/^(?:none|無|無解)$/i.test(s.guess.trim()):rootSetOK(s.guess,solutions);ctl+=ev(u,'check',good?'解集正確。':'檢查平方前的正、負可能與零的特殊情況。',good?'The solution set is correct.':'Check both signs before squaring and the zero boundary.');}
      let rs=row(rev(u,'trial','試值的平方','Trial square'),rev(u,'signs','平方前的分支','Signed branches'),rev(u,'answers','所有實根','All real roots'));
      if(u.visible('trial')&&sq)rs+=formula(u,'trial','U = '+str(U)+'　U² = '+str(sq));
      if(u.visible('signs'))rs+=s.d<0?ev(u,'signs','實數的平方非負。','A real square is nonnegative.'):ev(u,'signs','主平方根是 '+r+'；方程給 U = '+r+(r?' 或 −'+r:'')+'。','The principal square root is '+r+'. The equation permits U = '+r+(r?' or −'+r:'')+'.');
      if(u.visible('answers'))rs+=ev(u,'answers',solutions.length?'x = '+solutions.map(str).join(' 或 '):'沒有實根。',solutions.length?'x = '+solutions.map(str).join(' or '):'No real roots.');
      return G.workspace(fig,ctl)+rs;
    }};
  const banks=[['branches','repeated'],['build','extract'],['cancel','square']];
  function practice(r,l,family=pick(r,banks[l]),first=false){
    const p={family},v=first?'x':pick(r,['x','y','t']),m=first?2:pick(r,[2,3,-2,-3]),n=first?-3:pick(r,[-1,1])*rnd(r,1,6),
      a=first?1:pick(r,[1,-1,2]),d=first?4:pick(r,[-1,1])*rnd(r,1,6);let f=[m,n,a,d];
    if(family==='branches'||family==='repeated'){
      if(family==='repeated')f=first?[3,2,3,2]:[m,n,m,n];
      const all=zeros(f).roots,firstRoot=div(-f[1],f[0]),expr=family==='repeated'?'('+lin(f[0],f[1],v)+')²':productText(f,v);
      p.prompt=b(expr+' = 0。先填使第一個因式為零的候選值，再列出所有相異實根（順序不限，逗號分隔）。',expr+' = 0. Give the input making the first factor zero. Then list every distinct real root (any order, separated by commas).');
      p.fields=[b('第一因式的零點','Zero of first factor'),b('全部相異實根','All distinct real roots')];p.answer=[str(firstRoot),all.map(str).join(',')];p.grade=x=>Array.isArray(x)&&eq(x[0],firstRoot)&&rootSetOK(x[1],all);
      p.hint=b('分別問每個線性因式何時為 0，最後合併相同的位置。','Set each linear factor to zero and merge coincident locations.');
      p.diagnose=x=>Array.isArray(x)&&all.length===2&&H.fractionSet(x[1])?.length===1?b('你可能只解了一個零因式分支。檢查另一因式。','One zero-factor branch may be missing. Test the other factor.'):p.hint;
      p.solution=b('第一因式給 '+v+' = '+str(firstRoot)+'；相異根為 '+all.map(str).join('、')+'。','The first factor gives '+v+' = '+str(firstRoot)+'. Distinct roots: '+all.map(str).join(', ')+'.');
    }else if(family==='build'||family==='extract'){
      if(family==='extract')f=[1,0,m,n];
      const t=coeffs(f),all=zeros(f).roots,split=family==='extract'?rnd(r,-4,4):0;
      const eqn=family==='extract'?termsText(lhs(Number(t[0][0]),Number(t[1][0])+split,0,v))+' = '+termsText(lhs(0,split,0,v)):expandedText(t,v)+' = 0';
      p.prompt=b(eqn+'。把原左方減右方的多項式寫成一次因式的乘積，再填全部相異實根（逗號分隔）。可用 * 表示乘。',eqn+'. Factor the original left side minus the right side into linear factors, then give all distinct real roots separated by commas. You may use * for multiplication.');
      p.fields=[b('完整因式乘積','Complete factored product'),b('全部相異實根','All distinct real roots')];p.answer=[productText(f,v),all.map(str).join(',')];
      p.grade=x=>Array.isArray(x)&&expressionGrade(x[0],t,v).ok&&rootSetOK(x[1],all);p.hint=b('把兩邊相減後才配對因式，並確保交叉項之和相符。','Collect the difference first, then check both outer products and the middle cross-term sum.');
      p.diagnose=x=>Array.isArray(x)&&expressionGrade(x[0],t,v).reason==='expanded'?b('多項式相等；題目還要求顯示兩個一次因式的乘積。','The expression is equivalent. Show it as a product of two linear factors.'):p.hint;
      p.solution=b('左減右 = '+productText(f,v)+'。兩個零分支合併得 '+all.map(str).join('、')+'。','The difference factors as '+productText(f,v)+'. The resulting zero branches give '+all.map(str).join(', ')+'.');
    }else if(family==='cancel'){
      const k=first?5:rnd(r,2,8),mult=first?1:rnd(r,1,4),off=first?2:pick(r,[1,2,3,-1,-2,-3].filter(o=>o!==-k*mult));
      const factor=lin(mult,off,v),lost=div(-off,mult),all=unique([lost,q(k)]);
      p.prompt=b(v+'('+factor+') = '+k+'('+factor+')。有人除以 ('+factor+') 後只得 '+v+' = '+k+'。求遺失的根、該根代入時公因式的值，以及原方程的整個解集。',v+'('+factor+') = '+k+'('+factor+'). Someone divides by ('+factor+') and keeps only '+v+' = '+k+'. Give the lost root, the shared factor value there, and the complete original solution set.');
      p.fields=[b('遺失的根','Lost root'),b('此時公因式值','Shared factor there'),b('完整解集','Complete solution set')];p.answer=[str(lost),0,all.map(str).join(',')];p.grade=x=>Array.isArray(x)&&eq(x[0],lost)&&eq(x[1],0)&&rootSetOK(x[2],all);
      p.hint=b('直接除的步驟假設公因式非零；另檢查被排除的情況。','Division assumes the shared factor is nonzero. Test the excluded case independently.');
      p.solution=b('移項得 ('+factor+')('+v+' − '+k+') = 0。'+v+' = '+str(lost)+' 令公因式為 0，原兩方都是 0；另一根為 '+k+'。','Rearrange to ('+factor+')('+v+' − '+k+') = 0. At '+v+' = '+str(lost)+' the shared factor vanishes and both original sides are zero. The other root is '+k+'.');
    }else{
      const aa=first?2:pick(r,[-3,-2,1,2,3]),bb=first?-1:rnd(r,-6,6),root=first?3:rnd(r,0,5),all=unique([div(root-bb,aa),div(-root-bb,aa)]),test=pick(r,all),before=evalLin(aa,bb,test);
      p.prompt=b('('+lin(aa,bb,v)+')² = '+root*root+'。求所有相異實根；對題給候選值 '+v+' = '+str(test)+'，計算平方前的有號因式值及其平方。','('+lin(aa,bb,v)+')² = '+root*root+'. Find all distinct real roots. For the specified candidate '+v+' = '+str(test)+', evaluate its signed factor before squaring and the resulting square.');
      p.fields=[b('所有相異實根','All distinct real roots'),b('有號因式值','Signed factor value'),b('因式的平方','Squared value')];p.answer=[all.map(str).join(','),str(before),root*root];
      p.grade=x=>Array.isArray(x)&&rootSetOK(x[0],all)&&eq(x[1],before)&&eq(x[2],root*root);p.hint=b('先求平方前可能的正負值，再分別解兩個線性方程。','Determine the possible signed factor values before solving each linear equation.');
      p.solution=b('平方前可為 '+root+(root?' 或 −'+root:'')+'；根為 '+all.map(str).join('、')+'。指定候選給 '+str(before)+'，其平方 '+root*root+'。',
        'Before squaring the factor is '+root+(root?' or −'+root:'')+'. Roots: '+all.map(str).join(', ')+'. The specified candidate gives '+str(before)+', whose square is '+root*root+'.');
    }
    p.diagnose||=()=>p.hint;return p;
  }
  const three=section(3,'1.3-factor-method',b('因式法','Solving by the factor method'),[probe,assemble,squareLab],banks,practice);
  (root.S4Quadratics||={})[3]=three;
  if(typeof module!=='undefined'&&module.exports)module.exports={three,coeffs,zeros,expressionGrade,readings,targetF,banks,practice};
})(globalThis);
