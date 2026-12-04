(function(root){
  'use strict';
  const {G,M,N,C,b,q,val,num,fmt,note,row,sel,field,rev,term,termsText}=root.S4EquationTools;
  const ev=(k,html)=>'<div data-lab-result data-model-evidence="'+k+'">'+html+'</div>';
  const format=v=>num(Math.round(v*1000)/1000);
  const compact=v=>(Math.abs(v-Math.round(v*1000)/1000)>1e-10?'≈ ':'')+format(v);
  const screen=G.frame(0,0,1);
  const label=(x,y,s,color=C.ink,size=15)=>G.label(screen,[x,-y],s,color,size);
  const line=(x,y,a,b,col=C.ink,w=2,dash)=>G.line(screen,[x,-y],[a,-b],col,w,dash);
  const polynomial=(a,b,c)=>termsText([term(a,'x',2),term(b,'x'),term(c)]);
  function outline(x,y,w,h,fill,stroke){return '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" fill="'+fill+'" stroke="'+stroke+'" stroke-width="1.7"/>';}
  const capped=(n,lo,hi)=>Math.max(lo,Math.min(hi,n));
  function borderMath(s,x=s.width){
    const sign=s.mode==='outside'?1:-1,dx=s.length+sign*2*x,dy=s.breadth+sign*2*x,base=s.length*s.breadth;
    const whole=dx*dy,border=sign*(whole-base);
    const target=s.target,goal=s.request==='border'?base+sign*target:target;
    const A=4,B=2*sign*(s.length+s.breadth),cc=base-goal,D=B*B-4*A*cc;
    const roots=D<0?[]:[(-B-Math.sqrt(D))/(2*A),(-B+Math.sqrt(D))/(2*A)].filter((v,i,all)=>!i||v!==all[0]);
    const valid=v=>v>=0&&(sign===1||2*v<Math.min(s.length,s.breadth));
    return {sign,dx,dy,whole,border,goal,A,B,cc,D,roots,valid,match:valid(x)&&Math.abs((s.request==='border'?border:whole)-target)<1e-8};
  }
  const start=()=>({length:14,breadth:8,width:1,mode:'outside',request:'border',target:104});
  function limit(s){
    if(s.mode==='inside')return Math.min(s.breadth,s.length)/2;
    const t=borderMath(s);
    return Math.max(6,...t.roots.filter(t.valid).map(Math.ceil));
  }
  function borderAct(s,k,v){
    if(k==='mode'&&['inside','outside'].includes(v)){const item={...s,mode:v};return {...item,width:Math.min(s.width,limit(item))};}
    if(k==='request'&&['border','opposite'].includes(v))return {...s,request:v};
    if(k==='exactWidth'){
      const exact=q(v);if(!exact)return s;
      const n=val(exact);return n>=0&&n<=limit(s)?{...s,width:n}:s;
    }
    if(k==='tryRoot'){
      const t=borderMath(s),n=t.roots[Number(v)];
      return Number.isFinite(n)&&t.valid(n)?{...s,width:n}:s;
    }
    if(['length','breadth','target','width'].includes(k)){
      const n=Number(v);if(!Number.isFinite(n)||v==='')return s;
      const bounds=k==='width'?[0,limit(s)]:k==='target'?[0,1200]:[2,20];
      if(n<bounds[0]||n>bounds[1]||k!=='width'&&!Number.isInteger(n))return s;
      const item={...s,[k]:n};return {...item,width:Math.min(item.width,limit(item))};
    }
    return s;
  }
  function borderView(s){
    // Reserve space for the full width sweep once; changing x never refits the rectangle.
    const padding=s.mode==='outside'?2*limit(s):2;
    const scale=Math.min(330/(s.length+padding),192/(s.breadth+padding)),cx=215,cy=120;
    return {scale,cx,cy,point:x=>cx+(s.length/2+(s.mode==='outside'?x:-x))*scale};
  }
  const border={
    title:b('等闊邊框','A uniform border'),fragment:'uniform-border',initial:start,act:borderAct,
    move(s,k,[px]){if(k!=='width')return s;const v=borderView(s);return {...s,width:capped(Math.round((px-v.point(0))/v.scale*(s.mode==='outside'?1:-1)*20)/20,0,limit(s))};},
    render(s,u){
      const t=borderMath(s),v=borderView(s),{cx,cy,scale}=v,out=s.mode==='outside';
      const frame=(w,h,fill,stroke)=>outline(cx-w*scale/2,cy-h*scale/2,w*scale,h*scale,fill,stroke);
      let picture=frame(out?t.dx:s.length,out?t.dy:s.breadth,'#d7eee9',C.teal)+frame(out?s.length:t.dx,out?s.breadth:t.dy,'#fff',C.ink);
      const top=cy-s.breadth*scale/2,left=cx-s.length*scale/2;
      picture+=label(cx,top+16,s.length+' m',C.ink,14)+label(left-19,cy,s.breadth+' m',C.ink,14);
      const end=v.point(s.width);
      picture+=G.mark(screen,[end,-cy],'width',C.orange,u.t('改變邊框闊度','Change the border width'),7).replace('data-step="1"','data-step="'+scale/4+'"');
      if(u.visible('widths')){
        const a=s.length*scale/2,bx=s.breadth*scale/2,a2=t.dx*scale/2,b2=t.dy*scale/2;
        for(const [x,y,dx,dy] of [[cx+a,cy,cx+a2,cy],[cx-a,cy,cx-a2,cy],[cx,cy-bx,cx,cy-b2],[cx,cy+bx,cx,cy+b2]])picture+=line(x,y,dx,dy,C.orange,3);
      }
      let pic=u.svg(picture,b('原長方形及可拖動的等闊邊框','Given rectangle and a draggable uniform border'),430,245,'group');
      if(!out&&!t.valid(s.width))pic+=note(u,'中央已縮成線或點，沒有剩餘的長方形。這是可觀察的極限，並非可行的邊框闊度。','The centre has collapsed to a line or point. No inner rectangle remains. This boundary can be inspected, but is inadmissible as a border width.');
      if(u.visible('dims'))pic+=ev('dims',u.math(fmt(compact(t.dx)+' m　 ×　'+compact(t.dy)+' m'))+note(u,'兩個方向各有兩段邊闊。','There are two border widths in each direction.'));
      if(u.visible('areas'))pic+=ev('areas',note(u,'原長方形 '+s.length*s.breadth+' m²；另一長方形 '+format(t.whole)+' m²；邊框 '+format(t.border)+' m²。','Given rectangle '+s.length*s.breadth+' m²; other rectangle '+format(t.whole)+' m²; border '+format(t.border)+' m².'));
      const sign=out?' + ':' − ';
      if(u.visible('equation'))pic+=ev('equation',u.math(fmt('('+s.length+sign+'2x)('+s.breadth+sign+'2x) = '+t.goal))+u.math(fmt(polynomial(4,t.B,t.cc)+' = 0')));
      if(u.visible('solutions')){
        const description=t.roots.map(x=>(Math.abs(x*1000-Math.round(x*1000))>1e-8?'≈ ':'')+format(x)+' m '+u.t(t.valid(x)?'（可行）':'（尺寸不合）',t.valid(x)?'(admissible)':'(inadmissible)')).join('　');
        pic+=ev('solutions',note(u,s.mode==='outside'?'闊度至少為零。':'邊框闊度至少為零，內部長闊都必須大於零。',s.mode==='outside'?'Width is nonnegative.':'Width is nonnegative and both remaining dimensions must be positive.')+
          (t.roots.length?'<p>'+u.escape(description)+'</p>'+row(...t.roots.flatMap((x,i)=>t.valid(x)?[u.button('tryRoot',b('把可行根放到圖上','Place the admissible root on the diagram'),i)]:[])):note(u,'方程沒有實根。','The equation has no real roots.')));
      }
      let ctl=note(u,'拖動橙點，試造出指定面積。預測哪些長度須加上或扣除兩段闊度。','Drag the orange point to make the target area. Which dimensions gain or lose two border widths?')+
        sel(u,'mode',b('邊框位置','Position of the border'),s.mode,[['outside',b('外圍','Outside')],['inside',b('內側','Inside')]])+
        sel(u,'request',b('指定面積','Target quantity'),s.request,[['border',b('邊框部分','Border only')],['opposite',out?b('外框連中央','Entire outside rectangle'):b('剩餘中央','Remaining inner rectangle')]])+
        field('target',u.t('指定面積（m²）','Target area (m²)'),String(s.target))+
        u.range('width',b('試放闊度 x（m）','Trial width x (m)'),s.width,0,limit(s),.05)+field('exactWidth',u.t('自行輸入闊度（m，可用分數）','Enter a width (m, fractions allowed)'),String(G.round(s.width,8)))+
        (u.visible('areas')?note(u,'試放面積與目標相差 '+format(Math.abs((s.request==='border'?t.border:t.whole)-s.target))+' m²（取至小數第三位）。','The trial area differs from the target by '+format(Math.abs((s.request==='border'?t.border:t.whole)-s.target))+' m² (rounded to three decimal places).'):'')+
        u.range('length',b('已知長（m）','Given length (m)'),s.length,2,20)+u.range('breadth',b('已知闊（m）','Given breadth (m)'),s.breadth,2,20)+
        row(rev(u,'widths','標出四段闊度','Mark all four widths'),rev(u,'dims','量度另一長方形','Measure the other rectangle'),rev(u,'areas','比較三個面積','Compare the areas'),rev(u,'equation','建立方程','Build the equation'),rev(u,'solutions','檢驗候選根','Check candidate roots'));
      return G.workspace(pic,ctl);
    }
  };
  const triples=[[3,4,5],[5,12,13],[8,15,17],[7,24,25]];
  const ladderStart=()=>({example:0,reverse:false,foot:3});
  function ladderData(s){
    const [a,b,h]=triples[s.example],v=s.reverse?b:a,w=s.reverse?a:b,x=s.foot,y=Math.sqrt(Math.max(0,h*h-x*x));
    return {v,w,h,x,y,travel:x-v,drop:w-y,nonzero:w-v};
  }
  function ladderAct(s,k,value){
    if(k==='example'||k==='reverse'){
      const next=k==='example'?{...s,example:+value}:{...s,reverse:!s.reverse};
      if(!triples[next.example])return s;const {v}=ladderData(next);return {...next,foot:v};
    }
    if(k==='foot'&&Number.isFinite(+value)&&value!==''&&+value>=0&&+value<=ladderData(s).h)return {...s,foot:+value};
    return s;
  }
  const ladder={
    title:b('梯腳和梯頂移動幾遠？','How far do the ladder ends move?'),fragment:'rigid-ladder',initial:ladderStart,act:ladderAct,
    move(s,k,[px]){const d=ladderData(s);return k==='foot'?{...s,foot:capped(Math.round((px-64)/(180/d.h)*10)/10,0,d.h)}:s;},
    render(s,u){
      const d=ladderData(s),sx=x=>64+x*180/d.h,sy=y=>222-y*180/d.h;
      let svg=line(64,22,64,222)+line(64,222,303,222)+G.line(screen,[64,-209],[77,-209],C.muted,1.3)+line(77,209,77,222,C.muted,1.3);
      svg+=line(sx(d.v),222,64,sy(d.w),C.muted,2,'5 4')+line(sx(d.x),222,64,sy(d.y),C.teal,4);
      svg+=label(48,sy(d.w)-6,d.w+' m',C.ink,13)+label(sx(d.v),245,d.v+' m',C.ink,13)+label((64+sx(d.x))/2+23,(sy(d.y)+222)/2-3,d.h+' m',C.teal,15);
      svg+=G.mark(screen,[sx(d.x),-222],'foot',C.orange,u.t('沿地面移動梯腳','Move the foot along the floor'),7).replace('data-step="1"','data-step="'+18/d.h+'"');
      if(u.visible('moves'))svg+=line(sx(d.v),258,sx(d.x),258,C.orange,2)+line(24,sy(d.y),24,sy(d.w),C.purple,2);
      let pic=u.svg(svg,b('定長梯，虛線固定原來位置','Rigid ladder with its starting position dashed'),335,276,'group');
      let ctl=note(u,'虛線是梯的原位。梯腳向外移多少，梯頂就一定下降多少嗎？找出確實移動後而兩段距離相等的位置。','The dashed line records the start. Does the top always drop as far as the foot moves out? Find a genuinely moved position where the two distances agree.')+
        sel(u,'example',b('原來的直角三角形','Initial right triangle'),s.example,triples.map(([a,b,h],i)=>[i,[a+', '+b+', '+h,a+', '+b+', '+h]]))+
        row(u.button('reverse',b('對調原來兩直角邊','Swap the original legs')))+u.range('foot',b('梯腳離牆（m）','Foot from wall (m)'),s.foot,0,d.h,.1)+
        row(rev(u,'moves','比較距離變化','Compare displacements'),rev(u,'equation','建立相等移距方程','Build the equal-movement equation'),rev(u,'roots','檢查兩根','Check the roots'));
      if(u.visible('moves'))pic+=ev('moves',note(u,'梯腳向外 '+format(d.travel)+' m；梯頂向下 '+format(d.drop)+' m（負值代表相反方向）。','Foot outward '+format(d.travel)+' m; top downward '+format(d.drop)+' m (negative values mean the opposite direction).'));
      if(u.visible('equation'))pic+=ev('equation',u.math(fmt('('+d.v+' + x)² + ('+d.w+' − x)² = '+d.h+'²')));
      if(u.visible('roots'))pic+=ev('roots',note(u,'代入得 x = 0 或 '+num(d.nonzero)+' m。零是原位。'+(d.nonzero>0?'後者符合向外和向下的移動。':'負值代表向內與向上，與題意相反。'),'Substitution gives x = 0 or '+num(d.nonzero)+' m. Zero is the starting position. '+(d.nonzero>0?'The other value moves the foot out and the top down.':'The negative value moves inward and upward, outside the stated condition.')));
      return G.workspace(pic,ctl);
    }
  };
  const equal=(raw,n)=>N.same(q(raw),q(n));
  function practice(rng,level,variant=G.integer(rng,0,1)){
    const draw=(a,b)=>G.integer(rng,a,b),target=draw(1,4),L=draw(10,18),W=draw(9,16),inside=!!draw(0,1);
    const L2=L+(inside?-2:2)*target,W2=W+(inside?-2:2)*target,area=Math.abs(L2*W2-L*W);
    let prompt,fields,figure,answer,hint,solution,check;
    const two=(z,e,z2,e2)=>[b(z,e),b(z2,e2)];
    const borderDiagram=u=>{
      const sx=180/Math.max(L,L2),sy=140/Math.max(W,W2),k=Math.min(sx,sy),x=125,y=90;
      const shape=(w,h,fill)=>outline(x-w*k/2,y-h*k/2,w*k,h*k,fill,C.teal);
      return u.svg(shape(inside?L:L2,inside?W:W2,'#d7eee9')+shape(inside?L2:L,inside?W2:W,'white')+
        label(x,y-5,L+' m',C.ink)+label(x,y+19,W+' m',C.ink)+label(x,182,u.t('已知長方形的長及闊','Dimensions of the given rectangle'),C.muted,12),
        b('等闊邊框及已知長方形','Uniform border and the specified rectangle'),250,196);
    };
    if(level===0){
      if(!variant){
        prompt=b('長 '+L+' m、闊 '+W+' m 的長方形'+(inside?'內側':'外圍')+'有等闊 '+target+' m 的邊框。求另一個長方形的長（對應 '+L+' m 的邊）及闊。',
          'A '+L+' m by '+W+' m rectangle has a '+target+' m border '+(inside?'inside its edges':'around its outside')+'. Give the other rectangle’s dimensions in the same order.');
        fields=two('長（m）','Length (m)','闊（m）','Width (m)');answer=[L2,W2];figure=borderDiagram;
        solution=b('兩端各佔一次邊闊，得 '+L2+' m 和 '+W2+' m。','Both ends contribute a border width, giving '+L2+' m and '+W2+' m.');
      }else{
        const n=draw(2,28),gap=draw(1,2);
        prompt=b('兩個正整數相差 '+gap+'，乘積是 '+n*(n+gap)+'。求較小及較大者。','Two positive integers differ by '+gap+' and their product is '+n*(n+gap)+'. Give the smaller and larger integers.');
        fields=two('較小整數','Smaller integer','較大整數','Larger integer');answer=[n,n+gap];
        solution=b('兩個正因數為 '+n+' 和 '+(n+gap)+'，相差 '+gap+'。','The positive factors '+n+' and '+(n+gap)+' differ by '+gap+'.');
      }
      hint=b('先用同一個未知數表示另一段長度或另一個整數。','Use the same unknown to express the other dimension or integer.');
    }else if(level===1){
      const requestBorder=variant===0,quantity=requestBorder?area:L2*W2;
      prompt=b('已知長方形長 '+L+' m、闊 '+W+' m，等闊邊框在'+(inside?'內側':'外圍')+'。'+(requestBorder?'邊框面積':'另一個長方形的面積')+'是 '+quantity+' m²。求邊框闊度及另一個長方形的周界。',
        'The given rectangle is '+L+' m by '+W+' m with a uniform '+(inside?'inside':'outside')+' border. The '+(requestBorder?'border area':'area of the other rectangle')+' is '+quantity+' m². Find the border width and the perimeter of the other rectangle.');
      fields=two('闊度（m）','Border width (m)','周界（m）','Perimeter (m)');answer=[target,2*(L2+W2)];figure=borderDiagram;
      hint=b('分辨題目給的是邊框面積還是整個長方形面積。檢查兩根是否均可成為闊度。','Decide which area is given. Check both algebraic roots against the dimensions.');
      solution=b('可行闊度為 '+target+' m，另一長方形長闊 '+L2+'、'+W2+' m，所以周界為 '+answer[1]+' m。','The admissible width is '+target+' m. The other dimensions are '+L2+' m and '+W2+' m, giving perimeter '+answer[1]+' m.');
    }else if(!variant){
      const [a,bv,h]=triples[draw(0,3)],scales=[.25,.5,.75,1,1.25,1.5,2].filter(k=>h*k>=2.5&&h*k<=12.5),k=scales[draw(0,scales.length-1)],v=a*k,w=bv*k,H=h*k;
      prompt=b('梯長 '+H+' m，原先梯腳離牆 '+v+' m、梯頂高 '+w+' m。梯腳向外移動的距離恰等於梯頂下降的距離。求移動距離及新的梯頂高度。','A '+H+' m ladder starts with its foot '+v+' m from a wall and its top '+w+' m high. The foot now moves out by exactly the distance the top drops. Find the nonzero distance moved and the new height.');
      const sc=115/H;
      figure=u=>u.svg(line(45,20,45,153)+line(45,153,199,153)+line(45,153-w*sc,45+v*sc,153,C.teal,3)+line(45,143,55,143)+line(55,143,55,153)+label(26,106,w+' m',C.ink,13)+label(45+v*sc/2,172,v+' m',C.ink,13)+label(63+v*sc/2,145-w*sc/2,H+' m',C.teal,14),b('定長梯的原始位置','Starting position of the rigid ladder'),235,185);
      fields=two('移動距離（m）','Movement (m)','新高度（m）','New height (m)');answer=[w-v,v];
      hint=b('設共同移距為 x，將兩條新直角邊代入畢氏定理。為何 x = 0 不符合敘述？','Call the shared displacement x. Substitute the new legs into Pythagoras. Does x = 0 describe a move?');
      solution=b('候選移距為 0 或 '+(w-v)+' m；題目確有移動，新的高度是 '+v+' m。','The distances are 0 or '+(w-v)+' m. Only the second represents motion. The new height is '+v+' m.');
    }else{
      const n=draw(2,25),gap=draw(1,3),prod=n*(n+gap);
      prompt=b('兩個整數相差 '+gap+'，乘積為 '+prod+'。已知其中一解是兩個正整數。找出所有可行的較小整數（可用逗號分隔），再寫出全部整數組的數量。','Two integers differ by '+gap+' and have product '+prod+'. One pair is positive. Give every possible smaller integer, separated by commas, and the total number of integer pairs.');
      fields=two('所有可能的較小整數','Every possible smaller integer','整數組數目','Number of pairs');
      const set=[N.frac(n),N.frac(-n-gap)];
      check=xs=>root.S4EquationTools.rootSetOK(xs[0],set)&&equal(xs[1],2);
      hint=b('未知數可取負值；逐個代回正整數與負整數組。','The unknown may be negative. Substitute both a positive and a negative integer pair.');
      solution=b('可行的兩組為 ('+n+', '+(n+gap)+') 及 ('+num(-n-gap)+', '+num(-n)+')。','The two pairs are ('+n+', '+(n+gap)+') and ('+num(-n-gap)+', '+num(-n)+').');
    }
    return {prompt,fields,figure,hint,solution,grade:xs=>Array.isArray(xs)&&xs.length===fields.length&&(check?check(xs):answer.every((n,i)=>equal(xs[i],n)))};
  }
  const count=[0,0,0];
  (root.S4Quadratics||={})[7]={modules:[border,ladder],generate:practice,practice:(r,l)=>practice(r,l,count[l]++%2),practiceText:fmt};
  if(typeof module!=='undefined'&&module.exports)module.exports={border,ladder,borderMath,ladderData,practice};
})(globalThis);
