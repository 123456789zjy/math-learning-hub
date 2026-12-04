(function(root){
  'use strict';
  const T=root.S4LineTools,{G,C,b,rev,row,note}=T;
  const relations=['>','≥','<','≤','='];
  const compare=(d,op)=>({'=':Math.abs(d)<1e-8,'>':d>1e-8,'<':d< -1e-8,'≤':d<=1e-8,'≥':d>=-1e-8}[op]);
  const format=n=>String(Math.round(n*1000)/1000).replace('-','−');
  const f=(s,x)=>s.cubic?x*x*x-x:s.a*(x-s.h)**2+s.k;
  const g=(s,x)=>s.m*x+s.c;
  const diff=(s,x)=>f(s,x)-g(s,x);
  // Split a cubic at its stationary points; a repeated zero there gives no sign change.
  function roots(s){
    if(!s.cubic){
      const A=s.a,B=-2*A*s.h-s.m,C0=A*s.h*s.h+s.k-s.c,D=B*B-4*A*C0;
      if(D<0)return [];if(D===0)return [-B/(2*A)];
      return [(-B-Math.sqrt(D))/(2*A),(-B+Math.sqrt(D))/(2*A)].sort((x,y)=>x-y);
    }
    const turn=Math.sqrt(Math.max(0,(1+s.m)/3)),bound=2+Math.abs(s.m+1)+Math.abs(s.c);
    const split=[-bound,...(1+s.m>=0?[-turn,turn]:[]),bound],found=[];
    for(let i=0;i<split.length;i++){
      const x=split[i];if(Math.abs(diff(s,x))<1e-10)found.push(x);
      if(i===0||diff(s,split[i-1])*diff(s,x)>=0)continue;
      let lo=split[i-1],hi=x;
      for(let j=0;j<60;j++){const mid=(lo+hi)/2;if(diff(s,lo)*diff(s,mid)<=0)hi=mid;else lo=mid;}
      found.push((lo+hi)/2);
    }
    return found.sort((x,y)=>x-y).filter((x,i,a)=>!i||x-a[i-1]>1e-7);
  }
  function regions(s){
    const zeros=roots(s),edges=[-Infinity,...zeros,Infinity],cells=[];
    for(let i=0;i<edges.length-1;i++){
      const lo=edges[i],hi=edges[i+1],probe=!Number.isFinite(lo)?(Number.isFinite(hi)?hi-1:0):!Number.isFinite(hi)?lo+1:(lo+hi)/2;
      cells.push({lo,hi,lc:false,rc:false,ok:compare(diff(s,probe),s.op)});
      if(Number.isFinite(hi))cells.push({lo:hi,hi,lc:true,rc:true,ok:compare(0,s.op)});
    }
    const out=[];let prev=false;
    for(const cell of cells){if(cell.ok){if(prev){out.at(-1).hi=cell.hi;out.at(-1).rc=cell.rc;}else out.push({...cell});}prev=cell.ok;}
    return out;
  }
  const label=z=>z.map(i=>i.lo===i.hi?'{'+format(i.lo)+'}':(i.lc?'[':'(')+(Number.isFinite(i.lo)?format(i.lo):'−∞')+', '+(Number.isFinite(i.hi)?format(i.hi):'∞')+(i.rc?']':')')).join(' ∪ ')||'∅';
  const view=G.frame(220,138,21);
  function graph(s,u,second,answer){
    const ys=fun=>{const points=[];for(let i=-400;i<=400;i++){const x=i/40;points.push(view.point([x,fun(s,x)]).join(','));}return points.join(' ');};
    const y=f(s,s.x),z=g(s,s.x);
    let svg='<defs><clipPath id="inequality-grid"><rect x="10" y="10" width="420" height="255"/></clipPath></defs>'+
      G.grid(view,-10,10,-6,6)+'<g clip-path="url(#inequality-grid)"><polyline points="'+ys(f)+'" stroke="'+C.teal+'" fill="none" stroke-width="3"/>';
    if(second)svg+='<polyline points="'+ys(g)+'" stroke="'+C.blue+'" stroke-dasharray="6 3" fill="none" stroke-width="2.5"/>';
    if(answer||u.visible('measure'))svg+=G.line(view,[s.x,z],[s.x,y],C.orange,3)+G.point(view,[s.x,y],C.teal,4)+G.point(view,[s.x,z],C.blue,4);
    if(!answer){svg+=G.mark(view,[s.x,0],'probe',C.orange,'x',6);
      if(!s.cubic)svg+=G.mark(view,[s.h,s.k],'vertex',C.teal,'V',6);
      if(second)svg+=G.mark(view,[0,s.c],'line',C.blue,'L',6);}
    if(!answer&&u.visible('roots'))for(const x of roots(s))svg+=G.point(view,[x,g(s,x)],C.purple,5)+G.line(view,[x,g(s,x)],[x,0],C.purple,1,'4 3');
    svg+='</g>';
    if(!answer&&u.visible('set')){
      svg+='<line x1="10" x2="430" y1="285" y2="285" stroke="'+C.muted+'"/>';
      for(const r of regions(s)){
        const x1=Math.max(-10,r.lo),x2=Math.min(10,r.hi);if(x1>x2)continue;
        const x=n=>view.point([n,0])[0];
        svg+='<line x1="'+x(x1)+'" x2="'+x(x2)+'" y1="285" y2="285" stroke="'+C.purple+'" stroke-width="4"/>';
        for(const [n,closed] of [[r.lo,r.lc],[r.hi,r.rc]])if(Number.isFinite(n)&&Math.abs(n)<=10)svg+='<circle cx="'+x(n)+'" cy="285" r="4" stroke="'+C.purple+'" stroke-width="2" fill="'+(closed?C.purple:C.paper)+'"/>';
        for(const [n,tail] of [[x1,r.lo===-Infinity],[x2,r.hi===Infinity]])if(tail){const dx=n<0?6:-6;svg+='<path d="M '+(x(n)+dx)+' 281 l '+(-dx)+' 4 '+dx+' 4" stroke="'+C.purple+'" fill="none"/>';}
      }
    }
    return u.svg(svg,b('函數圖像及橫坐標','Function graphs and abscissas'),440,304,'group');
  }
  const start=second=>({a:1,h:0,k:second?0:-4,m:second?1:0,c:0,cubic:0,x:2,op:'>'});
  function board(second){return {title:second?b('沿垂直尺比較兩圖','Compare curves on a vertical ruler'):b('從曲線投影到數線','Project the curve onto the number line'),initial:()=>start(second),
    act:(s,k,v)=>k==='op'?{...s,op:v}:{...s,[k]:Number(v)},
    move(s,key,p){const [x,y]=view.world(p).map(v=>Math.round(v*2)/2),limit=(v,n)=>G.clamp(v,-n,n);
      if(key==='probe')return {...s,x:limit(x,9)};
      if(key==='vertex')return {...s,h:limit(x,4),k:limit(y,5)};
      if(key==='line')return {...s,c:limit(y,5)};return s;},
    render(s,u){
      const v=s.h<0?'(x + '+(-s.h)+')':'(x − '+s.h+')';
      let diagram=u.math(T.fmt('f(x) = '+(s.cubic?'x³ − x':T.expression([s.a,s.k],[v+'²','']))+(second?'　　 g(x) = '+T.expression([s.m,s.c],['x','']):'')))+graph(s,u,second,false);
      if(u.visible('measure'))diagram+=T.form(u,'measure','x = '+s.x+'　　 f(x) − '+(second?'g(x)':'0')+' = '+format(diff(s,s.x)));
      if(u.visible('roots'))diagram+=T.form(u,'roots','x ≈ '+(roots(s).map(format).join(', ')||'∅'));
      if(u.visible('set'))diagram+=T.ev(u,'set','解集（非整數端點顯示至小數點後最多三位）：'+label(regions(s)),'Solution (noninteger endpoints displayed to at most three decimals): '+label(regions(s)));
      let controls=note(u,'橙色探針取同一個 x。移動它，先猜哪些 x 符合所選關係。','The orange probe uses the same x on both graphs. Predict where the selected comparison holds.')+u.select('op',b('比較','Compare'),s.op,relations.map(op=>[op,'f(x) '+op+(second?' g(x)':' 0')]))+u.range('x',['x','x'],s.x,-9,9,.5);
      if(second)controls+=u.select('cubic',b('曲線','Curve'),s.cubic,[['0',b('拋物線','Parabola')],['1','x³ − x']])+u.range('m',b('直線斜率','Line slope'),s.m,-3,3,.5)+u.range('c',b('直線截距','Line intercept'),s.c,-5,5,.5);
      if(!s.cubic)controls+=row(u.select('a',b('開口係數','Curvature coefficient'),s.a,[-2,-1,1,2].map(a=>[String(a),String(a)])),u.range('h',b('頂點橫坐標','Vertex x'),s.h,-4,4,.5),u.range('k',b('頂點縱坐標','Vertex y'),s.k,-5,5,.5));
      return G.workspace(diagram,controls+row(rev(u,'measure','比較高度','Compare heights'),rev(u,'roots','投影交點','Project intersections'),rev(u,'set','顯示解集','Reveal solution set')));
    }};}
  const titles=[b('用二次函數圖像解二次不等式','Quadratic inequalities from graphs'),b('利用圖像求解','Solve by graphical comparison')],paths=['14.1-quadratic-sign','14.2-compare-graphs'];
  function practice(n,r,level){
    const s=start(n===2),h=T.rnd(r,-3,3),w=T.rnd(r,1,3);s.a=T.pick(r,[-1,1]);s.h=h;s.k=-s.a*w*w;s.x=h+T.pick(r,[-w,0,w,1]);
    if(n===2){s.m=T.pick(r,[-2,0,2]);s.c=T.rnd(r,-2,2);if(level===2){s.cubic=1;s.m=0;s.c=0;}else{s.h=h-s.m/(2*s.a);s.k=s.c+s.a*(h*h-w*w-s.h*s.h);}}
    s.op=T.pick(r,relations);const zeros=roots(s);
    const qText=n===2?'f(x) '+s.op+' g(x)':'f(x) '+s.op+' 0';
    const expression=s.cubic?'x³ − x':T.expression([s.a,-2*s.a*s.h,s.a*s.h*s.h+s.k],['x²','x','']);
    const given='f(x) = '+expression+(n===2?', g(x) = '+T.expression([s.m,s.c],['x','']):'')+'. ';
    let prompt,fields,answer;
    if(level===0){prompt=b(given+'當 x = '+s.x+'，'+qText+' 成立填 1，否則填 0。',given+'At x = '+s.x+', enter 1 if '+qText+' holds, otherwise 0.');fields=[b('判斷','Decision')];answer=[Number(compare(diff(s,s.x),s.op))];}
    else if(level===1){prompt=b(given+'從左至右寫出所有交點的橫坐標。',given+'Give the x-coordinates of all crossings, from left to right.');fields=[['x₁','x₁'],['x₂','x₂']];answer=zeros;}
    else {const low=T.rnd(r,-6,-3),high=T.rnd(r,3,6);prompt=b(given+'在 '+low+' ≤ x ≤ '+high+' 中，有多少個整數符合 '+qText+'？',given+'How many integers from '+low+' to '+high+' inclusive satisfy '+qText+'?');fields=[b('整數個數','Integer count')];answer=[Array.from({length:high-low+1},(_,i)=>i+low).filter(x=>compare(diff(s,x),s.op)).length];}
    return {prompt,fields,figure:u=>graph(s,u,n===2,true),answer:answer.map(String),grade:v=>v.length===answer.length&&v.every((z,i)=>T.q(z)&&Math.abs(T.val(z)-answer[i])<1e-8),hint:b('固定同一個 x，再比較上下位置。','Compare heights at the same x.'),solution:b('交點橫坐標：'+zeros.map(format).join(', ')+'。所選關係的解集：'+label(regions(s))+'。答案：'+answer.join(', '),'Intersection abscissas: '+zeros.map(format).join(', ')+'. Selected relation: '+label(regions(s))+'. Answer: '+answer.join(', '))};
  }
  const sections=titles.map((title,i)=>({number:i+1,path:paths[i],title,modules:[board(i===1)],practiceText:T.fmt,generate:(r,l)=>practice(i+1,r,l)}));
  (root.FormLabs||={}).s5||={};root.FormLabs.s5[14]={sections,chapterMock:(r=Math.random)=>[[1,0],[2,0],[1,1],[2,1],[1,2],[2,2]].map(([n,l])=>({source:'upper',info:{section:'14.'+n,topic:titles[n-1]},q:practice(n,r,l)}))};
  if(typeof module!=='undefined')module.exports={roots,regions,diff,start,practice};
})(globalThis);
