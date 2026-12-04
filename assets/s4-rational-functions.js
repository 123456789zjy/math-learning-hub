(function(root){
  'use strict';
  const T=root.S4LineTools,P=root.S4Poly,{b,G,note,rev,row}=T;
  const factors=['2','3','x','(x − 1)','(x + 2)'],polys=[[2],[3],[0,1],[-1,1],[2,1]],powers=['','', '²','³','⁴','⁵','⁶'];
  const combine=(a,c,op)=>a.map((v,i)=>op(v,c[i]));
  const renderVec=a=>a.map((v,i)=>v?factors[i]+(powers[v]??'^'+v):'').filter(Boolean).join(' · ')||'1';
  const expand=a=>a.reduce((out,n,i)=>{for(let k=0;k<n;k++)out=P.mul(out,polys[i]);return out;},[1]);
  const initial=()=>({A:[1,1,2,1,0],B:[0,2,1,2,0],guess:[0,0,0,0,0],mode:'min',picked:'',check:false});
  function inventory(inverse){return {title:inverse?b('從 H、L 還原另一多項式','Recover the missing polynomial'):b('移動因子建構 HCF 或 LCM','Build the HCF or LCM with factors'),initial,
    act(s,k,v){
      if(k==='mode')return {...s,mode:v,guess:[0,0,0,0,0],check:false};
      if(k==='check')return {...s,check:true};
      if(k==='pick')return {...s,picked:v};
      if(k==='drop'||k==='place'){const key=k==='drop'?v.split('|')[0]:s.picked,i=Number(key.slice(1));if(!/^f[0-4]$/.test(key))return s;return {...s,guess:s.guess.map((x,j)=>j===i?Math.min(6,x+1):x),check:false};}
      if(k==='clear')return {...s,guess:s.guess.map(()=>0),check:false};
      if(/^[ABg][0-4]$/.test(k)){const prop=k[0]==='g'?'guess':k[0];return {...s,[prop]:s[prop].map((n,i)=>i===+k[1]?Number(v):n),check:false};}
      return s;
    },render(s,u){
      const H=combine(s.A,s.B,Math.min),L=combine(s.A,s.B,Math.max),expected=inverse?s.B:s.mode==='min'?H:L;
      let pic=u.math(T.fmt('A = '+renderVec(s.A)))+u.math(T.fmt(inverse?'H = '+renderVec(H)+'　　 L = '+renderVec(L):'B = '+renderVec(s.B)));
      pic+=row(...factors.map((f,i)=>u.button('pick',f,'f'+i).replace('<button','<button data-object="f'+i+'"')))+u.button('place',b('放入所選因子','Place selected factor'),'target').replace('<button','<button data-receiver="target"')+u.math(T.fmt((inverse?'B':s.mode==='min'?'H':'L')+' = '+renderVec(s.guess)));
      if(u.visible('compare'))pic+=T.ev(u,'compare','逐個比較 '+factors.join('，')+' 的重數。A：'+s.A.join(', ')+'；B：'+s.B.join(', '),'Compare multiplicities of '+factors.join(', ')+'. A: '+s.A.join(', ')+'; B: '+s.B.join(', '));
      if(s.check){const j=expected.findIndex((n,i)=>s.guess[i]!==n);pic+=T.ev(u,'check',j<0?'每個因子的重數都正確。':'再檢查因子 '+factors[j]+' 的重數。',j<0?'All factor multiplicities agree.':'Recheck the multiplicity of '+factors[j]+'.');}
      let ctl=inverse?note(u,'已知兩式的最大公因式和最小公倍式，還原另一式並驗證兩者。','Reconstruct the missing polynomial and verify both divisibility conditions.'):u.select('mode',b('建構','Construct'),s.mode,[['min','HCF'],['max','LCM']]);
      for(const [i,f] of factors.entries())ctl+=row(u.range('A'+i,['A · '+f,'A · '+f],s.A[i],0,3),...(inverse?[]:[u.range('B'+i,['B · '+f,'B · '+f],s.B[i],0,3)]));
      return G.workspace(pic,ctl+row(u.button('check',b('核對構造','Check construction')),u.button('clear',b('清空候選式','Clear candidate')),rev(u,'compare','比較每種重數','Compare multiplicities')));
    }};}
  const term=r=>[-r,1],factor=r=>P.text(term(r));
  const initialRat=()=>({a:3,b:-3,c:-1,d:2,op:'×',probe:3,flipped:false,picked:'',cancel:[],msg:''});
  function rational(s){
    const [A,B,C,D]=[s.a,s.b,s.c,s.d].map(term);
    const domain=[...new Set([s.b,s.d,...(s.op==='÷'?[s.c]:[])])].sort((a,b)=>a-b);
    if(s.op==='×'||s.op==='÷'){const top=[s.a,s.op==='×'?s.c:s.d],bottom=[s.b,s.op==='×'?s.d:s.c];return {top,bottom,num:P.mul(...top.map(term)),den:P.mul(...bottom.map(term)),domain};}
    const equal=s.b===s.d,den=equal?B:P.mul(B,D),n1=equal?A:P.mul(A,D),n2=equal?C:P.mul(C,B);
    return {num:(s.op==='+'?P.add:P.sub)(n1,n2),den,domain,n1,n2};
  }
  const mathFrac=(u,a,b)=>u.math(T.M.fraction(T.fmt(a),T.fmt(b)));
  function fractions(sum){return {title:sum?b('同分母後合併分子','Build a common denominator'):b('約分後的空點','Cancel factors and keep excluded inputs'),initial:()=>({...initialRat(),a:sum?0:3,b:1,c:1,d:sum?-1:2,op:sum?'−':'×'}),
    act(s,k,v){if(['a','b','c','d','op'].includes(k))return {...s,[k]:k==='op'?v:Number(v),flipped:false,cancel:[],picked:'',msg:''};
      if(k==='probe')return {...s,probe:Number(v)};
      if(k==='flip')return {...s,flipped:!s.flipped};
      if(k==='pick')return {...s,picked:v,msg:''};
      if(k==='drop'||k==='match'){
        const [i,j]=(k==='drop'?v:s.picked+'|'+v).split('|');if(!/^u[01]$/.test(i)||!/^d[01]$/.test(j))return s;
        const d=rational(s);if(!d.top||d.top[+i[1]]!==d.bottom[+j[1]])return {...s,msg:'wrong'};
        if(s.cancel.includes(i)||s.cancel.includes(j))return s;
        return {...s,cancel:[...s.cancel,i,j],picked:'',msg:''};
      }return s;},
    render(s,u){
      const m=rational(s),original=[s.a,s.b,s.c,s.d].map(factor);
      let pic='<div class="formula">'+T.M.fraction(T.fmt(original[0]),T.fmt(original[1]))+' '+s.op+' '+T.M.fraction(T.fmt(original[2]),T.fmt(original[3]))+'</div>';
      if(!sum&&(s.op==='×'||s.flipped)){
        pic+=row(...m.top.map((z,i)=>s.cancel.includes('u'+i)?'':u.button('pick',factor(z),'u'+i).replace('<button','<button data-object="u'+i+'"')))+row(...m.bottom.map((z,i)=>s.cancel.includes('d'+i)?'':u.button('match',factor(z),'d'+i).replace('<button','<button data-receiver="d'+i+'"')));
        const product=(list,prefix)=>list.filter((_,i)=>!s.cancel.includes(prefix+i)).reduce((out,z)=>P.mul(out,term(z)),[1]);
        pic+=mathFrac(u,P.text(product(m.top,'u')),P.text(product(m.bottom,'d')));
      }
      if(sum&&u.visible('lcd'))pic+=mathFrac(u,'('+P.text(m.n1)+') '+s.op+' ('+P.text(m.n2)+')',P.text(m.den));
      if(u.visible('domain'))pic+=T.form(u,'domain','x ∉ {'+m.domain.join(', ')+'}');
      if(u.visible('probe')){const bad=m.domain.includes(s.probe);pic+=T.ev(u,'probe',bad?'原式在此未定義。':'原式值 '+T.str(T.div(P.evaluate(m.num,s.probe),P.evaluate(m.den,s.probe))),bad?'The original expression is undefined here.':'Original value '+T.str(T.div(P.evaluate(m.num,s.probe),P.evaluate(m.den,s.probe))));}
      if(s.msg)pic+=note(u,'兩因子不相同，不能約去。','The two factors differ and cannot cancel.');
      const ctl=u.select('op',b('運算','Operation'),s.op,(sum?['+','−']:['×','÷']).map(o=>[o,o]))+['a','b','c','d'].map((k,i)=>u.range(k,[['左分子零點','左分母零點','右分子零點','右分母零點'][i],['Left numerator zero','Left denominator zero','Right numerator zero','Right denominator zero'][i]],s[k],-4,4)).join('')+
        (s.op==='÷'?u.button('flip',b('倒轉整個除式','Invert the entire divisor')):'')+u.range('probe',b('代入 x','Probe x'),s.probe,-5,5,.5)+row(rev(u,'domain','列出原式禁值','List original exclusions'),rev(u,'probe','測試代入','Test substitution'),sum?rev(u,'lcd','建立公分母','Build LCD'):'');
      return G.workspace(pic,ctl);
    }};}
  function practice(n,r,l){
    const rand=(a,b)=>T.rnd(r,a,b);let prompt,fields,ans,grade,solution;
    if(n===1){
      const a=[rand(0,2),rand(0,2),rand(0,2),rand(0,2),0],b0=[rand(0,2),rand(0,2),rand(0,2),rand(0,2),0],h=combine(a,b0,Math.min),k=combine(a,b0,Math.max);
      const vec=l===0?h:l===1?k:b0,poly=expand(vec);ans=[renderVec(vec).replaceAll(' · ','*')];
      fields=[b('多項式','Polynomial')];prompt=l===2?b('A = '+renderVec(a)+'，HCF = '+renderVec(h)+'，LCM = '+renderVec(k)+'。還原正首項的 B。','A = '+renderVec(a)+', HCF = '+renderVec(h)+', LCM = '+renderVec(k)+'. Recover positive-leading B.'):b('A = '+renderVec(a)+'，B = '+renderVec(b0)+'。求 '+(l?'LCM':'HCF')+'。','A = '+renderVec(a)+', B = '+renderVec(b0)+'. Find their '+(l?'LCM':'HCF')+'.');grade=v=>!!P.parse(v[0])&&P.same(P.parse(v[0]),poly);solution=b('逐因子核對重數：'+renderVec(vec),'Compare multiplicities factor by factor: '+renderVec(vec));
    }else{
      const k=rand(-4,2),z=k+rand(1,3),w=z+rand(1,2);
      const s={a:k,b:z,c:z,d:w,op:l===0?'×':l===1?'÷':'−'},m=rational(s);let num=m.num,den=m.den;
      if(l===0){num=term(k);den=term(w);}
      fields=[b('分子','Numerator'),b('分母','Denominator'),b('原式所有禁值（逗號分隔）','All exclusions (comma separated)')];ans=[P.text(num),P.text(den),m.domain.join(',')];
      prompt=b('以最簡分式寫出分子、分母及原式全部禁值。','Give the numerator and denominator in lowest terms and all original excluded inputs.');
      const figure=u=>'<div class="formula">'+T.M.fraction(T.fmt(factor(s.a)),T.fmt(factor(s.b)))+' '+s.op+' '+T.M.fraction(T.fmt(factor(s.c)),T.fmt(factor(s.d)))+'</div>';
      grade=v=>{const a=P.parse(v[0]),b=P.parse(v[1]),exclude=String(v[2]).replace(/−/g,'-').split(/[,，]/).map(T.q);
        if(!a||!b||P.degree(b)<0||!exclude.every(Boolean)||new Set(exclude.map(T.str)).size!==m.domain.length||!m.domain.every(x=>exclude.some(e=>T.eq(e,x))))return false;
        if(!P.same(P.mul(a,m.den),P.mul(b,m.num)))return false;
        return P.degree(b)===P.degree(den);};
      solution=b('一個寫法：('+P.text(num)+') ÷ ('+P.text(den)+')，禁值 '+ans[2],'One form: ('+P.text(num)+') ÷ ('+P.text(den)+'); exclusions '+ans[2]);return {prompt,figure,fields,answer:ans,grade,solution,hint:b('保留兩個原分母的限制；除法還需除式非零。','Keep original denominator restrictions. The divisor must also be nonzero.')};
    }
    return {prompt,fields,answer:ans,grade,solution,hint:b('先把各式寫成質因子和首一多項式的乘積。','Separate prime content and monic polynomial factors.')};
  }
  const names=[b('最高公因式與最低公倍式','Polynomial HCF and LCM'),b('有理函數','Rational functions')],paths=['8.1-hcf-lcm','8.2-rational-functions'];
  const sections=names.map((title,i)=>({number:i+1,path:paths[i],title,modules:i?[fractions(false),fractions(true)]:[inventory(false),inventory(true)],practiceText:T.fmt,generate:(r,l)=>practice(i+1,r,l)}));
  (root.FormLabs||={}).s4||={};root.FormLabs.s4[8]={sections,chapterMock:(r=Math.random)=>[[1,0],[1,2],[2,0],[2,1],[2,2]].map(([n,l])=>({source:'upper',info:{section:'8.'+n,topic:names[n-1]},q:practice(n,r,l)}))};
  if(typeof module!=='undefined')module.exports={practice,rational,expand};
})(globalThis);
