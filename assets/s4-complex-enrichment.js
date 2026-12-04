(function(root){
  'use strict';
  const {G,M,N,C,b,q,num,fmt,note,row,sel,rev,field}=root.S4EquationTools;
  const V=G.frame(155,145,17),bound=n=>G.clamp(Math.round(n*2)/2,-6,6);
  const ev=(k,html)=>'<div data-lab-result data-complex-evidence="'+k+'">'+html+'</div>';
  function notation(a,b){
    if(!b)return num(a);
    const imaginary=(Math.abs(b)===1?'':String(Math.abs(b)))+'<i>i</i>';
    return (a?num(a)+(b<0?' − ':' + '):b<0?'−':'')+imaginary;
  }
  function grid(u){
    let s='';
    for(let i=-6;i<=6;i++){
      s+=G.line(V,[i,-6],[i,6],i?'#dce4eb':C.ink,i?.8:1.8)+G.line(V,[-6,i],[6,i],i?'#dce4eb':C.ink,i?.8:1.8);
      if(i&&i%2===0)s+=G.label(V,[i,0],num(i),C.muted,11,[0,15])+G.label(V,[0,i],num(i),C.muted,11,[-13,4]);
    }
    return s+G.label(V,[-6,7.4],u.t('縱軸：虛部','Vertical: imaginary'),C.ink,12,[0,0],'start')+
      G.label(V,[-6,-7.35],u.t('橫軸：實部','Horizontal: real'),C.ink,12,[0,0],'start');
  }
  function tagged(point,text,color,upper){
    const dx=point[0]>=5?-22:22,dy=upper?-10:11;
    return G.label(V,point,text,color,13,[dx,dy]);
  }
  const initial=()=>({a:3,b:2,sx:0,sy:0,pin:null});
  function planeAct(s,k,v){
    if(['a','b','sx','sy'].includes(k)){const n=+v;return v!==''&&Number.isFinite(n)&&n>=-6&&n<=6?{...s,[k]:bound(n)}:s;}
    if(k==='pin')return {...s,pin:[s.a,s.b]};
    if(k==='reflect')return {...s,b:-s.b};
    return s;
  }
  function gripOffset(s){return Math.hypot(s.sx-s.a,s.sy-s.b)<1.6?[s.sx<4?1.55:-1.55,s.sy<4?1.05:-1.05]:[0,0];}
  function diamond(p,color){
    const [x,y]=V.point(p);
    return '<path d="M'+x+' '+(y-9)+' l9 9 -9 9 -9 -9 Z" stroke="'+color+'" stroke-width="2" fill="none" pointer-events="none"/>';
  }
  const plane={
    title:b('在複平面移動一個數','A movable number on the complex plane'),fragment:'complex-plane',initial,act:planeAct,fromDragStart:true,
    move(s,k,xy){const [a,b]=V.world(xy),[dx,dy]=gripOffset(s);return k==='point'?{...s,a:bound(a),b:bound(b)}:k==='sum'?{...s,sx:bound(a-dx),sy:bound(b-dy)}:s;},
    render(s,u){
      let picture=grid(u)+G.point(V,[3,0],C.muted,3);
      const P=[s.a,s.b];
      if(s.pin)picture+=diamond(s.pin,C.muted);
      if(u.visible('guides'))picture+=G.line(V,[s.a,0],P,C.teal,1.4,'4 2')+G.line(V,[0,s.b],P,C.teal,1.4,'4 2');
      if(u.visible('mirror')){
        const Q=[s.a,-s.b];picture+=G.line(V,P,Q,C.purple,1,'3 3')+diamond(Q,C.purple);
      }
      if(u.visible('sumTrial')){
        const actual=[s.sx,s.sy],handle=G.add(actual,gripOffset(s));
        picture+=G.line(V,actual,handle,C.orange,1,'3 2')+G.point(V,actual,C.orange,3)+G.mark(V,handle,'sum',C.orange,u.t('移動預測的中點／半和','Move the predicted half-sum'),6);
      }
      if(u.visible('sum')){
        picture+=G.line(V,[s.a-.65,0],[s.a+.65,0],C.orange,2.7)+G.line(V,[s.a,-.65],[s.a,.65],C.orange,2.7);
      }
      picture+=G.mark(V,P,'point',C.teal,u.t('移動複數 z','Move complex number z'),7);
      let pic=u.svg(picture,b('相同比例的實軸與虛軸','Equally scaled real and imaginary axes'),310,278,'group');
      pic+=note(u,'● 活動點 z；灰點是實數 3。','● Movable z; the grey dot locates the real number 3.');
      if(s.pin)pic+=note(u,'灰色菱形 P：先前固定的位置。','Grey diamond P: pinned position.');
      if(u.visible('mirror'))pic+=note(u,'◇ 紫色菱形 Q：z 的共軛。','◇ Purple diamond Q: the conjugate of z.');
      if(u.visible('sum'))pic+=note(u,'＋ 橙色十字 M：z 與 Q 的中點。','Orange cross M: the midpoint of z and Q.');
      const ctrl=note(u,'由 3 向上移動。哪一個坐標固定？把點拉到實軸再拉回來，觀察它代表的數。','Move straight up from 3. Which coordinate stays fixed? Move onto the real axis and back to compare the numbers.')+
        u.range('a',b('實部','Real part'),s.a,-6,6,.5)+u.range('b',b('虛部','Imaginary part'),s.b,-6,6,.5)+
        row(u.button('pin',b('固定目前的位置 P','Pin this position P')),u.button('reflect',b('把 z 對實軸反射','Reflect z across the real axis')))+
        row(rev(u,'guides','畫出坐標引線','Show coordinate guides'),rev(u,'number','揭示所表示的數','Read the number'),rev(u,'mirror','顯示共軛點 Q','Show conjugate Q'),rev(u,'sumTrial','預測兩點的中點','Predict their midpoint'),rev(u,'sum','檢驗共軛和','Check the conjugate sum'))+
        (u.visible('sumTrial')?u.range('sx',b('預測橫坐標','Predicted horizontal coordinate'),s.sx,-6,6,.5)+u.range('sy',b('預測縱坐標','Predicted vertical coordinate'),s.sy,-6,6,.5)+note(u,'把橙點移到 z 與其共軛點的中點；兩數之和是中點所代表的數的兩倍。','Place the orange point halfway between z and its conjugate. Their sum is twice the number at the midpoint.'):'');
      if(u.visible('number'))pic+=ev('number',u.math('<i>z</i> = '+notation(s.a,s.b))+note(u,s.b===0?'虛部為零，這個點代表實數。':'這個點離開實軸，虛部就是帶符號的縱坐標。',s.b===0?'The imaginary part is zero, so this point represents a real number.':'The point is off the real axis. Its signed vertical coordinate is its imaginary part.'));
      if(u.visible('mirror'))pic+=ev('mirror',u.math('Q　'+notation(s.a,-s.b)));
      if(u.visible('sum'))pic+=ev('sum',u.math('('+notation(s.a,s.b)+') + ('+notation(s.a,-s.b)+') = '+num(2*s.a))+
        note(u,'中點的坐標是 ('+num(s.a)+', 0)，兩個虛部互相抵消。','The midpoint is ('+num(s.a)+', 0). The imaginary parts cancel.')+
        (u.visible('sumTrial')?note(u,s.sx===s.a&&s.sy===0?'橙點的預測吻合。':'再檢查橙點與兩個共軛點的距離。',s.sx===s.a&&s.sy===0?'Your orange prediction agrees.':'Compare the orange point’s distances to the conjugate positions.'):''));
      return G.workspace(pic,ctrl);
    }
  };
  function historical(u,v,x){
    const m=3*(u*u+v*v),n=2*(u**3-3*u*v*v),D=(n/2)**2-(m/3)**3;
    return {m,n,D,left:x**3,right:m*x+n,imag:3*u*u*v-v**3};
  }
  const hStart=()=>({u:1,v:1,x:0});
  const history={
    title:b('教師選講：負的中間量','Teacher enrichment: a negative intermediate'),fragment:'historical-puzzle',initial:hStart,
    act(s,k,v){const bounds={u:[1,3],v:[0,2],x:[-8,8]};if(!Object.hasOwn(bounds,k))return s;const [min,max]=bounds[k],n=+v;return Number.isInteger(n)&&n>=min&&n<=max?{...s,[k]:n}:s;},
    move(s,k,xy){return k==='candidate'?{...s,x:G.clamp(Math.round((xy[0]-172)/17),-8,8)}:s;},
    render(s,u){
      const starter=rev(u,'start','開啟教師選講','Open teacher enrichment');
      if(!u.visible('start'))return G.workspace(note(u,'歷史探究：某個計算步驟遇到負數的平方根時，原問題一定沒有實數解嗎？','Historical puzzle: if one calculation encounters a negative square root, must the original problem have no real solution?'),starter);
      const d=historical(s.u,s.v,s.x),view=G.frame(172,56,17);
      let svg=G.line(view,[-8.5,0],[8.5,0],C.ink,2);
      for(let i=-8;i<=8;i++){svg+=G.line(view,[i,-.16],[i,.16],C.ink,1);if(i%2===0)svg+=G.label(view,[i,-1],num(i),C.ink,12);}
      svg+=G.mark(view,[s.x,0],'candidate',C.teal,u.t('移動候選實數','Move the real candidate'),7);
      let pic=u.math(fmt('x³ = '+d.m+'x'+(d.n<0?' − '+Math.abs(d.n):d.n?' + '+d.n:'')))+u.svg(svg,b('測試一個實數','Test a real candidate'),344,98,'group');
      const ctrl=starter+note(u,'把一個整數放進原方程兩邊。先驗證等式，再查看歷史方法途中碰到的根號。','Test an integer in the original equation. Verify both sides before inspecting the square root encountered in the historical method.')+
        u.range('x',b('候選實數','Real candidate'),s.x,-8,8)+row(rev(u,'sides','檢驗原方程','Test the original equation'),rev(u,'middle','檢查中間量','Inspect the intermediate'),rev(u,'unit','引入虛數單位','Introduce the imaginary unit'),rev(u,'variation','改變例子','Vary the example'),rev(u,'pair','示範一對共軛數','Illustrate a conjugate pair'))+
        (u.visible('variation')?u.range('u',['u','u'],s.u,1,3)+u.range('v',['v','v'],s.v,0,2):'');
      if(u.visible('sides'))pic+=ev('sides',u.math('('+num(s.x)+')<sup>3</sup> = '+num(d.left)+'　 ·　 '+d.m+'('+num(s.x)+') '+(d.n<0?'− '+Math.abs(d.n):'+ '+d.n)+' = '+num(d.right))+note(u,d.left===d.right?'兩邊相等，這是實根。':'兩邊的值不同。',d.left===d.right?'The two sides agree; this is a real root.':'The two sides have different values.'));
      if(u.visible('middle'))pic+=ev('middle',u.math('('+M.fraction(num(d.n),'2')+')<sup>2</sup> − ('+M.fraction(String(d.m),'3')+')<sup>3</sup> = '+num(d.D))+
        note(u,d.D<0?'在這一步要求負數的平方根。回到原方程，是否找到一個實根？':'此例的中間量為零。',d.D<0?'This step calls for a square root of a negative number. Can you find a real root of the original equation?':'In this example the intermediate is zero.'));
      if(u.visible('unit'))pic+=ev('unit',u.math('<i>i</i><sup>2</sup> = −1')+note(u,'擴充數系後，可以表示平方為負數的數。','In the enlarged number system, some numbers have negative squares.'));
      if(u.visible('pair'))pic+=ev('pair',u.math('('+notation(s.u,s.v)+')<sup>3</sup> = '+notation(d.n/2,d.imag)+'　 ·　 ('+notation(s.u,-s.v)+')<sup>3</sup> = '+notation(d.n/2,-d.imag))+
        u.math('('+notation(s.u,s.v)+') + ('+notation(s.u,-s.v)+') = '+(2*s.u))+note(u,'試把這個和放回原方程。這只展示一對彼此配合的數。','Test this sum in the original equation. This example chooses one compatible pair.'));
      return G.workspace(pic,ctrl);
    }
  };
  const equivalent=(raw,target)=>N.same(q(raw),N.frac(target));
  function practice(rng,level,variant=G.integer(rng,0,1)){
    const rand=(lo,hi)=>G.integer(rng,lo,hi);
    const a=rand(-6,6),imag=rand(1,6)*(rand(0,1)?1:-1);
    let prompt,fields,answer,grade,figure,hint,solution,fieldChoices;
    if(!level){
      if(!variant){
        figure=u=>u.math('<i>z</i> = '+notation(a,imag));
        prompt=b('把圖中的數放在複平面時，它的橫坐標和縱坐標分別是多少？','Where would the displayed number lie on the complex plane? Give its horizontal and vertical coordinates.');
        fields=[b('橫坐標','Horizontal coordinate'),b('縱坐標','Vertical coordinate')];answer=[a,imag];
      }else{
        const y=rand(0,1)?imag:0;
        figure=u=>u.svg(grid(u)+G.point(V,[a,y],C.teal,5)+tagged([a,y],'P',C.teal,true),b('複平面上的 P','Point P on the complex plane'),310,278);
        prompt=b('讀取 P 的虛部，並判斷它是否代表實數。','Read the imaginary part of P and decide whether it is a real number.');
        fields=[b('虛部','Imaginary part'),b('是實數？','Is it real?')];fieldChoices=[null,[['Y',b('是','Yes')],['N',b('否','No')]]];
        grade=xs=>equivalent(xs[0],y)&&xs[1]===(y===0?'Y':'N');answer=[a,y];
      }
      hint=b('橫坐標代表實部，縱坐標代表 i 的係數。','Read the real part horizontally and the coefficient of i vertically.');
      solution=b('它的坐標是 ('+num(answer[0])+', '+num(answer[1])+')。實數的縱坐標是零。','Its coordinates are ('+num(answer[0])+', '+num(answer[1])+'). A real number has vertical coordinate zero.');
    }else if(level===1&&!variant){
      figure=u=>u.math('<i>z</i> = '+notation(a,imag));
      prompt=b('將 z 對實軸反射到 Q。求 Q 的虛部及 z 與 Q 所代表兩數之和。','Reflect z across the real axis to Q. Give the imaginary part of Q and the sum of the two numbers represented by z and Q.');
      fields=[b('Q 的虛部','Imaginary part of Q'),b('兩數之和','Sum of the numbers')];answer=[-imag,2*a];
      hint=b('反射保留哪一個坐標？','Which coordinate stays fixed under reflection?');
      solution=b('反射改變虛部的符號。虛部相消，留下兩倍實部。','The imaginary coordinate changes sign. The imaginary parts cancel, leaving twice the real part.');
    }else if(level===1){
      const sign=rand(0,1)?1:-1;
      prompt=b('建構一個實部為 '+num(a)+'、在實軸'+(sign>0?'上方':'下方')+'的數。給它的虛部、共軛數的虛部及兩數的和。','Construct a number with real part '+num(a)+' lying '+(sign>0?'above':'below')+' the real axis. Give its imaginary part, the imaginary part of its conjugate and their sum as complex numbers.');
      fields=[b('所選虛部','Your imaginary part'),b('共軛數的虛部','Conjugate imaginary part'),b('兩數之和','Sum of the numbers')];
      grade=xs=>{const z=q(xs[0]),w=q(xs[1]);return !!z&&!!w&&((sign>0&&z[0]>0n)||(sign<0&&z[0]<0n))&&N.same(N.calc('+',z,w),N.frac(0))&&equivalent(xs[2],2*a);};
      hint=b('可選擇多個正確數值。檢查點相對於實軸的位置。','There are many possible constructions. Check the side of the real axis.');
      solution=b('虛部只需符號正確且非零。共軛數的虛部相反；和為 '+num(2*a)+'。','Any nonzero imaginary part with the required sign works. Its conjugate reverses that sign and the sum is '+num(2*a)+'.');
    }else{
      const u=rand(1,5),v=variant?0:rand(1,3),x=2*u,d=historical(u,v,x),negative=d.D<0;
      figure=ui=>ui.math(fmt('x³ = '+d.m+'x'+(d.n<0?' − '+Math.abs(d.n):' + '+d.n)))+ui.math('T = ('+M.fraction(num(d.n),'2')+')<sup>2</sup> − ('+M.fraction(String(d.m),'3')+')<sup>3</sup>');
      prompt=b('選講：把候選 x = '+x+' 代入原方程。填原方程左、右兩邊的值，再判斷另一步驟 √T 有沒有實數值。','Enrichment: test the given candidate x = '+x+' in the original equation. Give its left and right values and decide whether the separate square root √T has a real value.');
      fields=[b('原左方','Original left side'),b('原右方','Original right side'),b('√T 為實數？','Is √T real?')];fieldChoices=[null,null,[['Y',b('是','Yes')],['N',b('否','No')]]];
      grade=xs=>equivalent(xs[0],d.left)&&equivalent(xs[1],d.right)&&xs[2]===(negative?'N':'Y');
      hint=b('先驗證原等式，另行計算 T 的符號。','Check the original equality first. Separately inspect the sign of T.');
      solution=b('原方程兩邊同為 '+d.left+'。中間量 T = '+num(d.D)+'，'+(negative?'沒有實平方根。':'其平方根是實數。'),'Both original sides equal '+d.left+'. The intermediate T = '+num(d.D)+(negative?' has no real square root.':' has a real square root.'));
    }
    return {prompt,fields,figure,fieldChoices,hint,solution,grade:xs=>Array.isArray(xs)&&xs.length===fields.length&&(grade?grade(xs):answer.every((n,i)=>equivalent(xs[i],n)))};
  }
  const sequence=[0,0,0];(root.S4Quadratics||={})[8]={modules:[plane,history],generate:practice,practice:(r,l)=>practice(r,l,sequence[l]++%2),practiceText:fmt};
  if(typeof module!=='undefined'&&module.exports)module.exports={plane,history,historical,notation,practice};
})(globalThis);
