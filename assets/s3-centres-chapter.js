(function(root){
  'use strict';
  const G=root.S1Planar;
  const sections=[
    ['6.1-special-lines',['三角形的四種特殊線','Four special lines in a triangle']],
    ['6.2-triangle-centres',['三角形的四心','Four centres of a triangle']]
  ].map(([path,title],i)=>({...root.S3CentreSections?.[i+1],number:i+1,path,title}));
  const segment=(response,name)=> typeof response==='string' &&
    [name,[...name].reverse().join('')].includes(response.trim().toUpperCase());
  const keyword=(value,words)=>words.includes(String(value).trim().toLowerCase());
  const item=(section,topic,q)=>({source:'upper',q,info:{section:'6.'+section,topic}});
  function chapterMock(rng=Math.random){
    const draw=(a,b)=>G.integer(rng,a,b);
    const rotation=draw(-27,27);
    function figure(points,outline,segments,marks=[],overlay){
      const turned=Object.fromEntries(Object.entries(points).map(([name,p])=>[name,G.rotate(p,rotation)]));
      return u=>G.labelledFigure(u,['題目中的三角形','Triangle in the question'],turned,[outline],segments,marks,
        overlay?view=>overlay(view,turned):undefined);
    }
    const list=[];
    const angle=draw(45,83),base=2*draw(4,9),T=[base/2,0];
    const line={
      A:G.at(T,angle,base*.7),B:[0,0],C:[base,0],T
    };
    list.push(item(1,['垂直平分線','Perpendicular bisector'],{
      prompt:['BT = TC，∠ATC = '+angle+'°。AT 是否為 BC 的垂直平分線？垂直平分線與 BC 的較小夾角須有多少度？',
        'BT = TC and ∠ATC = '+angle+'°. Is AT the perpendicular bisector of BC? What smaller angle must a perpendicular bisector form with BC?'],
      figure:figure(line,'ABC',['AT'],[['B','T',1],['T','C',1]]),
      fields:[['是／否','Yes / no'],['所需角度（°）','Required angle (°)']],
      grade:r=>Array.isArray(r)&&keyword(r[0],['no','n','否','不是'])&&G.gradeNumber(String(r[1]).replace(/°$/,''),90),
      solution:['T 已平分 BC，但 '+angle+'° 未達垂直的 90°。','T bisects BC. The angle of '+angle+'° falls short of the required 90°.']
    }));
    const xy=4*draw(3,9);
    list.push(item(1,['子三角形的中線','Median relative to the chosen base'],{
      prompt:['XY = '+xy+' cm。U 是 XY 的中點，V 是 XU 的中點。寫出 △ZXY 從 Z 畫出的中線，再寫出以 ZV 為中線的子三角形所對的底邊。',
        'XY = '+xy+' cm. U bisects XY and V bisects XU. Name the median from Z in △ZXY, then name the opposite base of the subtriangle in which ZV is a median.'],
      figure:figure({X:[0,0],Y:[xy,0],Z:[xy*.41,xy*.65],U:[xy/2,0],V:[xy/4,0]},'XYZ',['ZU','ZV']),
      fields:[['大三角形的中線','Median of the full triangle'],['子三角形的底邊','Base of the subtriangle']],
      grade:r=>Array.isArray(r)&&segment(r[0],'ZU')&&segment(r[1],'XU'),
      solution:['ZU 平分 XY；ZV 平分 XU，故其所屬三角形為 △ZXU。','ZU meets the midpoint of XY. ZV meets the midpoint of XU in △ZXU.']
    }));
    const [a,b,c]=[[3,4,5],[5,12,13],[8,15,17]][draw(0,2)],s=draw(1,4);
    list.push(item(2,['直角三角形的外心及垂心','Circumcentre and orthocentre in a right triangle'],{
      prompt:['△KLM 在 K 成直角，KL = '+a*s+' cm，KM = '+b*s+' cm。D 為 LM 中點。寫出外心及垂心的字母，並求外接圓半徑。',
        'Triangle KLM is right-angled at K, with KL = '+a*s+' cm and KM = '+b*s+' cm. D bisects LM. Name the circumcentre and orthocentre by letter and find the circumradius.'],
      figure:figure({K:[0,0],L:[a*s,0],M:[0,b*s],D:[a*s/2,b*s/2]},'KLM',[],[['L','D',1],['D','M',1]],
        (v,p)=>G.right(v,p.K,rotation,11/v.scale)),
      fields:[['外心','Circumcentre'],['垂心','Orthocentre'],['半徑（cm）','Radius (cm)']],
      grade:r=>Array.isArray(r)&&keyword(r[0],['d'])&&keyword(r[1],['k'])&&G.gradeNumber(r[2],s*c/2),
      solution:['斜邊中點 D 到三個頂點的距離均為 '+s*c/2+' cm；兩直角邊本身是高線，交於 K。',
        'D, the midpoint of the hypotenuse, is '+s*c/2+' cm from each vertex. Two altitudes run along the legs and meet at K.']
    }));
    const gm=draw(3,10),t={P:[0,3*gm],Q:[-gm,0],R:[gm,0],M:[0,0],G:[0,gm]};
    list.push(item(2,['形心分割中線','Division of a median by the centroid'],{
      prompt:['G 是 △PQR 的形心，M 為 QR 中點。PG = '+2*gm+' cm。求 GM 和 PM。','G is the centroid of △PQR. M is the midpoint of QR and PG = '+2*gm+' cm. Find GM and PM.'],
      figure:figure(t,'PQR',['PM'],[['Q','M',1],['M','R',1]]),
      fields:[['GM（cm）','GM (cm)'],['PM（cm）','PM (cm)']],
      grade:r=>Array.isArray(r)&&G.gradeNumber(r[0],gm)&&G.gradeNumber(r[1],3*gm),
      solution:['PG 佔兩份，GM 佔一份。GM = '+gm+' cm，PM = '+3*gm+' cm。','PG occupies two parts and GM one part. GM = '+gm+' cm and PM = '+3*gm+' cm.']
    }));
    const legs=[[3,4,5],[5,12,13],[8,15,17]][draw(0,2)],k=draw(1,3),[l,h,hyp]=legs.map(n=>n*k);
    const ir=(l+h-hyp)/2;
    list.push(item(2,['切三邊與過三頂點','Touching sides and passing through corners'],{
      prompt:['圓形舞台在三角形場地內與三邊相切。另一位設計師想放一盞到三個頂點等距的燈。兩個圓心各由哪一組線交出？用代號 A（內角平分線）或 P（邊的垂直平分線）填答。最後在 IJ、IT 和 IN 中選出舞台的一條半徑。',
        'A circular stage touches all three walls inside a triangular room. A lamp must be equidistant from the three corners. Which lines locate each centre? Enter A for internal angle bisectors or P for perpendicular bisectors of the sides. Then choose a radius of the stage from IJ, IT and IN.'],
      figure:figure({J:[0,0],K:[l,0],L:[0,h],I:[ir,ir],T:[ir,0],N:[0,.63*h]},'JKL',['IJ','IT','IN'],[],(v,p)=>{
        const [cx,cy]=v.point(p.I);
        return '<circle cx="'+cx+'" cy="'+cy+'" r="'+ir*v.scale+'" fill="none" stroke="'+G.colors.teal+'" stroke-width="2"/>'+G.right(v,p.T,rotation,8/v.scale);
      }),
      fields:[['舞台','Stage'],['燈','Lamp'],['半徑的線段','Radius segment']],
      grade:r=>Array.isArray(r)&&keyword(r[0],['a'])&&keyword(r[1],['p'])&&segment(r[2],'IT'),
      solution:['用內角平分線找舞台圓心；IT 是該點至牆的垂直距離，等於半徑。用兩條邊的垂直平分線找燈的位置，以頂點距離檢驗。',
        'The internal angle bisectors locate the stage. IT is the perpendicular distance to a wall and the radius of the stage. Perpendicular bisectors locate the lamp. Check its distances to the vertices.']
    }));
    const w=2*draw(4,9),alt=draw(1,w/2-1);
    list.push(item(1,['中線也是高線的條件','When a median doubles as an altitude'],{
      prompt:['M 為 BC 中點。從 A 到 BC 的垂足是 T。BT = '+alt+' cm，BC = '+w+' cm。把 A 平行於 BC 移動，直至 AM 同時是中線及高線。T 要沿 BC 移動多少 cm？此時 AB 與 AC 的長度關係是甚麼（<、= 或 >）？',
        'M bisects BC. T is the perpendicular foot from A; BT = '+alt+' cm and BC = '+w+' cm. Move A parallel to BC until AM is both median and altitude. How far must T move along BC? Compare lengths AB and AC at that point (<, = or >).'],
      figure:figure({A:[alt,w*.55],B:[0,0],C:[w,0],M:[w/2,0],T:[alt,0]},'ABC',['AM','AT'],[['B','M',1],['M','C',1]],(v,p)=>G.right(v,p.T,rotation,10/v.scale)),
      fields:[['垂足移動距離（cm）','Distance moved by the foot (cm)'],['AB □ AC','AB □ AC']],
      grade:r=>Array.isArray(r)&&G.gradeNumber(r[0],w/2-alt)&&keyword(r[1],['=','＝','equal','相等']),
      solution:['讓 T 與 M 重合，需移動 '+(w/2-alt)+' cm。此時 A 在 BC 的垂直平分線上，故 AB = AC。','T must coincide with M, moving '+(w/2-alt)+' cm. A then lies on the perpendicular bisector of BC, so AB = AC.']
    }));
    return list;
  }
  root.FormLabs ||= {}; root.FormLabs.s3 ||= {};
  root.FormLabs.s3[6]={sections,chapterMock};
  if(typeof module!=='undefined'&&module.exports)module.exports=root.FormLabs.s3[6];
})(globalThis);
