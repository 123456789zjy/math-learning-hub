(function(root){
  'use strict';
  const G=root.S1Planar,N=root.SchoolNumbers,C=G.colors;
  const eq=(given,n,d=1)=>N.same(N.parse(given),N.frac(n,d));
  const bi=(c,e)=>[c,e], both=x=>[x,x];
  function item(section,topic,prompt,fields,check,solution,figure){
    return {source:'upper',info:{section:'10.'+section,topic},q:{prompt,fields,solution,figure,
      grade:v=>Array.isArray(v)&&v.length===fields.length&&check(v)}};
  }
  function polygon(u,verts){
    const v=G.frame(38,167,4.4),maxX=verts.at(-1)[0],maxY=verts.at(-1)[1],w=365,h=213;
    const f={point:([x,y])=>[v.cx+x*290/maxX,v.cy-y*132/maxY]};
    let drawing='';
    for(let i=0;i<verts.length;i++){
      const [x,y]=verts[i];drawing+=G.label(f,[x,0],String(x),C.ink,12,[0,14]);
      if(i){
        drawing+=G.line(f,[0,y],[maxX,y],C.grid,1)+G.label(f,[0,y],String(y),C.ink,12,[-10,0],'end');
        drawing+=G.line(f,verts[i-1],verts[i],C.teal,2.7);
      }
    }
    drawing+=G.line(f,[0,0],[maxX,0],C.ink,1.5)+G.line(f,[0,0],[0,maxY],C.ink,1.5);
    for(const xy of verts)drawing+=G.point(f,xy,C.teal,3.6);
    const names=u.t('橫軸：量度值　縱軸：累積頻數','Horizontal: measurement · Vertical: cumulative frequency');
    return u.svg(drawing,bi('累積頻數折線圖','Cumulative frequency polygon'),w,h)+'<p class="lab-caption">'+u.escape(names)+'</p>';
  }
  function mock(rng=Math.random){
    const pick=(a,b)=>G.integer(rng,a,b),a=pick(1,8),step=pick(1,4);
    const values=[a,a+step,a+step,a+5*step,a+7*step,a+10*step],sum=values.reduce((t,x)=>t+x,0),middle=(values[2]+values[3])/2;
    const shown=[values[4],values[0],values[2],values[5],values[1],values[3]];
    const first=item(1,bi('總和、中間及重複','Total, rank and frequency'),bi('六個讀數為 '+shown.join('、')+'。求平均數、中位數及眾數。','Six readings are '+shown.join(', ')+'. Give their mean, median and mode.'),
      [bi('平均數','Mean'),bi('中位數','Median'),bi('眾數','Mode')],v=>eq(v[0],sum,6)&&eq(v[1],middle)&&eq(v[2],a+step),
      bi('總和為 '+sum+'。排序後取第 3、4 項的平均，而 '+(a+step)+' 出現兩次。','The total is '+sum+'. Average ranks 3 and 4 for the median; '+(a+step)+' occurs twice.'));
    const n=pick(4,9),left=pick(8,18),lost=left+pick(2,8)*n,all=((n-1)*left+lost)/n;
    const second=item(1,bi('從兩個總和還原一項','Recover one observation'),bi(n+' 項讀數平均為 '+all+'。刪去一項後，平均變為 '+left+'。求刪去的讀數。','The mean of '+n+' readings is '+all+'. Removing one leaves a mean of '+left+'. Find the removed reading.'),
      [bi('刪去的讀數','Removed reading')],v=>eq(v[0],lost),bi('比較兩個總和：'+n+' × '+all+' − '+(n-1)+' × '+left+' = '+lost+'。','Subtract the remaining total '+(n-1)+' × '+left+' from '+n+' × '+all+' to obtain '+lost+'.'));
    const x=pick(1,7),y=x+pick(1,5),z=y+pick(1,5),f=pick(3,7),total=f*x+(f-1)*y+z;
    const third=item(2,bi('把頻數還原為秩次','Read ranks from frequencies'),bi('數值 '+[x,y,z].join('、')+' 的頻數分別是 '+[f,f-1,1].join('、')+'。求中位數及平均數。','The values '+[x,y,z].join(', ')+' have frequencies '+[f,f-1,1].join(', ')+', respectively. Give the median and mean.'),
      [bi('中位數','Median'),bi('平均數','Mean')],v=>eq(v[0],x+y,2)&&eq(v[1],total,2*f),bi('中央兩項為 '+x+' 和 '+y+'。總和 '+total+' 須除以 '+(2*f)+' 項。','The central pair is '+x+' and '+y+'. Divide the sum '+total+' by '+(2*f)+' observations.'));
    const offset=pick(0,4)*10,width=pick(3,6)*2,counts=[pick(1,3),pick(4,6),pick(7,9)],modal=pick(0,2);
    [counts[2],counts[modal]]=[counts[modal],counts[2]];
    const bands=counts.map((_,i)=>[offset+i*width,offset+(i+1)*width-1]),labels=bands.map(([a,b])=>a+'–'+b),nData=counts.reduce((t,x)=>t+x,0);
    const twiceSum=bands.reduce((a,b,i)=>a+(b[0]+b[1])*counts[i],0);
    const fourth=item(2,bi('組中點估值','Class-mark estimate'),bi('量至最接近整數的數據分為 A、B、C 三組 '+labels.join('、')+'，頻數為 '+counts.join('、')+'。填眾數組字母、組中點平均估值，以及原始平均可否有不同值（Y/N）。',
      'Measurements rounded to whole units are grouped into A, B, C: '+labels.join(', ')+'. Their counts are '+counts.join(', ')+'. Give the modal class letter, class-mark estimate of the mean, and whether the raw mean could differ (Y/N).'),
      [bi('眾數組','Modal class'),bi('估計平均數','Estimated mean'),bi('原始平均可有不同值？','Could the raw mean differ?')],
      v=>String(v[0]).trim().toUpperCase()==='ABC'[modal]&&eq(v[1],twiceSum,2*nData)&&['Y','YES','是'].includes(String(v[2]).trim().toUpperCase()),
      bi('最高頻數對應組別 '+'ABC'[modal]+'。各組內的位置未確定，以組中點代表，估值為 '+twiceSum+' ÷ '+(2*nData)+'。','Class '+'ABC'[modal]+' has the greatest count. Values inside intervals are unknown; midpoint weighting estimates the mean as '+twiceSum+' ÷ '+(2*nData)+'.'));
    const span=pick(5,15),unit=pick(1,5),verts=[[0,0],[span,4*unit],[2*span,16*unit],[3*span,20*unit]];
    const fifth=item(2,bi('累積頻數折線','Cumulative frequency polygon'),bi('圖中折線依次經過 '+verts.map(G.pair).join('、')+'。在相應的線段上估計中位數。','The plotted polygon joins '+verts.map(G.pair).join(', ')+'. Use the appropriate segment to estimate the median.'),
      [bi('估計中位數','Estimated median')],v=>eq(v[0],3*span,2),bi('總頻數為 '+20*unit+'，由縱軸 '+10*unit+' 水平移至折線，再讀橫軸。','The total frequency is '+20*unit+'. Move horizontally from '+10*unit+' to the curve, then down to the measurement axis.'),u=>polygon(u,verts));
    const low=pick(4,10),high=low+pick(6,14),inc=pick(1,3),k=pick(3,8),direction=pick(0,1)?1:-1,
      p0=direction===1?[low,high]:[low+inc,high-2*inc],p1=direction===1?[low+inc,high-2*inc]:[low,high];
    const receipts=(p1[0]-p0[0])*k+p1[1]-p0[1],du=p1[0]+p1[1]-p0[0]-p0[1];
    const sixth=item(3,bi('價格與營業額','Prices and receipts'),bi('服務 A、B 的單價由 '+p0.join('、')+' 元變成 '+p1.join('、')+' 元。兩週各售出 A '+k+' 次及 B 一次。分別求每款等權平均價的有向變化，以及總收入的有向變化。',
      'Prices of A and B change from '+p0.join(', ')+' dollars to '+p1.join(', ')+' dollars. Each week, A sells '+k+' times and B once. Find the signed changes in the equally weighted mean price and in total receipts.'),
      [bi('平均價變化','Mean price change'),bi('總收入變化','Receipts change')],v=>eq(v[0],du,2)&&eq(v[1],receipts),bi('平均價格給每款一票；收入將 A 的變化計 '+k+' 次、B 的只計一次。','Count each type once for its mean. For receipts count A’s change '+k+' times and B’s change once.'));
    const s=pick(30,55),gap=pick(4,10),target=s+3*gap,weights=[pick(1,4),pick(1,5)],w=3*weights[0]+weights[1];
    const seventh=item(4,bi('找出未知權','Recover a weight'),bi('分數 '+[s,s+2*gap,s+4*gap].join('、')+' 的相對權為 '+weights.join('、')+'、w。加權平均為 '+target+'，求 w。','Scores '+[s,s+2*gap,s+4*gap].join(', ')+' have relative weights '+weights.join(', ')+', w. The weighted mean is '+target+'. Find w.'),
      [both('w')],v=>eq(v[0],w),bi('以目標為中心，首兩分數分別低 '+3*gap+'、'+gap+' 分，末項高 '+gap+' 分。平衡得 w = '+w+'。','Relative to the target the deficits are '+3*gap+' and '+gap+', and the excess is '+gap+'. Balancing the weighted changes gives w = '+w+'.'));
    const base=pick(2,10),dist=pick(1,5),factor=-pick(2,5),shape=pick(0,2);
    const data=(shape===0?[0,1,1,3]:shape===1?[0,0,2,5]:[0,2,4,4]).map(x=>base+x*dist);
    const centre=root.S3DataMeasures.describe(data),oneTotal=centre.sum+(factor-1)*data.at(-1);
    const eighth=item(5,bi('全體改變與只改一項','Change all or one'),bi('數據 '+data.join('、')+' 全部乘 '+factor+'。寫出新平均數、中位數和眾數。若只將最後一項乘 '+factor+'，平均數會是多少？','Multiply all values '+data.join(', ')+' by '+factor+'. Give the new mean, median and mode. Then give the mean if only the last observation is multiplied by '+factor+'.'),
      [bi('平均數','Mean'),bi('中位數','Median'),bi('眾數','Mode'),bi('只改一項後的平均','Mean after changing one')],
      v=>eq(v[0],centre.sum*factor,4)&&eq(v[1],(data[1]+data[2])*factor,2)&&eq(v[2],centre.modes[0]*factor)&&eq(v[3],oneTotal,4),
      bi('全體乘負數會反轉大小次序，原有中央位置仍映至新中央。只改一項時應重新計算總和 '+oneTotal+'。','The negative factor reverses the order but maps the central ranks to the centre. A single edit gives a different total, '+oneTotal+'.'));
    return [first,second,third,fourth,fifth,sixth,seventh,eighth];
  }
  root.S3StatisticsMock=mock;
  if(typeof module!=='undefined'&&module.exports)module.exports=mock;
})(globalThis);
