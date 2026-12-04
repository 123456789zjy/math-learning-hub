(function(root){
  'use strict';
  const G=root.S1Planar,M=root.MathRenderer,N=root.SchoolNumbers,U=root.S3CoordinateTools,C=G.colors;
  const W=440,H=344,eps=1e-8,near=(x,y)=>Math.abs(x-y)<eps;
  const num=x=>G.number(G.round(x,5)),pair=p=>'('+p.map(num).join(', ')+')';
  const row=(...items)=>G.actions(items.join(''));
  function formatText(value){
    return M.escape(value).replace(/([−-]?\d+)\/([−-]?\d+)|√(\d+)/g,(token,top,bottom,rad)=>{
      if(rad)return M.radical('<mn>'+rad+'</mn>');
      return M.fraction(top.replace('-','−'),bottom.replace('-','−'));
    });
  }
  const note=(u,z,e)=>'<p class="lab-caption">'+formatText(u.t(z,e))+'</p>';
  const ev=(u,key,z,e)=>'<p data-lab-result data-coordinate-evidence="'+key+'">'+formatText(u.t(z,e))+'</p>';
  const math=(u,key,x)=>'<div data-lab-result data-coordinate-evidence="'+key+'">'+u.math(x)+'</div>';
  const select=(u,...args)=>u.select(...args).replace('<label>','<label style="min-width:0;overflow:hidden;padding:2px">');
  const show=(u,k,z,e)=>u.reveal(k,[z,e],['收起'+z,'Hide '+e.toLowerCase()]);
  const snap=(n,step=.5)=>G.round(G.clamp(Math.round(n/step)*step,-12,12),6);
  function fit(points){
    const p=points.filter(Boolean);let xmin=Math.min(-2,...p.map(a=>a[0]))-1.6,xmax=Math.max(2,...p.map(a=>a[0]))+1.6;
    let ymin=Math.min(-2,...p.map(a=>a[1]))-1.5,ymax=Math.max(2,...p.map(a=>a[1]))+1.5;
    const scale=Math.min(26,(W-64)/(xmax-xmin),(H-55)/(ymax-ymin)),ox=W/2-(xmin+xmax)*scale/2,oy=H/2+(ymin+ymax)*scale/2,v=G.frame(ox,oy,scale);
    const [left,top]=v.world([22,19]),[right,bottom]=v.world([W-22,H-19]);
    return {...v,bounds:{xmin:left,xmax:right,ymin:bottom,ymax:top}};
  }
  function grid(v){
    const {xmin,xmax,ymin,ymax}=v.bounds;
    const step=[1,2,5,10,20,50,100,200,500].find(x=>x*v.scale>=13)||1000;
    let body='<g pointer-events="none">';
    for(let x=Math.ceil(xmin/step)*step;x<=xmax;x+=step)if(x)body+=G.line(v,[x,ymin],[x,ymax],C.grid,.8);
    for(let y=Math.ceil(ymin/step)*step;y<=ymax;y+=step)if(y)body+=G.line(v,[xmin,y],[xmax,y],C.grid,.8);
    body+=G.arrow(v,[xmin,0],[xmax+.15,0],C.muted,1.3)+G.arrow(v,[0,ymin],[0,ymax+.15],C.muted,1.3);
    return body+axisLabels(v).map(l=>G.label(v,l.at,l.text,l.color,l.size,l.shift,l.anchor)).join('')+'</g>';
  }
  function axisLabels(v){
    const {xmin,xmax,ymin,ymax}=v.bounds, step=[1,2,5,10,20,50,100,200,500].find(x=>x*v.scale>=13)||1000;
    const interval=step*(step*v.scale<23?4:2),labels=[];
    const push=(at,text,shift,anchor='middle',size=11,color=C.muted)=>labels.push({at,text,shift,anchor,size,color});
    for(let x=Math.ceil(xmin/interval)*interval;x<=xmax-.45;x+=interval)if(x)push([x,0],num(x),[0,12]);
    for(let y=Math.ceil(ymin/interval)*interval;y<=ymax-.45;y+=interval)if(y)push([0,y],num(y),[-7,0],'end');
    push([0,0],'0',[-8,11]);push([xmax,0],'x',[7,-10],'middle',15,C.ink);push([0,ymax],'y',[11,-4],'middle',15,C.ink);
    return labels;
  }
  function mapRect(v,action,field){
    const props=field===undefined?'data-lab-action="'+action+'" data-value=""':'data-coordinate-field="'+field+'"';
    return '<rect '+props+' data-coordinate-pick data-ox="'+v.cx+'" data-oy="'+v.cy+'" data-scale="'+v.scale+'" x="12" y="10" width="'+(W-24)+'" height="'+(H-20)+'" fill="transparent" style="cursor:crosshair"/>';
  }
  function plotEvents(){
    document.addEventListener('click',e=>{
      const rect=e.target.closest?.('[data-coordinate-pick]');if(!rect)return;
      const svg=rect.ownerSVGElement,transform=svg?.getScreenCTM();if(!transform)return;
      const {x,y}=new DOMPoint(e.clientX,e.clientY).matrixTransform(transform.inverse()),d=rect.dataset;
      const q=[(x-d.ox)/d.scale,(d.oy-y)/d.scale].map(n=>d.coordinateField===undefined?snap(n):Math.round(n*2)/2);
      if(d.coordinateField===undefined){rect.dataset.value=q.join(',');return;}
      const field=rect.closest('#practice')?.querySelector('[data-field="'+d.coordinateField+'"]');
      if(field&&!field.readOnly){field.value=pair(q);field.dispatchEvent(new Event('input',{bubbles:true}));}
    },true);
  }
  function pointMarks(v,items,u={}){
    const loc=[];
    items.filter(x=>x.p).forEach(e=>{const g=loc.find(g=>G.norm(G.sub(g[0].p,e.p))<eps);if(g)g.push(e);else loc.push([e]);});
    let body='';
    const boxes=axisLabels(v).map(({at,text,shift,anchor,size})=>{
      const [x,y]=G.add(v.point(at),shift),width=text.length*size*.68+3;
      const left=x-(anchor==='end'?width:width/2);
      return [left,y-size*.54,left+width,y+size*.54];
    }),vertices=loc.map(g=>v.point(g[0].p));
    for(const group of loc){
      const q=group[0].p,[x,y]=v.point(q),text=group.map(e=>e.name).join(' = ');
      if(group.length===1){
        const e=group[0];body+=e.drag?G.mark(v,q,e.drag,e.color||C.teal,u.t('拖動或用方向鍵移動 ','Drag or use arrow keys to move ')+e.name,5.5).replace(/data-step="[^"]+"/,'data-step="'+v.scale*.5+'"'):G.point(v,q,e.color||C.ink,4);
      }else{
        group.forEach((e,i)=>{
          if(!e.drag){body+=G.point(v,q,e.color||C.ink,4);return;}
          const a=2*Math.PI*i/group.length-Math.PI/2,b=a+2*Math.PI/group.length;
          const sector=r=>'M '+x+' '+y+' L '+(x+r*Math.cos(a))+' '+(y+r*Math.sin(a))+' A '+r+' '+r+' 0 0 1 '+(x+r*Math.cos(b))+' '+(y+r*Math.sin(b))+' Z';
          body+='<g data-lab-point="'+e.drag+'" data-x="'+x+'" data-y="'+y+'" data-step="'+v.scale*.5+'" role="button" tabindex="0" aria-label="'+e.name+'" style="touch-action:none;cursor:grab"><path d="'+sector(18)+'" fill="transparent"/><path d="'+sector(6)+'" fill="'+(e.color||C.teal)+'"/></g>';
        });
      }
      const w=text.length*8+4,placements=[[11,-14],[-15,-14],[14,14],[-14,15],[0,-25],[0,25],[29,-5],[-29,0],[30,-30],[-30,-30],[32,32],[-32,32],[0,-40],[0,40]];
      const chosen=placements.map(([dx,dy])=>{
        const cx=G.clamp(x+dx,w/2+3,W-w/2-3),cy=G.clamp(y+dy,9,H-9),box=[cx-w/2,cy-8,cx+w/2,cy+8];
        const clash=boxes.filter(([a,b,c,d])=>a<box[2]+2&&c>box[0]-2&&b<box[3]+2&&d>box[1]-2).length;
        const hit=vertices.filter(([a,b])=>a>=box[0]-3&&a<=box[2]+3&&b>=box[1]-3&&b<=box[3]+3).length;
        return {box,shift:[cx-x,cy-y],loss:5*clash+hit};
      }).sort((a,b)=>a.loss-b.loss)[0];boxes.push(chosen.box);body+=G.label(v,q,text,C.ink,15,chosen.shift);
    }
    return body;
  }
  function rightMark(v,c,a,b){
    const x=G.sub(a,c),y=G.sub(b,c);
    if(G.norm(x)<eps||G.norm(y)<eps||Math.abs(G.dot(x,y))>eps)return '';
    const d=G.mul(x,9/v.scale/G.norm(x)),f=G.mul(y,9/v.scale/G.norm(y));
    return G.line(v,G.add(c,d),G.add(G.add(c,d),f),C.purple,2)+G.line(v,G.add(c,f),G.add(G.add(c,d),f),C.purple,2);
  }
  const leg2=(a,b)=>G.dot(G.sub(a,b),G.sub(a,b));
  function rootTerm(q){
    const [n,d]=N.parse(String(G.round(q,8))),product=Number(n*d);
    if(!product)return {coef:N.frac(0),rad:1};
    let factor=1,rad=product;
    for(let p=2;p*p<=rad;p++)while(rad%(p*p)===0){factor*=p;rad/=p*p;}
    return {coef:N.frac(factor,d),rad};
  }
  const fracText=([n,d])=>String(n)+(d===1n?'':'/'+d);
  const fracHTML=([n,d])=>d===1n?String(n):M.fraction(String(n),String(d));
  function radical(q,html=true){
    const {coef,rad}=rootTerm(q);
    if(rad===1)return html?fracHTML(coef):fracText(coef);
    const root=html?M.radical('<mn>'+rad+'</mn>'):'√'+rad;
    const top=(coef[0]===1n?'':String(coef[0]))+root;
    return coef[1]===1n?top:html?M.fraction(top,String(coef[1])):top+'/'+coef[1];
  }
  function perimeter(qs){
    const groups=new Map();qs.forEach(q=>{const {coef,rad}=rootTerm(q);groups.set(rad,N.calc('+',groups.get(rad)||N.frac(0),coef));});
    return Array.from(groups).sort((a,b)=>a[0]-b[0]).map(([rad,c])=>{
      if(rad===1)return fracHTML(c);
      const top=(c[0]===1n?'':String(c[0]))+M.radical('<mn>'+rad+'</mn>');
      return c[1]===1n?top:M.fraction(top,String(c[1]));
    }).join(' + ');
  }
  function coords(u,points,name){
    const p=points[name]||[0,0];
    return select(u,'point',['編輯點','Edit point'],name,Object.keys(points).map(k=>[k,k]))+
      '<label>'+M.escape(u.t(name+' 的坐標對（半格）',name+' coordinate pair (half-grid)'))+' <input type="text" size="13" maxlength="40" data-lab-control="pair-input" value="'+M.escape(pair(p))+'"></label>'+
      u.range('coordX',[name+' 的 x 坐標',name+' · x coordinate'],p[0],-12,12,.5)+u.range('coordY',[name+' 的 y 坐標',name+' · y coordinate'],p[1],-12,12,.5);
  }
  function editablePair(raw){
    const p=U.parsePair(raw);
    return p&&p.every(x=>Number.isFinite(x)&&Math.abs(x)<=12&&near(x*2,Math.round(x*2)))?p:null;
  }
  const formatError=['請輸入 −12 至 12 的半格坐標對，例如 (−3/2, 2)。','Enter a half-grid coordinate pair from −12 to 12, for example (−3/2, 2).'];
  const plot={formatText,editablePair,formatError,W,H,fit,grid,mapRect,pointMarks,rightMark,num,pair,near,snap,row,note,ev,math,select,show,coords,fracText,fracHTML};
  root.S3DistancePlot=plot;
  if(typeof document!=='undefined')plotEvents();
  function initial(){return {A:[-3,1],B:[3,-7],C:null,point:'A',rule:'',chosen:'',slots:['','',''],checked:false,seen:[],msg:''};}
  function projections(a,b){return [[b[0],a[1]],[a[0],b[1]]];}
  function distance(s){
    const [dx,dy]=G.sub(s.B,s.A),axis=near(dx,0)||near(dy,0),qs=dx*dx+dy*dy;
    const match=s.C&&!axis?projections(s.A,s.B).findIndex(p=>G.norm(G.sub(p,s.C))<eps):-1;
    const anyRight=s.C&&!axis&&leg2(s.C,s.A)>0&&leg2(s.C,s.B)>0&&near(G.dot(G.sub(s.A,s.C),G.sub(s.B,s.C)),0);
    return {dx,dy,axis,zero:qs===0,qs,match,anyRight};
  }
  function refresh(s){
    if(s.rule)s={...s,C:projections(s.A,s.B)[s.rule==='horizontal'?0:1]};
    const d=distance(s);return d.match>=0&&!s.seen.includes(d.match)?{...s,seen:[...s.seen,d.match]}:s;
  }
  function movePoint(s,name,p){
    if(name==='C'&&s.rule)s={...s,rule:''};
    return refresh({...s,[name]:p,checked:false,msg:''});
  }
  const abPoints=s=>({A:s.A,B:s.B,C:s.C});
  const tokens=['AC²','BC²','AB²','AC','BC','AB'];
  function cornerFeedback(s){
    const d=distance(s);
    if(d.zero)return ['端點重合，距離為 0；沒有非退化的直角三角形。','The endpoints coincide. Their distance is zero and there is no nondegenerate right triangle.'];
    if(d.axis)return ['原線段已水平或垂直，其中一條分量長度為零，輔助三角形退化。','The original segment is horizontal or vertical. One component is zero, so the auxiliary triangle collapses.'];
    if(d.match>=0)return ['兩條直角邊分別平行於坐標軸，AB 是斜邊。','Both legs are axis-parallel and AB is the hypotenuse.'];
    if(d.anyRight)return ['∠ACB 確實是直角，但兩直角邊未沿坐標軸，不能直接讀出水平差和垂直差。','ACB is a right angle, but its legs are not axis-parallel. They do not directly give the coordinate differences.'];
    return ['由一點水平走，再垂直至另一點（或對調先後）。C 應和一端有相同 x，和另一端有相同 y。','Walk horizontally then vertically, or reverse those moves. C must share an x-coordinate with one endpoint and a y-coordinate with the other.'];
  }
  function distanceAct(s,k,v){
    if(k==='point')return {...s,point:v};
    if(k==='pair-input'){const p=editablePair(v);return p?movePoint(s,s.point,p):{...s,msg:'input'};}
    if(k==='corner-tap'){const p=U.parsePair(v);return p?movePoint(s,'C',p):s;}
    if(k==='coordX'||k==='coordY'){const p=(s[s.point]||[0,0]).slice();p[k==='coordX'?0:1]=+v;return movePoint(s,s.point,p);}
    if(k==='snap')return refresh({...s,C:projections(s.A,s.B)[v==='horizontal'?0:1],rule:'',point:'C',msg:'corner',checked:false});
    if(k==='check-corner')return {...s,msg:'corner'};
    if(k==='lock'){const d=distance(s);return s.rule?{...s,rule:'',msg:''}:d.match>=0?{...s,rule:d.match?'vertical':'horizontal',msg:'locked'}:{...s,msg:'corner'};}
    if(k==='reverse')return refresh({...s,A:s.B,B:s.A,rule:s.rule?(s.rule==='horizontal'?'vertical':'horizontal'):'',checked:false});
    if(k==='reflect')return movePoint(s,'B',v==='y'?[-s.B[0],s.B[1]]:[s.B[0],-s.B[1]]);
    if(k==='translate'){
      const d=v==='back'?[-2,-3]:[2,3],p=Object.fromEntries(Object.entries(abPoints(s)).map(([k,x])=>[k,x&&G.add(x,d)]));
      if(Object.values(p).some(x=>x&&x.some(n=>Math.abs(n)>12)))return {...s,msg:'bounds'};
      return refresh({...s,...p,checked:false,msg:''});
    }
    if(k==='pose'){
      const base=initial(),B={intro:[3,-7],horizontal:[3,1],vertical:[-3,-7],coincident:[-3,1]}[v];return {...base,B};
    }
    if(k==='token')return {...s,chosen:v};
    if(k==='slot'&&s.chosen){const slots=s.slots.slice();slots[+v]=s.chosen;return {...s,slots,chosen:'',checked:false};}
    if(k==='drop'){const [token,slot]=String(v).split('|');return distanceAct({...s,chosen:token},'slot',slot);}
    if(k==='check-squares')return {...s,checked:true};
    return s;
  }
  const axisLab={
    title:['構作水平、垂直的分量','Construct the two coordinate components'],initial,act:distanceAct,
    canDrop:(s,from,to)=>tokens.includes(from)&&['0','1','2'].includes(to),
    move(s,k,xy){if(!['A','B','C'].includes(k))return s;return movePoint(s,k,fit(Object.values(abPoints(s))).world(xy).map(x=>snap(x)));},
    render(s,u){
      const d=distance(s),v=fit(Object.values(abPoints(s))),p=abPoints(s),color=[C.teal,C.blue,C.orange];
      let body=grid(v)+mapRect(v,'corner-tap')+'<g pointer-events="none">'+G.line(v,s.A,s.B,C.ink,3);
      if(s.C)body+=G.line(v,s.A,s.C,C.orange,2,'6 3')+G.line(v,s.C,s.B,C.orange,2,'6 3');
      if(s.C&&u.visible('right'))body+=rightMark(v,s.C,s.A,s.B);
      body+='</g>'+pointMarks(v,Object.entries(p).map(([name,p],i)=>({name,p,drag:name,color:color[i]})),u);
      const fig=u.svg(body,['建立以 AB 為斜邊的直角三角形','Construct a right triangle with AB as hypotenuse'],W,H,'group');
      let ctl=note(u,'點選格點放置 C，使 AB 成為直角三角形的斜邊，兩直角邊沿坐標軸。還有另一個角點嗎？','Select a grid point for C so that AB is the hypotenuse and the legs are axis-parallel. Is there another possible corner?')+
        note(u,'A = '+pair(s.A)+'，B = '+pair(s.B)+(s.C?'，C = '+pair(s.C):''),'A = '+pair(s.A)+', B = '+pair(s.B)+(s.C?', C = '+pair(s.C):''))+
        row(u.button('snap',['走水平線再垂直','Horizontal then vertical'],'horizontal'),u.button('snap',['走垂直線再水平','Vertical then horizontal'],'vertical'),u.button('check-corner',['檢查角點','Check corner']),u.button('lock',s.rule?['解除角點鎖定','Unlock corner rule']:['鎖定此角點規則','Lock this corner rule']))+
        coords(u,p,s.point);
      if(s.msg==='input')ctl+=note(u,...formatError);
      if(s.msg==='corner')ctl+=ev(u,'corner',...cornerFeedback(s));
      if(s.msg==='locked')ctl+=note(u,'角點會繼續跟隨兩端的坐標。','The corner will follow the corresponding coordinates of both endpoints.');
      if(s.msg==='bounds')ctl+=note(u,'平移會超出操作範圍；端點保留原位。','The translation would leave the work area. The points are retained.');
      const controls=row(u.button('translate',['平移 (+2, +3)','Translate (+2, +3)'],'forward'),u.button('translate',['平移 (−2, −3)','Translate (−2, −3)'],'back'),u.button('reverse',['對調 A、B','Swap A and B']),u.button('reflect',['B 對 y 軸反射','Reflect B in the y-axis'],'y'))+
        row(...[['intro','原例','Original'],['horizontal','水平','Horizontal'],['vertical','垂直','Vertical'],['coincident','重合','Coincident']].map(([id,z,e])=>u.button('pose',[z,e],id)));
      let reveal=row(show(u,'run','水平距離','Horizontal distance'),show(u,'rise','垂直距離','Vertical distance'),show(u,'right','直角記號','Right-angle mark'),
        show(u,'walk','格線路程','Grid walk'),show(u,'exact','準確直距','Exact direct distance'),show(u,'decimal','近似直距','Approximate distance'),show(u,'general','距離公式','Distance formula'));
      if(u.visible('run'))reveal+=ev(u,'run','水平距離 = |'+num(s.B[0])+' − ('+num(s.A[0])+')| = '+num(Math.abs(d.dx))+' 單位。','Horizontal distance = |'+num(s.B[0])+' − ('+num(s.A[0])+')| = '+num(Math.abs(d.dx))+' units.');
      if(u.visible('rise'))reveal+=ev(u,'rise','垂直距離 = |'+num(s.B[1])+' − ('+num(s.A[1])+')| = '+num(Math.abs(d.dy))+' 單位。','Vertical distance = |'+num(s.B[1])+' − ('+num(s.A[1])+')| = '+num(Math.abs(d.dy))+' units.');
      if(u.visible('right')&&(d.axis||s.C&&d.match<0))reveal+=ev(u,'alignment',...cornerFeedback(s));
      if(u.visible('walk'))reveal+=ev(u,'walk','沿坐標軸走 '+num(Math.abs(d.dx)+Math.abs(d.dy))+' 單位。','Axis-aligned trip: '+num(Math.abs(d.dx)+Math.abs(d.dy))+' units.');
      if(u.visible('exact'))reveal+=math(u,'exact','AB² = '+num(d.dx*d.dx)+' + '+num(d.dy*d.dy)+' = '+num(d.qs)+'　AB = '+radical(d.qs));
      if(u.visible('decimal'))reveal+=ev(u,'decimal','直線距離約 '+num(Math.sqrt(d.qs))+' 單位。','Direct distance ≈ '+num(Math.sqrt(d.qs))+' units.');
      if(u.visible('general')&&s.seen.length===2)reveal+=note(u,'兩種角點所得的水平長和垂直長相同，所以得出相同的直距。','Both projection corners give the same horizontal and vertical lengths, hence the same direct distance.');
      if(u.visible('general'))reveal+=math(u,'general','AB = '+M.radical('<mrow><msup><mrow><mo>(</mo><msub><mi>x</mi><mn>2</mn></msub><mo>−</mo><msub><mi>x</mi><mn>1</mn></msub><mo>)</mo></mrow><mn>2</mn></msup><mo>+</mo><msup><mrow><mo>(</mo><msub><mi>y</mi><mn>2</mn></msub><mo>−</mo><msub><mi>y</mi><mn>1</mn></msub><mo>)</mo></mrow><mn>2</mn></msup></mrow>'));
      let build='';
      if(s.C&&!d.axis){
        build=note(u,'選擇長度或平方項，組成這個三角形的畢氏等式。','Choose lengths or squared lengths to build the Pythagorean statement for this triangle.')+
          row(...tokens.map(t=>'<button type="button" data-lab-action="token" data-object="'+t+'" data-value="'+t+'" aria-pressed="'+(s.chosen===t)+'" style="touch-action:none">'+t+'</button>'))+
          row(...s.slots.map((t,i)=>'<button type="button" data-lab-action="slot" data-receiver="'+i+'" data-value="'+i+'">'+(i===1?'+ ':i===2?'= ':'')+(t||'□')+'</button>'),u.button('check-squares',['核對等式','Check statement']));
        if(s.checked){
          const ok=d.match>=0&&s.slots[2]==='AB²'&&[s.slots[0],s.slots[1]].sort().join()==='AC²,BC²';
          build+=ev(u,'statement',ok?'兩直角邊的平方和等於斜邊的平方。':d.match<0?cornerFeedback(s)[0]:'用兩條直角邊的平方相加，右端應是斜邊的平方。',ok?'The squared legs add to the squared hypotenuse.':d.match<0?cornerFeedback(s)[1]:'Add the squared legs and put the squared hypotenuse on the right.');
        }
      }
      return G.workspace(fig,ctl)+controls+build+reveal;
    }
  };
  const edges={AB:['A','B','C'],BC:['B','C','A'],AC:['A','C','B']};
  function triangle(s){
    const p=abPoints(s),qs=Object.fromEntries(Object.entries(edges).map(([k,[a,b]])=>[k,leg2(p[a],p[b])]));
    const det=G.cross(G.sub(p.B,p.A),G.sub(p.C,p.A)),longest=Object.keys(qs).filter(k=>near(qs[k],Math.max(...Object.values(qs))));
    const sorted=Object.values(qs).sort((a,b)=>a-b),right=!near(det,0)&&near(sorted[0]+sorted[1],sorted[2])?edges[longest[0]][2]:null;
    const [a,b,c]=edges[s.base],d=G.sub(p[b],p[a]),foot=qs[s.base]?G.add(p[a],G.mul(d,G.dot(G.sub(p[c],p[a]),d)/qs[s.base])):null;
    return {qs,det,valid:!near(det,0),longest,right,area:Math.abs(det)/2,foot,apex:p[c]};
  }
  const triInitial=()=>({A:[-2,1],B:[1,5],C:[5,2],point:'C',base:'AB',selected:[],prediction:'',checked:false});
  const triangleLab={
    title:['比較三邊的平方','Compare the three squared side lengths'],initial:triInitial,
    move(s,k,xy){return ['A','B','C'].includes(k)?{...s,[k]:fit(Object.values(abPoints(s))).world(xy).map(x=>snap(x)),checked:false}:s;},
    act(s,k,v){
      if(k==='point'||k==='base'||k==='prediction')return {...s,[k]:v,checked:false,inputError:false};
      if(k==='pair-input'){const p=editablePair(v);return p?{...s,[s.point]:p,checked:false,inputError:false}:{...s,inputError:true};}
      if(k==='coordX'||k==='coordY'){const p=s[s.point].slice();p[k==='coordX'?0:1]=+v;return {...s,[s.point]:p,checked:false};}
      if(k==='edge')return {...s,selected:s.selected.includes(v)?s.selected.filter(x=>x!==v):[...s.selected,v]};
      if(k==='test')return {...s,checked:true};
      if(k==='pose')return {...triInitial(),C:v==='near'?[4,2]:v==='line'?[4,9]:v==='repeat'?[1,5]:[5,2]};
      return s;
    },
    render(s,u){
      const g=triangle(s),p=abPoints(s),v=fit([...Object.values(p),...(u.visible('area')&&g.valid?[g.foot]:[])]);
      let body=grid(v)+G.poly(v,[s.A,s.B,s.C],C.ink,C.teal,.05);
      for(const [name,[a,b]] of Object.entries(edges)){
        body+='<g data-lab-action="edge" data-value="'+name+'" role="button" tabindex="0" aria-label="'+name+'">'+G.line(v,p[a],p[b],'transparent',16)+
          G.line(v,p[a],p[b],s.selected.includes(name)?C.orange:C.ink,s.selected.includes(name)?4:2)+'</g>';
      }
      if(u.visible('converse')&&g.right){
        const other=Object.keys(p).filter(k=>k!==g.right);body+=rightMark(v,p[g.right],p[other[0]],p[other[1]]);
      }
      if(u.visible('area')&&g.valid){
        const [a,b]=edges[s.base];body+=G.line(v,p[a],g.foot,C.muted,1.3,'4 4')+G.line(v,g.apex,g.foot,C.purple,2,'4 3')+rightMark(v,g.foot,leg2(p[a],g.foot)>eps?p[a]:p[b],g.apex);
      }
      body+=pointMarks(v,Object.keys(p).map(k=>({name:k,p:p[k],drag:k})),u);
      let ctl=note(u,'選邊比較平方，再指出最大平方邊對面的頂點。這裏是否真的有直角？','Select sides and compare squares. Which vertex faces the largest squared side, and is its angle actually right?')+
        note(u,Object.keys(p).map(k=>k+' = '+pair(p[k])).join('，'),Object.keys(p).map(k=>k+' = '+pair(p[k])).join(', '))+
        row(...Object.keys(edges).map(k=>u.button('edge',k,k,s.selected.includes(k))))+coords(u,p,s.point)+
        select(u,'prediction',['我的直角判斷','My right-angle claim'],s.prediction,[['',['選擇','Choose']],...['A','B','C'].map(k=>[k,'∠'+k]),['none',['沒有直角','No right angle']],['degenerate',['沒有非退化三角形','No nondegenerate triangle']]])+
        u.button('test',['核對判斷','Check my claim']);
      if(s.inputError)ctl+=note(u,...formatError);
      if(s.checked){
        const correct=s.prediction===(g.valid?(g.right||'none'):'degenerate');
        ctl+=ev(u,'claim',correct?'判斷正確。':'請先確認三點不共線，再檢查最大平方是否等於另兩個平方的和。',correct?'Claim verified.':'First rule out collinear vertices, then test whether the largest square equals the sum of the other two.');
      }
      let rev=row(show(u,'squares','所選邊的平方','Selected squared lengths'),show(u,'converse','逆定理檢驗','Converse test'),show(u,'area','底、高及面積','Base, height and area'),show(u,'perimeter','周界','Perimeter'));
      if(u.visible('squares'))rev+=s.selected.length?math(u,'squares',s.selected.map(k=>k+'² = '+num(g.qs[k])).join('　')):note(u,'先在圖上選擇要比較的邊。','Select the sides to compare on the diagram.');
      if(u.visible('converse')){
        const l=g.longest[0],rest=Object.keys(edges).filter(k=>k!==l);
        rev+=g.valid?math(u,'converse',rest.map(k=>k+'²').join(' + ')+' = '+rest.map(k=>num(g.qs[k])).join(' + ')+' '+(g.right?'=':'≠')+' '+num(g.qs[l])+' = '+l+'²')+ev(u,'angle',g.right?'∠'+g.right+' 是直角。':'三個頂角都不是直角。',g.right?'∠'+g.right+' is right.':'None of the three vertex angles is right.'):
          ev(u,'converse','三點共線或有重點，不能用三角形的逆定理判定直角。','The points are collinear or repeated. There is no triangle angle to classify by the converse.');
      }
      if(u.visible('area'))rev+=select(u,'base',['選作底的邊','Choose a base'],s.base,Object.keys(edges).map(k=>[k,k]))+(g.valid?
        math(u,'area',s.base+' = '+radical(g.qs[s.base])+'　 h = '+M.fraction(num(Math.abs(g.det)),radical(g.qs[s.base]))+'　 '+u.t('面積','Area')+' = '+fracHTML(N.parse(String(g.area)))+' '+u.t('平方單位','square units')):
        ev(u,'area','退化配置的面積為 0 平方單位。','The degenerate configuration has area 0 square units.'));
      if(u.visible('perimeter'))rev+=g.valid?math(u,'perimeter','AB + BC + AC = '+perimeter(Object.values(g.qs))+' '+u.t('單位','units')):ev(u,'perimeter','這三點沒有圍成三角形。','These points do not enclose a triangle.');
      return G.workspace(u.svg(body,['三點及所選邊','Three vertices and selected sides'],W,H,'group'),ctl)+row(...[['right','原來的三點','Original points'],['near','移動 C','Move C'],['line','共線','Collinear'],['repeat','重點','Repeated point']].map(([id,z,e])=>u.button('pose',[z,e],id)))+rev;
    }
  };
  function drawQuestion(u,points,lines,field){
    const v=fit(Object.values(points)),entries=Object.entries(points);
    let body=grid(v)+(field===undefined?'':mapRect(v,'',field));
    body+='<g pointer-events="none">'+lines.map(([a,b])=>G.line(v,points[a],points[b],C.ink,2)).join('')+'</g>';
    if(field!==undefined)body+='<g data-coordinate-overlay="'+field+'" data-a="'+points.A.join(',')+'" data-b="'+points.B.join(',')+'" data-scale="'+v.scale+'" data-ox="'+v.cx+'" data-oy="'+v.cy+'" pointer-events="none"></g>';
    return u.svg(body+pointMarks(v,entries.map(([name,p])=>({name,p})),u),['題目所給的坐標圖','Coordinate diagram for this question'],W,H,field===undefined?'img':'group');
  }
  function practiceOverlay(){
    const host=document.querySelector('[data-form-lab][data-section="9.1-distance-between-points"]');if(!host)return;
    function draw(){
      const panel=host.querySelector('#practice'),layer=panel?.querySelector('[data-coordinate-overlay]');if(!layer)return;
      const raw=panel.querySelector('[data-field="'+layer.dataset.coordinateOverlay+'"]')?.value,p=U.parsePair(raw),d=layer.dataset;
      if(!p||p.some(x=>!Number.isFinite(x)||Math.abs(x)>100)){layer.replaceChildren();return;}
      const v=G.frame(+d.ox,+d.oy,+d.scale),a=U.parsePair(d.a),b=U.parsePair(d.b);
      layer.innerHTML=G.line(v,a,p,C.orange,2,'5 4')+G.line(v,p,b,C.orange,2,'5 4')+G.point(v,p,C.orange,5)+G.label(v,p,'C',C.orange,15,[0,-14]);
    }
    host.addEventListener('input',e=>{if(e.target.hasAttribute('data-field'))draw();});
    new MutationObserver(rs=>{if(rs.some(r=>Array.from(r.addedNodes).some(n=>n.nodeType===1&&n.querySelector?.('[data-coordinate-overlay]'))))draw();}).observe(host,{subtree:true,childList:true});
  }
  plot.drawQuestion=drawQuestion;
  function stripUnit(x,dimension){
    const t=String(x??'').trim(),match=/(square units?|units?²|units?\^2|平方單位|units?|單位)$/i.exec(t);
    if(!match)return t;
    const supplied=/^(?:square|平方)|(?:²|\^2)$/i.test(match[0])?2:1;
    return supplied===dimension?t.slice(0,match.index).trim():'';
  }
  const answerN=(x,n,dimension=1)=>N.same(N.parse(stripUnit(x,dimension)),N.parse(String(n)));
  const answerRoot=(x,n)=>n===0?answerN(x,0):N.matchesPositiveRoot(stripUnit(x,1),N.parse(String(n)));
  const b=(z,e)=>[z,e],random=(r,a,b)=>G.integer(r,a,b),banks=[['axis','walk'],['projection','perimeter'],['axis-area','converse']];
  function generate(r,l,forced,first=false){
    const family=forced||banks[l][random(r,0,1)],q={family};let p,lines=[];
    if(family==='axis'||family==='walk'){
      const start=first&&family==='axis'?[-4,-2]:[random(r,-6,3),random(r,-7,2)],xStep=family==='axis'&&first?0:family==='axis'&&r()<.5?0:random(r,2,8),yStep=family==='axis'&&xStep?0:first?7:random(r,2,8);
      const end=G.add(start,[xStep*(r()<.5||first?1:-1),yStep*(r()<.5||first?1:-1)]);p={A:start,B:end};lines=[['A','B']];
      const walk=Math.abs(xStep)+Math.abs(yStep),d2=leg2(start,end);
      if(family==='axis'){
        q.prompt=b('A'+pair(start)+'、B'+pair(end)+'。求 AB 的長度，並解釋對調兩點時長度會怎樣。','A'+pair(start)+' and B'+pair(end)+'. Find AB and explain what happens to the length after swapping the endpoints.');
        q.fields=[b('AB（單位）','AB (units)'),b('對調端點的影響','Effect of swapping endpoints')];
        q.fieldChoices={1:[['neg',b('距離變為負數','The distance becomes negative')],['same',b('差的符號相反，絕對值相同','The difference changes sign but its absolute value stays the same')]]};
        q.answer=[walk,'same'];q.grade=x=>Array.isArray(x)&&answerN(x[0],walk)&&x[1]==='same';
        q.diagnose=x=>Array.isArray(x)&&(answerN(x[0],-walk)||x[1]==='neg')?b('對調端點會改變坐標差的正負；長度是其絕對值。','Swapping endpoints reverses the difference. Use its absolute value for length.'):q.hint;
        q.solution=b('沿同一坐標線的距離是坐標差的絕對值 '+walk+'。','The length along the coordinate line is the absolute difference, '+walk+' units.');
      }else{
        q.prompt=b('由 A'+pair(start)+' 出發，只沿水平及垂直方向各走一段至 B'+pair(end)+'。求這段路程及直接距離 AB 的平方。','From A'+pair(start)+', take one horizontal and one vertical step to B'+pair(end)+'. Find the grid-walk length and the square of the direct distance AB.');
        q.fields=[b('格線路程（單位）','Grid walk (units)'),b('AB²（平方單位）','AB² (square units)')];q.answer=[walk,d2];q.grade=x=>Array.isArray(x)&&answerN(x[0],walk)&&answerN(x[1],d2,2);
        q.diagnose=x=>Array.isArray(x)&&answerN(x[1],walk*walk,2)?b('路程的平方包含兩段長度的交叉項。直接距離的平方是水平長平方加垂直長平方。','Squaring the whole walk includes a cross term. For the direct distance, add the squares of the two component lengths.'):q.hint;
        q.solution=b('格線路程 '+walk+'；AB² = '+d2+'。','The walk has length '+walk+'; the squared direct length is '+d2+'.');
      }
      q.hint=b('水平及垂直距離都由坐標差的絕對值給出。','Each component length is an absolute coordinate difference.');
    }else if(family==='projection'){
      const a=first?[-3,4]:[random(r,-6,2),random(r,-3,6)],d=first?[5,-3]:[random(r,2,7)*(r()<.5?-1:1),random(r,2,6)*(r()<.5?-1:1)],end=G.add(a,d),xs=Math.abs(d[0]),ys=Math.abs(d[1]),q2=leg2(a,end);
      p={A:a,B:end};lines=[['A','B']];q.figure=u=>drawQuestion(u,p,lines,0);
      q.prompt=b('由 A'+pair(a)+' 至 B'+pair(end)+'。在圖上點選或輸入一個角點 C，使兩直角邊沿坐標軸，再填水平長、垂直長及準確距離 AB。','From A'+pair(a)+' to B'+pair(end)+', click the grid or enter a corner C for an axis-aligned right triangle. Give the horizontal length, vertical length and exact AB.');
      q.fields=[b('角點 C (x, y)','Corner C (x, y)'),b('水平長','Horizontal length'),b('垂直長','Vertical length'),b('準確距離 AB','Exact distance AB')];
      const corners=projections(a,end);q.answer=[pair(corners[0]),xs,ys,radical(q2,false)];
      q.grade=x=>Array.isArray(x)&&corners.some(c=>U.samePair(x[0],c))&&answerN(x[1],xs)&&answerN(x[2],ys)&&answerRoot(x[3],q2);
      q.hint=b('C 和一點同 x，與另一點同 y；AB 是斜邊。','C shares one endpoint’s x and the other’s y. AB is the hypotenuse.');
      q.diagnose=x=>Array.isArray(x)&&answerN(x[3],q2)?b('這是 AB² 的平方單位數。求長度還要取正平方根。','That is AB² in square units. Take the positive square root to get a length.'):
        Array.isArray(x)&&answerN(x[3],xs+ys)?b('把兩分量相加得到沿格線的路程。圖中 AB 是直線。','The sum gives the grid walk. AB is the direct segment.'):q.hint;
      q.solution=b('C 可為 '+pair(corners[0])+' 或 '+pair(corners[1])+'；兩分量 '+xs+'、'+ys+'，AB = '+radical(q2,false)+'。',
        'C can be '+pair(corners[0])+' or '+pair(corners[1])+'. The legs are '+xs+' and '+ys+', giving AB = '+radical(q2,false)+'.');
    }else if(family==='perimeter'){
      const a=[random(r,-6,2),random(r,-6,2)],m=random(r,1,3),d=r()<.5?-1:1;
      p={A:a,B:G.add(a,[3*m*d,0]),C:G.add(a,[0,4*m])};lines=[['A','B'],['B','C'],['C','A']];
      q.prompt=b('A'+pair(p.A)+'、B'+pair(p.B)+'、C'+pair(p.C)+'。求周界和面積。','A'+pair(p.A)+', B'+pair(p.B)+' and C'+pair(p.C)+'. Find the perimeter and area.');
      q.fields=[b('周界（單位）','Perimeter (units)'),b('面積（平方單位）','Area (square units)')];q.answer=[12*m,6*m*m];q.grade=x=>Array.isArray(x)&&q.answer.every((n,i)=>answerN(x[i],n,i===1?2:1));
      q.hint=b('先找出兩條互相垂直的邊，再求第三邊。','Identify the perpendicular sides before finding the third side.');
      q.diagnose=x=>Array.isArray(x)&&answerN(x[1],12*m*m,2)?b('底乘高計算的是外接長方形面積；三角形佔一半。','Base times height gives the enclosing rectangle. The triangle occupies half of it.'):q.hint;
      q.solution=b('三邊長 '+3*m+'、'+4*m+'、'+5*m+'；周界 '+12*m+'，面積 '+6*m*m+'。','Side lengths are '+3*m+', '+4*m+' and '+5*m+', giving perimeter '+12*m+' and area '+6*m*m+'.');
    }else if(family==='axis-area'){
      const a=first?-2:-random(r,1,4),bLen=first?10:2*random(r,5,10),height=first?6:random(r,4,9),iso=first||r()<.5;
      const cx=a+bLen,bx=a+bLen/2+(iso?0:1);p={A:[a,0],B:[bx,height]};lines=[['A','B']];
      const area=bLen*height/2,left=leg2(p.A,p.B),right=leg2([cx,0],p.B),base=bLen*bLen,isoActual=new Set([left,right,base]).size<3;
      q.prompt=b('A'+pair(p.A)+'、B'+pair(p.B)+'，C 在正 x 軸上，△ABC 面積為 '+area+' 平方單位。求 C，判斷是否等腰，以 AB² 和 BC² 核對。',
        'A'+pair(p.A)+' and B'+pair(p.B)+'. C lies on the positive x-axis and △ABC has area '+area+' square units. Find C and decide if the triangle is isosceles. Check AB² and BC².');
      q.fields=[b('C (x, y)','C (x, y)'),b('是否等腰？','Is it isosceles?'),['AB²','AB²'],['BC²','BC²']];q.fieldChoices={1:[['yes',b('是','Yes')],['no',b('否','No')]]};q.answer=[pair([cx,0]),isoActual?'yes':'no',left,right];
      q.grade=x=>Array.isArray(x)&&U.samePair(x[0],[cx,0])&&x[1]===q.answer[1]&&answerN(x[2],left,2)&&answerN(x[3],right,2);
      q.hint=b('用 x 軸上的 AC 作底；頂點 B 的 y 坐標給出垂直高度。注意 C 在哪一側。','Use AC on the x-axis as base. The y-coordinate of B supplies the vertical height. Check which side is allowed for C.');
      q.diagnose=x=>Array.isArray(x)&&U.samePair(x[0],[a-bLen,0])?b('這是另一直線方向的解，但題目指定 C 在正 x 軸上。','That gives the other possible endpoint on the line. This problem requires the positive x-axis.'):q.hint;
      q.solution=b('AC = 2 × '+area+' ÷ '+height+' = '+bLen+'，C'+pair([cx,0])+'。三個平方為 '+left+'、'+right+'、'+base+'，所以三角形'+(isoActual?'是等腰三角形。':'沒有等長的邊。'),'AC = 2 × '+area+' ÷ '+height+' = '+bLen+', so C'+pair([cx,0])+'. The three squared lengths are '+left+', '+right+' and '+base+'. '+(isoActual?'Two sides are equal, so the triangle is isosceles.':'All sides are different.'));
    }else{
      const a=[random(r,-4,2),random(r,-4,2)],step=random(r,1,3),right=first||r()<.5;
      p={A:a,B:G.add(a,[2*step,step]),C:G.add(a,[3*step+(right?0:1),-step])};lines=[['A','B'],['B','C'],['C','A']];
      const g=triangle({...p,base:'AB'});q.prompt=b('A'+pair(p.A)+'、B'+pair(p.B)+'、C'+pair(p.C)+'。用三個平方邊長檢查直角所在的頂點（如沒有，選「無」），並求面積。',
        'A'+pair(p.A)+', B'+pair(p.B)+' and C'+pair(p.C)+'. Use the three squared side lengths to identify the right-angle vertex, or select none, and find the area.');
      q.fields=[b('直角頂點','Right-angle vertex'),b('面積（平方單位）','Area (square units)')];q.fieldChoices={0:[...['A','B','C'].map(k=>[k,k]),['none',b('無','None')]]};q.answer=[g.right||'none',g.area];
      q.grade=x=>Array.isArray(x)&&x[0]===q.answer[0]&&answerN(x[1],g.area,2);q.hint=b('找最長的邊，再比較它的平方和另外兩邊的平方和。','Find the longest side and compare its square with the sum of the other two squares.');
      q.diagnose=x=>Array.isArray(x)&&x[0]&&x[0]!==q.answer[0]?b('只看兩邊相等或圖形外觀不能判直角。先比較三個平方，再找最大邊對面的頂點。','Equal sides or visual appearance alone cannot establish a right angle. Compare the three squares and locate the vertex opposite the longest side.'):q.hint;
      q.solution=b('AB²、BC²、AC² 分別為 '+Object.values(g.qs).join('、')+ '。'+(g.right?'最大平方等於另外兩個平方的和，直角在 '+g.right+'。':'最大平方不等於另外兩平方的和，沒有直角。')+'面積 '+num(g.area)+'。','AB², BC², AC² are '+Object.values(g.qs).join(', ')+', respectively. '+(g.right?'The largest equals the sum of the others, so '+g.right+' is the right-angle vertex.':'The largest differs from the sum of the others, so there is no right angle.')+' Area '+num(g.area)+' square units.');
    }
    q.figure||=(u=>drawQuestion(u,p,lines));q.diagnose||=()=>q.hint;return q;
  }
  if(typeof document!=='undefined')practiceOverlay();
  const seen=[0,0,0],section={number:1,path:'9.1-distance-between-points',practiceText:formatText,title:['兩點之間的距離','Distance between Two Points'],modules:[axisLab,triangleLab],generate:(r,l)=>generate(r,l),
    practice(r,l){const list=banks[l],i=seen[l]++;return generate(r,l,list[i%list.length],i<list.length);}};
  (root.S3Coordinates||={})[1]=section;
  if(typeof module!=='undefined'&&module.exports)module.exports={section,plot,distance,triangle,radical,perimeter,generate,banks,cornerFeedback};
})(globalThis);
