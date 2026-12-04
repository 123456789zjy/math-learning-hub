(function(root){
  'use strict';
  const G=root.S1Planar,M=root.MathRenderer,C=G.colors;
  const view=G.frame(52,282,12);
  const initialAngle=G.degrees(Math.atan2(3,4));
  const functions=['sin','cos','tan'],edges=['OF','FP','OP'];
  const edgeEnds={OF:['O','F'],FP:['F','P'],OP:['O','P']};
  const edgeRoles={op:['對邊','Opposite leg'],ad:['鄰邊','Adjacent leg'],hyp:['斜邊','Hypotenuse']};
  const help=(u,zh,en)=>'<p class="lab-caption">'+u.escape(u.t(zh,en))+'</p>';
  const output=(key,html)=>'<div data-lab-result data-trig="'+key+'">'+html+'</div>';
  const toggle=(u,key,zh,en)=>u.reveal(key,[zh,en],['收起'+zh,'Hide '+en.toLowerCase()]);
  const button=(u,key,labels,value,active)=>u.button(key,labels,value,active);
  const initial=()=>({angle:initialAngle,h:10,ref:'O',fn:'sin',sides:[],pin:null});
  const rounded=x=>Number(x.toFixed(4));
  function geometry(s){
    const P=G.mul(G.direction(s.angle),s.h),p={O:[0,0],F:[P[0],0],P};
    const roles=s.ref==='O'?{op:'FP',ad:'OF',hyp:'OP'}:{op:'OF',ad:'FP',hyp:'OP'};
    const lengths={OF:P[0],FP:P[1],OP:s.h};
    const a=lengths[roles.ad],b=lengths[roles.op];
    const values={sin:b/s.h,cos:a/s.h,tan:b/a};
    return {p,roles,lengths,values,theta:s.ref==='O'?s.angle:90-s.angle};
  }
  function arrange(s,k,v){
    if(k==='angle'||k==='h'){
      const n=Number(v),bounds=k==='angle'?[.5,89.5]:[2,20];
      return Number.isFinite(n)&&n>=bounds[0]&&n<=bounds[1]?{...s,[k]:n}:s;
    }
    if(k==='ref'&&(v==='O'||v==='P'))return {...s,ref:v,sides:[]};
    if(k==='fn'&&functions.includes(v))return {...s,fn:v,sides:[]};
    if(k==='side'&&edges.includes(v))return {...s,sides:s.sides.length===1?[s.sides[0],v]:[v]};
    if(k==='pin')return {...s,pin:{angle:s.angle,h:s.h,ref:s.ref}};
    if(k==='unpin')return {...s,pin:null};
    if(k==='pose'&&['rise','wide','equal'].includes(v))return {...s,angle:v==='equal'?45:v==='wide'?initialAngle:90-initialAngle};
    return s;
  }
  function move(s,key,pt){
    const pos=view.world(pt);
    if(key==='P')return arrange(s,'angle',G.clamp(Math.round(G.degrees(Math.atan2(pos[1],pos[0]))*10)/10,.5,89.5));
    if(key==='scale'){
      const length=G.dot(pos,G.direction(s.angle))/.6;
      return arrange(s,'h',G.clamp(Math.round(length*10)/10,2,20));
    }
    return s;
  }
  const correct=(s,g)=>s.fn==='sin'?[g.roles.op,'OP']:s.fn==='cos'?[g.roles.ad,'OP']:[g.roles.op,g.roles.ad];
  function selectable(view,a,b,edge){
    return '<g data-lab-action="side" data-value="'+edge+'" aria-label="'+edge+'" tabindex="0" role="button">'+G.line(view,a,b,'transparent',14)+'</g>';
  }
  const val=x=>String(x!==1&&Math.abs(x-1)<.00005?Number(x.toPrecision(8)):rounded(x));
  function compareTable(u,s){
    const states=s.pin?[s.pin,s]:[s], quantities=[
      ['ref',u.t('頂點','Vertex'),pose=>pose.ref],
      ['angle','θ',(_,g)=>val(g.theta)+'°'],
      ['length','OP',pose=>val(pose.h)],
      ...functions.map(key=>[key,key+' θ',(_,g)=>val(g.values[key])])
    ];
    const rows=quantities.map(([key,label,read])=>'<tr data-quantity="'+key+'"><th scope="row">'+label+'</th>'+
      states.map(pose=>'<td>'+read(pose,geometry(pose))+'</td>').join('')+'</tr>').join('');
    return '<table><thead><tr><th></th>'+(s.pin?'<th>'+u.t('已固定','Pinned')+'</th>':'')+
      '<th>'+u.t('目前','Current')+'</th></tr></thead><tbody>'+rows+'</tbody></table>';
  }
  const trend={
    sin:['銳角增大時，固定斜邊所對的邊變長，所以正弦增大。對邊始終短於斜邊，故 0 < sin θ < 1。',
      'With the hypotenuse fixed, the opposite leg grows as an acute angle increases. Sine increases and stays strictly between 0 and 1.'],
    cos:['銳角增大時，固定斜邊所鄰的直角邊變短，所以餘弦減小。鄰邊始終短於斜邊，故 0 < cos θ < 1。',
      'At fixed hypotenuse the adjacent leg shortens when the acute angle increases. Cosine decreases and stays strictly between 0 and 1.'],
    tan:['銳角增大時，對邊變長而鄰邊變短，正切增大。45° 時兩直角邊等長，tan θ = 1。角愈接近 90°，鄰邊愈接近零，正切沒有有限上限。',
      'At fixed hypotenuse the opposite leg grows and the adjacent leg shortens as the acute angle increases. Tangent is 1 at 45°. As the angle approaches 90°, the adjacent leg approaches zero and tangent has no finite upper bound.']
  };
  const lab={
    title:['角度與三角比','Angle and trigonometric ratios'],fragment:'arc-and-scale',initial,act:arrange,move,
    render(s,u){
      const g=geometry(s),{p}=g;
      let pic=G.arc(view,p.O,.5,89,s.h,C.thin,1.8);
      if(s.pin){const old=geometry(s.pin).p;pic+=G.poly(view,[old.O,old.F,old.P],C.muted,'none',0,'5 4');}
      pic+=G.poly(view,[p.O,p.F,p.P],C.ink,C.teal,.08);
      const marker=Math.min(.7,g.lengths.FP*.24,g.lengths.OF*.24);
      pic+=G.right(view,p.F,90,marker,C.purple);
      const corner=s.ref==='O'?G.inner([p.O,p.F,p.P],0):G.inner([p.O,p.F,p.P],2);
      pic+=G.arc(view,corner.p,corner.start,corner.span,Math.min(1.9,g.lengths[g.roles.ad]*.31),C.orange,2.8);
      s.sides.forEach((edge,i)=>{const [a,b]=edgeEnds[edge];pic+=G.line(view,p[a],p[b],i?C.purple:C.orange,4,i?'6 3':'');});
      for(const edge of edges){const [a,b]=edgeEnds[edge];pic+=selectable(view,p[a],p[b],edge);}
      pic+=G.mark(view,G.mul(p.P,.6),'scale',C.blue,u.t('沿斜邊拖動以等比例縮放','Drag along the hypotenuse to scale'),5).replace(/data-step="[^"]+"/,'data-step="5"');
      pic+=G.mark(view,p.P,'P',C.teal,u.t('沿圓弧移動 P','Move P along the arc')).replace(/data-step="[^"]+"/,'data-step="4"')+
        G.vertexLabels(view,p,365,320,{O:[-1,1],F:[1,1],P:[0,-1]});
      const fig=u.svg(pic,['固定斜邊的直角三角形','Right triangle on a circular track'],365,320,'group')+
        help(u,'拖動 P 改變角度；沿斜邊拖動藍點，觀察相似三角形。','Drag P around the track. Drag the blue point along the hypotenuse to scale the triangle.');
      let controls=help(u,'固定斜邊時，哪一條直角邊會隨所選的角增大？若只改斜邊，三角比會怎樣？','At a fixed hypotenuse, which leg grows as the marked angle increases? What changes if you scale the whole triangle?')+
        u.range('angle',['∠FOP（°）','∠FOP (°)'],Number(s.angle.toFixed(1)),.5,89.5,.1)+
        u.range('h',['斜邊 OP','Hypotenuse OP'],s.h,2,20,.1)+
        G.actions([['wide','3∶4'],['equal','1∶1'],['rise','4∶3']].map(([id,txt])=>button(u,'pose',[txt,txt],id)).join(''))+
        u.select('ref',['所觀察的角','Marked angle'],s.ref,[['O',['∠FOP','∠FOP']],['P',['∠OPF','∠OPF']]])+
        u.select('fn',['要建構的三角比','Ratio to build'],s.fn,functions.map(f=>[f,[f+' θ',f+' θ']]))+
        help(u,'先點分子的邊，再點分母的邊。','Select the numerator side, then the denominator side.')+
        G.actions(edges.map(edge=>button(u,'side',[edge,edge],edge,s.sides.includes(edge))).join(''))+
        G.actions(u.button('pin',['固定目前的三角形','Pin current triangle'])+(s.pin?u.button('unpin',['移除固定圖形','Remove pinned triangle']):''))+
        G.actions(toggle(u,'roles','邊的名稱','Side roles')+toggle(u,'ratio','所選比值','Selected quotient')+
          toggle(u,'compare','比較數值','Compare measurements')+toggle(u,'rule','規律','Relationship'));
      if(u.visible('roles'))controls+=output('roles',Object.entries(g.roles).map(([key,edge])=>edge+' · '+u.text(edgeRoles[key])).join('　'));
      if(u.visible('ratio')){
        if(s.sides.length<2)controls+=output('ratio',u.t('請選兩條邊組成比。','Select two sides to build a quotient.'));
        else{
          const [top,bottom]=s.sides,[first,last]=correct(s,g),match=first===top&&last===bottom;
          controls+=output('ratio',u.math(M.fraction(top,bottom)+' ≈ '+val(g.lengths[top]/g.lengths[bottom]))+
            (match?u.t('符合所選三角比。','Matches the selected ratio.'):
             s.fn!=='tan'&&g.lengths[top]>=g.lengths[bottom]?u.t('這個商大於或等於 1。銳角的正弦和餘弦必須小於 1；請找出要放在分母的斜邊。','This quotient is at least 1. The sine and cosine of an acute angle must be less than 1. Find the hypotenuse for the denominator.'):
             u.t('請核對所選角、分子及分母各是哪一條邊。','Check the marked angle and the role of each selected side.')));
        }
      }
      if(u.visible('compare'))controls+=output('compare',compareTable(u,s)+help(u,'表內數值取近似值。','Measurements in the table are approximate.'));
      if(u.visible('rule'))controls+=output('rule',u.text(trend[s.fn]));
      return G.workspace(fig,controls);
    }
  };
  const validSide=(x,edge)=>[edge,[...edge].reverse().join('')].includes(String(x??'').trim().toUpperCase());
  const initialNames=['RST','ABC','JKL','UVW'];
  function practice(rng,level,requested){
    const draw=(a,b)=>G.integer(rng,a,b),variant=requested??draw(0,1);
    const rotation=draw(-150,150), names=initialNames[draw(0,3)],[o,f,p]=names;
    const [b,a,h]=[[3,4,5],[5,12,13],[8,15,17],[7,24,25]][draw(0,3)],k=draw(1,4);
    let points={[o]:[0,0],[f]:[k*a,0],[p]:[k*a,k*b]};
    function figure(u){
      const tp=Object.fromEntries(Object.entries(points).map(([n,pos])=>[n,G.rotate(pos,rotation)]));
      return G.labelledFigure(u,['直角三角形','Right triangle'],tp,[names],[],[],v=>G.right(v,tp[f],rotation+90,10/v.scale,C.purple));
    }
    if(level===0){
      const fn=functions[draw(0,2)],ref=variant?p:o;
      const opp=ref===o?f+p:o+f,adj=ref===o?o+f:f+p,hyp=o+p;
      const required=fn==='sin'?[opp,hyp]:fn==='cos'?[adj,hyp]:[opp,adj];
      return {figure,prompt:['∠'+f+' = 90°。以 '+ref+' 為所選角，分別寫出 '+fn+' '+ref+' 的分子及分母所用的邊。',
        'Angle '+f+' is 90°. With '+ref+' as the reference angle, name the numerator side and denominator side of '+fn+' '+ref+'.'],
        fields:[['分子的邊','Numerator side'],['分母的邊','Denominator side']],grade:r=>Array.isArray(r)&&required.every((edge,i)=>validSide(r[i],edge)),
        hint:['先找直角對面的邊，再從所選頂點追蹤兩條直角邊。','Find the side opposite the right angle, then trace both legs from the marked corner.'],
        solution:[fn+' '+ref+' = '+required.join(' ÷ ')+'。',fn+' '+ref+' = '+required.join(' ÷ ')+'.']};
    }
    if(level===1&&variant===0){
      const lo=draw(9,39),hi=draw(51,83),ordered=draw(0,1)?[hi,lo]:[lo,hi];
      return {prompt:['兩個銳角分別是 '+ordered[0]+'° 和 '+ordered[1]+'°。哪個角的餘弦較大？哪個角的正切較大？請寫角度及選出理由。',
        'Compare acute angles '+ordered[0]+'° and '+ordered[1]+'°. Which angle has the greater cosine, and which has the greater tangent? Enter the angles and select your reason.'],
        fields:[['餘弦較大的角（°）','Angle with larger cosine (°)'],['正切較大的角（°）','Angle with larger tangent (°)'],['理由','Reason']],
        fieldChoices:{2:[['cos-down',['角增大時，餘弦減小、正切增大。','Cosine decreases and tangent increases as the acute angle grows.']],['both-up',['角增大時，兩個比值都增大。','Both ratios grow as the angle grows.']]].sort((a,b)=>ordered[0]===lo?a[0].localeCompare(b[0]):b[0].localeCompare(a[0]))},
        grade:r=>Array.isArray(r)&&G.gradeNumber(r[0],lo)&&G.gradeNumber(r[1],hi)&&r[2]==='cos-down',
        hint:['把兩個三角形放到同一條圓弧上，比較它們的鄰邊。','Place both triangles on one circular track and compare their adjacent legs.'],
        solution:['cos '+lo+'° 較大；tan '+hi+'° 較大。','The greater values are cos '+lo+'° and tan '+hi+'°.']};
    }
    if(level===1){
      const scale=draw(2,5);
      return {figure,prompt:['以 '+o+' 為所選角。對邊長 '+b*k+'，斜邊長 '+h*k+'。把整個三角形按比例放大至原來的 '+scale+' 倍。寫出新的對邊長及所選角的正弦值。',
        'Use angle '+o+'. Its opposite side measures '+b*k+' and the hypotenuse measures '+h*k+'. Enlarge all lengths by a factor of '+scale+'. Give the new opposite length and the sine of the marked angle.'],
        fields:[['新的對邊長','New opposite length'],['正弦值','Sine']],grade:r=>Array.isArray(r)&&G.gradeNumber(r[0],b*k*scale)&&G.gradeNumber(r[1],b/h),
        hint:['列出放大後的分子和分母，再考慮共同的倍數。','Write the enlarged numerator and denominator. Look for their common factor.'],
        solution:['對邊長 '+b*k*scale+'。斜邊也放大 '+scale+' 倍，sin '+o+' = '+b+' ÷ '+h+'。',
          'The new opposite length is '+b*k*scale+'. The hypotenuse scales by the same factor, giving sin '+o+' = '+b+' ÷ '+h+'.']};
    }
    if(variant===0){
      const scale=draw(2,5), order=!!draw(0,1),wide=[9*scale,15*scale],steep=[8*scale,10*scale];
      const [one,two]=order?[steep,wide]:[wide,steep];
      const triangle=(pair,start)=>[[start,0],[start+Math.sqrt(pair[1]**2-pair[0]**2),0],[start+Math.sqrt(pair[1]**2-pair[0]**2),pair[0]]];
      const left=triangle(one,0),right=triangle(two,left[1][0]+3*scale);
      const obj={A:left[0],B:left[1],C:left[2],P:right[0],Q:right[1],R:right[2]};
      return {figure:u=>G.labelledFigure(u,['比較三角形 ABC 和 PQR','Compare triangles ABC and PQR'],obj,['ABC','PQR'],[],[],
          v=>G.right(v,obj.B,90,9/v.scale)+G.right(v,obj.Q,90,9/v.scale)),
        prompt:['BC = '+one[0]+'，AC = '+one[1]+'；QR = '+two[0]+'，PR = '+two[1]+'。比較 ∠A 與 ∠P，輸入較大角的字母、它的正弦值，並選出支持你的理由。',
          'BC = '+one[0]+', AC = '+one[1]+', QR = '+two[0]+' and PR = '+two[1]+'. Compare angles A and P. Give the letter of the larger angle, its sine and the reason.'],
        fields:[['較大的角','Larger angle'],['該角的正弦','Sine of that angle'],['如何比較？','How can we compare?']],
        fieldChoices:{2:[['sine',['銳角的正弦越大，該角越大。','A larger sine belongs to a larger acute angle.']],['leg',['對邊越長，角就必定越大。','A longer opposite side alone guarantees the larger angle.']]].sort((a,b)=>order?a[0].localeCompare(b[0]):b[0].localeCompare(a[0]))},
        grade:r=>Array.isArray(r)&&String(r[0]).trim().toUpperCase()===(order?'A':'P')&&G.gradeNumber(r[1],.8)&&r[2]==='sine',
        hint:['先把每個對邊與它自己三角形的斜邊比較。','Compare each opposite side with its own hypotenuse.'],
        solution:['兩個正弦分別為 '+one[0]+' ÷ '+one[1]+' 和 '+two[0]+' ÷ '+two[1]+'。較大者為 0.8，故 ∠'+(order?'A':'P')+' 較大。',
          'The two sines are '+one[0]+' ÷ '+one[1]+' and '+two[0]+' ÷ '+two[1]+'. The larger is 0.8, so angle '+(order?'A':'P')+' is larger.']};
    }
    const length=draw(2,8),m=draw(2,5);
    points={[o]:[0,0],[f]:[length,0],[p]:[length,m*length]};
    return {figure,prompt:['有人說：「銳角的三角比永遠小於 1。」以 ∠'+o+' 為例，'+o+f+' = '+length+'，'+f+p+' = '+length*m+'。輸入反駁這句話的三角比名稱（sin、cos 或 tan）及其數值。',
      'A pupil claims that every ratio of an acute angle is less than 1. Here '+o+f+' = '+length+' and '+f+p+' = '+length*m+'. For angle '+o+', name a ratio (sin, cos or tan) and give its value to disprove the claim.'],
      fields:[['三角比','Ratio'],['數值','Value']],grade:r=>Array.isArray(r)&&String(r[0]).trim().toLowerCase()==='tan'&&G.gradeNumber(r[1],m),
      hint:['檢查哪個三角比的分母可以短於分子。','Which ratio can have a denominator shorter than its numerator?'],
      solution:['tan '+o+' = '+m+'。正切的分母是鄰邊，這條邊可以短於對邊。','tan '+o+' = '+m+'. Its denominator is the adjacent leg, which can be shorter than the opposite leg.']};
  }
  const visits=[0,0,0];
  root.S3TrigSections ||= {};
  root.S3TrigSections[1]={modules:[lab],generate:practice,practice:(rng,level)=>practice(rng,level,visits[level]++%2)};
  if(typeof module!=='undefined'&&module.exports)module.exports={lab,geometry,arrange,move,practice,view};
})(globalThis);
