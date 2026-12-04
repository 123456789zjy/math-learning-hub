(function(root){
  'use strict';
  const T=root.S4LineTools,{G,C,U,q,b,add,sub,mul,div,neg,eq,str,val,pair,parsePair,through,affineValue,onLine,equationOK,expression,standard,slope,fmt,note,form,ev,field,sel,rev,row,rnd,pick,frame,draw,snap,zoom,small,section}=T;
  const vec=(a,b)=>a.map((x,i)=>sub(b[i],x)),plus=(p,d,t=1)=>p.map((v,i)=>add(v,mul(d[i],t))),serial=p=>p.map(str);
  function projection(p,a,d){const sq=add(mul(d[0],d[0]),mul(d[1],d[1]));if(!sq[0])return q(0);return div(add(mul(sub(p[0],a[0]),d[0]),mul(sub(p[1],a[1]),d[1])),sq);}
  const start=direction=>({A:['-2','1'],B:direction?['1','3']:['4','5'],P:['1','4'],pick:'P',locked:false,t:'0',zoom:'1',pin:null,msg:'',exception:'regular',claim:'',direction});
  const poses={original:b('原例','Original'),vertical:b('垂直線','Vertical line'),horizontal:b('水平線','Horizontal line'),coincident:b('重合的條件','Coincident conditions')};
  function setPoint(s,k,raw){const p=Array.isArray(raw)?raw.map(q):parsePair(raw);
    if(!p||!p.every(small))return {...s,msg:'input'};const next={...s,[k]:serial(p),msg:''},d=vec(next.A,next.B);
    if(s.direction&&k==='A')next.B=serial(plus(p,vec(s.A,s.B)));
    if(!s.locked)return next;
    const dir=vec(next.A,next.B);if(!through(next.A,next.B))return {...next,locked:false};
    if(k==='P')next.t=str(projection(p,next.A,dir));next.P=serial(plus(next.A,dir,next.t));return next;
  }
  function action(s,k,v){
    if(k==='zoom'||k==='pick'||k==='claim'||k==='exception')return {...s,[k]:v,msg:''};
    if(k==='pose'){const next={...s,msg:'',locked:false,exception:'regular',A:['-2','1'],B:({original:['4','5'],vertical:['-2','5'],horizontal:['4','1'],coincident:['-2','1']})[v],P:['1','4']};return next;}
    if(k==='pair')return setPoint(s,s.pick,v);
    if(k==='direction'){const d=parsePair(v);return d&&d.every(small)?setPoint(s,'B',plus(s.A,d)):{...s,msg:'input'};}
    if(k==='swap')return {...s,A:s.B,B:s.A,t:str(sub(1,s.t)),msg:''};
    if(k==='pin'){const l=through(s.A,s.B);return s.pin?{...s,pin:null}:l?{...s,pin:l.map(str),msg:''}:{...s,msg:'insufficient'};}
    if(k==='lock'){if(s.locked)return {...s,locked:false};if(!through(s.A,s.B))return {...s,msg:'insufficient'};return setPoint({...s,locked:true},'P',s.P);}
    if(k==='test')return {...s,msg:'check'};return s;
  }
  const pts=s=>[['A',s.A,C.teal],['B',s.B,C.blue],['P',s.P,C.orange]].map(([k,p,c])=>({name:s.direction&&k==='B'?'D':k,p,color:c,drag:k}));
  function pointSlope(l,a){const m=slope(l);if(!m)return 'x = '+str(a[0]);return 'y − ('+str(a[1])+') = ('+str(m)+')(x − ('+str(a[0])+'))';}
  function moduleFor(dir){return {title:dir?b('由錨點和方向構造直線','Build a line from one anchor and a direction'):b('兩個定點與待測點','Two defining points and a test point'),initial:()=>start(dir),act:action,fromDragStart:true,
    move(s,k,p){return ['A','B','P'].includes(k)?setPoint(s,k,snap(frame(+s.zoom),p)):s;},
    render(s,u){const l=through(s.A,s.B),v=frame(+s.zoom),d=vec(s.A,s.B),regular=s.exception==='regular',model=regular&&l,mark=pts(s),items=[];
      if(s.pin)items.push({l:s.pin,c:C.purple,dash:'6 5'});if(model)items.push({l:model,c:C.blue});let extra='';
      if(dir&&model)extra+=G.arrow(v,s.A.map(val),s.B.map(val),C.teal,2.8);
      if(u.visible('step')&&regular){const [a,dest]=[s.A,s.B].map(p=>p.map(val));extra+=G.line(v,a,[dest[0],a[1]],C.orange,2,'4 4')+G.line(v,[dest[0],a[1]],dest,C.orange,2,'4 4');}
      const fig=draw(u,v,items,regular?mark:[mark[2]],b('等比例坐標平面','Equal-scale coordinate plane'),extra)+(s.pin?note(u,'紫色虛線：早前固定的直線。','Dashed purple line: pinned reference.'):'')+(regular?'':u.math(fmt(s.exception==='all'?'0x + 0y = 0':'0x + 0y = 1')));
      let ctl=note(u,dir?'固定錨點後，拖動 D 改變方向。哪些 P 仍符合這條直線的關係？':'P 放在哪裏才能延續 A、B 的關係？先移動 P 並預測。',dir?'Keep the anchor fixed and move D to turn the direction. Which positions of P satisfy the relation?':'Where can P be if the relation between A and B continues? Move P and predict.');
      ctl+=sel(u,'exception',b('條件','Conditions'),s.exception,[['regular',b('用點構造','Construct using points')],['all','0x + 0y = 0'],['empty','0x + 0y = 1']]);
      if(regular){ctl+=row(...Object.entries(poses).map(([id,title])=>u.button('pose',title,id)))+sel(u,'pick',b('精確輸入的標記','Marker to edit'),s.pick,['A','B','P'].map(k=>[k,dir&&k==='B'?'D':k]));
        ctl+=field('pair',u.t('有序坐標','Ordered coordinates'),pair(s[s.pick]));if(dir)ctl+=field('direction',u.t('方向 (水平改變, 垂直改變)','Direction (run, rise)'),pair(d));
        ctl+=row(u.button('lock',s.locked?b('解除 P 的直線限制','Unlock P'):b('把 P 投影並鎖在直線上','Project and lock P on the line')),u.button('pin',s.pin?b('解除固定直線','Clear pinned line'):b('固定此直線','Pin this line')),u.button('swap',b('對調兩個定點','Reverse the defining points')));}
      ctl+=zoom(s,u)+sel(u,'claim',b('預測 P 是否符合關係','Predict membership of P'),s.claim,[['',b('選擇','Choose')],['yes',b('符合','Satisfies')],['no',b('不符合','Fails')],['unknown',b('資料不足','Underdetermined')]])+u.button('test',b('核對預測','Test prediction'));
      const atAnchor=s.P.every((v,i)=>eq(v,s.A[i]));
      const allow=!regular?s.exception==='all'?'yes':'no':model?onLine(model,s.P)?'yes':'no':atAnchor?'yes':'unknown';
      if(s.msg==='check'&&regular&&!model&&atAnchor)ctl+=ev(u,'check',s.claim==='yes'?'正確。每條可選的直線都經過這個定點。':'P 就是已知定點，每條可選的直線都經過它。',s.claim==='yes'?'Correct. Every possible line passes through this anchor.':'P is the given anchor. Every possible line contains it.');
      else if(s.msg==='check')ctl+=ev(u,'check',s.claim===allow?'預測正確。':'檢查 P 代入後的值；重合條件不能決定唯一直線。',s.claim===allow?'Prediction verified.':'Check substitution at P. Coincident conditions cannot determine a unique line.');
      if(s.msg==='input')ctl+=note(u,'請輸入一對絕對值不超過 10000 的有理數。','Enter a pair of rational coordinates with magnitude at most 10000.');
      if(regular&&!l)ctl+=ev(u,'degenerate','兩個定點重合；通過該點的直線有無限多條。','The two defining points coincide. Infinitely many lines pass through that point.');
      let out=row(...[['step','有號水平、垂直改變','Signed run and rise'],['m','斜率','Slope'],['point','點斜式','Point–slope form'],['general','一般式','General form'],['member','代入待測點','Substitute the test point']].map(a=>rev(u,...a)));
      if(regular&&u.visible('step'))out+=form(u,'step','Δx = '+str(d[0])+'　 Δy = '+str(d[1]));
      if(model){if(u.visible('m'))out+=slope(l)?form(u,'m','m = '+str(slope(l))):ev(u,'m','垂直直線的斜率無定義。','The vertical line has undefined slope.');
        if(u.visible('point'))out+=form(u,'point',pointSlope(l,s.A));if(u.visible('general'))out+=form(u,'general',standard(l));
        if(u.visible('member')){out+=form(u,'member','('+str(l[0])+') × ('+str(s.P[0])+') + ('+str(l[1])+') × ('+str(s.P[1])+') + ('+str(l[2])+') = '+str(affineValue(l,s.P)));
          const dp=vec(s.A,s.P);out+=eq(dp[0],0)&&eq(dp[1],0)?ev(u,'ap','P 與 A 重合；P 滿足直線方程，但兩點間沒有唯一斜率。','P equals the anchor. It satisfies the equation; the two coincident points give no slope.'):dp[0][0]?form(u,'ap','m(AP) = '+str(div(dp[1],dp[0]))):ev(u,'ap','AP 垂直，斜率無定義。','AP is vertical and has undefined slope.');}}
      else if(!regular&&(u.visible('member')||u.visible('general')))out+=ev(u,'exception',s.exception==='all'?'原式對平面上每點都成立。':'沒有點符合原式。',s.exception==='all'?'Every point in the plane satisfies this equality.':'No point satisfies this equality.');
      return G.workspace(fig,ctl)+out;
    }};}
  const banks=[['pair-member','axis-member'],['two-points','direction'],['parameter','coefficient']];
  const yn=[['yes',b('是','Yes')],['no',b('否','No')]];
  function practice(r,l,family=pick(r,banks[l]),first=false){
    const p={family},a=first?[-2,1]:[rnd(r,-4,3),rnd(r,-3,3)];let dx=first?3:rnd(r,1,4),dy=first?2:pick(r,[-3,-2,-1,1,2,3]);
    if(family==='axis-member'){if(first||r()<.5)dx=0;else dy=0;}if(family==='direction'&&!first&&r()<.18)dx=0;
    const z=first?1:pick(r,[-2,-1,1,2]),B=[a[0]+dx*z,a[1]+dy*z],t=through(a,B),m=slope(t),P=plus(a,[dx,dy],first?2:pick(r,[-1,1,2])),hit=first||r()<.5;
    if(!hit)P[dy?0:1]=add(P[dy?0:1],1);const ans=onLine(t,P)?'yes':'no';
    const drawPoints=l<2?[{p:a,name:'A'},{p:B,name:family==='direction'?'D':'B'},...(l===0?[{p:P,name:'P',color:C.orange}]:[])]:[];
    if(l<2)p.figure=u=>draw(u,Gfit(drawPoints),[],drawPoints,b('題給的點與等比例方格','Given points on an equal-scale grid'));
    if(l===0||l===1){const dir=family==='direction',given=dir?'A'+pair(a)+', '+(m?'m = '+str(m):'Δx = 0, Δy ≠ 0'):'A'+pair(a)+', B'+pair(B);
      p.prompt=b(given+'。寫出這條直線的一個方程，再判斷 P'+pair(P)+' 是否在直線上。',given+'. Give an equation of the line, then decide whether P'+pair(P)+' lies on it.');
      p.fields=[b('直線方程','Equation of the line'),b('P 在直線上？','Does P lie on it?')];p.fieldChoices={1:yn};p.answer=[standard(t),ans];p.grade=x=>Array.isArray(x)&&equationOK(x[0],t)&&x[1]===ans;
      p.diagnose=x=>{const h=T.parseLine(x?.[0]);if(h&&T.equivalent(h,[t[1],t[0],t[2]]))return b('x 與 y 的角色調換了；先代入已知點。','The roles of x and y have been exchanged. Substitute the given point.');if(h&&m&&slope(h)){if(!eq(m,0)&&eq(slope(h),div(1,m))&&!eq(m,slope(h)))return b('斜率應為垂直改變除以水平改變。','Slope is rise divided by run.');if(eq(slope(h),neg(m))&&!eq(slope(h),m))return b('水平與垂直改變必須依同一端點次序。','Use the same endpoint order for both signed changes.');}return p.hint;};
      p.solution=b('由水平、垂直改變 '+(dx*z)+'、'+(dy*z)+' 得 '+standard(t)+'。P 代入左方得 '+str(affineValue(t,P))+'。','The run and rise '+(dx*z)+', '+(dy*z)+' give '+standard(t)+'. P gives '+str(affineValue(t,P))+' on the left.');
    }else if(family==='parameter'){
      const aa=first?2:pick(r,[-3,-2,1,2,3]),bb=first?-3:pick(r,[-2,-1,1,3]),mode=first?0:rnd(r,0,2),xk=mode?bb:1,yk=mode?-aa:first?1:rnd(r,-3,3),off=first?1:rnd(r,-5,5),c=first?7:mode===1?-bb*off:mode===2?-bb*off+1:rnd(r,-7,7);
      const coeff=aa*xk+bb*yk,constant=bb*off+c,xexpr=expression([xk],['k']),yexpr=expression([yk,off],['k','']),eqn=standard([aa,bb,c]),test=first?4:rnd(r,-4,4),res=coeff*test+constant;
      const expected=coeff?str(div(-constant,coeff)):constant?'none':'all';p.prompt=b(eqn+'。P = ('+xexpr+', '+yexpr+')。求使 P 在直線上的全部 k（全體填 all，沒有填 none）。再求 k = '+test+' 時原左方的值。',eqn+'. P = ('+xexpr+', '+yexpr+'). Find all k for membership (enter all or none when appropriate). Also evaluate the original left side at k = '+test+'.');
      p.fields=[b('k 的解','Solution for k'),b('指定測試的左方值','Left side at the test value')];p.answer=[expected,res];p.grade=x=>Array.isArray(x)&&(coeff?eq(x[0],expected):String(x[0]).trim().toLowerCase()===expected)&&eq(x[1],res);
      p.solution=b('代入得 '+expression([coeff,constant],['k',''])+' = 0，k 的解為 '+expected+'。測試值得 '+res+'。','Substitution gives '+expression([coeff,constant],['k',''])+' = 0. The solution is '+expected+'. The test gives '+res+'.');
    }else{const x=first?-2:pick(r,[-4,-3,-2,-1,1,2,3]),y=first?3:rnd(r,-5,5),k=first?4:rnd(r,-6,6),B=first?5:pick(r,[-4,-2,1,2,3]),rhs=k*x+B*y;
      const e='kx'+(B<0?' − ':' + ')+(Math.abs(B)===1?'':Math.abs(B))+'y = '+rhs;p.prompt=b(e+' 經過 P'+pair([x,y])+'。求 k，再填入該點時原等號左右方的值。',e+' passes through P'+pair([x,y])+'. Find k and give the original left and right side values at P.');
      p.fields=[['k','k'],b('左方','Left'),b('右方','Right')];p.answer=[k,rhs,rhs];p.grade=x=>Array.isArray(x)&&p.answer.every((n,i)=>eq(x[i],n));
      p.solution=b('代入 P 得 ('+x+')k + ('+B*y+') = '+rhs+'，所以 k = '+k+'；兩邊同為 '+rhs+'。','Substitution gives ('+x+')k + ('+B*y+') = '+rhs+', so k = '+k+'. Both sides equal '+rhs+'.');
    }
    p.hint=b('使用相同次序計算有號方向，並將指定的整個坐標對代回原方程。','Use one consistent order for signed direction changes and substitute both coordinates into the original equation.');p.diagnose||=()=>p.hint;return p;
  }
  function Gfit(items){return T.P.fit(items.map(t=>t.p.map(val)));}
  const one=section(1,'2.1-equations-of-lines',b('直線方程','Equations of straight lines'),[moduleFor(false),moduleFor(true)],banks,practice);
  (root.S4Lines||={})[1]=one;if(typeof module!=='undefined'&&module.exports)module.exports={one,action,start,setPoint,pointSlope,banks,practice};
})(globalThis);
