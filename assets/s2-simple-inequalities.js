(function(root){
  const G=root.S1Planar,C=G.colors;
  const signs=['<','≤','>','≥'];
  const names=[['少於','Less than'],['最多','At most'],['多於','More than'],['至少','At least']];
  const accept=(op,x,b)=>[x<b,x<=b,x>b,x>=b][op];
  const view=G.frame(320,150,27);
  const mode={
    title:['界線包含在內嗎？','Does the boundary belong?'],
    initial:()=>({bound:3,op:2,x:3,integer:false}),
    act(s,k,v){
      if(k==='domain'){const integer=!s.integer;return {...s,integer,x:integer?Math.max(0,Math.round(s.x)):s.x,bound:integer?Math.max(0,s.bound):s.bound};}
      if(k==='op')return {...s,op:Number(v)};
      if(k==='boundary')return {...s,x:s.bound};
      if(k==='bound')return {...s,bound:G.clamp(Math.round(v),s.integer?0:-8,8)};
      if(k==='x')return {...s,x:G.clamp(Math.round(v*(s.integer?1:2))/(s.integer?1:2),s.integer?0:-10,10)};
    },
    move(s,k,xy){return this.act(s,k,view.world(xy)[0]);},
    render(s,u){
      const lo=s.integer?0:-10,hi=10,b=s.bound;
      let body=G.line(view,[lo,0],[hi,0],C.ink);
      for(let x=lo;x<=hi;x++){body+=G.line(view,[x,-.16],[x,.16]);if(x%2===0||x===b)body+=G.label(view,[x,-.8],G.number(x),C.ink,17);}
      if(u.visible('ray')){
        if(s.integer){for(let x=lo;x<=hi;x++)if(accept(s.op,x,b))body+=G.point(view,[x,0],C.teal,5);}
        else body+=G.arrow(view,[b,0],[s.op<2?lo:hi,0],C.teal,4);
      }
      if(u.visible('endpoint')||(!s.integer&&u.visible('ray'))){
        const [x,y]=view.point([b,0]);
        body+='<circle cx="'+x+'" cy="'+y+'" r="6.5" stroke="'+C.teal+'" stroke-width="3" fill="'+(s.op%2?C.teal:C.paper)+'"/>';
      }
      body+=G.line(view,[s.x,0],[s.x,1.25],C.orange,1.5,'4 3')+G.mark(view,[s.x,1.25],'x',C.orange,u.t('測試值','Test value'))+
        G.label(view,[s.x,2.25],'x = '+G.number(s.x),C.orange,20)+G.mark(view,[b,-2],'bound',C.blue,u.t('調整界線','Adjust boundary'));
      const relationship='x '+signs[s.op]+' '+G.number(b);
      return G.workspace(u.svg(body,this.title,640,246,'group'),
        '<p>'+u.t(s.integer?'物品數量':'溫度（°C）',s.integer?'Item count':'Temperature (°C)')+' · '+u.text(names[s.op])+' '+G.number(b)+'</p>'+
        u.select('op',['條件','Condition'],s.op,names.map((l,i)=>[i,l]))+
        u.button('domain',s.integer?['改用連續溫度','Use continuous temperature']:['改用物品數量','Use integer item count'])+
        u.range('bound',['界線','Boundary'],b,s.integer?0:-8,8)+u.range('x',['測試值','Test value'],s.x,lo,hi,s.integer?1:.5)+
        u.button('boundary',['測試界線本身','Test boundary itself'])+
        G.actions(u.reveal('endpoint',['顯示端點','Show endpoint'],['收起端點','Hide endpoint'])+u.reveal('ray',['顯示解集','Show solution set'],['收起解集','Hide solution set'])+u.reveal('rule',['揭示不等式與判斷','Reveal inequality and verdict'],['收起判斷','Hide verdict']))+
        (u.visible('rule')?'<p data-lab-result>'+root.MathRenderer.escape(relationship)+' · '+u.t(...(accept(s.op,s.x,b)?['測試值符合條件','Test value satisfies the condition']:['測試值超出條件','Test value does not satisfy the condition']))+'</p>':''));
    }
  };
  function problem(random,level,solve){
    const b=G.integer(random,-7,7),op=G.integer(random,0,3);
    const options=['<','≤','>','≥'];
    const item=(prompt,answer,hint,solution,more={})=>({prompt,answer,hint,solution,...more});
    if(solve){
      const k=level===0?1:level===1?G.integer(random,2,5):-G.integer(random,2,5),d=G.integer(random,1,7);
      const left=(k===1?'':G.number(k))+'x + '+d,condition=left+' '+signs[op]+' '+G.number(k*b+d);
      const direction=k<0?(op+2)%4:op;
      const solved='x '+signs[direction]+' '+G.number(b);
      return item([condition+'。解得 x 與 '+G.number(b)+' 之間是哪個符號？',condition+'. Which sign relates x to '+G.number(b)+' in the solution?'],signs[direction],
        ['兩邊除以負數時要反轉方向。','Dividing both sides by a negative reverses the inequality.'],[solved,solved],{options});
    }
    if(level===0)return item(['x '+names[op][0]+' '+G.number(b)+'。選擇 x 與界線之間的符號。','x is '+names[op][1].toLowerCase()+' '+G.number(b)+'. Choose its symbol.'],
      signs[op],['先問界線本身是否可以。','Check whether the boundary itself is admitted.'],['x '+signs[op]+' '+G.number(b),'x '+signs[op]+' '+G.number(b)],{options});
    if(level===1){
      const fig=u=>{
        let line=G.line(view,[-10,0],[10,0])+G.arrow(view,[b,0],[op<2?-10:10,0],C.teal,4);
        const [x,y]=view.point([b,0]);line+='<circle cx="'+x+'" cy="'+y+'" r="7" stroke="'+C.teal+'" stroke-width="3" fill="'+(op%2?C.teal:C.paper)+'"/>'+G.label(view,[b,-.9],G.number(b));
        return u.svg(line,['解集','Solution set'],640,200);
      };
      return item(['按數線選擇 x 與界線之間的符號。','Read the sign between x and its boundary from the number line.'],signs[op],['空心點排除界線。','An open dot excludes the endpoint.'],['x '+signs[op]+' '+G.number(b),'x '+signs[op]+' '+G.number(b)],{options,figure:fig});
    }
    const smaller=op<2,ans=b+(op===0?-1:op===2?1:0);
    const extremum=smaller?['最大','greatest']:['最小','least'];
    return item(['求符合 x '+signs[op]+' '+G.number(b)+' 的'+extremum[0]+'整數。','Find the '+extremum[1]+' integer satisfying x '+signs[op]+' '+G.number(b)+'.'],
      ans,['先測試界線，再找最近的整數。','Test the boundary, then the nearest integer.'],[G.number(ans),G.number(ans)],{grade:v=>G.gradeNumber(v,ans)});
  }
  const chapter={sections:[
    {path:'8.1-simple-inequalities',title:['簡單不等式','Simple Inequalities'],modules:[mode],generate:(r,l)=>problem(r,l,false)},
    {path:'8.2-solving-inequalities',title:['解一元一次不等式','Solving Linear Inequalities'],generate:(r,l)=>problem(r,l,true)}
  ],models:{accept}};
  root.FormLabs||={};root.FormLabs.s2||={};root.FormLabs.s2[8]=chapter;
  if(typeof module!=='undefined'&&module.exports)module.exports=chapter;
})(globalThis);
