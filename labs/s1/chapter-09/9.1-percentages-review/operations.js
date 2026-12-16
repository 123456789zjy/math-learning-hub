(function(root){
  'use strict';
  const {section,N,M,clamp,valid,row,result,toggle,panel,hit,frac,eq,target,line,range} =
    root.S1Labs?.[9]?.sections[0].percentTools || require('./percent');

  const options=[
    ['pair',['百分數四則','Two percentages']],
    ['remainder',['扣去兩部分','Subtract two parts']],
    ['signed',['正負百分數','Signed percentage']],
    ['bracket',['含括號的算式','With brackets']],
    ['inverse',['找回原數','Find the input']]
  ];
  const initial=(kind='pair')=>({
    kind,a:kind==='remainder'?30:65,b:kind==='remainder'?15:25,p:kind==='signed'?-25:25,
    n:kind==='inverse'?75:80,op:kind==='pair'?'+':kind==='signed'?'÷':'×',
    sign:kind==='inverse'?'+':'−',trial:null
  });
  function act(s,k,v){
    if(k==='kind')return options.some(([id])=>id===v)&&v!==s.kind?initial(v):s;
    if(k==='op')return (s.kind==='pair'?['+','−','×','÷']:['×','÷']).includes(v)?{...s,op:v}:s;
    if(k==='sign')return ['+','−'].includes(v)?{...s,sign:v}:s;
    if(k==='trial'){
      const raw=String(v).normalize('NFKC').trim();
      if(!raw)return {...s,trial:null,trialError:false,trialDraft:''};
      const f=N.parse(raw);
      // 400 / 1% is the largest possible magnitude. Allow exact recurring
      // answers as fractions and keep displayed integers within safe bounds.
      if(!f||f[1]>1000000n||f[0]<-40000n*f[1]||f[0]>40000n*f[1])
        return {...s,trialError:true,trialDraft:raw};
      return {...s,trial:raw,trialError:false,trialDraft:''};
    }
    const n=Number(v),part=s.kind==='remainder';
    if(n===s[k])return s;
    if((k==='a'&&valid(n,part?100-s.b:200))||(k==='b'&&valid(n,part?100-s.a:200))||
        (k==='p'&&Number.isInteger(n)&&n>=(s.kind==='signed'?-200:0)&&n<=200)||
        (k==='n'&&valid(n,400))){
      return {...s,[k]:n};
    }
    return s;
  }
  function move(s,k,[x]){
    const pos=clamp((x-45)/510,0,1);
    if(s.kind==='remainder'){
      return act(s,k,Math.min(Math.round((k==='b'?1-pos:pos)*100),100-s[k==='b'?'a':'b']));
    }
    return act(s,k,Math.round(k==='p'&&s.kind==='signed'?pos*400-200:pos*200));
  }
  const minus=n=>String(n).replace('-','−');
  const pc=n=>minus(n)+'%';
  const wrap=(v,negative)=>negative?'('+v+')':v;
  const operand=f=>wrap(frac(f),f[0]<0n);
  const reverse=op=>op==='×'?'÷':'×';
  const hundred=N.frac(100);
  // Decimal only when exact and short. Keep third shares and other repeating values as fractions.
  const exact=f=>10000n%f[1]===0n?minus(Number(f[0])/Number(f[1])):frac(f);
  function evaluate(s){
    const {a,b,p,n,sign,op,trial,kind}=s;
    const left=N.frac(n),right=N.frac(p,100);
    if(kind==='remainder'){
      return {formula:'1 − '+pc(a)+' − '+pc(b),work:'100% − '+pc(a)+' − '+pc(b),
        value:N.frac(100-a-b,100),percentage:true};
    }
    if(kind==='pair'){
      const x=N.frac(a,100),y=N.frac(b,100);
      return {formula:pc(a)+' '+op+' '+pc(b),work:frac(x)+' '+op+' '+frac(y),
        value:op==='÷'&&!b?null:N.calc(op,x,y),percentage:true};
    }
    const signed=kind==='signed',inv=kind==='inverse';
    const factor=signed?right:N.calc(sign,N.frac(1),right);
    const term=signed?wrap(pc(p),p<0):'(1 '+sign+' '+pc(p)+')';
    const formula=(inv?M.variable('x'):n)+' '+op+' '+term+(inv?' = '+n:'');
    const work=term+' = '+frac(factor);
    if(factor[0]===0n&&(op==='÷'||inv)){
      return {formula,work,value:null,error:op==='÷'?'division':n?'none':'any'};
    }
    if(!inv)return {formula,work,value:N.calc(op,left,factor)};
    return {formula,work,value:N.calc(reverse(op),left,factor),
      inverse:M.variable('x')+' = '+n+' '+reverse(op)+' '+operand(factor),
      forward:trial===null?null:N.calc(op,N.parse(trial),factor),factor,term};
  }
  function rail(k,s,y){
    const low=s.kind==='signed'?-200:0;
    const x=v=>45+510*(v-low)/(200-low);
    const steps=[low,low? -100:50,low?0:100,low?100:150,200];
    return '<rect x="45" y="'+(y-10)+'" width="510" height="20" rx="3" fill="#d6e3eb"/>'+
      '<rect x="'+Math.min(x(0),x(s[k]))+'" y="'+(y-10)+'" width="'+Math.abs(x(s[k])-x(0))+
      '" height="20" rx="3" fill="'+(k==='b'?'#306dab':'#09736d')+'"/>'+
      steps.map(v=>'<path stroke="#485b75" stroke-width="2" d="'+line(x(v),y-14,x(v),y+14)+'"/>'+
        '<text class="p91-caption" x="'+x(v)+'" y="'+(y+42)+'">'+pc(v)+'</text>').join('')+
      '<text class="p91-caption p91-focus" x="'+x(s[k])+'" y="'+(y-26)+'">'+pc(s[k])+'</text>'+
      target(x(s[k]),y)+hit(k,0,y-53,600,108);
  }
  function strip(s,u){
    // Handles sit on opposite sides of the strip, even when no uncoloured interval remains.
    const x=45+s.a*5.1,y=555-s.b*5.1;
    const mark=(v,n,h)=>'<path d="'+line(v,h,v,114)+'" stroke="#ac521d" stroke-width="3"/>'+
      target(v,h)+'<text class="p91-caption" x="'+v+'" y="'+(h<114?26:218)+'">'+pc(n)+'</text>';
    return u.svg('<rect x="45" y="80" width="510" height="68" fill="#fff"/>'+
      '<rect x="45" y="80" width="'+(x-45)+'" height="68" fill="#09736d"/>'+
      '<rect x="'+y+'" y="80" width="'+(555-y)+'" height="68" fill="#306dab"/>'+
      '<path d="M45 80H555V148H45Z'+range(9,i=>line(96+i*51,80,96+i*51,148))+'" fill="none" stroke="#8caabd" stroke-width="2"/>'+
      mark(x,s.a,51)+mark(y,s.b,177)+hit('a',0,0,600,114)+hit('b',0,114,600,114),
      u.t('一條代表一個整體，從左右兩端扣去兩部分。','One whole with two parts taken from opposite ends.'),600,228);
  }
  function render(s,u){
    const {t,visible}=u,{kind}=s;
    const part=kind==='remainder',pair=kind==='pair',inv=kind==='inverse';
    const question={
      pair:['換一個運算符，答案會怎樣變？','What changes when we switch the operation?'],
      remainder:['這裏的 1 代表多少格？','How many cells does 1 represent here?'],
      signed:['乘或除以同一百分數，兩個結果的正負和大小有何分別？','Multiply or divide by the same percentage. How do the signs and sizes compare?'],
      bracket:['括號內的數會是零嗎？','Can the expression in brackets be zero?'],
      inverse:['已知終點，要怎樣倒過來算？','How can we work back from the output?']
    }[kind];
    const hint=part?['拖上、下兩點，找出未塗色的部分。','Drag the top and bottom points. What remains unshaded?']:
      pair?['上、下兩條分別代表第一和第二個百分數。','Drag the upper and lower strips to change the first and second percentages.']:
        ['拖動刻度上的點，觀察原式。','Move the point on the scale and watch the expression.'];
    const m=evaluate(s);
    let canvas=eq(m.formula)+(part?strip(s,u):
      u.svg(pair?rail('a',s,54)+rail('b',s,170):rail('p',s,54),u.text(hint),600,pair?225:110))+
      '<p>'+u.text(hint)+'</p>';
    const ops=(k,ids)=>row((inv||kind==='bracket'?'<span class="p91-op">'+(k==='sign'?t('括號內','Inside'):t('括號外','Outside'))+'</span>':'')+ids.map(id=>u.button(k,id,id,s[k]===id)).join(''));
    let tools=u.select('kind',['算式','Expression'],kind,options);
    if(!part)tools+=ops('op',pair?['+','−','×','÷']:['×','÷']);
    if(part||pair)tools+=u.range('a',['第一部分（%）','First (%)'],s.a,0,part?100-s.b:200)+
      u.range('b',['第二部分（%）','Second (%)'],s.b,0,part?100-s.a:200);
    else{
      if(kind!=='signed')tools+=ops('sign',['+','−']);
      tools+=u.range('n',inv?['目標值','Target']:['起點','Input'],s.n,0,400)+
        u.range('p',['百分數（%）','Percentage (%)'],s.p,kind==='signed'?-200:0,200);
      if(inv){
        tools+='<div class="upper-range"><label class="p91-trial">'+t('試代入（可填分數）','Trial input (fractions allowed)')+
          '<input data-lab-control="trial" type="text" maxlength="40" aria-invalid="'+!!s.trialError+
          '" value="'+M.escape(s.trialError?s.trialDraft:s.trial??'')+'"></label></div>';
        if(s.trialError)tools+='<div role="status" class="p91-error">'+t(
          '請填 −40000 至 40000 的數，可用分數。約簡後分母須介乎 1 和 1000000。',
          'Enter a value from −40000 to 40000. For fractions, use a reduced denominator from 1 to 1000000.')+'</div>';
        if(m.forward&&!s.trialError){
          const trial=N.parse(s.trial);
          canvas+=eq(wrap(exact(trial),trial[0]<0n)+' '+s.op+' '+m.term+' = '+exact(m.forward))+
          '<strong>'+ (N.same(m.forward,N.frac(s.n))?t('剛好到達目標。','Exact match.'):t('還未吻合目標。','The output differs from the target.'))+'</strong>';
        }
      }
    }
    tools+=row(toggle(u,'work','同一記法','Rewrite')+(inv?toggle(u,'reverse','反向運算','Work back'):'')+
      toggle(u,'answer','結果','Result'));
    let steps=visible('work')?result('work',eq(m.work)):'';
    if(!m.value){
      steps+='<div role="status" class="p91-error">'+(m.error==='none'?
        t('任何數乘以零都得零，不能得到這個目標值，無解。','Multiplying by zero cannot reach this nonzero target. No solution.'):
        m.error==='any'?t('乘以零都得到零，任何數都成立。','Any input times zero gives zero. All inputs work.'):
          t('除數等於零，這條算式沒有定義。','The divisor is zero. Division is undefined.'))+'</div>';
    }else{
      if(inv&&visible('reverse'))steps+=result('reverse',eq(m.inverse));
      if(visible('answer')){
        const solution=inv?M.variable('x')+' = '+exact(m.value):
          eqValue(m.value,m.percentage);
        steps+=result('answer',eq(solution));
      }
    }
    if(inv&&steps)canvas+='<div class="p91-inverse">'+steps+'</div>';
    else tools+=steps;
    return panel(u.text(question),canvas,tools);
  }
  function eqValue(value,percentage){
    if(!percentage)return frac(value)+(value[1]!==1n&&10000n%value[1]===0n?' = '+exact(value):'');
    const p=N.calc('×',value,hundred);
    return frac(value)+' = '+wrap(exact(p),p[1]!==1n&&10000n%p[1]!==0n)+'%';
  }
  const operations={title:['百分數運算','Operations'],initial:()=>initial(),reset:()=>initial(),act,move,render,
    dropAt:(k,[x,y])=>x>=0&&x<=600&&y>=0&&y<=(k==='p'?110:228),resultKeys:['work','reverse','answer'],
    clearRevealsOnChange:(s,n)=>s.kind!==n.kind};
  section.modules[1]=operations;
  const api={operations,initial,evaluate,pc,exact,wrap,operand,reverse,eqValue};
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
  else section.percentOps=api;
})(globalThis);
