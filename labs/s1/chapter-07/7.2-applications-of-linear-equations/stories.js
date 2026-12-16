(function (root) {
  'use strict';
  const chapter = root.S1Labs?.[7] || require('../../../../assets/s1-chapter-07.js').chapter;
  const section = chapter.sections[1];
  const M = root.MathRenderer || require('../../../../assets/shared/math-renderer.js');
  const N = root.SchoolNumbers || require('../../../../assets/shared/number-engine.js');
  const x = M.variable('x');
  function signed(n) { return String(n).replace(/^-/, '−'); }
  function offset(d) { return x + (d === 0 ? '' : d < 0 ? ' − '+(-d) : ' + '+d); }
  function number(n,d=1) {
    const pair = Array.isArray(n) ? n : N.frac(n,d);
    return root.S1EquationBoard.number(pair);
  }
  function evidence(content,extra='') {
    return '<div class="s72-evidence '+extra+'" data-lab-result>' + content + '</div>';
  }
  function drag(value,label,selected=false) {
    return '<button type="button" data-lab-action="pick" data-value="'+M.escape(value)+
      '" data-object="'+M.escape(value)+'" aria-pressed="'+selected+'">'+label+'</button>';
  }
  function drop(key,inner) {
    return '<button type="button" data-lab-action="place" data-value="'+M.escape(key)+
      '" data-receiver="'+M.escape(key)+'">'+inner+'</button>';
  }
  function install(index,mod) {
    const module = {
      title:mod.title || section.modules[index]?.title,
      ...mod,
      presentationActions:['pick',...(mod.presentationActions||[])],
      resetPresentationOn:mod.resetPresentationOn||['scene'],
      reset:mod.reset||mod.initial,
      restore:s=>({...s,pick:''}),
      cancelSelection:s=>s.pick ? {...s,pick:''} : s,
      act(s,key,value) {
        if(key==='pick')return {...s,pick:s.pick===value?'':value};
        if(key==='drop'){
          const [pick,target]=value.split('|');
          if (!pick || !target || pick.startsWith('practice:') || target.startsWith('practice:'))return s;
          const selected={...s,pick};
          const changed=mod.act(selected,'place',target);
          if(!changed||changed===selected)return s;
          return {...changed,pick:''};
        }
        const updated=mod.act(s,key,value);
        return updated&&updated!==s && s.pick ? {...updated,pick:''} : updated;
      },
      render(s,u) {
        return '<div class="story72" data-classroom-activity="story-'+index+'-'+M.escape(s.scene??'')+'">' +
          mod.render(s,u) + '</div>';
      }
    };
    section.modules[index] = module;
    return module;
  }
  root.S1Stories = {install,x,number,signed,offset,evidence,drag,drop};
  if (typeof module !== 'undefined' && module.exports) module.exports = root.S1Stories;
})(globalThis);
