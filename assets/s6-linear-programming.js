(function(root){
  'use strict';
  const T=root.S4LineTools,{G,C,b,rev,row,note}=T;
  const names=[b('二元一次不等式','A half-plane'),b('二元一次不等式組','Intersecting half-planes'),b('線性規劃','Objective sweep'),b('線性規劃的應用','Integer production plans')];
  const paths=['30.1-half-planes','30.2-intersection','30.3-objective','30.4-production'];
  const initial=n=>({a:n===4?2:1,b:n===4?3:1,c:n===4?7:5,x:1,y:2,p:3,q:4,l:8,op:'≤',extra:'none',stock:7});
  const residual=(line,point)=>line.a*point[0]+line.b*point[1]-line.c;
  const accepts=(line,point)=>line.op==='<'?residual(line,point)<-1e-8:residual(line,point)<=1e-8;
  function constraints(s,n){
    const lines=[{a:s.a,b:s.b,c:s.c,op:s.op}];
    if(n>=2)lines.push({a:-1,b:0,c:0,op:'≤'},{a:0,b:-1,c:0,op:'≤'});
    if(n===2&&s.extra!=='none')lines.push({a:-s.a,b:-s.b,c:-s.c+(s.extra==='redundant'?2:0),op:s.extra==='contradict'?'<' :'≤'});
    if(n===4)lines.push({a:1,b:1,c:s.stock,op:'≤'});
    return lines;
  }
  function intersection(lines){
    const points=[];
    for(const [i,f] of lines.entries())for(const g of lines.slice(i+1)){
      const det=f.a*g.b-f.b*g.a;if(!det)continue;
      const p=[(f.c*g.b-f.b*g.c)/det,(f.a*g.c-f.c*g.a)/det];
      if(lines.every(l=>residual(l,p)<=1e-8)&&!points.some(q=>Math.hypot(p[0]-q[0],p[1]-q[1])<1e-8))points.push(p);
    }
    return points;
  }
  function opt(s,n,integer){
    const cs=constraints(s,n);let points;
    if(integer){points=[];for(let x=0;x<=s.c/s.a;x++)for(let y=0;y<=s.c/s.b;y++)if(cs.every(l=>accepts(l,[x,y])))points.push([x,y]);}
    else points=intersection(cs);
    const score=([x,y])=>x*s.p+y*s.q,best=Math.max(...points.map(score));
    return {best,points:points.filter(p=>Math.abs(score(p)-best)<1e-8)};
  }
  const box=[[-4,-3],[18,-3],[18,13],[-4,13]];
  function polygon(lines){
    let points=box;
    for(const l of lines){const next=[];
      for(let i=0;i<points.length;i++){
        const u=points[i],v=points[(i+1)%points.length],d=residual(l,u),e=residual(l,v);
        if(d<=0)next.push(u);
        if((d<0&&e>0)||(d>0&&e<0)){const t=d/(d-e);next.push([u[0]+t*(v[0]-u[0]),u[1]+t*(v[1]-u[1])]);}
      }points=next;
    }return points;
  }
  const v={...G.frame(95,245,17),bounds:{xmin:-4,xmax:18,ymin:-3,ymax:13}};
  const num=n=>String(Math.round(n*1000)/1000),pair=p=>'('+p.map(num).join(', ')+')';
  const formula=l=>T.expression([l.a,l.b],['x','y'])+' '+l.op+' '+l.c;
  const score=(s,p)=>s.p*p[0]+s.q*p[1];
  const onBoundary=l=>Math.abs(l.a)>Math.abs(l.b)?[l.c/l.a,0]:[0,l.c/l.b];
  function plot(s,n,u,staticFigure=false){
    const cs=constraints(s,n),pt=[s.x,s.y];let svg=T.P.grid(v);
    if(!staticFigure&&u.visible('region')){
      const pts=polygon(cs);if(pts.length>=3)svg+=G.poly(v,pts,'none',C.teal,.20);
      if(n===2&&s.extra==='same'&&s.op==='≤'){
        const feasible=pts.filter(p=>cs.every(l=>accepts(l,p)));
        if(feasible.length){const sorted=feasible.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);svg+=G.line(v,sorted[0],sorted.at(-1),C.teal,6);}
      }
    }
    if(n===2&&!staticFigure&&u.visible('region')){
      const clipped=polygon(cs),origin=clipped.length?clipped.reduce((p,q)=>[p[0]+q[0]/clipped.length,p[1]+q[1]/clipped.length],[0,0]):null;
      if(origin&&cs.every(l=>accepts(l,origin))){
        const dirs=[[1,0],[0,1],[s.b,-s.a],[-s.b,s.a]].filter(([x,y])=>Math.hypot(x,y)>0);
        const seen=new Set();
        for(const [x,y] of dirs){const len=Math.hypot(x,y),dir=[x/len,y/len],key=dir.map(v=>v.toFixed(4)).join(',');
          if(seen.has(key)||cs.some(l=>l.a*dir[0]+l.b*dir[1]>1e-9))continue;seen.add(key);
          const lim=Math.min(dir[0]>0?(18-origin[0])/dir[0]:Infinity,dir[1]>0?(13-origin[1])/dir[1]:Infinity);
          if(!Number.isFinite(lim)||lim<1)continue;
          const at=t=>[origin[0]+t*dir[0],origin[1]+t*dir[1]];
          svg+=G.arrow(v,at(lim-.95),at(lim-.1),C.teal,2);
        }
      }
    }
    for(const [i,l] of cs.entries())svg+=T.line(v,[l.a,l.b,-l.c],i===0?C.blue:C.ink,l.op==='<'?'5 4':'');
    if(n>=3&&!staticFigure)svg+=T.line(v,[s.p,s.q,-s.l],C.purple,'8 3');
    if(n===4&&!staticFigure&&u.visible('lattice'))for(let x=0;x<=18;x++)for(let y=0;y<=13;y++)if(cs.every(l=>accepts(l,[x,y])))svg+=G.point(v,[x,y],C.teal,3);
    if(!staticFigure){
      if(n>=3&&u.visible('best'))for(const point of opt(s,n,n===4).points)if(T.inside(v,point))svg+=G.point(v,point,C.purple,6);
      const line=cs[0],grab=onBoundary(line);if(T.inside(v,grab))svg+=G.mark(v,grab,'intercept',C.blue,'L',5);
      svg+=G.mark(v,pt,'candidate',C.orange,'P',7);
    }
    return u.svg(svg,b('限制直線、坐標軸及決策點','Constraint boundaries and decision point'),450,330,'group');
  }
  function board(n){return {title:names[n-1],initial:()=>initial(n),act(s,k,value){
    if(k==='op'||k==='extra')return {...s,[k]:value};
    const next={...s,[k]:Number(value)};return !next.a&&!next.b?s:next;
  },move(s,key,p){
    const [x,y]=v.world(p),snap=t=>n===4?Math.round(t):Math.round(t*2)/2;
    if(key==='candidate')return {...s,x:G.clamp(snap(x),-4,18),y:G.clamp(snap(y),-3,13)};
    return key==='intercept'?{...s,c:G.clamp(Math.round(s.a*x+s.b*y),n>=3?1:-6,12)}:s;
  },render(s,u){
    const cs=constraints(s,n),pt=[s.x,s.y],facts=cs.map(l=>formula(l));
    let pic=u.math(T.fmt(facts.join('　　 ')))+plot(s,n,u);
    if(n===2&&u.visible('region')&&['contradict','same'].includes(s.extra)){
      const empty=s.extra==='contradict'||s.op==='<'||!intersection(cs).length;
      pic+=T.ev(u,'dimension',empty?'兩個相反限制在第一象限沒有共同解。':'共同解在一條邊界直線上，仍須符合 x ≥ 0、y ≥ 0。',empty?'The opposing constraints have no common solution in the first quadrant.':'Their common points lie on the boundary line and must still satisfy x ≥ 0 and y ≥ 0.');
    }
    if(u.visible('test'))pic+=T.form(u,'test','P = '+pair(pt)+'　 '+cs.map(l=>String(l.a*s.x+l.b*s.y)+' '+l.op+' '+l.c+' '+(accepts(l,pt)?'✓':'✗')).join('　'));
    if(n>=3&&u.visible('best')){const result=opt(s,n,n===4),ends=result.points.map(pair).join(', ');
      pic+=T.ev(u,'best','最大值 '+num(result.best)+'；'+(n===3&&result.points.length>1?'整段最優邊，端點為 ':'最優點：')+ends,'Maximum '+num(result.best)+'; '+(n===3&&result.points.length>1?'every point on the edge with endpoints ':'optimal point(s): ')+ends);
      if(n===4){const continuous=opt(s,n,false);pic+=T.ev(u,'relaxed','容許非整數時的最大值 '+num(continuous.best)+'。','Relaxing the integer restriction gives maximum '+num(continuous.best)+'.');}}
    const controls=[note(u,...[
      b('把 P 拖過邊界。邊界上的點何時也符合不等式？','Drag P across the boundary. When is a point on the line included?'),
      b('加入第二個條件，測試一個只通過部分限制的點。','Add a further constraint. Find a point satisfying just some of the conditions.'),
      b('移動虛線至最後接觸可行區域的位置。接觸的是一點還是整條邊？','Move the dashed objective line to last contact. Does it touch at one point or along an edge?'),
      b('甲、乙兩產品各耗用 a、b 單位材料，每件另用一個包裝。只能製造整件。','Products X and Y consume a and b material units respectively and one pack each. Produce whole items only.')
    ][n-1]),u.range('a',['a','a'],s.a,n>=3?1:-3,4),u.range('b',['b','b'],s.b,n>=3?1:-3,4),u.range('c',b('限制值 c','Constraint limit c'),s.c,n>=3?1:-6,12)];
    if(n===1||n===2)controls.push(u.select('op',b('邊界','Boundary'),s.op,[['≤','≤'],['<','<']]));
    if(n===2)controls.push(u.select('extra',b('附加限制','Additional constraint'),s.extra,[['none',b('無','None')],['same',b('相反弱不等式','Opposite inclusive inequality')],['contradict',b('相反嚴格不等式','Opposite strict inequality')],['redundant',b('加入平行下界','Add parallel lower bound')]]));
    if(n===4)controls.push(u.range('stock',b('可用包裝','Available packs'),s.stock,1,12));
    if(n>=3)controls.push(u.range('p',b('x 的收益 p','Profit p per X'),s.p,1,5),u.range('q',b('y 的收益 q','Profit q per Y'),s.q,1,5),u.range('l',b('移動收益線 px + qy','Move objective px + qy'),s.l,0,60,.5));
    controls.push(row(rev(u,'test','代入 P 核對','Test P'),rev(u,'region','標示可行區域','Shade feasible region')));
    if(n===4)controls.push(rev(u,'lattice','顯示整數選擇','Show whole-unit choices'));
    if(n>=3)controls.push(rev(u,'best','核對最大收益','Check maximum profit'));
    return G.workspace(pic,controls.join(''));
  }};}
  function practice(n,r,level){
    const s=initial(n);s.a=T.rnd(r,1,3);s.b=T.rnd(r,1,3);s.c=T.rnd(r,4,10);s.p=T.rnd(r,1,5);s.q=T.rnd(r,1,5);s.stock=T.rnd(r,3,8);
    if(n<3)s.op=T.pick(r,['<','≤']);
    const cs=constraints(s,n),given=cs.map(formula).join(', '),obj=T.expression([s.p,s.q],['x','y']);
    let prompt,answer,fields;
    if(n===1||n===2){const x=T.rnd(r,-1,4),y=T.rnd(r,0,5);
      if(level===0){prompt=b(given+'。點 '+pair([x,y])+' 符合全部限制嗎？是填 1，否填 0。',given+'. Does '+pair([x,y])+' satisfy all constraints? Enter 1 or 0.');answer=[Number(cs.every(l=>accepts(l,[x,y])))];}
      else{const range=level===1?4:7,valid=[];for(let i=0;i<=range;i++)for(let j=0;j<=range;j++)if(cs.every(l=>accepts(l,[i,j])))valid.push([i,j]);
        prompt=b(given+'。在 0 至 '+range+'（包括端點）的整數坐標中，求可行點數。',given+'. How many integer points with both coordinates between 0 and '+range+' inclusive satisfy all constraints?');answer=[valid.length];}
      fields=[b('答案','Answer')];
    }else{
      const integer=n===4,result=opt(s,n,integer);
      if(level===0){const x=T.rnd(r,0,3),y=T.rnd(r,0,4);prompt=b('目標 '+obj+'，在 '+pair([x,y])+' 時的值是多少？','Evaluate '+obj+' at '+pair([x,y])+'.');answer=[score(s,[x,y])];fields=[['Z','Z']];}
      else {prompt=b(given+'。'+(integer?'只取整數。':'可取實數。')+'給出一組使 '+obj+' 最大的坐標'+(level===2?'及最大值':'')+'。',given+'. Use '+(integer?'integer':'real')+' coordinates. Give one maximising point for '+obj+(level===2?' and its objective value':'')+'.');
        fields=[['x','x'],['y','y']];if(level===2)fields.push(['Z','Z']);answer=[...result.points[0],...(level===2?[result.best]:[])];
        const fmt=x=>{for(let d=1;d<=12;d++)if(Math.abs(x*d-Math.round(x*d))<1e-8)return T.str(T.div(Math.round(x*d),d));return String(x);};
        return {prompt,fields,figure:u=>plot(s,n,u,true),answer:answer.map(fmt),grade:v=>{if(v.length!==fields.length||v.some(a=>!T.q(a)))return false;const [x,y,z]=v.map(T.val);return (!integer||[x,y].every(Number.isInteger))&&cs.every(l=>accepts(l,[x,y]))&&Math.abs(score(s,[x,y])-result.best)<1e-8&&(level!==2||Math.abs(z-result.best)<1e-8);},solution:b('一個最優解 '+pair(result.points[0])+'，目標值 '+fmt(result.best)+'。','One optimum is '+pair(result.points[0])+', with value '+fmt(result.best)+'.'),hint:b('先檢查可行性，再比較收益。','Check feasibility before comparing objective values.')};
      }
    }
    return {prompt,fields,figure:u=>plot(s,n,u,true),answer,grade:v=>v.length===answer.length&&v.every((z,i)=>T.eq(z,answer[i])),solution:b('代入限制及題給條件得到 '+answer.join(', ')+'。','Substitution using the stated conditions gives '+answer.join(', ')+'.'),hint:b('測試邊界是否包括在內。','Check boundary inclusion.')};
  }
  const sections=names.map((title,i)=>({number:i+1,path:paths[i],title,modules:[board(i+1)],practiceText:T.fmt,generate:(r,l)=>practice(i+1,r,l)}));
  (root.FormLabs||={}).s6||={};root.FormLabs.s6[30]={sections,chapterMock:(r=Math.random)=>[[1,0],[2,1],[3,1],[4,2]].map(([n,l])=>({source:'upper',info:{section:'30.'+n,topic:names[n-1]},q:practice(n,r,l)}))};
  if(typeof module!=='undefined')module.exports={opt,polygon,constraints,initial,practice};
})(globalThis);
