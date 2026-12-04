(function(root){
  'use strict';
  const K=root.S5Circle,{T,G,C,b,O,v,dist,at,bear,num,turn,clamp,unit,sub,add,mul,dot,midpoint,circle,line,mark,draw,arc,corner,angle,right,intersections,angleKey,slider}=K;
  const {row,rev,form,note}=T;
  const reveal=(u,k,zh,en)=>rev(u,k,zh,en),act=(s,k,val)=>({...s,[k]:Number(val)});
  function pairChord(d,theta,r){const normal=G.direction(theta),f=mul(normal,d),dir=K.perp(normal),step=Math.sqrt(Math.max(0,r*r-d*d));return [add(f,mul(dir,step)),add(f,mul(dir,-step)),f];}
  const chord={title:b('弦與圓心的距離','A chord and its distance from the centre'),initial:()=>({r:5,d:3,theta:90,second:-2,t:.35}),
    act(s,k,val){if(k==='r'){const r=+val;return {...s,r,d:clamp(s.d,-r+.25,r-.25),second:clamp(s.second,-r+.25,r-.25)};}return act(s,k,val);},
    move(s,k,xy){const p=v.world(xy),normal=G.direction(s.theta),[a,b]=pairChord(s.d,s.theta,s.r);
      if(k==='F')return {...s,t:clamp(dot(sub(p,a),sub(b,a))/dist(a,b)**2,0,1)};
      if(k==='A'||k==='B'){const fixed=k==='A'?b:a,delta=sub(at(bear(p),s.r),fixed);if(K.norm(delta)<.3)return s;
        const n=mul(K.perp(unit(delta)),k==='A'?-1:1);return {...s,theta:bear(n),d:dot(n,fixed)};}
      return {...s,second:clamp(dot(p,normal),-s.r+.25,s.r-.25)};},
    render(s,u){const [A,B,M]=pairChord(s.d,s.theta,s.r),F=G.lerp(A,B,s.t),[D,E,N]=pairChord(s.second,s.theta+35,s.r),pts={O,A,B,F};
      let g=circle(O,s.r)+line(A,B)+line(O,F,C.orange,2,'4 4')+mark('A',A)+mark('B',B)+mark('F',F,C.orange)+G.point(v,O);
      if(u.visible('foot')){pts.M=M;g+=line(O,M,C.purple)+right(M,O,A)+G.point(v,M,C.purple);}
      if(u.visible('other')){pts.D=D;pts.E=E;g+=line(D,E,C.blue)+mark('other',N,C.blue);}
      return draw(u,pts,g,note(u,'拖動 A 或 B 建立弦，再拖動 F，猜測最短距離的位置。','Drag either chord end. Slide F along it to predict the shortest distance from O.')+
        slider(u,'r',s,2,6,.25,'r')+slider(u,'d',s,-s.r+.25,s.r-.25,.25,b('弦的有向偏移','Signed chord offset'))+row(reveal(u,'foot','顯示垂足','Show perpendicular foot'),reveal(u,'other','比較另一條弦','Compare another chord'),reveal(u,'length','量度弦','Measure chord'))+
        (u.visible('other')?slider(u,'second',s,-s.r+.25,s.r-.25,.25,b('第二弦偏移','Second chord offset')):''),
        u.visible('length')?form(u,'length','AF ≈ '+num(dist(A,F))+'　 FB ≈ '+num(dist(F,B))+'　 AB ≈ '+num(dist(A,B))+(u.visible('other')?'　 DE ≈ '+num(dist(D,E)):'')):'');}
  };
  const inscribed={title:b('同一段弧，兩種角','Two angles on one arc'),initial:()=>({A:20,B:135,P:260,Q:200}),
    act(s,k,val){if(k==='diameter'){const B=turn(s.A+180),gap=x=>Math.min(turn(x-B),turn(B-x));return {...s,B,P:gap(s.P)<6?turn(B+70):s.P,Q:gap(s.Q)<6?turn(B+110):s.Q};}if(k==='switch')return angleKey(s,'P',at((s.A+turn(s.B-s.A)/2)+(turn(s.P-s.A)<turn(s.B-s.A)?180:0)),[s.A,s.B,s.Q]);return act(s,k,val);},
    move(s,k,p){return angleKey(s,k,v.world(p),['A','B','P','Q'].filter(x=>x!==k).map(x=>s[x]));},
    render(s,u){const A=at(s.A),B=at(s.B),P=at(s.P),Q=at(s.Q),ab=turn(s.B-s.A),ccw=turn(s.P-s.A)>ab,start=ccw?s.A:s.B,central=ccw?ab:360-ab,pts={A,B,P,O};
      let g=circle(O,5)+line(A,B)+line(A,P)+line(P,B)+mark('A',A)+mark('B',B)+mark('P',P,C.orange)+G.point(v,O);
      if(u.visible('arc'))g+=arc(O,start,central,5,C.orange);
      if(u.visible('angles'))g+=line(O,A,C.purple)+line(O,B,C.purple)+arc(O,start,central,1,C.purple)+corner(A,P,B);
      if(u.visible('second')){pts.Q=Q;g+=line(A,Q,C.blue)+line(Q,B,C.blue)+corner(A,Q,B,C.blue)+mark('Q',Q,C.blue);}
      return draw(u,pts,g,note(u,'把 P 移到弦的另一側，追蹤不經 P 的弧。','Move P across the chord and track the arc that excludes P.')+
        row(u.button('diameter',b('使 AB 成為直徑','Make AB a diameter')),u.button('switch',b('移到另一段','Switch segment')))+
        row(reveal(u,'arc','選出所對的弧','Show intercepted arc'),reveal(u,'angles','標示角','Mark angles'),reveal(u,'second','比較圓周上另一點','Compare another point'),reveal(u,'measure','量度角','Measure angles')),
        u.visible('measure')?form(u,'measure','∠APB ≈ '+num(angle(A,P,B))+'°　 '+u.t('所對圓心角','Intercepted central angle')+' = '+central+'°'+(u.visible('second')?'　 ∠AQB ≈ '+num(angle(A,Q,B))+'°':'')):'');}
  };
  const arcs={title:b('比較兩弧、弦與角','Compare arcs, chords and angles'),initial:()=>({a:60,c:120,r:3,r2:3,lock:true}),
    act(s,k,z){if(k==='lock')return {...s,lock:!s.lock};return act(s,k,z);},
    move(s,k,p){const x=k==='a'?-5:5;return {...s,[k]:clamp(Math.round(bear(v.world(p),[x,0])),5,355)};},
    render(s,u){let g='',pts={},data=[];
      [[-5,s.a,s.r,'a','A','B'],[5,s.c,s.lock?s.r:s.r2,'c','D','E']].forEach(([x,a,r,k,n,m])=>{const o=[x,0],A=at(0,r,o),B=at(a,r,o);
        pts[n]=A;pts[m]=B;g+=circle(o,r)+line(o,A)+line(o,B)+arc(o,0,a,r,C.teal)+mark(k,B)+G.point(v,o);if(u.visible('chord'))g+=line(A,B,C.orange,3);
        data.push({a,r,ch:dist(A,B),ar:r*G.radians(a)});});
      return draw(u,pts,g,slider(u,'a',s,5,355,1,b('左圓圓心角','Left central angle'))+slider(u,'c',s,5,355,1,b('右圓圓心角','Right central angle'))+slider(u,'r',s,1,4,.25,'r₁')+
        row(u.button('lock',s.lock?b('獨立改變半徑','Unlock radii'):b('使用相同半徑','Match radii')))+(s.lock?'':slider(u,'r2',s,1,4,.25,'r₂'))+
        row(reveal(u,'chord','連接弦端','Join chord ends'),reveal(u,'measure','比較長度','Compare lengths')),
        u.visible('measure')?form(u,'length',u.t('弧長','Arc lengths')+' ≈ '+data.map(t=>num(t.ar)).join(', ')+'　 '+u.t('弦長','Chord lengths')+' ≈ '+data.map(t=>num(t.ch)).join(', ')): '');
    }};
  const secants={title:b('轉動兩割線','Rotate two secants'),initial:()=>({P:[2,0],a:160,c:202}),
    act(s,k,val){if(k==='outside')return {...s,P:K.norm(s.P)>5?[2,0]:[8,0]};return act(s,k,val);},
    move(s,k,p){const xy=v.world(p);if(k==='P')return {...s,P:xy.map((a,i)=>clamp(a,i?-6:-9,i?6:9))};return {...s,[k]:bear(xy,s.P)};},
    render(s,u){const pts={P:s.P},hits=['a','c'].map(k=>intersections(s.P,G.direction(s[k]))),ids=[['A','B'],['C','D']];let g=circle(O,5);
      hits.forEach((pair,i)=>{const key=i?'c':'a',end=at(s[key],3,s.P);g+=line(at(s[key]+180,18,s.P),at(s[key],18,s.P),i?C.blue:C.teal)+mark(key,end,i?C.blue:C.teal);
        pair.forEach((p,j)=>{pts[ids[i][j]]=p;g+=G.point(v,p,C.ink,3);});});g+=mark('P',s.P,C.orange);
      const valid=hits.every(t=>t.length===2);
      if(valid&&u.visible('tri'))g+=G.poly(v,[s.P,pts.A,pts.C],C.teal,C.teal,.15)+G.poly(v,[s.P,pts.D,pts.B],C.orange,C.orange,.12);
      const products=valid?hits.map(([a,b])=>dist(a,s.P)*dist(b,s.P)):[];
      return draw(u,pts,g,note(u,'移動 P 或轉動任一割線，觀察哪個乘積保持。','Move P or turn either line. Which product survives a change of direction?')+
        row(u.button('outside',b('切換內／外點','Switch interior/exterior')),reveal(u,'tri','顯示對應三角形','Show corresponding triangles'),reveal(u,'product','比較乘積','Compare products'))+
        slider(u,'a',s,0,359,1,b('第一線方向','First line direction'))+slider(u,'c',s,0,359,1,b('第二線方向','Second line direction')),
        u.visible('product')?(valid?form(u,'product','PA × PB ≈ '+num(products[0])+'　 PC × PD ≈ '+num(products[1])):note(u,'其中一線沒有兩個相異交點。','One line has fewer than two distinct intersections.')):'');}
  };
  root.S5CircleProperties=[chord,inscribed,arcs,secants];root.S5ChordModel=pairChord;
})(globalThis);
