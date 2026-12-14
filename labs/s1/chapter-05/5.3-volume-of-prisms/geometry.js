/* Orthographic camera: one world unit always means one centimetre. */
(function(root){
  'use strict';
  const R=root.GeometryRenderer, M=root.VolumeModel, NS='http://www.w3.org/2000/svg';
  const cameras=new Map();
  const teachingView = {yaw: .46, pitch: -.32, zoom: 1};
  // Equal projected lengths for all three unit axes in the cube stack.
  const cubeView = R.isometric;
  const defaultView = id => ({panX:0,panY:0,roll:0,...(id==='stack'?cubeView:teachingView)});
  const resetView = id => Object.assign(camera(id), defaultView(id));
  const camera=id=>{if(!cameras.has(id))cameras.set(id,{...defaultView(id)});return cameras.get(id);};
  const rotate=R.rotate;
  function shade(hex, index){
    const brightness=[1,1.08,.93,.8,.93,.8][index];
    const channels=hex.slice(1).match(/../g).map(value=>Math.min(255,Math.round(parseInt(value,16)*brightness)));
    return `rgb(${channels.join(',')})`;
  }
  function draw(svg,solids,{extent=15,width=svg.clientWidth,height=svg.clientHeight,dimensions=[],annotations=[],wire=[]}={}){
    svg.setAttribute('viewBox',`0 0 ${width} ${height}`);
    const c=camera(svg.id);
    const scale=(svg.lockedScale||Math.min(width-46,height-50)/extent)*c.zoom;
    svg.lastScale=scale/c.zoom;
    const cx=width/2+c.panX,cy=height/2+c.panY;
    const fontSize=16;
    const project=p=>R.project(p,c,cx,cy,scale/c.zoom);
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
          color:solid.color?shade(solid.color,index):(face.role==='base'?'#77c9be':['#c1dcee','#9cc1e0','#a5c7d7','#accce3'][face.index%4]),opacity:solid.opacity??1});
      }
    }
    faces.sort((a,b)=>b.depth-a.depth).forEach(f=>node('polygon',{points:f.points.map(p=>project(p).slice(0,2).join(',')).join(' '),fill:f.color,'fill-opacity':f.opacity,stroke:'#31475c','stroke-width':1.1,'stroke-linejoin':'round'}));
    for(const edges of wire){
      const n=edges.points.length/2,lines=[];
      for(let i=0;i<n;i++)lines.push([i,(i+1)%n],[i+n,(i+1)%n+n],[i,i+n]);
      for(const [a,b]of lines){
        const p=project(edges.points[a]),q=project(edges.points[b]);
        const hidden=edges.hidden?.(a,b);
        node('line',{...R.edge(p,q),stroke:hidden?'#708499':'#3b566d','stroke-width':1.5,
          'stroke-dasharray':hidden?'5 4':'none',fill:'none'});
      }
    }
    const labels=[];
    for(const d of dimensions){
      const a=project(d.a),b=project(d.b),color=d.color||'#172238';
      node('line',{...R.edge(a,b),stroke:color,'stroke-width':3,'stroke-dasharray':d.dash?'7 5':''});
      if(d.perpendicularTo)svg.insertAdjacentHTML('beforeend',
        R.rightAngle(d.a,d.b,d.perpendicularTo,c,cx,cy,scale/c.zoom,15/scale,color));
      labels.push({...R.labelAnchor(a,b,d.dx,d.dy),text:d.text,color});
    }
    for(const a of annotations){if(a.path){node('polyline',{points:a.path.map(p=>project(p).slice(0,2).join(',')).join(' '),fill:'none',stroke:a.color||'#b83545','stroke-width':2});}else{const p=project(a.p);labels.push({x:p[0],y:p[1],text:a.text,color:a.color});}}
    const occupied=[];
    for(const l of labels){const margin=Math.min(width/3,l.text.length*fontSize*.3+8);let x=Math.max(margin,Math.min(width-margin,l.x)),y=Math.max(fontSize+6,Math.min(height-fontSize,l.y));while(occupied.some(p=>Math.abs(p.y-y)<fontSize+5&&Math.abs(p.x-x)<margin*2)&&y<height-2*fontSize)y+=fontSize+6;occupied.push({x,y});node('text',{x,y,'text-anchor':'middle',fill:l.color||'#172238',style:`font-size:${fontSize}px`},l.text);}
    return {scale,project};
  }
  function grip(svg,[x,y],key,dx,dy,color,label){
    const angle=Math.atan2(dy,dx)*180/Math.PI;
    svg.insertAdjacentHTML('beforeend','<g data-drag="'+key+'" transform="translate('+x+' '+y+')" cursor="grab">'+
      '<circle fill="transparent" r="22"/><circle fill="'+color+'" r="13" stroke="white" stroke-width="2.5"/>'+
      '<path transform="rotate('+angle+')" d="M-3 -4L-7 0L-3 4M3 -4L7 0L3 4" fill="none" stroke="white" stroke-width="2.2"/></g>');
    svg.lastElementChild.setAttribute('aria-label',label);
    return svg.lastElementChild;
  }
  function tank(svg,points,tankH,liquidH,options={}){
    const zero=options.zero??tankH/2;
    const wirePoints=[...points.map(([x,z])=>[x,-zero,z]),...points.map(([x,z])=>[x,tankH-zero,z])];
    const solids=liquidH>0?[{model:M.prism(points,liquidH),center:[0,zero,0],color:options.color||'#71c7e8'}]:[];
    // Both moulds and tanks are convex. An edge behind BOTH adjacent
    // faces is a hidden construction line of the container.
    const n=points.length,cam=camera(svg.id);
    const side=points.map((_,i)=>{
      const j=(i+1)%n;
      return R.facesViewer([j,i,i+n,j+n].map(k=>wirePoints[k]),cam);
    });
    const bottom=R.facesViewer(wirePoints.slice(0,n),cam);
    const top=R.facesViewer(wirePoints.slice(n).reverse(),cam);
    const hidden=(a,b)=>!side[a%n]&&!(b-a===n?side[(a+n-1)%n]:a<n?bottom:top);
    const x=points[1][0],z=points[1][1];
    const annotations=options.showDepth&&options.ticks!==false?[0,tankH/2,tankH].flatMap(h=>[
      {path:[[x,-zero+h,z],[x+.4,-zero+h,z]],color:'#52637a'},
      {p:[x+1.1,-zero+h,z],text:`${Number(h.toFixed(2))}`,color:'#52637a'}
    ]):[];
    const screenX=wirePoints.slice(0,n).map(p=>R.rotate(p,cam)[0]);
    const i=screenX.indexOf(Math.min(...screenX)),next=(i+1)%n,prev=(i+n-1)%n;
    const dimensions=options.showDepth?[{
      a:wirePoints[i],
      b:[points[i][0],-zero+liquidH,points[i][1]],
      perpendicularTo:wirePoints[screenX[next]>screenX[prev]?next:prev],
      text:options.label||'',dx:-36,dy:Math.abs(Math.cos(cam.pitch))<.15?-30:-5,color:'#a7520e'
    }]:[];
    const view=draw(svg,solids,{...options,wire:[{points:wirePoints,hidden}],annotations,dimensions});
    if(options.showDepth&&options.ticks===false){
      const label=svg.querySelector('text:not([data-right-angle])');
      const [left]=view.project(wirePoints[i]);
      const mark=svg.querySelector('text[data-right-angle]');
      if(mark&&left<32)mark.setAttribute('x',left+25);
      // On a narrow phone or a wide mould the left margin cannot hold a
      // depth label. Reserve the top margin instead of covering the marker.
      if(label&&left<label.textContent.length*9.5+15){
        label.setAttribute('x',svg.clientWidth/2);
        label.setAttribute('y',18);
      }
    }
    return view;
  }
  root.VolumeGeometry={draw,grip,camera,tank,rotate,resetView};
})(window);
