(function(root){
  'use strict';
  const G=root.S1Planar,N=root.SchoolNumbers,M=root.MathRenderer;
  const item=(section,topic,q)=>({source:'upper',q,info:{section:'7.'+section,topic}});
  const id=(x,key)=>String(x??'').normalize('NFKC').trim().toUpperCase()===key;
  const fraction=(value,n,d)=>N.same(N.parse(value),N.frac(n,d));
  const qty=(x,val)=>G.gradeNumber(x,val);
  const angle=(x,val)=>qty(String(x).trim().replace(/°$/,''),val);
  function chapterMock(rng=Math.random){
    const draw=(a,b)=>G.integer(rng,a,b), rotate=draw(-28,26);
    const triples=[[3,4,5],[5,12,13],[8,15,17],[7,24,25]];
    function triangle(adj,opp){
      const raw={A:[0,0],B:[adj,0],C:[adj,opp]};
      const p=Object.fromEntries(Object.entries(raw).map(([k,val])=>[k,G.rotate(val,rotate)]));
      return u=>G.labelledFigure(u,['在 A 標記銳角的直角三角形','Right triangle with acute angle marked at A'],p,['ABC'],[],[],
        v=>G.right(v,p.B,rotate+90,8/v.scale)+G.arc(v,p.A,rotate,G.degrees(Math.atan2(opp,adj)),14/v.scale,G.colors.orange));
    }
    const [m,n]=[draw(2,5),draw(1,3)],swap=draw(0,1);
    const firstLeg=[6*m,10*m],secondLeg=[8*n,12*n];
    const [one,two]=swap?[secondLeg,firstLeg]:[firstLeg,secondLeg],letter=swap?'X':'Y';
    const off=one[1]+5;
    const compareFigure=u=>G.labelledFigure(u,['比較 X、Y 兩角','Compare the angles at X and Y'],
      {X:[0,0],J:[one[1],0],K:[one[1],one[0]],Y:[off,0],L:[off+two[1],0],M:[off+two[1],two[0]]},
      ['XJK','YLM'],[],[],v=>G.right(v,[one[1],0],90,7/v.scale)+G.right(v,[off+two[1],0],90,7/v.scale));
    const first=item(1,['同一個比比較角度','Compare angles using the same ratio'],{
      figure:compareFigure,prompt:['對 ∠X，對邊與鄰邊長依次是 '+one.join('、')+'；對 ∠Y，兩長依次是 '+two.join('、')+'。寫出較大角的字母及它的正切值，並說明受支持的方向：銳角越大，正切越大（↑）或越小（↓）？',
        'For X the opposite and adjacent legs measure '+one.join(', ')+'. For Y they measure '+two.join(', ')+'. Name the larger acute angle and its tangent. Does tangent increase (↑) or decrease (↓) as an acute angle grows?'],
      fields:[['較大的角','Larger angle'],['正切','Tangent'],['↑ / ↓','↑ / ↓']],
      grade:r=>Array.isArray(r)&&id(r[0],letter)&&fraction(r[1],2,3)&&['↑','UP','INCREASE','INCREASES','遞增','增大','增加'].includes(String(r[2]).trim().toUpperCase()),
      solution:['2 ÷ 3 大於 3 ÷ 5。銳角的正切隨角增大，所以 ∠'+letter+' 較大。','Two thirds exceeds three fifths. Tangent increases over the acute interval, so ∠'+letter+' is larger.']
    });
    const [b,a,c]=triples[draw(0,3)],k=draw(1,5);
    const second=item(2,['重建直角三角形','Reconstruct a right triangle'],{
      figure:triangle(a*k,b*k),prompt:['∠B = 90°，AC = '+c*k+'，AB = '+a*k+'。不用先求角度，求 BC、sin A 及 tan A。',
        'Angle B is right, AC = '+c*k+' and AB = '+a*k+'. Find BC, sin A and tan A without first finding the angle.'],
      fields:[['BC','BC'],['sin A','sin A'],['tan A','tan A']],grade:r=>Array.isArray(r)&&qty(r[0],b*k)&&fraction(r[1],b,c)&&fraction(r[2],b,a),
      solution:['BC = '+b*k+'，sin A = '+b+' ÷ '+c+'，tan A = '+b+' ÷ '+a+'。','BC = '+b*k+', sin A = '+b+' ÷ '+c+', and tan A = '+b+' ÷ '+a+'.']
    });
    const half=draw(3,12),h=half*Math.sqrt(3);
    const third=item(3,['從等邊三角形求準確值','Exact values from an equilateral triangle'],{
      figure:u=>G.labelledFigure(u,['等邊三角形與中線','An equilateral triangle and its median'],{A:[0,h],B:[-half,0],C:[half,0],M:[0,0]},['ABC'],['AM'],[['A','B',1],['A','C',1],['B','C',1]],v=>G.right(v,[0,0],0,8/v.scale)),
      prompt:['等邊三角形每邊長 '+2*half+' cm。AM 垂直平分 BC。求 ∠BAM、AM 的準確長度及 tan ∠BAM。',
        'Each side of an equilateral triangle measures '+2*half+' cm. AM bisects BC perpendicularly. Find angle BAM, the exact length AM and tan ∠BAM.'],
      fields:[['∠BAM（°）','∠BAM (°)'],['AM（cm）','AM (cm)'],['tan ∠BAM','tan ∠BAM']],
      grade:r=>Array.isArray(r)&&angle(r[0],30)&&N.matchesPositiveRoot(String(r[1]).trim().replace(/\s*(?:cm|厘米)$/i,''),3*half*half)&&N.matchesPositiveRoot(r[2],N.frac(1,3)),
      solution:['AM 把 60° 分成兩半。半底是 '+half+'，AM = '+half+'√3，所以 tan 30° = 1 ÷ √3。','AM halves a 60° angle. The half-base is '+half+' and the altitude '+half+'√3, giving tan 30° = 1 ÷ √3.']
    });
    const ad=draw(2,9),hy=draw(ad+1,ad+6),op=hy*hy-ad*ad;
    const fourth=item(4,['由餘弦求平方比','Squared ratios from cosine'],{
      figure:triangle(ad,Math.sqrt(op)),prompt:['cos A = '+ad+' ÷ '+hy+'，A 為銳角。求 sin²A 和 tan²A 的準確值。','Given cos A = '+ad+' ÷ '+hy+' for acute A, find sin²A and tan²A exactly.'],
      fields:[['sin²A','sin²A'],['tan²A','tan²A']],grade:r=>Array.isArray(r)&&fraction(r[0],op,hy*hy)&&fraction(r[1],op,ad*ad),
      solution:['以 1 減去 cos²A 得 sin²A = '+op+' ÷ '+hy*hy+'。再除以 cos²A，得 tan²A = '+op+' ÷ '+ad*ad+'。',
        'Subtract cos²A from 1 to get sin²A = '+op+' ÷ '+hy*hy+'. Divide by cos²A to find tan²A = '+op+' ÷ '+ad*ad+'.']
    });
    const t=draw(14,43);
    const fifth=item(5,['倒數與唯一銳角','Reciprocal tangents and uniqueness'],{
      prompt:['銳角 u = '+t+'°，tan u × tan v = 1。求銳角 v。用代號 R（正切互為倒數）或 E（正切相等）寫出所用關係。最後用 I（正切嚴格遞增）或 P（週期性）解釋為何銳角答案唯一。',
        'For acute angles u and v, u = '+t+'° and tan u × tan v = 1. Find v. Identify the relation using R (reciprocal tangents) or E (equal tangents) and justify uniqueness using I (strict increase) or P (periodicity).'],
      fields:[['v（°）','v (°)'],['關係代號','Relation code'],['唯一性理由','Reason for uniqueness']],
      grade:r=>Array.isArray(r)&&angle(r[0],90-t)&&id(r[1],'R')&&id(r[2],'I'),
      solution:['v = '+(90-t)+'°。互餘角的正切互為倒數，正切在銳角範圍嚴格遞增。','v = '+(90-t)+'°. Complementary tangents are reciprocal and strict increase ensures uniqueness.']
    });
    const d=draw(11,41),e=90-d;
    const sixth=item(5,['兩個互餘角算式','Two complementary expressions'],{
      prompt:['求 cos²'+d+'° − sin²'+e+'° 和 tan '+d+'° × tan '+e+'°。對第一式用代號 E（兩個三角比相等）或 R（兩個三角比互為倒數）解釋，再對第二式選代號。',
        'Evaluate cos²'+d+'° − sin²'+e+'° and tan '+d+'° × tan '+e+'°. For each result give its reason using E (equal ratios) or R (reciprocal ratios).'],
      fields:[['第一式','Difference'],['第二式','Product'],['第一式理由','Reason for difference'],['第二式理由','Reason for product']],
      grade:r=>Array.isArray(r)&&qty(r[0],0)&&qty(r[1],1)&&id(r[2],'E')&&id(r[3],'R'),
      solution:['互餘角的餘弦與正弦相等，所以平方差為 0。兩個正切互為倒數，乘積是 1。','Complementary cosine and sine agree, so the difference of squares is zero. The two tangents are reciprocals, with product one.']
    });
    const trip=triples[draw(0,3)],factor=draw(1,4),[oppo,adj,hyp]=trip;
    const seventh=item(4,['以反例測試恆等式','Test an identity with a counterexample'],{
      figure:triangle(adj*factor,oppo*factor),prompt:['有人說 sin θ + cos θ 恆等於 1。選擇 θ = 45°（輸入 X），或圖中的 ∠A（輸入 A），然後給出該角兩比之和的準確值。圖中 AB = '+adj*factor+'，BC = '+oppo*factor+'，AC = '+hyp*factor+'。',
        'A pupil claims sin θ + cos θ is always 1. Choose 45° (enter X) or the angle at A shown (enter A). Give the exact sum for your chosen counterexample. AB = '+adj*factor+', BC = '+oppo*factor+' and AC = '+hyp*factor+'.'],
      fields:[['選擇 X 或 A','Choose X or A'],['準確的和','Exact sum']],
      grade:r=>Array.isArray(r)&&(id(r[0],'X')&&N.matchesPositiveRoot(r[1],2)||id(r[0],'A')&&fraction(r[1],oppo+adj,hyp)),
      solution:['45° 給出 √2；圖中兩比的和為 '+(oppo+adj)+' ÷ '+hyp+'。每個反例都偏離 1。','45° gives √2; the pictured triangle gives '+(oppo+adj)+' ÷ '+hyp+'. Each sum differs from 1.']
    });
    const dual=!!draw(0,1),fn=dual?'cos':'sin',co=dual?'sin':'cos';
    const factors=[['area',['以平方和化簡分子','Rewrite the numerator by the squared-sum identity']],['complement',['以互餘關係化簡分母','Rewrite the denominator using complementary angles']],['positive',['確立分母為正','Establish positivity of the denominator']],['cancel',['約去已證非零的公因子','Cancel the established nonzero common factor']],['appearance',['兩邊在 45° 相等','Check only at 45°']]];
    for(let i=factors.length-1;i>0;i--){const j=draw(0,i);[factors[i],factors[j]]=[factors[j],factors[i]];}
    const proofQuestion=u=>u.math(M.fraction('1 − '+co+'²θ',co+'(90° − θ)')+' ≡ '+fn+' θ')+
      '<ol>'+factors.map(([,label])=>'<li>'+M.escape(u.t(...label))+'</li>').join('')+'</ol>';
    const eighth=item(6,['逐步證明恆等式','A stepwise identity proof'],{
      figure:proofQuestion,prompt:['0° < θ < 90°。依次輸入證明步驟的編號，以空格分開。使用每個需要的理據一次。',
        'For 0° < θ < 90°, enter the steps of a proof in a justified order, separated by spaces. Use each needed reason once.'],
      fields:[['證明次序','Proof sequence']],
      grade:r=>{
        if(!Array.isArray(r))return false;
        const seq=String(r[0]).trim().split(/[ ,，、→]+/).map(x=>/^[1-5]$/.test(x)?factors[Number(x)-1][0]:'');
        return seq.length===4&&seq[3]==='cancel'&&['area','complement','positive'].every(key=>seq.includes(key));
      },
      solution:['先後處理分子及分母的次序可以交換。分子等於 '+fn+'²θ，分母等於 '+fn+' θ > 0，因此可約去一個因子。',
        'Either numerator or denominator can be rewritten first. The numerator is '+fn+'²θ, the denominator is '+fn+' θ > 0, and cancellation is valid.']
    });
    return [first,second,third,fourth,fifth,sixth,seventh,eighth];
  }
  root.S3TrigMock=chapterMock;
  if(typeof module!=='undefined'&&module.exports)module.exports=chapterMock;
})(globalThis);
