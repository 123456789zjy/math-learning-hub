(function(root) {
  'use strict';
  const T=root.S4LineTools, {b,G,C}=T;
  const titles=[b('縱向變換','Vertical transformations'),b('橫向變換','Horizontal transformations'),b('函數圖像綜合','Combined transformations')];
  const paths=['26.1-vertical','26.2-horizontal','26.3-combined'];
  const families={piece:'f',line:'x',constant:'2',square:'x²',cube:'x³',sin:'sin x°',cos:'cos x°',tan:'tan x°'};
  const trig=id=>['sin','cos','tan'].includes(id);
  const fmt=n=>String(Math.abs(n)<1e-8?0:Math.round(n*1000)/1000).replace('-','−');
  const clamp=(x,lo,hi)=>Math.max(lo,Math.min(hi,x));
  function source(s,x) {
    if(s.family==='piece') {
      if(x < -2 || x > 4)return NaN;
      return x<=0?-1+(s.peak+1)*(x+2)/2:s.peak+(1-s.peak)*x/4;
    }
    if(s.family==='tan'&&Math.abs(Math.cos(x*Math.PI/180))<1e-8)return NaN;
    if(trig(s.family))return Math[s.family](x*Math.PI/180);
    return {square:x*x,cube:x*x*x,line:x,constant:2}[s.family];
  }
  function map(s,x,y) {
    return [s.xorder==='after' ? x/s.b+s.h : (x+s.h)/s.b,
      s.yorder==='after' ? s.a*y+s.k : s.a*(y+s.k)];
  }
  function initial(n) {
    return {family:'piece',peak:3,u:-1,a:n===2?1:-1,k:n===2?0:1,b:n===1?1:2,h:n===1?0:1,xorder:'after',yorder:'after',guessX:1,guessY:0};
  }
  function act(s,key,value) {
    if(key==='family')return {...s,family:value,u:trig(value)?30:-1,h:trig(value)?s.h:clamp(s.h,-3,3),guessX:1,guessY:0};
    if(key==='xorder'||key==='yorder')return {...s,[key]:value};
    const n=Number(value);
    if(!Number.isFinite(n)||key==='b'&&n===0)return s;
    return {...s,[key]:n};
  }
  function limits(s) {return s.family==='piece'?[-2,4]:trig(s.family)?[-180,180]:[-4,4];}
  function chart(s) {
    const step=trig(s.family)?30:1;
    const xScale=24 / step, yScale=20, ox=241,oy=150;
    return {x:x=>ox+x*xScale,y:y=>oy-y*yScale,world:p=>[(p[0]-ox)/xScale,(oy-p[1])/yScale],step};
  }
  function graphParts(s,mapped,v) {
    const [x0,x1]=s.family==='piece'?[-2,4]:trig(s.family)?[-720,720]:[-30,30];
    const n=trig(s.family)?1440:720, parts=[];let pen=false,lastPole=null;
    for(let i=0;i<=n;i++) {
      const x=x0+(x1-x0)*i/n, y=source(s,x),p=mapped?map(s,x,y):[x,y];
      const px=v.x(p[0]),py=v.y(p[1]),pole=Math.floor((x+90)/180);
      if(s.family==='tan'&&pole!==lastPole)pen=false;
      lastPole=pole;
      if(!Number.isFinite(py)||Math.abs(py)>10000){pen=false;continue;}
      parts.push((pen?'L':'M')+px.toFixed(2)+' '+py.toFixed(2));pen=true;
    }
    return parts.join(' ');
  }
  function board(n) {
    return {title:titles[n-1],initial:()=>initial(n),act,move(s,key,p){
      const v=chart(s),[x,y]=v.world(p),step=trig(s.family)?5:.25;
      if(key==='peak')return act(s,'peak',clamp(Math.round(y*4)/4,-4,4));
      if(key==='u')return act(s,'u',clamp(Math.round(x/step)*step,...limits(s)));
      return {...s,guessX:n===1?s.u:clamp(Math.round(x/step)*step,-8*v.step,8*v.step),
        guessY:n===2?source(s,s.u):clamp(Math.round(y*4)/4,-6,6)};
    },render(s,u){
      const v=chart(s), y=source(s,s.u),image=map(s,s.u,y);
      const line=(x1,y1,x2,y2,c,w=1)=>'<line x1="'+x1+'" y1="'+y1+'" x2="'+x2+'" y2="'+y2+'" stroke="'+c+'" stroke-width="'+w+'"/>';
      let svg='';
      for(let t=-9;t<=9;t++){
        const x=v.x(t*v.step);svg+=line(x,10,x,288,t?C.grid:C.ink);
        if(t%2===0)svg+='<text x="'+x+'" y="168" text-anchor="middle" font-size="11">'+fmt(t*v.step)+'</text>';
      }
      for(let t=-6;t<=6;t++){
        const py=v.y(t);svg+=line(12,py,470,py,t?C.grid:C.ink);
        if(t&&t%2===0)svg+='<text x="234" y="'+(py-3)+'" text-anchor="end" font-size="11">'+fmt(t)+'</text>';
      }
      svg+='<text x="463" y="143">x'+(trig(s.family)?'°':'')+'</text><text x="248" y="17">y</text><defs><clipPath id="curve-window"><rect x="11" y="9" width="458" height="279"/></clipPath></defs><g clip-path="url(#curve-window)">';
      function curve(mapped){return '<path data-transform-curve="'+(mapped?'image':'source')+'" d="'+graphParts(s,mapped,v)+'" fill="none" stroke="'+(mapped?C.purple:C.teal)+'" stroke-width="3" '+(mapped?'stroke-dasharray="7 3"':'')+'/>';}
      svg+=curve(false);
      if(u.visible('image'))svg+=curve(true);
      function mark(key,name,x,y,c){
        if(!Number.isFinite(y))return '';
        const px=v.x(x),py=v.y(y);
        return '<g '+(key?'data-lab-point="'+key+'" data-x="'+px+'" data-y="'+py+'" data-step="'+(key==='peak'?5:6)+'" role="button" tabindex="0" aria-label="'+name+'" style="touch-action:none;cursor:grab"':'')+'><circle cx="'+px+'" cy="'+py+'" r="13" fill="transparent"/><circle cx="'+px+'" cy="'+py+'" r="5" fill="'+c+'" stroke="white"/><text x="'+(px+7)+'" y="'+(py-8)+'" font-size="13">'+name+'</text></g>';
      }
      if(s.family==='piece')svg+=mark('peak','V',0,s.peak,C.teal);
      svg+=mark('u','P',s.u,y,C.blue);
      svg+=mark('guess','?',n===1?s.u:s.guessX,n===2?y:s.guessY,C.orange);
      if(u.visible('point')&&Number.isFinite(y))svg+=line(v.x(s.u),v.y(y),v.x(image[0]),v.y(image[1]),C.purple)+mark(null,'P′',...image,C.purple);
      svg+='</g>';
      let pic=u.svg(svg,b('原函數及其對應點','Function graph and corresponding points'),482,300,'group');
      if(u.visible('point'))pic+=T.ev(u,'point',Number.isFinite(y)?'P('+fmt(s.u)+', '+fmt(y)+') → P′('+image.map(fmt).join(', ')+')':'此輸入處沒有函數值。',Number.isFinite(y)?'P('+fmt(s.u)+', '+fmt(y)+') → P′('+image.map(fmt).join(', ')+')':'The function is undefined at this input.');
      if(u.visible('rule')){
        const dx=map(s,0,0)[0], dy=map(s,0,0)[1];
        pic+=T.form(u,'rule','g(x) = '+fmt(s.a)+' f('+fmt(s.b)+'(x '+(dx<0?'+':'−')+' '+fmt(Math.abs(dx))+')) '+(dy<0?'−':'+')+' '+fmt(Math.abs(dy)));
        if(s.family==='piece')pic+=T.form(u,'domain','x ∈ ['+[map(s,-2,0)[0],map(s,4,0)[0]].sort((a,b)=>a-b).map(fmt).join(', ')+']');
        if(['sin','cos'].includes(s.family))pic+=T.form(u,'range','y ∈ ['+[dy-Math.abs(s.a),dy+Math.abs(s.a)].map(fmt).join(', ')+']');
        if(s.family==='square'&&s.a!==0)pic+=T.ev(u,'extreme',(s.a>0?'最小值':'最大值')+' '+fmt(dy)+'，x = '+fmt(dx),(s.a>0?'Minimum ':'Maximum ')+fmt(dy)+' at x = '+fmt(dx));
        if(trig(s.family)&&s.a!==0)pic+=T.ev(u,'period','週期 '+fmt((s.family==='tan'?180:360)/Math.abs(s.b))+'°','Period '+fmt((s.family==='tan'?180:360)/Math.abs(s.b))+'°');
      }
      let controls=T.note(u,'拖動 P 選取原像，再將橙色問號移到預測位置。','Drag P along the source, then move the orange question mark to predict its image.')+
        u.select('family',b('原函數','Source function'),s.family,Object.entries(families).map(([id,name])=>[id,id==='piece'?b('分段線性函數','Piecewise linear function'):name]))+
        u.range('u',b('原像的 x','Source x'),s.u,...limits(s),trig(s.family)?5:.25);
      if(s.family==='piece')controls+=u.range('peak',b('頂點 V 的 y','Vertex ordinate'),s.peak,-4,4,.25);
      const order=[['after',b('先伸縮，後平移','Scale then shift')],['before',b('先平移，後伸縮','Shift then scale')]];
      if(n!==2)controls+=u.range('a',b('縱向倍率 a','Vertical scale a'),s.a,-3,3,.5)+u.range('k',b('縱向平移 k','Vertical shift k'),s.k,-3,3,.5)+(n===3?u.select('yorder',b('縱向次序','Vertical order'),s.yorder,order):'');
      if(n!==1)controls+=u.select('b',b('輸入倍率 b（橫向倍率為其倒數）','Input multiplier b (horizontal scale is its reciprocal)'),s.b,[-3,-2,-1,-.5,.5,1,2,3].map(x=>[x,fmt(x)]))+u.range('h',b('橫向平移 h','Horizontal shift h'),s.h,trig(s.family)?-90:-3,trig(s.family)?90:3,trig(s.family)?1:.5)+(n===3?u.select('xorder',b('橫向次序','Horizontal order'),s.xorder,order):'');
      controls+=T.row(T.rev(u,'point','對應點','Correspondence'),T.rev(u,'image','變換後圖像','Image graph'),T.rev(u,'rule','公式與性質','Rule and properties'));
      return G.workspace(pic,controls);
    }};
  }
  function practice(section,r,level) {
    const pick=items=>T.pick(r,items), m=pick([-3,-2,-1,2,3]),h=pick([-4,-2,1,3]),u=pick([-4,-2,2,4]),v=pick([-2,-1,1,3]),k=pick([-3,-1,1,2]);
    let prompt,fields,answer,reason;
    if(section===1&&level===2){
      const x=v+pick([1,2,3]), g=m*v+k, j=m*x+k;
      prompt=b('同一縱向變換把原來的高度 '+v+'、'+x+' 分別變為 '+g+'、'+j+'。求 g(x)=af(x)+k 的 a、k。','One vertical transformation maps heights '+v+' and '+x+' to '+g+' and '+j+' respectively. Find a and k for g(x)=af(x)+k.');
      fields=['a','k'];answer=[m,k];reason=b('先比較兩個高度差求倍率，再用其中一點求平移。','Divide the change in image heights by the change in source heights, then use either point for the shift.');
    }else if(section===2&&level===2){
      const left=pick([-6,-4,-2]),right=pick([2,4,6]),factor=pick([-2,-1,2]),ends=[left/factor+h,right/factor+h].sort((a,b)=>a-b);
      prompt=b('f 的定義域為 ['+left+', '+right+']。g(x)=f('+factor+'(x−('+h+'))) 的定義域端點是甚麼？','The domain of f is ['+left+', '+right+']. Find the endpoints of the domain of g(x)=f('+factor+'(x−('+h+'))).');
      fields=[b('左端','Left'),b('右端','Right')];answer=ends;reason=b('把兩個原端點各自除以輸入倍率，再平移；負倍率會反轉次序。','Divide both source endpoints by the input multiplier and shift; a negative multiplier reverses the endpoint order.');
    }else if(section===3&&level===2){
      const factor=pick([-3,-2,2,3]),shift=pick([-30,-15,15,30]);
      prompt=b('g(x)='+m+' sin('+factor+'(x−('+shift+'))°) + ('+k+')。求週期、最小值和最大值。','For g(x)='+m+' sin('+factor+'(x−('+shift+'))°) + ('+k+'), give the period in degrees, minimum and maximum.');
      fields=[b('週期','Period'),b('最小值','Minimum'),b('最大值','Maximum')];answer=[360/Math.abs(factor),k-Math.abs(m),k+Math.abs(m)];reason=b('橫向倍率改變週期；縱向倍率的絕對值決定振幅。','The input multiplier changes the period; the absolute vertical scale is the amplitude.');
    }else{
      const vertical=section!==2,horizontal=section!==1,scale=level===0?1:m, xshift=horizontal?h:0, yshift=vertical?k:0;
      const before=section===3&&level===1, xs=horizontal?scale:1, ys=vertical?scale:1;
      const instructions=before?b('先平移 ('+xshift+', '+yshift+')，再把橫、縱坐標均乘以 '+scale+'。','First translate by ('+xshift+', '+yshift+'), then multiply both coordinates by '+scale+'.'):
        b('把橫、縱坐標分別乘以 '+xs+'、'+ys+'，再平移 ('+xshift+', '+yshift+')。','Multiply x and y by '+xs+' and '+ys+' respectively, then translate by ('+xshift+', '+yshift+').');
      prompt=b('點 P('+u+', '+v+') 在原圖像上。'+instructions[0]+' 求對應點。','P('+u+', '+v+') lies on the source graph. '+instructions[1]+' Find its image.');
      fields=['x′','y′'];answer=before?[(u+xshift)*scale,(v+yshift)*scale]:[xs*u+xshift,ys*v+yshift];
      reason=b('逐步更新同一點的坐標，依照題目給出的操作次序。','Track one point through each operation in the given order.');
    }
    return {prompt,fields,answer,solution:b(reason[0]+' '+answer.map(fmt).join(', '),reason[1]+' '+answer.map(fmt).join(', ')),hint:reason,grade:inputs=>Array.isArray(inputs)&&inputs.length===answer.length&&answer.every((v,i)=>T.eq(inputs[i],v))};
  }
  const sections=titles.map((title,i)=>({title,path:paths[i],modules:[board(i+1)],practiceText:T.fmt,generate:(r,l)=>practice(i+1,r,l)}));
  (root.FormLabs||={}).s6||={};root.FormLabs.s6[26]={sections,chapterMock:(r=Math.random)=>sections.flatMap((section,i)=>[1,2].map(l=>({source:'upper',info:{section:'26.'+(i+1),topic:section.title},q:section.generate(r,l)})))};
  if(typeof module!=='undefined'&&module.exports)module.exports={map,source,graphParts,initial,practice,chart,board};
})(globalThis);
