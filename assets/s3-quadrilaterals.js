(function(root){
  'use strict';
  const G=root.S1Planar;
  const sections=[
    ['5.1-quadrilateral-basics',['四邊形的基本概念','Quadrilateral basics']],
    ['5.2-parallelogram-properties',['平行四邊形的性質','Properties of parallelograms']],
    ['5.3-parallelogram-conditions',['平行四邊形的判定','Conditions for a parallelogram']],
    ['5.4-rhombuses-rectangles-squares',['菱形、長方形與正方形','Rhombuses, rectangles and squares']],
    ['5.5-parallelogram-proofs',['平行四邊形的進一步證明','Proofs with parallelograms']],
    ['5.6-midpoint-intercept-theorems',['中點定理及截線定理','Midpoint and intercept theorems']]
  ].map(([path,title],i)=>({...root.S3QuadSections?.[i+1],number:i+1,path,title}));
  const pair=s=>String(s).toUpperCase().trim().replace(/^[△∆]/,'').split('').sort().join('');
  const splitPairs=s=>String(s).toUpperCase().match(/[A-Z]{2}/g)?.map(pair).sort().join(',')||'';
  const diagram=G.labelledFigure;
  function chapterMock(random=Math.random){
    const int=(a,b)=>G.integer(random,a,b);
    const question=(section,topic,q)=>({source:'upper',q,info:{section:'5.'+section,topic}});
    const names=['WXYZ','JKLM','PQRS','ABCD'][int(0,3)], [a,b,c,d]=names;
    const l=int(6,10),h=int(3,6),offset=int(1,3);
    const p={[a]:[0,0],[b]:[l,0],[c]:[l-1,h],[d]:[offset,h+1]};
    const first=question(1,['對邊與對角線','Opposite sides and diagonals'],{
      prompt:['四邊形各頂點依邊界順序命名。找出 '+a+d+' 的對邊和兩條對角線。','Vertices follow the boundary of the quadrilateral. Name the side opposite '+a+d+' and both diagonals.'],
      figure:u=>diagram(u,['四邊形','Quadrilateral'],p,[names],[]),
      fields:[['對邊','Opposite side'],['兩條對角線（以逗號分隔）','Both diagonals (comma-separated)']],
      grade:r=>Array.isArray(r)&&pair(r[0])===pair(b+c)&&splitPairs(r[1])===splitPairs(a+c+','+b+d)&&/^[A-Z]{2}\s*[,，、; ]\s*[A-Z]{2}$/i.test(String(r[1]).trim()),
      solution:[b+c+' 是對邊。連接不相鄰頂點得 '+a+c+' 與 '+b+d+'。',b+c+' is the opposite side. Join nonadjacent vertices to get '+a+c+' and '+b+d+'.']
    });
    const half=int(4,16)/2, full=2*int(3,8), theta=G.direction(int(55,76));
    const v=G.mul(theta,full/2);
    const q={P:[-half,0],Q:G.mul(v,-1),R:[half,0],S:v,T:[0,0]};
    const second=question(2,['對角線的中點','Midpoints of diagonals'],{
      prompt:['平行四邊形 PQRS 的兩條對角線交於 T。已知 PT = '+half+' cm，QS = '+full+' cm。求 PR 和 QT。','The diagonals of parallelogram PQRS meet at T. Given PT = '+half+' cm and QS = '+full+' cm, find PR and QT.'],
      figure:u=>diagram(u,['平行四邊形及其對角線','Parallelogram and diagonals'],q,['PQRS'],['PR','QS']),
      fields:[['PR（cm）','PR (cm)'],['QT（cm）','QT (cm)']],grade:r=>Array.isArray(r)&&G.gradeNumber(r[0],2*half)&&G.gradeNumber(r[1],full/2),
      solution:['T 把每一條對角線各自平分。PR = '+2*half+' cm，QT = '+full/2+' cm。','T bisects each diagonal. PR = '+2*half+' cm and QT = '+full/2+' cm.']
    });
    const base=int(7,14), inset=int(1,3), top=base-2*inset, altitude=int(3,7);
    const third=question(3,['充分條件與反例','Sufficient conditions and counterexamples'],{
      prompt:['已知 AB ∥ DC、AD = BC。用圖中現有尺寸說明這些條件不足以保證平行四邊形。保持下底，若要以同一對邊平行且等長的條件證明，DC 應改為多長？',
        'AB ∥ DC and AD = BC. Use the current dimensions to show why those facts are insufficient. Keeping AB fixed, what length should DC have for one opposite pair to be both parallel and equal?'],
      figure:u=>diagram(u,['等腰梯形','Isosceles trapezium'],{A:[0,0],B:[base,0],C:[base-inset,altitude],D:[inset,altitude]},['ABCD'],[],[['A','D',1],['B','C',1]])+u.math('AB = '+base+' cm　 DC = '+top+' cm'),
      fields:[['目前 AB − DC（cm）','Current AB − DC (cm)'],['所需的 DC（cm）','Required DC (cm)']],
      grade:r=>Array.isArray(r)&&G.gradeNumber(r[0],base-top)&&G.gradeNumber(r[1],base),
      solution:['相等及平行的條件原先分屬兩對邊。AB 比 DC 長 '+(base-top)+' cm。令 DC = '+base+' cm，同一對邊便兼備兩項條件。','The givens refer to different pairs. AB exceeds DC by '+(base-top)+' cm. Set DC to '+base+' cm to make one pair both parallel and equal.']
    });
    const [x,y,z]=[[3,4,5],[5,12,13],[8,15,17],[7,24,25]][int(0,3)],k=int(1,4);
    const l1=x*k,l2=y*k;
    const fourth=question(4,['由對角線求菱形周界','Rhombus perimeter from diagonals'],{
      prompt:['菱形兩條對角線長 '+2*l1+' cm 和 '+2*l2+' cm。求周界（cm）。','A rhombus has diagonals of '+2*l1+' cm and '+2*l2+' cm. Find its perimeter (cm).'],
      figure:u=>diagram(u,['菱形及對角線','Rhombus and diagonals'],{A:[-l2,0],B:[0,l1],C:[l2,0],D:[0,-l1],O:[0,0]},['ABCD'],['AC','BD']),
      grade:r=>G.gradeNumber(r,4*z*k),solution:['半對角線 '+l1+'、'+l2+' 是直角三角形兩直角邊。每邊 '+z*k+' cm，周界 '+4*z*k+' cm。','The half-diagonals '+l1+' and '+l2+' form perpendicular legs. Each side is '+z*k+' cm and the perimeter is '+4*z*k+' cm.']
    });
    const side=int(7,15),off=int(1,Math.floor((side-1)/2)),shear=int(1,4);
    const fifth=question(5,['以子線段證明平行四邊形','A proof using subsegments'],{
      prompt:['KLMN 是平行四邊形，KL = '+side+' cm，LX = NY = '+off+' cm。比較四邊形 KXYN 和 KXMY。填上 KX 的長度，並指出 KXMY 中與 KX 等長且平行的對邊。',
        'KLMN is a parallelogram, KL = '+side+' cm and LX = NY = '+off+' cm. Compare KXYN and KXMY. Find KX and name the opposite side of KXMY which is both equal and parallel to KX.'],
      figure:u=>diagram(u,['在一對對邊取點','Points on opposite sides'],{K:[0,0],L:[side,0],M:[side+shear,5],N:[shear,5],X:[side-off,0],Y:[shear+off,5]},['KLMN'],['XY','XM','KY'],[['L','X',1],['N','Y',1]]),
      fields:[['KX（cm）','KX (cm)'],['等長且平行的對邊','Equal and parallel opposite side']],
      grade:r=>Array.isArray(r)&&G.gradeNumber(r[0],side-off)&&pair(r[1])==='MY',
      solution:['KX = KL − LX = '+(side-off)+' cm，MY = MN − NY 亦相等，且 KX ∥ MY，所以 KXMY 是平行四邊形。KXYN 的對邊 KX 和 YN 長度不同。','KX = KL − LX = '+(side-off)+' cm = MN − NY = MY. The segments are also parallel, proving KXMY is a parallelogram. In KXYN, KX and YN differ.']
    });
    const rv=int(3,14)/2,st=int(6,14);
    const R=[0,0],T=[2*rv,0],S=G.add(T,G.mul(G.direction(int(83,114)),st));
    const sixth=question(6,['截線與中點定理','Intercept and midpoint theorems'],{
      prompt:['U 是 RS 的中點，V 在 RT 上，UV ∥ ST。RV = '+rv+' cm，ST = '+st+' cm。求 RT 和 UV。',
        'U is the midpoint of RS, V lies on RT, and UV ∥ ST. Given RV = '+rv+' cm and ST = '+st+' cm, find RT and UV.'],
      figure:u=>diagram(u,['穿過中點的平行線','A parallel through a midpoint'],{R,S,T,U:G.midpoint(R,S),V:G.midpoint(R,T)},['RST'],['UV'],[['R','U',1],['U','S',1]]),
      fields:[['RT（cm）','RT (cm)'],['UV（cm）','UV (cm)']],grade:r=>Array.isArray(r)&&G.gradeNumber(r[0],2*rv)&&G.gradeNumber(r[1],st/2),
      solution:['過 U 的平行線平分 RT，故 RT = '+2*rv+' cm。連結兩邊中點，UV = '+st/2+' cm。','The parallel through U bisects RT, giving RT = '+2*rv+' cm. The mid-segment then has length '+st/2+' cm.']
    });
    return [first,second,third,fourth,fifth,sixth];
  }
  root.FormLabs ||= {};root.FormLabs.s3 ||= {};
  root.FormLabs.s3[5]={sections,chapterMock};
  if(typeof module!=='undefined'&&module.exports)module.exports=root.FormLabs.s3[5];
})(globalThis);
