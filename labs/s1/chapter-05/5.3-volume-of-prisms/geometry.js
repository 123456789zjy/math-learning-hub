/* Orthographic camera: one world unit always means one centimetre. */
(function(root){
  'use strict';
  const R=root.GeometryRenderer, M=root.VolumeModel, NS='http://www.w3.org/2000/svg';
  const cameras=new Map();
  const teachingView = {yaw: .46, pitch: -.32, zoom: 1};
  // Equal projected lengths for all three unit axes in the cube stack.
  const cubeView = R.isometric;
  const defaultView = id => id === 'stack' ? cubeView : teachingView;
  const resetView = id => Object.assign(camera(id), defaultView(id));
  const camera=id=>{if(!cameras.has(id))cameras.set(id,{...defaultView(id)});return cameras.get(id);};
  const rotate=R.rotate;
  function shade(hex, index){
    const brightness=[1,1.08,.93,.8,.93,.8][index];
    const channels=hex.slice(1).match(/../g).map(value=>Math.min(255,Math.round(parseInt(value,16)*brightness)));
    return `rgb(${channels.join(',')})`;
  }
  function draw(svg,solids,{extent=15,width=760,height=460,dimensions=[],annotations=[],wire=[]}={}){
    svg.setAttribute('viewBox',`0 0 ${width} ${height}`);
    const c=camera(svg.id),scale=Math.min(width*.82,height*.95)/extent*c.zoom;
    const fontSize=Math.max(19,15*width/(svg.getBoundingClientRect().width||width));
    const project=p=>R.project(p,c,width/2,height*.52,scale/c.zoom);
    const node=(name,attrs,text)=>{const n=document.createElementNS(NS,name);Object.entries(attrs).forEach(([k,v])=>n.setAttribute(k,v));if(text!==undefined)n.textContent=text;svg.appendChild(n);return n;};
    svg.replaceChildren();
    const faces=[];
    for(const solid of solids){
      const center=solid.center||[0,solid.model.h/2,0],shift=solid.shift||[0,0,0];
      for(const [index,face] of solid.model.faces.entries()){
        if(solid.exposed&&!solid.exposed[index])continue;
        const points=face.p.map(p=>p.map((v,i)=>v-center[i]+shift[i]));
        if(!R.facesViewer(points,c))continue;
        faces.push({points,depth:R.depth(points,c),
          color:solid.color?shade(solid.color,index):(face.role==='base'?'#68bdb5':['#c1dcee','#c8bbed','#a5c7d7','#f2cc90'][face.index%4]),opacity:solid.opacity??1});
      }
    }
    faces.sort((a,b)=>b.depth-a.depth).forEach(f=>node('polygon',{points:f.points.map(p=>project(p).slice(0,2).join(',')).join(' '),fill:f.color,'fill-opacity':f.opacity,stroke:'#31475c','stroke-width':1.1,'stroke-linejoin':'round'}));
    for(const edges of wire){
      const n=edges.points.length/2,lines=[];
      for(let i=0;i<n;i++)lines.push([i,(i+1)%n],[i+n,(i+1)%n+n],[i,i+n]);
      for(const [a,b]of lines){const p=project(edges.points[a]),q=project(edges.points[b]);node('line',{...R.edge(p,q),stroke:'#3b566d','stroke-width':1.5,fill:'none'});}
    }
    const labels=[];
    for(const d of dimensions){
      const a=project(d.a),b=project(d.b),color=d.color||'#172238';
      node('line',{...R.edge(a,b),stroke:color,'stroke-width':3,'stroke-dasharray':d.dash?'7 5':''});
      if(d.perpendicularTo)svg.insertAdjacentHTML('beforeend',
        R.rightAngle(d.a,d.b,d.perpendicularTo,c,width/2,height*.52,scale/c.zoom,.65,color));
      labels.push({...R.labelAnchor(a,b,d.dx,d.dy),text:d.text,color});
    }
    for(const a of annotations){if(a.path){node('polyline',{points:a.path.map(p=>project(p).slice(0,2).join(',')).join(' '),fill:'none',stroke:a.color||'#b83545','stroke-width':2});}else{const p=project(a.p);labels.push({x:p[0],y:p[1],text:a.text,color:a.color});}}
    const occupied=[];
    for(const l of labels){const margin=Math.min(width/3,l.text.length*fontSize*.3+8);let x=Math.max(margin,Math.min(width-margin,l.x)),y=Math.max(fontSize+6,Math.min(height-fontSize,l.y));while(occupied.some(p=>Math.abs(p.y-y)<fontSize+5&&Math.abs(p.x-x)<margin*2)&&y<height-2*fontSize)y+=fontSize+6;occupied.push({x,y});node('text',{x,y,'text-anchor':'middle',fill:l.color||'#172238',style:`font-size:${fontSize}px`},l.text);}
    return {scale};
  }
  function bind(svg,redraw){
    if(svg.dataset.bound)return;svg.dataset.bound='1';const c=camera(svg.id),pointers=new Map();let pinch=null;
    svg.onpointerdown=e=>{pointers.set(e.pointerId,[e.clientX,e.clientY]);svg.setPointerCapture(e.pointerId);};
    svg.onpointermove=e=>{if(!pointers.has(e.pointerId))return;const old=pointers.get(e.pointerId);pointers.set(e.pointerId,[e.clientX,e.clientY]);
      if(pointers.size===2){const p=[...pointers.values()],d=Math.hypot(p[0][0]-p[1][0],p[0][1]-p[1][1]);if(pinch)c.zoom=Math.max(.5,Math.min(2,c.zoom*d/pinch));pinch=d;}
      else{c.yaw+=(e.clientX-old[0])*.012;c.pitch+=(e.clientY-old[1])*.012;}redraw();};
    const end=e=>{pointers.delete(e.pointerId);pinch=null;};svg.onpointerup=end;svg.onpointercancel=end;
    svg.onwheel=e=>{e.preventDefault();c.zoom=Math.max(.5,Math.min(2,c.zoom*(e.deltaY>0?.9:1.1)));redraw();};
    svg.onkeydown=e=>{if(['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','+','-','Home'].includes(e.key)){e.preventDefault();if(e.key==='Home')resetView(svg.id);else if(e.key==='+')c.zoom=Math.min(2,c.zoom*1.1);else if(e.key==='-')c.zoom=Math.max(.5,c.zoom/1.1);else if(e.key==='ArrowLeft')c.yaw-=.12;else if(e.key==='ArrowRight')c.yaw+=.12;else if(e.key==='ArrowUp')c.pitch-=.12;else c.pitch+=.12;redraw();}};
  }
  function tank(svg,points,tankH,liquidH,options={}){
    const wirePoints=[...points.map(([x,z])=>[x,-tankH/2,z]),...points.map(([x,z])=>[x,tankH/2,z])];
    const solids=liquidH>0?[{model:M.prism(points,liquidH),center:[0,tankH/2,0],color:'#71c7e8'}]:[];
    const x=points[1][0],z=points[1][1];
    const annotations=options.showDepth?[0,tankH/2,tankH].flatMap(h=>[
      {path:[[x,-tankH/2+h,z],[x+.4,-tankH/2+h,z]],color:'#52637a'},
      {p:[x+1.1,-tankH/2+h,z],text:`${Number(h.toFixed(2))}`,color:'#52637a'}
    ]):[];
    const dimensions=options.showDepth?[{
      a:wirePoints[0],
      b:[points[0][0],-tankH/2+liquidH,points[0][1]],
      perpendicularTo:wirePoints[1],
      text:options.label||'',dx:-30,dy:-8,color:'#087a73'
    }]:[];
    return draw(svg,solids,{...options,wire:[{points:wirePoints}],annotations,dimensions});
  }
  root.VolumeGeometry={draw,bind,camera,tank,rotate,resetView};
})(window);
