(() => {
  'use strict';
  const {lesson,T}=S1FoundationUI;
  const tabs = {
    fees: ['收費與找續','Fees & change'],
    ribbons: ['相差與倍數','Difference & multiples'],
    formulas: ['逆用公式','Use formulas in reverse'],
    events: ['事件次序','Order of events']
  };
  const panel=document.createElement('section');
  panel.className='foundation-model lab-panel lab-workspace rc42';
  panel.innerHTML='<div class="rc-tabs"></div><div class="rc-stage"></div>';
  lesson.append(panel);
  const head=panel.firstElementChild, stage=panel.lastElementChild;
  let active;
  const reverse=()=>['formulas','events'].includes(active);
  function renderHead(){
    head.innerHTML=Object.entries(tabs).map(([key,name])=>
      '<button type="button" data-model="'+key+'" aria-pressed="'+(active===key)+'" '+
      (active===key?'data-classroom-activity="'+key+'"':'')+'>'+T(...name)+'</button>').join('');
  }
  function select(key,transfer=false){
    if(active===key&&!transfer)return;
    if(reverse())ReverseApplications.unmount();
    else if(active)ReceiptStudio.unmount();
    stage.replaceChildren();
    active=key;
    renderHead();
    if(reverse())ReverseApplications.mount(stage,key);
    else ReceiptStudio.mount(stage,key,transfer);
  }
  head.addEventListener('click',e=>{
    const key=e.target.closest('button')?.dataset.model;
    if(!key)return;
    select(key);
    head.querySelector('[data-model="'+key+'"]').focus({preventScroll:true});
  });
  document.addEventListener('foundation-language',()=>{
    renderHead();
    if(!reverse())ReceiptStudio.language();
  });
  document.addEventListener('foundation-transfer',()=>select('ribbons',true));
  select('fees');
})();
