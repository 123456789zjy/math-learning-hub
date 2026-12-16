/* One coordinate frame for the blackboard, question diagrams and answers in 10.1. */
(function(root){
  'use strict';
  const G = root.S1Planar || require('../../../../assets/s1-planar-geometry');
  const M = root.MathRenderer || require('../../../../assets/shared/math-renderer');
  const {sub,cross,dot,pair,colors:C} = G;
  const width=588, height=460, pitch=32;
  const view = G.frame(width/2, height/2, pitch);
  const snap = (xy,step=1) => view.world(xy).map(n=>Math.round(n)*step || 0);
  const inside = ([x,y],step=1) => Math.abs(x)<=8*step && Math.abs(y)<=6*step;

  function parsePair(text){
    const raw=String(text).trim().replace(/[０-９＋－，（）]/g,c=>String.fromCharCode(c.charCodeAt(0)-0xfee0)).replaceAll('−','-');
    const m=/^\s*([+-]?\d+)\s*,\s*([+-]?\d+)\s*$/.exec(
      raw.startsWith('(') && raw.endsWith(')') ? raw.slice(1,-1) : raw);
    if(!m) return null;
    const p=m.slice(1).map(n=>Number(n)||0);
    return p.every(Number.isSafeInteger)?p:null;
  }
  function gcd(a,b){return b?gcd(b,a%b):a;}
  function one(n,d=1){
    const displayed=n.map(v=>{
      const k=gcd(Math.abs(v),d);
      return M.number(v/k,d/k);
    });
    return {kind:'one',point:n.map(v=>v/d||0),exact:'('+displayed.join(', ')+')'};
  }

  // Integer givens. Test both closed segments before dividing, so a meeting on
  // an extension never rounds into an endpoint. A point is not a line segment.
  function meet(a,b,c,d){
    const r=sub(b,a), s=sub(d,c), v=sub(c,a);
    if(!dot(r,r)||!dot(s,s)) return {kind:'invalid'};
    let den=cross(r,s), t=cross(v,s), u=cross(v,r);
    if(!den){
      if(u) return {kind:'none'};
      const along=p=>dot(sub(p,a),r);
      const [first,last]=along(c)<along(d)?[c,d]:[d,c];
      const lo=along(first)>0?first:a, hi=along(last)<dot(r,r)?last:b;
      if(along(lo)>along(hi)) return {kind:'none'};
      return along(lo)===along(hi)?one(lo):{kind:'overlap',overlap:[lo,hi]};
    }
    if(den<0){den=-den;t=-t;u=-u;}
    if(t<0||u<0||t>den||u>den) return {kind:'none'};
    return one(a.map((v,i)=>v*den+t*r[i]),den);
  }
  function axis(a,b,key){
    const i=key==='x'?1:0;
    if(a[0]===b[0] && a[1]===b[1]) return {kind:'invalid'};
    if(!a[i]&&!b[i]) return {kind:'overlap',overlap:[a,b]};
    if(a[i]*b[i]>0) return {kind:'none'};
    const n=Math.abs(a[i]), m=Math.abs(b[i]);
    return one(a.map((v,j)=>v*m+b[j]*n),m+n);
  }

  // Each point keeps its centre tappable even when adjacent targets overlap.
  // Clip only the touching sides of transparent hit areas to their bisectors.
  function clip(p,others){
    let poly=[[0,0],[width,0],[width,height],[0,height]];
    for(const q of others) {
      const v=sub(q,p);
      if(!dot(v,v)||dot(v,v)>96**2) continue;
      const f=t=>dot(v,sub(t,p))-dot(v,v)/2;
      poly=poly.flatMap((a,i)=>{
        const b=poly[(i+1)%poly.length], x=f(a), y=f(b);
        const out=x<=0?[a]:[];
        if((x<=0)!==(y<=0)) out.push(G.lerp(a,b,x/(x-y)));
        return out;
      });
    }
    return poly.length===4&&poly[0][0]===0&&poly[0][1]===0&&poly[2][0]===width&&poly[2][1]===height
      ? '' : 'clip-path:polygon('+poly.map(p=>p.map(n=>n.toFixed(2)+'px').join(' ')).join(',')+') view-box';
  }
  function plot(u,o={}){
    const {points={},step=1,active,grips={},edges=[],dashed=[],guides,quadrant}=o;
    const v=G.frame(view.cx,view.cy,pitch/step);
    const lines=[], ticks=[], regions=[], labels=[], ink=[], targets=[];
    const box=(x,y,w,h)=>({x,y,w,h});
    const taken=[box(573,216,13,13),box(311,14,13,13)];
    const overlaps=(p,b)=>Math.abs(p.x-b.x)<p.w+b.w && Math.abs(p.y-b.y)<p.h+b.h;
    const grid=(a,b,c,w,dash)=>G.line(view,a,b,c,w,dash);
    const shade=(x,y,w,h)=>regions.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#d9f3ed"/>`);
    if(points[quadrant]){
      const [x,y]=points[quadrant];
      if(x&&y) shade(x<0?38:294,y>0?38:230,256,192);
      if(!y) shade(38,224,512,12);
      if(!x) shade(288,38,12,384);
    }
    if(Number.isFinite(o.column)) shade(v.point([o.column,0])[0]-7,38,14,384);
    if(Number.isFinite(o.row)) shade(38,v.point([0,o.row])[1]-7,512,14);
    const axisX='#056e69',axisY='#984811',purple='#6743ad',red='#af3654';
    for(let i=-8;i<=8;i++) if(i){
      lines.push(grid([i,-6],[i,6],i%2?'#d9e4ee':'#c4d4e1',1.05));
      ticks.push(grid([i,-.12],[i,.12],axisX,1.8));
    }
    for(let j=-6;j<=6;j++) if(j){
      lines.push(grid([-8,j],[8,j],j%2?'#d9e4ee':'#c4d4e1',1.05));
      ticks.push(grid([-.12,j],[.12,j],axisY,1.8));
    }
    lines.push(grid([-8.45,0],[8.5,0],axisX,2.35),grid([0,-6.45],[0,6.5],axisY,2.35),
      `<path d="M560 224l12 6 -12 6z" fill="${axisX}"/><path d="M288 28l6 -12 6 12z" fill="${axisY}"/>`,
      G.label(view,[8.67,0],'x',axisX,25,[0,-19]),G.label(view,[0,6.63],'y',axisY,25,[20,0]));
    if(o.index) [[1,1,'I'],[-1,1,'II'],[-1,-1,'III'],[1,-1,'IV']].forEach(([x,y,n])=>{
      labels.push(G.label(view,[x*5.3,y*6.62],n,C.muted,21));taken.push(box(294+170*x,230-212*y,22,12));
    });
    if(points[guides]){
      const [x,y]=points[guides];
      const line=(to,colour,dash)=>G.line(v,points[guides],to,colour,2.7,dash);
      const foot=(p,col)=>{const [cx,cy]=v.point(p);return `<circle cx="${cx}" cy="${cy}" r="5" fill="${col}" stroke="white" stroke-width="1.6"/>`;};
      ink.push('<g data-coordinate-guides>',
        y?line([x,0],axisX,'7 5')+foot([x,0],axisX):'',
        x?line([0,y],axisY,'2 5')+foot([0,y],axisY):'','</g>');
    }
    const segments=[];
    function segment(key,i,isDash){
      const a=points[key[0]],b=points[key[1]];
      if(!a||!b) return;
      const col=i%2?purple:'#245da1';
      ink.push(`<g data-segment="${M.escape(key)}">${G.line(v,a,b,col,3.3,isDash?'9 5':'')}</g>`);
      segments.push([v.point(a),v.point(b)]);
    }
    edges.forEach((key,i)=>segment(key,edges.length===2?i:0,false));
    dashed.forEach((key,i)=>segment(key,key==='BD'?1:i,true));
    if(o.mark) ink.push(G.line(v,...o.mark,red,7));
    const names=Object.keys(points).sort((a,b)=>Number(a===active)-Number(b===active));
    const groups=new Map(), handles=names.filter(k=>grips[k]).map(k=>v.point(points[k]));
    const obstruct=[];
    for(const k of names){
      const [x,y]=v.point(points[k]),key=x+','+y;
      const col=k==='T'?purple:k==='P'?red:k===o.secondary?purple:k===active||names.length===1?axisX:C.ink;
      const grip=grips[k],silent=k===o.quiet, hollow=k===o.secondary||k==='T';
      const current=groups.get(key)||{x,y,items:[],col};
      if(!silent) current.items.push(k);
      if(k===active) current.col=col;
      groups.set(key,current);
      obstruct.push(box(x,y,10,10));
      let mark;
      if(k==='T') mark=`<path d="M${x} ${y-12}l12 12 -12 12 -12 -12z" fill="none" stroke="${col}" stroke-width="3.5"/>`;
      else if(hollow) mark=`<circle cx="${x}" cy="${y}" r="11.5" fill="none" stroke="${col}" stroke-width="3"/>`;
      else mark=`<circle cx="${x}" cy="${y}" r="${silent?7:k===active?8.5:6.5}" stroke="${silent?C.muted:'#fff'}" stroke-width="2.2" fill="${silent?'white':col}"/>`;
      if(k===active&&grip&&!silent) mark=`<circle cx="${x}" cy="${y}" r="15" fill="${col}" opacity=".14"/>`+mark;
      ink.push(`<g data-grid-point="${M.escape(k)}">${mark}</g>`);
      if(grip){
        const desc=silent?u.t('拖動整組線段','Move the pair of segments'):u.t('移動點','Move point')+' '+k;
        targets.push(`<circle class="g101-hit" cx="${x}" cy="${y}" r="26" fill="transparent" style="${clip([x,y],handles)}" data-lab-point="${M.escape(grip)}" data-lab-tap data-step="${pitch}" data-x="${x}" data-y="${y}" tabindex="0" role="button" aria-label="${M.escape(desc)}"/>`);
      }
    }

    function text(x,y,str,col,size,dx,dy){
      return G.label(view,view.world([x,y]),str,col,size,[dx,dy]);
    }
    function axisNumber(x,y,str,shifts,col){
      for(const [dx,dy] of shifts){
        const b=box(x+dx,y+dy,5.4*str.length,10);
        if([...obstruct,...taken].some(t=>overlaps(t,b))) continue;
        labels.push(text(x,y,str,col,19,dx,dy));taken.push(b);return;
      }
    }
    axisNumber(294,230,'O',[[-16,17],[16,17],[-16,-17],[16,-17]],C.ink);
    for(let i=-8;i<=8;i+=2) if(i)axisNumber(294+i*pitch,230,G.number(i*step),[[0,18],[0,-18]],axisX);
    for(let j=-6;j<=6;j+=2) if(j)axisNumber(294,230-j*pitch,G.number(j*step),[[-20,0],[20,0]],axisY);

    // Score several positions in the SVG frame; never label a derived fractional
    // intersection at a nearby grid point. Co-located points share a single label.
    for(const {x,y,items,col} of groups.values()){
      if(!items.length) continue;
      const str=items.sort().join('·'), w=6*str.length+1;
      let best, score=Infinity;
      for(const radius of [22,31,45,58,74]){
        for(const [i,dir] of [[1,-1],[-1,-1],[1,1],[-1,1],[0,-1],[1,0],[0,1],[-1,0]].entries()){
          const norm=Math.hypot(...dir), dx=(radius+w-6)*dir[0]/norm,dy=radius*dir[1]/norm;
          const b=box(x+dx,y+dy,w,11);
          if(b.x<w+2||b.x>width-w-2||b.y<14||b.y>height-14)continue;
          let s=radius+i/20;
          if(Math.abs(b.x-294)<w+1||Math.abs(b.y-230)<11)s+=22;
          if(taken.some(t=>overlaps(t,b))) s+=160;
          if(obstruct.some(t=>overlaps(t,b))) s+=300;
          if(segments.some(([a,c])=>{
            const line=G.projectOntoLine([b.x,b.y],a,c);
            return line && dot(sub(line,a),sub(line,c))<=0 && G.norm(sub(line,[b.x,b.y]))<11;
          }))s+=21;
          if(s<score){best={b,dx,dy};score=s;}
        }
      }
      if(!best) continue;
      taken.push(best.b);
      labels.push(text(x,y,str,col,22,best.dx,best.dy));
    }
    const name=u.text(o.name||['直角坐標平面','Coordinate plane']);
    const tap=o.tap?`<rect x="22" y="22" width="544" height="416" fill="transparent" data-lab-tap data-lab-point="${M.escape(o.tap)}"/>`:'';
    return `<svg class="upper-diagram grid101" role="${tap||targets.length?'group':'img'}" aria-label="${M.escape(name)}" viewBox="0 0 ${width} ${height}"><g pointer-events="none">${[...regions,...lines,...ticks,...ink,...labels].join('')}</g>${tap}${targets.join('')}</svg>`;
  }
  const api={snap,inside,parsePair,pair,meet,axis,plot};
  root.Grid101=api;
  if(typeof module!=='undefined'&&module.exports) module.exports=api;
})(globalThis);
