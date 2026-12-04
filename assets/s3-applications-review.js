(function(root){
  'use strict';
  const G=root.S1Planar,N=root.SchoolNumbers;
  const item=(section,topic,q)=>({source:'upper',info:{section:'8.'+section,topic},q});
  const text=x=>String(x??'').normalize('NFKC').trim().toUpperCase();
  const val=(x,n)=>G.gradeNumber(x,n);
  const frac=(x,n,d)=>N.same(N.parse(x),N.frac(n,d));
  const deg=(x,n)=>val(text(x).replace(/°$/,''),n);
  const roundedAngle=(rise,run)=>Number(G.degrees(Math.atan2(rise,run)).toFixed(1));
  function profile(run,rise){
    const points={O:[0,0],F:[run,0],T:[run,rise]};
    return u=>G.labelledFigure(u,['斜坡側視圖','Ramp in elevation'],points,['OFT'],[],[],v=>G.right(v,points.F,90,7/v.scale));
  }
  function mock(rng=Math.random){
    const draw=(a,b)=>G.integer(rng,a,b),k=draw(2,10);
    const slope=draw(3,6),rise=k,run=k*slope,delta=draw(0,1)?2:-2;
    const inclination=Math.round(G.degrees(Math.atan2(1,slope)))+delta,steeper=delta>0?'B':'A';
    const one=item(1,['比較道路的坡度','Compare two inclines'],{
      figure:profile(run,rise),prompt:['A 路水平前進 '+run+' m，上升 '+rise+' m。B 路傾角為 '+inclination+'°。寫出 A 路的坡度及較陡的路（A 或 B）。',
        'Road A rises '+rise+' m over '+run+' m horizontally. Road B has inclination '+inclination+'°. Give the gradient of A and the letter of the steeper road.'],
      fields:[['A 路坡度','Gradient of A'],['較陡的路','Steeper road']],
      grade:r=>Array.isArray(r)&&frac(r[0],rise,run)&&text(r[1])===steeper,
      solution:['A 路的坡度為 1 ÷ '+slope+'，傾角約 '+roundedAngle(rise,run)+'°。較陡的是 '+steeper+' 路。','Road A has gradient 1 ÷ '+slope+' and inclination about '+roundedAngle(rise,run)+'°. Road '+steeper+' is steeper.']
    });
    const x1=4*k,y1=k,x2=draw(2,4)*k,y2=draw(k+1,2*k+2);
    const two=item(1,['兩段的總升幅和總水平距離','Combine rises and runs'],{
      figure:u=>G.labelledFigure(u,['兩段上坡路','A two-stage ascent'],{A:[0,0],J:[x1,y1],B:[x1+x2,y1+y2]},[],['AJ','JB']),
      prompt:['AJ 水平前進 '+x1+' m 及上升 '+y1+' m；JB 再水平前進 '+x2+' m 及上升 '+y2+' m。求全程的總升幅、平均坡度及傾角（取至 0.1°）。',
        'AJ covers '+x1+' m horizontally and rises '+y1+' m. JB covers another '+x2+' m horizontally and rises '+y2+' m. Find the total rise, overall gradient and inclination (nearest 0.1°).'],
      fields:[['總升幅（m）','Total rise (m)'],['平均坡度','Overall gradient'],['傾角（°）','Inclination (°)']],
      grade:r=>Array.isArray(r)&&val(r[0],y1+y2)&&frac(r[1],y1+y2,x1+x2)&&deg(r[2],roundedAngle(y1+y2,x1+x2)),
      solution:['總上升 '+(y1+y2)+' m、水平共 '+(x1+x2)+' m，兩者之比是整段坡度。傾角約 '+roundedAngle(y1+y2,x1+x2)+'°。','The total rise is '+(y1+y2)+' m over '+(x1+x2)+' horizontal metres. Their quotient gives the gradient, with inclination about '+roundedAngle(y1+y2,x1+x2)+'°.']
    });
    const sc=draw(2,5)*5000,cm=draw(15,45)/10,planRun=Math.round(cm*sc/100),low=draw(5,15)*10,dh=draw(2,8)*10;
    const three=item(1,['用等高線及比例尺','Read contours and scale'],{
      figure:u=>{
        const v=G.frame(52,90,62);
        return u.svg([0,cm].map((x,i)=>G.line(v,[x,-.4],[x,.8],G.colors.teal,2)+G.point(v,[x,0],G.colors.ink,4)+
          G.label(v,[x,.8],(low+i*dh)+' m',G.colors.ink,15,[0,-10])).join('')+G.line(v,[0,0],[cm,0])+
          G.label(v,[cm/2,0],String(cm)+' cm',G.colors.blue,17,[0,18]),['兩條等高線及圖距','Two contour lines and plan distance'],420,140);
      },
      prompt:['兩點的海拔是 '+low+' m 和 '+(low+dh)+' m。在 1 ∶ '+sc+' 的地圖上相距 '+cm+' cm。求實際水平距離及兩點之間的平均坡度。',
        'Pins at elevations '+low+' m and '+(low+dh)+' m are '+cm+' cm apart on a 1 ∶ '+sc+' map. Find their actual horizontal distance and average gradient.'],
      fields:[['水平距離（m）','Horizontal distance (m)'],['平均坡度','Average gradient']],
      grade:r=>Array.isArray(r)&&val(r[0],planRun)&&frac(r[1],dh,planRun),
      solution:['圖距 × '+sc+' 由厘米換算，水平距離為 '+planRun+' m。高度差 '+dh+' m，坡度為 '+dh+' ÷ '+planRun+'。',
        'Scale the plan distance and convert centimetres to metres to get '+planRun+' m. Divide the height difference '+dh+' m by '+planRun+' m.']
    });
    const eye=draw(12,19)/10,d=4*k,up=3*k,total=(Math.round(eye*10)+10*up)/10;
    const four=item(2,['從觀測者的水平線量角','Measure from the observer’s horizontal'],{
      figure:u=>G.labelledFigure(u,['眼睛、水平視線及標誌頂','Eye, horizontal and sign top'],{E:[0,eye],F:[d,eye],T:[d,total],B:[d,0]},[],['EF','ET','BT'],[],v=>G.right(v,[d,eye],90,7/v.scale)),
      prompt:['平地上眼睛 E 離地 '+eye+' m，標誌底 B 距觀測者水平 '+d+' m。從 E 看頂 T 的仰角滿足 tan α = 3 ÷ 4。求標誌全高及從 T 看 E 的俯角（取至 0.1°）。',
        'On level ground an eye E is '+eye+' m high and the sign is '+d+' m away horizontally. The elevation of its top T satisfies tan α = 3 ÷ 4. Find the full sign height and the depression from T towards E (nearest 0.1°).'],
      fields:[['全高（m）','Full height (m)'],['俯角（°）','Angle of depression (°)']],
      grade:r=>Array.isArray(r)&&val(r[0],total)&&deg(r[1],roundedAngle(3,4)),
      solution:['從眼睛到頂部上升 '+up+' m；加回眼高得 '+total+' m。兩端水平線平行，反向觀測的俯角也是 '+roundedAngle(3,4)+'°。',
        'The top is '+up+' m above the eye, so its total height is '+total+' m. Parallel eye horizontals give the same angle of depression, '+roundedAngle(3,4)+'°.']
    });
    const gap=draw(3,11),eye2=draw(12,19)/10,near=2*gap,tower=gap+eye2;
    const five=item(2,['同側兩個測站','Two stations on the same side'],{
      figure:u=>G.labelledFigure(u,['同側兩站觀測塔頂','Two same-side stations sight a tower'],{A:[-3*gap,eye2],B:[-2*gap,eye2],F:[0,eye2],T:[0,tower]},[],['AF','FT','AT','BT']),
      prompt:['A、B 在塔的同一側，B 較近，兩站相距 '+gap+' m。眼睛同離地 '+eye2+' m。A、B 的仰角正切依次是 1 ÷ 3、1 ÷ 2。求 B 離塔的水平距離及塔的全高。',
        'Stations A and B are '+gap+' m apart on the same side of a tower, with B nearer. Both eyes are '+eye2+' m above level ground. Their tangents of elevation are respectively 1 ÷ 3 and 1 ÷ 2. Find B’s horizontal distance to the tower and its full height.'],
      fields:[['B 到塔（m）','B to tower (m)'],['塔高（m）','Tower height (m)']],
      grade:r=>Array.isArray(r)&&val(r[0],near)&&val(r[1],tower),
      solution:['設近站距離為 x。由同一段高，x ÷ 2 = (x + '+gap+') ÷ 3，得 x = '+near+' m。塔高為 '+tower+' m。',
        'Let x be the nearer run. Equating the common rise gives x ÷ 2 = (x + '+gap+') ÷ 3, hence x = '+near+' m. The tower is '+tower+' m high.']
    });
    const quadrant=draw(0,3),offset=draw(5,85),bearing=[offset,180-offset,180+offset,360-offset][quadrant],reverse=(bearing+180)%360;
    const comp=[['N','E'],['S','E'],['S','W'],['N','W']][quadrant],word=comp[0]+offset+'°'+comp[1],fmt=n=>String(n).padStart(3,'0')+'°';
    const matchesCompass=x=>text(x).replace(/[\s°]/g,'')===word.replace('°','');
    const six=item(3,['羅盤、真方位角及反向觀測','Compass, true and reverse bearings'],{
      figure:u=>{
        const v=G.frame(160,105,58),p=[Math.sin(G.radians(bearing)),Math.cos(G.radians(bearing))];
        return u.svg(G.arrow(v,[0,0],[0,1.3],G.colors.ink)+G.label(v,[0,1.3],'N',G.colors.ink,16,[0,-12])+G.line(v,[0,0],p,G.colors.teal,3)+G.point(v,p)+G.vertexLabels(v,{O:[0,0],M:p},320,200),['從 O 觀測 M','Sight from O to M'],320,200);
      },
      prompt:['從 O 觀測 M 的真方位角為 '+fmt(bearing)+'。用羅盤表示同一方向，再寫出從 M 觀測 O 的三位真方位角。','M has true bearing '+fmt(bearing)+' from O. Give the compass bearing for this direction and then the three-digit true bearing of O from M.'],
      fields:[['羅盤方位角（如 N8°E）','Compass bearing (e.g. N8°E)'],['反向真方位角','Reverse true bearing']],
      grade:r=>Array.isArray(r)&&matchesCompass(r[0])&&text(r[1]).replace(/°$/,'')===fmt(reverse).slice(0,-1),
      solution:['從最近的南北方向轉向目標得 '+word+'。視線反向相差 180°，反向真方位角為 '+fmt(reverse)+'。',
        'Turn from the nearer north or south direction to get '+word+'. Reverse the sight ray by 180° to obtain '+fmt(reverse)+'.']
    });
    const east=draw(1,5)/4,west=east+draw(2,6)/4,shoreDistance=4*gap,baseline=(west-east)*shoreDistance;
    const seven=item(3,['由兩個讀數求離岸距離','Recover offshore distance from two readings'],{
      figure:u=>G.labelledFigure(u,['向東延伸的直岸及兩條視線','Two sights along a straight eastward shore'],{A:[0,0],B:[baseline,0],F:[west*shoreDistance,0],T:[west*shoreDistance,shoreDistance]},[],['AF','AT','BT','FT'],[],v=>G.right(v,[west*shoreDistance,0],90,5/v.scale)),
      prompt:['A、B 由西向東位於直岸上，相隔 '+baseline+' m。兩站向東北望向同一浮標。從正北量起，兩個角的正切在 A 是 '+west+'，在 B 是 '+east+'。求浮標到直岸線的最短距離，以及垂足在 B 的東或西面（輸入 E 或 W）。',
        'A lies west of B on a straight east–west shore, '+baseline+' m apart. Both see the same buoy to their northeast. The tangents of bearings measured from north are '+west+' at A and '+east+' at B. Find the shortest distance to the shore line, then enter E or W for the foot’s position relative to B.'],
      fields:[['離岸距離（m）','Offshore distance (m)'],['相對 B 的方向','Direction from B']],
      grade:r=>Array.isArray(r)&&val(r[0],shoreDistance)&&text(r[1])==='E',
      solution:['設離岸垂距為 h。兩個向東的水平距離相差一段岸線，所以 ('+west+' − '+east+')h = '+baseline+'，h = '+shoreDistance+' m。兩條視線向東北，垂足在 B 東面。',
        'For perpendicular distance h, the eastward offsets differ by the baseline: ('+west+' − '+east+')h = '+baseline+', giving '+shoreDistance+' m. The foot lies east of B.']
    });
    return [one,two,three,four,five,six,seven];
  }
  root.S3ApplicationsMock=mock;
  if(typeof module!=='undefined'&&module.exports)module.exports=mock;
})(globalThis);
