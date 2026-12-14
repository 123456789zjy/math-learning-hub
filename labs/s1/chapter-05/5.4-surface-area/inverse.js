/* P54d. Paper pieces remain rigid. The ruler is independent of the givens.
   A and B are congruent end papers. The other IDs walk the boundary once. */
(function(host){
  'use strict';
  const node=typeof module!=='undefined'&&module.exports;
  if(node){
    require('../../../../assets/polygon-geometry.js');
    require('../../../../assets/prism-model.js');
  }
  const prism=host.PrismMath;
  const cases={
    parallel:['平行四邊形底 · 柱高','Prism height'],
    triangle:['直角三角形底 · 斜邊','Hypotenuse'],
    box:['長方體 · 未知棱','Cuboid edge']
  };
  // Each variation is a pair of known dimensions. In the first family the
  // horizontal displacement is private geometry. The oblique edge is given.
  const examples={
    parallel:[[7,4],[10,4],[8,3],[6,4],[9,3]],
    triangle:[[3,4],[6,8],[5,12],[4.5,6]],
    box:[[4,6],[3,7],[6,5],[4,8],[5,7]]
  };
  function initial(kind='parallel',index=0){
    return {kind,index,height:({parallel:6,triangle:7,box:5})[kind],removed:[],trial:2,ruler:false,show:false,trace:false};
  }
  function model(s){
    const {kind:k,index,height:h}=s;
    const pair=examples[k]?.[index];
    if(!pair||!Number.isInteger(index)||!Number.isFinite(h)||h<3||h>9||!Number.isInteger(2*h))throw new RangeError('Invalid dimensions');
    const [a,b]=pair,shift=k==='parallel'?(b===4?3:4):0;
    const triangle=k==='triangle';
    const points=triangle?[[0,0],[a,0],[a,b]]:[[0,0],[a,0],[a+shift,b],[shift,b]];
    const g=prism.geometry(points,h);
    const {B,P,T,edges}=g;
    const unknown=triangle?edges[2]:h;
    // Lay the triangle strip with its hypotenuse first, anchored at the trial origin.
    const widths=triangle?[edges[2],edges[0],edges[1]]:edges;
    const faces=[B,B,...widths.map(w=>w*h)].map((area,i)=>({
      id:'ABCDEF'[i],area,known:i<2||triangle&&i>2,width:widths[i-2],base:i<2
    }));
    const taken=faces.filter(f=>s.removed.includes(f.id));
    const canSubtract=taken.every(f=>f.known);
    const deducted=canSubtract?taken.reduce((n,f)=>n+f.area,0):null;
    const left=faces.filter(f=>!s.removed.includes(f.id));
    const strip=left.every(f=>!f.base)&&canSubtract;
    const isolated=strip&&left.length===1&&triangle;
    return {a,b,h,shift,points,B,P,T,edges,widths,faces,triangle,unknown,symbol:k==='parallel'?'h':'x',
      taken,left,canSubtract,deducted,remainder:canSubtract?T-deducted:null,strip,isolated};
  }
  // The displayed input is a given only. For h unknown, vary total paper,
  // admitting exactly those totals that correspond to a half-centimetre step.
  function bounds(m){
    return m.triangle?[3,9,.5]:[2*m.B+3*m.P,2*m.B+9*m.P,m.P/2];
  }
  function setGiven(s,v){
    const m=model(s),[lo,hi,step]=bounds(m);
    if(!Number.isFinite(v)||v<lo||v>hi||!Number.isInteger((v-lo)/step))return false;
    s.height=m.triangle?v:(v-2*m.B)/m.P;
    return true;
  }
  function take(s,id,remove){
    if(!model(s).faces.some(f=>f.id===id)||s.removed.includes(id)===remove)return false;
    s.removed=remove?[...s.removed,id]:s.removed.filter(key=>key!==id);
    return true;
  }
  function reasoning(m){
    const {a,b,B,P,h,T,edges,triangle,unknown}=m;
    const base=a+' × '+b+(triangle?' ÷ 2':'');
    if(triangle&&m.canSubtract&&m.taken.some(f=>!f.base)){
      const widths=m.taken.filter(f=>!f.base).map(f=>f.width);
      if(widths.length===1){
        const keep=m.left.find(f=>f.known&&!f.base).width,area=(unknown+keep)*h;
        return [base+' = '+B+' cm²',T+' − 2 × '+B+' − '+widths[0]+' × '+h+' = '+area+' cm²',
          area+' ÷ '+h+' − '+keep+' = '+unknown+' cm'];
      }
      return [base+' = '+B+' cm²',T+' − 2 × '+B+' − ('+a+' + '+b+') × '+h+' = '+unknown*h+' cm²',
        unknown*h+' ÷ '+h+' = '+unknown+' cm'];
    }
    const steps=[base+' = '+B+' cm²',T+' − 2 × '+B+' = '+P*h+' cm²'];
    if(triangle)steps.push(P*h+' ÷ '+h+' = '+P+' cm',P+' − '+a+' − '+b+' = '+unknown+' cm');
    else steps.push('2 × ('+a+' + '+edges[1]+') = '+P+' cm',P*h+' ÷ '+P+' = '+unknown+' cm');
    return steps;
  }
  const api={initial,model,take,reasoning,bounds,setGiven,examples};
  if(node){module.exports=api;return;}
  const navy='#172238',teal='#086964',blue='#2b629c',amber='#a7520e',violet='#6544ad';
  const pts=points=>points.map(p=>p.join(',')).join(' ');
  const line=(a,b,col,extra='')=>'<line x1="'+a[0]+'" y1="'+a[1]+'" x2="'+b[0]+'" y2="'+b[1]+'" stroke="'+col+'" '+extra+'/>';
  const label=(x,y,v,col=navy,italic=false)=>'<text x="'+x+'" y="'+(y+6)+'" fill="'+col+'"'+(italic?' font-style="italic"':'')+'>'+v+'</text>';
  const angle=(x,y,d,sz,c)=>'<path d="M '+x+' '+(y-sz)+' h '+(d*sz)+' v '+sz+'" fill="none" stroke="'+c+'"/>';
  const measured=(m,s)=>s.show?m.unknown:m.symbol;
  const limit=m=>m.triangle?14:10;
  function layout(svg,m){
    const W=Math.max(244,svg.clientWidth),H=Math.max(290,svg.clientHeight);
    const gutter=W<440?20:32;
    const length=Math.max(m.P,m.triangle?limit(m):0);
    const scale=Math.min((W-84-gutter)/length,(H-(m.triangle?135:94))/(m.b+(m.triangle?9:10)));
    const bottom=H-(m.triangle?79:38),start=(W-length*scale-gutter)/2+4;
    const x=m.triangle?start:start-19,y=m.triangle?bottom+48:bottom;
    return {W,H,gutter,scale,bottom,start,x,y};
  }
  function draw(svg,m,s,T){
    const {W,H,gutter,scale:k,bottom,start,x,y}=layout(svg,m);
    svg.setAttribute('viewBox','0 0 '+W+' '+H);
    const off=s.removed,alt=m.b*k,wide=(m.a+m.shift)*k,ty=alt+22;
    const at=(i,dx,dy,art)=>{
      const f=m.faces[i],out=off.includes(f.id);
      return '<g transform="translate('+dx+' '+dy+')" data-inv-face="'+f.id+'" class="'+(out?'iv-away':'iv-here')+'">'+art+'</g>';
    };
    let out='<defs><pattern id="iv-hatch" width="9" height="9" patternUnits="userSpaceOnUse"><path d="M0 0h9v9H0z" fill="#f3f5f8"/><path d="M0 9L9 0" stroke="#c5cfdc"/></pattern></defs>';
    // The end paper on the left carries all of its given dimensions.
    const tri=m.triangle,spacing=Math.max(25,Math.min(54,W/12));
    const end=m.points.map(([a,b])=>[a*k,-b*k]);
    for(let i=0;i<2;i++){
      const id=m.faces[i].id;
      const dx=W/2+(i?spacing/2:-wide-spacing/2)+(off.includes(id)?(i?1:-1)*14:0);
      let art='<polygon class="iv-piece" points="'+pts(end)+'" stroke="'+teal+'" fill="#c4e7df"/>';
      const center=tri?[wide*.64,-alt*.32]:m.shift?[(m.shift+.52*m.a)*k,-alt/2]:[wide/2,-alt/2];
      art+=label(...center,id,teal);
      if(i===0){
        art+=label(m.a*k/2,14,m.a,teal);
        if(tri){
          art+=angle(wide,0,-1,Math.min(10,k*.48),teal);
          art+=label(wide+13,-alt/2,m.b,teal);
          art+=label(wide/2-13,-alt/2-11,measured(m,s),navy,!s.show);
        }else if(m.shift){
          const x0=m.shift*k;
          art+=line([x0,-alt],[x0,0],violet,'stroke-dasharray="5 4"');
          art+=angle(x0,0,1,Math.min(10,.6*k),violet);
          art+=label(x0+10,-alt/2,m.b,violet);
          art+=label(x0/2-12,-alt/2,m.edges[1],teal);
          if(s.trace)art+=line([0,0],[x0,-alt],teal,'class="iv-trace"')+line([m.a*k,0],[wide,-alt],teal,'class="iv-trace"');
        }else{
          art+=angle(0,0,1,Math.min(10,.6*k),teal)+label(-12,-alt/2,m.b,teal);
        }
      }
      out+=at(i,dx,ty,art);
    }
    // Repack all remaining faces into a contiguous row. Deducted pieces
    // retain their real dimensions to the right of the gap.
    const height=m.h*k,rows=[m.left.filter(f=>!f.base),m.taken.filter(f=>!f.base)];
    let dx=start;
    for(const [group,faces] of rows.entries()){
      if(group)dx+=gutter;
      for(const f of faces){
        const i=m.faces.indexOf(f),w=f.width*k;
        const hidden=tri&&f.id==='C';
        let art='<rect class="iv-piece" width="'+w+'" height="'+height+'" y="'+(-height)+'" stroke="'+blue+'" fill="#d2e5f8"/>';
        art+=label(w/2,-height/2,f.id,blue);
        art+=label(w/2,16,hidden?measured(m,s):f.width,hidden?navy:blue,hidden&&!s.show);
        if(s.trace&&(i===3||i===5))art+=line([0,0],[w,0],teal,'class="iv-trace"');
        out+=at(i,dx,bottom,art);
        dx+=w;
      }
    }
    const last=rows[0].length?start+rows[0].reduce((n,f)=>n+f.width*k,0):dx;
    out+=line([last,bottom],[last,bottom-height],amber);
    out+=angle(last,bottom,-1,Math.min(11,.72*k),amber);
    out+=label(last+(rows.every(r=>r.length)?gutter/2:16),bottom-height/2,tri?m.h:measured(m,s),amber,!tri&&!s.show);
    if(s.ruler&&(!tri||!off.includes('C'))){
      const endOf=v=>tri?[x+v*k,y]:[x,y-v*k];
      const length=limit(m),handle=endOf(s.trial);
      out+=line(endOf(0),endOf(length),'#9893b4');
      for(let i=0;i<=length;i++){
        const [tx,ty]=endOf(i);
        out+=line([tx,ty],[tx+(tri?0:5),ty+(tri?-5:0)],violet);
      }
      out+=line(endOf(0),handle,violet,'class="iv-trace"');
      out+=line(handle,tri?[handle[0],bottom-height]:[last,handle[1]],violet,'stroke-dasharray="5 4" pointer-events="none" data-iv-guide');
      out+='<g data-inv-grip transform="translate('+handle.join(' ')+')" aria-label="'+T('拖動試尺','Drag the trial ruler')+'">'+
        '<circle r="23" fill="transparent"/><circle r="12" stroke="white" fill="'+violet+'"/>'+
        '<path d="M-7 0H7 M-3 -4L-7 0L-3 4 M3 -4L7 0L3 4" fill="none" stroke="white" transform="rotate('+(tri?0:90)+')"/></g>';
    }
    svg.innerHTML=out;
    // The moving guide must pass behind the paper dimensions, even when its
    // position happens to coincide with a printed digit or a face identifier.
    if(svg.querySelector('[data-iv-guide]')){
      for(const face of svg.querySelectorAll('[data-inv-face]')){
        const labels=document.createElementNS(svg.namespaceURI,'g');
        labels.setAttribute('transform',face.getAttribute('transform'));
        labels.setAttribute('data-inv-label',face.dataset.invFace);
        labels.setAttribute('pointer-events','none');
        labels.append(...face.querySelectorAll('text'));
        svg.append(labels);
      }
    }
  }


  function render({root,s,T,save,cancel,active}){
    const button=(key,caption)=>'<button type="button" data-iv="'+key+'">'+caption+'</button>';
    const title=T('先移開哪幾塊紙，留下哪一段可以倒找長度？','Which papers could you set aside to find the missing length?');
    root.innerHTML='<div class="iv-board">'+
      '<div class="iv-start"><label><span>'+T('已知總面積','Total surface area')+'</span><strong id="iv-total"></strong></label>'+
      '<span>'+title+'</span></div>'+
      '<div class="iv-main"><div>'+
      '<svg id="iv-papers" role="group" aria-label="'+T('點紙片移開或放回，長度單位為厘米','Tap a face to set it aside or put it back. Lengths in centimetres.')+'"></svg>'+
      '<div id="iv-arithmetic" aria-live="polite"></div>'+
      '<div id="iv-try"><label for="iv-ruler"></label><input type="range" id="iv-ruler" min="0" step=".5"></div></div>'+
      '<div class="iv-tools"><select id="iv-kind" aria-label="'+T('選擇所求','Choose the unknown')+'">'+
      Object.entries(cases).map(([k,name])=>'<option value="'+k+'">'+T(...name)+'</option>').join('')+'</select>'+
      '<div><label id="iv-prompt" for="iv-given"></label><input type="range" id="iv-given"></div>'+
      '<div class="iv-controls">'+button('trial',T('試尺','Trial ruler'))+button('work',T('揭示倒算','Show reasoning'))+'</div>'+
      '<div id="iv-hint" aria-live="polite"></div>'+
      '<div><p>'+T('點紙片，或向右拖移開、向左拖放回','Tap a face, or drag right to remove and left to return.')+'</p>'+
      '<div class="iv-controls iv-faces">'+Array.from('ABCDEF',id=>button(id,id)).join('')+'</div></div>'+
      '<div class="iv-controls">'+button('ends',T('移開兩底','Set aside both ends'))+button('clear',T('放回全部','Return all'))+'</div>'+
      '<div class="iv-controls">'+button('example',T('換底形尺寸','Change base sizes'))+button('trace',T('沿底周走','Trace the perimeter'))+'</div></div></div></div>';
    const q=selector=>root.querySelector(selector);
    const btn=id=>q('[data-iv="'+id+'"]');
    const svg=q('#iv-papers'),kind=q('#iv-kind'),given=q('#iv-given'),ruler=q('#iv-ruler');
    const text=(id,value)=>{const el=q(id);el.hidden=!value;el.textContent=value;};
    function repaint(){
      const m=model(s);
      const {T:total,taken,triangle,canSubtract,strip,isolated,remainder}=m;
      kind.value=s.kind;
      text('#iv-total',total+' cm²');
      text('#iv-prompt',triangle?T('柱高','Prism height')+'  '+m.h+' cm':T('改總面積','Change total area')+' (cm²)');
      const [min,max,step]=bounds(m);
      given.min=min;given.max=max;given.step=step;given.value=triangle?m.h:total;
      btn('trace').hidden=s.kind!=='parallel';
      btn('trace').setAttribute('aria-pressed',s.trace);
      btn('ends').disabled=s.removed.includes('A')&&s.removed.includes('B');
      btn('clear').disabled=!taken.length;
      btn('F').hidden=triangle;
      for(const {id} of m.faces){
        const b=btn(id),away=s.removed.includes(id);
        b.setAttribute('aria-pressed',away);
        b.setAttribute('aria-label',(away?T('放回','Return'):T('移開','Set aside'))+' '+id);
      }
      const noRuler=triangle&&s.removed.includes('C');
      btn('trial').disabled=noRuler;
      btn('trial').setAttribute('aria-pressed',s.ruler&&!noRuler);
      btn('work').setAttribute('aria-pressed',s.show);
      btn('work').textContent=s.show?T('隱藏倒算','Hide reasoning'):T('揭示倒算','Show reasoning');
      q('#iv-try').hidden=!s.ruler||noRuler;
      ruler.max=limit(m);ruler.value=s.trial;
      text('#iv-try label',T('拖動紫色量尺','Drag the purple ruler')+'   '+s.trial+' cm');
      const math=q('#iv-arithmetic');
      math.classList.toggle('iv-warn',!canSubtract);
      if(!taken.length)math.textContent=T('圖中長度以 cm 為單位。','All lengths are in cm.');
      else if(!canSubtract){
        const unknown=taken.filter(f=>!f.known).map(f=>f.id).join(', ');
        math.textContent=unknown+' · '+T('這塊紙有未知邊，可以直接扣去它的面積嗎？再點可放回。','This paper has an unknown edge. Can we subtract its area yet? Tap to return it.');
      }else{
        const subtotal=total+taken.map(f=>' − '+f.area).join('')+' = '+remainder+' cm²';
        math.innerHTML='<span>'+T('剩下','Remaining')+'</span> <span class="iv-math">'+subtotal+'</span>';
      }
      const hints=[];
      if(s.trace)hints.push(T('沿邊界走會經過兩條斜邊。紫色虛線在底面內，只用來算底面積。','The boundary follows both sloping edges. The dashed line inside the base is for its area.'));
      if(s.show){
        const knownSides=m.taken.filter(f=>!f.base&&f.known).length;
        const note=triangle?(canSubtract&&knownSides===2?
          T('扣去兩底和兩塊已知的側面，再把餘下面積除以柱高。','Subtract the ends and both known sides. Divide the remaining area by the prism height.'):
          canSubtract&&knownSides===1?
          T('扣兩底及已移開的側面。把餘下兩面的總闊度減去已知闊度。','Take off both ends and the side set aside. Subtract the known width from the two remaining widths together.'):
          T('先扣兩底，側面積除以柱高得到周界，再扣兩股。','Subtract both ends. Divide the side area by the prism height for the perimeter, then subtract the two legs.')):
          T('先扣兩底。把側面排齊，紙帶的闊度總和就是底周界。','Subtract both ends. The widths of the rectangles add up to the base perimeter.');
        hints.push(note);
        const eqs=reasoning(m),output=eqs.pop();
        hints.push('<div class="iv-math">'+eqs.join('<br>')+'<br><i>'+m.symbol+'</i> = '+output+'</div>');
      }else if(strip){
        hints.push(isolated?T('只剩一張紙。哪條已知邊可以用作除數？','One rectangle remains. Which known length can you divide by?'):
          triangle?T('先找剩下紙帶的總闊度，還是再移開一塊已知面？','Find the remaining strip width first, or set aside another known face?'):
          T('把紙帶攤平後，哪一段對應底周界？','Which length of this strip matches the perimeter?'));
      }
      q('#iv-hint').hidden=!hints.length;q('#iv-hint').innerHTML=hints.join('<br>');
      draw(svg,m,s,T);
    }
    function toggle(id){
      if(!model(s).faces.some(f=>f.id===id))return;
      save();take(s,id,!s.removed.includes(id));repaint();
    }
    for(const id of 'ABCDEF')btn(id).onclick=()=>toggle(id);
    kind.onchange=()=>{save();Object.assign(s,initial(kind.value));repaint();};
    btn('example').onclick=()=>{
      save();
      Object.assign(s,initial(s.kind,(s.index+1)%examples[s.kind].length));
      repaint();
    };
    btn('ends').onclick=()=>{
      save();
      for(const id of 'AB')take(s,id,true);
      repaint();
    };
    btn('clear').onclick=()=>{save();s.removed=[];repaint();};
    for(const [name,key] of [['work','show'],['trial','ruler'],['trace','trace']]){
      btn(name).onclick=()=>{save();s[key]=!s[key];repaint();};
    }
    for(const el of [given,ruler]){
      let editing=false;
      el.oninput=()=>{
        if(!editing){save();editing=true;}
        if(el===given)setGiven(s,+el.value);
        else s.trial=+el.value;
        repaint();
      };
      el.onchange=el.onblur=()=>{editing=false;};
      el.onpointercancel=()=>{if(editing){editing=false;cancel();}};
    }
    let drag=null;
    svg.onpointerdown=e=>{
      if(e.button||drag||!e.isPrimary)return;
      const handle=e.target.closest('[data-inv-grip]'),face=e.target.closest('[data-inv-face]');
      if(!handle&&!face)return;
      const m=model(s),l=layout(svg,m);
      drag={id:e.pointerId,face:face?.dataset.invFace,origin:[e.clientX,e.clientY],changed:false,layout:l,m};
      svg.setPointerCapture(e.pointerId);
    };
    function move(e){
      if(!drag||e.pointerId!==drag.id||!active())return;
      const {face,layout:l,m}=drag;
      if(face){
        const piece=svg.querySelector('[data-inv-face="'+face+'"]'),dx=e.clientX-drag.origin[0];
        if(Math.abs(dx)<8&&!drag.preview)return;
        if(!drag.preview){
          drag.preview=piece.cloneNode(true);
          drag.preview.removeAttribute('data-inv-face');
          drag.preview.setAttribute('pointer-events','none');
          const labels=svg.querySelector('[data-inv-label="'+face+'"]');
          if(labels){
            drag.preview.append(...labels.cloneNode(true).children);
            labels.setAttribute('opacity','.23');
          }
          svg.append(drag.preview);
          piece.setAttribute('opacity','.23');
        }
        drag.preview.setAttribute('transform','translate('+Math.max(-44,Math.min(44,dx))+' 0) '+piece.getAttribute('transform'));
        drag.preview.setAttribute('class',dx>20?'iv-away':dx< -20?'iv-here':piece.getAttribute('class'));
        return;
      }
      const b=svg.getBoundingClientRect();
      const raw=m.triangle?e.clientX-b.left-l.x:l.y-(e.clientY-b.top);
      const v=Math.max(0,Math.min(limit(m),Math.round(2*raw/l.scale)/2));
      if(s.trial===v)return;
      if(!drag.changed){save();drag.changed=true;}
      s.trial=v;repaint();
    }
    svg.onpointermove=move;
    svg.onpointerup=e=>{
      if(!drag||e.pointerId!==drag.id)return;
      const {face,origin:[x,y]}=drag;
      if(face&&drag.preview){
        const dx=e.clientX-x;
        if(Math.abs(dx)>20&&(dx>0)!==s.removed.includes(face))toggle(face);
        else draw(svg,model(s),s,T);
      }else if(face&&Math.hypot(x-e.clientX,y-e.clientY)<8){
        const at=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-inv-face]');
        if(at?.dataset.invFace===face)toggle(face);
      }else if(drag.changed)move(e);
      drag=null;
    };
    svg.onpointercancel=svg.onlostpointercapture=e=>{
      if(drag&&e.pointerId===drag.id){
        const changed=drag.changed;drag=null;
        if(changed)cancel();
        else draw(svg,model(s),s,T);
      }
    };
    repaint();
    const observer=new ResizeObserver(()=>{if(active()&&!drag)draw(svg,model(s),s,T);});
    observer.observe(svg);
    return ()=>observer.disconnect();
  }
  host.SurfaceInverse={...api,initial:()=>initial(),render};
})(globalThis);
