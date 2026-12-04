(function(root){
  const epsilon = 1e-8;
  const radians = angle => angle * Math.PI / 180;
  const degrees = angle => angle * 180 / Math.PI;
  const turn = angle => (angle % 360 + 360) % 360;
  const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
  const integer = (random, min, max) => min + Math.floor(random() * (max - min + 1));
  const add = ([x,y],[a,b]) => [x+a,y+b];
  const sub = ([x,y],[a,b]) => [x-a,y-b];
  const mul = ([x,y],k) => [x*k,y*k];
  const dot = ([x,y],[a,b]) => x*a+y*b;
  const cross = ([x,y],[a,b]) => x*b-y*a;
  const norm = p => Math.hypot(...p);
  function projectOntoLine(point,a,b){
    const direction=sub(b,a), lengthSquared=dot(direction,direction);
    if(!lengthSquared)return null;
    return add(a,mul(direction,dot(sub(point,a),direction)/lengthSquared));
  }
  function intersectLines(first,second){
    const det=cross(first.v,second.v);
    if(Math.abs(det)<1e-11)return null;
    return add(first.a,mul(first.v,cross(sub(second.a,first.a),second.v)/det));
  }
  const direction = angle => [Math.cos(radians(angle)), Math.sin(radians(angle))];
  const bearing = ([x,y]) => turn(degrees(Math.atan2(y,x)));
  const angle = (a,b) => degrees(Math.atan2(Math.abs(cross(a,b)),dot(a,b)));
  const rotate = ([x,y],value) => {
    const [c,s] = direction(value);
    return [x*c-y*s,x*s+y*c].map(v=>Math.abs(v-Math.round(v))<epsilon?Math.round(v):v);
  };
  const lerp = (a,b,t) => add(mul(a,1-t),mul(b,t));
  const midpoint = (a,b) => lerp(a,b,.5);
  const at = (p, value, length) => add(p,mul(direction(value),length));
  const near = (a,b) => Math.abs(a-b)<epsilon;
  const clean = n => Number(n.toFixed(8));
  const number = n => String(Object.is(n,-0)?0:clean(n)).replace('-', '−');
  const pair = p => '('+p.map(number).join(', ')+')';
  const round = (n,digits=1) => Number(n.toFixed(digits));
  const angleText = n => number(round(n))+'°';
  const textStyle = 'font-family:var(--font-math);font-weight:400';
  const colors = {
    ink:'var(--lab-ink,#172238)', muted:'var(--lab-muted,#52637a)', teal:'var(--lab-accent,#087a73)',
    blue:'#346db3', purple:'#795acc', orange:'#a85718', grid:'var(--lab-border,#d7e0ec)',
    paper:'var(--lab-paper,#fff)', thin:'var(--lab-control-border,#bac7d8)'
  };
  function frame(cx=320,cy=180,scale=24){
    return {cx,cy,scale,point:([x,y])=>[cx+x*scale,cy-y*scale],world:([x,y])=>[(x-cx)/scale,(cy-y)/scale]};
  }
  const screen = (view,p) => view.point(p).map(n=>n.toFixed(3));
  const loc = (view,p) => screen(view,p).join(',');
  function line(view,a,b,color=colors.ink,width=2,dash=''){
    const [x1,y1]=screen(view,a),[x2,y2]=screen(view,b);
    return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="${width}" stroke-linecap="round"${dash?' stroke-dasharray="'+dash+'"':''}/>`;
  }
  function poly(view,points,stroke=colors.ink,fill='none',opacity=1,dash=''){
    return `<polygon points="${points.map(p=>loc(view,p)).join(' ')}" fill="${fill}" fill-opacity="${opacity}" stroke="${stroke}" stroke-width="2.6" stroke-linejoin="round"${dash?' stroke-dasharray="'+dash+'"':''}/>`;
  }
  function label(view,p,value,color=colors.ink,size=20,shift=[0,0],anchor='middle'){
    const [x,y]=view.point(p);
    return `<text x="${x+shift[0]}" y="${y+shift[1]}" text-anchor="${anchor}" dominant-baseline="central" fill="${color}" style="${textStyle}" font-size="${size}" paint-order="stroke" stroke="${colors.paper}" stroke-width="3" stroke-linejoin="round" pointer-events="none">${root.MathRenderer.escape(value)}</text>`;
  }
  // Point names use screen-space clearances even when the geometry is fitted or rotated.
  function vertexLabels(view,points,width,height,preferred={}) {
    const entries=Object.entries(points).map(([name,world])=>({name,world,at:view.point(world)}));
    const centre=mul(entries.reduce((sum,entry)=>add(sum,entry.at),[0,0]),1/entries.length);
    const used=[];
    return entries.map(({name,world,at})=>{
      const offset=preferred[name]||sub(at,centre);
      const angle=Math.atan2(offset[1],offset[0]);
      const halfWidth=Math.max(8,5.5*name.length+3), halfHeight=12;
      let best,lowest=Infinity;
      for(const radius of [18,25,34,44]){
        for(const turn of [0,-45,45,-90,90,-135,135,180]){
          const theta=angle+radians(turn);
          const x=at[0]+radius*Math.cos(theta),y=at[1]+radius*Math.sin(theta);
          if(x<halfWidth+2||y<halfHeight+2||x>width-halfWidth-2||y>height-halfHeight-2)continue;
          const overlaps=used.filter(b=>Math.abs(x-b.x)<halfWidth+b.halfWidth+3 && Math.abs(y-b.y)<halfHeight+b.halfHeight+3).length;
          const covers=entries.filter(e=>Math.abs(e.at[0]-x)<halfWidth+4 && Math.abs(e.at[1]-y)<halfHeight+4).length;
          const score=10000*overlaps+1000*covers+radius+Math.abs(turn)/36;
          if(score<lowest){best={x,y,halfWidth,halfHeight};lowest=score;}
        }
      }
      if(!best)best={x:clamp(at[0],halfWidth+2,width-halfWidth-2),y:clamp(at[1],halfHeight+2,height-halfHeight-2),halfWidth,halfHeight};
      used.push(best);
      const shift=[best.x-at[0],best.y-at[1]];
      const leader=norm(shift)>26?line(view,world,view.world([best.x,best.y]),colors.thin,1):'';
      return leader+label(view,world,name,colors.ink,18,shift);
    }).join('');
  }
  function labelledFigure(u, label, points, outlines, segments, marks=[], overlay) {
    const coords=Object.values(points), xs=coords.map(p=>p[0]),ys=coords.map(p=>p[1]);
    const xmin=Math.min(...xs),xmax=Math.max(...xs),ymin=Math.min(...ys),ymax=Math.max(...ys);
    const scale=Math.min(360/Math.max(xmax-xmin,1),155/Math.max(ymax-ymin,1));
    const mid=[(xmin+xmax)/2,(ymin+ymax)/2],view=frame(215-mid[0]*scale,108+mid[1]*scale,scale);
    let body=outlines.map(names=>poly(view,[...names].map(n=>points[n]),colors.ink,colors.teal,.07)).join('');
    body+=segments.map(([a,b])=>line(view,points[a],points[b],colors.blue,2)).join('');
    body+=marks.map(([a,b,count])=>tick(view,points[a],points[b],count)).join('');
    if(overlay)body+=overlay(view);
    for(const p of Object.values(points)) body+=point(view,p,colors.ink,3);
    body+=vertexLabels(view,points,430,218);
    return u.svg(body,label,430,218);
  }
  function mark(view,p,key,color=colors.teal,title=key,size=7){
    const [x,y]=screen(view,p);
    return `<g data-lab-point="${key}" data-x="${x}" data-y="${y}" data-step="${view.scale}" style="cursor:grab;touch-action:none" tabindex="0" role="button" aria-label="${root.MathRenderer.escape(title)}"><circle cx="${x}" cy="${y}" r="18" fill="transparent"/><circle cx="${x}" cy="${y}" r="${size}" fill="${color}" stroke="${colors.paper}" stroke-width="2"/></g>`;
  }
  function point(view,p,color=colors.teal,size=5){
    const [x,y]=screen(view,p);
    return `<circle cx="${x}" cy="${y}" r="${size}" fill="${color}" stroke="${colors.paper}" stroke-width="2"/>`;
  }
  function arrow(view,a,b,color,width=2){
    if(norm(sub(b,a))<epsilon)return '';
    const head = bearing(sub(a,b));
    const size = 9 / view.scale;
    return line(view,a,b,color,width)+line(view,b,at(b,head-26,size),color,width)+line(view,b,at(b,head+26,size),color,width);
  }
  function arcPath(view,center,start,span,radius,wedge=false){
    const from=loc(view,at(center,start,radius)),to=loc(view,at(center,start+span,radius));
    const size=radius*view.scale;
    const pieces=span>359.999?'A '+size+','+size+' 0 0 0 '+loc(view,at(center,start+180,radius))+
      ' A '+size+','+size+' 0 0 0 '+from:'A '+size+','+size+' 0 '+(span>180?1:0)+' 0 '+to;
    return wedge?'M '+loc(view,center)+' L '+from+' '+pieces+' Z':'M '+from+' '+pieces;
  }
  function arc(view,center,start,span,radius,color=colors.teal,width=2.8){
    if(span<epsilon)return '';
    return `<path d="${arcPath(view,center,start,span,radius)}" fill="none" stroke="${color}" stroke-width="${width}"/>`;
  }
  function wedge(view,center,start,span,radius,color,selected=false,hit=''){
    return `<path d="${arcPath(view,center,start,span,radius,true)}" fill="${color}" fill-opacity="${selected?.28:.12}" stroke="${color}" stroke-width="${selected?2.8:1.4}"${hit}/>`;
  }
  function right(view,p,start,r,color=colors.purple){
    const a=at(p,start,r), b=at(p,start+90,r), c=add(a,sub(b,p));
    return line(view,a,c,color,2)+line(view,b,c,color,2);
  }
  function inner(points,index){
    const p=points[index], a=sub(points[(index+1)%3],p), b=sub(points[(index+2)%3],p);
    const span=angle(a,b),start=bearing(cross(a,b)>0?a:b);
    return {p,start,span};
  }
  function validTriangle(points){
    return Math.abs(cross(sub(points[1],points[0]),sub(points[2],points[0])))>epsilon;
  }
  function tick(view,a,b,count=1,color=colors.ink){
    const m=midpoint(a,b), theta=bearing(sub(b,a)), size=7/view.scale;
    return Array.from({length:count},(_,i)=>{
      const c=at(m,theta,(i-(count-1)/2)*size*.58);
      return line(view,at(c,theta-90,size*.54),at(c,theta+90,size*.54),color,2);
    }).join('');
  }
  function grid(view,xMin,xMax,yMin,yMax){
    const gridLines=[];
    for(let x=xMin;x<=xMax;x++)if(x!==0)gridLines.push(line(view,[x,yMin],[x,yMax],colors.grid,1));
    for(let y=yMin;y<=yMax;y++)if(y!==0)gridLines.push(line(view,[xMin,y],[xMax,y],colors.grid,1));
    const xAxis=arrow(view,[xMin,0],[xMax+.32,0],colors.muted,1.8), yAxis=arrow(view,[0,yMin],[0,yMax+.32],colors.muted,1.8);
    const numbers=[];
    const step=xMax-xMin>17?2:1;
    for(let x=xMin;x<=xMax;x++)if(x&&x%step===0)numbers.push(label(view,[x,0],number(x),colors.muted,13,[0,12]));
    for(let y=yMin;y<=yMax;y++)if(y&&y%step===0)numbers.push(label(view,[0,y],number(y),colors.muted,13,[-12,0],'end'));
    return gridLines.join('')+xAxis+yAxis+numbers.join('')+
      label(view,[0,0],'O',colors.muted,15,[-11,12])+label(view,[xMax+.55,0],'x',colors.muted,18)+label(view,[0,yMax+.58],'y',colors.muted,18);
  }
  const svg = (body,label='',w=640,h=360) => `<svg class="upper-diagram" viewBox="0 0 ${w} ${h}" role="img" aria-label="${root.MathRenderer.escape(label)}" preserveAspectRatio="xMidYMid meet">${body}</svg>`;
  const workspace = (picture, controls) => '<div class="upper-model-grid"><div>'+picture+'</div><div>'+controls+'</div></div>';
  const actions = buttons => '<div class="controls">'+buttons+'</div>';
  const normalize = value => String(value).normalize('NFKC').replace(/−/g,'-').trim();
  function gradePair(input,p){
    const text=normalize(input).replace(/^\((.*)\)$/,'$1');
    const match=/^([+-]?\d+)\s*[,，]\s*([+-]?\d+)$/.exec(text);
    return !!match&&+match[1]===p[0]&&+match[2]===p[1];
  }
  function gradeNumber(input,answer){
    const raw=normalize(input);
    if(/^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(raw))return near(Number(raw),answer);
    const frac=/^([+-]?\d+)\s*\/\s*(\d+)$/.exec(raw);
    return !!frac&&+frac[2]!==0&&near(+frac[1]/+frac[2],answer);
  }
  const api={projectOntoLine,intersectLines,epsilon,radians,degrees,turn,clamp,integer,add,sub,mul,dot,cross,norm,direction,bearing,angle,rotate,lerp,midpoint,at,near,number,pair,round,angleText,colors,
    frame,line,poly,label,vertexLabels,labelledFigure,mark,point,arrow,arc,wedge,right,tick,inner,validTriangle,grid,svg,workspace,actions,normalize,gradePair,gradeNumber};
  root.S1Planar=api;
  if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(globalThis);
