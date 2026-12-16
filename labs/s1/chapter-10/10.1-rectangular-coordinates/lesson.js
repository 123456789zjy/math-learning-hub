/* S1 10.1. The classroom stores givens and attempts. The grid and disclosures
   are redrawn from them; an inferred intersection is never a snapped input. */
(function(root){
  'use strict';
  const G=root.Grid101 || require('./grid');
  const chapter=root.S1Labs?.[10] || require('../../../../assets/s1-chapter-10');
  const labels={
    I:['第一象限','Quadrant I'], II:['第二象限','Quadrant II'],
    III:['第三象限','Quadrant III'], IV:['第四象限','Quadrant IV'],
    x:['x 軸','x-axis'], y:['y 軸','y-axis'], O:['原點，兩軸交會','Origin on both axes']
  };
  const vertices=['A','B','C','D'];
  const sides=['AB','BC','CD','DA'];
  const equal=(a,b)=>!!a&&!!b&&a[0]===b[0]&&a[1]===b[1];
  const orient=([x,y],[a,b],[c,d])=>(a-x)*(d-y)-(b-y)*(c-x);
  const onSegment=(a,b,t)=>!orient(a,b,t)&&t.every((n,i)=>(n-a[i])*(n-b[i])<=0);
  const grips=ids=>Object.fromEntries(ids.map(k=>[k,k.toLowerCase()]));
  const toggle=(u,k,zh,en)=>u.reveal(k,[zh,en],[zh,en]);
  const row=html=>'<div class="s101-row">'+html+'</div>';
  const result=html=>html?'<div class="s101-result" data-coordinate-result data-lab-result>'+html+'</div>':'';
  const notice=html=>'<div class="s101-warning" role="status">'+html+'</div>';
  const math=html=>'<span class="math">'+html+'</span>';
  const named=(name,point)=>math('<i>'+name+'</i> '+G.pair(point));
  const options=(u,key,current,choices)=>row(choices.map(([id,name])=>u.button(key,name,id,id===current)).join(''));
  const choose=(s,u,ids)=>options(u,'point',s.active,ids.map(k=>[k,k]));
  function layout(question,plot,tools,answers='',editor=''){
    return '<div class="s101"><div class="s101-plot">'+plot+(editor?result(answers):'')+'</div><div class="s101-tools">'+
      '<p class="s101-question">'+question+'</p>'+tools+(editor?'':result(answers))+editor+'</div></div>';
  }

  // Point editing is shared by all four tasks. Whole-grid movement uses
  // exactly the same limits for a pointer, the keyboard and numeric entry.
  const bounds=s=>s.mode==='group'?[4,3]:[8*(s.step||1),6*(s.step||1)];
  const legal=(s,p)=>!!p&&p.every((v,i)=>Number.isSafeInteger(v)&&Math.abs(v)<=bounds(s)[i]&&v%(s.step||1)===0);
  function available(s){
    if(s.mode==='group')return ['P'];
    if(s.mode==='free')return s.target==='both'?vertices:['A','B'];
    if(s.mode==='plot')return vertices;
    if(s.mode==='seats')return [];
    if(s.mode==='claim')return [...vertices,'T'];
    return s.mode==='connect'?['A','B','C']:['A'];
  }
  const clean=({invalid,...s})=>s;
  function setPoint(s,id,p){
    if(!available(s).includes(id)||!legal(s,p))return s;
    const field=s.mode==='group'?'group':'points';
    if(equal(s[field][id],p))return s.invalid?clean(s):s;
    return {...clean(s),[field]:{...s[field],[id]:p}};
  }
  function current(s){
    return s.mode==='group'?s.group.P:s.points[s.active];
  }
  function edit(s,k,v){
    if(k==='point'){
      return !available(s).includes(v)||v===s.active?s:{...clean(s),active:v};
    }
    if(!['coords','x','y','goal'].includes(k)||s.mode==='seats')return s;
    if(k==='goal'&&s.mode!=='plot')return s;
    const old=current(s);
    const p=k==='x'||k==='y' ? old&&G.parsePair(k==='x'?v+','+old[1]:old[0]+','+v) : G.parsePair(v);
    if(!legal(s,p))return {...s,invalid:{field:k,draft:String(v)}};
    if(k==='goal')return equal(p,s.cards[s.active])?clean(s):{...clean(s),cards:{...s.cards,[s.active]:p}};
    return setPoint(s,s.active,p);
  }
  const precise=u=>toggle(u,'precise','精確設定','Set point');
  function editor(s,u){
    if(!u.visible('precise'))return '';
    const p=current(s),m=bounds(s),step=s.step||1,id=s.active;
    const input=(key,value,label)=>{
      const bad=s.invalid?.field===key;
      const text=bad?s.invalid.draft:value;
      return '<input class="math-input" data-lab-control="'+key+'" type="text" aria-label="'+u.escape(label)+
        '" autocomplete="off" spellcheck="false" value="'+u.escape(text)+'"'+(bad?' aria-invalid="true"':'')+'>';
    };
    const coord=(key,i)=>{
      const desc=u.t(id+' 的 '+key+' 坐標',key+'-coordinate of '+id);
      return '<div class="s101-component"><i>'+key+'</i><input type="range" min="'+(-m[i])+'" max="'+m[i]+
        '" aria-label="'+u.escape(desc)+'" step="'+step+'" value="'+p[i]+'" data-lab-control="'+key+'">'+
        input(key,p[i],desc)+'</div>';
    };
    const pair=(key,name,value)=>'<label>'+name+input(key,value,name)+'</label>';
    const given=s.mode==='plot'?pair('goal',u.t('題卡','Target')+' '+id,G.pair(s.cards[id])):'';
    const error=s.invalid?notice(u.t('未採用。請輸入整格坐標。','Not applied. Use whole grid steps.')+
      ' '+math('−'+m[0]+' ≤ x ≤ '+m[0])+', '+math('−'+m[1]+' ≤ y ≤ '+m[1])+
      (step===2?' '+u.t('兩數均須為偶數。','Both must be even.'):'')+
      (p?' '+u.t('圖上仍是','Still at')+' '+named(id,p):'')):'';
    return '<div class="s101-editor">'+pair('coords',id+' (x, y)',p?G.pair(p):'')+
      (p?coord('x',0)+coord('y',1):'')+given+error+'</div>';
  }
  function dragId(s,key){
    if(key==='board'&&s.mode==='plot')return s.active;
    if(key==='cross'&&s.mode==='group')return 'P';
    return key.toUpperCase();
  }
  const common={
    reset(){return this.initial();},
    resultKeys:['projection','position','location','index','coordinates','meet','column','row','compare','grid','check'],
    clearRevealsOnChange:(a,b)=>a.mode!==b.mode||a.target!==b.target||
      (b.mode==='plot'&&(a.active!==b.active||a.cards!==b.cards)),
    recordChange:(a,b)=>!b.invalid&&['step','points','group','slope','mode','target','cards','rank','seat','links'].some(k=>a[k]!==b[k]),
    restore:saved=>clean(saved),
    cancelSelection:s=>s.invalid?clean(s):s,
    move(s,key,xy){
      const id=dragId(s,key),next=setPoint(s,id,G.snap(xy,s.step));
      // Follow the handle being inspected, including a return to its starting
      // cell. During plotting the active card (and its clues) stays selected.
      return next===s||s.mode==='plot'||id===s.active?next:{...next,active:id};
    },
    tap(s,key,xy){
      // Any grid tap in the plotting task places the selected card, even
      // at another point. Only a drag moves an existing point independently.
      if(s.mode==='plot')return setPoint(s,s.active,G.snap(xy));
      return edit(s,'point',dragId(s,key));
    },
    dropAt(key,xy,s){
      const p=G.snap(xy,s.step);
      // A trip back to the starting cell should not consume an undo step.
      // Keep taps on a different handle usable for selection or plotting.
      return legal(s,p)&&!(dragId(s,key)===s.active&&equal(current(s),p));
    }
  };

  function location(p,u){
    const key=chapter.quadrant(p);
    const cond=(n,k)=>'<i>'+k+'</i> '+(n>0?'&gt;':n<0?'&lt;':'=')+' 0';
    const note=(!p[0]||!p[1])?' · '+u.t('不屬任何象限','No quadrant'):'';
    return '<div>'+u.text(labels[key])+note+'</div>'+math(cond(p[0],'x')+', '+cond(p[1],'y'));
  }
  const read={
    ...common,title:['坐標與象限','Point and quadrant'],
    initial:()=>({mode:'single',step:1,active:'A',points:{A:[3,-2],B:[-4,-2],C:[-2,3]}}),
    act(s,k,v){
      if(k==='step'){
        const step=s.step===1?2:1;
        const points=Object.fromEntries(Object.entries(s.points).map(([id,p])=>[id,p.map(n=>n*step/s.step)]));
        return {...clean(s),step,points};
      }
      if(k==='connect'||k==='swap')return {...clean(s),mode:s.mode===k?'single':k,active:'A'};
      return edit(s,k,v);
    },
    render(s,u){
      const {A,B,C}=s.points,swap=s.mode==='swap',join=s.mode==='connect';
      const flipped=[A[1],A[0]],fits=G.inside(flipped,s.step),active=s.active;
      const points=join?s.points:swap&&fits?{A,'A′':flipped}:{A};
      const question=swap?u.t('交換兩個數，甚麼時候兩點重合？','Swap the numbers. When do the points coincide?'):
        join?u.t('拖動一個頂點，何時不能圍成三角形？','Drag one vertex. When is there no triangle?'):
          u.t('向左拖一格，橫坐標一定變成負數嗎？','Drag A one cell left. Must its x-coordinate become negative?');
      const plot=G.plot(u,{name:['拖點讀坐標','Drag a point to read its coordinates'],points,active,step:s.step,
        grips:grips(available(s)),secondary:'A′',edges:join?['AB','BC','CA']:[],
        guides:u.visible('projection')?active:null,quadrant:u.visible('location')?active:null,index:u.visible('index')});
      let tools=(join?choose(s,u,available(s)):'')+
        row(toggle(u,'projection','投影線','Guides')+toggle(u,'position','讀坐標','Coordinates')+
          toggle(u,'location','判位置','Location')+toggle(u,'index','象限編號','Quadrants'))+
        row(u.button('swap',['交換兩數','Swap'],'toggle',swap)+u.button('connect',['連接三點','Join three points'],'toggle',join))+
        row(u.button('step',['換尺 · 每格 '+s.step,'Scale · '+s.step+' per cell'],'toggle',s.step===2)+precise(u));
      if(swap&&!fits)tools+=notice(u.t('交換後超出圖框。把 A 向 y 軸移近。','The swapped point is off the grid. Move A closer to the y-axis.'));
      if(join&&!orient(A,B,C))tools+=notice(u.t('有點重合或三點共線，不能圍成三角形。','Coincident or collinear points do not form a triangle.'));
      let work='';
      if(u.visible('position')){
        work='<div class="s101-read">'+named(active,points[active])+(swap?named('A′',flipped):'')+'</div>';
        if(swap&&equal(A,flipped))work+=u.t('兩個分量相等，兩點重合。','Equal components give the same point.');
      }
      if(u.visible('location'))work+=location(points[active],u);
      return layout(question,plot,tools,work,editor(s,u));
    }
  };

  function grouped(s){
    const [x,y]=s.group.P,d=s.slope*3;
    return {A:[x-4,y],B:[x+4,y],C:[x-3,y-d],D:[x+3,y+d]};
  }
  const cases=[
    {A:[-4,-2],B:[2,4],C:[-4,4],D:[2,-2]},
    {A:[-4,0],B:[2,0],C:[0,0],D:[4,0]},
    {A:[-3,-3],B:[5,1],C:[-2,-2],D:[4,4]}
  ];
  function crossing(s){
    const {A,B,C,D}=s.mode==='group'?grouped(s):s.points;
    return s.target==='both'?G.meet(A,B,C,D):G.axis(A,B,s.target);
  }
  function reason(u,h,s){
    const {A,B,C,D}=s.points;
    if(h.kind==='invalid')return u.t('端點重合了，請先移開其中一端。','Separate the coincident endpoints first.');
    if(h.kind==='overlap')return s.target==='both'?
      u.t('兩段有一段重疊，交點不唯一。','The segments overlap. More than one point is common.'):
      u.t('整段 AB 在所選的軸上，交點不唯一。','All of AB lies on this axis. There is no single crossing.');
    if(s.target!=='both')return u.t('A 和 B 在軸的同一側，線段不到達該軸。','A and B are on the same side of the axis. AB does not reach it.');
    if(orient(A,B,C)===orient(A,B,D))return !orient(A,B,C)?
      u.t('兩段在同一直線上，中間仍有空隙。','The segments lie on one line with a gap between them.'):
      u.t('兩段互相平行，沒有公共點。','The segments are parallel with no common point.');
    return u.t('要延長才相遇，兩條線段沒有公共點。','Only extensions meet. The segments have no common point.');
  }
  const lines={
    ...common,title:['線段與交點','Intersections'],
    initial:()=>({mode:'group',group:{P:[1,1]},active:'P',slope:1,target:'both',example:-1,points:null}),
    act(s,k,v){
      if(k==='mode'&&v!==s.mode){
        if(v==='free')return {...clean(s),mode:v,active:'A',points:s.points||grouped(s)};
        if(v==='group')return {...clean(s),mode:v,active:'P',target:'both'};
      }
      if(k==='slope'&&s.mode==='group'&&Math.abs(Number(v))===1)return {...clean(s),slope:Number(v)};
      if(s.mode==='free'){
        if(k==='target'&&['x','y','both'].includes(v)&&v!==s.target)
          return {...clean(s),target:v,active:vertices.slice(0,2).includes(s.active)?s.active:'A'};
        if(k==='example'){
          const example=(s.example+1)%cases.length;
          return {...clean(s),points:cases[example],example,active:'A'};
        }
        if(k==='copy')return {...clean(s),points:grouped(s),active:'A'};
      }
      return edit(s,k,v);
    },
    clearRevealsOnChange:(a,b)=>a.mode!==b.mode||a.target!==b.target||a.example!==b.example,
    render(s,u){
      const free=s.mode==='free',both=s.target==='both';
      const pts=free?s.points:grouped(s),h=crossing(s);
      const reveal=u.visible('meet')||u.visible('projection')||u.visible('coordinates');
      const visible=h.kind==='one'&&reveal;
      const points=both?{...pts}:{A:pts.A,B:pts.B};
      if(visible||!free)points.P=h.point;
      const plot=G.plot(u,{name:['找線段的公共點','Find a point on both objects'],points,active:s.active,
        grips:free?grips(available(s)):{P:'cross'},edges:both?['AB','CD']:['AB'],
        quiet:visible?null:'P',mark:reveal?h.overlap:null,guides:visible&&u.visible('projection')?'P':null});
      const question=free?(both?u.t('只移動一個端點，兩段仍有公共點嗎？','Move one endpoint. Do the segments still meet?'):
        u.t('拖動 A 或 B，線段 AB 在哪裏碰到指定的軸？','Drag A or B. Where does AB meet the chosen axis?')):
        u.t('拖動交會處。怎樣確認它同時在兩段上？','Drag the crossing. How can you check it lies on both segments?');
      const tools=options(u,'mode',s.mode,[['group',['整組示例','Together']],
        ['free',!free&&s.points?['續編端點','Resume']:['移動端點','Endpoints']]])+
        (free?options(u,'target',s.target,[['both','AB & CD'],['x','AB & '+u.text(labels.x)],['y','AB & '+u.text(labels.y)]])+
          choose(s,u,available(s)):u.select('slope',['斜線方向','Slant direction'],s.slope,[[1,['向右上','Rising']],[-1,['向右下','Falling']]]))+
        row(toggle(u,'meet','找公共點','Mark')+toggle(u,'projection','投影線','Guides')+toggle(u,'coordinates','讀交點','Read P'))+
        row(precise(u)+(free?u.button('example',['換例','Next'])+u.button('copy',['複製整組','Copy pair']):''));
      let work='';
      if(reveal&&h.kind!=='one')work=reason(u,h,s);
      if(visible&&u.visible('coordinates'))work=math('<i>P</i> '+h.exact);
      return layout(question,plot,tools,work,editor(s,u));
    }
  };

  const decks=[
    {A:[-4,2],B:[0,-3],C:[5,-1],D:[2,4]},
    {A:[0,-4],B:[5,1],C:[-1,5],D:[-5,0]},
    {A:[-6,-1],B:[-2,4],C:[3,3],D:[6,-2]}
  ];
  function feedback(u,p,q){
    if(!p)return u.t('空心圈是題卡的位置。點格線交會處試放。','The ring marks the target. Tap a grid point to try.');
    if(equal(p,q))return u.t('兩個分量都符合。','Both components match.');
    if(p[0]===q[1]&&p[1]===q[0])return u.t('兩個數調換了次序。哪一個指定直列？','The numbers are reversed. Which one picks the column?');
    const miss=['x','y'].flatMap((k,i)=>{
      if(p[i]===q[i])return [];
      return [k+' '+(Math.abs(p[i])===Math.abs(q[i])?u.t('符號相反','opposite sign'):u.t('讀數不同','different value'))];
    });
    return miss.join(' · ');
  }
  function seatPlan(s,u,tabs){
    const grid=u.visible('grid'),letter=n=>'ABCDE'[n-1];
    const chosen=s.seat&&s.rank;
    const describe=(r,c)=>u.t(letter(r)+' 排 '+c+' 號','Row '+letter(r)+', seat '+c);
    let seats='';
    for(let r=5;r>=1;r--){
      seats+=u.button('rank',grid?String(r):letter(r),r,s.rank===r);
      for(let c=1;c<=5;c++){
        const focus=s.rank===r&&s.seat===c;
        seats+='<button type="button" data-lab-action="place" data-value="'+r+c+'" aria-label="'+u.escape(describe(r,c))+
          '" aria-pressed="'+focus+'" class="s101-chair'+(s.rank===r?' in-row':'')+(s.seat===c?' in-col':'')+'"><span></span></button>';
      }
    }
    seats+='<span class="math">'+(grid?'O':'')+'</span>';
    for(let c=1;c<=5;c++)seats+=u.button('seat',String(c),c,c===s.seat);
    const plot='<div class="s101-seats'+(grid?' s101-grid':'')+'">'+seats+'</div>';
    const ask=u.t('只知道排數，能找到唯一座位嗎？','Does a row alone identify one seat?');
    const guide=u.t('選側邊的排，再選下方的座號。','Choose a row at the side and a seat number below.');
    const tip=chosen?describe(s.rank,s.seat):
      s.rank?u.t('這排有五個座位，還欠哪個線索？','Five seats fit. What clue is missing?'):
        s.seat?u.t('每排都有這個號碼。','Every row has this number.'):guide;
    const tools=tabs+'<div class="s101-seat-info">'+tip+'</div>'+
      row(u.button('place',['C 排 2 號','C2'],'32')+u.button('place',['B 排 3 號','B3'],'23')+u.button('place',['清除','Clear'],'00'))+
      row(toggle(u,'grid','對照格點','Match to grid'));
    const work=grid?u.t('向右讀座號，向上讀排數。','Read the seat to the right and the row upwards.')+
      (chosen?'<div>'+math(G.pair([s.seat,s.rank]))+'</div>':''):'';
    return layout(ask,plot,tools,work);
  }
  const cards={
    ...common,title:['按坐標畫點','Plot points'],
    initial:()=>({mode:'plot',cards:decks[0],deck:0,points:{},active:'A',rank:0,seat:0,links:'none'}),
    act(s,k,v){
      if(k==='mode'&&v!==s.mode&&['plot','seats'].includes(v))return {...clean(s),mode:v};
      if(s.mode==='seats'){
        if(k==='place'&&/^(?:00|[1-5]{2})$/.test(v))return {...s,rank:Number(v[0]),seat:Number(v[1])};
        if((k==='rank'||k==='seat')&&/^[1-5]$/.test(v))return {...s,[k]:s[k]===Number(v)?0:Number(v)};
        return s;
      }
      if(k==='links'&&['none','cross','loop'].includes(v))return {...s,links:v};
      if(k==='clear'&&s.points[s.active]){
        const points={...s.points};
        delete points[s.active];
        return {...clean(s),points};
      }
      if(k==='deck'){
        const deck=(s.deck+1)%decks.length;
        return {...clean(s),deck,cards:decks[deck],active:'A',points:{},links:'none'};
      }
      return edit(s,k,v);
    },
    render(s,u){
      const tabs=options(u,'mode',s.mode,[['plot',['坐標卡','Point cards']],['seats',['從座位開始','Seats']]]);
      if(s.mode==='seats')return seatPlan(s,u,tabs);
      const id=s.active,q=s.cards[id],p=s.points[id],show=u.visible('compare');
      const plot=G.plot(u,{name:['點格線交會處放下所選的點','Tap a grid point to place the selected card'],tap:'board',
        column:u.visible('column')?q[0]:null,row:u.visible('row')?q[1]:null,
        points:show?{...s.points,[id+'′']:q}:s.points,active:id,secondary:id+'′',
        grips:grips(Object.keys(s.points)),edges:s.links==='loop'?sides:s.links==='cross'?['AB','CD']:[]});
      const hand=vertices.map(k=>u.button('point',k+' '+G.pair(s.cards[k]),k,k===id)).join('');
      const tools=tabs+'<div class="s101-cards">'+hand+'</div>'+
        row(toggle(u,'column','看直列','Column')+toggle(u,'row','看橫行','Row')+toggle(u,'compare','比對','Check'))+
        options(u,'links',s.links,[['none',['不連線','Points']],['cross','AB & CD'],['loop',['圍四邊','Sides']]])+
        row(u.button('clear',u.t('移除','Clear')+' '+id)+u.button('deck',['換組','New'])+precise(u));
      const ask=u.t('選卡後點格線交會處。第一個數決定甚麼？','Pick a card and tap a grid point. What does the first number fix?');
      const work=show?(p?'<div>'+u.t('已放','Placed')+' '+named(id,p)+'</div>':'')+feedback(u,p,q):'';
      return layout(ask,plot,tools,work,editor(s,u));
    }
  };

  // A convex figure is required in this particular task. Testing T is
  // independent of the floating-point position used to draw the true crossing.
  function claim({A,B,C,D,T}){
    const vs=[A,B,C,D];
    if(vs.some((a,i)=>vs.slice(0,i).some(b=>equal(a,b))))return {error:'duplicate'};
    const turns=vs.map((a,i)=>Math.sign(orient(a,vs[(i+1)%4],vs[(i+2)%4])));
    if(turns.includes(0))return {error:'flat'};
    if(turns.some(n=>n!==turns[0])){
      const crossed=G.meet(A,B,C,D).kind==='one'||G.meet(B,C,D,A).kind==='one';
      return {error:crossed?'crossed':'concave'};
    }
    return {ac:onSegment(A,C,T),bd:onSegment(B,D,T),intersection:G.meet(A,C,B,D)};
  }
  const reasonShape={
    duplicate:['有頂點重合。','Two vertices coincide.'],flat:['三個頂點共線。','Three vertices are collinear.'],
    crossed:['對邊交叉。','Opposite sides cross.'],concave:['這是凹四邊形。','This quadrilateral is concave.']
  };
  const diagonal={
    ...common,title:['驗證對角線','Check a claim'],
    initial:()=>({mode:'claim',points:{A:[-4,4],B:[-4,-4],C:[4,-4],D:[4,4],T:[1,-1]},active:'T'}),
    act:edit,
    render(s,u){
      const h=claim(s.points),mark=!h.error&&(u.visible('meet')||u.visible('coordinates'));
      const check=!h.error&&u.visible('check');
      const plot=G.plot(u,{name:['四個頂點和待查驗的點 T','Four vertices and a proposed intersection T'],
        points:mark?{...s.points,P:h.intersection.point}:s.points,grips:grips(available(s)),active:s.active,
        edges:u.visible('sides')?sides:[],dashed:['AC','BD'].filter(k=>u.visible(k.toLowerCase()))});
      const ask=u.t('同學說 AC 和 BD 在 T 相交。你先查哪一條？','A classmate says AC and BD meet at T. Which would you check first?');
      let tools=choose(s,u,available(s))+row(toggle(u,'sides','圍四邊','Sides')+toggle(u,'ac','連 AC','Join AC')+toggle(u,'bd','連 BD','Join BD'))+
        row(toggle(u,'check','檢查 T','Test T')+toggle(u,'meet','真交點','Mark P')+toggle(u,'coordinates','讀交點','Read P'))+
        row(precise(u));
      if(h.error)tools+=notice(u.text(reasonShape[h.error])+' '+u.t('本題請按 ABCD 圍成凸四邊形。','For this task, make ABCD convex in that order.'));
      let work='';
      if(check){
        const line=(id,pass)=>'<span class="s101-test" data-pass="'+pass+'">'+id+' '+(pass?u.t('經過 T','contains T'):u.t('不經過 T','misses T'))+'</span>';
        work=row(line('AC',h.ac)+line('BD',h.bd))+
          (h.ac&&h.bd?u.t('同意。T 同時在兩條對角線上。','Agreed. Both diagonals contain T.'):
            u.t('不同意。只要一條不經過 T，已足以否定。','Disagree. One miss is enough to refute the claim.'));
      }
      if(mark&&u.visible('coordinates'))work+='<div>'+math('<i>P</i> '+h.intersection.exact)+'</div>';
      return layout(ask,plot,tools,work,editor(s,u));
    }
  };
  chapter.sections[0].modules=[read,lines,cards,diagonal];
  if(typeof module!=='undefined'&&module.exports)module.exports={read,lines,cards,diagonal,grouped,crossing,claim,feedback};
})(globalThis);
