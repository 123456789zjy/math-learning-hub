(function(root){
  'use strict';
  const G=root.S1Planar,M=root.MathRenderer,C=G.colors;
  const {add,sub,mul,cross,dot,norm,midpoint,rotate,near}=G;
  const W=420,H=326,letters='ABCD';
  const edges=[[0,1],[1,2],[2,3],[3,0]],pairs=[[0,2],[1,3]];
  const special={
    quad:['四邊形','quadrilateral'],trap:['梯形','trapezium'],para:['平行四邊形','parallelogram'],
    rect:['長方形','rectangle'],rhomb:['菱形','rhombus'],square:['正方形','square']
  };
  const freeShape=[[0,0],[6,0],[5,3],[.7,4.5]];
  const pairShape=(t=4,offset=1,height=3)=>[[0,0],[6,0],[offset+t,height],[offset,height]];
  const paraShape=(b=[6,0],d=[2,4])=>[[0,0],b,add(b,d),d];
  const equal=(x,y)=>Math.abs(x-y)<1e-8;
  const segment=(names,i)=>edges[i].map(k=>names[k]).join('');
  const show=(u,key,zh,en)=>u.reveal(key,[zh,en],['收起'+zh,'Hide '+en.toLowerCase()]);
  const note=(u,zh,en)=>'<p class="lab-caption">'+M.escape(u.t(zh,en))+'</p>';
  const select=(u,...args)=>u.select(...args).replace('<label>', '<label style="min-width:0;overflow:hidden;padding:2px">');
  const result=(u,key,pair)=>'<p data-lab-result data-quad-evidence="'+key+'">'+M.escape(u.t(...pair))+'</p>';
  const toggle=(items,id)=>items.includes(id)?items.filter(x=>x!==id):[...items,id];
  function valid(p){
    return p.every((a,i)=>{
      const b=p[(i+1)%4],c=p[(i+2)%4];
      return Number.isFinite(a[0])&&Number.isFinite(a[1])&&norm(sub(b,a))>=.6&&cross(sub(b,a),sub(c,b))>.22;
    });
  }
  function properties(p){
    const v=edges.map(([a,b])=>sub(p[b],p[a])),length=v.map(x=>dot(x,x));
    const parallel=pairs.map(([a,b])=>equal(cross(v[a],v[b]),0));
    const right=v.map((side,i)=>equal(dot(side,v[(i+3)%4]),0));
    const count=parallel.filter(Boolean).length, allEqual=length.every(x=>equal(x,length[0]));
    const names=['quad'];
    if(count===1)names.push('trap');
    if(count===2)names.push('para');
    if(allEqual)names.push('rhomb');
    if(right.every(Boolean))names.push('rect');
    if(allEqual&&right.every(Boolean))names.push('square');
    return {v,length,parallel,right,names};
  }
  function camera(p,angle){
    const q=p.map(v=>rotate(v,angle)),xs=q.map(v=>v[0]),ys=q.map(v=>v[1]);
    const xmin=Math.min(...xs),xmax=Math.max(...xs),ymin=Math.min(...ys),ymax=Math.max(...ys);
    return {center:[(xmin+xmax)/2,(ymin+ymax)/2],scale:Math.min(42,(W-100)/(xmax-xmin),(H-90)/(ymax-ymin))};
  }
  function framed(s,p=s.p,angle=s.rotation){return {...s,p,rotation:angle,camera:camera(p,angle),invalid:false};}
  function projection(s){
    const [x,y]=s.camera.center,k=s.camera.scale;
    const screen=G.frame(W/2-x*k,H/2+y*k,k);
    return {scale:k,point:p=>screen.point(rotate(p,s.rotation)),world:p=>rotate(screen.world(p),-s.rotation)};
  }
  // Render angle marks in rotated world coordinates; use the same scale on both axes.
  function visual(s){
    const p=s.p.map(v=>rotate(v,s.rotation)),[x,y]=s.camera.center,k=s.camera.scale;
    return {p,v:G.frame(W/2-x*k,H/2+y*k,k)};
  }
  function applyDrag(s,p){
    const v=projection(s);
    const fits=p.every(x=>{const [a,b]=v.point(x);return a>=24&&a<=W-24&&b>=24&&b<=H-24;});
    if(!valid(p)||!fits)return s.invalid?s:{...s,invalid:true};
    if(p.every((v,i)=>v.every((n,j)=>equal(n,s.p[i][j])))&&!s.invalid)return s;
    return {...s,p,invalid:false};
  }
  function parallelMark(v,a,b,count){
    const mid=midpoint(a,b),dir=mul(sub(b,a),1/norm(sub(b,a))),normal=[-dir[1],dir[0]],unit=1/v.scale;
    let html='';
    for(let j=0;j<count;j++){
      const tip=add(mid,mul(dir,(j-(count-1)/2)*7*unit)),base=sub(tip,mul(dir,6*unit));
      html+=G.line(v,add(base,mul(normal,4*unit)),tip,C.blue,2)+G.line(v,sub(base,mul(normal,4*unit)),tip,C.blue,2);
    }
    return html;
  }
  function parallelMarks(v,p,prop){
    return pairs.map(([i,j],k)=>prop.parallel[k]?
      parallelMark(v,p[i],p[(i+1)%4],k+1)+parallelMark(v,p[(j+1)%4],p[j],k+1):'').join('');
  }
  function equalityMarks(v,p,prop){
    const groups=[];
    prop.length.forEach((x,i)=>{let g=groups.find(a=>equal(prop.length[a[0]],x));if(!g){g=[];groups.push(g);}g.push(i);});
    return groups.filter(g=>g.length>1).map((ids,j)=>ids.map(i=>G.tick(v,p[i],p[(i+1)%4],j+1,C.orange)).join('')).join('');
  }
  function corners(v,p,prop){
    return p.map((q,i)=>prop.right[i]?G.right(v,q,G.bearing(sub(p[(i+1)%4],q)),11/v.scale,C.purple):'').join('');
  }
  const attr=(key,value,name)=>' data-lab-action="'+key+'" data-value="'+value+'" role="button" tabindex="0" aria-label="'+M.escape(name)+'" style="cursor:pointer"';
  function labels(v,p,names){
    const center=mul(p.reduce(add),.25);
    return p.map((q,i)=>{const a=sub(q,center),d=norm(a);return G.label(v,q,names[i],C.ink,18,[15*a[0]/d,-15*a[1]/d]);}).join('');
  }
  function selected(s,id){return s.picked.includes(id);}
  function relationship(tool,items,names=letters){
    if(items.length!==2)return null;
    const [a,b]=items;
    if(tool==='side'){
      const common=edges[a].find(k=>edges[b].includes(k)),sides=segment(names,a)+' / '+segment(names,b);
      return common===undefined?[sides+' 沒有共用端點，是對邊。',sides+' share no endpoint and are opposite sides.']:
        [sides+' 共用頂點 '+names[common]+'，是鄰邊。',sides+' meet at '+names[common]+' and are adjacent sides.'];
    }
    const joined=names[a]+names[b],opposite=Math.abs(a-b)===2;
    return opposite?[joined+' 連接不相鄰的頂點，是對角線；該兩頂角是對角。',joined+' joins non-adjacent vertices. It is a diagonal, and their interior angles are opposite.']:
      [joined+' 是周界的一條邊，該兩頂角是鄰角。',joined+' is a boundary side. Its endpoints have adjacent interior angles.'];
  }
  function drawBase(s,u,settings={}){
    const {p,v}=visual(s),names=settings.names||letters,prop=properties(s.p),center=midpoint(p[0],p[2]);
    let out=G.poly(v,p,C.ink,C.teal,.07);
    if(settings.tool==='side'){
      edges.forEach(([a,b],i)=>{
        const chosen=selected(s,i);
        out+='<g'+attr('pick',i,u.t('選擇邊 ','Select side ')+segment(names,i))+'>'+
          G.line(v,p[a],p[b],'transparent',19)+G.line(v,p[a],p[b],chosen?C.orange:C.ink,chosen?5:2.6)+'</g>';
      });
    }
    if(settings.tool==='vertex'&&s.picked?.length===2){
      const [a,b]=s.picked;out+=G.line(v,p[a],p[b],C.orange,3,Math.abs(a-b)===2?'7 5':'');
    }
    const diags=settings.diags||[];
    diags.forEach(k=>{const i=k==='AC'?0:1;out+=G.line(v,p[i],p[i+2],i?C.purple:C.blue,2.4,'7 4');});
    out+='<g pointer-events="none">';
    if(settings.mark==='parallel'||settings.given)out+=parallelMarks(v,p,prop);
    if(settings.mark==='equal')out+=equalityMarks(v,p,prop);
    if(settings.mark==='right')out+=corners(v,p,prop);
    out+='</g>';
    if(settings.extra)out+=settings.extra(v,p,center);
    if(diags.length===2){
      const [x,y]=v.point(center);
      out+='<circle cx="'+x+'" cy="'+y+'" r="4" fill="'+C.ink+'"/>'+G.label(v,center,'O',C.ink,15,[0,-13]);
    }
    p.forEach((q,i)=>{
      if(settings.tool==='vertex'){
        const [x,y]=v.point(q);
        const chosen=settings.vertexSelected?settings.vertexSelected(i):selected(s,i);
        out+='<g'+attr(settings.vertexAction||'pick',i,u.t('選擇頂點 ','Select vertex ')+names[i])+'><circle cx="'+x+'" cy="'+y+'" r="15" fill="transparent"/>'+G.point(v,q,chosen?C.orange:C.blue,chosen?7:4)+'</g>';
      }else if(settings.drags?.includes(i))out+=G.mark(v,q,names[i],C.teal,u.t('拖動或按方向鍵移動 ','Drag or use arrow keys to move ')+names[i],6).replace(/data-step="[^"]+"/,'data-step="6"');
    });
    out+=labels(v,p,names);
    return u.svg(out,settings.title||['四邊形的構作圖','Quadrilateral construction'],W,H,settings.interactive?'group':'img');
  }
  const initialBasics=()=>framed({mode:'free',tool:'side',picked:[],inspect:'parallel',rotation:16,attempt:false,p:freeShape});
  function parameter(s,key,val){
    let t=s.p[2][0]-s.p[3][0],o=s.p[3][0],h=s.p[3][1];
    if(key==='top')t=G.clamp(val,1,8);
    if(key==='offset')o=G.clamp(val,-2,3);
    if(key==='height')h=G.clamp(val,1,6);
    return framed({...s,attempt:false},pairShape(t,o,h));
  }
  function basicMove(s,key,xy){
    const i=letters.indexOf(key);if(i<0)return s;
    const q=projection(s).world(xy).map(x=>G.round(x,1));
    let p=s.p.slice();
    if(s.mode==='free')p[i]=q;
    else if(i===2)p=pairShape(G.clamp(G.round(q[0]-p[3][0],1),1,8),...p[3]);
    else if(i===3)p=pairShape(G.round(p[2][0]-p[3][0],1),G.clamp(q[0],-2,3),G.clamp(q[1],1,6));
    else return s;
    return applyDrag(s,p);
  }
  function constructionFeedback(s){
    const g=properties(s.p);
    if(g.parallel.every(Boolean))return ['圖中有兩對對邊平行。沿平行線改變上邊長度，再選擇唯一的平行對邊。','Both opposite pairs are parallel. Change the top length along its support, then identify the sole parallel pair.'];
    if(!g.parallel.some(Boolean))return ['目前沒有平行對邊。在平行線上移動上邊的端點。','There is no parallel pair yet. Move the upper endpoints along a parallel support.'];
    if(s.tool!=='side'||s.picked.length!==2||!pairs.some(([a,b],i)=>g.parallel[i]&&s.picked.includes(a)&&s.picked.includes(b)))
      return ['現在恰有一對。請在圖上選出這兩條平行邊。','Exactly one pair is parallel now. Select those two sides on the diagram.'];
    return ['構作成立。所選為唯一一對平行對邊。','Construction verified. The selected sides are the sole parallel pair.'];
  }
  const basics={
    title:['哪些關係在拖動後保持？','Which relationships survive a drag?'],initial:initialBasics,move:basicMove,resetPresentationOn:['mode'],
    act(s,k,v){
      if(k==='mode')return framed({...s,mode:v,picked:[],tool:'side',attempt:false},v==='free'?freeShape:pairShape());
      if(k==='rotate')return framed(s,s.p,+v);
      if(k==='tool')return {...s,tool:v,picked:[],attempt:false};
      if(k==='pick')return {...s,picked:toggle(s.picked,+v).slice(-2),attempt:false};
      if(k==='inspect')return {...s,inspect:v};
      if(k==='snap')return parameter(s,'top',6);
      if(['top','offset','height'].includes(k))return parameter(s,k,+v);
      if(k==='test-shape')return {...s,attempt:true};
      return s;
    },
    render(s,u){
      const g=properties(s.p),family=s.mode==='family',vertices=s.tool==='vertex';
      const fig=drawBase(s,u,{tool:s.tool,drags:vertices?[]:family?[2,3]:[0,1,2,3],interactive:true,mark:u.visible('conditions')?s.inspect:''});
      const observation=note(u,'移動 D 後，AB 與 CD 會變成鄰邊嗎？怎樣才會平行？','If D moves, can AB and CD become adjacent? What would make them parallel?');
      const options=vertices?[...letters]:edges.map((_,i)=>segment(letters,i));
      let controls=observation+select(u,'mode',['構作條件','Construction'],s.mode,[['free',['自由四邊形','Free quadrilateral']],['family',['保持 AB ∥ CD','Keep AB ∥ CD']]])+
        select(u,'tool',['選取對象','Select on the diagram'],s.tool,[['side',['兩條邊','Two sides']],['vertex',['兩個頂點','Two vertices']]])+
        G.actions(options.map((n,i)=>u.button('pick',n,i,selected(s,i))).join(''))+
        note(u,vertices?'選兩個頂點，連出一段線。':'點選邊的中段。拖動有色頂點可改變形狀。',vertices?'Select two vertices to join them.':'Select the middle of a side. Drag a coloured vertex to reshape the figure.');
      if(family)controls+=u.range('top',['上邊長度','Upper side length'],G.round(s.p[2][0]-s.p[3][0],1),1,8,.1)+
        u.button('snap',['上邊準確對齊底邊長度 6','Snap upper length to base length 6'])+
        u.range('offset',['D 的水平偏移','Horizontal offset of D'],s.p[3][0],-2,3,.1)+u.range('height',['垂直高度','Perpendicular height'],s.p[3][1],1,6,.1);
      controls+=u.range('rotate',['旋轉視圖（°）','Rotate view (°)'],s.rotation,-180,180);
      if(s.invalid)controls+=note(u,'此移動會使圖形失效或離開畫布。已保留最後的有效圖形。','That move would invalidate the shape or leave the canvas. The last valid shape is retained.');
      const r=relationship(s.tool,s.picked),names=g.names.map(k=>special[k]);
      let disclosures=G.actions(show(u,'relation','所選對象的關係','Selected relationship')+show(u,'conditions','幾何標記','Geometric marks')+show(u,'names','所有適用名稱','All applicable names'));
      if(u.visible('relation'))disclosures+=result(u,'relation',r||['先選兩個對象。','First select two objects.']);
      if(u.visible('conditions'))disclosures+=select(u,'inspect',['要檢查的條件','Condition to inspect'],s.inspect,[['parallel',['平行對邊','Parallel opposite sides']],['equal',['等長邊','Equal sides']],['right',['直角','Right angles']]])+
        result(u,'conditions',s.inspect==='parallel'?[g.parallel.filter(Boolean).length+' 對對邊平行。',g.parallel.filter(Boolean).length+' parallel opposite pair(s).']:s.inspect==='right'?[g.right.filter(Boolean).length+' 個直角。',g.right.filter(Boolean).length+' right angle(s).']:['同一組等長邊使用相同短線記號。','Matching ticks identify equal side lengths.']);
      if(u.visible('names'))disclosures+=result(u,'names',[names.map(n=>n[0]).join('、'),names.map(n=>n[1]).join(', ')]);
      if(family)disclosures+=note(u,'挑戰：旋轉圖形後，構作一個恰有一對對邊平行的梯形，再點選該兩條邊。','Challenge: rotate the figure, construct a trapezium with exactly one parallel pair, then select those two sides.')+
        u.button('test-shape',['檢查構作與選邊','Check construction and selected sides'])+(s.attempt?result(u,'construction',constructionFeedback(s)):'');
      return G.workspace(fig,controls)+disclosures;
    }
  };
  function proofData(cut,names=letters){
    const [a,b,c,d]=names,ac=cut==='AC',k=ac?a+c:b+d;
    return {
      line:k,
      matches:ac?[[b+a+c,d+c+a],[b+c+a,d+a+c]]:[[a+b+d,c+d+b],[a+d+b,c+b+d]],
      shared:k+' = '+[...k].reverse().join(''),
      tri:ac?[a+b+c,c+d+a]:[a+b+d,c+d+b],
      opp:[a+b+' = '+c+d,a+d+' = '+b+c]
    };
  }
  function smallData(names=letters){
    const [a,b,c,d]=names;
    return {line:null,matches:[[b+a+'O',d+c+'O'],[a+b+'O',c+d+'O']],shared:a+b+' = '+c+d,
      tri:[a+b+'O',c+d+'O'],opp:[a+'O = '+c+'O',b+'O = '+d+'O']};
  }
  const angleEq=pair=>'∠'+pair.join(' = ∠');
  const flipped=s=>[...s].reverse().join('');
  const canonToken=v=>[v,flipped(v)].sort()[0];
  function normalize(raw){return String(raw??'').normalize('NFKC').replace(/[△Δ▲∠\s]/g,'').toUpperCase();}
  function parseEq(raw){return normalize(raw).replace(/[≅≡]/g,'=').split('=');}
  function eqKey(raw){const xs=parseEq(raw);return xs.length===2?xs.map(canonToken).sort().join('='):'';}
  function congruent(raw,tri){
    const [a,b,...more]=parseEq(raw);
    if(more.length||a?.length!==3||b?.length!==3)return false;
    function order(x,y){
      const ids=[...x].map(ch=>tri[0].indexOf(ch));
      return ids.every(i=>i>=0)&&new Set(ids).size===3&&ids.map(i=>tri[1][i]).join('')===y;
    }
    return order(a,b)||order(b,a);
  }
  const proofHints={
    cut:['先畫出要使用的對角線。','First draw the diagonal used by your proof.'],
    circular:['這是待證結論。請先由已知平行線找出一對內錯角。','That assumes the conclusion. Start with alternate angles from the given parallel lines.'],
    angle:['每對內錯角必須使用同一條截線，且頂點須在該截線兩端。','Each alternate-angle pair must use the same transversal, with its vertices at opposite ends.'],
    shared:['選出兩個三角形的公共邊。兩條不同的對角線未必等長。','Identify the side shared by the two triangles. Different diagonals need not be equal.'],
    small:['這兩個小三角形沒有公共邊。使用已證的對邊相等。','The small triangles have no common side. Use the already established opposite-side equality.'],
    order:['逐一對應等角的頂點，並保持兩個三角形的字母次序一致。','Match the vertices of the equal angles one by one in the triangle names.'],
    reason:['找出兩對相等的角，以及相等的夾邊。','Identify two equal angle pairs and their equal included side.'],
    conclusion:['由對應部分寫出所求的相等關係。','Use corresponding parts to state the requested equality.'],
    interior:['找出兩條不同平行線所產生的兩組同旁內角，兩組皆含同一個角。','Use two interior-angle sums from different parallel pairs; both sums must contain the same angle.']
  };
  function proofCards(s){
    if(s.route==='interior')return [
      ['a',['∠A + ∠B = 180°（AD ∥ BC）','∠A + ∠B = 180° (AD ∥ BC)']],
      ['b',['∠B + ∠C = 180°（AB ∥ DC）','∠B + ∠C = 180° (AB ∥ DC)']],
      ['circular',['∠A = ∠C（待證）','∠A = ∠C (the claim)']],
      ['guess',['∠B = 90°（按圖估計）','∠B = 90° (by appearance)']]
    ];
    const data=s.route==='halves'?smallData():proofData(s.cut);
    const reasons=s.route==='halves'?['AB ∥ CD','AB ∥ CD']:s.cut==='AC'?['AB ∥ CD','BC ∥ AD']:['AB ∥ CD','AD ∥ BC'];
    return [
      ...data.matches.map((pair,i)=>[i?'b':'a',[angleEq(pair)+'（'+reasons[i]+'，內錯角）',angleEq(pair)+' ('+reasons[i]+', alternate angles)']]),
      ['common',[data.shared+(s.route==='halves'?'（已證對邊相等）':'（公共邊）'),data.shared+(s.route==='halves'?' (proved opposite sides)':' (common side)')]],
      ['circular',s.route==='halves'?['AO = OC（待證）','AO = OC (the claim)']:['AB = CD（待證）','AB = CD (the claim)']],
      ['guess',['AC = BD（按圖估計）','AC = BD (by appearance)']]
    ];
  }
  function boardError(s){
    if(s.route!=='interior'&&(!s.diags.includes(s.cut)||s.route==='halves'&&s.diags.length!==2))return 'cut';
    if(s.cards.includes('circular'))return 'circular';
    if(s.route==='interior'){
      if(s.cards.includes('guess')||!['a','b'].every(i=>s.cards.includes(i)))return 'interior';
      if(s.rule!=='subtract')return 'interior';
      return s.conclusion==='oppAngles'?null:'conclusion';
    }
    if(!['a','b'].every(i=>s.cards.includes(i)))return 'angle';
    if(s.cards.includes('guess')||!s.cards.includes('common'))return s.route==='halves'?'small':'shared';
    if(s.order!=='match')return 'order';
    if(s.rule!=='ASA')return 'reason';
    return (s.route==='halves'?s.conclusion==='bisect':['oppSides','oppAngles'].includes(s.conclusion))?null:'conclusion';
  }
  function angleArc(v,p,word,color,r){
    const points=[...word].map(ch=>ch==='O'?midpoint(p[0],p[2]):p[letters.indexOf(ch)]);
    const a=sub(points[0],points[1]),b=sub(points[2],points[1]);
    return G.arc(v,points[1],G.bearing(cross(a,b)>0?a:b),G.angle(a,b),r/v.scale,color,2.6);
  }
  const emptyBoard={cards:[],order:'',rule:'',conclusion:'',checked:false};
  const initialPara=()=>framed({p:paraShape(),rotation:6,tool:'reshape',start:null,sideNotice:'',diags:[],cut:'AC',route:'sides',inspect:'a',halves:[],halfChecked:false,...emptyBoard});
  function paraMove(s,key,xy){
    const q=projection(s).world(xy).map(v=>G.round(v,1));
    if(!['B','D'].includes(key))return s;
    return applyDrag(s,paraShape(key==='B'?q:s.p[1],key==='D'?q:s.p[3]));
  }
  const conclusionNames={oppSides:['AB = CD，AD = BC','AB = CD, AD = BC'],oppAngles:['∠A = ∠C','∠A = ∠C'],
    bisect:['AO = OC，BO = OD','AO = OC, BO = OD'],diags:['AC = BD','AC = BD']};
  function otherOrder(tri){return tri[1][0]+tri[1][2]+tri[1][1];}
  function validity(s){
    if(!s.checked)return '';
    const error=boardError(s);if(error)return proofHints[error];
    if(s.route==='interior')return ['兩式都減去 ∠B，得 ∠A = ∠C。','Subtract ∠B from both equations to obtain ∠A = ∠C.'];
    const d=s.route==='halves'?smallData():proofData(s.cut);
    const out='△'+d.tri.join(' ≅ △')+' (ASA)';
    if(s.conclusion==='oppAngles'&&s.cut==='AC')return [out+'。內錯角給出分割後兩對等角；逐對相加，得 ∠A = ∠C。',out+'. Add the two matched angle pieces at A and C to obtain ∠A = ∠C.'];
    return [out+'。全等三角形的對應部分相等，得 '+conclusionNames[s.conclusion][0]+'。',out+'. Corresponding parts give '+conclusionNames[s.conclusion][1]+'.'];
  }
  const parallelogram={
    title:['從平行線到證明','From parallel lines to proof'],initial:initialPara,move:paraMove,
    act(s,k,v){
      if(k==='rotate')return framed(s,s.p,+v);
      if(k==='pose')return framed(s,paraShape([6,0],v==='rectangle'?[0,4]:[2,4]));
      if(k==='tool')return {...s,tool:v,start:null,sideNotice:''};
      if(k==='joinPoint'){
        const i=+v;
        if(s.start===null)return {...s,start:i,sideNotice:''};
        if(i===s.start)return {...s,start:null,sideNotice:''};
        if(Math.abs(i-s.start)!==2)return {...s,start:null,sideNotice:letters[s.start]+letters[i]};
        return this.act(s,'diagonal',i%2?'BD':'AC');
      }
      if(k==='diagonal'){const diags=toggle(s.diags,v);return {...s,start:null,sideNotice:'',tool:s.tool==='half-pick'&&diags.length<2?'reshape':s.tool,diags,cut:diags.includes(s.cut)?s.cut:diags[0]||v,halves:[],halfChecked:false,...emptyBoard};}
      if(k==='cut')return {...s,cut:v,...emptyBoard};
      if(k==='route')return {...s,route:v,...emptyBoard};
      if(k==='fact')return {...s,cards:toggle(s.cards,v),checked:false};
      if(['order','rule','conclusion'].includes(k))return {...s,[k]:v,checked:false};
      if(k==='inspect')return {...s,inspect:v};
      if(k==='check-proof')return {...s,checked:true};
      if(k==='half')return {...s,halves:toggle(s.halves,v).slice(-2),halfChecked:false};
      if(k==='test-halves')return {...s,halfChecked:true};
      return s;
    },
    render(s,u){
      const hasBoth=s.diags.length===2, small=s.route==='halves',interior=s.route==='interior',data=small?smallData():proofData(s.cut);
      const ready=interior||(!small?s.diags.includes(s.cut):hasBoth), marks=u.visible('marks')&&ready;
      const proof=proofCards(s),o=midpoint(s.p[0],s.p[2]);
      function extra(v,p,m){
        let out='';
        if(marks&&['a','b'].includes(s.inspect)){
          const j=s.inspect==='a'?0:1,words=interior?(j?['ABC','BCD']:['DAB','ABC']):data.matches[j];
          out+=words.map(w=>angleArc(v,p,w,C.orange,17)).join('');
        }
        if(marks&&s.inspect==='match'&&!interior){
          out+=data.tri.map((word,i)=>G.poly(v,[...word].map(ch=>ch==='O'?m:p[letters.indexOf(ch)]),i?C.purple:C.blue,i?C.purple:C.blue,.12)).join('');
        }
        if(marks&&s.inspect==='sides')out+=equalityMarks(v,p,properties(s.p));
        if(marks&&s.inspect==='angles')out+=['DAB','BCD'].map(w=>angleArc(v,p,w,C.orange,18)).join('');
        if(marks&&s.inspect==='halves'&&hasBoth)p.forEach((x,i)=>out+=G.tick(v,x,m,i%2+1,i%2?C.purple:C.blue));
        if(hasBoth)s.halves.forEach(ch=>out+=G.line(v,p[letters.indexOf(ch)],m,C.orange,4));
        if(hasBoth&&s.tool==='half-pick')p.forEach((q,i)=>{
          out+='<g'+attr('half',letters[i],u.t('選擇 ','Select ')+letters[i]+'O')+'>'+G.line(v,q,m,'transparent',20)+'</g>';
        });
        return out;
      }
      const fig=drawBase(s,u,{given:true,diags:s.diags,interactive:true,drags:s.tool==='reshape'?[1,3]:[],
        tool:s.tool==='draw'?'vertex':'',vertexAction:'joinPoint',vertexSelected:i=>i===s.start,extra});
      const tools=[['reshape',['拖動 B 或 D','Drag B or D']],['draw',['連接兩個頂點','Join two vertices']]];
      if(hasBoth)tools.push(['half-pick',['點選半段','Select half-segments']]);
      let controls=note(u,'已知 AB ∥ CD、AD ∥ BC。兩條對角線的長度必定相同嗎？拖動 B 或 D，再畫線檢驗。','Given AB ∥ CD and AD ∥ BC, must the diagonals have equal lengths? Drag B or D, then draw them to test.')+
        select(u,'tool',['圖上操作','On the diagram'],s.tool,tools)+
        (s.tool==='draw'?note(u,s.start===null?'點選兩個不相鄰的頂點以畫線或移除線。':'已選 '+letters[s.start]+'，再點選另一頂點。',s.start===null?'Select two non-adjacent vertices to draw or remove their diagonal.':'Selected '+letters[s.start]+'. Choose its partner.'):'')+
        (s.sideNotice?note(u,s.sideNotice+' 是周界的一條邊。請選兩個不相鄰的頂點。',s.sideNotice+' is a boundary side. Select two non-adjacent vertices.'):'')+
        G.actions(['AC','BD'].map(k=>u.button('diagonal',[s.diags.includes(k)?'移除 '+k:'畫 '+k,s.diags.includes(k)?'Remove '+k:'Draw '+k],k,s.diags.includes(k))).join(''))+
        G.actions(u.button('pose',['斜平行四邊形','Oblique parallelogram'],'oblique')+u.button('pose',['長方形','Rectangle'],'rectangle'))+
        u.range('rotate',['旋轉視圖（°）','Rotate view (°)'],s.rotation,-180,180);
      if(s.invalid)controls+=note(u,'此次移動會令圖形退化或離開畫布。請移回圖中。','That move would collapse the shape or leave the canvas. Move back within the diagram.');
      if(hasBoth){
        controls+=note(u,'選兩段，由實際長度檢驗。','Select two half-segments to test their actual lengths.')+
          G.actions([...letters].map(ch=>u.button('half',ch+'O',ch,s.halves.includes(ch))).join('')+u.button('test-halves',['比較所選兩段','Compare selected halves']));
        if(s.halfChecked){
          let message=['先選兩段。','Select two segments first.'];
          if(s.halves.length===2){
            const [a,b]=s.halves.map(ch=>letters.indexOf(ch));
            message=a%2===b%2?['同一對角線被 O 平分，所選兩段必定等長。','O bisects their common diagonal, so these halves are always equal.']:
              near(norm(sub(s.p[a],o)),norm(sub(s.p[b],o)))?['這個特例中兩段等長；它們來自不同對角線。拖動 D 再試。','These halves happen to match in this shape. They lie on different diagonals; drag D to test again.']:
              ['所選兩段來自不同對角線，這次長度不同。','The selected halves come from different diagonals and have different lengths here.'];
          }
          controls+=result(u,'half-test',message);
        }
      }
      let work=select(u,'route',['要證明的關係','Proof task'],s.route,[['sides',['對邊或對角相等','Equal opposite sides or angles']],['interior',['從同旁內角證對角相等','Opposite angles by interior-angle sums']],['halves',['由已證對邊相等，證兩對角線互相平分','Bisection using the proved opposite sides']]]);
      if(s.route==='sides'&&hasBoth)work+=select(u,'cut',['證明所用的對角線','Diagonal used in proof'],s.cut,s.diags.map(k=>[k,k]));
      if(!ready)work+=note(u,small?'畫出兩條對角線，取得交點 O。':'先畫一條對角線，把四邊形分成兩個三角形。',small?'Draw both diagonals to construct their intersection O.':'Draw either diagonal to split the quadrilateral into two triangles.');
      else{
        work+=note(u,'選出能由已知條件證成的事實。','Select the facts supported by the givens.')+
          G.actions(proof.map(([id,t])=>u.button('fact',t,id,s.cards.includes(id))).join(''));
        const blank=['',['請選擇','Choose…']];
        if(!interior)work+=select(u,'order',['對應的三角形','Triangle correspondence'],s.order,[blank,['wrong','△'+data.tri[0]+' ≅ △'+otherOrder(data.tri)],['match','△'+data.tri.join(' ≅ △')]]);
        work+=select(u,'rule',['推理依據','Reason'],s.rule,[blank,...(interior?[['subtract',['兩式減去公共角','Subtract the common angle']],['look',['量度圖形','Measure the figure']]]:[['SSS','SSS'],['ASA','ASA'],['AAA','AAA']])])+
          select(u,'conclusion',['結論','Conclusion'],s.conclusion,[blank,...Object.entries(conclusionNames)])+
          u.button('check-proof',['檢查證明','Check proof']);
        if(s.checked)work+=result(u,'proof',validity(s));
      }
      let reveal=G.actions(show(u,'marks','單一關係標記','One relationship')+show(u,'measure','實測長度','Measured lengths')+show(u,'justify','完整論證','Justification'));
      if(u.visible('marks')){
        const opts=[['a',['第一組角','First angle pair']],['b',['第二組角','Second angle pair']],['sides',['對邊','Opposite sides']],['angles',['對角','Opposite angles']]];
        if(!interior)opts.push(['match',['對應三角形','Corresponding triangles']]);
        if(hasBoth)opts.push(['halves',['同一對角線的半段','Halves of each diagonal']]);
        reveal+=select(u,'inspect',['顯示關係','Display relationship'],s.inspect,opts);
        if(ready&&['a','b'].includes(s.inspect))reveal+=result(u,'angle-pair',proof[s.inspect==='a'?0:1][1]);
        if(!ready)reveal+=note(u,'先完成所需的輔助線。','Draw the required auxiliary line(s) first.');
      }
      if(u.visible('measure')){
        const side=edges.map(([a,b],i)=>segment(letters,i)+' ≈ '+G.round(norm(sub(s.p[a],s.p[b])),2));
        const diag=s.diags.map(k=>k+' ≈ '+G.round(norm(sub(s.p[letters.indexOf(k[0])],s.p[letters.indexOf(k[1])])),2));
        const lengths=[...side,...diag].join(' · ');
        reveal+=result(u,'measure',[lengths,lengths]);
      }
      if(u.visible('justify')){
        if(!ready)reveal+=note(u,'先構作所需輔助線。','Construct the required line(s) first.');
        else if(interior)reveal+=result(u,'justification',['AD ∥ BC 及 AB ∥ DC 分別給出 ∠A + ∠B = 180°、∠B + ∠C = 180°。兩式減去 ∠B，得 ∠A = ∠C。','The two parallel pairs give ∠A + ∠B = 180° and ∠B + ∠C = 180°. Subtract ∠B to obtain ∠A = ∠C.']);
        else{
          const facts=data.matches.map(angleEq).join('，'),tri='△'+data.tri.join(' ≅ △');
          reveal+=result(u,'justification',[facts+'（內錯角）；'+data.shared+(small?'（已證）':'（公共邊）')+'。故 '+tri+'（ASA），對應部分給出 '+data.opp.join('，')+'。',data.matches.map(angleEq).join(', ')+' (alternate angles), with '+data.shared+(small?' (proved)':' (common side)')+'. Hence '+tri+' (ASA). Corresponding parts give '+data.opp.join(', ')+'.']);
        }
      }
      return G.workspace(fig,controls)+work+reveal;
    }
  };
  const banks={
    1:[['diagonals','adjacent'],['classify','opposite'],['construct','near']],
    2:[['angles','perimeter'],['halves','whole','linked'],['proof','reverse-angle']]
  };
  const int=(r,a,b)=>G.integer(r,a,b);
  const choose=(r,items)=>items[int(r,0,items.length-1)];
  function segmentList(raw,parallel=false){
    let s=normalize(raw).replace(/AND|及|和|、|，/g,',');
    if(parallel)s=s.replace(/∥|\/\//g,',');
    return /^(?:[A-Z]{2})(?:[,/;][A-Z]{2})*$/.test(s)?s.match(/[A-Z]{2}/g).map(canonToken).sort().join(','):'';
  }
  function packText(codes){
    return codes.map(code=>({quad:'Q',trap:'T',para:'P',rect:'R',rhomb:'H',square:'S'})[code]).join(',');
  }
  function familySet(raw){
    const dict={quadrilateral:'Q',四邊形:'Q',trapezium:'T',梯形:'T',parallelogram:'P',平行四邊形:'P',rectangle:'R',長方形:'R',rhombus:'H',菱形:'H',square:'S',正方形:'S'};
    const parts=String(raw??'').toLowerCase().trim().split(/[\s,，、;/及和]+/).filter(Boolean);
    const codes=parts.map(x=>dict[x]||x.toUpperCase());
    if(!codes.length||codes.some(k=>!/^[QTPRHS]$/.test(k)))return '';
    return [...new Set(codes)].sort().join(',');
  }
  const figures=(p,names,rotation,options={})=>u=>drawBase(framed({p,rotation}),u,{names,...options});
  function numeric(raw,n,unit=''){
    let t=String(raw??'').trim();
    if(unit==='cm')t=t.replace(/\s*cm$/i,'');
    if(unit==='angle')t=t.replace(/\s*°$/,'');
    return G.gradeNumber(t,n);
  }
  function certificates(raw,names){
    if(!Array.isArray(raw)||raw.length!==7)return 'cut';
    const [line,first,second,shared,order,rule,claim]=raw;
    let cut;
    for(const [a,b] of pairs)if(canonToken(normalize(line))===canonToken(names[a]+names[b]))cut=a===0?'AC':'BD';
    if(!cut)return 'cut';
    const d=proofData(cut,names),expected=d.matches.map(p=>eqKey(p.join('='))).sort();
    const actual=[eqKey(first),eqKey(second)].sort();
    if([first,second].some(z=>d.opp.some(y=>eqKey(z)===eqKey(y))))return 'circular';
    if(actual.join('|')!==expected.join('|'))return 'angle';
    if(canonToken(normalize(shared))!==canonToken(d.line)&&eqKey(shared)!==eqKey(d.shared))return 'shared';
    if(!congruent(order,d.tri))return 'order';
    if(normalize(rule)!=='ASA'&&normalize(rule)!=='角邊角')return 'reason';
    if(eqKey(claim)!==eqKey(d.opp[0]))return 'conclusion';
    return null;
  }
  function makeQuestion(id,r,level,forced,first=false){
    const family=forced||choose(r,banks[id][level]),names=first?(id===1?'PQRS':'ABCD'):choose(r,['ABCD','PQRS','KLMN','WXYZ','EFGH']);
    const [a,b,c,d]=names,op=a+c,other=b+d,rot=first?27:int(r,-125,145);
    let prompt,answer,solution,hint,fields,grade,diagnose;
    let p=freeShape,settings={},customFigure;
    const wrap=(zh,en)=>[zh,en];
    if(family==='diagonals'){
      prompt=wrap(names+' 的頂點按周界順序命名。寫出兩條對角線，用逗號分隔。','The vertices of '+names+' are in boundary order. Name both diagonals, separated by a comma.');
      answer=op+','+other;grade=x=>segmentList(x)===segmentList(answer);
      hint=wrap('連接沒有共同邊的兩個頂點。','Join each vertex to the vertex that is not its neighbour.');
      solution=wrap(op+' 及 '+other+' 均連接不相鄰的頂點。',op+' and '+other+' both join non-adjacent vertices.');
    }else if(family==='adjacent'||family==='opposite'){
      const i=int(r,0,3),edge=segment(names,i),adj=family==='adjacent';
      answer=adj?[segment(names,(i+1)%4),segment(names,(i+3)%4)].join(','):segment(names,(i+2)%4);
      prompt=adj?wrap('按圖寫出與 '+edge+' 相鄰的兩條邊，用逗號分隔。','Name both sides adjacent to '+edge+' in the figure, separated by a comma.'):
        wrap('找出 '+edge+' 的對邊。','Name the side opposite '+edge+'.');
      grade=x=>segmentList(x)===segmentList(answer);
      hint=adj?wrap('從指定邊的兩個端點沿周界各走一步。','Follow the boundary one step from each endpoint of the given side.'):wrap('對邊之間沒有共用端點。','Opposite sides have no common endpoint.');
      solution=wrap(answer+'。'+hint[0],answer+'. '+hint[1]);
      settings.extra=(v,p)=>G.line(v,p[i],p[(i+1)%4],C.orange,4);
    }else if(family==='classify'){
      const k=first?'square':choose(r,['square','rect','rhomb','trap','para']);
      const cases={square:[pairShape(6,0,6),'四邊等長，四角皆直角','all four sides are equal and all four angles are right'],
        rect:[pairShape(6,0,4),'四角皆直角，相鄰兩邊長為 6、4','all four angles are right and adjacent sides measure 6 and 4'],
        rhomb:[paraShape([5,0],[3,4]),'四邊等長，其中一個角是銳角','all four sides are equal and one angle is acute'],
        trap:[pairShape(),'恰有一對對邊平行','exactly one pair of opposite sides is parallel'],
        para:[paraShape(),'兩對對邊平行，相鄰兩邊不等長，其中一個角是銳角','both opposite pairs are parallel, adjacent sides are unequal, and one angle is acute']};
      p=cases[k][0];const list=properties(p).names;answer=packText(list);
      prompt=wrap('已知'+cases[k][1]+'。寫出所有適用代號，用逗號分隔：Q 四邊形、T 梯形（只限一對平行邊）、P 平行四邊形、H 菱形、R 長方形、S 正方形。',
        'Given '+cases[k][2]+'. List every applicable code, separated by commas: Q quadrilateral, T trapezium (exactly one parallel pair), P parallelogram, H rhombus, R rectangle, S square.');
      grade=x=>familySet(x)===familySet(answer);
      hint=wrap('逐項檢查定義，一個圖形可以同時有數個名稱。','Check each definition separately. Several names can apply to one figure.');
      diagnose=x=>familySet(x).includes('T')&&k!=='trap'?wrap('本校梯形只有一對平行對邊；此圖有兩對。','A school trapezium has exactly one parallel pair. This figure has two.'):hint;
      solution=wrap(list.map(k=>special[k][0]).join('、')+'。代號 '+answer+'。',list.map(k=>special[k][1]).join(', ')+'. Codes '+answer+'.');
    }else if(family==='construct'||family==='near'){
      const base=first?6:int(r,4,10),top=base-.1,offset=first?1:int(r,1,3),height=int(r,3,6),parallel=a+b+','+c+d;
      p=[[0,0],[base,0],[offset+(family==='near'?top:base),height],[offset,height]];
      settings.given=false;
      if(family==='construct'){
        prompt=wrap('如圖，'+a+b+' 與 '+d+c+' 在兩條不同的平行線上，'+a+b+' = '+base+'。沿所在直線移動 '+c+'，保持頂點順序。輸入一個介乎 1 和 12（含端點）的 '+d+c+' 長度，使圖形恰有一對平行對邊，並寫出這對邊，以逗號分隔。',
          a+b+' and '+d+c+' lie on distinct parallel lines, with '+a+b+' = '+base+'. Slide '+c+' along its line while keeping the boundary order. Give a '+d+c+' length from 1 to 12 inclusive that produces exactly one parallel pair, then name that pair separated by a comma.');
        fields=[wrap(d+c+' 的構作長度','Constructed '+d+c+' length'),wrap('唯一的平行對邊','Sole parallel pair')];answer=[String(base-1),parallel];
        grade=x=>Array.isArray(x)&&x.length===2&&constructLength(x[0],base)&&segmentList(x[1],true)===segmentList(parallel);
        diagnose=x=>Array.isArray(x)&&numeric(x[0],base)?wrap('兩條平行對邊同長，第二對也會平行，成為平行四邊形。','Equal lengths on these parallel supports also make the second pair parallel, giving a parallelogram.'):hint;
        hint=wrap('比較上下兩邊的長度，再檢查另一對邊的方向。','Compare the two lengths on the parallel supports, then check the directions of the other pair.');
        solution=wrap('例如 '+d+c+' = '+(base-1)+'，只有 '+a+b+' ∥ '+c+d+'。', 'For example, '+d+c+' = '+(base-1)+' leaves only '+a+b+' ∥ '+c+d+'.');
      }else{
        const delta=first?.1:choose(r,[.1,.2,.3,.5]),len=G.round(base-delta,1);p[2]=[offset+len,height];
        prompt=wrap(a+b+' ∥ '+d+c+'，'+a+b+' = '+base+'，'+d+c+' = '+len+'。沿直線延長 '+d+c+' 多少可使另一對邊也平行？然後寫出新的平行對邊，用逗號分隔。',
          a+b+' ∥ '+d+c+', '+a+b+' = '+base+' and '+d+c+' = '+len+'. By how much must '+d+c+' be extended to make the other sides parallel? Name the newly parallel pair, separated by a comma.');
        fields=[wrap('延長量','Extension'),wrap('新增的平行對邊','New parallel pair')];answer=[String(delta),a+d+','+b+c];
        grade=x=>Array.isArray(x)&&numeric(x[0],delta)&&segmentList(x[1],true)===segmentList(answer[1]);
        hint=wrap('要使連接兩條平行線的兩邊也平行，上下兩邊的長度需要準確相同。','The two lengths on the parallel supports must match exactly for the other sides to be parallel.');
        solution=wrap(base+' − '+len+' = '+delta+'；'+a+d+' ∥ '+b+c+'。',base+' − '+len+' = '+delta+'; '+a+d+' ∥ '+b+c+'.');
      }
    }else if(family==='angles'||family==='reverse-angle'){
      const angle=first&&family==='angles'?67:int(r,43,82),reverse=family==='reverse-angle';
      p=paraShape([6,0],mul(G.direction(angle),4));settings.given=true;
      if(!reverse){
        prompt=wrap(names+' 是平行四邊形。∠'+a+' = '+angle+'°。求 ∠'+c+' 和 ∠'+b+'。',
          names+' is a parallelogram. ∠'+a+' = '+angle+'°. Find ∠'+c+' and ∠'+b+'.');
        fields=[['∠'+c,'∠'+c],['∠'+b,'∠'+b]];answer=[angle,180-angle];
      }else{
        const diff=180-2*angle;
        prompt=wrap(names+' 是平行四邊形。∠'+b+' 比 ∠'+a+' 大 '+diff+'°。求 ∠'+c+' 和 ∠'+d+'。',
          names+' is a parallelogram. ∠'+b+' exceeds ∠'+a+' by '+diff+'°. Find ∠'+c+' and ∠'+d+'.');
        fields=[['∠'+c,'∠'+c],['∠'+d,'∠'+d]];answer=[angle,180-angle];
      }
      hint=wrap('鄰角和是 180°，對角相等。','Adjacent angles total 180°, and opposite angles agree.');
      solution=wrap((reverse?'(180° − '+(180-2*angle)+'°) ÷ 2 = '+angle+'°。':'')+'∠'+c+' = '+angle+'°，另一角為 '+(180-angle)+'°。',
        (reverse?'(180° − '+(180-2*angle)+'°) ÷ 2 = '+angle+'°. ':'')+'∠'+c+' = '+angle+'°, and the other requested angle is '+(180-angle)+'°.');
      grade=x=>Array.isArray(x)&&answer.every((n,i)=>numeric(x[i],n,'angle'));
      diagnose=x=>Array.isArray(x)&&numeric(x[1],angle,'angle')?wrap('第二個所求角和第一個是鄰角，所以兩者互補。','The two requested angles are adjacent and supplementary.'):hint;
    }else if(family==='perimeter'){
      const ab=int(r,6,12),bc=int(r,2,5),per=2*(ab+bc);
      p=paraShape([ab,0],mul(G.direction(68),bc));settings.given=true;
      prompt=wrap(names+' 是平行四邊形。周界為 '+per+' cm，'+a+b+' = '+ab+' cm。求 '+a+d+' 的長度。',names+' is a parallelogram with perimeter '+per+' cm and '+a+b+' = '+ab+' cm. Find '+a+d+' in cm.');
      answer=bc;grade=x=>numeric(x,bc,'cm');hint=wrap('沿周界共有兩組相等的對邊。','Trace the boundary: there are two pairs of equal opposite sides.');
      solution=wrap(per+' ÷ 2 − '+ab+' = '+bc+' cm。',per+' ÷ 2 − '+ab+' = '+bc+' cm.');
    }else if(family==='linked'){
      const ab=int(r,3,7),be=int(r,3,8),ad=int(r,3,8),width=ab+be;
      p=paraShape([width,0],mul(G.direction(choose(r,[54,64,75,108])),ad));
      const transfer=(v,q)=>{
        const low=G.lerp(q[0],q[1],ab/width),high=G.lerp(q[3],q[2],ab/width);
        const bc=sub(high,low),normal=mul(bc,1/norm(bc));
        return G.line(v,low,high,C.blue,2.6)+G.label(v,sub(low,mul(normal,14/v.scale)),'B',C.ink,16)+G.label(v,add(high,mul(normal,14/v.scale)),'C',C.ink,16);
      };
      customFigure=figures(p,'AEFD',rot,{given:true,extra:transfer});
      prompt=wrap('ABCD 和 BEFC 均為平行四邊形，A、B、E 共線，D、C、F 共線。AE = '+width+' cm、DC = '+ab+' cm、EF = '+ad+' cm。求 BE 和 AD。',
        'ABCD and BEFC are parallelograms. A, B and E are collinear, as are D, C and F. AE = '+width+' cm, DC = '+ab+' cm and EF = '+ad+' cm. Find BE and AD in cm.');
      fields=[['BE (cm)','BE (cm)'],['AD (cm)','AD (cm)']];answer=[be,ad];
      grade=x=>Array.isArray(x)&&answer.every((n,i)=>numeric(x[i],n,'cm'));
      hint=wrap('先在左邊找出 AB，再從兩圖的公共邊 BC 連起兩對等長邊。','Find AB in the left figure, then use the shared side BC to connect two opposite-side equalities.');
      solution=wrap('AB = DC = '+ab+'，故 BE = '+width+' − '+ab+' = '+be+' cm；AD = BC = EF = '+ad+' cm。',
        'AB = DC = '+ab+', so BE = '+width+' − '+ab+' = '+be+' cm. AD = BC = EF = '+ad+' cm.');
    }else if(family==='halves'||family==='whole'){
      const h=first?7.5:int(r,7,22)/2,k=first?4:int(r,4,12)/2+.25,full=family==='whole',swing=choose(r,[52,62,78,97,106]);
      const end=mul(G.direction(-swing),k);p=[[-h,0],end,[h,0],mul(end,-1)];settings.given=true;settings.diags=['AC','BD'];
      prompt=full?wrap(names+' 是平行四邊形，對角線交於 O。'+a+c+' = '+2*h+' cm，'+b+d+' = '+2*k+' cm。求 O'+a+' 及 O'+d+'。',names+' is a parallelogram with diagonals meeting at O. '+a+c+' = '+2*h+' cm and '+b+d+' = '+2*k+' cm. Find O'+a+' and O'+d+' in cm.'):
        wrap(names+' 是平行四邊形，對角線交於 O。'+a+'O = '+h+' cm，'+b+'O = '+k+' cm。求 O'+c+' 及 '+b+d+'。',names+' is a parallelogram with diagonals meeting at O. '+a+'O = '+h+' cm and '+b+'O = '+k+' cm. Find O'+c+' and '+b+d+' in cm.');
      fields=full?[['O'+a+' (cm)','O'+a+' (cm)'],['O'+d+' (cm)','O'+d+' (cm)']]:[['O'+c+' (cm)','O'+c+' (cm)'],[b+d+' (cm)',b+d+' (cm)']];
      answer=[h,full?k:2*k];grade=x=>Array.isArray(x)&&answer.every((n,i)=>numeric(x[i],n,'cm'));
      hint=wrap('O 分別是兩條對角線的中點。先辨認每個線段在哪一條對角線上。','O is the midpoint of each diagonal. Identify which diagonal each segment lies on.');
      diagnose=x=>Array.isArray(x)&&!full&&numeric(x[1],2*h,'cm')?wrap('第二個答案沿另一條對角線，使用 '+b+'O，不是 '+a+'O。','For the second answer, follow the other diagonal and double '+b+'O.'):hint;
      solution=wrap(fields[0][0]+' = '+h+'，'+fields[1][0]+' = '+(full?k:2*k)+'。兩條對角線分別被平分。',fields[0][1]+' = '+h+' and '+fields[1][1]+' = '+(full?k:2*k)+'. Each diagonal is bisected separately.');
    }else{
      p=paraShape([int(r,4,7),0],[int(r,1,3),int(r,3,5)]);settings.given=true;
      prompt=wrap('只根據 '+a+b+' ∥ '+c+d+'、'+a+d+' ∥ '+b+c+'，證明 '+a+b+' = '+c+d+'。自行選一條對角線，輸入兩對由平行線得到的內錯角等式（每角用三個字母），再填公共邊、對應的三角形等式、全等理由及所求結論。',
        'Using only '+a+b+' ∥ '+c+d+' and '+a+d+' ∥ '+b+c+', prove '+a+b+' = '+c+d+'. Choose either diagonal. Enter two alternate-angle equalities justified by the given parallels (three letters per angle), then the common side, triangle correspondence, congruence reason and requested conclusion.');
      fields=[wrap('輔助對角線','Auxiliary diagonal'),wrap('內錯角等式 1','Alternate-angle equality 1'),wrap('內錯角等式 2','Alternate-angle equality 2'),wrap('公共邊','Common side'),wrap('對應三角形（以 = 或 ≅ 分隔）','Matching triangles (use = or ≅)'),wrap('全等理由','Congruence reason'),wrap('所求結論','Requested conclusion')];
      const sample=proofData('AC',names);
      answer=[sample.line,...sample.matches.map(p=>p.join('=')),sample.line,sample.tri.join('='),'ASA',sample.opp[0]];
      grade=x=>!certificates(x,names);diagnose=x=>proofHints[certificates(x,names)]||proofHints.conclusion;hint=proofHints.angle;
      solution=wrap('例如畫 '+sample.line+'。'+sample.matches.map(angleEq).join('，')+'（內錯角），'+sample.line+' 是公共邊。故 △'+sample.tri.join(' ≅ △')+'（ASA），所以 '+sample.opp[0]+'。',
        'For example, draw '+sample.line+'. '+sample.matches.map(angleEq).join(', ')+' by alternate angles, with '+sample.line+' common. Thus △'+sample.tri.join(' ≅ △')+' (ASA), giving '+sample.opp[0]+'.');
    }
    return {family,prompt,figure:customFigure||figures(p,names,rot,settings),fields,answer,hint,solution,grade,diagnose:diagnose||(()=>hint)};
  }
  function constructLength(raw,base){
    const clean=G.normalize(raw),m=/^([+]?(?:\d+(?:\.\d+)?|\.\d+))(?:\/(\d+))?$/.exec(clean);
    if(!m)return false;
    const [whole,decimal='']=m[1].replace(/^\+/,'').split('.');
    const numerator=BigInt((whole||'0')+decimal),denominator=10n**BigInt(decimal.length)*BigInt(m[2]||1);
    return denominator>0n&&numerator>=denominator&&numerator<=12n*denominator&&numerator!==BigInt(base)*denominator;
  }
  const sections={};
  for(const [id,path,title,lab] of [
    [1,'5.1-quadrilateral-basics',['四邊形的基本知識','Basic Knowledge of Quadrilaterals'],basics],
    [2,'5.2-parallelogram-properties',['平行四邊形的性質','Properties of Parallelograms'],parallelogram]]){
    const seen=[0,0,0];
    sections[id]={number:id,path,title,modules:[lab],generate:(r,l)=>makeQuestion(id,r,l),
      practice(r,l){const list=banks[id][l],index=seen[l]++;return makeQuestion(id,r,l,list[index%list.length],index<list.length);}};
  }
  Object.assign(root.S3QuadSections||={},sections);
  if(typeof module!=='undefined'&&module.exports)module.exports={sections,properties,valid,proofData,smallData,makeQuestion,banks,boardError,certificates,projection,constructionFeedback};
})(globalThis);
