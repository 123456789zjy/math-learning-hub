(function(root){
  'use strict';
  const T=root.S4LineTools;
  const {b,G,q,val,str,eq,add,mul,div,fmt,note,field,rev,row,ev,form}=T;
  const powers=['1','x','x²','x³','x⁴'];
  const numbers=xs=>xs.map(str).join(', ');
  function polynomial(desc){
    return root.S4Poly.text(desc.slice().reverse());
  }
  function synthetic(desc,c,m){
    if(eq(m,0))return null;
    const line=[q(desc[0])];
    for(const v of desc.slice(1))line.push(add(v,mul(c,line.at(-1))));
    return {line,quotient:line.slice(0,-1).map(v=>div(v,m)),remainder:line.at(-1)};
  }
  const dropButton=(u,k,label,value,attr,id)=>u.button(k,label,value).replace('<button','<button '+attr+'="'+id+'"');
  const startCube=()=>({b:2,op:'minus',probe:0,slots:{},chosen:'',msg:''});
  function cubeData(s){
    const c=s.op==='minus'?s.b:-s.b;
    return {c,dividend:[1,0,0,-(c**3)],linear:[1,-c],quadratic:[1,c,c*c]};
  }
  function terms(s){
    const {c}=cubeData(s);
    return [[1,3],[c,2],[c*c,1],[-c,2],[-c*c,1],[-(c**3),0]];
  }
  const cube={title:b('拼出立方和與立方差','Build the cube identities'),initial:startCube,fromDragStart:true,
    act(s,key,v){
      if(key==='b'||key==='op')return {...s,[key]:key==='b'?Number(v):v,slots:{},chosen:'',msg:''};
      if(key==='probe')return {...s,probe:Number(v),msg:''};
      if(key==='pick')return {...s,chosen:v,msg:''};
      if(key==='slot'||key==='drop'){
        const [tag,col]=key==='drop'?v.split('|'):[s.chosen,v];
        if(!/^t[0-5]$/.test(tag)||!/^p[0-3]$/.test(col))return s;
        const exponent=terms(s)[Number(tag.slice(1))][1];
        return Number(col.slice(1))===exponent?{...s,chosen:'',slots:{...s.slots,[tag]:exponent},msg:''}:{...s,msg:'power'};
      }
      return s;
    },
    render(s,u){
      const {c,dividend,linear,quadratic}=cubeData(s),termsHere=terms(s);
      let fig=u.math(fmt('F(x) = '+polynomial(dividend)));
      if(u.visible('root'))fig+=form(u,'root','F('+s.probe+') = ('+s.probe+')³ − ('+c+')³ = '+(s.probe**3-(c**3)));
      if(u.visible('grid')){
        fig+=u.math(fmt('('+polynomial(linear)+')('+polynomial(quadratic)+')'));
        const cards=termsHere.map(([co,exp],i)=>{
          if(Object.hasOwn(s.slots,'t'+i))return '';
          const mon=exp?(co===1?'':co===-1?'−':String(co))+powers[exp]:String(co);
          return dropButton(u,'pick',mon,'t'+i,'data-object','t'+i);
        }).join('');
        fig+=row(cards)+row(...[3,2,1,0].map(e=>{
          const value=Object.entries(s.slots).filter(([,power])=>power===e).map(([tag])=>termsHere[Number(tag.slice(1))][0]);
          return dropButton(u,'slot',powers[e]+'　'+(value.length?value.map(n=>'('+n+')').join(' + '):'□'),'p'+e,'data-receiver','p'+e);
        }));
        if(Object.keys(s.slots).length===6)fig+=form(u,'collection',polynomial(dividend));
      }
      if(u.visible('identity'))fig+=form(u,'identity',s.op==='minus'?'x³ − b³ = (x − b)(x² + bx + b²)':'x³ + b³ = (x + b)(x² − bx + b²)');
      let controls=note(u,'先找使原式為零的 x。打開乘積後，把六項移到所屬的次方欄，觀察哪兩欄會抵消。','First find an x that makes the expression zero. Open the product and place its six terms in power columns. Which columns cancel?')+
        u.select('op',b('原式','Expression'),s.op,[['minus','x³ − b³'],['plus','x³ + b³']])+u.range('b',['b','b'],s.b,-5,5)+u.range('probe',b('試根 x','Test root x'),s.probe,-6,6)+
        row(rev(u,'root','檢查試根','Test this root'),rev(u,'grid','打開乘積並歸類','Open product and collect'),rev(u,'identity','揭示恆等式','Reveal identity'));
      if(s.msg)controls+=note(u,'看這一項的次方，把它放入相同次方的欄。','Match the power of the term to the column.');
      return G.workspace(fig,controls);
    }};
  const startRow=()=>({desc:['2','0','-1','5'],m:'2',c:'1/2',placed:{},picked:'',index:0,guess:'',feedback:''});
  const validInput=x=>q(x)&&Math.abs(val(x))<=25&&q(x)[1]<=1000n;
  function rowAction(s,k,v){
    if(k==='m'||k==='c'||k==='poly'){
      const fresh={...startRow(),desc:s.desc,m:s.m,c:s.c};
      if(k==='poly'){
        const xs=String(v).normalize('NFKC').split(',').map(x=>x.trim());
        if(xs.length<2||xs.length>5||!xs.every(validInput)||eq(xs[0],0))return {...s,feedback:'invalid'};
        return {...fresh,desc:xs.map(str)};
      }
      return validInput(v)&&(k!=='m'||!eq(v,0))?{...fresh,[k]:str(v)}:{...s,feedback:'invalid'};
    }
    if(k==='pick')return {...s,picked:v};
    if(k==='drop'||k==='place'){
      const [a,d]=k==='drop'?v.split('|'):[s.picked,v];
      if(!a || !/^c\d+$/.test(a)||!/^d\d+$/.test(d))return s;
      const i=Number(a.slice(1)),j=Number(d.slice(1));
      return eq(s.desc[i],s.desc[j])?{...s,placed:{...s.placed,[j]:true},picked:'',feedback:''}:{...s,feedback:'column'};
    }
    if(k==='align')return {...s,placed:Object.fromEntries(s.desc.map((_,i)=>[i,true])),feedback:''};
    if(k==='guess')return {...s,guess:v,feedback:''};
    if(k==='verify'){
      if(Object.keys(s.placed).length!==s.desc.length)return {...s,feedback:'align'};
      if(s.index>=s.desc.length)return s;
      const data=synthetic(s.desc,s.c,s.m);
      return eq(s.guess,data.line[s.index])?{...s,index:s.index+1,guess:'',feedback:'ok'}:{...s,feedback:s.index===0?'carry':'multiply'};
    }
    return s;
  }
  const synth={title:b('綜合除法：乘、加、驗證','Synthetic division: multiply, add, verify'),initial:startRow,act:rowAction,
    render(s,u){
      const data=synthetic(s.desc,s.c,s.m),n=s.desc.length;
      let fig=u.math(fmt('F(x) = '+polynomial(s.desc)+'　D(x) = '+polynomial([s.m,mul(-1,mul(s.m,s.c))])));
      fig+=row(...s.desc.map((v,i)=>({v,i})).sort((a,b)=>(a.i%2-b.i%2)||b.i-a.i).map(({v,i})=>dropButton(u,'pick',v,'c'+i,'data-object','c'+i)));
      fig+=row(...s.desc.map((v,i)=>dropButton(u,'place',powers[n-1-i]+'　'+(s.placed[i]?v:'□'),'d'+i,'data-receiver','d'+i)));
      fig+=u.math(fmt(s.c+'　│　'+s.desc.map((v,i)=>s.placed[i]?v:'□').join('　　 ')))+
        u.math(fmt('　　　'+data.line.map((v,i)=>i<s.index?str(v):'□').join('　　 ')));
      if(u.visible('step')&&s.index<n)fig+=form(u,'step',s.index===0?'↓ '+s.desc[0]:'('+str(data.line[s.index-1])+') × ('+s.c+') + ('+s.desc[s.index]+')');
      if(u.visible('identity'))fig+=form(u,'identity','F(x) = ('+polynomial([s.m,mul(-1,mul(s.m,s.c))])+')('+polynomial(data.quotient)+') + ('+str(data.remainder)+')');
      let ctl=note(u,'把係數按降冪放好，缺項填零。每次預測下一格；若除式首項係數改變，哪些結果要跟著改？','Align the coefficients in descending powers, using zero for a missing term. Predict each cell. What changes when you change the leading coefficient of the divisor?')+
        field('poly',u.t('被除式係數（降冪）','Dividend coefficients (descending)'),numbers(s.desc))+
        field('m','m　[D(x) = m(x − c)]',s.m)+field('c','c',s.c)+u.button('align',b('教師示範：排好係數','Teacher: align coefficients'));
      if(s.index<n)ctl+=field('guess',u.t('下一格的值','Next cell'),s.guess)+u.button('verify',b('核對這一格','Check this cell'));
      const messages={invalid:b('使用 2–5 個降冪係數，首項及 m 須非零。','Use 2–5 descending coefficients with nonzero leading term and nonzero m.'),column:b('核對次方與缺項的零。','Check the power and the zero for a missing term.'),align:b('先完成係數列。','Complete the coefficient row first.'),carry:b('先把首項係數帶下來。','Bring down the leading coefficient first.'),multiply:b('上一格乘 c，再加同欄係數。','Multiply the preceding cell by c, then add the coefficient above.'),ok:b('此格正確。','This cell is correct.')};
      if(s.feedback)ctl+=note(u,...messages[s.feedback]);
      ctl+=row(rev(u,'step','顯示下一步運算','Show next operation'),rev(u,'identity','核對商及餘式','Verify quotient and remainder'));
      if(u.visible('identity'))ctl+=note(u,'綜合行先按 x − c 計算。商的各係數再除以 m，最後一格的餘數直接保留。','The row uses x − c. Divide its quotient coefficients by m and retain the final remainder.');
      return G.workspace(fig,ctl);
    }};
  function practice(r,l){
    const rand=(lo,hi)=>G.integer(r,lo,hi),pick=xs=>T.pick(r,xs);
    const c=pick([-3,-2,-1,1,2,3]),m=pick([-3,-2,2,3]),p=rand(-4,4),v=rand(1,7);
    let prompt,fields,answer,solution;
    if(l===0){
      const plus=r()<.5,d=c**3*(plus?1:-1);
      prompt=b('F(x) = '+polynomial([1,0,0,d])+'。填入其整數零點，並寫出首一線性因式的常數項。',
        'For F(x) = '+polynomial([1,0,0,d])+', give its integer zero and the constant coefficient of its monic linear factor.');
      const root=plus?-c:c;answer=[root,-root];fields=[b('零點','Zero'),b('因式的常數項','Constant in factor')];
      solution=b('代入 '+root+' 使 F(x) = 0。因式是 '+polynomial([1,-root])+'。','Substituting '+root+' gives zero. The factor is '+polynomial([1,-root])+'.');
    }else{
      const desc=[m,p,0,v],d=[m,-m*c],data=synthetic(desc,c,m);
      if(l===1){
        prompt=b(polynomial(desc)+' 除以 '+polynomial(d)+'。按降冪寫商的三個係數，再寫餘數。',
          'Divide '+polynomial(desc)+' by '+polynomial(d)+'. Give the three quotient coefficients in descending order, then the remainder.');
        fields=[['x²','x²'],['x','x'],b('常數項','Constant term'),b('餘數','Remainder')];answer=[...data.quotient,data.remainder];
      }else{
        prompt=b('除以 '+polynomial(d)+' 時，按 x − ('+c+') 得到綜合行 '+numbers(data.line)+'。有人把整行都除以 '+m+'。寫出正確餘數、商的常數項及 F(0)。',
          'When dividing by '+polynomial(d)+', the synthetic row for x − ('+c+') is '+numbers(data.line)+'. A pupil divides the entire row by '+m+'. Give the correct remainder, the constant term of the quotient and F(0).');
        fields=[b('餘數','Remainder'),b('商的常數項','Constant of quotient'),['F(0)','F(0)']];answer=[data.remainder,data.quotient.at(-1),v];
      }
      solution=b('核對等式：F(x) = ('+polynomial(d)+')('+polynomial(data.quotient)+') + ('+str(data.remainder)+')。',
        'Check the identity F(x) = ('+polynomial(d)+')('+polynomial(data.quotient)+') + ('+str(data.remainder)+').');
    }
    return {fields,prompt,solution,answer:answer.map(str),grade:xs=>Array.isArray(xs)&&answer.length===xs.length&&answer.every((v,i)=>eq(xs[i],v)),hint:b('先找除式的零點，再用乘回去的等式檢查。','Find the zero of the divisor, then multiply back to check.')};
  }
  (root.S4PolyLabs||={})[5]={modules:[cube,synth],generate:practice,practice,practiceText:fmt};
  if(typeof module!=='undefined'&&module.exports)module.exports={cube,synth,practice,synthetic};
})(globalThis);
