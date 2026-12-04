(function(root){
  'use strict';
  const N=root.SchoolNumbers,G=root.S1Planar,M=root.MathRenderer;
  const b=(zh,en)=>[zh,en],eq=(value,n,d=1)=>N.same(N.parse(value),N.frac(n,d));
  const numeral=n=>String(n).replace('-','−');
  function product(x,y){
    const factor=k=>k?'(<i>x</i> '+(k<0?'− ':'+ ')+Math.abs(k)+')':'<i>x</i>';
    return factor(x)+factor(y);
  }
  function item(section,topic,prompt,fields,check,solution,figure){
    return {source:'upper',info:{section:'1.'+section,topic},q:{prompt,fields,solution,figure,grade:xs=>Array.isArray(xs)&&xs.length===fields.length&&check(xs)}};
  }
  function mock(rng=Math.random){
    const r=(a,b)=>G.integer(rng,a,b),items=[];
    const p=r(1,8),block=String(r(1,98)).padStart(2,'0'),n=99*p+Number(block),d=990;
    items.push(item(1,b('循環小數的值','Exact recurring decimal'),b('將圖中的數寫成整數之比，並求 990 倍該數的值。','Write the displayed number as an integer ratio, then give its value multiplied by 990.'),
      [b('分數','Fraction'),b('乘積','Product')],v=>eq(v[0],n,d)&&eq(v[1],n),
      b('用 1000x 減去 10x 消去循環尾數，得 990x = '+n+'。','Subtract 10x from 1000x to cancel the recurring tail: 990x = '+n+'.'),
      u=>u.math('x = 0.'+p+'<span class="s4-repetend">'+block+'</span>')));
    const a=r(2,5),x=r(-4,5),c=r(-7,7),y=x*x+a*x-c;
    items.push(item(2,b('在原方程驗根','Test an original equation'),b('已知 x = '+numeral(x)+' 是圖中方程的根。求 k，並寫出代入後兩邊的共同數值。','Given that x = '+numeral(x)+' is a root of the displayed equation, find k and the common value of the two sides.'),
      [['k','k'],b('共同數值','Common value')],v=>eq(v[0],y)&&eq(v[1],y+c),b('原左方為 '+(y+c)+'。從它減去已知的常數，即得 k = '+y+'。','The original left side equals '+(y+c)+'. Subtract the known constant to get k = '+y+'.'),
      u=>u.math('<i>x</i>(<i>x</i> + '+a+') = <i>k</i> '+(c<0?'− '+Math.abs(c):'+ '+c))));
    const keep=r(2,8),lost=-r(1,6);
    items.push(item(3,b('共同因子與失根','A lost root after division'),b('有人在等式兩邊約去共同因式，得到一個根。依次填入保留的根及遺失的根。','After dividing both sides by the common factor, a pupil finds one root. Give the retained root, then the root lost in division.'),
      [b('保留的根','Retained root'),b('遺失的根','Lost root')],v=>eq(v[0],keep)&&eq(v[1],lost),b('共同因子可為零。兩個根 '+keep+' 和 '+numeral(lost)+' 都滿足原式。','The cancelled factor can equal zero. Both '+keep+' and '+numeral(lost)+' satisfy the original equation.'),
      u=>u.math(product(0,-lost)+' = '+keep+'(<i>x</i> + '+(-lost)+')')));
    const i=r(2,6),j=r(1,5),scale=(r(0,1)?1:-1)*r(1,3),aa=scale,bb=(i-j)*scale,cc=-i*j*scale;
    items.push(item(4,b('公式的帶符號分支','Signed formula branches'),b('依次求 +√D 和 −√D 所給的根。圖中使用一般形式的係數。','Using the displayed coefficients in standard form, give the root for +√D, then the root for −√D.'),
      [b('正號分支','Plus branch'),b('負號分支','Minus branch')],v=>eq(v[0],aa>0?j:-i)&&eq(v[1],aa>0?-i:j),b('兩根為 '+numeral(-i)+' 和 '+j+'。用分母 2a 的符號判定分支次序。','The roots are '+numeral(-i)+' and '+j+'. The sign of 2a determines the branch order.'),
      u=>u.math('a = '+numeral(aa)+'　 b = '+numeral(bb)+'　 c = '+numeral(cc))));
    const m=r(1,6),lead=r(1,5),k0=lead*m*m;
    items.push(item(5,b('重根的臨界值','Boundary for a repeated root'),b('求 k 令所示方程有重根，再求重根本身。','Find k for a repeated root and give that root.'),
      [['k','k'],b('重根','Repeated root')],v=>eq(v[0],k0)&&eq(v[1],m),b('判別式為零時 k = '+k0+'；兩個分支同為 '+m+'。','Zero discriminant gives k = '+k0+' and both branches equal '+m+'.'),
      u=>u.math((lead===1?'':String(lead))+'<i>x</i><sup>2</sup> − '+2*lead*m+'<i>x</i> + <i>k</i> = 0')));
    const sr=r(2,6),fr=r(1,5),other=-r(1,7);
    items.push(item(6,b('由指定根構造方程','Construct from roots'),b('已知兩根如圖。寫出任一套整數係數 a、b、c，使 ax² + bx + c = 0 有這兩根。','For the roots shown, enter any integer coefficients a, b, c giving a quadratic with exactly these roots.'),
      [['a','a'],['b','b'],['c','c']],v=>{const vals=v.map(N.parse);if(vals.some(x=>!x||x[1]!==1n)||!vals[0][0])return false;const [a,b,c]=vals.map(x=>x[0]);return b*BigInt(sr)===-a*BigInt(fr+other*sr)&&c*BigInt(sr)===a*BigInt(fr*other);},
      b('用 (分母 × x − 分子) 和 (x − 第二根) 相乘。任一非零整數倍也有相同的根。','Multiply (denominator × x − numerator) by (x − second root). Any nonzero integer multiple has the same roots.'),
      u=>u.math('<i>x</i><sub>1</sub> = '+M.fraction(fr,sr)+'　,　<i>x</i><sub>2</sub> = '+numeral(other))));
    const L=r(8,13),W=r(5,8),width=r(1,3),area=(L+2*width)*(W+2*width)-L*W;
    items.push(item(7,b('外圍等闊小路','Uniform outside path'),b('一個 '+L+' m × '+W+' m 的長方形花圃四周鋪等闊小路，小路面積 '+area+' m²。求小路闊度及花圃連小路的總面積。','A rectangular bed measures '+L+' m by '+W+' m and is surrounded by a uniform path of area '+area+' m². Find the width of the path and the combined area.'),
      [b('闊度（m）','Width (m)'),b('總面積（m²）','Combined area (m²)')],v=>eq(v[0],width)&&eq(v[1],L*W+area),b('外框每邊比原來多兩段闊度。可行解是 '+width+' m，總面積 '+(L*W+area)+' m²。','Each outside dimension gains two widths. The admissible solution is '+width+' m and the combined area is '+(L*W+area)+' m².'),
      u=>{const k=9,w=(L+2*width)*k,h=(W+2*width)*k;return u.svg('<rect x="12" y="12" width="'+w+'" height="'+h+'" fill="#d5ebe9" stroke="#18736a"/><rect x="'+(12+width*k)+'" y="'+(12+width*k)+'" width="'+(L*k)+'" height="'+(W*k)+'" fill="white" stroke="#24334b"/><text x="'+(12+w/2)+'" y="'+(15+h/2)+'" text-anchor="middle">'+L+' m × '+W+' m</text>',b('花圃與外圍小路','Bed and surrounding path'),w+24,h+24);}));
    const digit=r(2,6),candidates=[-digit-1,digit],prod=digit*(digit+1);
    items.push(item(7,b('整數根與情境限制','Integer roots and restrictions'),b('兩個連續整數的乘積為 '+prod+'。找出較小整數所有可能的值，以逗號分隔。若兩數都須為正，再給出可行的較小值。','Two consecutive integers have product '+prod+'. List every possible smaller integer, separated by commas. If both integers must be positive, also give the admissible smaller value.'),
      [b('所有較小值','Every smaller value'),b('正整數情況','Positive case')],v=>{const entries=String(v[0]).split(/[,，、]/).map(N.parse);return entries.length===2&&candidates.every(n=>entries.some(e=>N.same(e,N.frac(n))))&&eq(v[1],digit);},
      b('x(x+1) 的兩組整數解各有不同符號。正整數限制下只剩 '+digit+'。','The two possible consecutive pairs have opposite signs. The positivity restriction leaves '+digit+'.')));
    return items;
  }
  root.S4QuadraticMock=mock;if(typeof module!=='undefined'&&module.exports)module.exports=mock;
})(globalThis);
