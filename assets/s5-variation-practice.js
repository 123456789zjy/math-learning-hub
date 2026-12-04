(function(root){
  'use strict';
  const T=root.S4LineTools,V=root.S5VariationModel,{b}=T;
  const topics=[b('正變','Direct variation'),b('反變','Inverse variation'),b('聯變','Joint variation'),b('部分變','Partial variation')];
  const slugs=['direct','inverse','joint','partial'];
  function make(n,r,level){
    const choose=a=>T.pick(r,a),int=(a,b)=>T.rnd(r,a,b),k=choose([-5,-3,-2,2,3,4,5]),x=int(1,5),y=int(2,6),m=int(2,4),p=level===0?1:choose([1,2,3]);
    let prompt,fields,answer,solution,fieldChoices,params;
    if(n===1&&level===2&&r()<.5){
      const t=int(1,6),pairs=[x,x+1,x+2].map(a=>'('+a+', '+(k*a+t)+')').join(', ');
      prompt=b('三組坐標為 '+pairs+'。y 是否與 x 正變？若非，求直線的截距。','Given '+pairs+', does y vary directly as x? If not, find the intercept.');
      fields=[b('正變？','Direct variation?'),b('截距','Intercept')];fieldChoices=[[['yes',b('是','Yes')],['no',b('否','No')]],null];answer=['no',t];
      solution=b('相鄰輸出之差固定，但 x = 0 時 y = '+t+'。','Adjacent outputs differ by a constant, but y = '+t+' when x = 0.');params={intercept:t};
    }else if(n<=2){
      const inv=n===2,term=['','x','x²','x³'][p],s=inv?x*m:x,goal=inv?x:x*m,c=inv?k*s**p:k,calc=a=>inv?c/a**p:c*a**p,y1=calc(s),y2=calc(goal);
      prompt=b('y 與 '+term+(inv?' 成反變。':' 成正變。')+'當 x = '+s+'，y = '+y1+'。'+(level===0?'求常數 k。':'求 x = '+goal+' 時的 y。')+(level===2?'再求新 y 與原 y 的比。':''),
        'y varies '+(inv?'inversely':'directly')+' as '+term+'. At x = '+s+', y = '+y1+'. '+(level===0?'Find k.':'Find y when x = '+goal+'.')+(level===2?' Also find the new-to-original output ratio.':''));
      fields=[level===0?'k':b('新 y','New y')];answer=[level===0?c:y2];if(level===2){fields.push(b('新 y ÷ 原 y','New y ÷ original y'));answer.push(y2/y1);}
      solution=b((inv?'k = y × ':'k = y ÷ ')+term+' = '+c+'。'+(level?'新 y = '+y2+'。':''),(inv?'k = y × ':'k = y ÷ ')+term+' = '+c+'. '+(level?'The new y is '+y2+'.':''));params={inv,p,s,goal,c,y1,y2};
    }else if(n===3){
      const inv=level>0&&r()<.6,p=level===0?1:2,my=level===2?choose([2,4]):1,c=inv?k*y*my:k,z=(a,b)=>inv?c*a**p/b:c*a**p*b,z1=z(x,y),z2=z(x*m,y*my),rule='z ∝ '+(p===1?'x':'x²')+(inv?' ÷ y':'y');
      prompt=b(rule+'，當 (x, y) = ('+x+', '+y+') 時 z = '+z1+'。'+(level?'若 x 乘 '+m+'、y 乘 '+my+'，求新的 z。':'求 k。')+(level===2?'再求 z 的倍率。':''),
        rule+'. At (x,y) = ('+x+', '+y+'), z = '+z1+'. '+(level?'Multiply x by '+m+' and y by '+my+'. Find the new z.':'Find k.')+(level===2?' Give its new-to-original ratio too.':''));
      fields=[level?b('新 z','New z'):'k'];answer=[level?z2:c];if(level===2){fields.push(b('新 z ÷ 原 z','New z ÷ original z'));answer.push(z2/z1);}
      solution=b('k = '+c+'。z 的倍率為 '+m+(p===2?'²':'')+(inv?' ÷ ':' × ')+my+'。','k = '+c+'. The output factor is '+m+(p===2?'²':'')+(inv?' ÷ ':' × ')+my+'.');params={inv,p,c,x,y,m,my,z1,z2};
    }else{
      const a=int(1,7),coef=choose([-4,-3,-2,2,4,6]),fixed=level===0,x1=fixed?1:x,x2=fixed?1:x+1,y1=y,y2=y+2+(x2*y1===x1*(y+2)?1:0),P=(a1,b1)=>a*a1+coef*b1,first=P(x1,y1),second=P(x2,y2),target=P(x+2,y+1);
      prompt=b((fixed?'P = a + by，':'P = ax + by，')+(fixed?'當 y = '+y1+'、'+y2:'當 (x, y) 為 ('+x1+', '+y1+')、('+x2+', '+y2+')')+' 時，P 分別為 '+first+'、'+second+'。求 a 和 b。'+(level===2?'再預測 ('+(x+2)+', '+(y+1)+') 的 P。':''),
        (fixed?'P = a + by. ':'P = ax + by. ')+(fixed?'At y = '+y1+' and '+y2:'At (x,y) = ('+x1+', '+y1+') and ('+x2+', '+y2+')')+', P is '+first+' and '+second+' respectively. Find a and b.'+(level===2?' Predict P at ('+(x+2)+', '+(y+1)+').':''));
      fields=['a','b'];answer=[a,coef];if(level===2){fields.push('P');answer.push(target);}
      solution=b('代入兩組資料，聯立方程得 a = '+a+'、b = '+coef+'。','Substitute both observations. Solve the two equations to get a = '+a+', b = '+coef+'.');params={a,coef,x1,x2,y1,y2,first,second,target};
    }
    const hint=[b('比較 y 與指定次方之比。','Compare y with the given power of x using a quotient.'),b('找出不變的乘積。','Identify the product that stays constant.'),b('分開兩個輸入的倍率，再合併。','Work out each input factor separately, then combine them.'),b('兩組觀察各給一條方程。','Each observation supplies an equation.')][n-1];
    return {topic:topics[n-1],fields,fieldChoices,prompt,answer,params,solution,hint,grade:xs=>Array.isArray(xs)&&xs.length===answer.length&&xs.every((v,i)=>typeof answer[i]==='string'?v===answer[i]:T.eq(v,String(Math.round(answer[i]*1e8)/1e8)))};
  }
  const sections=[V.direct,V.inverse,V.joint,V.partial].map((m,i)=>({number:i+1,path:'15.'+(i+1)+'-'+slugs[i],title:topics[i],modules:[m],practiceText:T.fmt,generate:(r,l)=>make(i+1,r,l)}));
  const mock=(r=Math.random)=>sections.flatMap(s=>[0,2].map(l=>({source:'upper',info:{section:'15.'+s.number,topic:s.title},q:s.generate(r,l)})));
  (root.FormLabs||={}).s5||={};root.FormLabs.s5[15]={sections,chapterMock:mock};
})(globalThis);
