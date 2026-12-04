(function(root){
  'use strict';
  const K=root.S5Circle,{T,G,C,b,O,v,dist,at,bear,num,turn,clamp,sub,add,mul,dot,midpoint,circle,line,mark,draw,arc,corner,angle,right,intersections,contacts,angleKey,slider}=K;
  const {row,rev,form,note}=T,names=['A','B','C','D'],act=(s,k,z)=>({...s,[k]:Number(z)});
  function cyclic(test=false){return {title:test?b('四點是否共圓？','Test four points for concyclicity'):b('沿圓周移動四邊形','Move a quadrilateral on its circle'),initial:()=>({A:15,B:102,C:200,D:280,r:test?3.6:5,free:test}),
    act(s,k,z){if(k==='free')return {...s,free:!s.free,r:5};if(k==='snap')return {...s,r:5};return act(s,k,z);},
    move(s,k,xy){const p=v.world(xy),a=Math.round(bear(p)),i=names.indexOf(k),left=s[names[(i+3)%4]],right=s[names[(i+1)%4]],gap=turn(right-left),position=turn(a-left);
      if(position<5||position>gap-5)return s;return {...s,[k]:a,r:k==='D'&&s.free?clamp(K.norm(p),.6,6.4):s.r};},
    render(s,u){const [A,B,C0,D]=names.map(k=>at(s[k],k==='D'?s.r:5)),points={A,B,C:C0,D},quad=Object.values(points),turns=quad.map((a,i)=>G.cross(sub(quad[(i+1)%4],a),sub(quad[(i+2)%4],quad[(i+1)%4]))),convex=turns.every(v=>v>0)||turns.every(v=>v<0);
      let g=(!test||u.visible('ring')?circle(O,5):'')+G.poly(v,quad,C.ink,C.teal,.06);
      if(u.visible('opp'))g+=corner(A,B,C0)+corner(C0,D,A,C.purple);
      if(u.visible('outer')){const E=add(C0,mul(K.unit(sub(C0,B)),2.3));points.E=E;g+=line(C0,E,C.blue)+corner(E,C0,D,C.blue)+corner(D,A,B,C.purple);}
      quad.forEach((p,i)=>g+=mark(names[i],p,i===3?C.orange:C.teal));
      const total=angle(A,B,C0)+angle(C0,D,A),eq=Math.abs(s.r-5)<1e-7;
      return draw(u,points,g,note(u,test?'移動 D，再檢查哪項角度條件能判斷共圓。':'拖動頂點，預測哪一對角的和保持不變。',test?'Move D and test the angle evidence for concyclicity.':'Drag vertices and predict which angle sum stays fixed.')+
        row(test?u.button('snap',b('將 D 放在圓上','Snap D onto circle')):u.button('free',s.free?b('鎖回圓周','Lock onto circle'):b('讓 D 離開圓周','Release D from circle')))+
        (s.free?slider(u,'r',s,.6,6.4,.1,b('OD','OD')):'')+
        row(rev(u,'opp','標示對角','Mark opposite angles'),rev(u,'outer','延長一邊','Extend one side'),rev(u,'measure','量度對角','Measure opposite angles'),test?rev(u,'ring','檢查外接圓','Check the circle'):''),
        (u.visible('measure')?(convex?form(u,'sum',num(angle(A,B,C0))+'° + '+num(angle(C0,D,A))+'° ≈ '+num(total)+'°'):note(u,'四邊形不再是凸形。先將 D 移回另一角外側，再使用凸四邊形對角測試。','The quadrilateral is nonconvex. Move D outward before applying the convex opposite-angle test.')):'')+
        (test&&u.visible('ring')?note(u,eq?'四點在同一圓上。':'D 不在通過 A、B、C 的圓上。',eq?'The four points lie on the same circle.':'D misses the circle through A, B and C.'):''));
    }};}
  function tangent(alternate=false){return {title:alternate?b('切線與弦所成的角','Angle between tangent and chord'):b('在 T 作一條切線','Construct a tangent at T'),initial:()=>({T:270,B:35,P:145,offset:alternate?0:23,flip:0,free:!alternate}),
    act(s,k,z){if(k==='snap')return {...s,offset:0};if(k==='free')return {...s,free:!s.free,offset:0};if(k==='flip')return {...s,flip:s.flip?0:180};if(k==='other')return {...s,P:turn(s.T+turn(s.B-s.T)/2+(turn(s.P-s.T)<turn(s.B-s.T)?180:0))};return act(s,k,z);},
    move(s,k,xy){const p=v.world(xy);if(k==='L'){const raw=turn(bear(p,at(s.T))-s.T-90-s.flip+90)-90;return {...s,offset:clamp(raw,-85,85)};}
      return angleKey(s,k,p,['T','B','P'].filter(v=>v!==k).map(x=>s[x]));},
    render(s,u){const t=at(s.T),bb=at(s.B),p=at(s.P),theta=s.T+90+s.offset+s.flip,l=at(theta,3.15,t),lineDir=G.direction(theta),hits=intersections(t,lineDir),tangent=Math.abs(s.offset)<1e-8,pts={O,T:t,L:l};
      let g=circle(O,5)+line(at(theta+180,13,t),at(theta,13,t),C.blue)+G.point(v,O)+mark('T',t);
      g+=s.free?mark('L',l,C.orange):G.point(v,l,C.orange);
      if(alternate){pts.B=bb;pts.P=p;g+=line(t,bb)+line(bb,p)+line(p,t)+mark('B',bb)+mark('P',p);
        if(u.visible('angle'))g+=corner(l,t,bb,C.orange)+corner(t,p,bb,C.purple);}
      if(u.visible('normal'))g+=line(O,t,C.purple)+ (tangent?right(t,O,l):corner(O,t,l,C.purple));
      if(u.visible('hits'))hits.forEach(p=>g+=G.point(v,p,C.orange,5));
      const a=angle(l,t,bb),bc=angle(t,p,bb),equal=Math.abs(a-bc)<1e-7;
      return draw(u,pts,g,note(u,alternate?'改變切線射線或 P 所在的弓形，看看哪兩個角相等。':'轉動通過 T 的直線。怎樣只留下一個接觸點？',alternate?'Switch the ray or move P into the other segment. Which angles now match?':'Rotate the line through T. How can it meet the circle only once?')+
        row(u.button('snap',b('精確作切線','Snap to tangent')),alternate?u.button('free',s.free?b('鎖定切線','Lock tangent'):b('測試逆定理','Test the converse')):'')+
        (s.free?slider(u,'offset',s,-85,85,1,b('偏離切線角度','Turn away from tangent')):'')+
        row(alternate?u.button('flip',b('反轉切線射線','Reverse tangent ray')):'',alternate?u.button('other',b('轉到另一弓形','Move to other segment')):'',rev(u,'normal','標出半徑與角','Mark the radius and angle'),rev(u,'hits','檢查交點','Check intersections'),alternate?rev(u,'angle','比較兩角','Compare angles'):''),
        (u.visible('hits')?form(u,'hits',u.t('相異交點數','Number of distinct intersections')+' = '+hits.length):'')+
        (alternate&&u.visible('angle')?form(u,'measure','∠LTB ≈ '+num(a)+'°　 ∠TPB ≈ '+num(bc)+'°')+note(u,equal?'這兩個角相等。':'這組射線／弓形的角不同。',equal?'These two angles agree.':'These chosen rays and segment give different angles.'):''));
    }};}
  function commonLines(r,s,d){
    if(d===0)return r===s?null:[];
    const lines=[];for(const sig of [1,-1]){const nx=(r-sig*s)/d;if(Math.abs(nx)>1+1e-10)continue;const y=Math.sqrt(Math.max(0,1-nx*nx));
      for(const ny of y<1e-10?[0]:[y,-y])lines.push([nx,ny,sig]);}
    return lines;
  }
  const common={title:b('兩圓的公切線','Common tangents of two circles'),initial:()=>({r:2,s:1.5,d:5}),
    act,move(s,k,xy){return {...s,d:clamp(Math.round((v.world(xy)[0]+3)*4)/4,0,9)};},
    render(s,u){const o=[-3,0],p=add(o,[s.d,0]),lines=commonLines(s.r,s.s,s.d);let g=circle(o,s.r)+circle(p,s.s,C.teal)+mark('P',p);
      if(lines&&u.visible('lines'))lines.forEach(([x,y,sig])=>{const a=add(o,mul([x,y],s.r)),dir=K.perp([x,y]);g+=line(add(a,mul(dir,-20)),add(a,mul(dir,20)),sig===1?C.orange:C.purple,1.8);});
      return draw(u,{O:o,P:p},g,slider(u,'r',s,1,3,.25,'r₁')+slider(u,'s',s,1,3,.25,'r₂')+slider(u,'d',s,0,9,.25,b('兩圓心距離','Centre distance'))+
        row(rev(u,'lines','繪出公切線','Construct tangents'),rev(u,'count','顯示條數','Count tangents')),
        u.visible('count')?form(u,'count',lines===null?u.t('兩圓重合，無限多條。','Coincident circles: infinitely many.'):'n = '+lines.length):'');}
  };
  const external={title:b('從移動點作切線','Tangents from a moving point'),initial:()=>({P:[7,2],r:4}),
    act(s,k,z){if(k==='on')return {...s,P:at(bear(s.P),s.r)};return act(s,k,z);},move(s,k,xy){return {...s,P:v.world(xy).map((t,i)=>clamp(t,i?-6:-10,i?6:10))};},
    render(s,u){const P=s.P,ts=contacts(P,O,s.r),pts={P,O};let g=circle(O,s.r)+G.point(v,O)+mark('P',P,C.orange);
      if(u.visible('contact')||u.visible('tri'))ts.forEach((t,i)=>{pts[i?'B':'A']=t;g+=G.point(v,t,C.teal)+line(P,t,C.teal,3);if(dist(P,t)<1e-8){const dir=K.perp(K.unit(sub(t,O)));g+=line(add(t,mul(dir,-10)),add(t,mul(dir,10)),C.teal);}
        if(u.visible('tri'))g+=line(O,t,C.purple)+line(O,P,C.blue,2,'4 3')+right(t,P,O);});
      return draw(u,pts,g,slider(u,'r',s,1,5,.25,'r')+row(u.button('on',b('將 P 放在圓上','Place P on circle')),rev(u,'contact','建立切線','Construct tangents'),rev(u,'tri','顯示直角三角形','Show right triangles'),rev(u,'len','量度切線段','Measure tangent segments')),
        u.visible('len')?(ts.length?form(u,'len','PA ≈ '+num(dist(P,ts[0]))+(ts.length>1?'　 PB ≈ '+num(dist(P,ts[1])):'')):note(u,'內點不能向圓作切線。','No tangent exists from an interior point.')):'');}
  };
  const nine={title:b('九點是否仍在同一圓上？','Do all nine points stay on one circle?'),initial:()=>({A:[-2,3.5],B:[-4,-2],C:[4,-2]}),
    act(s,k,z){if(k==='pose')return {A:z==='right'?[-4,3]:z==='obtuse'?[-5,1]:[-2,3.5],B:[-4,-2],C:[4,-2]};return s;},
    move(s,k,xy){const p=v.world(xy).map((n,i)=>clamp(Math.round(n*4)/4,i?-5:-8,i?5:8)),pts={...s,[k]:p};
      return Math.abs(G.cross(sub(pts.B,pts.A),sub(pts.C,pts.A)))<.8?s:pts;},
    render(s,u){const ABC=[s.A,s.B,s.C],o=K.triangleCentre(ABC,'O'),h=K.triangleCentre(ABC,'H'),n=midpoint(o,h),r=dist(o,s.A)/2,pts={...s};let g=G.poly(v,ABC,C.ink,C.teal,.06);
      for(const [k,key] of [['O','o'],['I','i'],['G','g'],['H','h']])if(u.visible(key)){pts[k]=K.triangleCentre(ABC,k);g+=G.point(v,pts[k],C.purple,4);}
      for(let i=0;i<3;i++){const a=ABC[i],b=ABC[(i+1)%3],c=ABC[(i+2)%3];if(u.visible('mids'))g+=G.point(v,midpoint(b,c),C.blue,4);
        if(u.visible('feet')){const f=G.projectOntoLine(a,b,c);g+=line(a,f,C.orange,1.3,'4 3')+G.point(v,f,C.orange,4);}
        if(u.visible('halves'))g+=G.point(v,midpoint(h,a),C.teal,4);}
      if(u.visible('nine')){g+=circle(n,r,C.purple);pts.N=n;g+=G.point(v,n,C.purple,3);}
      for(const k of ['A','B','C'])g+=mark(k,s[k]);
      return draw(u,pts,g,row(...[['acute','銳角','Acute'],['right','直角','Right'],['obtuse','鈍角','Obtuse']].map(([id,z,e])=>u.button('pose',b(z,e),id)))+
        row(...[['o','外心 O','Circumcentre O'],['i','內心 I','Incentre I'],['g','形心 G','Centroid G'],['h','垂心 H','Orthocentre H'],['mids','三邊中點','Side midpoints'],['feet','三個垂足','Altitude feet'],['halves','頂點至 H 的中點','Vertex–H midpoints'],['nine','九點圓','Nine-point circle']].map(([k,z,e])=>rev(u,k,z,e))));
    }};
  root.S5CircleTangents={modules:[[cyclic()],[cyclic(true)],[tangent(),common],[external],[tangent(true)],[nine]],commonLines};
})(globalThis);
