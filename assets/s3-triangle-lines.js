(function(root){
  'use strict';
  const G=root.S1Planar,M=root.MathRenderer,C=G.colors;
  const {add,sub,mul,norm,dot,cross,rotate,lerp,midpoint}=G;
  const names='ABC',W=420,H=314,eps=1e-8,unit=d=>mul(d,1/norm(d));
  const roles={median:['中線','median'],altitude:['高線','altitude'],angle:['內角平分線','internal angle bisector'],perp:['垂直平分線','perpendicular bisector']};
  const presets={scalene:[5,12],axis:[7,12],obtuse:[-2,8],right:[0,8]};
  const around=(a,d,t)=>add(a,mul(d,t));
  const near=(a,b)=>Math.abs(a-b)<eps;
  const match=(a,b)=>norm(sub(a,b))<eps;
  const pText=(u,p)=>M.escape(u.t(...p));
  const note=(u,p)=>'<p class="lab-caption">'+pText(u,p)+'</p>';
  const evidence=(u,k,p)=>'<p data-lab-result data-line-evidence="'+k+'">'+pText(u,p)+'</p>';
  const select=(u,...args)=>u.select(...args).replace('<label>','<label style="min-width:0;overflow:hidden;padding:2px">');
  const show=(u,k,zh,en)=>u.reveal(k,[zh,en],['收起'+zh,'Hide '+en.toLowerCase()]);
  const f=n=>G.number(G.round(n,3));
  function basis(p,i){
    const a=p[i],b=p[(i+1)%3],c=p[(i+2)%3],d=sub(c,b),n=dot(d,d),len=Math.sqrt(n);
    const ab=norm(sub(b,a)),ac=norm(sub(c,a));
    return {a,b,c,d,len,along:mul(d,1/len),alt:dot(sub(a,b),d)/n,bis:ab/(ab+ac)};
  }
  const hit=(basis,t)=>around(basis.b,basis.d,t);
  function parameter(g,family){return family==='altitude'?g.alt:family==='angle'?g.bis:.5;}
  function construction(p,i,family){
    const g=basis(p,i),t=parameter(g,family),anchor=hit(g,t);
    return {anchor,dir:family==='perp'?[-g.along[1],g.along[0]]:unit(sub(g.a,anchor)),t};
  }
  function candidate(s){
    const g=basis(s.p,s.vertex);
    if(s.lock)return construction(s.p,s.vertex,s.lock);
    const anchor=hit(g,s.t);
    return {anchor,t:s.t,dir:s.mode==='vertex'?unit(sub(g.a,anchor)):rotate(g.along,s.angle)};
  }
  function classify(p,i,line){
    const g=basis(p,i),mid=near(line.t,.5),orthogonal=Math.abs(dot(line.dir,g.along))<eps;
    const incident=Math.abs(cross(sub(g.a,line.anchor),line.dir))<eps;
    const internal=line.t>0&&line.t<1;
    const along=line.t-g.alt;
    const modelRoles=[];
    if(incident&&mid)modelRoles.push('median');
    if(incident&&orthogonal)modelRoles.push('altitude');
    if(incident&&internal&&near(line.t,g.bis))modelRoles.push('angle');
    if(mid&&orthogonal)modelRoles.push('perp');
    return {mid,orthogonal,incident,internal,modelRoles,external:line.t<0||line.t>1,
      baseAngle:G.degrees(Math.acos(G.clamp(Math.abs(dot(line.dir,g.along)),0,1))),along};
  }
  function init(mode){
    return {mode,p:[presets.scalene,[0,0],[14,0]],vertex:0,t:mode==='vertex'?.29:.4,angle:66,
      target:mode==='vertex'?'median':'perp',lock:'',member:1,turn:0,trial:false,notice:''};
  }
  function transform(s){
    // Use the same camera across ordinary drags, fitting only when an exterior foot or vertex reaches its margin.
    const center=rotate([6.5,5.5],s.turn),q=candidate(s),other=construction(s.p,s.member,s.target);
    const seen=[...s.p,q.anchor,other.anchor].map(p=>sub(rotate(p,s.turn),center));
    const dx=Math.max(1,...seen.map(v=>Math.abs(v[0]))),dy=Math.max(1,...seen.map(v=>Math.abs(v[1])));
    const scale=Math.min(15,(W/2-29)/dx,(H/2-29)/dy);
    const view=G.frame(W/2-center[0]*scale,H/2+center[1]*scale,scale);
    return {view,scale,point:p=>view.point(rotate(p,s.turn)),world:xy=>rotate(view.world(xy),-s.turn)};
  }
  function supportClip(view,origin,dir,pad=16){
    const [x,y]=view.point(origin),[dx,dy]=sub(view.point(add(origin,dir)),[x,y]);
    let lo=-Infinity,hi=Infinity;
    for(const [a,d,min,max] of [[x,dx,pad,W-pad],[y,dy,pad,H-pad]]){
      if(Math.abs(d)<eps){if(a<min||a>max)return null;continue;}
      const t0=(min-a)/d,t1=(max-a)/d;lo=Math.max(lo,Math.min(t0,t1));hi=Math.min(hi,Math.max(t0,t1));
    }
    return lo<hi?[around(origin,dir,lo),around(origin,dir,hi)]:null;
  }
  function feasible(s){
    const g=basis(s.p,s.vertex),view=transform(s),angle=s.turn;
    const ends=supportClip(view.view,rotate(g.b,angle),rotate(g.along,angle),26);
    if(!ends)return [-.25,1.25];
    const ts=ends.map(x=>dot(sub(rotate(x,-angle),g.b),g.along)/g.len);
    return [Math.ceil(Math.min(...ts)*1000)/1000,Math.floor(Math.max(...ts)*1000)/1000];
  }
  function rebase(s,next){
    const q=candidate(s),g=basis(s.p,s.vertex);
    let angle=G.turn(G.bearing(q.dir)-G.bearing(g.along))%180;
    return {...s,t:q.t,angle,lock:'',trial:false,notice:'',...next};
  }
  function alterA(s,x,y){
    // The 2-unit minimum height is a handle separation limit for classroom diagrams.
    if(!Number.isFinite(x+y)||x < -4||x>17||y<2||y>14)
      return {...s,notice:'limit'};
    return {...s,p:[[x,y],s.p[1],s.p[2]],notice:'',trial:false};
  }
  function move(s,k,xy){
    const g=basis(s.p,s.vertex),p=transform(s).world(xy);
    if(k==='A')return alterA(s,G.round(p[0],1),G.round(p[1],1));
    if(k==='T'){
      const t=dot(sub(p,g.b),g.along)/g.len,[lo,hi]=feasible(s);
      return rebase(s,{t:G.clamp(G.round(t,3),lo,hi)});
    }
    if(k==='heading'){
      const rel=sub(p,candidate(s).anchor);if(norm(rel)<.2)return s;
      return rebase(s,{angle:G.round(G.turn(G.bearing(rel)-G.bearing(g.along))%180,2)});
    }
    return s;
  }
  function act(s,k,v){
    if(k==='vertex'){
      const i=+v;
      return {...s,vertex:i,member:(i+1)%3,t:.3,angle:66,lock:'',notice:'',trial:false};
    }
    if(k==='preset')return alterA(s,...presets[v]);
    if(k==='xA'||k==='yA')return alterA(s,k==='xA'?+v:s.p[0][0],k==='yA'?+v:s.p[0][1]);
    if(k==='turn')return {...s,turn:+v};
    if(k==='target')return {...s,target:v,trial:false,notice:''};
    if(k==='member')return {...s,member:+v};
    if(k==='trial')return {...s,trial:true};
    if(k==='snap'){
      if(v==='mid')return rebase(s,{t:.5,notice:'mid'});
      if(v==='right')return rebase(s,{angle:90,notice:'right'});
      return {...s,lock:v,trial:false,notice:'exact'};
    }
    if(k==='release')return rebase(s,{notice:'released'});
    if(k==='t')return rebase(s,{t:+v});
    if(k==='angle')return rebase(s,{angle:+v});
    return s;
  }
  function labelPoints(v,entries){
    const merged=[];
    for(const entry of entries){
      const same=merged.find(a=>match(a.q,entry.q));
      if(same){same.text+=' = '+entry.text;continue;}
      merged.push({...entry});
    }
    const locations=merged.map(a=>v.point(a.q)),boxes=[];
    let out='';
    for(const [j,e] of merged.entries()){
      const [x,y]=locations[j],sz=15,ww=e.text.length*9+3;
      const shifts=[e.shift||[0,-17],[0,20],[18,-13],[-18,-13],[22,12],[-22,12],[0,-30],[0,32],[34,0],[-34,0]];
      const choose=shifts.map(([dx,dy])=>{
        const cx=G.clamp(x+dx,ww/2+3,W-ww/2-3),cy=G.clamp(y+dy,10,H-10);
        const box=[cx-ww/2,cy-9,cx+ww/2,cy+9];
        const clash=boxes.filter(([a,b,c,d])=>a<box[2]+2&&c>box[0]-2&&b<box[3]+2&&d>box[1]-2).length;
        const over=locations.filter(([a,b])=>a>=box[0]-3&&a<=box[2]+3&&b>=box[1]-3&&b<=box[3]+3).length;
        return {box,shift:[cx-x,cy-y],bad:clash*10+over*3};
      }).sort((a,b)=>a.bad-b.bad)[0];
      boxes.push(choose.box);out+=G.label(v,e.q,e.text,e.color||C.ink,sz,choose.shift);
    }
    return out;
  }
  function arc(v,at,a,b,r,color,count=1){
    if(norm(sub(a,at))<eps||norm(sub(b,at))<eps)return '';
    const x=sub(a,at),y=sub(b,at),begin=G.bearing(cross(x,y)>0?x:y),span=G.angle(x,y);
    return Array.from({length:count},(_,i)=>G.arc(v,at,begin,span,(r+4*i)/v.scale,color,2)).join('');
  }
  function square(v,at,base,up){
    const d=mul(unit(base),10/v.scale),n=mul(unit(up),10/v.scale);
    return G.line(v,add(at,d),add(add(at,d),n),C.purple,2)+G.line(v,add(at,n),add(add(at,d),n),C.purple,2);
  }
  function draw(s,u){
    const g=basis(s.p,s.vertex),q=candidate(s),facts=classify(s.p,s.vertex,q),{view:v}=transform(s);
    const rot=p=>rotate(p,s.turn),p=s.p.map(rot),at=rot(q.anchor),a=rot(g.a),b=rot(g.b),c=rot(g.c),d=rot(q.dir);
    const i=s.vertex,j=(i+1)%3,k=(i+2)%3,mode=s.mode==='vertex',ns=names;
    let out=G.poly(v,p,C.ink,C.teal,.055);
    const support=supportClip(v,b,unit(sub(c,b)),19);
    if(support)out=G.line(v,support[0],support[1],C.thin,1.4,'5 5')+out;
    function drawCandidate(line,color,dashed){
      if(line.full){
        const clip=supportClip(v,line.origin,line.dir,16);
        return clip?G.line(v,...clip,color,2.5,dashed):'';
      }
      return G.line(v,line.origin,line.end,color,2.7,dashed);
    }
    if(u.visible('family')){
      const other=construction(s.p,s.member,s.target),h=rot(other.anchor),w=rot(s.p[s.member]);
      if(Math.abs(cross(sub(other.anchor,q.anchor),q.dir))>eps||Math.abs(cross(other.dir,q.dir))>eps)
        out+=drawCandidate({full:s.target==='perp',origin:h,dir:rot(other.dir),end:w},C.purple,'6 4');
    }
    out+=drawCandidate({full:!mode,origin:at,dir:d,end:a},C.orange,'');
    if(u.visible('lengths')&&facts.mid)out+=G.tick(v,b,at,1,C.teal)+G.tick(v,at,c,1,C.teal);
    if(u.visible('right')&&facts.orthogonal){
      const inward=q.t>.5?sub(b,at):sub(c,at);const up=dot(d,sub(a,at))>=0?d:mul(d,-1);
      out+=square(v,at,inward,up);
    }
    if(u.visible('angles')&&facts.incident&&facts.internal)
      out+=arc(v,a,b,at,17,C.blue)+arc(v,a,at,c,17,facts.modelRoles.includes('angle')?C.blue:C.purple,facts.modelRoles.includes('angle')?1:2);
    const entries=p.map((x,n)=>({q:x,text:ns[n],shift:n===i?[0,-17]:[0,18]}));
    entries.push({q:at,text:'T',shift:[0,19],color:C.orange});
    let tip=null;
    if(!mode){
      // Use the visible half of the candidate for the rotation handle.
      const mid=[W/2,H/2],plus=around(at,d,3.4),minus=around(at,d,-3.4);
      tip=norm(sub(v.point(plus),mid))<norm(sub(v.point(minus),mid))?plus:minus;
      out+=G.mark(v,tip,'heading',C.purple,u.t('轉動候選直線','Turn the candidate line'),6).replace(/data-step="[^"]+"/,'data-step="5"');
      entries.push({q:tip,text:'U',color:C.purple,shift:[16,-13]});
    }
    if(match(p[0],at)){
      const [x,y]=v.point(at);
      for(const [key,side,color] of [['A',-1,C.teal],['T',1,C.orange]]){
        const label=u.t('拖動或以方向鍵移動 ','Drag or use arrow keys to move ')+key;
        out+='<g data-lab-point="'+key+'" data-x="'+x+'" data-y="'+y+'" data-step="5" role="button" tabindex="0" aria-label="'+M.escape(label)+'" style="cursor:grab;touch-action:none"><rect x="'+(side<0?x-20:x)+'" y="'+(y-16)+'" width="20" height="32" fill="transparent"/><path d="M '+x+' '+(y-7)+' a 7 7 0 0 '+(side>0?1:0)+' 0 14 Z" fill="'+color+'"/></g>';
      }
    }else{
      out+=G.mark(v,p[0],'A',C.teal,u.t('拖動 A 或使用方向鍵','Drag A or use the arrow keys'),6).replace(/data-step="[^"]+"/,'data-step="5"');
      out+=G.mark(v,at,'T',C.orange,u.t('沿對邊所在直線移動 T','Move T along the side’s supporting line'),6).replace(/data-step="[^"]+"/,'data-step="5"');
    }
    out+=labelPoints(v,entries);
    return u.svg(out,['三角形中的候選線及可移動端點','Candidate line and movable points in a triangle'],W,H,'group');
  }
  function readout(s,u){
    const g=basis(s.p,s.vertex),q=candidate(s),z=classify(s.p,s.vertex,q),i=s.vertex,n=names[i],b=names[(i+1)%3],c=names[(i+2)%3],pair=b+c;
    let out='';
    if(u.visible('lengths')){
      const a=f(norm(sub(g.b,q.anchor))),d=f(norm(sub(g.c,q.anchor)));
      const vals=b+'T ≈ '+a+'，T'+c+' ≈ '+d;
      out+=evidence(u,'lengths',[vals+(z.mid?'。T 是中點。':'。'),b+'T ≈ '+a+', T'+c+' ≈ '+d+(z.mid?'. T is the midpoint.':'.')]);
    }
    if(u.visible('right'))out+=evidence(u,'right',z.orthogonal?[pair+' 與候選線垂直。',pair+' is perpendicular to the candidate line.']:
      ['兩直線的較小夾角約為 '+f(z.baseAngle)+'°；目前沒有直角記號。','The smaller angle between the lines is about '+f(z.baseAngle)+'°. There is no right-angle mark.']);
    if(u.visible('angles')){
      if(!z.incident||!z.internal)out+=evidence(u,'angles',['候選線沒有把所選頂角分成兩個內角。','The candidate does not split the selected interior angle into two parts.']);
      else {
        const left=f(G.angle(sub(g.b,g.a),sub(q.anchor,g.a))),right=f(G.angle(sub(g.c,g.a),sub(q.anchor,g.a)));
        const vals='∠'+b+n+'T ≈ '+left+'°, ∠T'+n+c+' ≈ '+right+'°';
        out+=evidence(u,'angles',[vals+(z.modelRoles.includes('angle')?'。兩角相等。':'。'),vals+(z.modelRoles.includes('angle')?'. The two parts are equal.':'.')]);
      }
    }
    if(u.visible('roles')){
      const title=z.modelRoles.map(k=>roles[k]);
      out+=evidence(u,'roles',title.length?[n+' / '+pair+'：'+title.map(t=>t[0]).join('、'),n+' / '+pair+' · '+title.map(t=>t[1]).join(', ')]:
        ['就頂點 '+n+' 和邊 '+pair+' 而言，此線不符合四種定義中的任何一種。','For vertex '+n+' and side '+pair+', the candidate meets none of the four definitions.']);
    }
    if(s.trial){
      let msg;
      if(z.modelRoles.includes(s.target))msg=['構作成立。移動 A，再檢查所用的條件。','Construction verified. Move A and check the conditions again.'];
      else if(s.target==='perp')msg=!z.mid?['先找對邊的中點，再獨立檢查垂直。','Locate the side midpoint, then independently test perpendicularity.']:['T 已在中點，但候選線尚未垂直。轉動 U。','T is the midpoint. Turn U until the candidate is perpendicular.'];
      else if(s.target==='median')msg=['要使所選頂點連到中點，先比較 T 到對邊兩端的長度。','Compare the two distances from T to the endpoints of the opposite side.'];
      else if(s.target==='angle')msg=['比較頂角的兩段角弧。相等的邊段刻線本身不能證明兩角相等。','Compare the two angle arcs at the selected vertex. Equal base-length ticks alone do not prove equal angles.'];
      else msg=g.alt<0||g.alt>1?['垂足在對邊的延長線上。把 T 移到三角形外，再檢查直角。','The perpendicular foot lies on the extension. Move T outside the triangle and check for a right angle.']:['從所選頂點連到對邊所在直線，檢查它們的夾角。','Join the selected vertex to the opposite supporting line and check their angle.'];
      out+=evidence(u,'trial',msg);
    }
    return out;
  }
  function workbench(mode){
    const isVertex=mode==='vertex';
    return {
      title:isVertex?['從頂點作線','Construct from a vertex']:['在邊上定位及轉動直線','Position and turn a line on a side'],
      initial:()=>init(mode),act,move,
      render(s,u){
        const i=s.vertex,n=names[i],base=names[(i+1)%3]+names[(i+2)%3],q=candidate(s),[lo,hi]=feasible(s);
        const targetList=(isVertex?['median','altitude','angle']:['perp']).map(k=>[k,roles[k]]);
        const arrow=names.split('').map((v,j)=>[j,isVertex?v:names[(j+1)%3]+names[(j+2)%3]]);
        const controls=select(u,'vertex',isVertex?['所選頂點','Selected vertex']:['所選邊','Selected side'],i,arrow)+
          (isVertex?select(u,'target',['構作目標','Construction target'],s.target,targetList):'')+
          note(u,isVertex?['拖動 T，在對邊所在直線上找出所需位置。可否同時滿足另一個定義？','Drag T along the opposite supporting line to construct the target. Can the same line satisfy another definition?']:
            ['為所選邊構作垂直平分線。移動 T 選位置，再拖動 U 轉動直線。','Construct the perpendicular bisector of the selected side. Drag T to position it, then drag U to turn the line.'])+
          u.range('t',[base+' 上的位置比例（0 及 1 為端點）','Position along '+base+' (0 and 1 are endpoints)'],G.round(q.t,3),Math.min(lo,Math.floor(q.t*1000)/1000),Math.max(hi,Math.ceil(q.t*1000)/1000),.001)+
          (isVertex?'':u.range('angle',['相對於邊的轉角（°）','Turn from the side (°)'],s.lock?90:s.angle,0,180,.01))+
          G.actions(u.button('trial',['檢查我的構作','Check my construction'])+
            (isVertex?targetList.map(([k,l])=>u.button('snap',['準確構作並鎖定'+l[0],'Snap and lock '+l[1]],k,s.lock===k)).join(''):
            u.button('snap',['準確定位至中點','Snap to midpoint'],'mid')+u.button('snap',['準確轉至垂直','Snap to perpendicular'],'right')+u.button('snap',['鎖定垂直平分線','Lock perpendicular bisector'],'perp',s.lock==='perp'))+
            (s.lock?u.button('release',['解除鎖定','Release lock']):''))+
          (s.lock?note(u,['已鎖定'+roles[s.lock][0]+'。拖動 A 以測試。','Locked '+roles[s.lock][1]+'. Move A to test it.']):s.notice==='right'?note(u,['已準確轉至 90°。','Snapped to exactly 90°.']):s.notice==='mid'?note(u,['T 已準確到達中點。','T has snapped to the exact midpoint.']):s.notice==='released'?note(u,['已解除鎖定，可自由移動候選線。','The candidate is free to move again.']):'');
        const opts=Object.keys(presets).map((k,j)=>u.button('preset',[['斜三角形','等腰位置','鈍角位置','直角位置'][j],['Scalene','Isosceles position','Obtuse position','Right-angle position'][j]],k));
        let settings=G.actions(opts.join(''))+u.range('xA',['A 的水平位置','Horizontal position of A'],s.p[0][0],-4,17,.1)+
          u.range('yA',['A 離 BC 的高度','Height of A above BC'],s.p[0][1],2,14,.1)+u.range('turn',['旋轉視圖（°）','Rotate view (°)'],s.turn,-90,90,1);
        if(s.notice==='limit')settings+=note(u,['保留上一個有效三角形。操作區要求高度至少 2 單位，以免控制點擠在一起。','The last valid triangle is retained. The work area uses a minimum height of 2 units to keep handles apart.']);
        const inspect=G.actions(show(u,'lengths','底邊分段','Base subdivisions')+show(u,'right','垂直證據','Perpendicularity')+
          show(u,'angles','頂角分段','Angle parts')+show(u,'roles','所有適用名稱','All applicable names')+show(u,'family','另一條同類線','Another line of this family'));
        const others=[0,1,2].filter(j=>j!==i).map(j=>[j,isVertex?names[j]:names[(j+1)%3]+names[(j+2)%3]]);
        return G.workspace(draw(s,u),controls)+inspect+readout(s,u)+(u.visible('family')?
          select(u,'member',['比較構作位置','Comparison construction'],s.member,others)+note(u,['虛線為另一條準確的'+roles[s.target][0]+'。','The dashed comparison line is an exact '+roles[s.target][1]+'.']):'')+settings;
      }
    };
  }
  const practiceKinds=[['missing','marks'],['exterior','side-anchor'],['relative','coincide']];
  const int=(r,a,b)=>G.integer(r,a,b),choose=(r,items)=>items[int(r,0,items.length-1)];
  function figure(nodes,tri,turn,drawExtra,interactive=false){
    const points=Object.values(nodes).map(q=>rotate(q,turn)),xs=points.map(q=>q[0]),ys=points.map(q=>q[1]);
    const cx=(Math.max(...xs)+Math.min(...xs))/2,cy=(Math.max(...ys)+Math.min(...ys))/2;
    const scale=Math.min(33,(W-98)/(Math.max(...xs)-Math.min(...xs)),(H-86)/(Math.max(...ys)-Math.min(...ys)));
    const v=G.frame(W/2-cx*scale,H/2+cy*scale,scale),turned=Object.fromEntries(Object.entries(nodes).map(([k,p])=>[k,rotate(p,turn)]));
    return u=>{
      let out=G.poly(v,[...tri].map(k=>turned[k]),C.ink,C.teal,.045)+(drawExtra?.(v,turned)||'');
      const center=mul([...tri].map(k=>turned[k]).reduce(add),1/3);
      const entries=Object.entries(turned).map(([text,q])=>{
        const d=sub(q,center),w=norm(d)||1;
        return {q,text,shift:[15*d[0]/w,-15*d[1]/w]};
      });
      if(interactive){
        out+='<g data-student-lines pointer-events="none"></g>';
        for(const {q,text} of entries){
          const [x,y]=v.point(q);
          out+='<g tabindex="0" role="button" data-line-node="'+text+'" data-px="'+x+'" data-py="'+y+'" aria-label="'+text+'"><circle cx="'+x+'" cy="'+y+'" r="14" fill="transparent"/>'+G.point(v,q,C.blue,3.8)+'</g>';
        }
      }else entries.forEach(({q})=>{out+=G.point(v,q,C.ink,3);});
      out+=labelPoints(v,entries);
      const svg=u.svg(out,['練習的三角形及已知點','Practice triangle and given points'],W,H,interactive?'group':'img');
      return interactive?'<div data-line-practice>'+svg+note(u,['可在下方輸入線段名稱，或按次序點選線段的兩端。先作高線，再作中線。','Type each segment below, or select its two endpoints on the diagram. Construct the altitude first, then the median.'])+'<p data-entry-status class="lab-caption" role="status"></p></div>':svg;
    };
  }
  // The two student strokes belong to this question and use its actual labelled points.
  function paintStrokes(panel){
    const root=panel.querySelector('[data-line-practice]'),layer=root?.querySelector('[data-student-lines]');if(!layer)return;
    const ns='http://www.w3.org/2000/svg',fields=panel.querySelectorAll('[data-upper-answer]');
    layer.replaceChildren();
    for(let j=0;j<fields.length;j++){
      const pair=segmentName(fields[j].value);if(pair.length!==2)continue;
      const pts=[...pair].map(k=>root.querySelector('[data-line-node="'+k+'"]'));if(pts.some(p=>!p))continue;
      const l=document.createElementNS(ns,'line');
      for(let i=0;i<2;i++){l.setAttribute('x'+(i+1),pts[i].dataset.px);l.setAttribute('y'+(i+1),pts[i].dataset.py);}
      l.setAttribute('stroke',j?C.purple:C.orange);l.setAttribute('stroke-width','3');
      if(j)l.setAttribute('stroke-dasharray','5 3');layer.append(l);
    }
  }
  function practiceEvents(){
    const host=document.querySelector('[data-form-lab][data-section="6.1-special-lines"]');if(!host)return;
    function selectNode(e){
      const n=e.target.closest?.('[data-line-node]');if(!n)return;
      if(e.type==='keydown'){if(![' ','Enter'].includes(e.key))return;e.preventDefault();}
      const box=n.closest('[data-line-practice]'),panel=box.closest('#practice'),inputs=Array.from(panel?.querySelectorAll('[data-upper-answer]')||[]);
      if(inputs.length!==2||inputs[0].readOnly)return;
      const ch=n.dataset.lineNode;
      if(!box.dataset.source){
        const field=box.dataset.field!==undefined?+box.dataset.field:Math.max(0,inputs.findIndex(i=>!i.value));
        box.dataset.field=String(field);
        inputs[field].value=ch;inputs[field].dispatchEvent(new Event('input',{bubbles:true}));
        box.dataset.source=ch;
        n.setAttribute('aria-pressed','true');n.querySelector('circle:last-child').setAttribute('fill',C.orange);
        box.querySelector('[data-entry-status]').textContent=ch+' → …';
        return;
      }
      const prior=box.dataset.source,priorNode=box.querySelector('[data-line-node="'+prior+'"]');
      priorNode.removeAttribute('aria-pressed');priorNode.querySelector('circle:last-child').setAttribute('fill',C.blue);
      delete box.dataset.source;
      const field=box.dataset.field!==undefined?+box.dataset.field:Math.max(0,inputs.findIndex(i=>!i.value));
      if(prior===ch){
        inputs[field].value='';inputs[field].dispatchEvent(new Event('input',{bubbles:true}));
        box.querySelector('[data-entry-status]').textContent='';return;
      }
      inputs[field].value=prior+ch;inputs[field].dispatchEvent(new Event('input',{bubbles:true}));
      box.dataset.field=String(1-field);box.querySelector('[data-entry-status]').textContent=prior+' → '+ch;
    }
    host.addEventListener('click',selectNode);
    host.addEventListener('keydown',selectNode);
    host.addEventListener('input',e=>{if(e.target.hasAttribute('data-upper-answer'))paintStrokes(e.target.closest('#practice'));});
    host.addEventListener('focusin',e=>{if(e.target.hasAttribute('data-field')){
      const box=e.target.closest('#practice')?.querySelector('[data-line-practice]');if(box)box.dataset.field=e.target.dataset.field;
    }});
    new MutationObserver(records=>{
      if(records.some(a=>Array.from(a.addedNodes).some(n=>n.nodeType===1&&(n.matches('[data-line-practice]')||n.querySelector('[data-line-practice]'))))){
        const panel=host.querySelector('#practice');if(!panel)return;
        paintStrokes(panel);
        const box=panel.querySelector('[data-line-practice]');
        const fields=Array.from(panel.querySelectorAll('[data-upper-answer]'));
        const active=fields.findIndex(el=>!el.readOnly&&/^[A-Z]$/i.test(el.value));
        if(active>=0&&box){
          const name=fields[active].value.toUpperCase(),node=box.querySelector('[data-line-node="'+name+'"]');
          if(node){
            box.dataset.source=name;box.dataset.field=String(active);node.setAttribute('aria-pressed','true');
            node.querySelector('circle:last-child').setAttribute('fill',C.orange);
            box.querySelector('[data-entry-status]').textContent=name+' → …';
          }
        }
      }
    }).observe(host,{subtree:true,childList:true});
  }
  const segClean=x=>String(x??'').normalize('NFKC').trim().toUpperCase();
  function segmentName(x){const raw=segClean(x).replace(/\s+/g,'');return /^[A-Z]{2}$/.test(raw)?raw:'';}
  function sameSeg(x,a,b){const s=segmentName(x);return s===a+b||s===b+a;}
  function numeric(x,v){return G.gradeNumber(String(x??'').trim().replace(/\s*cm$/i,''),v);}
  function subBase(x,apex){
    const s=segClean(x).replace(/[△Δ\s(),，/;:、]/g,'');
    if(s.length===2&&/^[A-Z]{2}$/.test(s))return s;
    if(s.length===3&&/^[A-Z]{3}$/.test(s)&&new Set(s).size===3&&s.includes(apex))return s.replace(apex,'');
    return '';
  }
  function mc(q,choices,correct,r){
    for(let i=choices.length-1;i>0;i--){const j=int(r,0,i);[choices[i],choices[j]]=[choices[j],choices[i]];}
    q.options=choices;q.answer=correct[1];
    q.grade=x=>Array.isArray(x)?x.some(y=>correct.includes(y)):correct.includes(x);
  }
  function generate(r,level,forced,first=false){
    const family=forced||choose(r,practiceKinds[level]),abc=first?'ABC':choose(r,['ABC','PQR','XYZ','DEF','JKL']),[a,b,c]=abc;
    const rot=first?26:int(r,-72,80),q={family},side=first?14:int(r,8,18),h=first?8:int(r,5,13);
    const p={[a]:[int(r,2,4),h],[b]:[0,0],[c]:[side,0]};
    if(family==='missing'||family==='side-anchor'){
      const knownMid=family==='missing',x=side*(knownMid?.5:.35),name=abc.includes('T')?'V':'T';
      p[name]=[x,0];p.U=[x,h*.67];if(near(p[a][0],x))p[a]=[x+1,h];
      q.figure=figure(p,abc,rot,(v,z)=>G.line(v,z.U,z[name],C.orange,2.5)+(knownMid?G.tick(v,z[b],z[name])+G.tick(v,z[name],z[c]):square(v,z[name],sub(z[c],z[name]),sub(z.U,z[name]))));
      const right=['直角記號：UT ⟂ '+b+c,'A right angle: UT ⟂ '+b+c],mid=['等長刻線：'+b+'T = T'+c,'Equal length ticks: '+b+'T = T'+c],arcs=['頂角兩個相等角弧','Two equal arcs at the vertex'],through=['直線經過頂點 '+a,'The line passes through vertex '+a];
      q.prompt=knownMid?['已知 T 是 '+b+c+' 的中點。哪一個額外標記可以證明 UT 是 '+b+c+' 的垂直平分線？','T is the midpoint of '+b+c+'. Which additional mark would prove UT is its perpendicular bisector?']:
        ['保持 UT ⟂ '+b+c+'，沿邊移動 T。還須滿足哪個條件，才能作出此邊的垂直平分線？','Keep UT perpendicular to '+b+c+' and slide T along the side. Which further condition must you construct to obtain its perpendicular bisector?'];
      const correct=knownMid?right:mid;mc(q,[right,mid,arcs,through],correct,r);
      q.hint=['逐一檢查中點及垂直兩個條件。','Check the midpoint and perpendicular conditions separately.'];
      q.solution=['要同時有 '+b+'T = T'+c+' 及 UT ⟂ '+b+c+'。','Both '+b+'T = T'+c+' and UT ⟂ '+b+c+' are required.'];
      q.diagnose=x=>[x].flat().some(y=>through.includes(y))?['垂直平分線可以不經過三角形的對頂點。','A perpendicular bisector can miss the opposite vertex.']:q.hint;
    }else if(family==='marks'){
      const target=first?'angle':choose(r,['angle','median','altitude']);
      let g=basis([p[a],p[b],p[c]],0);
      if(near(g.alt,.5)){p[a][0]-=1;g=basis([p[a],p[b],p[c]],0);}
      p.T=hit(g,parameter(g,target));
      q.figure=figure(p,abc,rot,(v,z)=>G.line(v,z[a],z.T,C.orange,2.4)+(target==='angle'?arc(v,z[a],z[b],z.T,16,C.blue)+arc(v,z[a],z.T,z[c],16,C.blue):
        target==='median'?G.tick(v,z[b],z.T)+G.tick(v,z.T,z[c]):square(v,z.T,sub(z[c],z.T),sub(z[a],z.T))));
      const given=target==='angle'?['兩個角弧等大','the two marked angles are equal']:target==='median'?['兩段底邊有相同的等長刻線','the two base segments have matching length ticks']:['T 有直角記號','a right angle is marked at T'];
      q.prompt=['已知'+given[0]+'。這些標記證明 '+a+'T 是甚麼線？','Given '+given[1]+', which role of '+a+'T follows from the marks?'];
      mc(q,Object.values(roles).slice(),roles[target],r);
      q.hint=['留意刻線標示長度，角弧標示角度，方角標示垂直。','Length ticks, angle arcs and a right-angle square certify different conditions.'];
      q.solution=[a+'T 是'+roles[target][0]+'，因為'+given[0]+'。',a+'T is the '+roles[target][1]+' because '+given[1]+'.'];
      q.diagnose=x=>{
        const value=[x].flat();
        if(target==='angle'&&value.some(v=>roles.median.includes(v)))return ['角弧標示兩個半角相等。中線需要對邊的兩個等長刻線。','The two arcs mark equal half-angles. A median would require matching length ticks on the opposite side.'];
        if(target==='median'&&value.some(v=>roles.angle.includes(v)))return ['現有刻線比較底邊的兩個長度。要證明平分頂角，應比較兩個角弧。','These ticks compare two base lengths. To prove angle bisection, look for a pair of equal angle arcs.'];
        return q.hint;
      };
    }else if(family==='exterior'){
      const x=-int(r,2,5),pool=[...'HMVNKST'].filter(ch=>!abc.includes(ch));
      const labels=first?['H','M','T']:Array.from({length:3},()=>pool.splice(int(r,0,pool.length-1),1)[0]);
      const [foot,mid,other]=labels,u=Math.min(side-1,Math.floor(side*.75));
      p[a]=[x,h];p[foot]=[x,0];p[mid]=[side/2,0];p[other]=[u,0];
      q.figure=figure(p,abc,rot,(v,z)=>G.line(v,z[foot],z[b],C.muted,1.6,'5 4'),true);
      q.prompt=[abc+' 是鈍角三角形。沿 '+b+' 至 '+c+' 的方向量度，'+b+' 的位置是 0，'+c+' 是 '+side+'，'+foot+' 是 '+x+'，'+mid+' 是 '+side/2+'，'+other+' 是 '+u+'。由 '+a+' 作垂線時，垂足落在位置 '+x+'。從 '+a+' 作高線及中線，依序輸入或點選端點。',
        abc+' is obtuse. Measure along the line from '+b+' toward '+c+': '+b+' is at 0, '+c+' at '+side+', '+foot+' at '+x+', '+mid+' at '+side/2+' and '+other+' at '+u+'. The perpendicular from '+a+' meets the line at position '+x+'. Construct the altitude and median from '+a+' by entering or selecting their endpoints.'];
      q.fields=[['高線的端點','Altitude endpoints'],['中線的端點','Median endpoints']];q.answer=[a+foot,a+mid];
      function endpoint(raw){
        const line=segmentName(raw);if(!line.includes(a)||line.length!==2)return null;
        const name=line.replace(a,'');return name!==a&&p[name]?p[name]:null;
      }
      const baseline=sub(p[c],p[b]);
      function altitude(raw){const end=endpoint(raw);return end&&Math.abs(dot(sub(p[a],end),baseline))<eps;}
      q.grade=x=>{if(!Array.isArray(x))return false;const end=endpoint(x[1]);return !!altitude(x[0])&&!!end&&match(end,midpoint(p[b],p[c]));};
      q.hint=['從所選頂點出發。高線尋找直角，中線尋找中點。','Start from the selected vertex. For an altitude find the right angle; for a median find the midpoint.'];
      q.diagnose=x=>{
        if(!Array.isArray(x))return q.hint;
        const s=segmentName(x[0]);
        if(!s.includes(a))return ['高線必須經過題目指定的頂點 '+a+'。','The altitude must pass through the specified vertex '+a+'.'];
        if(!altitude(s))return ['此處的垂足在延長線上。三角形內部的線段沒有與底線垂直。','The perpendicular foot lies on the extension here. The interior candidate is not perpendicular to the baseline.'];
        return ['高線已正確；所作的中線也須經過 '+a+' 和對邊中點。','Your altitude is correct. Join '+a+' to the midpoint of its opposite side for the median.'];
      };
      q.solution=[a+foot+' 經頂點並與底線垂直，'+a+mid+' 連接頂點與對邊中點。',a+foot+' passes through the vertex perpendicular to the supporting line. '+a+mid+' joins the vertex to the opposite midpoint.'];
    }else if(family==='relative'){
      const len=first?16:int(r,2,11)*4;p[c]=[len,0];p.M=[len/2,0];p.N=[len/4,0];
      q.figure=figure(p,abc,rot,(v,z)=>G.line(v,z[a],z.N,C.orange,2.5)+G.line(v,z[a],z.M,C.muted,1.4,'4 4'));
      q.prompt=[b+c+' = '+len+' cm，M 是 '+b+c+' 的中點，N 是 '+b+'M 的中點。固定頂點 '+a+'，寫出一條底邊，使 '+a+'N 是該三角形的中線；再寫出另一條已標示端點的底邊，使它不是中線。求 '+b+'N 和 N'+c+'。',
        b+c+' = '+len+' cm, M is the midpoint of '+b+c+', and N is the midpoint of '+b+'M. Keep vertex '+a+'. Give a base for which '+a+'N is a median, then a different base with labelled endpoints for which it is not. Find '+b+'N and N'+c+'.'];
      q.fields=[['成立的底邊或三角形','Valid base or triangle'],['不成立的底邊或三角形','Invalid base or triangle'],[b+'N (cm)',b+'N (cm)'],['N'+c+' (cm)','N'+c+' (cm)']];
      const rightBase=x=>sameSeg(subBase(x,a),b,'M');
      const wrongBase=x=>{const base=subBase(x,a);return base.length===2&&base[0]!==base[1]&&[...base].every(n=>[b,'M','N',c].includes(n))&&!rightBase(x);};
      q.answer=[b+'M',b+c,len/4,3*len/4];
      q.grade=x=>Array.isArray(x)&&rightBase(x[0])&&wrongBase(x[1])&&numeric(x[2],len/4)&&numeric(x[3],3*len/4);
      q.hint=['找出 N 究竟平分哪一條邊，再比較它與其他底邊兩端的距離。','First identify which segment N bisects. Then compare its distances from the endpoints of a different base.'];
      q.diagnose=x=>!Array.isArray(x)||!rightBase(x[0])?q.hint:!wrongBase(x[1])?['兩個三角形須用不同的底邊，第二條不能也被 N 平分。','Use a different base for the second triangle. N must not bisect that base.']:
        ['底邊選擇正確。從整段長度連續取半，並從全長減去第一小段。','Your base choices work. Halve the full length twice, then subtract the first small segment from the full length.'];
      q.solution=[b+'N = NM = '+len/4+' cm，N'+c+' = '+3*len/4+' cm。'+a+'N 是 △'+a+b+'M 的中線，但不是 △'+abc+' 的中線。',
        b+'N = NM = '+len/4+' cm and N'+c+' = '+3*len/4+' cm. Thus '+a+'N is a median in △'+a+b+'M but not in △'+abc+'.'];
    }else{
      const half=int(r,3,9);p[a]=[half,h];p[b]=[0,0];p[c]=[2*half,0];p.T=[half,0];
      q.figure=figure(p,abc,rot,(v,z)=>G.line(v,z[a],z.T,C.orange,2.5)+G.tick(v,z[a],z[b],2)+G.tick(v,z[a],z[c],2)+G.tick(v,z[b],z.T)+G.tick(v,z.T,z[c]));
      q.prompt=['已知 '+a+b+' = '+a+c+'，T 是 '+b+c+' 的中點。列出直線 '+a+'T 就此頂點和對邊的所有角色代號，以逗號分隔：M 中線、H 高線、A 內角平分線、P 垂直平分線。',
        'Given '+a+b+' = '+a+c+' and T is the midpoint of '+b+c+', list every role of line '+a+'T for this vertex and opposite side. Use comma-separated codes: M median, H altitude, A internal angle bisector, P perpendicular bisector.'];
      q.answer='M,H,A,P';q.grade=x=>[...new Set(segClean(x).split(/[,，、\s]+/).filter(Boolean))].sort().join(',')==='A,H,M,P';
      q.hint=['沿對稱軸比較兩個小三角形，分別檢查頂點、中點、直角及頂角。','Compare the two small triangles along the symmetry axis. Check vertex, midpoint, perpendicularity and equal half-angles separately.'];
      q.diagnose=x=>{
        const chosen=segClean(x).split(/[,，、\s]+/);
        if(!chosen.includes('P'))return ['同一條直線也可以是這條邊的垂直平分線。檢查它是否經中點及垂直。','Also check the role relative to the side itself: does this line pass through its midpoint at a right angle?'];
        if(!chosen.includes('A'))return ['兩小三角形三邊分別相等。比較它們在頂點的角。','The two small triangles agree by SSS. Compare their angles at the apex.'];
        return q.hint;
      };
      q.solution=['M、H、A、P。兩個小三角形由 SSS 全等，對應頂角相等，T 處的兩個鄰補角相等，均為 90°。','M, H, A, P. The two small triangles are congruent by SSS. Their apex angles agree, and the equal supplementary angles at T are both 90°.'];
    }
    q.diagnose||=()=>q.hint;return q;
  }
  const seen=[0,0,0],section={number:1,path:'6.1-special-lines',title:['三角形的四種特殊線','Four Special Lines in a Triangle'],
    modules:[workbench('vertex'),workbench('side')],generate:(r,l)=>generate(r,l),
    practice(r,l){const list=practiceKinds[l],n=seen[l]++;return generate(r,l,list[n%list.length],n<list.length);}};
  (root.S3CentreSections||={})[1]=section;
  if(typeof document!=='undefined')practiceEvents();
  if(typeof module!=='undefined'&&module.exports)module.exports={section,basis,candidate,classify,construction,transform,generate,practiceKinds,feasible};
})(globalThis);
