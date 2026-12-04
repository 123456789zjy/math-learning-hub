(function(root){
  'use strict';
  const G=root.S1Planar,M=root.MathRenderer,N=root.SchoolNumbers,C=G.colors;
  const sides=['a','b','c'],segments={a:'OF',b:'FP',c:'PO'};
  const points=(a,b)=>({O:[0,0],F:[a,0],P:[a,b]});
  const names={a:['鄰邊 OF','Adjacent OF'],b:['對邊 FP','Opposite FP'],c:['斜邊 PO','Hypotenuse PO']};
  const fmt=n=>String(Number(n.toFixed(3)));
  const caption=(u,zh,en)=>'<p class="lab-caption">'+u.escape(u.t(zh,en))+'</p>';
  const result=(key,html)=>'<div data-lab-result data-reconstruction="'+key+'">'+html+'</div>';
  const button=(u,k,id,title,active)=>u.button(k,title,id,active);
  const reveal=(u,k,zh,en)=>u.reveal(k,[zh,en],['收起'+zh,'Hide '+en.toLowerCase()]);
  const panel=(u,pic,controls,key='')=>G.workspace(u.svg(pic,['直角三角形的建構','Constructing a right triangle'],450,285,'group')+key,controls);
  const square=(a,b)=>{
    const d=G.sub(b,a),out=[d[1],-d[0]];
    return [a,b,G.add(b,out),G.add(a,out)];
  };
  const prettyRoot=n=>{
    if(Number.isInteger(Math.sqrt(n)))return String(Math.sqrt(n));
    let k=1;
    for(let j=2;j*j<=n;j++)if(n%(j*j)===0)k=j;
    return (k===1?'':k)+M.radical('<mn>'+n/(k*k)+'</mn>');
  };
  function grabSide(v,p,key){
    const [i,j]=segments[key];
    return '<g data-lab-action="side" data-value="'+key+'" aria-label="'+segments[key]+'" role="button" tabindex="0">'+G.line(v,p[i],p[j],'transparent',17)+'</g>';
  }
  function fit(pts,w,h){
    const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]),xmin=Math.min(...xs),xmax=Math.max(...xs),ymin=Math.min(...ys),ymax=Math.max(...ys);
    const scale=Math.min((w-42)/Math.max(1,xmax-xmin),(h-40)/Math.max(1,ymax-ymin));
    return G.frame(w/2-(xmin+xmax)*scale/2,h/2+(ymin+ymax)*scale/2,scale);
  }
  function sqData(s){
    const keys=sides.filter(k=>k!==s.target), [u,v]=[s.first,s.second];
    const squared=s.target==='c'?u*u+v*v:v*v-u*u;
    return {keys,squared,len:{[keys[0]]:u,[keys[1]]:v,[s.target]:Math.sqrt(squared)}};
  }
  const startSquares=(t='b')=>({target:t,first:t==='c'?8:12,second:t==='c'?9:20,attached:[],guess:6,exact:'',op:'',message:''});
  function actSquares(s,k,val){
    if(k==='target'&&sides.includes(val))return startSquares(val);
    if(k==='first'||k==='second'){
      const n=Number(val),next={...s,[k]:n};
      if(!Number.isInteger(n)||n<1||n>24)return s;
      if(next.target!=='c'&&next.first>=next.second)return {...s,message:'invalid'};
      return {...next,message:''};
    }
    if(k==='op'&&['add','sub'].includes(val))return {...s,op:val,message:''};
    if(k==='guess'&&Number.isFinite(+val)&&+val>=0&&+val<=36)return {...s,guess:+val,exact:'',message:''};
    if(k==='exact'){
      const raw=String(val).trim(),squared=N.squaredSurd(raw);
      if(!squared)return {...s,message:'syntax'};
      const candidate=Math.sqrt(Number(squared[0])/Number(squared[1]));
      if(!Number.isFinite(candidate)||candidate>36)return {...s,message:'syntax'};
      return {...s,guess:candidate,exact:raw,message:''};
    }
    if(k==='side'&&sides.includes(val)){
      if(val===s.target)return {...s,message:'unknown'};
      return {...s,attached:s.attached.includes(val)?s.attached.filter(key=>key!==val):[...s.attached,val],message:''};
    }
    return s;
  }
  function squareScene(s){
    const {len}=sqData(s),pt=points(len.a,len.b);
    const p=Object.fromEntries(Object.entries(pt).map(([k,v])=>[k,G.rotate(v,8)]));
    const squares=Object.fromEntries(sides.map(k=>[k,square(...[...segments[k]].map(i=>p[i]))]));
    const v=fit(Object.values(squares).flat(),298,275);
    return {p,squares,v};
  }
  const trialScale=3,trialOrigin=[325,215];
  const squareLab={
    title:['用面積找回一條邊','Recover a side using squares'],fragment:'squares',initial:startSquares,act:actSquares,
    move(s,k,pt){
      if(k!=='trial')return s;
      return actSquares(s,'guess',G.clamp(Math.round((pt[0]-trialOrigin[0])/trialScale*10)/10,0,36));
    },
    render(s,u){
      const d=sqData(s),{p,squares,v}=squareScene(s),known=d.keys;
      let pic='';
      for(const k of s.attached){
        pic+=G.poly(v,squares[k],C.blue,C.blue,.10);
      }
      if(u.visible('side'))pic+=G.poly(v,squares[s.target],C.orange,C.orange,.11,'5 4');
      pic+=G.poly(v,[p.O,p.F,p.P])+G.right(v,p.F,98,Math.min(8/v.scale,d.len.b/4,d.len.a/4));
      for(const k of sides){
        pic+=grabSide(v,p,k);
      }
      pic+=G.vertexLabels(v,p,298,280);
      const inset=G.frame(trialOrigin[0],trialOrigin[1],trialScale);
      pic+=G.poly(inset,[[0,0],[s.guess,0],[s.guess,s.guess],[0,s.guess]],C.purple,C.purple,.1);
      if(u.visible('side'))pic+=G.poly(inset,[[0,0],[d.len[s.target],0],[d.len[s.target],d.len[s.target]],[0,d.len[s.target]]],C.orange,'none',0,'5 4');
      pic+=G.mark(inset,[s.guess,s.guess],'trial',C.purple,u.t('拖動猜想正方形的邊長','Drag the trial square to fit its side'));
      pic+=G.label(inset,[16,-8],u.t('試作方格','Trial square'),C.purple,14);
      let ctl=caption(u,'先點兩條已知邊，把正方形貼上去。拖動右方的試作方格，使它的面積等於未知邊上的正方形。','Attach a square to each given side. Drag the separate trial square until its area matches the square on the missing side.')+
        u.select('target',['所求的邊','Missing side'],s.target,sides.map(k=>[k,names[k]]))+
        u.range('first',names[known[0]],s.first,1,s.target==='c'?24:s.second-1)+u.range('second',names[known[1]],s.second,s.target==='c'?1:s.first+1,24)+
        G.actions(known.map(k=>button(u,'side',k,names[k],s.attached.includes(k))).join(''))+
        G.actions(button(u,'op','add',['合併兩個面積','Add the areas'],s.op==='add')+button(u,'op','sub',['取兩個面積之差','Subtract the areas'],s.op==='sub'))+
        u.range('guess',['拖動估計邊長（至 0.1）','Estimate the side (tenths)'],Number(s.guess.toFixed(1)),0,36,.1)+
        '<label>'+u.t('準確邊長（可用 √ 或 sqrt）','Exact side (√ or sqrt)')+'<input type="text" data-lab-control="exact" maxlength="64" value="'+u.escape(s.exact)+'"></label>'+
        G.actions(reveal(u,'area','面積關係','Area relationship')+reveal(u,'side','正確邊長','Missing length'));
      if(s.message==='syntax')ctl+=caption(u,'請輸入 0 至 36 的數或根式，例如 √13、2√3 或 sqrt(13)。','Enter a number or radical from 0 to 36, such as √13, 2√3 or sqrt(13).');
      if(s.message==='unknown')ctl+=caption(u,'這是未知邊。先找有尺寸的兩條邊。','That is the unknown side. Start with the two measured sides.');
      if(s.message==='invalid')ctl+=caption(u,'斜邊須長於每條直角邊。','The hypotenuse must exceed each leg.');
      if(s.op)ctl+=caption(u,...(s.op===(s.target==='c'?'add':'sub')?['這個運算能求出目標方形的面積。','This operation gives the target square area.']:
        ['先辨認斜邊上的正方形。它的面積等於另外兩個正方形面積的和。','Find the square on the hypotenuse. Its area equals the sum of the two leg-square areas.']));
      if(u.visible('area')){
        const attempted=N.squaredSurd(s.exact||String(s.guess));
        const residual=N.calc('−',attempted,N.frac(d.squared)), diff=Number(residual[0])/Number(residual[1]);
        const difference=Math.abs(diff)<.001&&diff!==0?Math.abs(diff).toPrecision(3):fmt(Math.abs(diff));
        ctl+=result('area',u.math((s.target==='c'?s.first+'² + '+s.second:s.second+'² − '+s.first)+'² = '+d.squared)+
          (residual[0]===0n?u.t('面積吻合。','Areas match.'):u.t('試作方格面積'+(diff>0?'多':'少')+'約 '+difference+' 平方單位。','The trial area is about '+difference+' square units too '+(diff>0?'large.':'small.'))));
      }
      if(u.visible('side'))ctl+=result('side',u.math(segments[s.target]+' = '+prettyRoot(d.squared)));
      const key=caption(u,'已知 '+known.map(k=>segments[k]+' = '+d.len[k]).join('、')+'。求 '+segments[s.target]+'。','Given '+known.map(k=>segments[k]+' = '+d.len[k]).join(', ')+'. Find '+segments[s.target]+'.')+
        (s.attached.length?caption(u,'已貼的方格：'+s.attached.map(k=>segments[k]+'² = '+d.len[k]**2).join('，'),'Attached squares: '+s.attached.map(k=>segments[k]+'² = '+d.len[k]**2).join(', ')):'');
      return panel(u,pic,ctl,key);
    }
  };
  const ratioPositions={sin:['b','c'],cos:['a','c'],tan:['b','a']};
  function ratioData(s){
    const {n,d,fn,k}=s;
    const squares=fn==='tan'?{a:d*d,b:n*n,c:n*n+d*d}:fn==='sin'?{a:d*d-n*n,b:n*n,c:d*d}:{a:n*n,b:d*d-n*n,c:d*d};
    const lengths=Object.fromEntries(sides.map(i=>[i,k*Math.sqrt(squares[i])]));
    return {squares,lengths};
  }
  const shapeStart=()=>({fn:'tan',n:2,d:3,k:1,pick:[],target:'cos',request:[],message:''});
  function ratioAct(s,key,val){
    if(key==='family'&&Object.hasOwn(ratioPositions,val))return {...s,fn:val,n:2,d:3,pick:[],request:[],message:''};
    if(key==='n'||key==='d'){
      const next={...s,[key]:Number(val),message:''};
      if(!Number.isInteger(next[key])||next[key]<1||next[key]>12)return s;
      if(next.fn!=='tan'&&next.n>=next.d)return {...s,message:'domain'};
      return next;
    }
    if(key==='k'&&Number.isFinite(+val)&&+val>=.5&&+val<=3)return {...s,k:+val};
    if(key==='target'&&Object.hasOwn(ratioPositions,val))return {...s,target:val,request:[]};
    if((key==='put'||key==='build')&&sides.includes(val)){
      const field=key==='put'?'pick':'request';
      return {...s,[field]:s[field].length===1?[s[field][0],val]:[val],message:''};
    }
    return s;
  }
  function similarScene(s){
    const {squares,lengths}=ratioData(s);
    const scale=190/(Math.sqrt(squares.c)*3);
    const v=G.frame(67,240,scale);
    return {v,p:points(lengths.a,lengths.b),squares,lengths};
  }
  const ratioLab={
    title:['用一個比重建三邊','Rebuild three sides from one ratio'],fragment:'scale-from-ratio',initial:shapeStart,act:ratioAct,
    move(s,key,pt){
      if(key!=='factor')return s;
      const {v,p}=similarScene(s),unit=G.mul(p.P,1/G.norm(p.P)),baseLength=Math.sqrt(ratioData(s).squares.c);
      return ratioAct(s,'k',G.clamp(Math.round(10*G.dot(v.world(pt),unit)/baseLength)/10,.5,3));
    },
    render(s,u){
      const {v,p,squares,lengths}=similarScene(s),pair=ratioPositions[s.fn],requested=ratioPositions[s.target];
      const pinOK=s.pick.join()===pair.join(),ratioOK=s.request.join()===requested.join();
      let pic=G.line(v,p.O,G.mul(p.P,3/s.k),C.thin,1,'4 4');
      const other=points(Math.sqrt(squares.a),Math.sqrt(squares.b));
      if(s.k!==1)pic+=G.poly(v,[other.O,other.F,other.P],C.muted,'none',0,'5 4');
      pic+=G.poly(v,[p.O,p.F,p.P],C.ink,C.teal,.08)+G.right(v,p.F,90,Math.min(8/v.scale,lengths.b/4,lengths.a/4));
      s.pick.forEach((key,i)=>{const [a,b]=segments[key];pic+=G.line(v,p[a],p[b],i?C.orange:C.blue,3,i?'5 3':'');});
      for(const key of sides){
        const [a,b]=segments[key];
        pic+='<g data-lab-action="put" data-value="'+key+'" aria-label="'+segments[key]+'" role="button" tabindex="0">'+G.line(v,p[a],p[b],'transparent',14)+'</g>';
      }
      pic+=G.mark(v,p.P,'factor',C.teal,u.t('沿射線拖動以改變比例尺','Drag along the ray to scale')).replace(/data-step="[^"]+"/,'data-step="16"')+G.vertexLabels(v,p,440,282);
      const roles=sides.map(key=>[key,names[key]]),functions=Object.keys(ratioPositions).map(k=>[k,[k+' θ',k+' θ']]);
      let ctl=caption(u,'所選的角在 O。把已知分子和分母依次配給兩條邊，再拖動 P。哪一個數值可以自由改變？','The marked angle is at O. Assign the given numerator and denominator to two sides, then drag P. What is free to change?')+
        u.select('family',['已知的三角比','Given ratio'],s.fn,functions)+
        u.range('n',['分子','Numerator'],s.n,1,s.fn==='tan'?12:s.d-1)+u.range('d',['分母','Denominator'],s.d,s.fn==='tan'?1:s.n+1,12)+
        u.math(s.fn+' θ = '+M.fraction(s.n,s.d))+
        G.actions(roles.map(([key,title])=>button(u,'put',key,title,s.pick.includes(key))).join(''))+
        (s.pick.length===2?caption(u,...(pinOK?['這兩條邊與給定的比相符。','These sides match the given ratio.']:
          ['先找出斜邊，再追蹤相對於 O 的對邊。','Locate the hypotenuse and the side opposite O.'])):'')+
        u.range('k',['共同倍數 k','Common scale k'],s.k,.5,3,.1)+u.select('target',['要建構的比','Requested ratio'],s.target,functions)+
        G.actions(roles.map(([key])=>button(u,'build',key,[segments[key],segments[key]],s.request.includes(key))).join(''))+
        G.actions(reveal(u,'lengths','三邊長','Side lengths')+reveal(u,'quotient','所建構的商','Built quotient'));
      if(s.message==='domain')ctl+=caption(u,'銳角的正弦及餘弦需要分子小於分母。','Sine and cosine of an acute angle require a numerator smaller than the denominator.');
      if(u.visible('lengths'))ctl+=result('lengths',u.math(sides.map(key=>segments[key]+' = '+fmt(s.k)+' × '+prettyRoot(squares[key])).join('　'))+
        caption(u,'圖中量度值取近似值。','Lengths on the diagram are approximate.'));
      if(u.visible('quotient')&&s.request.length===2){
        const [a,b]=s.request;
        ctl+=result('quotient',u.math(M.fraction(segments[a],segments[b])+' = '+M.fraction(prettyRoot(squares[a]),prettyRoot(squares[b])))+
          (ratioOK?u.t('兩條邊的共同倍數約去，這個比等於 '+s.target+' θ。','The common scale cancels. This ratio equals '+s.target+' θ.'):
            u.t('這個商有自己的數值。請重新核對所求三角比的分子和分母。','This quotient has its own value. Check the numerator and denominator for the requested ratio.')));
      }else if(u.visible('quotient'))ctl+=result('quotient',u.t('選取兩條邊組成商。','Select the two sides for the quotient.'));
      const key=u.visible('lengths')?caption(u,'圖中邊長（約）：'+sides.map(k=>segments[k]+' '+fmt(lengths[k])).join('、'),'Side lengths (approx.): '+sides.map(k=>segments[k]+' '+fmt(lengths[k])).join(', ')):'';
      return panel(u,pic,ctl,key);
    }
  };
  function exercise(rng,level,alternate=false){
    const draw=(a,b)=>G.integer(rng,a,b),triples=[[3,4,5],[5,12,13],[8,15,17],[7,24,25]];
    const base=triples[draw(0,3)],k=draw(1,5),turn=draw(-158,149),triLabels=['XYZ','ABC','KLM'][draw(0,2)],[o,f,p]=triLabels;
    const ratioN=draw(2,6),ratioD=draw(ratioN+1,ratioN+5);
    let adj,opp,prompt,fields,correct,hint,solution;
    if(level===0){
      const [b,a,h]=base.map(n=>n*k);adj=a;opp=b;
      const given=alternate?'sin':'tan';
      prompt=[o+f+' = '+a+'，'+o+p+' = '+h+'，∠'+f+' = 90°。求 '+f+p+' 和 '+given+' '+o+'。',
        o+f+' = '+a+', '+o+p+' = '+h+', and angle '+f+' is 90°. Find '+f+p+' and '+given+' '+o+'.'];
      fields=[[f+p,f+p],[given+' '+o,given+' '+o]];
      correct=[r=>N.matchesPositiveRoot(r,b*b),r=>N.matchesPositiveRoot(r,N.frac(b*b,alternate?h*h:a*a))];
      hint=['先從斜邊上的正方形減去已知直角邊上的正方形。','Subtract the known leg square from the hypotenuse square.'];
      solution=[f+p+' = '+b+'；'+given+' '+o+' = '+b+' ÷ '+(alternate?h:a)+'。',f+p+' = '+b+'; '+given+' '+o+' = '+b+' ÷ '+(alternate?h:a)+'.'];
    }else if(level===1){
      const n=ratioN,d=ratioD,missing=d*d-n*n;
      const fn=alternate?'sin':'cos',target=alternate?'cos':'sin';
      if(alternate){opp=n;adj=Math.sqrt(missing);}else{adj=n;opp=Math.sqrt(missing);}
      prompt=['已知 '+fn+' '+o+' = '+n+' ÷ '+d+'，'+o+' 為銳角。求 '+target+' '+o+' 和 tan '+o+' 的準確值。可使用 √ 或 sqrt。','Given '+fn+' '+o+' = '+n+' ÷ '+d+' for acute '+o+', find exact values of '+target+' '+o+' and tan '+o+'. Use √ or sqrt for a square root.'];
      fields=[[target+' '+o,target+' '+o],['tan '+o,'tan '+o]];
      correct=[r=>N.matchesPositiveRoot(r,N.frac(missing,d*d)),r=>N.matchesPositiveRoot(r,alternate?N.frac(n*n,missing):N.frac(missing,n*n))];
      hint=['選一組與給定比相符的邊長，再找第三邊的平方。','Choose lengths in the given ratio. Find the square of the missing side.'];
      const calc='√'+missing+' ÷ '+d+'，'+(alternate?n+' ÷ √'+missing:'√'+missing+' ÷ '+n);
      solution=['直角邊缺少的長度是 √'+missing+'。兩個比依次為 '+calc+'。','The missing leg is √'+missing+'. The requested values in order are '+calc.replace('，',', ')+'.'];
    }else{
      const b=alternate?ratioD:ratioN,a=alternate?ratioN:ratioD,c2=a*a+b*b;
      adj=a;opp=b;
      const answer=N.frac((b*b-a*a)*a,c2*b);
      prompt=['已知 tan '+o+' = '+b+' ÷ '+a+'。選擇一組相似直角三角形的邊長，求 sin²'+o+' 及 (sin²'+o+' − cos²'+o+') ÷ tan '+o+' 的準確值。',
        'Given tan '+o+' = '+b+' ÷ '+a+', choose proportional sides. Find sin²'+o+' and the exact value of (sin²'+o+' − cos²'+o+') ÷ tan '+o+'.'];
      fields=[['sin²'+o,'sin²'+o],['算式的值','Value of expression']];
      correct=[r=>N.same(N.parse(r),N.frac(b*b,c2)),r=>N.same(N.parse(r),answer)];
      hint=['從兩條直角邊求斜邊的平方，分別建立兩個三角比的平方。','Find the square of the hypotenuse from the two legs, then build the squared ratios separately.'];
      solution=['sin²'+o+' = '+b*b+' ÷ '+c2+'。代入後所得算式為 '+answer[0]+' ÷ '+answer[1]+'。','sin²'+o+' = '+b*b+' ÷ '+c2+'. Substitution gives '+answer[0]+' ÷ '+answer[1]+'.'];
    }
    const unrotated={[o]:[0,0],[f]:[adj,0],[p]:[adj,opp]};
    const turned=Object.fromEntries(Object.entries(unrotated).map(([key,point])=>[key,G.rotate(point,turn)]));
    const figure=u=>G.labelledFigure(u,['題目中的直角三角形','Right triangle for this question'],turned,[triLabels],[],[],
      v=>G.right(v,turned[f],turn+90,8/v.scale)+G.arc(v,turned[o],turn,G.degrees(Math.atan2(opp,adj)),Math.min(adj,opp)*.21,C.orange,2.4));
    return {prompt,fields,figure,solution,hint,grade:r=>Array.isArray(r)&&r.length===2&&correct.every((check,i)=>check(r[i])),
      diagnose:r=>Array.isArray(r)&&correct[0](r[0])?['第一個數值成立。請覆核第二個商所用的邊或兩個平方的差。','The first value is correct. Check the sides used in the second quotient or the difference of squares.']:hint};
  }
  const visits=[0,0,0];
  root.S3TrigSections ||= {};root.S3TrigSections[2]={modules:[squareLab,ratioLab],generate:exercise,practice:(rng,l)=>exercise(rng,l,Boolean(visits[l]++%2))};
  if(typeof module!=='undefined'&&module.exports)module.exports={squareLab,ratioLab,sqData,squareScene,ratioData,similarScene,exercise};
})(globalThis);
