(function(root){
  'use strict';
  const G=root.S1Planar,N=root.SchoolNumbers,T=root.S3CoordinateTools,C=G.colors;
  const point=G.pair, normal=value=>String(value??'').normalize('NFKC').trim().toUpperCase();
  const number=(v,n)=>G.gradeNumber(v,n);
  const ratio=(input,n,d)=>N.same(N.parse(input),N.frac(n,d));
  const affirmative=v=>['Y','YES','是'].includes(normal(v));
  function problem(n,topic,prompt,fields,check,solution,points,edges,aux=[]){
    const q={prompt,fields,solution,grade:values=>Array.isArray(values)&&values.length===fields.length&&check(values)};
    if(points)q.figure=u=>G.labelledFigure(u,['題中的坐標幾何圖形','Coordinate construction for the question'],points,[],edges,[],v=>
      aux.map(([a,b])=>G.line(v,points[a],points[b],C.purple,1.6,'4 4')).join(''));
    return {source:'upper',info:{section:'9.'+n,topic},q};
  }
  function mock(rng=Math.random){
    const pick=(a,b)=>G.integer(rng,a,b),a=[pick(-7,-2),pick(-3,6)],k=pick(1,4),sign=pick(0,1)?1:-1;
    const [j,l,w]=[[3,4,5],[5,12,13],[8,15,17]][pick(0,2)],b=G.add(a,[j*k,sign*l*k]);
    const one=problem(1,['建構投影角及距離','An auxiliary corner for distance'],
      ['A = '+point(a)+'，B = '+point(b)+'。選一個坐標點，使它與 A、B 組成兩直角邊平行於坐標軸的直角三角形。寫出該點及 AB 的距離。',
       'A = '+point(a)+' and B = '+point(b)+'. Construct a right triangle with AB as hypotenuse and axis-parallel legs. Give one possible third corner and the distance AB.'],
      [['第三個頂點','Third corner'],['AB','AB']],r=>(T.samePair(r[0],[a[0],b[1]])||T.samePair(r[0],[b[0],a[1]]))&&number(r[1],w*k),
      ['可採用 '+point([a[0],b[1]])+' 或 '+point([b[0],a[1]])+'。水平、垂直差的平方和為 '+(w*k)**2+'，故距離為 '+w*k+'。',
       'Either '+point([a[0],b[1]])+' or '+point([b[0],a[1]])+' works. The squared horizontal and vertical lengths add to '+(w*k)**2+', giving distance '+w*k+'.'],{A:a,B:b},['AB']);
    const q=pick(1,3),d2=[-sign*l*q,j*q],c=G.add(b,d2),area=w*w*k*q/2;
    const two=problem(1,['用平方長度判斷直角','Use squared lengths to test a right angle'],
      ['A = '+point(a)+'，B = '+point(b)+'，C = '+point(c)+'。求 AB² + BC²、AC² 和三角形面積。先比較兩個平方量，找出可作底及高的邊。',
       'A = '+point(a)+', B = '+point(b)+' and C = '+point(c)+'. Find AB² + BC², AC² and the area. Use the comparison to identify a valid base and height.'],
      [['AB² + BC²','AB² + BC²'],['AC²','AC²'],['面積','Area']],
      r=>number(r[0],w*w*(k*k+q*q))&&number(r[1],w*w*(k*k+q*q))&&number(r[2],area),
      ['兩個平方量均為 '+w*w*(k*k+q*q)+'，故 ∠ABC 是直角。面積為 ½ × '+w*k+' × '+w*q+' = '+area+'。',
       'Both squared quantities equal '+w*w*(k*k+q*q)+', so B is the right angle. The area is half of '+w*k+' × '+w*q+', or '+area+'.'],{A:a,B:b,C:c},['AB','BC','CA']);
    const m=-pick(2,5),intercept=pick(1,8),x=pick(-4,-1),p=[x,m*x+intercept],t=[2,2*m+intercept],r3=[pick(3,5),0];const deviation=[-2,0,0,2][pick(0,3)];r3[1]=m*r3[0]+intercept+deviation;
    const three=problem(2,['共線及截距','Collinearity and intercepts'],
      ['P = '+point(p)+'，Q = '+point(t)+'，R = '+point(r3)+'。R 是否在直線 PQ 上（Y 或 N）？求該直線的 x 截距和 y 截距。',
       'P = '+point(p)+', Q = '+point(t)+' and R = '+point(r3)+'. Is R on line PQ (Y or N)? Give the x-intercept and y-intercept of PQ.'],
      [['共線（Y/N）','Collinear (Y/N)'],['x 截距','x-intercept'],['y 截距','y-intercept']],
      r=>(deviation===0?affirmative(r[0]):['N','NO','否'].includes(normal(r[0])))&&(ratio(r[1],-intercept,m)||T.samePair(r[1],[[-intercept,m],0]))&&(number(r[2],intercept)||T.samePair(r[2],[0,intercept])),
      [(deviation===0?'R 的坐標符合直線 PQ。':'同一橫坐標下，R 與直線 PQ 的縱向距離為 '+Math.abs(deviation)+'。')+'直線 PQ 的斜率是 '+m+'。令 y=0，得到 x = '+intercept+' ÷ '+(-m)+'；令 x=0，得到 y = '+intercept+'。',
       (deviation===0?'R lies on PQ.':'R lies '+Math.abs(deviation)+' units vertically away from PQ.')+' The slope of PQ is '+m+'. Setting y=0 gives x = '+intercept+' ÷ '+(-m)+'; setting x=0 gives y = '+intercept+'.'],{P:p,Q:t,R:r3},['PQ']);
    const h=pick(1,5),v=pick(2,6),anchor=[pick(1,5),pick(1,7)],target=[anchor[1]*v+h*anchor[0],v];
    const four=problem(3,['以四分一轉構造垂線','Construct a perpendicular by a quarter-turn'],
      ['直線的斜率是 '+v+' ÷ '+h+'。經過 P = '+point(anchor)+' 作它的垂線。寫出垂線上另一點的坐標，以及垂線的 y 截距。',
       'A line has slope '+v+' ÷ '+h+'. Construct its perpendicular through P = '+point(anchor)+'. Give any second point on that perpendicular and its y-intercept.'],
      [['另一點','Second point'],['y 截距','y-intercept']],
      r=>T.isSecondPoint(r[0],anchor,[v,-h])&&(ratio(r[1],...target)||T.samePair(r[1],[0,target])),
      ['垂線可採用步長 ('+v+', −'+h+')。例如另一點是 '+point(G.add(anchor,[v,-h]))+'，從 P 回推到 y 軸，截距為 '+target[0]+' ÷ '+target[1]+'。',
       'A perpendicular step is ('+v+', −'+h+'). One point is '+point(G.add(anchor,[v,-h]))+'. Extending the line back to the y-axis gives '+target[0]+' ÷ '+target[1]+'.'],{P:anchor,A:[0,0],B:[h,v]},['AB']);
    const u=[pick(2,5),pick(1,4)],side=pick(0,1)?1:2,z=[-u[1]*side,u[0]*side],B=G.add(a,u),C0=G.add(B,z),D=G.add(a,z),mid=G.midpoint(a,C0);
    const five=problem(4,['用對角線及斜率辨認四邊形','Classify a quadrilateral using diagonals and slopes'],
      ['平行四邊形的相鄰頂點依次為 A = '+point(a)+'、B = '+point(B)+'、C = '+point(C0)+'。求 AC 中點和 D。比較相鄰邊，選最具體的分類：正方形 S 或其餘長方形 R。',
       'Three consecutive vertices of parallelogram ABCD are A = '+point(a)+', B = '+point(B)+', C = '+point(C0)+'. Find the midpoint of AC and vertex D. Use the adjacent sides to classify it as a square (S) or another rectangle (R).'],
      [['AC 中點','Midpoint of AC'],['D','D'],['S / R','S / R']],
      r=>T.samePair(r[0],mid)&&T.samePair(r[1],D)&&normal(r[2])===(side===1?'S':'R'),
      ['兩條對角線的中點均是 '+point(mid)+'，故 D = '+point(D)+'。相鄰邊成直角，並且長度'+(side===1?'相等，得 S。':'不同，得 R。'),
       'Both diagonals have midpoint '+point(mid)+', giving D = '+point(D)+'. Adjacent sides meet at right angles and have '+(side===1?'equal lengths, so choose S.':'different lengths, so choose R.')],{A:a,B,C:C0},['AB','BC','AC']);
    const f=pick(1,5),g=pick(2,7),xx=pick(-4,3),A6=[xx-2*f,f*k],B6=[xx+2*g,-g*k];
    const six=problem(4,['以坐標軸定內分比','An internal ratio at an axis'],
      ['A = '+point(A6)+'，B = '+point(B6)+'，AB 與 x 軸交於 P。求 AP ÷ PB 及 P 的坐標。',
       'A = '+point(A6)+' and B = '+point(B6)+'. Their segment crosses the x-axis at P. Find AP ÷ PB and P.'],
      [['AP ÷ PB','AP ÷ PB'],['P','P']],r=>ratio(r[0],f,g)&&T.samePair(r[1],[xx,0]),
      ['兩端的豎直距離之比為 '+f+' ∶ '+g+'。按此內分 AB，得 P = '+point([xx,0])+'。',
       'The two vertical distances are in the ratio '+f+' ∶ '+g+'. The matching internal point is P = '+point([xx,0])+'.'],{A:A6,B:B6},['AB']);
    const p1=a.map((n,i)=>[2*n+b[i],3]),p2=a.map((n,i)=>[n+2*b[i],3]);
    const seven=problem(4,['按次序三等分','Trisection in order'],
      ['從 A = '+point(a)+' 出發到 B = '+point(b)+'，依次寫出兩個三等分點的準確坐標。',
       'Starting at A = '+point(a)+' and moving towards B = '+point(b)+', give the two exact trisection points in order.'],
      [['首點','First point'],['次點','Second point']],r=>T.samePair(r[0],p1)&&T.samePair(r[1],p2),
      ['起點是 A，在兩坐標上分別加上 B − A 的三分之一、三分之二。','Add one third and then two thirds of B − A to the corresponding coordinates of A.'],{A:a,B:b},['AB']);
    const X=pick(-8,-1),Y=pick(1,9);
    const eight=problem(3,['兩條坐標方向的直線','Axis-parallel directions'],
      ['考慮直線 x = '+X+' 及 y = '+Y+'。寫出交點，再說明兩者平行（P）或垂直（T），以及能否計算兩斜率的乘積（Y 或 N）。',
       'Consider x = '+X+' and y = '+Y+'. Give their intersection, decide whether the lines are parallel (P) or perpendicular (T), and state whether a numerical product of their slopes exists (Y or N).'],
      [['交點','Intersection'],['P / T','P / T'],['可計算（Y/N）','Product exists (Y/N)']],
      r=>T.samePair(r[0],[X,Y])&&normal(r[1])==='T'&&['N','NO','否'].includes(normal(r[2])),
      ['兩線於 '+point([X,Y])+' 垂直相交。x 不變的直線斜率未定義，另一條的斜率為 0。',
       'The lines meet perpendicularly at '+point([X,Y])+'. The constant-x line has undefined slope and the other has zero slope.']);
    eight.q.figure=u=>{
      const v=G.frame(219,125,10);
      return u.svg(G.grid(v,-14,14,-9,11)+G.line(v,[X,-9],[X,11],C.teal,3)+G.line(v,[-14,Y],[14,Y],C.purple,3),
        ['垂直及水平的兩條已知直線','The two given coordinate lines'],430,235);
    };
    return [one,two,three,four,five,six,seven,eight];
  }
  root.S3CoordinatesMock=mock;
  if(typeof module!=='undefined'&&module.exports)module.exports=mock;
})(globalThis);
