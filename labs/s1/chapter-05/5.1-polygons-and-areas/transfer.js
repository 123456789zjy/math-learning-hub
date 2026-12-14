// 5.1 supplementary practice. Sessions and scores never enter the Chapter Review pool.
((root)=>{
  'use strict';
  const M=root.PolygonMath,R=root.RegionLab;
  const templates={
    classify:['foundation','boundary and regularity','inspect the sides and angles','classification','open boundary / curved boundary / one condition only'],
    foot:['foundation','altitude of a given base','perpendicular to the line of the base','segment','nearest endpoint'],
    turn:['application','area after a change of orientation','triangle area or inverse area','size','using the sloping side / omitting half'],
    twice:['challenge','overlapping triangles','add and subtract triangle areas','area','subtract the overlap once or twice']
  };
  const int=(r,min,max)=>min+Math.floor(r()*(max-min+1));
  const kinds=['open','curved','square','diamond','rectangle','crossed'];
  function make(type,random=Math.random){
    const number=(a,b)=>int(random,a,b);
    const rotate=!!number(0,1);
    let geometry,given,expected,choices,unit='';
    if(type==='classify'){
      const kind=kinds[number(0,kinds.length-1)],side=number(3,9),h=kind==='rectangle'?side-1:side;
      const polygon=kind==='diamond'?M.simple('parallelogram',side,side*.8,0,side*.6):M.rect(0,0,side,h);
      if(kind==='crossed')[polygon[1],polygon[2]]=[polygon[2],polygon[1]];
      geometry={kind,polygon};
      given={side,h,kind};
      choices=['regular','other','invalid'];
      expected=kind==='square'?'regular':['rectangle','diamond'].includes(kind)?'other':'invalid';
    }else if(type==='foot'||type==='turn'){
      const b=number(5,10),h=number(3,7),left=!!number(0,1);
      const x=left?-number(2,4):b+number(2,4),polygon=M.simple('triangle',b,h,0,x);
      const candidates=[[x,0],[left?0:b,0],[left?b*.58:b*.42,0]];
      const index=number(0,2);
      const feet=candidates.slice(index).concat(candidates.slice(0,index));
      geometry={polygon,feet};
      if(type==='foot'){
        given={base:'BC',apex:'A'};choices=['①','②','③'];expected=choices[(3-index)%3];
      }else{
        const unknown=number(0,1)?'h':'area';
        given=unknown==='h'?{b,area:b*h/2}:{b,h};
        expected=unknown==='h'?h:b*h/2;unit=unknown==='h'?'cm':'cm²';
      }
    }else if(type==='twice'){
      const b=number(4,10),[u,v]=[[3,6],[6,3],[4,4],[4,6],[6,4],[2,6],[6,2],[5,5],[8,8],[8,4.8]][number(0,9)];
      const wings=!!number(0,1);
      geometry=R.overlap({b,u,v,wings});
      given={b,u,v,height:+geometry.E[1].toFixed(5),wings};
      unit='cm²';
      expected=b*(u+v-(wings?2:1)*given.height)/2;
    }else throw Error('Unknown template');
    const [level,objective,method,unknown,misconception]=templates[type];
    const q={type,level,objective,method,unknown,misconception,rotate,given,geometry,choices,expected,unit};
    if(!validFigure(q)||!validQuestion(q))throw Error('Invalid 5.1 item');
    return q;
  }
  function validFigure({type,geometry:g,given:d,expected,choices}){
    const near=(a,b)=>Math.abs(a-b)<1e-7;
    if(type==='classify'){
      const info=M.classify(g.polygon);
      if(d.kind!==g.kind||d.side!==g.polygon[1][0])return false;
      const simple=typeof info!=='string'&&!['open','curved'].includes(g.kind);
      return expected===(simple?(info.regular?'regular':'other'):'invalid');
    }
    if(type==='twice'){
      return near(M.distance(g.B,g.C),d.b)&&near(g.A[1],d.u)&&near(g.D[1],d.v)&&near(g.E[1],d.height)&&
        near(expected,d.wings?g.sides.reduce((s,p)=>s+M.area(p),0):M.area(g.outer));
    }
    const [B,C,A]=g.polygon;
    if(type==='foot'){
      const dots=g.feet.map(P=>(P[0]-A[0])*(C[0]-B[0])+(P[1]-A[1])*(C[1]-B[1]));
      return g.feet.every(p=>p[1]===0)&&dots.filter(n=>near(n,0)).length===1&&choices[dots.indexOf(0)]===expected;
    }
    return near(M.distance(B,C),d.b)&&(d.h?near(A[1],d.h)&&near(M.area(g.polygon),expected):
      near(d.area,M.area(g.polygon))&&near(A[1],expected));
  }
  function validQuestion({type,given:d,choices,expected,unit}){
    if(choices&&(!choices.includes(expected)||choices.length!==3||new Set(choices).size!==3))return false;
    if(type==='classify')return kinds.includes(d.kind)&&d.side>0&&d.h>0;
    if(type==='foot')return d.base==='BC'&&d.apex==='A';
    if(type==='turn')return d.b>0&&((d.h>0&&!d.area&&unit==='cm²'&&expected===d.b*d.h/2)||(d.area>0&&!d.h&&unit==='cm'&&expected===2*d.area/d.b));
    return unit==='cm²'&&d.b>0&&d.height>0&&d.height<Math.min(d.u,d.v)&&typeof d.wings==='boolean'&&
      Math.abs(expected-d.b*(d.u+d.v-d.height*(d.wings?2:1))/2)<1e-7;
  }
  const fmt=x=>String(+x.toFixed(6));
  function grade(q,answer){
    if(q.choices)return answer===q.expected;
    // Decimal or simple fraction. Units, when supplied, must match the requested dimension.
    const match=String(answer).trim().match(/^((?:\d+(?:\.\d*)?|\.\d+))(?:\s*[/⁄]\s*(\d+))?\s*(cm(?:²|2)?)?$/i);
    if(!match||match[3]&&match[3].toLowerCase().replace('2','²')!==q.unit)return false;
    const n=+match[1]/(match[2]===undefined?1:+match[2]);
    return Number.isFinite(n)&&Math.abs(n-q.expected)<1e-8;
  }
  function steps(q,T){
    const {type,given:d,unit}=q,value=typeof q.expected==='number'?fmt(q.expected)+' '+unit:q.expected;
    if(type==='classify')return T(...{
      open:['端點未連接，圖形未封閉。','The endpoints do not meet. The boundary is open.'],
      curved:['其中一邊彎曲，多邊形每一邊都要是直線段。','One edge curves. Every side of a polygon must be straight.'],
      crossed:['兩邊相交，沒有形成簡單的封閉邊界。','Two sides cross. The boundary must be simple and closed.'],
      diamond:['四邊相等，內角卻不全相等，所以不是正多邊形。','The four sides are equal but the angles differ. It is not regular.'],
      rectangle:['四角相等，鄰邊長度不同，所以不是正多邊形。','All angles are equal but adjacent sides differ. It is not regular.'],
      square:['四邊等長，四角都是直角。兩項條件同時成立，所以是正多邊形。','Four equal sides and four right angles satisfy both conditions for regularity.']
    }[d.kind]);
    if(type==='foot')return value+' · '+T('垂線必須由 A 到 BC 所在直線。這一次要延長 BC，不能只連到最近的頂點。','From A, meet the line through BC at a right angle. Extend BC beyond the nearest vertex.');
    if(type==='turn')return (d.h?d.b+' × '+d.h+' ÷ 2':d.area+' × 2 ÷ '+d.b)+' = '+value+' · '+
      T('兩份相同的三角形拼成底和高都相同的平行四邊形。','Two copies make a parallelogram with the same base and height.');
    return T('重疊面積','Overlap')+' = '+d.b+' × '+d.height+' ÷ 2 = '+fmt(d.b*d.height/2)+' cm². '+
      T(d.wings?'兩翼不計重疊，扣兩次。':'整幅圖只計重疊一次，扣一次。',d.wings?'Keep neither copy. Subtract twice.':'Keep one copy. Subtract once.')+
      ' '+fmt(d.b*d.u/2)+' + '+fmt(d.b*d.v/2)+' − '+(d.wings?'2 × ':'')+fmt(d.b*d.height/2)+' = '+value;
  }
  function content(q,T){
    const d=q.given;
    if(q.type==='classify'){
      let facts='';
      if(d.kind==='diamond')facts=T('四邊都長 '+d.side+' cm，其中一角小於 90°，鄰角大於 90°。','Each side is '+d.side+' cm. One angle is acute and the next obtuse.');
      if(['square','rectangle'].includes(d.kind))facts=T('四個角均為直角，鄰邊長 ','Four right angles. Adjacent sides measure ')+d.side+' cm '+T('及','and')+' '+d.h+' cm.';
      return [T('怎樣分類這個圖形？','How would you classify this figure?'),facts];
    }
    if(q.type==='foot')return [T('以 BC 為底，哪一條線段是相應的高？','With BC as base, which segment is the height?'),T('在圖上選擇一條線段。','Select a segment on the figure.')];
    if(q.type==='turn')return d.h?[T('求三角形的面積。','Find the area of the triangle.'),'']:[T('求相應的垂直高 x。','Find the perpendicular height x.'),T('面積','Area')+' = '+d.area+' cm²'];
    return [d.wings?T('只求左右兩翼的總面積。','Find the area of the two shaded wings.'):T('求合併後的陰影面積。','Find the area of the shaded union.'),
      T('A、D、E 至 BC 的垂直距離依次為 ','Perpendicular distances from A, D and E to BC are ')+[d.u,d.v,d.height].map(n=>n+' cm').join(', ')+'.'];
  }
  function renderDiagram(svg,q,s,T){
    const {geometry:g,type,given:d}=q;
    const vertices=g.polygon||g.outer;
    const xs=vertices.map(p=>p[0]),ys=vertices.map(p=>p[1]);
    const {pt,poly,line,label,altitude}=R.frame(svg,[Math.min(...xs),0,Math.max(...xs),Math.max(...ys)],q.rotate);
    const mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
    const text=(p,t,dx,dy)=>q.rotate?label(p,t,-dy,dx):label(p,t,dx,dy);
    const ink='#1d3855',fill='#a7dcd4',violet='#6147ac';
    const to=p=>pt(p).join(',');
    let art='';
    if(type==='classify'){
      const p=g.polygon;
      if(d.kind==='open'||d.kind==='curved'){
        const control=[d.side*.56,d.h/2];
        art='<path d="M'+p.map(to).join(' L')+(d.kind==='open'?'':' Q'+to(control)+' '+to(p[0])+'Z')+'" fill="none" stroke="'+ink+'" stroke-width="3"/>';
      }else art=poly(p,d.kind==='crossed'?'none':fill);
    }else if(type==='twice'){
      const {A,B,C,D,E,common}=g;
      art=(d.wings?g.sides.map(p=>poly(p,fill)).join(''):poly(g.outer,fill))+
        line(B,E,ink,true)+line(E,C,ink,true)+line(B,C);
      if(s.checked)art+=poly(common,'#ffca79','#a6500e','fill-opacity=".75"');
      for(const [p,name,x,y] of [[A,'A',0,-19],[B,'B',-14,18],[C,'C',14,18],[D,'D',0,-19],[E,'E',0,-16]])art+=text(p,name,x,y);
      art+=text(mid(B,C),d.b+' cm',0,23);
    }else{
      const [B,C,A]=g.polygon,left=A[0]<0;
      art=poly(g.polygon,fill)+line(B,C)+line([A[0],0],left?B:C,ink,true);
      if(type==='foot'){
        art+=text(B,'B',0,26)+text(C,'C',0,26)+text(A,'A',0,-21);
        if(s.checked)art+=altitude(A,left?1:-1);
        for(const [i,p] of g.feet.entries()){
          const choice=q.choices[i],selected=choice===s.answer;
          const color=s.checked&&choice===q.expected?'#166640':selected?(s.checked?'#a82d48':violet):ink;
          const mark=[p[0]+(A[0]-p[0])*.28,A[1]*.28];
          art+='<g data-pick="'+choice+'" role="button" aria-label="'+T('線段 ','Segment ')+choice+'" tabindex="0" aria-pressed="'+selected+'">'+
            '<polyline points="'+to(A)+' '+to(p)+'" stroke="transparent" stroke-width="20" fill="none"/>'+
            line(A,p,color,!selected)+'<circle cx="'+pt(mark)[0]+'" cy="'+pt(mark)[1]+'" r="13" fill="white" stroke="'+color+'" stroke-width="'+(selected?3:1)+'"/>'+
            label(mark,choice,0,0,color)+'</g>';
        }
      }else{
        art+=altitude(A,left?1:-1)+text(mid(B,C),d.b+' cm',0,23)+text([A[0],A[1]/2],d.h?d.h+' cm':'x',left?-12:12,0);
      }
    }
    svg.innerHTML=art;
  }
  let selected='classify',score=0,attempts=0;
  const drafts={};
  function mount(host,{T,switches}){
    host.dataset.classroomActivity='transfer51';
    host.innerHTML='<div class="head51">'+switches()+'<select aria-label="'+T('選擇題型','Choose a question type')+'">'+
      [['classify',T('基礎 · 分類','Foundation · Classify')],['foot',T('基礎 · 選高','Foundation · Height')],['turn',T('應用 · 轉向','Application · Turn')],['twice',T('挑戰 · 重疊','Challenge · Overlap')]].map(([k,l])=>'<option value="'+k+'">'+l+'</option>').join('')+
      '</select></div><svg></svg><div class="tools51"></div><output aria-live="polite"></output>';
    const svg=host.querySelector('svg'),tools=host.querySelector('.tools51'),out=host.querySelector('output'),sel=host.querySelector('select');
    const session=()=>drafts[selected]??={q:make(selected),answer:'',checked:false};
    const draw=()=>{
      const focused=svg.contains(document.activeElement)?document.activeElement.dataset.pick:null;
      renderDiagram(svg,session().q,session(),T);
      if(focused)svg.querySelector('[data-pick="'+focused+'"]')?.focus({preventScroll:true});
    };
    function render(){
      const s=session(),q=s.q;
      const [prompt,facts]=content(q,T);
      const options={invalid:T('不是多邊形','Not a polygon'),other:T('非正多邊形','Irregular polygon'),regular:T('正多邊形','Regular polygon')};
      sel.value=selected;svg.setAttribute('aria-label',prompt);
      const entry=q.choices?'<div class="band51">'+q.choices.map(c=>'<button data-pick="'+c+'" aria-pressed="'+(s.answer===c)+'" '+(s.checked?'disabled':'')+'>'+(options[c]||c)+'</button>').join('')+'</div>':
        '<label>'+T('答案','Answer')+' ('+q.unit+')<input data-transfer-answer autocomplete="off" inputmode="decimal" '+(s.checked?'disabled':'')+'></label>';
      tools.innerHTML='<span class="hint51">'+T('圖形挑戰得分','Challenge score')+' '+score+' / '+attempts+'</span><h3>'+prompt+'</h3>'+
        (facts?'<p>'+facts+'</p>':'')+entry+'<div class="band51"><button class="primary" data-transfer-check '+(s.checked||!s.answer.trim()?'disabled':'')+'>'+T('提交','Check')+'</button><button data-transfer-next>'+T('下一題','Next')+'</button></div>';
      const input=tools.querySelector('input');if(input)input.value=s.answer;
      out.textContent=s.checked?((s.correct?T('正確。','Correct. '):T('再想想。','Check again. '))+steps(q,T)):'';
      draw();
    }
    function choose(c,where){
      if(session().checked)return;
      session().answer=c;render();
      where.querySelector('[data-pick="'+c+'"]').focus({preventScroll:true});
    }
    sel.onchange=()=>{selected=sel.value;render();};
    tools.oninput=e=>{session().answer=e.target.value;tools.querySelector('[data-transfer-check]').disabled=!e.target.value.trim();};
    svg.onclick=e=>{const target=e.target.closest('[data-pick]');if(target)choose(target.dataset.pick,svg);};
    svg.onkeydown=e=>{if(e.target.dataset.pick&&['Enter',' '].includes(e.key)){e.preventDefault();choose(e.target.dataset.pick,svg);}};
    tools.onclick=e=>{
      const b=e.target.dataset,s=session();
      if(b.pick)choose(b.pick,tools);
      else if('transferCheck'in b&&!s.checked&&s.answer.trim()){
        s.checked=true;attempts++;s.correct=grade(s.q,s.answer);if(s.correct)score++;render();
      }else if('transferNext'in b){
        const last=JSON.stringify(s.q);
        for(let i=0;i<20;i++){delete drafts[selected];if(JSON.stringify(session().q)!==last)break;}
        render();
      }
    };
    render();
    const observer=new ResizeObserver(draw);observer.observe(svg);
    return ()=>observer.disconnect();
  }
  root.TransferLab={mount,templates,make,validFigure,validQuestion,steps,content,grade};
})(typeof window==='undefined'?globalThis:window);
