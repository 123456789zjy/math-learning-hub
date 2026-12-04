(function(root){
  'use strict';
  const M=root.MathRenderer,G=root.S1Planar;
  const i=M.variable, frac=M.fraction, pow=(b,e)=>M.power(b,G.number(e));
  const actions=(...parts)=>G.actions(parts.join(''));
  const caption=t=>'<p class="lab-caption">'+t+'</p>';
  const output=(key,s)=>'<div data-index-result="'+key+'" data-lab-result>'+s+'</div>';
  const choose=(rng,list)=>list[G.integer(rng,0,list.length-1)];
  function gcd(a,b){return b?gcd(b,a%b):Math.abs(a);}
  function rat(n,d=1){
    if(!Number.isSafeInteger(n)||!Number.isSafeInteger(d)||!d)return null;
    const k=gcd(n,d)*(d<0?-1:1);return [n/k,d/k];
  }
  const fraction=([n,d])=>d===1?G.number(n):(n<0?'−':'')+frac(Math.abs(n),d);
  const valueKey=v=>v.join('/');
  const asMono=(n=1,d=1,e={})=>({r:rat(n,d),e:Object.fromEntries(Object.entries(e).filter(([,v])=>v))});
  function multiply(a,b,divide=false){
    if(!a?.r||!b?.r)return null;
    const [c,d]=a.r,[g,h]=b.r, exp={...a.e};
    for(const [k,v] of Object.entries(b.e))exp[k]=(exp[k]||0)+(divide?-v:v);
    const ans=asMono(c*(divide?h:g),d*(divide?g:h),exp);return ans.r?ans:null;
  }
  function power(a,n){
    if(!a?.r||Math.abs(n)>30||(!a.r[0]&&n<=0))return null;
    const [c,d]=a.r, abs=Math.abs(n);
    const ans=asMono((n<0?d:c)**abs,(n<0?c:d)**abs,Object.fromEntries(Object.entries(a.e).map(([k,v])=>[k,n*v])));
    return ans.r?ans:null;
  }
  const symbol = k=>/^[a-z]$/.test(k)?i(k):k[0]==='-'?'('+G.number(Number(k))+')':k;
  const factor = (k,n)=>n===1?symbol(k):pow(symbol(k),n);
  function display(a){
    const up=[],down=[];
    for(const k of Object.keys(a.e).sort()){
      const e=a.e[k];(e>0?up:down).push(factor(k,Math.abs(e)));
    }
    const [n,d]=a.r;
    if(Math.abs(n)!==1||!up.length)up.unshift(String(Math.abs(n)));
    if(d!==1)down.unshift(String(d));
    return (n<0?'−':'')+(down.length?frac(up.join(''),down.join('')):up.join(''));
  }
  const same=(a,b)=>!!a?.r&&a.r[0]===b.r[0]&&a.r[1]===b.r[1]&&
    Object.keys({...a.e,...b.e}).every(k=>(a.e[k]||0)===(b.e[k]||0));
  const simpleBase=k=>/^[a-z]$/.test(k)?asMono(1,1,{[k]:1}):asMono(Number(k));
  function normalize(raw){
    return String(raw??'').trim().replace(/[⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺]+/g,s=>'^'+[...s].map(c=>({'⁻':'-','⁺':'+'}[c]??'⁰¹²³⁴⁵⁶⁷⁸⁹'.indexOf(c))).join(''))
      .normalize('NFKC').replace(/[−–]/g,'-').replace(/[×·]/g,'*').replace(/÷/g,'/').replace(/\s+/g,'');
  }
  // Collect exponent vectors exactly and keep a separate record of the submitted form.
  function parse(raw){
    const s=normalize(raw);
    if(!s||s.length>100||/[^a-z0-9^*/()+-]/.test(s))return null;
    let pos=0,negative=false,uncollected=false;
    const letters={},numberCounts=[0,0],numbers=[1,1];
    function atom(side){
      const start=s[pos];let a;
      if(start==='('){
        pos++;a=product(side);if(s[pos++]!==')'||!a)return null;
      }else if(/[a-z]/.test(start||'!')){
        pos++;a=simpleBase(start);letters[start]=(letters[start]||0)+1;
      }else{
        const m=s.slice(pos).match(/^\d{1,6}/);if(!m)return null;
        pos+=m[0].length;a=asMono(Number(m[0]));numberCounts[side]++;numbers[side]*=Number(m[0]);
      }
      if(s[pos]==='^'){
        const m=s.slice(++pos).match(/^[+-]?\d{1,2}/);if(!m)return null;
        pos+=m[0].length;const n=Number(m[0]);negative ||= n<0;
        if(start==='('||!/[a-z]/.test(start)||n===0)uncollected=true;
        a=power(a,n);
      }
      return a;
    }
    function product(side){
      let result=asMono(), sign=1;
      if(s[pos]==='-'||s[pos]==='+')sign=s[pos++]==='-'?-1:1;
      let current=atom(side);if(!current)return null;
      result=multiply(asMono(sign),current);
      while(result && pos<s.length&&s[pos]!==')'){
        const op=s[pos],divide=op==='/';
        if(op==='*'||divide)pos++;
        else if(!/[a-z0-9(]/.test(op))return null;
        current=atom(divide?1-side:side);if(!current)return null;
        result=multiply(result,current,divide);
      }
      return result;
    }
    const val=product(0);
    return val&&pos===s.length?{val,positive:!negative,simplified:!uncollected&&Object.values(letters).every(n=>n===1)&&numberCounts.every(n=>n<=1)&&gcd(numbers[0],numbers[1])===1}:null;
  }
  const chip=(key,obj,html,selected,style='')=>'<button type="button" data-lab-action="'+key+'" data-value="'+obj+'" data-object="'+obj+'" aria-pressed="'+(!!selected)+'" class="term-card math" style="touch-action:none;'+style+'">'+html+'</button>';
  const recv=(key,id,html,attrs='')=>'<button type="button" data-lab-action="'+key+'" data-value="'+id+'" data-receiver="'+id+'" '+attrs+'>'+html+'</button>';
  const positives=['x','y','2','3'];
  const joinInitial=()=>({op:'join',form:'powers',a:'x',b:'x',m:3,n:2,mixed:false,placed:[],gone:[],selected:null,error:'',copies:0});
  function wipe(s){return {...s,placed:[],gone:[],selected:null,error:'',copies:0};}
  const repeat=(x,n)=>Array.from({length:n},()=>x);
  function packet(s) {
    const {a,b,m,n,op,form,mixed}=s;
    const first=repeat(a,m), second=repeat(b,n);
    if(op==='join')return {groups:[first,second],labels:[factor(a,m),factor(b,n)],full:multiply(power(simpleBase(a),m),power(simpleBase(b),n))};
    if(op==='divide'){
      const top=mixed?[...first,'y']:first, bottom=mixed?['x',...repeat('y',n)]:second;
      const full=multiply(fromFactors(top),fromFactors(bottom),true);
      return {top,bottom,labels:mixed?[factor(a,m)+i('y'),i('x')+factor('y',n)]:[factor(a,m),factor(b,n)],full};
    }
    const top=form==='signed'?['-2',a]:form==='quotient'?['2',a]:first;
    const bottom=form==='quotient'?['y']:[];
    const group=form==='signed'?'−2'+symbol(a):form==='quotient'?frac('2'+symbol(a),i('y')):form==='sum'?i('x')+' + '+i('y'):factor(a,m);
    return {top,bottom,labels:[group],full:form==='sum'?null:power(multiply(fromFactors(top),fromFactors(bottom),true),n)};
  }
  const fromFactors=lst=>lst.reduce((v,k)=>multiply(v,simpleBase(k)),asMono());
  const expanded=lst=>lst.length?lst.map(symbol).join(' × '):'1';
  function cancel(s,from,to){
    const model=packet(s);
    const read=id=>{
      const m=/^([ND])(\d+)$/.exec(id);if(!m)return null;
      const source=m[1]==='N'?model.top:model.bottom;return source[Number(m[2])];
    };
    let error='';
    if(!read(from)||!read(to))return s;
    if(s.gone.includes(from)||s.gone.includes(to))error='used';
    else if(from[0]===to[0])error='row';
    else if(read(from)!==read(to))error='base';
    return error?{...s,error,selected:null}:{...s,gone:[...s.gone,from,to],selected:null,error:''};
  }
  function place(s,id) {
    if(s.op==='join'&&['P0','P1'].includes(id)){
      if(s.placed.includes(id))return {...s,error:'used',selected:null};
      return {...s,placed:[...s.placed,id],selected:null,error:''};
    }
    if(s.op==='repeat'&&id==='group'&&s.form!=='sum'){
      if(s.copies>=s.n)return {...s,error:'enough',selected:null};
      return {...s,copies:s.copies+1,selected:null,error:''};
    }
    return s;
  }
  const positive={
    title:['組合與約去因數','Build and cancel factor groups'],initial:joinInitial,
    resetPresentationOn:['op','form','mixed'],
    canDrop:(s,from,to)=>s.op==='divide'?/^[ND]\d+$/.test(from)&&/^[ND]\d+$/.test(to):to==='strip',
    act(s,key,v){
      if(key==='op' && ['join','repeat','divide'].includes(v)){
        if(v===s.op)return s;
        const fixedMixed=v==='divide'&&s.mixed;
        const variableGroup=v==='repeat'&&['signed','quotient'].includes(s.form);
        const a=fixedMixed||variableGroup&&!['x','y'].includes(s.a)?'x':s.a;
        return wipe({...s,op:v,a,b:fixedMixed?'x':s.b});
      }
      if(key==='form'&&['powers','signed','quotient','sum'].includes(v))return wipe({...s,form:v,a:'x',n:v==='signed'?3:2});
      if(key==='mixed')return wipe({...s,mixed:v==='mixed',a:'x',b:'x'});
      if(['m','n'].includes(key)){
        const n=Number(v);return Number.isInteger(n)&&n>=1&&n<=5?wipe({...s,[key]:n}):s;
      }
      if(['a','b'].includes(key)&&positives.includes(v)){
        if(s.op==='divide'&&s.mixed || s.op==='repeat'&&s.form!=='powers'&&!['x','y'].includes(v))return s;
        return wipe({...s,[key]:v});
      }
      if(key==='drop'){
        const [from,to]=v.split('|');return s.op==='divide'?cancel(s,from,to):to==='strip'?place(s,from):s;
      }
      if(key==='packet')return {...s,selected:v,error:''};
      if(key==='place')return s.selected?place(s,s.selected):{...s,error:'select'};
      if(key==='cancel'){
        if(s.selected===null)return s.gone.includes(v)?{...s,error:'used'}:{...s,selected:v,error:''};
        return cancel(s,s.selected,v);
      }
      return s;
    },
    render(s,u){
      const {op,form,m,n}=s,g=packet(s), join=op==='join',div=op==='divide',sum=op==='repeat'&&form==='sum';
      const opSelect=u.select('op',['運算','Operation'],op,[['join',['合併兩組','Join two packets']],['repeat',['重複整組','Repeat a group']],['divide',['約去因數','Cancel factors']]]);
      const scenario=op==='repeat'?u.select('form',['整組內容','Group to repeat'],form,[['powers',['一個冪','A power']],['signed',['帶符號的乘積','Signed product']],['quotient',['一個商','A quotient']],['sum',['兩項之和','A sum']]]):
        div?u.select('mixed',['商的種類','Quotient'],s.mixed?'mixed':'simple',[['simple',['兩個冪','Two powers']],['mixed',['兩種變數','Mixed bases']]]):'';
      const bSelect=(key,name,v,choices=positives)=>u.select(key,name,v,choices.map(k=>[k,k]));
      const xControls=(sum||div&&s.mixed?'':bSelect('a',['第一底數','First base'],s.a,op==='repeat'&&form!=='powers'?['x','y']:positives))+
        (join||div&&!s.mixed?bSelect('b',['第二底數','Second base'],s.b):'');
      const sizes=(op!=='repeat'||form==='powers'?u.range('m',['第一個指數','First index'],m,1,5):'')+
        u.range('n',op==='repeat'?['外指數','Outer index']:['第二個指數','Second index'],n,1,5);
      const expression=join?g.labels.join(' × '):div?frac(...g.labels):pow('('+g.labels[0]+')',n);
      const domain=div?[...new Set(g.bottom.filter(b=>/^[a-z]$/.test(b)))]:op==='repeat'&&form==='quotient'?['y']:[];
      let picture=u.math(expression)+(domain.length?caption(domain.map(k=>k+' ≠ 0').join(', ')):'');
      if(div){
        const row=(factors,side)=>actions(...factors.map((k,j)=>{
          const id=side+j, used=s.gone.includes(id);
          return chip('cancel',id,symbol(k),s.selected===id,used?'text-decoration:line-through;opacity:.58':'').replace('data-object=', 'data-receiver="'+id+'" data-object=');
        }));
        picture+=caption(u.t('從分子及分母各選一個相同因數，或把一個因數拖到另一行配對。','Choose matching factors from opposite rows, or drag one factor to its partner.'))+
          '<div class="metric"><b>'+u.t('分子','Numerator')+'</b>'+row(g.top,'N')+'<hr><b>'+u.t('分母','Denominator')+'</b>'+row(g.bottom,'D')+'</div>';
      }else if(sum){
        picture+=caption(u.t('組內是加法。把整個和重複相乘，乘積冪定律不能逐項套用。','This group is a sum. Repeat the whole sum as a factor. The product power law applies to multiplication.'));
      }else{
        const source=join?g.labels.map((v,j)=>chip('packet','P'+j,v,s.selected==='P'+j)):[chip('packet','group','('+g.labels[0]+')',s.selected==='group')];
        const placed=join?s.placed.map(id=>g.labels[Number(id[1])]):repeat('('+g.labels[0]+')',s.copies);
        picture+=caption(u.t('拖整組到下方，或選一組再按放入。','Drag a packet to the strip, or select a packet and press Place.'))+actions(...source)+
          '<div class="metric" data-receiver="strip"><b>'+u.t('我的乘積','My product')+'</b>'+
          (placed.length?u.math(placed.join(' × ')):caption(u.t('尚未放入因數組','No packets placed')))+recv('place','strip',u.t('放入','Place'))+'</div>';
      }
      const errors={used:['這個因數或封包已使用。','This factor or packet has already been used.'],row:['請從另一行選一個因數。','Choose one factor from the opposite row.'],base:['兩個因數不同，不能互相約去。','These factors differ and cannot cancel each other.'],enough:['已放入外指數所示的組數。','The strip already contains the number of copies shown by the outer index.'],select:['請先選擇一個封包。','Select a packet first.']};
      if(s.error)picture+='<p role="status" class="feedback">'+u.t(...errors[s.error])+'</p>';
      const toggles=actions(u.reveal('copies',['顯示因數','Show individual factors'],['隱藏因數','Hide individual factors']),
        u.reveal('result',['顯示化簡結果','Show simplified result'],['隱藏結果','Hide result']),u.reveal('rule',['顯示本運算定律','Show this law'],['隱藏定律','Hide law']));
      let evidence='';
      if(u.visible('copies')){
        const raw=join?g.groups.map(lst=>'('+expanded(lst)+')').join(' × '):div?
          frac(expanded(g.top.filter((_,j)=>!s.gone.includes('N'+j))),expanded(g.bottom.filter((_,j)=>!s.gone.includes('D'+j)))):
          repeat('('+(sum?g.labels[0]:g.bottom.length?frac(expanded(g.top),expanded(g.bottom)):expanded(g.top))+')',n).join(' × ');
        const placed=join?s.placed.map(id=>g.groups[Number(id[1])]):[];
        const live=join?placed.map(expanded).join(' × '):repeat('('+(g.bottom?.length?frac(expanded(g.top),expanded(g.bottom)):sum?g.labels[0]:expanded(g.top))+')',s.copies).join(' × ');
        evidence+=output('copies',u.math(raw)+(div||!live?'':caption(u.t('我的乘積中的因數','Factors on my strip'))+u.math(live)));
      }
      if(u.visible('result')&&g.full)evidence+=output('result',u.math(expression+' = '+display(g.full)));
      if(u.visible('rule')&&!sum){
        let rule;
        if(join)rule=s.a===s.b?'a<sup>m</sup> × a<sup>n</sup> = a<sup>m + n</sup>':u.t('不同底數的因數分開收集。','Collect different bases separately.');
        else if(div)rule=s.mixed||s.a===s.b?frac('a<sup>m</sup>','a<sup>n</sup>')+' = a<sup>m − n</sup>　(a ≠ 0)':u.t('上下兩行只能約去相同的非零因數。','Cancel only identical nonzero factors in the two rows.');
        else if(form==='powers')rule='(a<sup>m</sup>)<sup>n</sup> = a<sup>mn</sup>';
        else if(form==='signed')rule='(ab)<sup>n</sup> = a<sup>n</sup>b<sup>n</sup>';
        else rule='('+frac('a','b')+')<sup>n</sup> = '+frac('a<sup>n</sup>','b<sup>n</sup>')+'　(b ≠ 0)';
        evidence+=output('rule',u.math(rule));
      }
      return G.workspace(picture,opSelect+scenario+xControls+sizes)+toggles+evidence;
    }
  };

  const indices=[2,1,0,-1,-2],bases=[3,-2,1,0,2,-3,4];
  const stripInitial=()=>({base:3,vals:{},selected:null,link:1,direction:'right',checked:null,quotient:false,cancelled:0});
  function indexValue(base,n){return base===0&&n<=0?null:n<0?rat(1,base**(-n)):rat(base**n);}
  function cards(s){
    const b=s.base;
    const vals=[rat(1),rat(0),indexValue(b,-1),indexValue(b,-2),rat(-b),rat(b),rat(b*b),rat(-1,b*b),rat(1,b**3)];
    return [...new Map(vals.filter(Boolean).map(v=>[valueKey(v),v])).values()];
  }
  function claim(s,n){return n>0?indexValue(s.base,n):s.vals[n]||null;}
  function insert(s,id,slot){
    const val=cards(s).find(v=>'V'+valueKey(v)===id),n=Number(String(slot).slice(1));
    return val&&s.base!==0&&['E0','E-1','E-2'].includes(slot)?{...s,vals:{...s.vals,[n]:val},checked:null,selected:null}:s;
  }
  function testLink(s){
    const a=indices[s.link],b=indices[s.link+1],first=claim(s,a),second=claim(s,b);
    if(!first||!second)return 'blank';
    return first[0]*second[1]===s.base*first[1]*second[0]?'correct':'wrong';
  }
  const strip={
    title:['把指數延伸至零以下','Extend the exponent strip'],initial:stripInitial,
    canDrop:(s,id,dest)=>!!s.base&&cards(s).some(v=>'V'+valueKey(v)===id)&&['E0','E-1','E-2'].includes(dest),
    act(s,key,v){
      if(key==='base'&&bases.includes(Number(v)))return {...stripInitial(),base:Number(v)};
      if(key==='pick'&&s.base)return {...s,selected:v};
      if(key==='drop'){const [id,slot]=v.split('|');return insert(s,id,slot);}
      if(key==='assign'&&s.selected)return insert(s,s.selected,v);
      if(key==='link'&&s.base&&[0,1,2,3].includes(Number(v)))return {...s,link:Number(v),checked:null};
      if(key==='direction')return {...s,direction:v==='left'?'left':'right',checked:null};
      if(key==='test'&&s.base)return {...s,checked:testLink(s)};
      if(key==='quotient'&&s.base)return {...s,quotient:!s.quotient};
      if(key==='cancel-pair'&&s.base&&s.cancelled<2){
        const cancelled=s.cancelled+1;
        return {...s,cancelled,checked:null,vals:cancelled===2?{...s.vals,0:rat(1)}:s.vals};
      }
      return s;
    },
    render(s,u){
      const b=s.base,nonzero=b!==0,left=s.direction==='left',base=symbol(String(b));
      const buttons=indices.map(n=>{
        const c=claim(s,n),valid=n>0||nonzero;
        const slot=n>0||!valid?'<span class="math">'+(valid?fraction(c):'—')+'</span>':
          recv('assign','E'+n,c?fraction(c):'□','class="math" aria-label="'+M.escape(u.t('我的預測，指數 ','My prediction for exponent ')+G.number(n))+'"');
        return '<div class="metric" style="margin:0;text-align:center;min-width:3.1rem"><span class="math">'+pow(base,n)+'</span><br>'+slot+'</div>';
      }).join('');
      let picture='<div style="display:flex;gap:.35rem;flex-wrap:wrap">'+buttons+'</div>';
      if(!nonzero)picture+=caption(u.t('正指數的冪都是 0。零指數和負指數的規則要求底數非零。','Positive powers are zero. The zero- and negative-index rules require a nonzero base.'));
      if(nonzero){
        picture+=caption(u.t('把數值卡放到你的預測位置，或先選卡再選格。','Place a value card at the exponent you predict, or select the card and then the slot.'))+
          actions(...cards(s).map(v=>chip('pick','V'+valueKey(v),fraction(v),s.selected==='V'+valueKey(v))))+
          u.button('quotient',s.quotient?['收起商的構造','Hide quotient construction']:['用商構造零指數','Build the zero index from a quotient'],undefined,s.quotient);
        if(s.quotient){
          const residual=repeat(String(b),2-s.cancelled), form=frac(expanded(residual),expanded(residual));
          picture+=u.math(frac(pow(base,2),pow(base,2))+' = '+form)+(s.cancelled<2?u.button('cancel-pair',['約去一對相同因數','Cancel one equal pair']):
            caption(u.t('所有因數已約去，分子和分母都是 1。1 已放入零指數的一格。','All pairs cancel, leaving 1 above and below. The zero-index slot now contains 1.')));
        }
      }
      const baseControl=u.select('base',['底數','Base'],b,bases.map(n=>[n,G.number(n)]));
      let tools=baseControl;
      if(nonzero){
        const a=indices[s.link],z=indices[s.link+1],src=left?z:a,dst=left?a:z;
        tools+=u.select('direction',['檢查方向','Check direction'],s.direction,[['right',['向右','To the right']],['left',['向左','To the left']]])+
          u.select('link',['相鄰的指數','Adjacent indices'],s.link,indices.slice(0,-1).map((n,j)=>[j,G.number(left?n-1:n)+' → '+G.number(left?n:n-1)]))+
          actions(u.button('test',['檢查這一對','Test this link']));
        if(s.checked){
          const where=G.number(src)+' → '+G.number(dst),operation=left?' × ':' ÷ ';
          const message=s.checked==='blank'?u.t('先為這一對的空格作預測。','Make a prediction in the empty slot of this pair first.'):
            s.checked==='correct'?u.t('這對數值符合相鄰步驟。','These two values satisfy the adjacent step.'):
              u.t('這對數值未符合相鄰步驟。保留你的預測，重新檢查乘除方向。','These values do not satisfy the step. Your predictions remain in place. Check the direction and try another value.');
          tools+='<p role="status" class="feedback">'+where+' · '+message+'</p>';
          if(s.checked!=='blank')tools+=u.math(fraction(claim(s,src))+operation+base+' '+(s.checked==='correct'?'=':'≠')+' '+fraction(claim(s,dst)));
        }
      }
      let evidence='';
      const toggles=actions(nonzero?u.reveal('step',['顯示移動一步','Show the step'],['收起步驟','Hide the step']):'',
        u.reveal('values',['顯示參考值','Show reference values'],['隱藏參考值','Hide reference values']),
        u.reveal('rule',['顯示定律','Show the laws'],['隱藏定律','Hide the laws']));
      if(nonzero&&u.visible('step'))evidence+=output('step',caption(left?u.t('指數每增加 1，乘以下列底數。','For an increase of 1 in the index, multiply by the base.'):u.t('指數每減少 1，除以下列非零底數。','For a decrease of 1 in the index, divide by the nonzero base.'))+u.math((left?'← × ':'→ ÷ ')+base));
      if(u.visible('values'))evidence+=output('values',u.math(indices.filter(n=>indexValue(b,n)).map(n=>pow(base,n)+' = '+fraction(indexValue(b,n))).join('　·　')));
      if(u.visible('rule'))evidence+=output('rule',u.math('a ≠ 0　·　a<sup>0</sup> = 1　·　a<sup>−n</sup> = '+frac(1,'a<sup>n</sup>'))+
        (b<0?u.math(pow(base,-2)+' = '+fraction(indexValue(b,-2))+'　·　−'+pow(String(-b),-2)+' = −'+fraction(indexValue(b,-2))):''));
      return G.workspace(picture,tools)+toggles+evidence;
    }
  };

  const levels={1:[['compare','different'],['signed','fraction-power'],['quotient','reverse']],2:[['zero','sign'],['invert','order'],['mixed','signed-pair','common-base']]};
  const integer=(raw,n)=>/^[+-]?\d+$/.test(normalize(raw))&&Number(normalize(raw))===n;
  const parseRat=raw=>{
    const s=String(raw).normalize('NFKC').trim().replace(/−/g,'-');
    const f=s.match(/^([+-]?\d{1,8})\s*\/\s*([+-]?\d{1,8})$/);
    if(f)return rat(Number(f[1]),Number(f[2]));
    const d=s.match(/^([+-]?)(\d{0,8})(?:\.(\d{1,8}))?$/);
    if(!d||(!d[2]&&!d[3]))return null;
    return rat((d[1]==='-'?-1:1)*Number((d[2]||'0')+(d[3]||'')),10**(d[3]?.length||0));
  };
  const equalRat=(raw,ans)=>{const v=parseRat(raw);return !!v&&v[0]===ans[0]&&v[1]===ans[1];};
  const textPower=(base,n)=>n===1?base:base+'^'+n;
  function plainMono(m){
    const top=[],bottom=[];
    for(const [k,n] of Object.entries(m.e).sort())(n>0?top:bottom).push(textPower(k,Math.abs(n)));
    const [num,den]=m.r;
    if(Math.abs(num)!==1||!top.length)top.unshift(String(Math.abs(num)));if(den!==1)bottom.unshift(String(den));
    return (num<0?'-':'')+top.join('')+(bottom.length?'/('+bottom.join('')+')':'');
  }
  const symbols=()=>[['a','b'],['p','q'],['u','v'],['x','y']];
  function generate(section,rng,level,family=choose(rng,levels[section][level]),first=false) {
    const pick=arr=>choose(rng,arr), any=(lo,hi)=>G.integer(rng,lo,hi);
    let [a,b]=first?['p','q']:pick(symbols()),m=any(2,5),n=any(2,4),c=pick([-4,-3,-2,2,3,4]);
    let expr, prompt, solution, hint, fields, answer, checker,diagnose;
    const positiveOnly=['化簡為只有正指數的式子，寫成一個單項式或最簡分式。','Simplify to a single monomial or fraction using only positive indices.'];
    const vec=(k,e)=>asMono(1,1,{[k]:e});
    const standard=(raw,wanted)=>{const x=parse(raw);return !!x&&same(x.val,wanted)&&x.positive&&x.simplified;};
    const expFields=(x,y)=>[[x+' 的指數','Index of '+x],[y+' 的指數','Index of '+y]];
    function pair(f1,f2,v1,v2){fields=[f1,f2];answer=[String(v1),String(v2)];checker=raw=>Array.isArray(raw)&&raw.length===2&&integer(raw[0],v1)&&integer(raw[1],v2);}
    function mono(v){answer=plainMono(v);checker=raw=>standard(raw,v);diagnose=raw=>{
      const x=parse(raw);return x&&same(x.val,v)?['數值和變數部分相同。請合併重複底數並把負指數改寫成倒數。','The value is equivalent. Collect repeated bases and rewrite negative powers as reciprocals.']:
        x&&x.val.r.join()!==v.r.join()?['檢查數值係數、正負號和括號外的冪。','Check the numerical coefficient, its sign and the power outside the bracket.']:hint;
    };}
    if(family==='compare'){
      if(first){a='u';m=4;n=3;}
      expr=factor(a,m)+' × '+factor(a,n)+'　·　'+pow('('+factor(a,m)+')',n);
      prompt=['分別輸入左式和右式化簡後的指數。','Enter the resulting indices for the left and right expressions.'];
      pair(['左式','Left expression'],['右式','Right expression'],m+n,m*n);
      hint=['第一式合併兩組，第二式重複整組。','The first joins two packets. The second repeats one entire packet.'];
      solution=['左式指數為 '+m+' + '+n+' = '+(m+n)+'，右式為 '+m+' × '+n+' = '+m*n+'。',
        'The left index is '+m+' + '+n+' = '+(m+n)+'. The right index is '+m+' × '+n+' = '+m*n+'.'];
    }else if(family==='different'){
      expr=factor(a,m)+' × '+factor(b,n)+' × '+factor(a,2);prompt=['按所列底數輸入化簡後的指數。','Enter the collected index for each named base.'];
      pair(...expFields(a,b),m+2,n);hint=['把每個字母的因數分開計算。','Count the factors of each letter separately.'];
      solution=[a+': '+m+' + 2 = '+(m+2)+'，'+b+': '+n+'。',a+' has '+m+' + 2 = '+(m+2)+' copies and '+b+' has '+n+'.'];
    }else if(family==='signed'||family==='fraction-power'){
      if(first){c=-3;a='p';b='q';m=2;n=2;}
      const quotient=family==='fraction-power';
      expr=pow('('+(quotient?frac(G.number(c)+factor(a,m),i(b)):G.number(c)+factor(a,m)+i(b))+')',n)+(quotient?'　('+b+' ≠ 0)':'');
      prompt=positiveOnly;hint=['外指數作用於整個括號，包括係數和分母。','Apply the outer power to every factor, including the coefficient and denominator.'];
      mono(power(asMono(c,1,{[a]:m,[b]:quotient?-1:1}),n));
      solution=['係數為 ('+c+')^'+n+'，各變數的指數都乘以 '+n+'，結果是 '+answer+'。',
        'Raise '+c+' to power '+n+' and multiply each variable index by '+n+', giving '+answer+'.'];
    }else if(family==='quotient'){
      if(first){a='a';b='b';m=2;n=3;c=2;}
      const denominator=first?4:pick([2,3,4]);
      expr=frac(pow('('+G.number(c)+factor(a,m)+i(b)+')',n),denominator+i(a)+factor(b,2))+'　('+a+', '+b+' ≠ 0)';
      prompt=positiveOnly;hint=['先處理分子整組的冪，再約去上下兩行共同的因數。','Raise the whole numerator group first, then cancel common factors above and below.'];
      mono(multiply(power(asMono(c,1,{[a]:m,[b]:1}),n),asMono(denominator,1,{[a]:1,[b]:2}),true));
      solution=['係數為 ('+c+')^'+n+' ÷ '+denominator+'。兩個指數分別為 '+m+' × '+n+' − 1 和 '+n+' − 2，所以是 '+answer+'。',
        'The coefficient is ('+c+')^'+n+' ÷ '+denominator+'. The indices are '+m+' × '+n+' − 1 and '+n+' − 2, giving '+answer+'.'];
    }else if(family==='reverse'){
      const unknown=any(2,6);
      expr=frac(factor(a,m*n+unknown),pow('('+factor(a,m)+')',n))+' = '+M.power(i(a),i('k'))+'　('+a+' ≠ 0)';
      prompt=['求 k。','Find k.'];answer=String(unknown);checker=v=>integer(v,unknown);
      hint=['先將分母寫成同一底數的一個冪。','First express the denominator as a single power of the same base.'];
      solution=['k = '+(m*n+unknown)+' − '+m+' × '+n+' = '+unknown+'。','k = '+(m*n+unknown)+' − '+m+' × '+n+' = '+unknown+'.'];
    }else if(family==='zero'||family==='sign'){
      const base=first?-3:-any(2,5), exp=first?2:any(2,4), term=pow(symbol(String(base)),-exp);
      const sign=family==='sign';
      expr=(sign?'−'+pow(String(-base),-exp):pow(symbol(String(base)),0))+'　·　'+term;
      const v=sign?rat(-1,(-base)**exp):rat(1), w=indexValue(base,-exp);
      fields=[['左式','Left expression'],['右式','Right expression']];answer=[v[1]===1?String(v[0]):valueKey(v),valueKey(w)];
      checker=raw=>Array.isArray(raw)&&raw.length===2&&equalRat(raw[0],v)&&equalRat(raw[1],w);
      prompt=['按次序輸入兩式的準確值，可用分數。','Enter the two exact values in order. Fractions are accepted.'];
      hint=['先確定負號是在底數裏還是外面；負指數表示倒數。','Locate the minus sign relative to the base. A negative index gives a reciprocal.'];
      solution=['左式為 '+answer[0]+'，右式為 '+answer[1]+'。','The left value is '+answer[0]+' and the right value is '+answer[1]+'.'];
    }else if(family==='invert'){
      if(first){a='x';m=3;n=2;c=2;}
      expr=pow('('+G.number(c)+pow(i(a),-m)+')',-n)+'　('+a+' ≠ 0)';
      prompt=positiveOnly;hint=['把整個括號取倒數，再作用外面的正整數冪。','Invert the entire group, then apply the positive outer power.'];
      mono(power(asMono(c,1,{[a]:-m}),-n));
      solution=['變數指數為 ('+(-m)+') × ('+(-n)+')，係數是 '+c+' 的負整數冪，所以是 '+answer+'。',
        'The variable index is ('+(-m)+') × ('+(-n)+'). Apply the negative power to the coefficient as well, giving '+answer+'.'];
    }else if(family==='order'){
      const e=m-n;expr=frac(pow(i(a),-n),pow(i(a),-m))+' = '+M.power(i(a),i('k'))+'　('+a+' ≠ 0)';
      prompt=['按指定形式求有號指數 k。','Find the signed index k in the specified form.'];answer=String(e);checker=v=>integer(v,e);
      hint=['減去整個分母指數，保留它的負號。','Subtract the entire denominator index, including its sign.'];solution=['k = −'+n+' − (−'+m+') = '+G.number(e)+'。','k = −'+n+' − (−'+m+') = '+G.number(e)+'.'];
    }else if(family==='mixed'||family==='signed-pair'){
      if(first){a='p';b='q';m=2;n=3;}
      const k=first?2:any(2,3), d=first?1:any(1,3), f=first?1:any(1,3);
      const X=-m*k-d,Y=n*k+f;
      expr=frac(pow('('+pow(i(a),-m)+factor(b,n)+')',k),factor(a,d)+pow(i(b),-f))+'　('+a+', '+b+' ≠ 0)';
      hint=['分子中兩個指數乘以外指數，再分別減去分母的指數。','Multiply both numerator indices by the outer index, then subtract the corresponding denominator indices.'];
      if(family==='mixed'){prompt=positiveOnly;mono(asMono(1,1,{[a]:X,[b]:Y}));}
      else{prompt=['以 '+a+'ʳ'+b+'ˢ 表示，輸入有號指數 r 和 s。','Use the form '+a+'ʳ'+b+'ˢ and enter the signed indices r and s.'];pair(['第一指數 r','First index r'],['第二指數 s','Second index s'],X,Y);}
      solution=[a+' 的指數為 '+X+'，'+b+' 的指數為 '+Y+'。正指數形式為 '+plainMono(asMono(1,1,{[a]:X,[b]:Y}))+'。',
        'The indices of '+a+' and '+b+' are '+X+' and '+Y+'. Positive indices give '+plainMono(asMono(1,1,{[a]:X,[b]:Y}))+'.'];
    }else{
      const base=first?2:pick([2,3,5]), high=first?4:any(3,4), low=first?2:any(1,2), outer=first?3:any(3,4),inner=first?2:any(1,2), idx=high*outer-low*inner;
      expr=frac(pow(String(base**high),-outer),pow(String(base**low),-inner))+' = '+frac(1,M.power(base,i('k')));
      prompt=['使用圖中指定的底數，求正指數 k。','Use the indicated base and find the positive index k.'];answer=String(idx);checker=v=>integer(v,idx);
      hint=['先把兩個底數改寫成指定底數的冪。','Rewrite both bases as powers of the indicated base first.'];
      solution=['k = '+high+' × '+outer+' − '+low+' × '+inner+' = '+idx+'。','k = '+high+' × '+outer+' − '+low+' × '+inner+' = '+idx+'.'];
    }
    return {family,prompt,answer,fields,hint,solution,grade:checker,diagnose:diagnose||(()=>hint),figure:u=>u.math(expr)};
  }
  const sections={};
  for(const [id,lab,path,title] of [[1,positive,'2.1-positive-indices',['正整數指數定律','Laws of Positive Integral Indices']],
    [2,strip,'2.2-zero-negative-indices',['零及負整數指數','Zero and Negative Integral Indices']]]){
    const counts=[0,0,0];
    sections[id]={number:id,path,title,modules:[lab],generate:(rng,level)=>generate(id,rng,level),
      practice(rng,level){const n=counts[level]++, fam=levels[id][level];return generate(id,rng,level,fam[n%fam.length],n<fam.length);}};
  }
  root.S3IndexSections ||= {};Object.assign(root.S3IndexSections,sections);
  if(typeof module!=='undefined'&&module.exports)module.exports={sections,packet,cards,indexValue,testLink,generate,parse,rat,display,plainMono,power,multiply};
})(globalThis);
