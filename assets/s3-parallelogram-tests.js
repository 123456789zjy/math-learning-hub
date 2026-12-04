/* S3 5.3–5.4. Keep construction givens separate from facts measured in one figure. */
(function(root){
  'use strict';
  const G=root.S1Planar, M=root.MathRenderer, C=G.colors;
  const {add,sub,mul,dot,cross,norm,angle,bearing,direction,rotate,midpoint,clamp,near}=G;
  const W=420,H=300,V='ABCD',zero=[0,0],round=(x,n=2)=>Number(x.toFixed(n));
  const dist=(a,b)=>norm(sub(a,b)),unit=a=>mul(a,1/norm(a)),opposite=(i)=>[i,(i+2)%4];
  const side=(p,i)=>[p[i],p[(i+1)%4]], ang=(p,i)=>angle(sub(p[(i+3)%4],p[i]),sub(p[(i+1)%4],p[i]));
  const names=[['AB','CD'],['BC','DA']],seg=(n,i,j)=>n[i]+n[j];
  const cases={bisect:['對角線中點','Diagonal midpoints'],sides:['對邊長度','Opposite side lengths'],angles:['對角大小','Opposite angles'],
    mixed:['平行與等長的邊','Parallel and equal sides'],parallel:['兩對平行線','Two parallel pairs']};
  const tests={bisect:['兩條對角線互相平分','Both diagonals bisect each other'],sides:['兩對對邊相等','Both opposite side pairs are equal'],
    angles:['兩對對角相等','Both opposite angle pairs are equal'],mixed:['同一對對邊平行且相等','The same opposite sides are parallel and equal'],
    parallel:['兩對對邊平行','Both opposite side pairs are parallel']};
  const reasons={
    bisect:['由 AO = OC、BO = OD 及對頂角相等，△AOB ≅ △COD（SAS）。同理 △AOD ≅ △COB。兩組對應內錯角相等，兩對對邊分別平行。','AO = OC, BO = OD and equal vertical angles give △AOB ≅ △COD by SAS. Similarly △AOD ≅ △COB. The corresponding alternate angles give both pairs of parallels.'],
    sides:['畫 AC。兩對對邊分別相等，加上公用邊 AC，△ABC ≅ △CDA（SSS）。兩組內錯角相等，故兩對對邊平行。','Draw AC. Both opposite side equalities and common side AC give △ABC ≅ △CDA by SSS. Equal alternate angles give both pairs of parallels.'],
    angles:['四個內角之和為 360°。兩對對角分別相等，所以每兩個鄰角之和為 180°。由同旁內角互補，兩對對邊平行。','The four angles sum to 360°. Both opposite pairs agree, so each adjacent pair sums to 180°. Supplementary co-interior angles establish both pairs of parallels.'],
    mixed:['畫連接兩邊端點的對角線。已知平行邊給出一對相等內錯角，已知等邊及公用對角線給出 SAS。對應角相等，故另一對邊也平行。','Join opposite endpoints by a diagonal. The given parallels give equal alternate angles. The equal sides and common diagonal give SAS. Corresponding angles then give the other parallel pair.'],
    parallel:['兩對對邊分別平行，故按定義是平行四邊形。','Both opposite pairs are parallel, which is the definition of a parallelogram.']};
  const note=(u,z,e)=>'<p class="lab-caption">'+M.escape(u.t(z,e))+'</p>';
  const result=(u,key,z,e)=>'<p data-lab-result data-quad-test="'+key+'">'+M.escape(u.t(z,e))+'</p>';
  const buttons=(...args)=>G.actions(args.join(''));
  const show=(u,id,z,e)=>u.reveal(id,[z,e],['收起'+z,'Hide '+e.toLowerCase()]);
  function fit(p){
    const xs=p.map(a=>a[0]),ys=p.map(a=>a[1]);
    const xmin=Math.min(...xs),ymin=Math.min(...ys),dx=Math.max(...xs)-xmin,dy=Math.max(...ys)-ymin;
    const scale=Math.min(43,(W-108)/Math.max(dx,2),(H-98)/Math.max(dy,2));
    return [W/2-(xmin+dx/2)*scale,H/2+(ymin+dy/2)*scale,scale];
  }
  function parallelTick(v,a,b,count=1){
    const t=unit(sub(b,a)),n=[-t[1],t[0]],mid=G.lerp(a,b,.38);
    return Array.from({length:count},(_,i)=>{
      const tip=add(mid,mul(t,(i-.5*(count-1))*7/v.scale)),base=sub(tip,mul(t,6/v.scale));
      return G.line(v,add(base,mul(n,4/v.scale)),tip,C.blue,2)+G.line(v,sub(base,mul(n,4/v.scale)),tip,C.blue,2);
    }).join('');
  }
  const parallelMarks=(view,p,i)=>{const [a,b]=side(p,i),[c,d]=side(p,i+2);return parallelTick(view,a,b,i+1)+parallelTick(view,d,c,i+1);};
  const equalMarks=(view,p,i)=>opposite(i).map(j=>G.tick(view,...side(p,j),i+1,C.orange)).join('');
  function arcBetween(view,p,a,b,r,color){
    const da=sub(a,p),db=sub(b,p);
    return G.arc(view,p,bearing(cross(da,db)>=0?da:db),angle(da,db),r/view.scale,color,2);
  }
  const angleMarks=(v,p,i)=>opposite(i).map(j=>Array.from({length:i+1},(_,k)=>arcBetween(v,p[j],p[(j+3)%4],p[(j+1)%4],14+k*4,C.purple)).join('')).join('');
  function vertices(view,p,u,handles,names=V){
    const center=mul(p.reduce(add),.25);
    return p.map((a,i)=>{
      const d=unit(sub(a,center)),letter=names[i];
      const knob=handles.includes(letter)?G.mark(view,a,letter,C.teal,u.t('拖動或用方向鍵移動 ','Drag or use arrow keys to move ')+letter,6).replace(/data-step="[^"]+"/,'data-step="7"'):G.point(view,a,C.ink,3);
      return knob+G.label(view,a,letter,C.ink,19,[16*d[0],-16*d[1]]);
    }).join('');
  }
  const diagonal=(v,p,i)=>G.line(v,p[i],p[i+2],i?C.purple:C.blue,2,'6 4');
  function factsPoints(s){
    const a=s.dial;
    if(s.kind==='bisect')return [[-4,0],[-1,-2],[4,0],[a,2*a]];
    if(s.kind==='angles')return [[-3,0],[0,-2],[3,0],[0,2*a]];
    if(s.kind==='sides')return [[0,0],[5,0],add([1,3],mul(direction(a),5)),[1,3]];
    const mixed=s.kind==='mixed', width=mixed?(s.parallelPair===s.equalPair?8:8-2*a):a;
    const offset=mixed?a:1.5,p=[[0,0],[8,0],[offset+width,3],[offset,3]];
    return mixed&&s.parallelPair===1?[p[3],p[0],p[1],p[2]]:p;
  }
  const initialDial={bisect:2,angles:1.6,sides:13,parallel:5,mixed:2};
  const pairedDial={bisect:1,angles:1,sides:0,parallel:8};
  function factsState(kind='bisect'){
    const s={kind,dial:initialDial[kind],locked:false,parallelPair:0,equalPair:1,test:''};
    return frameFacts(s);
  }
  const sufficient=s=>s.kind==='mixed'?s.equalPair===s.parallelPair:s.locked;
  const dialBounds={bisect:[.32,2.35,.01],angles:[.45,2.1,.01],sides:[-18,20,1],parallel:[3,10,.1],mixed:[.4,3.15,.05]};
  function frameFacts(s){
    const [min,max]=dialBounds[s.kind];
    return {...s,frame:fit([min,s.dial,max].flatMap(dial=>factsPoints({...s,dial})))};
  }
  function setDial(s,n){
    if((s.locked&&s.kind!=='mixed')||!Number.isFinite(n))return s;
    const [lo,hi,step]=dialBounds[s.kind],value=round(clamp(Math.round(n/step)*step,lo,hi));
    return near(s.dial,value)?s:{...s,dial:value};
  }
  function factsAct(s,k,v){
    if(k==='case'&&Object.hasOwn(cases,v))return factsState(v);
    if(k==='dial')return setDial(s,Number(v));
    if(k==='lock'&&s.kind!=='mixed')return {...s,locked:!s.locked,dial:s.locked?s.dial:pairedDial[s.kind]};
    if(k==='test'&&(v===''||Object.hasOwn(tests,v)))return {...s,test:v};
    if(s.kind==='mixed'&&['parallelPair','equalPair'].includes(k)&&[0,1].includes(Number(v))){
      const next={...s,[k]:Number(v)};return frameFacts(next);
    }
    return s;
  }
  function factsHandle(s){return s.kind==='sides'||s.kind==='parallel'?'C':s.kind==='mixed'&&s.parallelPair===1?'A':'D';}
  function factsMove(s,k,pt){
    if(k!==factsHandle(s))return s;
    const q=G.frame(...s.frame).world(pt);
    if(s.kind==='bisect')return setDial(s,dot(q,[1,2])/5);
    if(s.kind==='angles')return setDial(s,q[1]/2);
    if(s.kind==='sides')return setDial(s,Math.atan2(q[1]-3,q[0]-1)*180/Math.PI);
    return setDial(s,s.kind==='mixed'?q[0]:q[0]-1.5);
  }
  function choice(u,key,label,value,options){
    // WebKit includes long native options in its scrollable overflow even when the select fits its column.
    return u.select(key,label,value,options).replace('<label>','<label style="display:flex;width:100%;overflow:clip;padding:.2rem">')
      .replace('<select ','<select style="width:100%" ');
  }
  const fixedText={bisect:'AO = OC',sides:'AB = CD',angles:'∠A = ∠C',parallel:'AB ∥ CD'};
  const secondText={bisect:'BO = OD',sides:'BC = DA',angles:'∠B = ∠D',parallel:'BC ∥ DA'};
  function givenMarks(s,v,p){
    if(s.kind==='bisect'){
      let out=diagonal(v,p,0)+diagonal(v,p,1)+G.tick(v,p[0],zero,1,C.orange)+G.tick(v,zero,p[2],1,C.orange);
      if(s.locked)out+=G.tick(v,p[1],zero,2,C.purple)+G.tick(v,zero,p[3],2,C.purple);
      return out+G.point(v,zero,C.ink,3)+G.label(v,zero,'O',C.ink,16,[-11,-13]);
    }
    if(s.kind==='mixed')return parallelMarks(v,p,s.parallelPair)+equalMarks(v,p,s.equalPair);
    const marker={sides:equalMarks,angles:angleMarks,parallel:parallelMarks}[s.kind];
    return marker(v,p,0)+(s.locked?marker(v,p,1):'');
  }
  function measured(s,p){
    if(s.kind==='bisect')return ['AO','OC','BO','OD'].map((k,j)=>k+' ≈ '+round(norm(p[[0,2,1,3][j]]))).join(' · ');
    if(s.kind==='angles')return p.map((_,i)=>'∠'+V[i]+' ≈ '+round(ang(p,i),1)+'°').join(' · ');
    return p.map((_,i)=>V[i]+V[(i+1)%4]+' ≈ '+round(dist(...side(p,i)))).join(' · ');
  }
  function factsRender(s,u){
    const v=G.frame(...s.frame),p=factsPoints(s),ok=sufficient(s),mixed=s.kind==='mixed';
    const marks=givenMarks(s,v,p);
    let derived=u.visible('parallels')&&ok?parallelMarks(v,p,0)+parallelMarks(v,p,1):'';
    if(ok&&u.visible('test')&&s.test===s.kind&&['mixed','sides'].includes(s.kind))derived+=diagonal(v,p,0);
    const board=u.svg(G.poly(v,p,C.ink,C.teal,.08)+derived+marks+vertices(v,p,u,s.locked?[]:[factsHandle(s)]),['研究充分條件','Investigate sufficient conditions'],W,H,'group')+
      u.math(mixed?names[s.parallelPair].join(' ∥ ')+'　'+names[s.equalPair].join(' = '):fixedText[s.kind]+(s.locked?'　'+secondText[s.kind]:''))+
      note(u,'保持圖上標明的已知條件，能否拖出一個反例？','Keep every marked given. Can you drag a point to make a counterexample?');
    let panel=choice(u,'case',['已知條件','Given conditions'],s.kind,Object.entries(cases));
    if(mixed){
      panel+=choice(u,'parallelPair',['指定平行的對邊','Given parallel pair'],s.parallelPair,names.map((n,i)=>[i,[n.join(' ∥ '),n.join(' ∥ ')]]))+
        choice(u,'equalPair',['指定等長的對邊','Given equal pair'],s.equalPair,names.map((n,i)=>[i,[n.join(' = '),n.join(' = ')]]));
    }else panel+=buttons(u.button('lock',[(s.locked?'解除 ':'加入 ')+secondText[s.kind],(s.locked?'Release ':'Impose ')+secondText[s.kind]],undefined,s.locked));
    if(!s.locked){
      const labels={bisect:['OD 與 OB 的比','Ratio OD / OB'],angles:['OD 與 OB 的比','Ratio OD / OB'],sides:['DC 的方向（°）','Direction of DC (°)'],parallel:['CD 長度','Length CD'],mixed:['上底端點的橫位移','Horizontal offset of upper endpoint']};
      panel+=u.range('dial',labels[s.kind],s.dial,...dialBounds[s.kind]);
    }
    panel+=choice(u,'test',['選擇判定準則','Choose a criterion'],s.test,[['',['請選擇','Choose a criterion']],...Object.entries(tests)]);
    let feedback='';
    if(u.visible('test')){
      const response=!s.test?['先選一項準則，再核對圖上標示的已知條件。','Choose a criterion and compare it with the marked givens.']:
        s.test!==s.kind?['圖上沒有直接標明這項準則所需的全部條件。找出與已知標記相符的準則。','The marked givens do not directly supply this criterion. Look for a criterion matching the given marks.']:
        !ok?(mixed?['平行及等長標在不同對邊。這項準則必須用同一對邊。','The equality and parallelism mark different pairs. This criterion requires the same pair.']:
          ['這項準則還欠 '+secondText[s.kind]+'。','This criterion also needs '+secondText[s.kind]+'.']):reasons[s.kind];
      feedback+=result(u,'test',...(s.test?[tests[s.test][0]+'。'+response[0],tests[s.test][1]+'. '+response[1]]:response));
    }
    if(u.visible('measure'))feedback+=result(u,'measure','當前圖形的量度：'+measured(s,p),'Measurements in this drawing: '+measured(s,p));
    if(u.visible('conclusion'))feedback+=result(u,'conclusion',...(ok?['已知條件足以證明這是平行四邊形。','The givens force a parallelogram.']:
      ['已知條件不足。即使圖形剛好是平行四邊形，也需要證明另一項條件。','Insufficient givens. Even if this drawing happens to be a parallelogram, another relation needs proof.']));
    if(u.visible('parallels')&&!ok)feedback+=result(u,'parallels','已知條件未能推出兩對平行對邊。','The givens do not establish both parallel pairs.');
    return G.workspace(board,panel)+buttons(show(u,'test','核對所選準則','Check chosen criterion'),show(u,'measure','量度此圖','Measure this figure'),
      show(u,'conclusion','顯示可證結論','Show supported conclusion'),show(u,'parallels','標示可證平行線','Mark proven parallels'))+feedback;
  }
  const criteriaModule={title:['判別充分條件','Test sufficient conditions'],fragment:'criteria',initial:factsState,act:factsAct,move:factsMove,render:factsRender};
  function familyPoints(s){
    const u=mul(direction(s.tilt),s.ab),v=mul(direction(s.tilt+s.theta),s.ad);
    return [zero,u,add(u,v),v];
  }
  function reframe(s){return {...s,frame:fit(familyPoints(s))};}
  const initialFamily=()=>reframe({ab:6,ad:4.5,tilt:12,theta:62,equal:false,right:false});
  function familyAct(s,k,v){
    if(k==='equal')return reframe({...s,equal:!s.equal,ad:s.equal?s.ad:s.ab});
    if(k==='right')return reframe({...s,right:!s.right,theta:s.right?s.theta:90});
    const n=Number(v);
    if(!Number.isFinite(n))return s;
    if(k==='rotate')return reframe({...s,tilt:G.turn(s.tilt+n)});
    if(k==='theta'&&!s.right&&n>=30&&n<=150)return reframe({...s,theta:n});
    if(['ab','ad'].includes(k)&&n>=2&&n<=8)return reframe(s.equal?{...s,ab:n,ad:n}:{...s,[k]:n});
    return s;
  }
  function familyMove(s,k,pt){
    if(!['B','D'].includes(k))return s;
    const v=G.frame(...s.frame),q=v.world(pt),l=norm(q);
    if(l<.25)return s;
    const b=k==='B',oldD=s.tilt+s.theta,az=bearing(q),len=round(clamp(l,2,8),2);
    let tilt=s.tilt,theta=s.theta,ab=s.ab,ad=s.ad;
    if(b){
      ab=len;if(s.equal)ad=len;
      theta=s.right?90:clamp(G.turn(oldD-az)>270?30:G.turn(oldD-az),30,150);
      tilt=s.right?az:G.turn(oldD-theta);
    }else if(s.right&&s.equal){ab=ad=len;tilt=G.turn(az-90);}
    else if(s.right){ad=round(clamp(dot(q,direction(tilt+90)),2,8),2);}
    else{
      const turn=G.turn(az-tilt);
      theta=clamp(turn>270?30:turn,30,150);
      if(!s.equal)ad=len;
    }
    const next={...s,ab,ad,tilt,theta};
    if(!familyPoints(next).every(a=>{const [x,y]=v.point(a);return x>=22&&x<=W-22&&y>=22&&y<=H-22;}))return s;
    return next;
  }
  function familyProperties(p){
    const ac=sub(p[2],p[0]),bd=sub(p[3],p[1]),o=midpoint(p[0],p[2]);
    const between=angle(ac,bd),a1=angle(p[1],ac),a2=angle(ac,p[3]);
    return {o,ac:norm(ac),bd:norm(bd),between,a1,a2,equalDiag:near(norm(ac),norm(bd)),perp:near(between,90),bisects:near(a1,a2)};
  }
  const diagProof={
    length:['每條對角線都是以相同兩條鄰邊為直角邊的直角三角形斜邊。由畢氏定理，兩條斜邊相等。','Each diagonal is the hypotenuse of a right triangle with the same two leg lengths. Pythagoras gives equal diagonals.'],
    perpendicular:['AO = OC 是平行四邊形的性質。AB = BC，BO 為公用邊，故 △AOB ≅ △COB（SSS）。O 處兩個相等的鄰角合為 180°，各為 90°。','The parallelogram gives AO = OC. AB = BC and common BO give △AOB ≅ △COB by SSS. The equal adjacent angles at O sum to 180°, so each is 90°.'],
    bisector:['菱形的四邊相等，AC 為公用邊，故 △BAC ≅ △DAC（SSS）。對應角 ∠BAC = ∠CAD。','All four rhombus sides are equal. With common AC, △BAC ≅ △DAC by SSS, so ∠BAC = ∠CAD.']};
  function relationText(forced,observed){
    return forced?['對所有符合鎖定條件的圖形均成立。','Forced by the active constraints.']:
      observed?['這次作圖剛好成立。現有鎖定條件未能保證此性質。','This drawing happens to satisfy it. The active constraints allow other outcomes.']:
      ['當前圖形不符合此性質。','This drawing does not satisfy that relation.'];
  }
  function relation(u,k,fact,forced,observed){
    const status=relationText(forced,observed),proof=forced?diagProof[k]:['',''];
    return result(u,k,fact+'　'+status[0]+proof[0],fact+'　'+status[1]+' '+proof[1]);
  }
  function familyRender(s,u){
    const p=familyPoints(s),view=G.frame(...s.frame),q=familyProperties(p);
    const lengths=u.visible('length'),perp=u.visible('perpendicular'),bis=u.visible('bisector');
    let body=G.poly(view,p,C.ink,C.teal,.07)+parallelMarks(view,p,0)+parallelMarks(view,p,1);
    if(s.equal)body+=G.tick(view,p[0],p[1],1,C.orange)+G.tick(view,p[0],p[3],1,C.orange);
    if(s.right)body+=G.right(view,p[0],s.tilt,13/view.scale,C.purple);
    if(lengths||perp||bis)body+=diagonal(view,p,0);
    if(lengths||perp)body+=diagonal(view,p,1)+G.point(view,q.o,C.ink,3)+G.label(view,q.o,'O',C.ink,15,[0,-13]);
    if(lengths&&q.equalDiag){
      [0,1].forEach(i=>{const a=p[i],b=p[i+2];body+=G.tick(view,G.lerp(a,b,.12),G.lerp(a,b,.39),2,C.blue);});
    }
    if(perp){
      body+=q.perp?G.right(view,q.o,bearing(sub(p[2],q.o)),12/view.scale,C.purple):arcBetween(view,q.o,p[2],p[3],12,C.purple);
    }
    if(bis){
      body+=arcBetween(view,p[0],p[1],p[2],16,C.orange)+arcBetween(view,p[0],p[2],p[3],q.bisects?16:23,C.purple);
    }
    body+=vertices(view,p,u,['B','D']);
    const board=u.svg(body,['拖動鄰邊端點的平行四邊形','Parallelogram with draggable adjacent endpoints'],W,H,'group')+
      note(u,'已知 ABCD 是平行四邊形。拖動 B 或 D。甚麼條件使對角線等長？甚麼條件使它們垂直？','ABCD is a parallelogram. Drag B or D. Which condition forces equal diagonals? Which forces perpendicular diagonals?');
    const panel=buttons(u.button('equal',['鎖定 AB = AD','Lock AB = AD'],undefined,s.equal),
      u.button('right',['鎖定 ∠BAD = 90°','Lock ∠BAD = 90°'],undefined,s.right))+
      u.range('ab',['邊長 AB','Side length AB'],s.ab,2,8,.1)+
      (!s.equal?u.range('ad',['邊長 AD','Side length AD'],s.ad,2,8,.1):'')+
      (!s.right?u.range('theta',['夾角 ∠BAD（°）','Included angle ∠BAD (°)'],round(s.theta,1),30,150,.1):'')+
      buttons(u.button('rotate',['順時針 15°','Rotate 15° clockwise'],-15),u.button('rotate',['逆時針 15°','Rotate 15° anticlockwise'],15));
    let out='';
    if(lengths)out+=relation(u,'length','AC ≈ '+round(q.ac)+' · BD ≈ '+round(q.bd),s.right,q.equalDiag);
    if(perp)out+=relation(u,'perpendicular','∠COD ≈ '+round(q.between,1)+'°',s.equal,q.perp);
    if(bis)out+=relation(u,'bisector','∠BAC ≈ '+round(q.a1,1)+'° · ∠CAD ≈ '+round(q.a2,1)+'°',s.equal,q.bisects);
    if(u.visible('family')){
      const labels=(equal,right)=>[['平行四邊形','parallelogram'],...(equal?[['菱形','rhombus']]:[]),...(right?[['長方形','rectangle']]:[]),...(equal&&right?[['正方形','square']]:[])];
      const here=labels(q.perp,q.equalDiag),forced=labels(s.equal,s.right);
      out+=result(u,'family','當前圖形：'+here.map(n=>n[0]).join('、')+'。鎖定條件保證：'+forced.map(n=>n[0]).join('、')+'。',
        'This drawing: '+here.map(n=>n[1]).join(', ')+'. Guaranteed by the constraints: '+forced.map(n=>n[1]).join(', ')+'.');
    }
    return G.workspace(board,panel)+buttons(show(u,'length','比較對角線長度','Compare diagonal lengths'),show(u,'perpendicular','核對對角線夾角','Check diagonal angle'),
      show(u,'bisector','核對頂角平分','Check vertex angle bisection'),show(u,'family','顯示圖形分類','Show family membership'))+out;
  }
  const familyModule={title:['改變定義條件','Change the defining conditions'],fragment:'diagonal-tests',initial:initialFamily,act:familyAct,move:familyMove,render:familyRender};
  const N=root.SchoolNumbers;
  const bi=(z,e)=>[z,e];
  const pick=(r,a)=>a[G.integer(r,0,a.length-1)];
  const fold=s=>String(s??'').normalize('NFKC').toUpperCase().replace(/\s/g,'').replaceAll('//','∥').replaceAll('||','∥').replaceAll('∠','');
  function sameRelation(raw,target){
    const parse=s=>{
      const m=/^([A-Z]{1,3})(=|∥)([A-Z]{1,3})$/.exec(fold(s));
      if(!m)return '';
      const canonical=a=>a.length===3?[a,[...a].reverse().join('')].sort()[0]:[...a].sort().join('');
      return [canonical(m[1]),canonical(m[3])].sort().join(m[2]);
    };
    return parse(target)!==''&&parse(raw)===parse(target);
  }
  const decimal=(raw,unit='')=>N.parse(String(raw??'').normalize('NFKC').trim().replace(unit==='deg'?/°$/:unit==='area'?/\s*(?:cm\^?2|cm²|平方厘米)$/i:unit==='len'?/\s*(?:cm|厘米)$/i:/$^/,'').trim());
  const numeric=(raw,n,unit)=>N.same(decimal(raw,unit),N.parse(String(n)));
  const exactRoot=(raw,squared)=>N.matchesPositiveRoot(String(raw??'').trim().replace(/\s*(cm|厘米)$/i,''),squared);
  const criterionFamilies=[['midpoint','opposite-sides'],['angles','angles-inverse'],['construct','bisect-counterexample']];
  const familyQuestions=[['half-angle','half-diagonal'],['rhombus','trapezium'],['square','rhombus-inverse']];
  function diagram(p,n,extra=()=>'',tilt=0){
    const rotated=p.map(a=>rotate(a,tilt)),v=G.frame(...fit(rotated));
    return u=>u.svg(G.poly(v,rotated,C.ink,C.teal,.05)+extra(v,rotated)+vertices(v,rotated,u,[],n),['題目所給的四邊形','Quadrilateral in the question'],W,H);
  }
  const bothDiags=(v,p)=>diagonal(v,p,0)+diagonal(v,p,1);
  function generateCriteria(r,level,kind=pick(r,criterionFamilies[level]),first=false){
    const n=first?V:pick(r,['ABCD','PQRS','EFGH','JKLM']),[a,b,c,d]=n,o='O',turn=first?0:pick(r,[-14,0,18,30]);
    const firstPair=a+b+' = '+c+d,secondPair=a+d+' = '+b+c,parallel=a+b+' ∥ '+c+d;
    const baseHint=bi('找出已給的一對，然後核對準則所需的另一對。','Identify the given pair, then identify the other pair required by the criterion.');
    let prompt,answer,grade,fields,solution,figure,hint=baseHint,diagnose;
    if(kind==='midpoint'||kind==='opposite-sides'){
      const mids=kind==='midpoint';
      const given=mids?a+o+' = '+o+c:firstPair;answer=mids?b+o+' = '+o+d:secondPair;
      prompt=bi('已知 '+n+' 依順序命名，'+given+'。要用'+(mids?'對角線互相平分':'兩對對邊相等')+'證明它是平行四邊形，還需哪一對線段相等？寫出等式。',
        n+' is named in boundary order and '+given+'. To prove it is a parallelogram using '+(mids?'mutual diagonal bisection':'both pairs of equal opposite sides')+', which further equality is needed? Write a segment equation.');
      const s=factsState(mids?'bisect':'sides');
      figure=diagram(factsPoints(s),n,(v,p)=>mids?bothDiags(v,p)+G.tick(v,p[0],zero,1)+G.tick(v,zero,p[2],1)+G.label(v,zero,'O',C.ink,16,[-11,-11]):equalMarks(v,p,0),turn);
      grade=raw=>sameRelation(raw,answer);solution=bi('還須 '+answer+'。兩項已知合起來才符合準則。','Also require '+answer+'. Together the two givens complete the criterion.');
      diagnose=raw=>sameRelation(raw,given)?bi('你寫的是題目已給的條件。比較另一對線段。','That is the given equality. Inspect the other pair.'):hint;
    }else if(kind==='angles'||kind==='angles-inverse'){
      const x=first?72:pick(r,[56,64,72,78,84,102]),y=180-x;
      const inverse=kind==='angles-inverse',delta=!inverse&&!first&&r()<.5?pick(r,[6,8,12]):0;
      const angles=[x,y+delta,x,y-delta],given=inverse?'∠'+a+' = ∠'+c+' = '+x+'°, ∠'+b+' = '+y+'°':
        [...n].map((v,i)=>'∠'+v+' = '+angles[i]+'°').join(', ');
      // Reflect A and C across BD; the distances to B and D set their exact vertex angles.
      const p=[[-1,0],[0,-1/Math.tan(G.radians(angles[1]/2))],[1,0],[0,1/Math.tan(G.radians(angles[3]/2))]];
      figure=diagram(p,n,()=>'',turn);
      const eqA='∠'+a+' = ∠'+c,eqB='∠'+b+(delta?' ≠ ':' = ')+'∠'+d;
      if(inverse){
        fields=[bi('角 '+d+'（°）','Angle '+d+' (°)'),bi('與 ∠'+a+' 相等的對角（字母）','Opposite angle equal to ∠'+a+' (one letter)'),bi('與 ∠'+b+' 相等的對角（字母）','Opposite angle equal to ∠'+b+' (one letter)')];
        prompt=bi('四邊形 '+n+' 的內角資料：'+given+'。求第四角，並指出可以證明它是平行四邊形的兩對相等對角。','The interior-angle data for '+n+' are '+given+'. Find the fourth angle and identify the two opposite-angle equalities proving a parallelogram.');
        answer=[y,c,d];grade=raw=>Array.isArray(raw)&&raw.length===3&&numeric(raw[0],y,'deg')&&fold(raw[1])===c&&fold(raw[2])===d;
        solution=bi('四角和為 360°，故 ∠'+d+' = '+y+'°。'+eqA+'，'+eqB+'，兩對對角相等。','The four angles sum to 360°, so ∠'+d+' = '+y+'°. '+eqA+' and '+eqB+' give both opposite-angle equalities.');
        diagnose=raw=>Array.isArray(raw)&&!numeric(raw[0],y,'deg')?bi('用 360° 扣除三個已知內角。','Subtract the three given angles from 360°.'):baseHint;
      }else{
        fields=[bi('足以證明？（是／否）','Sufficient? (Yes / No)'),bi('與 ∠'+a+' 相等的對角（字母或無）','Equal opposite angle to ∠'+a+' (letter or none)'),bi('與 ∠'+b+' 相等的對角（字母或無）','Equal opposite angle to ∠'+b+' (letter or none)')];
        prompt=bi('四邊形 '+n+' 的四角為 '+given+'。這些數據是否足以證明它是平行四邊形？分別核對兩對對角作為理據，若不等則填「無」。','Quadrilateral '+n+' has '+given+'. Do these data prove a parallelogram? Check both opposite pairs to justify your decision, entering “none” for a pair with unequal angles.');
        const verdict=raw=>(delta?['NO','N','否','不足','不']:['YES','Y','是','足夠','足以']).includes(fold(raw));
        const last=raw=>delta?['NONE','無','沒有','N/A','—','-'].includes(fold(raw)):fold(raw)===d;
        answer=[delta?'No':'Yes',c,delta?'none':d];grade=raw=>Array.isArray(raw)&&raw.length===3&&verdict(raw[0])&&fold(raw[1])===c&&last(raw[2]);
        solution=bi(eqA+'，'+eqB+'。'+(delta?'只有一對對角相等，這四角不符合平行四邊形的性質。':'兩對對角相等，故是平行四邊形。'),eqA+' and '+eqB+'. '+(delta?'Only one opposite pair agrees. The unequal opposite angles rule out a parallelogram.':'Both opposite pairs agree, proving a parallelogram.'));
        diagnose=()=>bi('沿周界隔一個頂點才是對角。分別比較 '+a+' 與 '+c+'，以及 '+b+' 與 '+d+'。','Compare nonadjacent vertices: '+a+' with '+c+', and '+b+' with '+d+'. Check both pairs.');
      }
    }else if(kind==='construct'){
      const w=first?8:pick(r,[6,8,10,12,14]),h=first?3:pick(r,[2,3,4,5]);
      fields=[bi(d+' 的 x 坐標','x-coordinate of '+d),bi(c+' 的 x 坐標','x-coordinate of '+c),bi('一項額外關係（寫出等式或平行式）','One additional relation (equality or parallelism)')];
      prompt=bi('依次構作 '+n+'：'+a+'(0,0)、'+b+'('+w+',0)、'+c+'(x,'+h+')、'+d+'(y,'+h+')。已知 '+parallel+'、'+secondPair+'。選擇兩個整數使它是凸四邊形但不是平行四邊形。另寫一項可使原有已知足以保證平行四邊形的條件。O 為對角線交點。',
        'Construct '+n+' in order with '+a+'(0,0), '+b+'('+w+',0), '+c+'(x,'+h+'), '+d+'(y,'+h+'). It must have '+parallel+' and '+secondPair+'. Give two integer coordinates making a convex counterexample to the parallelogram claim. Separately give one extra condition that would force a parallelogram from the original givens. O denotes the diagonal intersection.');
      figure=u=>{
        const v=G.frame(...fit([[0,0],[w,0],[w,h],[0,h]])),left=[0,0],right=[w,0];
        const guide=G.line(v,[-.4,h],[w+.4,h],C.purple,2,'6 4')+G.label(v,[w/2,h],'y = '+h,C.purple,16,[0,-15]);
        return u.svg(G.line(v,left,right,C.ink,2.6)+guide+G.point(v,left)+G.point(v,right)+G.label(v,left,a,C.ink,18,[0,15])+
          G.label(v,right,b,C.ink,18,[0,15]),['下底和待放置兩頂點的直線','Lower base and line for the two new vertices'],W,H);
      };
      const accepts=raw=>{
        const equalities=[firstPair,a+d+' ∥ '+b+c,a+'O=O'+c,b+'O=O'+d,d+a+b+'='+b+c+d,a+b+c+'='+a+d+c];
        if(String(raw).includes('∠'))equalities.push(a+'='+c,b+'='+d);
        if(equalities.some(eq=>sameRelation(raw,eq)))return true;
        const right=fold(raw).replace(/°/g,'').split('=');
        if(right.length===2&&right.includes('90')){
          const at=right.find(t=>t!=='90');
          return [...n].some((v,i)=>at===v||[n[(i+3)%4]+v+n[(i+1)%4],n[(i+1)%4]+v+n[(i+3)%4]].includes(at));
        }
        const [s1,s2,...rest]=fold(raw).split('⊥');
        if(!s2||rest.length)return false;
        return [...n].some((v,i)=>sameRelation(s1+'='+s2,n[(i+3)%4]+v+'='+v+n[(i+1)%4]));
      };
      const witness=raw=>{
        if(!Array.isArray(raw)||raw.length!==3)return false;
        const y=decimal(raw[0]),x=decimal(raw[1]);return y&&x&&y[1]===1n&&x[1]===1n&&x[0]>y[0]&&x[0]+y[0]===BigInt(w)&&x[0]-y[0]!==BigInt(w);
      };
      answer=[1,w-1,firstPair];grade=raw=>Boolean(witness(raw)&&accepts(raw[2]));
      hint=bi('令上底的兩端與下底的相應端點有相同大小、相反方向的水平位移，使兩腰相等。','Give the upper endpoints equal and opposite horizontal offsets from the lower endpoints to obtain equal legs.');
      diagnose=raw=>witness(raw)?bi('你的反例成立。額外條件可把等長與平行放在同一對邊上。','Your counterexample works. For the extra condition put equality and parallelism on the same pair.'):hint;
      solution=bi('例如 '+d+'(1,'+h+')、'+c+'('+(w-1)+','+h+')，兩腰等長，上下底不等。另加 '+firstPair+'，便有同一對對邊平行且相等。','For example, '+d+'(1,'+h+') and '+c+'('+(w-1)+','+h+') give equal legs and unequal bases. Adding '+firstPair+' makes one and the same pair parallel and equal.');
    }else{
      const k=first?4:pick(r,[2,3,4,5,6]);const h=first?3:pick(r,[2,3,4,5]);
      prompt=bi('四邊形 '+n+' 的對角線交於 O。'+a+'O = O'+c+' = '+k+'，'+b+'O = '+h+'。選一個正整數作 O'+d+'，使圖形反駁「一條對角線被平分便足夠」。再寫出可修正此判別的另一條線段等式。',
        'The diagonals of '+n+' meet at O. '+a+'O = O'+c+' = '+k+' and '+b+'O = '+h+'. Construct a counterexample to the one-midpoint claim by choosing a positive integer for O'+d+'. Then give the other segment equality that would repair the criterion.');
      fields=[bi('反例中的 O'+d,'Counterexample O'+d),bi('修正所需的額外等式','Additional equality for the corrected test')];
      const eq=b+'O=O'+d;answer=[h+1,eq];
      const witness=raw=>{const v=decimal(raw);return v&&v[1]===1n&&v[0]>0n&&v[0]!==BigInt(h);};
      grade=raw=>Array.isArray(raw)&&raw.length===2&&Boolean(witness(raw[0]))&&sameRelation(raw[1],eq);
      solution=bi('例如 O'+d+' = '+(h+1)+' 使另一條對角線不被平分。再加 '+eq+'，兩條便互相平分。','For example O'+d+' = '+(h+1)+' leaves one diagonal unbisected. Imposing '+eq+' gives mutual bisection.');
      diagnose=raw=>Array.isArray(raw)&&numeric(raw[0],h)?bi('這個數其實使兩條對角線互相平分。反例必須使另外兩半不等。','That value bisects both diagonals. A counterexample needs unequal halves on the other diagonal.'):baseHint;
    }
    return {kind,prompt,fields,figure,answer,grade,hint,solution,diagnose:diagnose||(()=>hint)};
  }
  function generateFamily(r,level,kind=pick(r,familyQuestions[level]),first=false){
    const n=first?V:pick(r,['ABCD','EFGH','JKLM','PQRS']),[a,b,c,d]=n,turn=first?0:pick(r,[-25,-12,0,15,32]),area=bi('面積（cm²）','Area (cm²)'),length=bi('邊長（cm）','Side length (cm)');
    let prompt,fields,answer,solution,figure,grade,diagnose,hint;
    if(kind==='half-angle'){
      const x=first?104:pick(r,[64,72,82,96,104,118,126]);
      const p=[zero,[4,0],add([4,0],mul(direction(x),4)),mul(direction(x),4)];
      figure=diagram(p,n,(v,p)=>diagonal(v,p,0)+equalMarks(v,p,0)+equalMarks(v,p,1),turn);
      prompt=bi('菱形 '+n+' 中，∠'+b+a+d+' = '+x+'°。求 ∠'+b+a+c+'。','In rhombus '+n+', ∠'+b+a+d+' = '+x+'°. Find ∠'+b+a+c+'.');
      answer=x/2;grade=raw=>numeric(raw,answer,'deg');hint=bi('考慮由對角線分成的兩個三角形。','Consider the two triangles on opposite sides of the diagonal.');
      solution=bi('菱形對角線平分頂角，所以 '+x+'° ÷ 2 = '+answer+'°。','A rhombus diagonal bisects the vertex angle, so '+x+'° ÷ 2 = '+answer+'°.');
    }else if(kind==='half-diagonal'){
      const x=first?14:2*G.integer(r,3,15),p=[zero,[5,0],[5,3],[0,3]];
      figure=diagram(p,n,(v,p)=>bothDiags(v,p)+G.label(v,midpoint(p[0],p[2]),'O',C.ink,15,[0,-12]),turn);
      prompt=bi('長方形 '+n+' 的對角線相交於 O。'+a+c+' = '+x+' cm，求 '+b+'O（cm）。','The diagonals of rectangle '+n+' intersect at O. '+a+c+' = '+x+' cm. Find '+b+'O in cm.');
      answer=x/2;grade=raw=>numeric(raw,answer,'len');hint=bi('先比較兩條對角線全長，再考慮交點 O。','First compare the two whole diagonals, then use the position of O.');
      solution=bi('長方形兩條對角線等長且互相平分，故 '+b+'O = '+x+' ÷ 2 = '+answer+' cm。','Rectangle diagonals are equal and bisect each other, so '+b+'O = '+x+' ÷ 2 = '+answer+' cm.');
    }else if(kind==='rhombus'||kind==='rhombus-inverse'){
      const triple=first?[3,4,5]:pick(r,[[3,4,5],[5,12,13],[8,15,17],[7,24,25]]),k=first?3:G.integer(r,1,3);
      const [i,j,side]=triple.map(t=>t*k),A=2*i*j,reverse=kind==='rhombus-inverse';
      figure=diagram([[-i,0],[0,-j],[i,0],[0,j]],n,bothDiags,turn);
      prompt=reverse?bi('菱形 '+n+' 的邊長為 '+side+' cm，一條對角線 '+a+c+' = '+2*i+' cm。求另一條對角線全長及面積。','Rhombus '+n+' has side '+side+' cm and diagonal '+a+c+' = '+2*i+' cm. Find the full length of the other diagonal and the area.'):
        bi('菱形 '+n+' 的對角線為 '+2*i+' cm 及 '+2*j+' cm。求邊長及面積。','The diagonals of rhombus '+n+' are '+2*i+' cm and '+2*j+' cm. Find its side length and area.');
      fields=[reverse?bi(b+d+' 全長（cm）','Full '+b+d+' (cm)'):length,area];answer=[reverse?2*j:side,A];
      grade=raw=>Array.isArray(raw)&&raw.length===2&&numeric(raw[0],answer[0],'len')&&numeric(raw[1],A,'area');
      hint=bi('兩條對角線互相垂直平分。三角形的直角邊為兩條半對角線。','The diagonals bisect each other at right angles. A right triangle uses two half-diagonals as legs.');
      diagnose=raw=>Array.isArray(raw)&&numeric(raw[1],2*A,'area')?bi('兩條對角線長度相乘覆蓋了菱形面積的兩倍。','The product of the diagonal lengths is twice the area of the rhombus.'):
        Array.isArray(raw)&&reverse&&numeric(raw[0],j,'len')?bi('這是半條對角線。題目要求整條。','That is the half-diagonal. Give its full length.'):hint;
      solution=bi('兩條半對角線為 '+i+'、'+j+' cm，直角三角形的斜邊為 '+side+' cm。面積 = '+2*i+' × '+2*j+' ÷ 2 = '+A+' cm²。',
        'The half-diagonals are '+i+' and '+j+' cm. The hypotenuse is '+side+' cm. The area is '+2*i+' × '+2*j+' ÷ 2 = '+A+' cm².');
    }else if(kind==='trapezium'){
      const x=first?68:pick(r,[52,58,64,68,72,76]),h=2*Math.tan(G.radians(x));
      figure=diagram([[0,0],[8,0],[6,h],[2,h]],n,(v,p)=>parallelMarks(v,p,0)+equalMarks(v,p,1),turn);
      const legs=a+d+' = '+b+c;
      prompt=bi('梯形 '+n+' 有 '+a+b+' ∥ '+c+d+' 及相等的兩腰（見圖）。已知 ∠'+a+' = '+x+'°。求其餘三角，並寫出支持兩底角相等的線段等式。',
        'Trapezium '+n+' has '+a+b+' ∥ '+c+d+' and equal legs, as marked. Given ∠'+a+' = '+x+'°, find the remaining three angles and write the segment equality that justifies equal base angles.');
      fields=[...n.slice(1)].map(v=>bi('∠'+v+'（°）','∠'+v+' (°)')).concat([bi('兩腰的等式','Equal-leg equation')]);
      answer=[x,180-x,180-x,legs];grade=raw=>Array.isArray(raw)&&raw.length===4&&answer.slice(0,3).every((v,i)=>numeric(raw[i],v,'deg'))&&sameRelation(raw[3],legs);
      hint=bi('兩腰相等使同一底的兩角相等；沿一腰的一對同旁內角互補。','Equal legs give equal base angles, and co-interior angles along one leg are supplementary.');
      diagnose=raw=>Array.isArray(raw)&&!sameRelation(raw[3],legs)?bi('平行底本身不能推出底角相等。用圖上的刻痕寫出兩腰的等式。','Parallel bases alone do not establish equal base angles. Use the tick marks to identify the equal legs.'):hint;
      solution=bi(legs+' 給出等底角 '+x+'°，另一底的兩角各為 '+(180-x)+'°。',legs+' gives equal base angles of '+x+'°. The other base angles are each '+(180-x)+'°.');
    }else{
      const h=first?7:G.integer(r,3,13),dlen=2*h,squared=2*h*h;
      figure=diagram([zero,[4,0],[4,4],[0,4]],n,(v,p)=>diagonal(v,p,0),turn);
      prompt=bi('正方形 '+n+' 的對角線 '+a+c+' = '+dlen+' cm。以根式或等值的準確形式求邊長及面積。可輸入 √ 或 sqrt。','Square '+n+' has diagonal '+a+c+' = '+dlen+' cm. Find the side length in exact surd form and the area. Enter √ or sqrt for a square root.');
      fields=[length,area];answer=[h+'√2',squared];grade=raw=>Array.isArray(raw)&&raw.length===2&&exactRoot(raw[0],squared)&&numeric(raw[1],squared,'area');
      hint=bi('若邊長為 s，沿對角線分出的等腰直角三角形給出 2s² = 對角線²。','With side s, the isosceles right triangle gives 2s² = diagonal².');
      diagnose=raw=>Array.isArray(raw)&&numeric(raw[0],h,'len')?bi('這是半對角線。正方形的邊是兩條半對角線構成的直角三角形斜邊。','That is half the diagonal. The side is the hypotenuse of the right triangle made from the two half-diagonals.'):hint;
      solution=bi('邊長的平方為 '+dlen+'² ÷ 2 = '+squared+'。邊長為 '+h+'√2 cm，面積為 '+squared+' cm²。','Side squared is '+dlen+'² ÷ 2 = '+squared+'. The side is '+h+'√2 cm and the area is '+squared+' cm².');
    }
    return {kind,prompt,fields,figure,answer,grade,hint,solution,diagnose:diagnose||(()=>hint)};
  }
  function section(number,path,title,module,generate,types){
    const visits=[0,0,0];
    return {number,path,title,modules:[module],generate,
      practice(r,level){const index=visits[level]++,choices=types[level];return generate(r,level,choices[index%choices.length],index===0);}};
  }
  const criteria=section(3,'5.3-parallelogram-conditions',['平行四邊形的判定','Conditions for a parallelogram'],criteriaModule,generateCriteria,criterionFamilies);
  const families=section(4,'5.4-rhombuses-rectangles-squares',['菱形、長方形與正方形','Rhombuses, rectangles and squares'],familyModule,generateFamily,familyQuestions);
  root.S3QuadSections||={};root.S3QuadSections[3]=criteria;root.S3QuadSections[4]=families;
  if(typeof module!=='undefined'&&module.exports)module.exports={criteria,families,factsPoints,sufficient,familyPoints,familyProperties,exactRoot,sameRelation};
})(globalThis);
