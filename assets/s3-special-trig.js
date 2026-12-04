/* S3 7.3–7.4 · exact lengths, normalized areas and justified algebraic rewrites. */
(function(root){
  'use strict';
  const G=root.S1Planar,M=root.MathRenderer,N=root.SchoolNumbers,C=G.colors;
  const {add,sub,mul,norm,dot,near,midpoint,rotate,clamp,bearing,angle,direction}=G,W=432,H=306;
  const frac=(n,d=1)=>N.frac(n,d),eqFrac=(s,target)=>N.same(N.parse(String(s??'').normalize('NFKC').trim()),target);
  const rtxt=([n,d])=>d===1n?String(n):n+'/'+d;
  const rhtml=([n,d])=>d===1n?String(n):M.fraction(String(n),String(d));
  const rootHTML=n=>M.radical('<mn>'+Number(n)+'</mn>'),num=n=>String(+n.toFixed(4));
  const F=['sin','cos','tan'],degrees=[30,45,60],bi=(z,e)=>[z,e];
  const exact={30:['1/2','√3/2','√3/3'],45:['√2/2','√2/2','1'],60:['√3/2','1/2','√3']};
  const squares={30:[[1,4],[3,4],[1,3]],45:[[1,2],[1,2],[1,1]],60:[[3,4],[1,4],[3,1]]};
  function monomial(s){return s.replace(/√(\d+)/g,(_,n)=>rootHTML(n));}
  function exactHTML(s){const [n,d]=s.split('/');return d?M.fraction(monomial(n),monomial(d)):monomial(n);}
  const note=(u,z,e)=>'<p class="lab-caption">'+M.escape(u.t(z,e))+'</p>';
  const result=(k,html)=>'<div data-lab-result data-trig-evidence="'+k+'">'+html+'</div>';
  const row=(...a)=>G.actions(a.join(''));
  const show=(u,k,z,e)=>u.reveal(k,[z,e],['收起'+z,'Hide '+e.toLowerCase()]);
  const select=(u,k,title,val,items)=>u.select(k,title,val,items).replace('<label>','<label style="display:flex;width:100%;padding:.2rem;overflow:clip">').replace('<select ','<select style="width:100%" ');
  const choice=(s)=>[s,s],pick=(r,a)=>a[G.integer(r,0,a.length-1)],cleanSegment=s=>String(s).trim().toUpperCase().split('').sort().join('');
  const segment=(a,b)=>cleanSegment(a+b),units=(raw,u)=>String(raw??'').normalize('NFKC').trim().replace(u==='deg'?/\s*°$/:/\s*(?:cm|厘米)$/i,'').trim();
  const isRoot=(raw,n,d=1)=>N.matchesPositiveRoot(raw,frac(n,d));
  const src=(html,k)=>html.replace('<button ','<button data-object="'+k+'" ');
  const recv=(html,k)=>html.replace('<button ','<button data-receiver="'+k+'" ');
  const svgAction=(key,val,label,content,extra='')=>'<g data-lab-action="'+key+'" data-value="'+val+'" aria-label="'+M.escape(label)+'" tabindex="0" role="button" style="cursor:pointer" '+extra+'>'+content+'</g>';
  const marker=(v,p,k,u,names)=>G.mark(v,p,k,C.teal,u.t(...names),6).replace(/data-step="[^"]+"/,'data-step="7"');
  const initialCut=()=>({shape:'square',square:4,equilateral:8,turn:0,cut:[],foot:.24,half:0,ref:0,func:'sin',pair:[],earned:{},pin:null,notice:''});
  function cutPoints(s){
    const z=s[s.shape],h=z/2;
    const ps=s.shape==='square'?{A:[-h,-h],B:[h,-h],C:[h,h],D:[-h,h]}:
      {A:[0,z*Math.sqrt(3)/3],B:[-h,-z*Math.sqrt(3)/6],C:[h,-z*Math.sqrt(3)/6],T:[h*s.foot,-z*Math.sqrt(3)/6]};
    return Object.fromEntries(Object.entries(ps).map(([n,p])=>[n,rotate(p,s.turn)]));
  }
  function cutGeometry(s){
    const p=cutPoints(s),sq=s.shape==='square',valid=sq?s.cut.length===2:near(s.foot,0);
    if(!valid)return {p,valid:false};
    let tri;
    if(sq){
      const i='ABCD'.indexOf(s.cut[0]),j=(i+(s.half?3:1))%4;
      tri=[s.cut[0],'ABCD'[j],s.cut[1]];
    }else tri=['A','T',s.half?'C':'B'];
    const corner=tri[s.ref?2:0],other=tri[s.ref?0:2],right=tri[1];
    return {p,valid,tri,corner,right,degree:sq?45:s.ref?60:30,
      opp:segment(other,right),adj:segment(right,corner),hyp:segment(other,corner)};
  }
  const properPair=(g,f)=>f==='sin'?[g.opp,g.hyp]:f==='cos'?[g.adj,g.hyp]:[g.opp,g.adj];
  const rightPair=(s,g)=>g.valid&&s.pair.length===2&&properPair(g,s.func).every((v,i)=>s.pair[i]===v);
  // One drawing unit has the same length throughout every similarity experiment.
  const cutView=()=>G.frame(W/2,H/2,17.4);
  function joinCorners(s,a,b){
    if(!'ABCD'.includes(a)||!'ABCD'.includes(b)||a===b)return {...s,cut:[a],pair:[],notice:'different'};
    if(Math.abs('ABCD'.indexOf(a)-'ABCD'.indexOf(b))!==2)return {...s,cut:[a],pair:[],notice:'edge'};
    return {...s,cut:[a,b],half:0,ref:0,pair:[],notice:''};
  }
  function cutAct(s,key,raw){
    const n=Number(raw),g=cutGeometry(s);
    if(key==='drop'){const [a,b]=String(raw).split('|');return a?.startsWith('vertex-')&&b?.startsWith('tip-')?joinCorners(s,a.slice(7),b.slice(4)):s;}
    if(key==='shape'&&['square','equilateral'].includes(raw))return {...s,shape:raw,half:0,ref:0,pair:[],notice:''};
    if(key==='turn')return {...s,turn:G.turn(s.turn+90)};
    if(key==='scale'&&Number.isFinite(n)&&n>=(s.shape==='square'?2:4)&&n<=(s.shape==='square'?8:12))
      return {...s,[s.shape]:Math.round(n*2)/2};
    if(key==='corner'&&s.shape==='square'&&/^[ABCD]$/.test(raw))return s.cut.length===1?joinCorners(s,s.cut[0],raw):{...s,cut:[raw],pair:[],notice:''};
    if(key==='clear')return {...s,cut:[],pair:[],notice:''};
    if(key==='foot'&&s.shape==='equilateral'&&Number.isFinite(n)&&n>-1&&n<1)return {...s,foot:n,pair:near(n,0)?s.pair:[],notice:''};
    if(key==='half'&&[0,1].includes(n))return {...s,half:n,pair:[],notice:''};
    if(key==='ref'&&[0,1].includes(n))return {...s,ref:n,pair:[],notice:''};
    if(key==='func'&&F.includes(raw))return {...s,func:raw,pair:[],notice:''};
    if((key==='side'||key==='figure-side')&&g.valid&&[g.opp,g.adj,g.hyp].includes(raw)){
      const pair=s.pair.length===1?[s.pair[0],raw]:[raw];
      return {...s,pair,notice:pair.length===2?(pair[0]===pair[1]?'repeat':rightPair({...s,pair},g)?'match':'roles'):''};
    }
    if((key==='record'||key==='pin')&&rightPair(s,g)){
      const id=g.degree+'-'+s.func;return {...s,earned:{...s.earned,[id]:true},pin:key==='pin'?id:s.pin,notice:'record'};
    }
    return s;
  }
  function cutMove(s,k,pt){
    const [x,y]=rotate(cutView(s).world(pt),-s.turn);
    if(k==='foot'){
      const t=2*x/s.equilateral;
      return Math.abs(t)>=1?{...s,notice:'bounds'}:cutAct(s,'foot',Math.abs(x)<.1?0:t);
    }
    if(k==='scale'){
      const offset=29/cutView(s).scale;
      const length=s.shape==='square'?x+y-offset:-2*(x+offset);
      return cutAct(s,'scale',clamp(length,s.shape==='square'?2:4,s.shape==='square'?8:12));
    }
    return s;
  }
  function sideLength(s,g,id){
    const z=s[s.shape];
    if(s.shape==='square')return id===g.hyp?(z===1?'':num(z))+'√2':num(z);
    return id===g.hyp?num(z):id==='AT'?num(z/2)+'√3':num(z/2);
  }
  function arcAt(v,p,q,r,pixels,color){
    const a=sub(q,p),b=sub(r,p);
    return G.arc(v,p,bearing(G.cross(a,b)>0?a:b),angle(a,b),pixels/v.scale,color,2);
  }
  function rightAt(v,p,q,r){
    const d=mul(sub(q,p),10/(v.scale*norm(sub(q,p)))),e=mul(sub(r,p),10/(v.scale*norm(sub(r,p)))),t=add(p,add(d,e));
    return G.line(v,add(p,d),t,C.purple,1.8)+G.line(v,add(p,e),t,C.purple,1.8);
  }
  function cutDrawing(s,u){
    const g=cutGeometry(s),p=g.p,v=cutView(s),sq=s.shape==='square',cycle=sq?'ABCD':'ABC';
    let out=G.poly(v,[...cycle].map(n=>p[n]),C.ink,C.teal,.055);
    for(let i=0;i<cycle.length;i++)out+=G.tick(v,p[cycle[i]],p[cycle[(i+1)%cycle.length]],1,C.ink);
    if(sq)out+=rightAt(v,p.B,p.A,p.C);else out+=G.line(v,p.A,p.T,C.blue,2);
    if(g.valid){
      const [a,b,c]=g.tri;
      out+=G.poly(v,g.tri.map(n=>p[n]),C.teal,C.teal,.12)+G.line(v,p[a],p[sq?c:b],C.blue,2);
      if(!sq)out+=rightAt(v,p[b],p[a],p[c]);
      out+=G.point(v,p[g.corner],C.orange,5);
      if(u.visible('angles')){
        out+=arcAt(v,p[a],p[b],p[c],18,C.orange)+arcAt(v,p[c],p[b],p[a],18,C.purple);
        if(!sq)out+=arcAt(v,p.A,p.T,p[s.half?'B':'C'],18,C.orange);
      }
      for(const id of [g.opp,g.adj,g.hyp]){
        const used=s.pair.includes(id);out+=svgAction('figure-side',id,u.t('選邊 ','Select side ')+id,G.line(v,p[id[0]],p[id[1]],'transparent',17)+
          G.line(v,p[id[0]],p[id[1]],used?C.orange:C.ink,used?3.5:1.4));
      }
    }
    if(sq)for(const n of cycle){
      const [x,y]=v.point(p[n]);
      out+=svgAction('corner',n,u.t('連接頂點 ','Join vertex ')+n,'<circle cx="'+x+'" cy="'+y+'" r="14" fill="transparent"/>'+G.point(v,p[n],s.cut.includes(n)?C.orange:C.blue,5),
        'data-object="vertex-'+n+'" data-receiver="tip-'+n+'"');
    }
    else out+=marker(v,p.T,'foot',u,['移動分割點 T','Move cut endpoint T']);
    if(g.valid){
      const [cx,cy]=v.point(p[g.corner]);
      out+='<circle data-reference-corner="'+g.corner+'" cx="'+cx+'" cy="'+cy+'" r="10" fill="none" stroke="'+C.orange+'" stroke-width="2.5" pointer-events="none"/>';
    }
    const anchor=sq?p.C:p.B,h=add(anchor,rotate(sq?[0,29/v.scale]:[-29/v.scale,0],s.turn));
    out+='<g pointer-events="none">'+G.line(v,anchor,h,C.muted,1.3,'2 3')+'</g>'+marker(v,h,'scale',u,['移動以縮放圖形','Drag to scale the figure']);
    out+='<g pointer-events="none">'+G.vertexLabels(v,p,W,H)+'</g>';
    return u.svg(out,['切割並選擇直角三角形','Cut the figure and select a right triangle'],W,H,'group');
  }
  function valueTable(s,u,full){
    const cells=a=>F.map((f,i)=>{const id=a+'-'+f;return '<td'+(s.pin===id?' style="outline:2px solid var(--lab-accent)"':'')+'>'+((full||s.earned[id])?exactHTML(exact[a][i]):'—')+'</td>';}).join('');
    return '<table class="lab-table" style="width:100%;text-align:center"><thead><tr><th>θ</th>'+F.map(f=>'<th>'+f+' θ</th>').join('')+'</tr></thead><tbody>'+degrees.map(a=>'<tr><th>'+a+'°</th>'+cells(a)+'</tr>').join('')+'</tbody></table>';
  }
  const cutNotices={bounds:['T 必須在底邊兩端之間，才會分出兩個三角形。','Keep T between the base endpoints to obtain two nondegenerate triangles.'],edge:['這是正方形的一條邊。請保留起點，改選對角的頂點。','Those neighbours give an edge. Keep the starting vertex and choose its opposite.'],different:['請連接兩個不同的對角頂點。','Join two different opposite vertices.'],
    repeat:['這是同一條邊。請用定義選兩條不同的邊。','That repeats one side. Select the two distinct sides in the ratio definition.'],roles:['從橙色參考角辨認對邊、鄰邊及斜邊，再按分子、分母的順序重選。','Identify opposite, adjacent and hypotenuse from the marked corner, then select numerator and denominator again.'],
    match:['所選邊的次序符合這個比值。','The sides are in the correct order for this ratio.'],record:['已把此比值放入精確值表。','This ratio has been entered in the exact-value table.']};
  function cutRender(s,u){
    const g=cutGeometry(s),sq=s.shape==='square';
    let pic=cutDrawing(s,u)+note(u,sq?'連接哪兩個頂點可得到 45° 的直角三角形？':'把分割點 T 移到哪裏，可同時取得直角及兩個 30° 角？',
      sq?'Which two vertices can you join to make a 45° right triangle?':'Where must the cut meet the base to make a right angle and two 30° angles?');
    let controls=select(u,'shape',['原圖','Starting figure'],s.shape,[['square',bi('正方形','Square')],['equilateral',bi('等邊三角形','Equilateral triangle')]])+
      u.range('scale',['原圖邊長','Parent side length'],s[s.shape],sq?2:4,sq?8:12,.5)+row(u.button('turn',['旋轉 90°','Rotate 90°']));
    if(sq)controls+=row(...[...'ABCD'].map(n=>u.button('corner',choice(n),n,s.cut.includes(n))),u.button('clear',['移除切線','Release cut']));
    else controls+=u.range('foot',['T 的位置（中點為 0）','Position of T (midpoint 0)'],Number(s.foot.toFixed(2)),-.99,.99,.01)+row(u.button('foot',['精確置於中點','Snap to midpoint'],0));
    if(g.valid){
      controls+=select(u,'half',['選擇半幅','Choose a half'],s.half,[0,1].map(i=>{const a=cutGeometry({...s,half:i}).tri.join('');return [i,choice('△'+a)];}))+
        select(u,'ref',['參考角','Reference corner'],s.ref,[0,1].map(i=>[i,choice('∠'+g.tri[2*i])]))+
        select(u,'func',['建構比值','Build the ratio'],s.func,F.map(f=>[f,choice(f)]))+
        note(u,'在圖上或下方先選分子邊，再選分母邊。','Select the numerator side, then the denominator, on the figure or below.')+
        row(...[g.adj,g.opp,g.hyp].sort().map(id=>u.button('side',choice(id),id,s.pair.includes(id))))+
        u.math(s.func+' ∠'+g.corner+'　'+M.fraction(s.pair[0]||'□',s.pair[1]||'□'));
      if(rightPair(s,g))controls+=row(u.button('record',['記入此格','Record this cell']),u.button('pin',['釘選此格','Pin this cell']));
    }else if(!sq)controls+=note(u,'T 偏離中點：底角仍是 60°，此分割未得到用來推導比值的直角三角形。','T is off the midpoint. The base angle is still 60°, but this cut does not produce the right triangle needed for the ratios.');
    if(s.notice)controls+=note(u,...cutNotices[s.notice]);
    let info='';
    if(g.valid&&u.visible('angles'))info+=result('angles',u.math('∠'+g.tri[0]+' = '+(sq?45:30)+'°　 ∠'+g.tri[2]+' = '+(sq?45:60)+'°　 ∠'+g.right+' = 90°'));
    if(g.valid&&u.visible('length')){
      const z=s[s.shape],n=sq?z:z/2,cut=sq?g.hyp:'AT';
      info+=result('length',u.math(cut+'² = '+num(z)+'² '+(sq?'+':'−')+' '+num(n)+'²　⇒　'+cut+' = '+exactHTML(sideLength(s,g,cut))));
    }
    if(g.valid&&u.visible('ratio'))info+=result('ratio',rightPair(s,g)?u.math(s.func+' '+g.degree+'° = '+M.fraction(exactHTML(sideLength(s,g,s.pair[0])),exactHTML(sideLength(s,g,s.pair[1])))+' = '+exactHTML(exact[g.degree][F.indexOf(s.func)])):
      note(u,'先配上這個比值所需的兩條邊。','First match the two sides required for this ratio.'));
    if(s.pin){const [a,f]=s.pin.split('-');info+=result('pin',note(u,'已釘選','Pinned value')+u.math(f+' '+a+'° = '+exactHTML(exact[a][F.indexOf(f)])));}
    return G.workspace(pic,controls)+row(show(u,'angles','顯示角度','Show angle marks'),show(u,'length','用畢氏定理求邊長','Derive the missing length'),show(u,'ratio','顯示選定比值','Show selected quotient'),show(u,'table','顯示完整特殊角表','Show the full exact table'))+
      info+valueTable(s,u,u.visible('table'));
  }
  const cutBoard={title:['切割與特殊角','Cuts and special angles'],fragment:'cut-special-angles',initial:initialCut,act:cutAct,move:cutMove,fromDragStart:true,render:cutRender,
    canDrop(s,a,b){return s.shape==='square'&&/^vertex-[ABCD]$/.test(a)&&/^tip-[ABCD]$/.test(b);}};
  function exactInQ3(raw){
    // Positive lengths in the compound figures lie in Q(√3); use exact coefficient pairs.
    const code=units(raw).replace(/sqrt/gi,'√').replace(/[×·]/g,'*').replace(/÷/g,'/').replace(/−/g,'-').replace(/\s+/g,'');
    if(code.length>90)return null;
    const ts=code.match(/\d+(?:\.\d+)?|√|[()+*/-]/g)||[];
    if(!ts.length||ts.join('')!==code)return null;
    const zero=frac(0),three=frac(3),r=(n)=>[n,zero];
    const ar=(op,a,b)=>N.calc(op,a,b);
    const plus=(a,b,op='+')=>a.map((q,i)=>ar(op,q,b[i]));
    const times=([a,b],[c,d])=>[ar('+',ar('×',a,c),ar('×',three,ar('×',b,d))),ar('+',ar('×',a,d),ar('×',b,c))];
    function squareRoot(n){
      if(!n||n[0]<0n||n[0]>1000000000000n||n[1]>1000000000000n)throw 0;
      for(const k of [1,3]){
        const [a,b]=ar('÷',n,frac(k)),x=BigInt(Math.round(Math.sqrt(Number(a)))),y=BigInt(Math.round(Math.sqrt(Number(b))));
        if(x*x===a&&y*y===b)return k===1?r(frac(x,y)):[zero,frac(x,y)];
      }throw 0;
    }
    let i=0;
    function atom(){
      const t=ts[i++];if(t==='-')return times(r(frac(-1)),atom());if(t==='+')return atom();
      if(t==='('){const v=sum();if(ts[i++]!==')')throw 0;return v;}
      if(t==='√'){
        let q;if(ts[i]==='('){i++;const v=sum();if(ts[i++]!==')'||v[1][0]!==0n)throw 0;q=v[0];}else q=N.parse(ts[i++]);return squareRoot(q);
      }
      const q=N.parse(t);if(!q)throw 0;return r(q);
    }
    function product(){
      let x=atom();
      while(i<ts.length&&![')','+','-'].includes(ts[i])){
        const op=ts[i];if(['*','/'].includes(op))i++;else if(!['(','√'].includes(op))throw 0;
        let y=atom();
        if(op==='/'){const c=[y[0],ar('−',zero,y[1])],den=times(y,c)[0];y=c.map(q=>ar('÷',q,den));}
        x=times(x,y);
      }return x;
    }
    function sum(){let x=product();while(['+','-'].includes(ts[i])){const op=ts[i++];x=plus(x,product(),op==='-'?'−':'+');}return x;}
    try{const v=sum();return i===ts.length?v:null;}catch{return null;}
  }
  const matchesQ3=(raw,a,b)=>{const s=exactInQ3(raw);return !!s&&N.same(s[0],a)&&N.same(s[1],b);};
  const cutFamilies=[['square-ratio','equilateral-ratio'],['squares-angle','product-angle'],['span','difference']];
  const svgFig=(label,pts,outlines,segments,marks=[],extra)=>u=>G.labelledFigure(u,label,pts,outlines,segments,marks,extra&&((v)=>extra(v,pts)));
  function progress(names,checks,feedback){
    const marks=names.map((n,i)=>n+' '+(checks[i]?'✓':'×')).join(' · ');
    return [marks+'。'+feedback[0],marks+'. '+feedback[1]];
  }
  const exactHint=bi('先畫出正方形的一半或把等邊三角形從中點分開，按參考角選邊。','Construct a half-square or bisect an equilateral triangle at its midpoint, then identify the sides from the reference angle.');
  function generateCut(r,level,kind=pick(r,cutFamilies[level]),first=false){
    let prompt,fields,answer,grade,diagnose,hint=exactHint,solution,figure,hintFor;
    if(level===0){
      const sq=kind==='square-ratio',s=first?5:G.integer(r,3,9),f=first?'sin':pick(r,F),k=F.indexOf(f),d=sq?45:pick(r,[30,60]);
      const names=first?'ABCD':pick(r,['ABCD','PQRS','KLMN']),[a,b,c,e]=names;
      let pts,segNames,cut,reference;
      if(sq){
        pts={[a]:[0,0],[b]:[s,0],[c]:[s,s],[e]:[0,s]};cut=a+c;reference=a;segNames={opp:b+c,adj:a+b,hyp:cut};
        figure=svgFig(bi('正方形及待選的切線','Square in which to choose a cut'),pts,[names],[],[[a,b,1],[b,c,1],[c,e,1],[e,a,1]]);
      }else{
        pts={[a]:[0,s*Math.sqrt(3)],[b]:[-s,0],[c]:[s,0],T:[0,0]};cut=a+'T';reference=d===30?a:b;
        segNames={opp:d===30?b+'T':a+'T',adj:d===30?a+'T':b+'T',hyp:a+b};
        figure=svgFig(bi('等邊三角形及底邊中點','Equilateral triangle and base midpoint'),pts,[a+b+c],[],[[b,'T',1],['T',c,1]]);
      }
      const pair=properPair(segNames,f),target=squares[d][k];
      prompt=sq?bi('正方形 '+names+' 邊長 '+s+'。先寫切線，使 △'+a+b+c+' 成為其中一半。在 ∠'+reference+' 求 '+f+' 45°，依次寫分子邊、分母邊及精確值。',
        'Square '+names+' has side '+s+'. Name the cut that produces half-triangle '+a+b+c+'. From ∠'+reference+', build '+f+' 45°: give numerator side, denominator side and exact value.'):
        bi('等邊 △'+a+b+c+' 邊長 '+2*s+'，T 是底邊中點。寫出得到半幅 △'+a+b+'T 的切線。由 ∠'+reference+' 求 '+f+' '+d+'°，依次寫分子邊、分母邊及精確值。',
          'Equilateral △'+a+b+c+' has side '+2*s+' and base midpoint T. Name the cut giving half-triangle '+a+b+'T. From ∠'+reference+', build '+f+' '+d+'°: give numerator side, denominator side and exact value.');
      hintFor=raw=>{
        const trial=cleanSegment(raw?.[0]||'');
        return trial.length===2&&trial[0]!==trial[1]&&[...trial].every(v=>Object.hasOwn(pts,v))?exactHint:
          bi('先在切線欄寫出圖上兩個不同的端點。','Enter two different endpoints from the diagram in the cut field first.');
      };
      fields=[bi('切線','Cut segment'),bi('分子邊','Numerator side'),bi('分母邊','Denominator side'),bi('精確值','Exact value')];answer=[cut,...pair,exact[d][k]];
      grade=x=>Array.isArray(x)&&x.length===4&&[cut,...pair].every((s,i)=>cleanSegment(x[i])===cleanSegment(s))&&isRoot(x[3],...target);
      diagnose=x=>Array.isArray(x)&&cleanSegment(x[0])!==cleanSegment(cut)?bi('先決定連接哪兩點，讓指定的半幅成為直角三角形。','First choose the endpoints of the cut that produces the named right triangle.'):
        Array.isArray(x)&&cleanSegment(x[1])!==cleanSegment(pair[0])?bi('從指定角望向對面的邊，再辨認斜邊及相鄰的直角邊。','Locate the side facing the named angle, then distinguish the hypotenuse from the adjacent leg.'):
          Array.isArray(x)&&/^\d*\.\d+$/.test(String(x[3]).trim())&&!isRoot(x[3],...target)?bi('這個小數是近似值。從已選的兩個邊長寫出分數或根式。','That decimal is an approximation. Use the two side lengths to form an exact fraction or radical.'):exactHint;
      solution=bi(cut+' 分出直角三角形。'+f+' '+d+'° = '+pair.join('/')+' = '+exact[d][k]+'。',cut+' produces the right triangle. '+f+' '+d+'° = '+pair.join('/')+' = '+exact[d][k]+'.');
    }else if(level===1){
      const j=first?2:pick(r,[2,3,4,5]),d=first?30:pick(r,degrees),k=degrees.indexOf(d),isSquare=kind==='squares-angle';
      const expr=isSquare?j+' cos²45° + sin²60°':j+' sin 30° × cos 60°',value=isSquare?frac(2*j+3,4):frac(j,4);
      const given=['√3','√2','1'][k];
      prompt=bi('不用計算機求 '+expr+'。另有銳角 x 滿足 2 cos x = '+given+'，求 x。','Without a calculator evaluate '+expr+'. Separately, acute x satisfies 2 cos x = '+given+'. Find x.');
      fields=[bi('算式的精確值','Exact expression value'),bi('角 x（°）','Angle x (°)')];answer=[rtxt(value),d];
      grade=x=>Array.isArray(x)&&x.length===2&&eqFrac(x[0],value)&&eqFrac(units(x[1],'deg'),frac(d));
      diagnose=x=>Array.isArray(x)&&!eqFrac(x[0],value)?(isSquare?bi('cos²45° 是 (cos 45°)²。平方比值，再加上 sin²60°。','cos²45° squares the ratio. Square cos 45° itself before adding sin²60°.'):exactHint):bi('先將等式兩邊除以 2，再由精確餘弦值找銳角。','Divide both sides by two before matching the exact cosine to its acute angle.');
      const previous=diagnose;diagnose=x=>progress([expr,'x'],[eqFrac(x?.[0],value),eqFrac(units(x?.[1],'deg'),frac(d))],previous(x));
      solution=bi(expr+' = '+rtxt(value)+'。cos x = '+exact[d][1]+'，故 x = '+d+'°。',expr+' = '+rtxt(value)+'. Since cos x = '+exact[d][1]+', x = '+d+'°.');
    }else{
      const h=first?6:pick(r,[3,4,5,6,8,9,12]),d=first?30:pick(r,[30,60]),span=kind==='span',coef=d===30?frac(h):frac(h,3),
        leftSq=d===30?frac(3*h*h):frac(h*h,3),left=h/Math.tan(G.radians(d)),right=h,coordinate={D:[0,h],A:[0,0],L:[-left,0],R:[right,0]};
      figure=svgFig(bi('共享高度的兩個直角三角形','Two right triangles sharing a height'),coordinate,['LDR'],[['D','A']],[],(v,p)=>rightAt(v,p.A,p.D,p.R)+
        arcAt(v,p.L,p.A,p.D,15,C.blue)+arcAt(v,p.R,p.A,p.D,15,C.orange)+G.label(v,G.at(p.L,d/2,29/v.scale),d+'°',C.blue,13)+G.label(v,G.at(p.R,157.5,28/v.scale),'45°',C.orange,13));
      const call=span?'LR':'|LA − AR|',valLeft=d===30?h+'√3':h+'√3/3',sign=d===30?1:-1,
        rational=span?frac(h):frac(-sign*h),irr=span?coef:N.calc('×',coef,frac(sign)),total=span?valLeft+' + '+h:d===30?valLeft+' − '+h:h+' − '+valLeft;
      prompt=bi('L、A、R 在一直線上，A 在兩端之間。D 在 A 正上方 '+h+' cm。∠DLA = '+d+'°、∠DRA = 45°。分別求 LA、AR 及 '+call+' 的精確長度。',
        'L, A and R are collinear with A between the endpoints. D is '+h+' cm vertically above A. ∠DLA = '+d+'° and ∠DRA = 45°. Give the exact lengths LA, AR and '+call+'.');
      fields=['LA','AR',call].map(s=>bi(s+'（cm）',s+' (cm)'));answer=[valLeft,h,total];
      grade=x=>Array.isArray(x)&&x.length===3&&N.matchesPositiveRoot(units(x[0]),leftSq)&&isRoot(units(x[1]),h*h)&&matchesQ3(x[2],rational,irr);
      hint=bi('在兩個直角三角形內，正切都是高度除以相應水平距離。分別還原兩段水平長度。','In each right triangle tangent is the height divided by its horizontal leg. Recover each horizontal length separately.');
      diagnose=x=>Array.isArray(x)&&isRoot(units(x[1]),h*h)&&N.matchesPositiveRoot(units(x[0]),leftSq)?bi('兩段水平長度已正確。按題目要求合併，保留準確根式。','Both horizontal legs are correct. Combine them as requested, retaining the exact radical.'):hint;
      const previous=diagnose;diagnose=x=>progress(['LA','AR',call],[N.matchesPositiveRoot(units(x?.[0]),leftSq),isRoot(units(x?.[1]),h*h),matchesQ3(x?.[2],rational,irr)],previous(x));
      solution=bi('LA = '+valLeft+' cm，AR = '+h+' cm，'+call+' = '+total+' cm。','LA = '+valLeft+' cm and AR = '+h+' cm, so '+call+' = '+total+' cm.');
    }
    return {kind,prompt,fields,answer,hint,hintFor,solution,figure,grade,diagnose};
  }
  function practiceText(text){
    return M.escape(text).replace(/(\d*√\d+|\d+)\/\((\d*√\d+|\d+)\)|(\d*√\d+|\d+)\/(\d*√\d+|\d+)|(\d*√\d+)/g,
      (_,a,b,c,d,root)=>root?monomial(root):M.fraction(monomial(a||c),monomial(b||d)));
  }
  function makeSection(number,path,title,modules,generate,types){
    const visits=[0,0,0];return {number,path,title,modules,generate,practiceText,practice(r,l){const n=visits[l]++;return generate(r,l,types[l][n%types[l].length],!n);}};
  }
  const initialNorm=()=>({a:4,b:3,turn:0,unit:false,rails:[],areas:[],selected:'',top:'',bottom:'',cancel:false,notice:''});
  const cardNames={unit:bi('斜邊量尺 c','Hypotenuse unit c'),'len-a':choice('a/c'),'len-b':choice('b/c'),'area-a':choice('(a/c)²'),'area-b':choice('(b/c)²')};
  const targets={ 'rail-a':bi('量度 a','Measure a'),'rail-b':bi('量度 b','Measure b'),strip:bi('放到面積帶','Place on area strip'),top:bi('商式的分子','Quotient numerator'),bottom:bi('商式的分母','Quotient denominator')};
  function normMath(s){
    const aa=Math.round(2*s.a),bb=Math.round(2*s.b),cc=aa*aa+bb*bb;
    return {aa,bb,cc,c:Math.sqrt(cc)/2,a2:frac(aa*aa,cc),b2:frac(bb*bb,cc),tan:frac(bb,aa)};
  }
  function simplifyRadical(n){
    let outside=1,inside=n;for(let j=2;j*j<=inside;j++)while(inside%(j*j)===0){outside*=j;inside/=j*j;}
    return [outside,inside];
  }
  function normLength(s,key){
    const v=normMath(s),n=key==='a'?v.aa:v.bb,[out,inside]=simplifyRadical(v.cc),q=frac(n,out);
    return inside===1?rhtml(q):M.fraction(String(q[0]),(q[1]===1n?'':String(q[1]))+rootHTML(inside));
  }
  function put(s,from,to){
    if(!cardNames[from]||!targets[to])return s;
    if(to.startsWith('rail-')){
      if(from!=='unit')return {...s,notice:'use-unit'};
      const rail=to.at(-1);return {...s,rails:s.rails.includes(rail)?s.rails:[...s.rails,rail],notice:'',selected:''};
    }
    if(to==='strip'){
      if(!from.startsWith('area-'))return {...s,notice:'need-area'};
      const k=from.at(-1);if(!s.rails.includes(k))return {...s,notice:'measure-first'};
      return {...s,areas:s.areas.includes(k)?s.areas:[...s.areas,k],selected:'',notice:''};
    }
    if(!from.startsWith('len-'))return {...s,notice:'need-length'};
    const k=from.at(-1);if(!s.rails.includes(k))return {...s,notice:'measure-first'};
    return {...s,[to]:k,cancel:false,selected:'',notice:''};
  }
  function normAct(s,k,v){
    if(k==='drop'){const [from,to]=String(v).split('|');return put(s,from,to);}
    if(k==='pick'&&Object.hasOwn(cardNames,v))return {...s,selected:v,notice:''};
    if(k==='put')return s.selected?put(s,s.selected,v):{...s,notice:'pick'};
    if(k==='cancel')return s.top==='b'&&s.bottom==='a'?{...s,cancel:true,notice:''}:{...s,cancel:false,notice:s.top==='a'&&s.bottom==='b'?'inverse':'order'};
    if(k==='unit')return {...s,unit:!s.unit};
    if(k==='turn')return {...s,turn:G.turn(s.turn+90)};
    if(k==='preset'&&['3-4','4-3','1-1'].includes(v)){const [a,b]=v.split('-').map(Number);return {...s,a,b};}
    if(['a','b'].includes(k)&&Number.isFinite(Number(v))&&Number(v)>=1&&Number(v)<=9)return {...s,[k]:Math.round(Number(v)*2)/2};
    return s;
  }
  function normShapes(s){
    const a=s.a,b=s.b;
    const coords={V:[0,0],J:[a,0],P:[a,b],D:[0,-a],E:[a,-a],K:[a+b,0],L:[a+b,b]};
    return Object.fromEntries(Object.entries(coords).map(([n,p])=>[n,rotate(p,s.turn)]));
  }
  function normView(s){
    const p=Object.values(normShapes(s)),xs=p.map(t=>t[0]),ys=p.map(t=>t[1]),x=Math.min(...xs),y=Math.min(...ys),w=Math.max(...xs)-x,h=Math.max(...ys)-y;
    const k=Math.min(68,(W-96)/w,(H-70)/h);return G.frame(W/2-(x+w/2)*k,H/2+(y+h/2)*k,k);
  }
  function normMove(s,k,pt){
    const [x,y]=rotate(normView(s).world(pt),-s.turn);
    if(k==='apex')return normAct(normAct(s,'a',clamp(x,1,9)),'b',clamp(y,1,9));
    if(k==='adjacent')return normAct(s,'a',clamp(x,1,9));
    return s;
  }
  const areaColor={a:C.blue,b:C.orange};
  function normDrawing(s,u){
    const p=normShapes(s),v=normView(s);let out=G.poly(v,[p.V,p.J,p.E,p.D],areaColor.a,areaColor.a,.11)+G.poly(v,[p.J,p.P,p.L,p.K],areaColor.b,areaColor.b,.13)+
      G.poly(v,[p.V,p.J,p.P],C.ink,C.teal,.05)+rightAt(v,p.J,p.V,p.P)+arcAt(v,p.V,p.J,p.P,19,C.teal);
    const mid=(n,m)=>midpoint(p[n],p[m]);
    out+=svgAction('pick','unit',u.t('選擇斜邊量尺','Select hypotenuse unit'),G.line(v,p.V,p.P,'transparent',16)+G.line(v,p.V,p.P,C.teal,2.5),'data-object="unit"');
    const labels=s.unit?['a/c','b/c','1']:['a','b','c'];
    const angles=angle(sub(p.J,p.V),sub(p.P,p.V));
    const arcLabel=add(p.V,mul(direction(s.turn+angles/2),24/v.scale));
    const annotations={};
    annotations[labels[0]]=mid('V','J');
    annotations[labels[1]]=mid('J','P');
    annotations[labels[2]]=mid('V','P');
    annotations['θ']=arcLabel;
    for(const [k,a,b] of [['a','V','E'],['b','J','L']]){
      const centre=mid(a,b),name=s.unit||s.rails.includes(k)?'('+k+'/c)²':k+'²';
      annotations[name]=centre;
      if(s.rails.includes(k))out+=svgAction('pick','area-'+k,u.t('選取正方形','Select square')+' '+k,
        G.poly(v,k==='a'?[p.V,p.J,p.E,p.D]:[p.J,p.P,p.L,p.K],'none',areaColor[k],.02),'data-object="area-'+k+'"');
    }
    out+=G.vertexLabels(v,annotations,W,H);
    out+=marker(v,p.J,'adjacent',u,bi('拖動鄰邊','Drag the adjacent leg'))+marker(v,p.P,'apex',u,bi('拖動頂點改變角度','Drag the apex to vary the angle'));
    return u.svg(out,bi('直角三角形及兩直角邊上的正方形','Right triangle with squares on its legs'),W,H,'group');
  }
  const normNotice={'use-unit':bi('用斜邊 c 作量尺，再量度該直角邊。','Use hypotenuse c as the unit to measure the leg.'),'need-area':bi('面積帶接收平方後的面積。先把相應的長度平方。','The strip measures area. Square the corresponding normalized length first.'),
    'need-length':bi('商式要使用兩個長度比，面積是這些比的平方。','Use lengths in the quotient. The area pieces are their squares.'),'measure-first':bi('請先用 c 量度相應的邊。','First measure that leg with the hypotenuse unit.'),
    pick:bi('先點選量尺、長度或面積。','First select the unit, a length or a square area.'),inverse:bi('你組成了 a/b。從 θ 看，正切的分子是對邊 b。','You formed a/b. From θ the tangent numerator uses opposite side b.'),
    order:bi('先放入兩個對應的長度比，再約去共同量尺。','Place the two required leg ratios before cancelling the shared unit.')};
  function normRender(s,u){
    const m=normMath(s),card=k=>src(u.button('pick',cardNames[k],k,s.selected===k),k),slot=k=>recv(u.button('put',targets[k],k),k);
    const picture=normDrawing(s,u)+note(u,'用斜邊做一個長度單位。兩條直角邊的長度之和與平方之和有何分別？','Use the hypotenuse as one unit. How do the sum of the leg lengths and the sum of their squares differ?');
    const rail=k=>{
      const measured=s.rails.includes(k),w=100*s[k]/m.c;
      const scale='<div style="display:flex;width:100%;height:.75rem;border:1px solid var(--lab-control-border);border-inline:2px solid var(--lab-ink);background:var(--lab-paper)">'+
        (measured?'<span data-length-piece="'+k+'" style="width:'+w+'%;background:'+areaColor[k]+'"></span>':'')+'</div>';
      return '<div class="algebra-tray" data-receiver="rail-'+k+'">'+slot('rail-'+k)+(measured?'　'+k+'/c　✓':'')+scale+
        '<div aria-hidden="true" style="display:flex;justify-content:space-between"><small>0</small><small>1</small></div></div>';
    };
    const pct=k=>100*Number(m[k+'2'][0])/Number(m[k+'2'][1]);
    let strip='<div aria-label="'+M.escape(u.t('歸一化面積帶','Normalized area strip'))+'" style="display:flex;width:100%;height:2.4rem;border:2px solid var(--lab-ink);overflow:hidden;border-radius:.25rem" data-receiver="strip">';
    strip+=s.areas.map(k=>'<span data-area-piece="'+k+'" style="box-sizing:border-box;width:'+pct(k)+'%;background:'+areaColor[k]+';border-right:2px solid white"></span>').join('')+'</div>';
    let panel=u.range('a',['鄰邊 a','Adjacent leg a'],s.a,1,9,.5)+u.range('b',['對邊 b','Opposite leg b'],s.b,1,9,.5)+
      row(...['4-3','3-4','1-1'].map(t=>u.button('preset',choice('a : b = '+t.replace('-', ' : ')),t)),u.button('turn',bi('旋轉 90°','Rotate 90°')),u.button('unit',bi('用 c 作單位','Use c as unit'),undefined,s.unit))+
      note(u,'拖動或點選斜邊量尺，再放到兩條邊的量度格。','Drag or select the hypotenuse measure, then place it on both leg rails.')+
      row(card('unit'))+rail('a')+rail('b');
    const tools=s.rails.flatMap(k=>[card('len-'+k),card('area-'+k)]);
    panel+=row(...tools)+strip+row(slot('strip'))+note(u,'把兩個長度比放入商式，使它等於 tan θ。','Place normalized lengths into the quotient to obtain tan θ.')+
      row(slot('top'),slot('bottom'),u.button('cancel',bi('約去共同量尺','Cancel shared unit')))+u.math(M.fraction(s.top?s.top+'/c':'□',s.bottom?s.bottom+'/c':'□'));
    if(s.cancel)panel+=u.math(M.fraction('b/c','a/c')+' = '+M.fraction('b','a')+' = '+rhtml(m.tan));
    if(s.notice)panel+=note(u,...normNotice[s.notice]);
    let evidence='';
    if(u.visible('lengths')){
      let sum;
      if(m.aa===m.bb)sum=rootHTML(2);else {const [out,inside]=simplifyRadical(m.cc);sum=inside===1?rhtml(frac(m.aa+m.bb,out)):M.fraction(String(m.aa+m.bb),(out===1?'':String(out))+rootHTML(inside));}
      evidence+=result('lengths',u.math('cos θ = '+normLength(s,'a')+'　 sin θ = '+normLength(s,'b'))+u.math('cos θ + sin θ = '+sum));
    }
    if(u.visible('areas'))evidence+=result('areas',u.math('cos²θ = '+rhtml(m.a2)+'　 sin²θ = '+rhtml(m.b2))+(s.areas.length===2?u.math(rhtml(m.a2)+' + '+rhtml(m.b2)+' = 1'):''));
    if(u.visible('pythagoras'))evidence+=result('pythagoras',u.math('a² + b² = c²　⇒　'+M.fraction('a² + b²','c²')+' = 1')+note(u,'畢氏定理對每個直角三角形成立；用同一斜邊長的平方作面積單位。','Pythagoras holds for every right triangle. Divide each area by the same squared hypotenuse.'));
    if(u.visible('quotient'))evidence+=result('quotient',u.math(M.fraction(M.fraction('b','c'),M.fraction('a','c'))+' = '+M.fraction('b','c')+' × '+M.fraction('c','a')+' = '+M.fraction('b','a'))+note(u,'銳角三角比中的 a、b、c 均為正；倒轉除數後，共同因數 c 可以約去。','For an acute reference angle all three lengths are positive. Invert the divisor and cancel the common factor c.'));
    if(u.visible('identities'))evidence+=result('identities',u.math('sin²θ + cos²θ = 1　 tan θ = '+M.fraction('sin θ','cos θ')));
    return G.workspace(picture,panel)+row(show(u,'lengths','比較精確長度','Compare exact lengths'),show(u,'areas','顯示面積分數','Show area fractions'),show(u,'pythagoras','推導面積關係','Derive the area relation'),show(u,'quotient','推導商式','Derive the quotient'),show(u,'identities','顯示恆等式','Show the identities'))+evidence;
  }
  const normBoard={title:bi('長度、面積與商','Lengths, areas and quotients'),fragment:'normalize-areas',initial:initialNorm,act:normAct,fromDragStart:true,move:normMove,render:normRender,
    canDrop(s,from,to){return Object.hasOwn(cardNames,from)&&Object.hasOwn(targets,to);}};
  const editInitial=()=>({expr:'factor',step:0,target:'',rule:'',t:'2/3',notice:''});
  const rules={factor:bi('提取公因式 sin θ','Factor out sin θ'),py:bi('用 sin²θ + cos²θ = 1','Use sin²θ + cos²θ = 1'),divide:bi('分子和分母整體除以 cos θ','Divide both whole sums by cos θ'),
    one:bi('只約去其中一項的 cos θ','Cancel cos θ in only one term'),domain:bi('核對原分母','Check the original denominator')};
  function domainValue(t,co=2,offset=2){
    const n=N.calc('+',t,frac(offset)),d=N.calc('−',N.calc('×',frac(co),t),frac(1));
    return d[0]===0n?null:N.calc('÷',n,d);
  }
  function editAct(s,k,v){
    if(k==='expr'&&['factor','quot'].includes(v))return {...editInitial(),expr:v,t:s.t};
    if(k==='t'&&['2/3','1/2','3/2','5/4'].includes(v))return {...s,t:v};
    if(k==='target'&&['whole','first','second','sum','outside','num','den'].includes(v))return {...s,target:v,notice:''};
    if(k==='rule'&&Object.hasOwn(rules,v))return {...s,rule:v,notice:''};
    if(k!=='apply'||s.step===2)return s;
    const expected=s.expr==='factor'?(s.step?['sum','py']:['whole','factor']):(s.step?['den','domain']:['whole','divide']);
    if(s.target===expected[0]&&s.rule===expected[1])return {...s,step:s.step+1,target:'',rule:'',notice:''};
    return {...s,notice:s.rule==='one'?'one':!s.target||!s.rule?'both':s.target!==expected[0]?'target':'rule'};
  }
  function editRender(s,u){
    const b=(k,txt)=>u.button('target',choice(txt),k,s.target===k);
    const whole=row(u.button('target',bi(s.expr==='factor'?'選整個和式':'選整個分式',s.expr==='factor'?'Select entire sum':'Select entire fraction'),'whole',s.target==='whole'));
    let expression;
    if(s.expr==='factor'){
      expression=s.step===0?row(b('first','sin³θ'),'+',b('second','sin θ cos²θ'))+whole:s.step===1?row(b('outside','sin θ'),'×',b('sum','(sin²θ + cos²θ)')):u.math('sin θ');
    }else{
      const top=s.step?'t + 2':'sin θ + 2 cos θ',bottom=s.step?'2t − 1':'2 sin θ − cos θ';
      expression=s.step===2?u.math(M.fraction(top,bottom)):('<div class="stage math" style="text-align:center">'+M.fraction(b('num',top),b('den',bottom))+'</div>'+(s.step?'':whole));
    }
    const controls=select(u,'expr',bi('算式','Expression'),s.expr,[['factor',bi('提取公因式','Common factor')],['quot',bi('帶分母的商式','Quotient with a restricted denominator')]])+
      (s.expr==='quot'?select(u,'t',choice('t = tan θ'),s.t,['2/3','1/2','3/2','5/4'].map(v=>[v,choice(v)])):'')+
      (s.step<2?select(u,'rule',bi('選擇變換理據','Choose a justified operation'),s.rule,[['',bi('選擇','Choose')],...Object.entries(rules)])+row(u.button('apply',bi('套用於所選部分','Apply to selection'))):'');
    const msgs={both:bi('先點選算式中的部分及所用理據。','Select an expression part and a reason first.'),one:bi('分子和分母內都有和或差。要把每一項都除以相同的非零因數。','The numerator and denominator contain sums. Divide every term in both by the same nonzero factor.'),
      target:bi('核對所選範圍：提取公因式需要整個和；使用平方恆等式需要完整的兩項。分式改寫時要包含整個分式。','Check the selected part. Factoring needs the full sum, the square identity needs both squares, and division must apply to the entire fraction.'),
      rule:bi('此理據不適用於所選式。檢查公因式、平方和或原分母。','That operation does not apply to this part. Inspect the common factor, sum of squares or original denominator.')};
    let extra=s.notice?note(u,...msgs[s.notice]):'';
    const ans=domainValue(N.parse(s.t));
    if(s.expr==='quot'&&(s.step===2||u.visible('domain'))){
      const d=N.calc('−',N.calc('×',frac(2),N.parse(s.t)),frac(1));
      extra+=result('domain',u.math('2 sin θ − cos θ = cos θ (2t − 1)　 2t − 1 = '+rhtml(d))+
        note(u,ans?'原分母非零，因此此角可代入。':'原分母為零，原式沒有定義。',ans?'The original denominator is nonzero at this angle.':'The original denominator is zero; the expression is undefined.'));
    }
    if(u.visible('answer'))extra+=result('application',s.expr==='factor'?u.math('sin θ (sin²θ + cos²θ) = sin θ'):
      (ans?u.math(M.fraction('t + 2','2t − 1')+' = '+rhtml(ans)):note(u,'沒有定義','Undefined')));
    return G.workspace(note(u,'點選要改寫的部分，再選擇一項理據。','Choose the part to rewrite, then justify the change.')+expression,controls)+
      row(...(s.expr==='quot'?[show(u,'domain','檢查適用條件','Inspect the domain')]:[]),show(u,'answer','顯示化簡結果','Show simplified result'))+extra;
  }
  const editBoard={title:bi('選取並改寫算式','Select and rewrite an expression'),fragment:'rewrite-identities',initial:editInitial,act:editAct,render:editRender};
  const idFamilies=[['notation','length-area'],['from-tangent','from-cosine'],['quotient-value','undefined']];
  const undef=x=>['undefined','notdefined','無定義','沒有定義','未定義','不定義','不存在'].includes(String(x??'').toLowerCase().replace(/\s+/g,''));
  function generateId(r,level,kind=pick(r,idFamilies[level]),first=false){
    let prompt,fields,answer,grade,hint,solution,figure,diagnose;
    if(level===0){
      const [b,a,c]=first?[3,4,5]:pick(r,[[3,4,5],[4,3,5],[5,12,13],[12,5,13],[8,15,17],[7,24,25]]),f=first?'sin':pick(r,['sin','cos']);
      const tri={V:[0,0],J:[a,0],P:[a,b]},l=f==='sin'?b:a;figure=svgFig(bi('標出 θ 的直角三角形','Right triangle with θ at V'),tri,['VJP'],[],[],(v,p)=>rightAt(v,p.J,p.V,p.P)+arcAt(v,p.V,p.J,p.P,18,C.orange)+G.label(v,p.V,'θ',C.orange,15,[28,-9]));
      const giv=bi('∠J 是直角，θ 在 V，VJ = '+a+'、JP = '+b+'、VP = '+c+'。','∠J is right and θ is at V. VJ = '+a+', JP = '+b+', VP = '+c+'.');
      if(kind==='notation'){
        const v=frac(l*l,c*c);
        prompt=bi(giv[0]+' '+f+'²θ 把甚麼量平方？填 ratio（比值）、angle（角度）或 double（倍角），並求準確值。',
          giv[1]+' What is squared in '+f+'²θ? Enter ratio, angle, or double for a double angle, then give the exact value.');
        fields=[bi('被平方的量','Quantity squared'),bi('精確值','Exact value')];answer=['ratio',rtxt(v)];
        grade=x=>Array.isArray(x)&&x.length===2&&['ratio','theratio','比值','三角比','('+f+'θ)²',f+'θ'].includes(String(x[0]).toLowerCase().replace(/\s/g,''))&&eqFrac(x[1],v);
        hint=bi('先求三角比，括住整個比值，再平方。','Find the trigonometric ratio, put the whole ratio in parentheses, then square it.');
        solution=bi(f+'²θ = ('+f+' θ)² = ('+l+'/'+c+')² = '+rtxt(v)+'。',f+'²θ = ('+f+' θ)² = ('+l+'/'+c+')² = '+rtxt(v)+'.');
      }else{
        const sum=frac(a+b,c);prompt=bi(giv[0]+' 用 VP 作長度單位。求兩條直角邊的長度比之和，以及它們各自平方後的和。',giv[1]+' Use VP as unit length. Find the sum of the two normalized leg lengths and the sum of their separate squared lengths.');
        fields=[bi('長度比之和','Sum of lengths'),bi('平方後的和','Sum of squares')];answer=[rtxt(sum),'1'];grade=x=>Array.isArray(x)&&x.length===2&&eqFrac(x[0],sum)&&eqFrac(x[1],frac(1));
        hint=bi('先計算 a/c + b/c，再分開計算 (a/c)² + (b/c)²。','Calculate a/c + b/c, then calculate (a/c)² + (b/c)² separately.');
        solution=bi('長度之和為 '+rtxt(sum)+'。面積分數是 '+a*a+'/'+c*c+' 及 '+b*b+'/'+c*c+'，總和為 1。','Lengths sum to '+rtxt(sum)+'. The areas '+a*a+'/'+c*c+' and '+b*b+'/'+c*c+' sum to 1.');
      }
    }else if(level===1){
      const tanGiven=kind==='from-tangent',[b,a]=first?[5,3]:pick(r,[[2,3],[5,3],[3,4],[4,3],[7,2],[6,5],[8,15],[5,12]]),den=a*a+b*b,fn=tanGiven?'tan':'cos';
      const [out,inside]=simplifyRadical(den),root=inside===1?String(out):(out===1?'':out)+'√'+inside,cos=a+'/('+root+')',sin=b+'/('+root+')',tan=rtxt(frac(b,a));
      prompt=bi('θ 為銳角，'+fn+' θ = '+(tanGiven?tan:cos)+'。利用恆等式求 '+(tanGiven?'sin θ 及 cos θ':'sin θ 及 tan θ')+' 的精確值。',
        'θ is acute and '+fn+' θ = '+(tanGiven?tan:cos)+'. Use the identities to find exact '+(tanGiven?'sin θ and cos θ.':'sin θ and tan θ.'));
      fields=[choice('sin θ'),choice(tanGiven?'cos θ':'tan θ')];answer=[sin,tanGiven?cos:tan];
      grade=x=>Array.isArray(x)&&x.length===2&&isRoot(x[0],b*b,den)&&(tanGiven?isRoot(x[1],a*a,den):isRoot(x[1],b*b,a*a));
      hint=bi('以 tan θ = sin θ/cos θ 聯繫兩比值，再用平方和為 1。銳角的兩者均為正。','Link the ratios with tan θ = sin θ/cos θ and then use their sum of squares. Both ratios are positive for an acute angle.');
      diagnose=x=>Array.isArray(x)&&x.some(v=>/^[−-]/.test(String(v).trim()))?bi('銳角的正弦及餘弦是正長度之比。取正平方根。','Sine and cosine of an acute angle are ratios of positive lengths. Take the positive square root.'):hint;
      solution=bi('sin²θ = '+rtxt(frac(b*b,den))+'，cos²θ = '+rtxt(frac(a*a,den))+'。正平方根給出 sin θ = '+sin+'，cos θ = '+cos+'，tan θ = '+tan+'。',
        'sin²θ = '+rtxt(frac(b*b,den))+' and cos²θ = '+rtxt(frac(a*a,den))+'. Positive roots give sin θ = '+sin+', cos θ = '+cos+' and tan θ = '+tan+'.');
    }else{
      const c=first?2:pick(r,[2,3,4]),k=first?2:pick(r,[1,2,3,4]),defined=kind==='quotient-value',bad=frac(1,c),t=first?frac(2,3):pick(r,[frac(2,3),frac(3,2),frac(2,5),frac(1,5),frac(3,4)]);
      const value=domainValue(t,c,k),expr='(sin θ + '+k+' cos θ)/('+c+' sin θ − cos θ)';
      if(defined){
        prompt=bi('θ 為銳角，tan θ = '+rtxt(t)+'。求 '+expr+' 的準確值，並求使原分母為零的 tan θ。','For acute θ with tan θ = '+rtxt(t)+', evaluate '+expr+' exactly. Also find the value of tan θ at which the original denominator vanishes.');
        fields=[bi('給定角下的值','Value at the given angle'),bi('須排除的 tan θ','Excluded tan θ')];answer=[rtxt(value),rtxt(bad)];
        grade=x=>Array.isArray(x)&&x.length===2&&eqFrac(x[0],value)&&eqFrac(x[1],bad);
      }else{
        prompt=bi('考慮 '+expr+'。先判斷 tan θ = '+rtxt(bad)+' 時的值：若分母為零，填 undefined 或「無定義」。另求 tan θ = '+rtxt(t)+' 時的準確值。',
          'Consider '+expr+'. Give its value when tan θ = '+rtxt(bad)+' (write undefined for a zero denominator). Then evaluate it exactly when tan θ = '+rtxt(t)+'.');
        fields=[bi('第一個角的值','Value for the first angle'),bi('第二個角的值','Value for the second angle')];answer=['undefined',rtxt(value)];grade=x=>Array.isArray(x)&&x.length===2&&undef(x[0])&&eqFrac(x[1],value);
      }
      hint=bi('銳角有 cos θ > 0。將分子和分母的每一項都除以 cos θ，再檢查原分母為零的條件。','For an acute angle cos θ > 0. Divide every term in numerator and denominator by cos θ, then check when the original denominator vanishes.');
      diagnose=x=>!defined&&Array.isArray(x)&&!undef(x[0])?bi('原分母是 cos θ ('+c+'tan θ − 1)。若此因數為零，原式沒有數值。','The original denominator is cos θ ('+c+'tan θ − 1). When that factor vanishes the original fraction has no numerical value.'):hint;
      solution=bi('令 t = tan θ，原式為 (t + '+k+')/('+c+'t − 1)，t 不可等於 '+rtxt(bad)+'。在 t = '+rtxt(t)+' 得 '+rtxt(value)+'。',
        'Write t = tan θ. The fraction is (t + '+k+')/('+c+'t − 1) on its domain, excluding '+rtxt(bad)+'. At t = '+rtxt(t)+' its value is '+rtxt(value)+'.');
    }
    return {kind,prompt,fields,answer,figure,grade,hint,solution,diagnose:diagnose||(()=>hint)};
  }
  const section4=makeSection(4,'7.4-trigonometric-identities',bi('三角恆等式','Trigonometric identities'),[normBoard,editBoard],generateId,idFamilies);
  const section3=makeSection(3,'7.3-special-angles',bi('特殊角的三角比','Trigonometric ratios of special angles'),[cutBoard],generateCut,cutFamilies);
  root.S3TrigSections||={};root.S3TrigSections[3]=section3;root.S3TrigSections[4]=section4;
  if(typeof module!=='undefined'&&module.exports)module.exports={section3,cutGeometry,properPair,cutPoints,cutView,matchesQ3,section4,normMath,normView,normShapes,domainValue};
})(globalThis);
