(function(root){
  'use strict';
  const K=root.Grid101 || require('./grid');
  const G=root.S1Planar;
  const chapter=root.S1Labs?.[10] || require('../../../../assets/s1-chapter-10');
  const {pair,plot,parsePair}=K;
  const equal=(a,b)=>a&&b&&a[0]===b[0]&&a[1]===b[1];
  const types=[['quadrant','name','zero'],['read','plot','axis'],['meet','claim','extend']];
  const location={
    I:['第一象限','Quadrant I'],II:['第二象限','Quadrant II'],
    III:['第三象限','Quadrant III'],IV:['第四象限','Quadrant IV'],
    x:['x 軸上（原點除外）','x-axis except O'],y:['y 軸上（原點除外）','y-axis except O'],O:['原點','Origin']
  };
  const steps=n=>Math.abs(n)+(Math.abs(n)===1?' step':' steps');
  const leftRight=x=>x===0?['不用橫移','stay in the same column']:x>0?
    ['向右 '+x+' 格',steps(x)+' right']:['向左 '+(-x)+' 格',steps(x)+' left'];
  const upDown=y=>y===0?['不用上下移動','stay in this row']:y>0?
    ['向上 '+y+' 格',steps(y)+' up']:['向下 '+(-y)+' 格',steps(y)+' down'];
  const digit=n=>G.number(n);
  function directions([x,y]){
    if(!x && !y)return ['點在兩軸的交點 O，坐標為 (0, 0)。','The axes meet at O, whose coordinates are (0, 0).'];
    const h=leftRight(x),v=upDown(y);
    return [`由 O 出發，${h[0]}，再${v[0]}，到達 ${pair([x,y])}。`,
      `From O, ${h[1]}, then ${v[1]}. This gives ${pair([x,y])}.`];
  }
  function mistake(actual,goal){
    if(!actual)return ['用一對整數作答，兩數以逗號分隔，括號須成對。','Separate two integers with a comma. Use both brackets or neither.'];
    if(!K.inside(actual))return ['讀數超出圖上範圍，請由原點開始數格。','That pair is outside the grid. Count intervals from the origin.'];
    const [x,y]=goal, [a,b]=actual;
    if(a===y&&b===x)return ['兩個分量的次序倒轉了。先寫橫坐標。','The entries have traded places. Write the horizontal coordinate first.'];
    if(a===-x&&x)return ['檢查點在 y 軸左方還是右方，哪邊的橫坐標是負數？','Check which side of the y-axis gives a negative x-coordinate.'];
    if(b===-y&&y)return ['檢查點在 x 軸上方還是下方，哪邊的縱坐標是負數？','Check which side of the x-axis gives a negative y-coordinate.'];
    if(x===a)return ['橫坐標正確。沿同一橫行回到 y 軸，數格距。','Your x-coordinate is right. Follow the row to the y-axis and count intervals.'];
    if(y===b)return ['縱坐標正確。沿同一直列回到 x 軸，數格距。','Your y-coordinate is right. Follow the column to the x-axis and count intervals.'];
    return ['由 O 開始數間隔。相鄰兩個有數字的刻度之間有幾小格？','Count intervals from O. How many small steps separate two numbered ticks?'];
  }

  // Practice owns a separate canvas. It never sends a grip or a keypress to
  // the teacher model. Only pointer-up commits a placement to the draft.
  function mountAnswer(host,u,draft,locked,update){
    let saved=draft, drag=null;
    host.innerHTML=`<div class="g101-answer">
      <div data-grid-answer></div>
      <label>${u.t('落點或輸入坐標','Plot a point or enter a pair')}
      <input type="text" autocomplete="off" autocapitalize="off" placeholder="(x, y)" value="${u.escape(saved)}" ${locked?'readonly':''}></label>
      <span role="status" class="lab-caption"></span></div>`;
    const area=host.querySelector('[data-grid-answer]'), field=host.querySelector('input'), note=host.querySelector('[role=status]');
    function redraw(raw){
      const p=parsePair(raw);
      const show=p&&K.inside(p);
      area.innerHTML=plot(u,{points:show?{A:p}:{},name:['我的落點','My point']});
      note.textContent=!raw||show?'':u.t('請在圖內選一格點或輸入有效整數數對。','Choose a grid point or enter two integers inside the grid.');
    }
    redraw(saved);
    if(locked)return;
    area.tabIndex=0;
    area.setAttribute('role','group');
    area.setAttribute('aria-label',u.t('點按或用方向鍵從 O 移動，Home 回 O','Tap or use arrow keys from O. Home returns to O.'));
    function set(raw){saved=raw;field.value=raw;redraw(raw);update(raw);}
    field.addEventListener('input',()=>{saved=field.value;redraw(saved);update(saved);});
    const read=e=>{
      const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(drag.inverse);
      return K.snap([p.x,p.y]);
    };
    area.addEventListener('pointerdown',e=>{
      if(e.button!==0||drag)return;
      // Replacing the touched SVG can otherwise move focus to the document
      // before Escape reaches the placement surface.
      e.preventDefault();
      area.focus({preventScroll:true});
      drag={id:e.pointerId,inverse:area.querySelector('svg').getScreenCTM().inverse()};
      area.setPointerCapture(e.pointerId);
      const p=read(e);
      if(K.inside(p))redraw(pair(p));
    });
    area.addEventListener('pointermove',e=>{
      if(drag?.id!==e.pointerId)return;
      const p=read(e);
      redraw(K.inside(p)?pair(p):saved);
    });
    function finish(e){
      if(!drag||e.pointerId!==drag.id)return;
      const p=read(e);
      drag=null;
      if(e.type==='pointerup'&&K.inside(p))set(pair(p));
      else redraw(saved);
    }
    for(const event of ['pointercancel','lostpointercapture','pointerup'])area.addEventListener(event,finish);
    area.addEventListener('keydown',e=>{
      if(e.key==='Escape'&&drag){
        e.preventDefault();
        const id=drag.id;
        drag=null;
        if(area.hasPointerCapture(id))area.releasePointerCapture(id);
        redraw(saved);
        return;
      }
      const d={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,1],ArrowDown:[0,-1]}[e.key];
      if(!d&&e.key!=='Home')return;
      e.preventDefault();
      const p=parsePair(saved);
      const next=d?G.add(p&&K.inside(p)?p:[0,0],d):[0,0];
      if(K.inside(next))set(pair(next));
    });
  }

  function build(random,kind){
    const int=(a,b)=>G.integer(random,a,b);
    const pick=list=>list[int(0,list.length-1)];
    const sign=()=>pick([-1,1]);
    const shuffled=values=>{
      const list=values.slice();
      for(let i=list.length-1;i>0;i--){
        const j=int(0,i);
        [list[i],list[j]]=[list[j],list[i]];
      }
      return list;
    };
    const point=()=>[int(-7,7),int(-5,5)];
    const q={kind,retry:true};
    const drawing={points:{}};
    const solution={};
    const hint=['先找 O，再看橫、縱兩軸每一格的值。','Find O first. How much is one step on each axis?'];
    q.hint=hint;
    function choice(options,key){
      q.options=options;
      q.grade=raw=>Array.isArray(raw)&&raw[0]===key[0]&&raw[1]===key[1];
    }
    function readPoint(p,key){
      q.grade=raw=>!!equal(parsePair(raw),p);
      q.diagnose=raw=>mistake(parsePair(raw),p);
      q.solution=directions(p);
      solution.points={...drawing.points,[key]:p};
      solution.guides=key;
      solution.active=key;
    }
    if(kind==='quadrant'){
      const key=pick(Object.keys(location));
      const [dx,dy]={I:[1,1],II:[-1,1],III:[-1,-1],IV:[1,-1],O:[0,0],x:[sign(),0],y:[0,sign()]}[key];
      const p=[int(1,8)*dx,int(1,6)*dy];
      q.prompt=[`A${pair(p)} 在哪裏？`,`Where is A${pair(p)}?`];
      choice(Object.values(location),location[key]);
      q.hint=['留意有沒有分量為零。象限從右上方逆時針編號。','Check for zero entries. Quadrants run anticlockwise from the top right.'];
      q.diagnose=raw=>{
        if(key==='O')return ['兩個分量都是零，兩軸在哪裏相交？','Both entries are zero. Where do the axes meet?'];
        if(!p[0]||!p[1])return ['有一個分量為零。沿哪條軸移動時，它一直保持為零？','One entry is zero. On which axis does that entry stay zero?'];
        const chosen=Object.keys(location).find(k=>location[k][0]===raw?.[0]);
        if(!['I','II','III','IV'].includes(chosen))return ['在坐標軸上的點，兩個分量可以同時不為零嗎？','Can a point on an axis have two nonzero coordinates?'];
        return (chosen==='I'||chosen==='IV')!==(p[0]>0)?
          ['看第一個數的正負。從 O 向左還是向右？','Check the first sign. Is the point left or right of O?']:
          ['看第二個數的正負。點在 x 軸上方還是下方？','Check the second sign. Is the point above or below the x-axis?'];
      };
      const why=key==='O'?['原點在兩軸上，不屬任何象限。','O is on both axes and in no quadrant.']:
        !p[0]||!p[1]?[`${!p[0]?'x':'y'} = 0，點在 ${key} 軸上，不屬任何象限。`,`${!p[0]?'x':'y'} = 0, so the point is on the ${key}-axis, in no quadrant.`]:
        [`由右上方逆時針數，這是${location[key][0]}。`,`Counting anticlockwise from the top right gives ${location[key][1]}.`];
      q.solution=directions(p).map((v,i)=>v+' '+why[i]);
      Object.assign(solution,{points:{A:p},quadrant:'A',index:true});
    }else if(kind==='name'){
      const x=sign()*int(1,5),y=sign()*pick([1,2,3,4,5,6].filter(v=>v!==Math.abs(x)));
      const arr=shuffled([[x,y],[y,x],[-x,y],[x,-y]]);
      const labels=['A','B','C','D'];
      labels.forEach((k,i)=>drawing.points[k]=arr[i]);
      const key=labels[arr.findIndex(p=>equal(p,[x,y]))];
      q.prompt=[`哪個點的坐標是 ${pair([x,y])}？`,`Which point is at ${pair([x,y])}?`];
      const options=labels.map(k=>[k,k]);
      choice(options,options[labels.indexOf(key)]);
      q.diagnose=raw=>mistake(drawing.points[raw?.[0]],[x,y]);
      q.solution=directions([x,y]).map((t,i)=>t+(i?' This is point ':' 即點 ')+key+(i?'.':'。'));
      solution.guides=solution.active=key;
    }else if(kind==='zero'){
      const j=int(0,1),value=int(1,6)*sign(),axis=j?'x':'y';
      const p=j?[value,0]:[0,value],given=j?'('+digit(value)+', □)':'(□, '+digit(value)+')';
      q.prompt=[`A${given} 在 ${axis} 軸上。方格中應填甚麼數？`,`A${given} is on the ${axis}-axis. Which number goes in the box?`];
      q.hint=['想像從 O 沿題目指定的軸移動，哪一個分量保持不變？','Start at O and move along the named axis. Which entry stays unchanged?'];
      q.grade=raw=>/^[+＋−－-]?[0０]+(?:[.．][0０]+)?$/.test(String(raw).trim());
      q.diagnose=()=>['沿這條軸移動，哪一個方向沒有移動？請只填一個數。','Which direction is unchanged on this axis? Enter one number.'];
      q.solution=[`在 ${axis} 軸上，${j?'縱':'橫'}坐標一定是 0，所以 A${pair(p)}。`,`On the ${axis}-axis the ${j?'y':'x'}-coordinate is zero, so A${pair(p)}.`];
      Object.assign(solution,{points:{A:p},quadrant:'A'});
    }else if(kind==='read'||kind==='plot'){
      const p=point();
      if(kind==='read'){
        drawing.points.A=p;
        q.prompt=['寫出圖中 A 的坐標 (x, y)。','Read the coordinates (x, y) of A.'];
      }else{
        q.prompt=[`在圖上標出 A${pair(p)}。可以拖動修正。`,`Plot A${pair(p)} on the grid. Drag to adjust.`];
        q.mountAnswer=mountAnswer;
      }
      readPoint(p,'A');
    }else if(kind==='axis'||kind==='meet'){
      const axis=kind==='axis'?pick(['x','y']):null;
      const p=axis==='x'?[int(-4,4),0]:axis==='y'?[0,int(-3,3)]:[int(-3,3),int(-2,2)];
      const delta=pick([[1,1],[1,2],[2,1]]);
      const d=[delta[0]*sign(),delta[1]*sign()];
      const e=pick([[1,0],[0,1],[d[0],-d[1]],[2,Math.sign(-d[1]*d[0])]]);
      const at=(v,k)=>G.add(p,G.mul(v,k));
      const a=at(d,-int(axis?0:1,Math.abs(d[1])===2&&axis?1:2)),b=at(d,int(1,Math.abs(d[1])===2&&axis?1:2));
      drawing.points={A:a,B:b};
      drawing.edges=['AB'];
      if(axis){
        q.prompt=[`線段 AB 與 ${axis} 軸交於哪一點？寫出坐標。`,`Where does segment AB meet the ${axis}-axis? Give the coordinates.`];
        q.hint=['只追蹤題目指定的軸。交點可以是端點。','Trace only the named axis. An endpoint can count.'];
        readPoint(p,'P');
        const other=K.axis(a,b,axis==='x'?'y':'x');
        q.diagnose=raw=>other.point&&equal(parsePair(raw),other.point)?
          ['你讀的是另一條軸的交點。','You read the crossing with the other axis.']:mistake(parsePair(raw),p);
        q.solution=[`在 ${axis} 軸上，${axis==='x'?'y':'x'} = 0。沿 AB 找到這個位置，得 P${pair(p)}。`,`On the ${axis}-axis, ${axis==='x'?'y':'x'} = 0. Follow AB to that position to get P${pair(p)}.`];
      }else{
        drawing.points.C=at(e,-int(1,2));drawing.points.D=at(e,int(1,2));
        drawing.edges.push('CD');
        q.prompt=['寫出線段 AB 與 CD 的交點坐標。','Read the coordinates where segments AB and CD meet.'];
        q.hint=['找同時在兩段上的點，沿直列和橫行向兩軸投影。','Find the point shared by both segments. Trace its column and row to the axes.'];
        readPoint(p,'P');
        q.solution=[`AB 和 CD 都經過 x = ${digit(p[0])} 這一列與 y = ${digit(p[1])} 這一行的交會處，故 P${pair(p)}。`,
          `Both segments pass through the same column x = ${digit(p[0])} and row y = ${digit(p[1])} at P${pair(p)}.`];
      }
    }else if(kind==='claim'){
      const x=int(-2,2),y=int(-1,1),w=int(3,5),h=int(3,4),offset=pick([0,0,1,2]);
      const A=[x-w,y+h],B=[x-w,y-h],C=[x+w,y-h],D=[x+w,y+h-offset];
      const T=offset?pick([[x,y],B,[x+1,y+1],[x,y+2]]):pick([[x,y],[x,y],[x,y+h],[x+w,y+h]]);
      drawing.points={A,B,C,D,T};drawing.edges=['AB','BC','CD','DA'];
      const on=(a,b)=>G.cross(G.sub(T,a),G.sub(b,a))===0 && G.dot(G.sub(T,a),G.sub(T,b))<=0;
      const ac=on(A,C),bd=on(B,D);
      const reasons=[['不同意，兩條均不經過 T','No, neither passes through T'],['不同意，只有 AC 經過 T','No, only AC passes through T'],['不同意，只有 BD 經過 T','No, only BD passes through T'],['同意，兩條均經過 T','Yes, both pass through T']];
      const key=reasons[Number(ac)+2*Number(bd)];
      choice(shuffled(reasons),key);
      q.prompt=[`有人說對角線 AC、BD 交於 T${pair(T)}。你同意嗎？選出理由。`,`Do diagonals AC and BD meet at T${pair(T)}? Choose the reason.`];
      q.hint=['先在圖上想像連接一對相對頂點，再用另一對查證。','Join one pair of opposite vertices in your mind, then check the other pair.'];
      q.diagnose=raw=>{
        const i=reasons.findIndex(r=>r[0]===raw?.[0]);
        const check=(i%2===1)!==ac?'AC':'BD';
        return [`請再連接 ${check[0]} 和 ${check[1]}，看看線段是否經過 T 的中心。`,`Trace ${check} again. Does the segment pass through the centre of T?`];
      };
      q.solution=[`AC ${ac?'經過':'不經過'} T，BD ${bd?'經過':'不經過'} T。${ac&&bd?'兩個條件都符合，同意。':'必須同時在兩段上，所以不同意。'}`,
        `T is ${ac?'on':'off'} AC and ${bd?'on':'off'} BD. ${ac&&bd?'Both tests pass, so yes.':'Both are required, so no.'}`];
      solution.dashed=['AC','BD'];
    }else if(kind==='extend'){
      // At P two infinite lines cross. One or both finite segments may stop short.
      const p=[int(-2,2),int(-2,2)],u=[sign(),sign()],v=[u[0],-u[1]];
      const a=int(0,1),b=int(0,1);
      const at=(dir,n)=>G.add(p,G.mul(dir,n));
      drawing.points={A:at(u,-int(3,4)),B:at(u,a?-1:int(1,3)),C:at(v,-int(3,4)),D:at(v,b?-1:int(1,3))};
      drawing.edges=['AB','CD'];
      const choices=[['不用延長','Neither'],['只延長 AB','Only AB'],['只延長 CD','Only CD'],['兩段都要延長','Both']];
      choice(shuffled(choices),choices[a+2*b]);
      q.prompt=['要讓 AB 和 CD 相交，哪些線段必須延長？','Which segments must be extended for AB and CD to meet?'];
      q.hint=['沿每段走到端點。端點以外的部分已經畫出來嗎？','Follow each segment to its end. Is the part beyond it drawn?'];
      q.diagnose=()=>['分開檢查 B 和 D，哪一段在到達交會處之前便停了？','Check B and D separately. Does either segment stop before the crossing?'];
      solution.points={...drawing.points,P:p};
      solution.dashed=[...(a?['BP']:[]),...(b?['DP']:[])];
      q.solution=[`兩條直線在 P${pair(p)} 相交。AB ${a?'只到 B，須延長':'已經過 P'}，CD ${b?'只到 D，須延長':'已經過 P'}。`,
        `The lines meet at P${pair(p)}. AB ${a?'stops at B before P':'already reaches P'} and CD ${b?'stops at D before P':'already reaches P'}.`];
    }else throw Error('Unknown coordinate task');
    if(Object.keys(drawing.points).length) q.figure=u=>plot(u,drawing);
    q.solutionHtml=u=>'<div class="g101-solution"><p>'+u.escape(u.text(q.solution))+'</p>'+plot(u,{...drawing,...solution})+'</div>';
    return q;
  }
  function practice(random,level=0){return build(random,types[level][Math.floor(random()*3)]);}
  chapter.sections[0].practice=practice;
  if(typeof module!=='undefined'&&module.exports)module.exports={types,build,practice};
})(globalThis);
