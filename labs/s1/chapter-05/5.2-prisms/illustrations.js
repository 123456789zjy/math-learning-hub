/* Overlays use the solid's world coordinates. The small, true-shape plans
   have their own common ruler and never inherit perspective or camera roll. */
window.PrismIllustrations = (() => {
  const M=PrismMath;
  const xyz = p=>p.slice(0,2).join(',');
  const path = points=>points.map(xyz).join(' ');
  const centre = p=>p[0].map((_,i)=>p.reduce((t,a)=>t+a[i],0)/p.length);
  const add = (a,b)=>a.map((v,i)=>v+b[i]);
  const minus = (a,b)=>a.map((v,i)=>v-b[i]);
  const offset = (a,d,k)=>a.map((v,i)=>v+d[i]*k);
  const clamp = (v,lo,hi)=>Math.min(hi,Math.max(lo,v));
  const line = ([x,y],[u,v],attrs='')=>'<line x1="'+x+'" y1="'+y+'" x2="'+u+'" y2="'+v+'" '+attrs+'/>';
  const dot = ([x,y],radius,attrs)=>'<circle cx="'+x+'" cy="'+y+'" r="'+radius+'" '+attrs+'/>';
  const text = ([x,y],name,attrs='')=>'<text x="'+x+'" y="'+y+'" text-anchor="middle" '+attrs+'>'+name+'</text>';
  const projected=(svg)=>{
    const w=svg.clientWidth,h=svg.clientHeight;
    svg.setAttribute('viewBox','0 0 '+w+' '+h);
    return {w,h};
  };
  function grip(p,name,color,title,dx,dy){
    const turn=Math.atan2(dy,dx)*180/Math.PI;
    return '<g class="grip52" data-drag="'+name+'" role="slider" aria-label="'+title+'" transform="translate('+xyz(p)+')">'+
      '<title>'+title+'</title><circle r="22" fill="transparent"/><circle r="13" fill="'+color+'" stroke="white" stroke-width="2.5"/>'+
      '<path d="M-3 -4 L-7 0 L-3 4 M3 -4 L7 0 L3 4" stroke="white" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" fill="none" transform="rotate('+turn+')"/></g>';
  }
  function vertex(p,i,hidden=false){
    return '<g class="vertex52" data-drag="vertex" data-base-vertex="'+i+'">'+dot(p,22,'fill="transparent"')+dot(p,6.5,hidden===true?'data-concealed fill="white" stroke="#087a73" stroke-width="2.6" stroke-dasharray="4 2"':'fill="#087a73" stroke="white" stroke-width="2"')+'</g>';
  }
  function section(points){
    if(points.every(a=>M.hypot(a,points[0])<1e-7))return dot(points[0],5,'data-prism-section data-section-point fill="#924708"');
    if(points.length===2)return line(...points,'data-prism-section stroke="#a7520e" stroke-width="3"');
    return '<polygon data-prism-section points="'+path(points)+'" fill="#ffcd79" fill-opacity=".73" stroke="#9c4a10" stroke-width="2.4"/>';
  }
  function altitude(view,test,basePoint,edgePoint,withEdge=true){
    const pr=view.project;
    const a=pr(basePoint),b=pr(test.head),f=pr(test.foot),q=pr(test.alongBase);
    const split=M.hypot(basePoint,test.foot)>1e-7;
    let art=split?line(a,f,'class="extend52"'):'';
    if(split)art+=line(f,offset(f,minus(q,f),Math.min(1,28/Math.max(.1,M.hypot(q,f)))),'class="extend52"');
    if(withEdge)art+=line(a,pr(edgePoint),'data-pick="edge" class="edge52"');
    art+=line(f,b,'data-pick="height" class="high52"')+dot(f,3.5,'fill="#a7520e"')+
      view.rightAngle(test.foot,test.head,test.alongBase);
    const mid=centre([f,b]);
    // The perpendicular sign already denotes a height seen end-on.
    return Math.hypot(f[0]-b[0],f[1]-b[1])<23?art:art+text([mid[0]-13,mid[1]-5],'h','class="h52"');
  }
  function triangleGuide(view,base,c,warning,T){
    const pr=view.project,alt=c.alt;
    const points=base.map(pr);
    // A line viewed along its length can collapse two distinct vertices
    // to one screen point. Keep both names and both world positions.
    const near=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])<20;
    const grouped=new Set();
    let art=points.map((p,i)=>{
      const next=points[(i+1)%3];
      const hit=line(p,next,'data-triangle-edge="'+i+'" stroke="transparent" stroke-width="30" cursor="pointer"');
      if(grouped.has(i))return hit;
      const group=points.map((v,j)=>j).filter(j=>!grouped.has(j)&&near(p,points[j]));
      group.forEach(j=>grouped.add(j));
      const name=group.map(j=>'ABC'[j]).join('/');
      if(group.length>1)warning.push(T(name+' 在這個視角重疊，轉動立體可分辨兩點。',name+' overlap in this view. Turn the solid to separate them.'));
      const dir=minus(p,centre(points)),length=Math.hypot(dir[0],dir[1]);
      const label=offset(p,dir,(group.length>1?39:20)/Math.max(1,length));
      return hit+text([label[0],label[1]+5],name);
    }).join('');
    if(c.r.altitude){
      const p=pr(alt.head),q=pr(alt.foot);
      art+=line(pr(alt.a),pr(alt.b),'stroke="#087a73" stroke-width="4" pointer-events="none"');
      if(alt.t<0||alt.t>1)art+=line(pr(alt.t<0?alt.a:alt.b),q,'class="extend52"');
      const mark=view.rightAngle(alt.foot,alt.head,alt.alongBase,'#6851bc');
      // Keep the two edge-on ⊥ symbols distinct when the feet coincide.
      const right=mark.startsWith('<text')&&c.r.prismH?
        '<g transform="translate(32 0)">'+mark+'</g>':mark;
      art+=line(p,q,'stroke="#6851bc" stroke-dasharray="7 4" stroke-width="3" data-triangle-height pointer-events="none"')+right;
    }
    return art;
  }
  // Prefer an adjacent base edge with room for a projected square.
  function markerDirection(view,test,base){
    const f=view.project(test.foot),h=minus(view.project(test.head),f);
    const score=p=>{
      const d=minus(view.project(p),f);
      return Math.abs(h[0]*d[1]-h[1]*d[0])/Math.max(.001,M.hypot(p,test.foot));
    };
    const alternative=add(test.foot,minus(base.at(-1),base[0]));
    if(score(alternative)>score(test.alongBase)+.01)test.alongBase=alternative;
  }
  function proofMarks(points,base){
    const facts=PolygonMath.classify(base);
    if(!facts.angles)return '';
    const same=arr=>Math.max(...arr)-Math.min(...arr)<1e-7;
    const equalEdges=same(facts.lengths),equalAngles=same(facts.angles);
    return points.map((p,i)=>{
      const a=points[(i+points.length-1)%points.length],b=points[(i+1)%points.length];
      const v=minus(b,p),m=centre([p,b]),len=Math.hypot(...v),n=[-v[1]/len,v[0]/len];
      const before=offset(p,minus(a,p),11/M.hypot(a,p)),after=offset(p,v,11/len);
      return (equalEdges?line(offset(m,n,-5),offset(m,n,5),'data-equal-side stroke="#113e4a" stroke-width="2"'):'')+
        (equalAngles?'<path data-equal-angle d="M'+xyz(before)+' A11,11 0 0 1 '+xyz(after)+'" fill="none" stroke="#703c99" stroke-width="2"/>':'');
    }).join('');
  }
  function preview(svg,c,k,drag){
    const {w,h}=projected(svg),pair=c.tab===1,axial=c.axial&&k;
    // A profile at a different height is translated, never stretched, to centre.
    const flat=(p,vertical=false)=>p.map(([x,y,z])=>[x,vertical?y:z]);
    const base=c.g.p,origin=centre(base);
    const maxX=Math.max(...base.map(p=>Math.abs(p[0]-origin[0])));
    const maxY=Math.max(...base.map(p=>Math.abs(p[1]-origin[1])))*(pair&&c.s.solid==='equalEnds'?2:1);
    const scale=Math.min((w-44)/(2*maxX),(h-44)/Math.max(2*maxY,c.axial?c.s.h:0));
    const fit=drag?.svg===svg&&drag.plan?drag.plan:{scale,origin};
    const place=(p,o=fit.origin)=>p.map(([x,y])=>[(x-o[0])*fit.scale+w/2,h/2-(y-o[1])*fit.scale]);
    const reference=place(base);
    let art='<polygon points="'+path(reference)+'" class="'+(pair?'reference52':'plan52')+'"/>';
    if(pair){
      const p=flat(k?c.b:c.a,axial);
      art+=section(place(p,centre(p)));
      if(c.r.overlay&&k)art+='<polygon data-overlay points="'+path(reference)+'" fill="none" stroke="#087a73" stroke-width="2.5" stroke-dasharray="5 4"/>';
    }else{
      if(c.tab===6&&c.r.regular)art+=proofMarks(reference,base);
      art+=reference.map(vertex).join('');
    }
    svg.innerHTML=art;
    return fit;
  }
  function draw(c,T,drag,views){
    const {s,u,r,g,tab}=c,comparison=tab===1;
    const main=views.querySelector('#main-view'),other=views.querySelector('#second-view');
    const preview1=views.querySelector('#base-preview'),preview2=views.querySelector('#second-preview');
    const inspect=tab===0&&r.roles||tab===6&&(r.regular||r.roles)||comparison&&r.cut;
    const show=(el,on)=>{el.toggleAttribute('hidden',!on);if(!on)el.replaceChildren();};
    show(other,comparison);show(preview1,inspect);show(preview2,comparison&&inspect);
    views.classList.toggle('dual52',comparison);
    views.classList.toggle('inspect52',!!inspect);
    const {w,h}=projected(main);
    if(!w||!h)return {};
    if(comparison)projected(other);
    const models=comparison?[g,c.other]:[g];
    const bounds=[];
    if(tab===2){
      for(const [i,j] of g.bases)for(const pair of [[i,j],[j,i]])bounds.push(M.checkBases(g,...pair).foot);
    }
    if(tab===3||tab===6&&!u.bent)bounds.push(M.checkBases(g,0,1).foot);
    if(c.alt)bounds.push(c.alt.foot);
    const frame=PrismScene.frame(models,u.cam,w,h,bounds);
    const map=new Map();
    const warning=[];
    if(drag?.edgeOn)warning.push(T('底面正對側邊，轉一轉再拖動。','The base is edge-on. Turn to edit.'));
    models.forEach((model,k)=>{
      const svg=k?other:main;
      const view=drag?.lock&&drag.svg===svg?drag.view:frame.view(model);
      const pr=view.project;
      const stage=tab===0?s.stage:3;
      const partial=tab===0&&s.pull>0&&s.pull<100?M.geometry(g.p,s.h*s.pull/100,s.s*s.pull/100):model;
      const data={view,axes:{}};
      const base=g.rows[0],top=g.rows.at(-1);
      const axis=(name,p,q,n,color,title)=>{
        const from=pr(p),to=pr(q),[dx,dy]=minus(to,from);
        if(Math.hypot(dx,dy)<5){warning.push(T('轉一轉再拖動','Turn to drag'));return '';}
        data.axes[name]=[dx/n,dy/n];
        return grip(from,name,color,title,dx,dy);
      };
      const flags={
        model:partial,stage,roles:r.roles,wire:comparison&&r.cut,
        labels:tab===2?u.ids:null,selected:tab===2?u.selected:[],
        highlight:tab===3&&r.side?u.facet+2:null,
        feature:tab===4?u.feature:null,marked:tab===4?u.marked[u.feature]:[],hidden:r.hiddenStructure,
        badEdges:drag?.bad||[]
      };
      let art=view.draw(flags);
      if(tab===0||tab===6){
        if(!stage||tab===6||r.roles||r.correspondence){
          if(stage===3)art+='<polygon points="'+path(base.map(pr))+'" fill="none" stroke="#0b645c" stroke-width="1.8" stroke-dasharray="5 4" pointer-events="none"/>';
          art+=base.map((v,i)=>vertex(pr(v),i,stage===3&&view.hiddenAt(v))).join('');
        }
        if(tab===0){
          const a=centre(base),b=centre(top),ab=minus(b,a),here=offset(a,ab,s.pull/100);
          if(r.correspondence&&stage){
            const i=u.pair,label=String.fromCharCode(65+i),p=pr(base[i]),q=pr(partial.rows[1][i]);
            art+=line(p,q,'data-prism-correspondence class="guide52"')+
              text([p[0]-15,p[1]+12],label,'data-prism-match')+text([q[0]+14,q[1]-6],label+'′','data-prism-match');
          }
          if(s.pull<100)art+=line(pr(here),pr(b),'class="guide52"')+dot(pr(b),4,'fill="#a7520e"');
          art+=axis('pull',here,add(here,ab),100,'#ae570f',T('拉出另一底面','Pull out the other base'));
        }else if(u.bent&&r.height){
          art+='<polyline points="'+path(g.rows.map(row=>pr(row[0])))+'" class="edge52" fill="none"/>';
        }
      }
      if(comparison){
        art+=text([22,27],k?'B':'A','class="tag52"');
        if(r.cut){
          const slice=k?c.b:c.a;
          const a=centre(slice),along=k&&c.axial?[0,0,s.d]:[s.s,s.h,0];
          if(r.path)art+='<polyline data-track points="'+path(model.rows.map(row=>pr(row[0])))+'" class="edge52" fill="none"/>'+
            line(pr(model.rows[0][0]),pr(model.rows.at(-1)[0]),'class="extend52"');
          art+=section(slice.map(pr));
          const paddle=pr(a);
          const right=clamp(paddle[0]+36,22,w-22);
          const pivot=k&&c.axial&&slice.length===2||M.hypot(slice[0],slice.at(-1))<1e-7;
          if(pivot){
            const gripArt=axis('t',a,add(a,along),100,'#a7520e',T('移動截面','Move cut'));
            art+=line(paddle,[right,paddle[1]],'class="guide52"')+'<g transform="translate('+(right-paddle[0])+' 0)">'+gripArt+'</g>';
          }else art+=axis('t',a,add(a,along),100,'#a7520e',T('移動截面','Move cut'));
        }
      }
      if(tab===2&&r.height&&c.test?.valid){
        const face=g.faces[u.selected[0]],a=face[0];
        markerDirection(view,c.test,face);
        art+=altitude(view,c.test,a,c.test.head,false);
      }
      if(tab===3||tab===6&&!u.bent){
        if(c.alt)art+=triangleGuide(view,base,c,warning,T);
        if(r.prismH||tab===6&&r.height){
          const test=M.checkBases(g,0,1);
          if(tab===6||!s.s)markerDirection(view,test,base);
          art+=altitude(view,test,base[0],top[0],tab===6||r.lateral===true);
          if(Math.abs(Math.cos(u.cam.pitch))<.085)warning.push(T('柱高沿視線方向，請轉動。','Height is end-on. Turn the solid.'));
        }
        if(tab===3){
          if(!r.prismH&&r.lateral)art+=line(pr(base[0]),pr(top[0]),'data-pick="edge" class="edge52"');
          if(s.triCase)art+=axis('d',base[2],add(base[2],[0,0,s.d]),s.d,'#087a73',T('改變底面深度','Change depth'));
          const a=centre(top),end=top[Math.floor(g.n/2)];
          art+=axis('s',a,add(a,[s.w,0,0]),s.w,'#6851bc',T('平推底面','Slide base'))+
            axis('h',end,add(end,[0,s.h,0]),s.h,'#af540e',T('改變柱高','Change height'));
        }
      }
      svg.innerHTML=art;
      map.set(svg,data);
    });
    if(inspect)map.set(preview1,{plan:preview(preview1,c,0,drag)});
    if(comparison&&inspect)preview(preview2,c,1);
    return {map,warning:warning[0]};
  }
  return {draw,clamp};
})();
