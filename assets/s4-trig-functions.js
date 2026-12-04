(function(root){
  'use strict';
  const T=root.S4LineTools,Q=root.S4TrigCircle,H=root.S4TrigGraphs,{b}=T;
  const specs=[
    ['rotation-and-quadrants',b('旋轉角與象限','Angles of rotation and quadrants'),[Q.rot]],
    ['coordinate-ratios',b('任意角的三角比','Trigonometric ratios of any angle'),[Q.ratios]],
    ['reduction-identities',b('三角恆等式','Reduction identities'),[Q.reductions(),Q.reductions(true)]],
    ['trigonometric-graphs',b('三角函數的圖像','Graphs of trigonometric functions'),[H.trace,H.extrem]],
    ['graphical-solutions',b('圖解三角方程','Solving trigonometric equations graphically'),[H.ruler]],
    ['algebraic-solutions',b('代數法解三角方程','Solving trigonometric equations algebraically'),[H.algebra(),H.algebra(true)]]
  ];
  const norm=s=>String(s).normalize('NFKC').trim().toLowerCase().replace(/[−–]/g,'-').replace(/[°\s]/g,'');
  const num=s=>{const v=T.q(norm(s));return v?T.val(v):NaN;};
  function angleSet(s){const v=norm(s).replace(/^\{(.*)\}$/,'$1');if(['∅','none','無','空集','無解','{}'].includes(norm(s)))return [];return v.split(/[,，;、]/).map(num).sort((a,b)=>a-b);}
  const rounded=x=>Math.round(x*10)/10,degField=b('所有角度（用逗號分隔；無解填 ∅）','All angles (comma-separated; enter ∅ for no solution)');
  const checkSet=(s,xs)=>{const given=angleSet(s),key=[...new Set(xs)].sort((a,b)=>a-b);return given.length===key.length&&given.every((n,i)=>Math.abs(n-key[i])<1e-7);};
  function question(section,rng,level){
    const pick=a=>T.pick(rng,a),rand=(a,b)=>T.rnd(rng,a,b),std=pick([0,30,45,60,90,120,135,150,180,210,225,240,270,300,315,330]),delta=rand(-4,4),a=std+360*delta;
    let fields=[],answer=[],prompt,hint,solution,figure,custom,fieldChoices;
    if(section===1){
      const z=Q.zone(a),loc=b('終邊位置','Terminal location');
      figure=u=>Q.circle({a},u,{free:false});
      if(level===0){fields=[loc];answer=[z];prompt=b('θ = '+a+'°。終邊在哪個象限或坐標軸？','For θ = '+a+'°, identify the quadrant or axis.');fieldChoices=[['I','II','III','IV','+x','+y','−x','−y'].map(v=>[v,v])];}
      else{const lo=level===1?-360:360*rand(-5,4),hi=lo+360;
        fields=[b('有向角（°）','Signed angle (°)')];answer=[lo+std];
        prompt=b('從 '+a+'° 的終邊出發，找出 '+lo+'° ≤ θ < '+hi+'° 中的同終邊角。','Find the angle coterminal with '+a+'° in '+lo+'° ≤ θ < '+hi+'°.');
        if(level===2){fields.push(b('由原角到目標的有向整圈數','Signed turns from original to target'));answer.push((lo+std-a)/360);}}
      hint=b('每整圈是 360°。坐標軸上的射線有自己的位置。','Each full turn is 360°. A ray on an axis has its own location.');
      solution=b('把整圈移除，得 '+std+'°，終邊在 '+z+'。答案為 '+answer.join(', ')+'。','Removing complete turns leaves '+std+'°, at '+z+'. Answer: '+answer.join(', ')+'.');
    }else if(section===2){
      const triple=pick([[3,4,5],[5,12,13],[8,15,17],[7,24,25],[0,1,1],[1,0,1]]),sx=pick([-1,1]),sy=pick([-1,1]),x=sx*triple[0],y=sy*triple[1],f=pick(['sin','cos','tan']),k=rand(1,4);
      const exact=(n,d)=>d===0?'undefined':T.str(T.div(n,d)),ratio=exact(f==='cos'?x:y,f==='tan'?x:triple[2]);
      if(level<2){
        figure=u=>Q.circle({a:Math.atan2(y,x)*180/Math.PI},u,{free:false});
        fields=[b('比值（無定義可填 undefined）','Ratio (enter undefined if undefined)')];answer=[ratio];
        prompt=b('終邊通過 P('+k*x+', '+k*y+')。'+(level?'若 P 到原點距離加倍，方向不變，':'')+'求 '+f+' θ。','The terminal ray passes through P('+k*x+', '+k*y+'). '+(level?'Double its distance from the origin on the same ray. ':'')+'Find '+f+' θ.');
        custom=xs=>ratio==='undefined'?['undefined','無定義'].includes(norm(xs[0])):T.eq(xs[0],ratio);
      }else{
        const [xx,yy,rr]=pick([[3,4,5],[5,12,13],[8,15,17]]),yySigned=yy*sy;
        prompt=b('已知 sin θ = '+exact(yySigned,rr)+'。求 cos θ 的所有可能值。','Given sin θ = '+exact(yySigned,rr)+', give every possible value of cos θ.');
        fields=[b('兩個比值，以逗號分隔','Both ratios, comma-separated')];answer=[exact(-xx,rr)+', '+exact(xx,rr)];custom=xs=>checkSet(xs[0],[-xx/rr,xx/rr]);}
      hint=b('用 x、y 和到原點的距離寫出比值。只知道 y 的符號時，x 可以正或負。','Use x, y and radial distance. The sign of y alone leaves two possible signs for x.');
      solution=b('從 sin θ = y/r、cos θ = x/r、tan θ = y/x 得 '+answer+'。','Using sin θ = y/r, cos θ = x/r and tan θ = y/x gives '+answer+'.');
    }else if(section===3){
      const op=rand(0,Q.ops.length-1),f=pick(['sin','cos']),coord=Q.mapped(op),rule=coord[f==='sin'?1:0],n=Q.ops[op][0]*a+Q.ops[op][1];
      fields=[b('化簡結果','Reduced expression')];answer=[rule];fieldChoices=[['sin θ','−sin θ','cos θ','−cos θ'].map(x=>[x,x])];
      prompt=b('利用對應射線，化簡 '+f+'('+Q.ops[op][2]+')。','Use the corresponding ray to reduce '+f+'('+Q.ops[op][2]+').');
      figure=u=>Q.circle({a},u,{free:false,counter:n});
      if(level>0){fields.push(b('變換前坐標的哪一項決定符號？','Which original coordinate determines the sign before the leading sign?'));answer.push(rule.includes('sin')?'y':'x');fieldChoices.push([['x','x'],['y','y']]);}
      if(level===2){fields.push(b('θ = '+a+'° 時，變換後的 tan 有定義嗎？','At θ = '+a+'°, is the transformed tangent defined?'));answer.push(Q.trig('tan',n)===null?'no':'yes');fieldChoices.push([['yes',b('有','Yes')],['no',b('沒有','No')]]);}
      hint=b('先寫出橙色點的 (x′, y′)。cos 讀橫坐標，sin 讀縱坐標。','Write down (x′, y′) on the orange ray. Cosine reads x′ and sine reads y′.');
      solution=b('坐標變成 ('+coord.join(', ')+')。tan 需要 x′ ≠ 0。','The coordinate map gives ('+coord.join(', ')+'). Tangent requires x′ ≠ 0.');
    }else if(section===4){
      const f=pick(['sin','cos','tan']),bias=rand(-6,6),coef=pick([-5,-4,-3,-2,2,3,4,5]),square=level===2;
      if(!level){fields=[b('最小正周期（°）','Least positive period (°)')];answer=[f==='tan'?180:360];figure=u=>H.graph(u,[0,720,true],a=>H.value(f,a),{poles:f==='tan'});
        prompt=b('觀察 y = '+f+' θ。相鄰兩次完整重複之間相距多少度？','For y = '+f+' θ, how far apart are consecutive complete repeats?');}
      else{const g=f==='tan'?'sin':f,rule=bias+(coef<0?' − ':' + ')+Math.abs(coef)+g+(square?'²':'')+' θ';
        fields=[b('最小值','Minimum'),b('最大值','Maximum')];answer=square?[Math.min(bias,bias+coef),Math.max(bias,bias+coef)]:[bias-Math.abs(coef),bias+Math.abs(coef)];
        prompt=b('在一整圈中求 '+rule+' 的極值。','Find the extreme values of '+rule+' over a full turn.');
        figure=u=>H.graph(u,[0,360,true],a=>bias+coef*H.value(g,a)**(square?2:1),{scale:Math.max(1,...answer.map(Math.abs))});}
      hint=b('分清一次完整重複與兩個相同讀數。平方後的三角比只能介乎 0 與 1。','Distinguish one complete repeat from equal readings. Squaring a sine or cosine gives values from 0 to 1.');
      solution=b('由周期或值域得 '+answer.join(', ')+'。','Using the period or the possible range gives '+answer.join(', ')+'.');
    }else{
      const f=level===2&&section===5?'sum':pick(['sin','cos','tan']),target=pick([-.8,-.5,0,.5,.8,1,-1,1.2]),d=pick(H.domains),k=pick([2,3,4,5]);
      const fact=section===6&&level===2,root=H.solve(f,target,d),all=fact?[...new Set([...H.solve('sin',0,d),...H.solve('cos',1/k,d)])].sort((a,b)=>a-b):root;
      const name=f==='sum'?'cos θ + sin θ':f+' θ',expr=fact?k+' sin θ cos θ = sin θ':name+' = '+target;
      figure=section===5?u=>H.graph(u,d,a=>H.value(f,a),{poles:f==='tan',ruler:target,interactive:false}):u=>Q.circle({a:0},u,{free:false});
      const giveSet=level>0||section===6;fields=[giveSet?degField:b('交點數目','Number of intersections')];
      answer=[giveSet?(all.length?all.map(rounded).join(', '):'∅'):all.length];
      prompt=b(H.domainText(d)+'。'+(giveSet?'解 ':'求交點數目：')+expr+(giveSet?'，角度取至 0.1°。':'。'),H.domainText(d)+'. '+(giveSet?'Solve ':'Count the crossings for ')+expr+(giveSet?' to the nearest 0.1°.':'.'));
      if(giveSet)custom=xs=>checkSet(xs[0],all.map(rounded));
      hint=fact?b('將所有項移到同一邊，提取 sin θ，再分別解兩個因式。','Bring terms to one side, factor out sin θ, then solve each factor.'):b('先找一個解，再檢查其餘象限、重複周期及端點。','Find a first solution, then check other quadrants, repeats and included endpoints.');
      solution=b((fact?'sin θ = 0 或 cos θ = 1/'+k+'。':'')+'範圍內讀得 '+H.setText(all.map(rounded))+'。',(fact?'sin θ = 0 or cos θ = 1/'+k+'. ':'')+'The angles in the requested interval are '+H.setText(all.map(rounded))+'.');
    }
    return {topic:specs[section-1][1],prompt,hint,solution,figure,fields,fieldChoices,answer,grade:xs=>Array.isArray(xs)&&xs.length===fields.length&&xs.every(x=>String(x).trim())&&(custom?custom(xs):xs.every((x,i)=>typeof answer[i]==='number'?Math.abs(num(x)-answer[i])<1e-8:norm(x)===norm(answer[i])))};
  }
  const sections=specs.map(([slug,title,modules],i)=>({number:i+1,path:'6.'+(i+1)+'-'+slug,title,modules,practiceText:T.fmt,generate:(r,l)=>question(i+1,r,l)}));
  function chapterMock(r=Math.random){return sections.map(s=>({source:'upper',info:{section:'6.'+s.number,topic:s.title},q:s.generate(r,T.rnd(r,0,2))}));}
  (root.FormLabs||={}).s4||={};root.FormLabs.s4[6]={sections,chapterMock};
})(globalThis);
