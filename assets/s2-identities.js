(function(root) {
  const G = root.S1Planar, C = G.colors;
  const number = G.number;
  const limit = (v, lo, hi) => G.clamp(Math.round(Number(v)),lo,hi);
  const text = (zh,en) => [zh,en];
  const rest = n => n===0?'':(n<0?' − ':' + ')+Math.abs(n);
  const term = (n,v) => n===0?'':(n<0?'−':'')+(Math.abs(n)===1?'':Math.abs(n))+v;
  const linear = (m,b) => m ? term(m,'x')+rest(b) : number(b);
  const controls = (...parts) => '<div class="controls">'+parts.join('')+'</div>';
  const description = (u,zh,en) => '<p>'+u.t(zh,en)+'</p>';
  const reveal = (u,k,zh,en) => u.reveal(k,[zh,en],['收起 · '+zh,'Hide · '+en]);
  const screen = G.frame(0,0,1);
  const label = (x,y,s,color=C.ink,size=22) => G.label(screen,[x,-y],s,color,size);
  const caption = (u,s) => u.math(root.MathRenderer.escape(s));
  const slider = (u,k,title,s,lo,hi) => u.range(k,title,s[k],lo,hi);
  function handle(x,y,key,step,name) {
    return G.mark(screen,[x,-y],key,C.orange,name).replace('data-step="1"','data-step="'+step+'"');
  }
  const identity = {
    title:text('代入與比較係數','Substitute and compare coefficients'),
    initial:()=>({x:0,m:4,b:3,pins:[]}),
    act(s,k,v) {
      if (k==='pin') return {...s,pins:[...new Set([...s.pins,s.x])].slice(-5)};
      if (['x','m','b'].includes(k)) return {...s,[k]:limit(v,k==='x'?-5:-9,k==='x'?5:9)};
    },
    move(s,k,[x]) {return this.act(s,'x',(x-320)/48);},
    render(s,u) {
      const rhs=linear(s.m,s.b), val=x=>[6*x+3,s.m*x+s.b];
      const point=(x)=>320+48*x;
      let body=label(170,56,'3(2x + 1)',C.teal,32)+label(470,56,rhs,C.blue,32);
      const [left,right]=val(s.x);
      body+=label(170,105,number(left),C.teal,30)+label(470,105,number(right),C.blue,30)+
        G.line(screen,[80,-180],[560,-180]);
      for(let x=-5;x<=5;x++)body+=G.line(screen,[point(x),-175],[point(x),-185])+label(point(x),207,number(x),C.ink,16);
      body+=handle(point(s.x),180,'x',48,u.t('拖動代入值','Drag the substitution value'));
      const table=s.pins.length?'<table><thead><tr><th>x</th><th>3(2x + 1)</th><th>'+rhs+'</th></tr></thead><tbody>'+
        s.pins.map(x=>'<tr><td>'+number(x)+'</td>'+val(x).map(v=>'<td>'+number(v)+'</td>').join('')+'</tr>').join('')+'</tbody></table>':'';
      const proof=s.m===6 && s.b===3?['各同類項的係數相同，對所有 x 成立。','Matching coefficients establish equality for every x.']:
        s.m!==6?['x 項的係數分別是 6 和 '+number(s.m)+'，兩式並非恆等。','The x-coefficients are 6 and '+number(s.m)+', so this is not an identity.']:
        ['常數項不同，兩式並非恆等。','Their constant terms differ, so this is not an identity.'];
      return G.workspace(u.svg(body,this.title,640,240,'group'),description(u,'兩式在這一點相等，就足以判斷恆等嗎？','Would equality at this point establish an identity?')+
        slider(u,'x',text('代入值 x','Substitution x'),s,-5,5)+u.button('pin',text('記下這個代入值','Pin this value'))+table+
        slider(u,'m',text('右式 x 項係數','Right x-coefficient'),s,-9,9)+slider(u,'b',text('右式常數項','Right constant'),s,-9,9)+
        reveal(u,'proof','比較係數','Compare coefficients')+(u.visible('proof')?caption(u,'3(2x + 1) ≡ 6x + 3')+description(u,...proof):''));
    }
  };
  const square = {
    title:text('分割正方形','Dissect the square'),
    initial:()=>({a:5,b:2,minus:false,chosen:-1,right:false,bottom:false,restore:false}),
    act(s,k,v){
      if(k==='right'||k==='bottom')return {...s,[k]:!s[k],restore:false};
      if(k==='restore' && s.right && s.bottom)return {...s,restore:!s.restore};
      if(k==='sign')return {...s,minus:v==='minus',right:false,bottom:false,restore:false,b:v==='minus'?Math.min(s.a,s.b):s.b,chosen:-1};
      if(k==='a'){const a=limit(v,1,12);return {...s,a,b:s.minus?Math.min(a,s.b):s.b};}
      if(k==='b')return {...s,b:limit(v,0,s.minus?s.a:12)};
      if(k==='tile')return {...s,chosen:Number(v)};
    },
    move(s,k,[x]){
      const total=s.minus?s.a:s.a+s.b,part=limit((x-170)/260*total,s.minus?0:Math.max(1,total-12),s.minus?total:Math.min(12,total));
      return {...s,a:s.minus?total:part,b:total-part,chosen:-1};
    },
    render(s,u) {
      const {a,b,minus}=s,total=minus?a:a+b,part=minus?a-b:a,f=260*part/total,g=260-f;
      const words=minus?['(a − b)²','b(a − b)','b(a − b)','b²']:['a²','ab','ab','b²'];
      const rects=[[0,0,f,f],[f,0,g,f],[0,f,f,g],[f,f,g,g]],paint=['#bfdfdd','#cee0f5','#cee0f5','#f8d4ae'];
      if(minus){
        if(s.right)paint[1]='#fbede4';
        if(s.bottom)paint[2]='#fbede4';
        if(s.right||s.bottom)paint[3]=s.right&&s.bottom&&!s.restore?'#efabb1':'#fbede4';
      }
      const stripControls=minus?controls(u.button('right',['扣右帶','Subtract right strip'],undefined,s.right),
        u.button('bottom',['扣下帶','Subtract bottom strip'],undefined,s.bottom),
        s.right&&s.bottom?u.button('restore',['補回重疊的一份','Restore overlap once'],undefined,s.restore):'')+
        ((s.right||s.bottom)?caption(u,a+'²'+(s.right?' − '+a+' × '+b:'')+(s.bottom?' − '+a+' × '+b:'')+(s.restore?' + '+b+'²':'')+
          ' = '+number(a*a-(Number(s.right)+Number(s.bottom))*a*b+Number(s.restore)*b*b)):''):'';
      const vals=[part*part,part*b,part*b,b*b];
      let body=rects.map(([x,y,w,h],i)=>w && h?'<g data-lab-action="tile" data-value="'+i+'" style="cursor:pointer"><rect x="'+(170+x)+'" y="'+(48+y)+'" width="'+w+'" height="'+h+'" fill="'+paint[i]+'" stroke="'+(s.chosen===i?C.orange:C.ink)+'" stroke-width="'+(s.chosen===i?4:1.5)+'"/>'+
        (u.visible('pieces') && Math.min(w,h)>28?label(170+x+w/2,48+y+h/2,words[i],C.ink,Math.min(w,h)>64?21:13):'')+'</g>':'').join('');
      body+=label(300,20,minus?'a = '+a:'a + b = '+total)+handle(170+f,48,'split',260/total,u.t('移動分割線','Move the cut'));
      const mode=controls(u.button('sign',['和的平方','Square of a sum'],'plus',!minus),u.button('sign',['差的平方','Square of a difference'],'minus',minus));
      const chosen=rects[s.chosen];
      const tiles=controls(...words.map((word,i)=>u.button('tile',[['左上','右上','左下','右下'][i],['Upper left','Upper right','Lower left','Lower right'][i]],i,s.chosen===i)));
      return G.workspace(u.svg(body,this.title,640,342,'group'),mode+
        description(u,minus?'從整個正方形移去右邊和下邊兩條闊 b 的帶。哪部分被扣了兩次？':'拖動分界以保持總邊長。哪兩塊的面積總是相等？',
          minus?'Remove a strip of width b at the right and the bottom. Which region is removed twice?':'Drag the cut while holding the total side fixed. Which two pieces always have equal areas?')+
        slider(u,'a',['長度 a','Length a'],s,1,12)+slider(u,'b',['長度 b','Length b'],s,0,minus?a:12)+stripControls+tiles+
        (chosen?caption(u,words[s.chosen]+' = '+vals[s.chosen]):'')+reveal(u,'pieces','標示各區域','Label regions')+
        reveal(u,'formula','揭示恆等式','Reveal identity')+(u.visible('formula')?(minus?caption(u,'a² − ab − ab + b² ≡ (a − b)²'):caption(u,'a² + ab + ab + b² ≡ (a + b)²'))+
        caption(u,(minus?'(a − b)² ≡ a² − 2ab + b²':'(a + b)² ≡ a² + 2ab + b²')):''));
    }
  };
  function squareDifference(a,b,t){
    const height=a-b,origin=[height/2,a-b/2],target=[a+b/2,height/2];
    const centre=G.lerp(origin,target,t);
    const original=[[0,height],[height,height],[height,a],[0,a]];
    const moving=t===1?original.map(([x,y])=>[2*a-y,x]):original.map(p=>G.add(centre,G.rotate(G.sub(p,origin),90*t)));
    return {original,moving,origin,target,centre,bottom:[[0,0],[a,0],[a,height],[0,height]]};
  }
  function differenceView(a,b){
    const scale=Math.min(510/(a+b+1),233/(a+1));
    return G.frame(320-(a+b)*scale/2,159+a*scale/2,scale);
  }
  function differenceLab(s,u){
    const {a,b,run,cut}=s,d=a-b,legal=b>0&&d>0,v=differenceView(a,b);
    const model=squareDifference(a,b,run/100),outer=[[0,0],[a,0],[a,a],[0,a]];
    const outline=[[0,0],[a,0],[a,d],[d,d],[d,a],[0,a]];
    let body=run<100?G.poly(v,outer,C.thin,C.paper,0):'';
    if(b>0&&run<100)body+=G.poly(v,[[d,d],[a,d],[a,a],[d,a]],C.muted,C.grid,.25);
    if(!cut||!legal){
      if(d>0)body+=G.poly(v,b===0?outer:outline,C.ink,C.teal,.17);
      if(legal)body+='<g data-lab-action="cut-strip" style="cursor:pointer">'+G.poly(v,model.original,'transparent','transparent',0)+'</g>';
    }else{
      const final=squareDifference(a,b,1).moving;
      body+=G.poly(v,model.bottom,C.teal,C.teal,.19);
      if(run<100)for(let j=0;j<4;j++)body+=G.line(v,final[j],final[(j+1)%4],C.muted,1.5,'4 4');
      const [x,y]=v.point(model.centre);
      body+='<g data-lab-point="strip" data-x="'+x+'" data-y="'+y+'" data-step="12" tabindex="0" role="button" aria-label="'+
        u.t('移動切片','Move the strip')+'" style="cursor:grab;touch-action:none">'+
        G.poly(v,model.moving,C.orange,C.orange,run>0&&run<100?.17:.28)+G.point(v,model.centre,C.orange,7)+'</g>';
    }
    body+=G.label(v,[a/2,0],'a = '+a,C.ink,18,[0,19]);
    if(b>0&&run<100)body+=G.label(v,[a-b/2,a],'b = '+b,C.muted,17,[0,-12]);
    if(run<100)body+=G.mark(v,[d,d],'notch',C.purple,u.t('調整移去的正方形','Resize the removed square')).replace(/data-step="[^"]+"/,'data-step="'+v.scale+'"');
    const assembled=legal&&run===100;
    const tools=description(u,'怎樣把剩餘部分拼成長方形？多出的一段長來自哪裏？','How can the remainder form one rectangle? Where does its extra length come from?')+
      u.range('a',['外方形邊長 a','Outer side a'],a,1,45)+u.range('b',['移去的邊長 b','Removed side b'],b,0,a)+
      (legal?controls(u.button('cut-strip',['切開上方長條','Cut the upper strip']),cut?u.button('place-strip',run===100?['移回原位','Return strip']:['轉動並拼合','Turn and place']):'')+
        (cut?u.range('run',['轉移進度（%）','Transport (%)'],run,0,100):''):description(u,b===0?'沒有移去任何部分，原正方形完整。':'兩個正方形重合，剩餘面積為零。',
          b===0?'No part is removed. The whole square remains.':'The two squares coincide. No area remains.'))+
      controls(u.button('difference-transfer',['試 41² − 39²','Try 41² − 39²']))+
      (assembled?reveal(u,'net-length','標記拼成的長','Mark assembled length')+reveal(u,'net-area','顯示闊及面積','Show width and area'):'');
    if(assembled&&u.visible('net-length'))body+=G.label(v,[(a+b)/2,d],'a + b = '+(a+b),C.ink,17,[0,-13]);
    if(assembled&&u.visible('net-area'))body+=G.label(v,[a+b,d/2],'a − b = '+d,C.ink,16,[0,19]);
    const explanation=assembled&&u.visible('net-area')?caption(u,a+'² − '+b+'² = ('+a+' + '+b+')('+a+' − '+b+') = '+(a*a-b*b))+
      description(u,'圖中 a 和 b 是長度。可用有號乘積表檢驗其他代數值。','Here a and b are lengths. Use the signed product table to test other algebraic values.'):'';
    return G.workspace(u.svg(body,['平方差的剪拼','Difference of squares dissection'],640,320,'group'),tools+explanation);
  }
  const conjugates = {
    title:['配對混合項','Pair the mixed terms'],
    initial:()=>({sign:-1,swap:false,mult:1,tiles:[],view:'array',a:7,b:2,run:0,cut:false}),
    fromDragStart:true,
    move(s,key,xy){
      const view=differenceView(s.a,s.b),world=view.world(xy),model=squareDifference(s.a,s.b,s.run/100);
      if(key==='notch')return this.act(s,'b',s.a-(world[0]+world[1])/2);
      if(key==='strip'&&s.b>0&&s.a>s.b){
        const path=G.sub(model.target,model.origin);
        const t=G.dot(G.sub(world,model.origin),path)/G.dot(path,path);
        return {...s,run:t>.98?100:t<.02?0:limit(t*100,0,100)};
      }
    },
    act(s,k,v){
      if(k==='view')return {...s,view:v};
      if(k==='a'||k==='b'){
        const a=k==='a'?limit(v,1,45):s.a,b=k==='b'?limit(v,0,a):Math.min(s.b,a);
        return {...s,a,b,cut:s.cut&&b>0&&b<a,run:b>0&&b<a?s.run:0};
      }
      if(k==='difference-transfer')return {...s,a:41,b:39,run:0,cut:false};
      if(k==='cut-strip')return {...s,cut:true};
      if(k==='place-strip')return {...s,run:s.run===100?0:100};
      if(k==='run')return {...s,run:limit(v,0,100)};
      if(k==='flip')return {...s,sign:-s.sign,tiles:[]};
      if(k==='swap')return {...s,swap:!s.swap,tiles:[]};
      if(k==='mult')return {...s,mult:limit(v,1,4),tiles:[]};
      if(k==='tile'){const i=Number(v);return {...s,tiles:s.tiles.includes(i)?s.tiles.filter(t=>t!==i):[...s.tiles,i].slice(-2)};}
    },
    render(s,u) {
      const modes=controls(u.button('view',['有號乘積表','Signed product table'],'array',s.view==='array'),
        u.button('view',['剪拼平方差','Dissect the square difference'],'dissection',s.view==='dissection'));
      if(s.view==='dissection')return modes+differenceLab(s,u);
      const second=s.mult*s.sign,h=s.swap?second:1,v=s.swap?1:second;
      const terms=['a²',term(h,'ab'),term(v,'ab'),term(h*v,'b²')],f=k=>'('+linear(1,k).replace('x','a').replace(/([1-4])$/,(_,n)=>n==='1'?'b':n+'b')+')';
      const labels=['a',term(h,'b'),'a',term(v,'b')];
      let body=label(320,34,f(h)+f(v),C.ink,30);
      labels.forEach((l,i)=>body+=label([268,436,134,134][i],[78,78,135,216][i],l));
      for(let i=0;i<4;i++){
        const x=184+i%2*168,y=98+Math.floor(i/2)*80;
        body+='<g data-lab-action="tile" data-value="'+i+'" style="cursor:pointer"><rect x="'+x+'" y="'+y+'" width="166" height="78" rx="4" fill="'+(s.tiles.includes(i)?'#f8dbac':'#e9f0f5')+'" stroke="'+C.ink+'"/>'+label(x+83,y+40,u.visible('terms')||s.tiles.includes(i)?terms[i]:'?',C.ink,24)+'</g>';
      }
      const mixed=s.tiles.includes(1)&&s.tiles.includes(2);
      const result=s.tiles.length===2?description(u,...(mixed && h===-v?['兩項互為相反數，相加為零。','These opposite mixed terms sum to zero.']:
        mixed?['兩個混合項的係數之和是 '+number(h+v)+'，仍有混合項。','Their coefficients sum to '+number(h+v)+', leaving a mixed term.']:
        ['請比較兩個 ab 項。不同變數次方的項不能合併。','Compare the two ab terms. Unlike powers cannot be combined.'])):'';
      const signed=(n,m)=>n?(n>0?' + ':' − ')+term(Math.abs(n),m):'';
      return modes+G.workspace(u.svg(body,this.title,640,278,'group'),description(u,'選兩格檢驗能否抵消，再改其中一個因式的符號或大小。','Pick two cells to test cancellation, then change the sign or magnitude of one factor.')+
        controls(u.button('flip',['變換符號','Flip sign']),u.button('swap',['交換因式','Swap factors']))+
        slider(u,'mult',s.swap?['左因式中 b 的係數絕對值','Magnitude of b in the left factor']:['右因式中 b 的係數絕對值','Magnitude of b in the right factor'],s,1,4)+
        controls(...[0,1,2,3].map(i=>u.button('tile',[['左上','右上','左下','右下'][i],['Upper left','Upper right','Lower left','Lower right'][i]],i,s.tiles.includes(i))))+
        result+reveal(u,'terms','揭示四個乘積','Reveal four products')+reveal(u,'sum','合併同類項','Collect like terms')+
        (u.visible('sum')?caption(u,f(h)+f(v)+' ≡ a²'+signed(h+v,'ab')+signed(h*v,'b²')):''));
    }
  };
  function question(section,random,level) {
    const int=(a,b)=>G.integer(random,a,b);
    const a=int(2,8)*(random()<.5?-1:1), b=int(1,7)*(random()<.5?-1:1), c=int(2,5);
    let expr,prompt,answer,hint,solution;
    if(section===0) {
      if(level===0) {
        const shift=int(0,1),m=c*a+shift,x=int(-3,3);
        expr='L = '+c+'('+linear(a,b)+')     R = '+linear(m,c*b);
        prompt=['代入 x = '+number(x)+'，計算左式減右式。','At x = '+number(x)+', find the left expression minus the right expression.'];
        answer=(-shift*x)||0; hint=['兩式要代入同一數值。','Use the same substitution in both expressions.'];
        solution=number(c*(a*x+b))+' − ('+number(m*x+c*b)+') = '+number(answer);
      }else if(level===1){
        expr=c+'('+linear(a,b)+') ≡ kx'+rest(c*b);
        answer=c*a;prompt=['求 k。','Find k.'];hint=['展開後比較 x 的係數，包括正負號。','Distribute and compare the signed coefficients of x.'];
        solution='k = '+c+' × ('+number(a)+') = '+number(answer);
      }else{
        expr='('+linear(a,b)+')('+linear(1,c)+') ≡ '+term(a,'x²')+' + kx'+rest(b*c);
        answer=a*c+b;prompt=['求 k。','Find k.'];hint=['有兩個乘積含有一次項 x。','Two products contribute to the linear coefficient.'];
        solution='k = ('+number(a)+') × '+c+rest(b)+' = '+number(answer);
      }
    }else if(section===1){
      if(level===0){
        expr='('+linear(1,b)+')²'; answer=b*b;prompt=['展開後求常數項。','Find the constant term after expansion.'];
        hint=['將常數項乘以自己。','Multiply the constant term by itself.'];solution='('+number(b)+')² = '+answer;
      }else{
        const k=level===2?c:1;
        expr=(k===1?'':k)+'('+term(a,'x')+(b<0?' − ':' + ')+term(Math.abs(b),'y')+')²';
        answer=k*2*a*b;prompt=['求展開後 xy 項的係數。','Find the coefficient of xy after expansion.'];
        hint=['兩個混合乘積相等；保留符號及括號外的因數。','Both mixed products contribute. Keep their signs and the outside factor.'];
        solution=number(k)+' × 2 × ('+number(a)+') × ('+number(b)+') = '+number(answer);
      }
    }else{
      const k=Math.abs(a), d=Math.abs(b),reverse=level===2 && random()<.5;
      const signedD=level===2&&!reverse?d+1:d;
      expr='('+linear(k,d)+')('+(reverse?d+' − '+term(k,'x'):linear(k,-signedD))+')';
      if(level===0){answer=-d*d;prompt=['求展開後的常數項。','Find the constant term.'];solution=d+' × (−'+d+') = '+number(answer);}
      else if(level===1||reverse){answer=(reverse?-1:1)*k*k;prompt=['求展開後 x² 的係數。','Find the coefficient of x².'];solution=k+' × ('+number(reverse?-k:k)+') = '+number(answer);}
      else{answer=k*(d-signedD);prompt=['求展開後 x 的係數。','Find the coefficient of x.'];solution=k+' × ('+number(-signedD)+') + '+k+' × '+d+' = '+number(answer);}
      hint=['依題目所求選擇相應的有號乘積，再合併同類項。','Track the signed products yielding the requested power, then collect them.'];
    }
    return {prompt,answer,hint,solution:[solution,solution],figure:u=>caption(u,expr),grade:v=>G.gradeNumber(v,answer),data:{a,b,c,level,section,expr}};
  }
  const sections=[
    ['3.1-meaning-of-identities',['恆等式的意義','Meaning of Identities'],identity],
    ['3.2-perfect-squares',['完全平方恆等式','Identities of Perfect Squares'],square],
    ['3.3-difference-of-two-squares',['平方差恆等式','Difference of Two Squares'],conjugates]
  ].map(([path,title,model],i)=>({path,title,modules:[model],generate:(random,level)=>question(i,random,level)}));
  const chapter={sections,models:{squareDifference}};
  root.FormLabs ||= {};root.FormLabs.s2 ||= {};root.FormLabs.s2[3]=chapter;
  if(typeof module!=='undefined'&&module.exports)module.exports=chapter;
})(globalThis);
