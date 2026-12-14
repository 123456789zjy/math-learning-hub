(function(root){
  function connect(surface,{target,drop,preview}){
    let active=null,suppressClick=false;
    const hit=e=>{
      const node=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-receiver]');
      return surface.contains(node) ? node : null;
    };
    function clean(){
      if(!active)return;
      active.highlight?.classList.remove('drop-active');
      active.node.classList.remove('drag-source');
      active.ghost?.remove();
      active=null;
    }
    surface.addEventListener('pointerdown',e=>{
      if(active||e.button!==0||!e.isPrimary)return;
      suppressClick=false;
      const node=e.target.closest('[data-object]');
      if(!node)return;
      active={node,id:e.pointerId,x:e.clientX,y:e.clientY,ghost:null,highlight:null};
      node.setPointerCapture(e.pointerId);
    });
    surface.addEventListener('pointermove',e=>{
      if(e.pointerId!==active?.id)return;
      if(!active.ghost&&Math.hypot(e.clientX-active.x,e.clientY-active.y)<7)return;
      if(!active.ghost){
        active.ghost=document.createElement('span');
        active.ghost.className='drag-ghost math'+(active.node.classList.contains('term-card')?' term-card':'');
        active.ghost.innerHTML=preview?.(active.node.dataset.object) ?? active.node.innerHTML;
        document.body.append(active.ghost);
        active.node.classList.add('drag-source');
      }
      active.ghost.style.left=e.clientX+'px';
      active.ghost.style.top=e.clientY+'px';
      const receiver=hit(e);
      active.highlight?.classList.remove('drop-active');
      active.highlight=receiver&&target(active.node.dataset.object,receiver.dataset.receiver)?receiver:null;
      active.highlight?.classList.add('drop-active');
    });
    surface.addEventListener('pointerup',e=>{
      if(e.pointerId!==active?.id)return;
      const moving=!!active.ghost;
      const from=active.node.dataset.object, to=hit(e)?.dataset.receiver;
      clean();
      if(moving){
        suppressClick=true;
        if(to!==undefined)drop(from,to);
      }
    });
    surface.addEventListener('pointercancel',clean);
    surface.addEventListener('lostpointercapture',clean);
    surface.addEventListener('click',e=>{
      if(e.detail&&suppressClick){ suppressClick=false; e.stopImmediatePropagation(); e.preventDefault(); }
    },true);
    function cancel(){
      // Pointer capture can still deliver a click to the original card on
      // release after Esc, even when the drag never reached the threshold.
      if(active)suppressClick=true;
      clean();
    }
    cancel.active=()=>Boolean(active);
    return cancel;
  }
  root.AlgebraDrag={connect};
})(globalThis);
