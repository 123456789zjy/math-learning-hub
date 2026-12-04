(function (root) {
  const M=root.MathRenderer, G=root.S1Planar, D=root.SchoolDecimal;
  const sections=[
    ['2.1-positive-indices',['正整數指數定律','Laws of Positive Integral Indices']],
    ['2.2-zero-negative-indices',['零及負整數指數','Zero and Negative Integral Indices']],
    ['2.3-scientific-notation',['科學記數法及其應用','Scientific Notation and Its Applications']],
    ['2.4-numeral-systems',['不同的記數系統','Different Numeral Systems']],
    ['2.5-base-conversion',['不同記數系統之間的轉換','Conversion between Numeral Systems']]
  ].map(([path,title],i)=>({...root.S3IndexSections?.[i+1],number:i+1,path,title}));
  const intField = (raw, n) => /^[-+]?\d+$/.test(String(raw).normalize('NFKC').trim().replace('−','-')) &&
    Number(String(raw).normalize('NFKC').trim().replace('−','-'))===n;
  function chapterMock(random=Math.random) {
    const int=(a,b)=>G.integer(random,a,b);
    const wrap=(index,topic,q)=>({source:'upper',q,info:{section:'2.'+index,topic}});
    const v=letter=>M.variable(letter);
    const a=int(2,5),m=int(2,4),n=int(2,4),k=int(1,5),c=(-a)**n,exp=m*n+k;
    const first=wrap(1,['整組乘方','Power of a group'],{
      prompt:['化簡成單項式，分別寫出係數及 r 的指數。','Simplify to a monomial. Enter its coefficient and its index of r.'],
      figure:u=>u.math(M.power('(−'+a+M.power(v('r'),m)+')',n)+' × '+M.power(v('r'),k)),
      fields:[['係數','Coefficient'],['r 的指數','Index of r']], grade:r=>Array.isArray(r)&&intField(r[0],c)&&intField(r[1],exp),
      solution:['括號整組乘方後，係數為 '+G.number(c)+'。r 的指數為 '+m+' × '+n+' + '+k+' = '+exp+'。',
        'The whole bracket is raised to the power, giving coefficient '+G.number(c)+'. The index of r is '+m+' × '+n+' + '+k+' = '+exp+'.']
    });
    const d=int(2,5),j=int(2,4),p=int(1,4),t=int(2,3);
    const second=wrap(2,['以正整數指數改寫','Rewriting with positive indices'],{
      prompt:['a、b 均非零。用右方的正指數形式寫出左式，求 P、C、Q。','Both a and b are nonzero. Write the left side in the indicated positive-index form. Find P, C and Q.'],
      figure:u=>u.math(M.power('('+d+M.power(v('a'),'−'+j)+M.power(v('b'),p)+')','−'+t)+' = '+
        M.fraction(M.power(v('a'),'P'),'C'+M.power(v('b'),'Q'))),
      fields:[['指數 P','Index P'],['分母係數 C','Denominator coefficient C'],['指數 Q','Index Q']],
      grade:r=>Array.isArray(r)&&[j*t,d**t,p*t].every((x,i)=>intField(r[i],x)),
      solution:['取倒數，再把括號內每項乘方，得 P = '+j*t+'，C = '+d**t+'，Q = '+p*t+'。',
        'Take the reciprocal and raise every factor to the power. P = '+j*t+', C = '+d**t+', Q = '+p*t+'.']
    });
    const sci=root.S3IndexSections[3];
    const third=wrap(3,['有效數字與進位','Rounding across a decade'],sci.generate(random,1,'carry'));
    const pitch=int(2,9),hundreds=int(2,9),len=pitch*hundreds;
    const fourth=wrap(3,['長度與標距','Interval count'],{
      prompt:['將以下膠帶按圖示長度等分。求段數，以科學記數法表示，準確至兩位有效數字。',
        'Cut the tape into the indicated equal lengths. Give the number of pieces in scientific notation to two significant figures.'],
      figure:u=>u.math(D.format(BigInt(len),-1)+' m ÷ ('+pitch+' × '+M.power('10','−3')+' m)'),
      fields:[['係數（兩位有效數字）','Coefficient (2 s.f.)'],['十的指數','Exponent of ten']],
      grade:r=>Array.isArray(r)&&D.hasPrecision(r[0],String(hundreds)+'.0','significant',2)&&intField(r[1],2),
      solution:['總長除以每段長度為 '+hundreds*100+'。保留兩位有效數字，係數應寫成 '+hundreds+'.0，指數為 2。',
        'Length divided by length per piece is '+hundreds*100+'. Write the coefficient as '+hundreds+'.0 and the exponent as 2.']
    });
    const top=int(2,5),gap=int(1,3),middle=int(0,top-1);
    const numeral=((2**top+2**middle).toString(2))+'.'+'0'.repeat(gap-1)+'1';
    const fifth=wrap(4,['二進制位值','Binary place values'],{
      prompt:['根據位值，輸入二進制數。','Use the place values to write the binary numeral.'],
      figure:u=>u.math([top,middle,-gap].map(p=>M.power('2',G.number(p))).join(' + ')),
      grade:r=>{const raw=String(r).normalize('NFKC').trim();return /^[01]+\.[01]+$/.test(raw)&&raw.replace(/^0+(?=1)/,'').replace(/0+$/,'')===numeral;},
      solution:['在各指定次方的位置寫 1，其餘寫 0，所得為 '+numeral+'₂。','Place a 1 in each specified column and 0 elsewhere to obtain '+numeral+'₂.']
    });
    const left=int(19,96),delta=int(-1,1),right=left+delta,sign=delta===0?'=':delta>0?'<':'>';
    const sixth=wrap(5,['比較不同進位制的數','Comparing numbers in two bases'],{
      prompt:['填上關係符號，再輸入兩數中較大的十進制值。若相等，輸入共同值。','Enter the comparison sign, then the larger denary value. If equal, enter their common value.'],
      figure:u=>u.math(left.toString(2)+'<sub>2</sub> □ '+right+'<sub>10</sub>'),
      fields:[['符號','Sign'],['十進制值','Denary value']],
      grade:r=>Array.isArray(r)&&String(r[0]).normalize('NFKC').trim()===sign&&intField(r[1],Math.max(left,right)),
      solution:['將二進制的 1 所在位值相加得 '+left+'，與 '+right+' 比較。','Sum the places containing a binary 1 to get '+left+' and compare it with '+right+'.']
    });
    return [first,second,third,fourth,fifth,sixth];
  }
  root.FormLabs ||= {};
  root.FormLabs.s3 ||= {};
  root.FormLabs.s3[2]={sections,chapterMock};
  if(typeof module!=='undefined'&&module.exports)module.exports=root.FormLabs.s3[2];
})(globalThis);
