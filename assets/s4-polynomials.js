(function(root){
  'use strict';
  const entries=[
    ['5.1-long-division',['多項式長除法','Polynomial long division']],
    ['5.2-division-algorithm',['除法算式','Division algorithm']],
    ['5.3-remainder-theorem',['餘式定理','Remainder theorem']],
    ['5.4-factor-theorem',['因式定理','Factor theorem']],
    ['5.5-cubes-synthetic',['立方和差與綜合除法（增潤）','Cube identities and synthetic division (enrichment)']]
  ];
  const sections=entries.map(([path,title],i)=>({...root.S4PolyLabs?.[i+1],path,title,number:i+1}));
  function mock(rng=Math.random){
    return [[1,1],[2,2],[3,1],[4,2],[5,1]].map(([number,level])=>{
      const section=sections[number-1];return {source:'upper',info:{section:'5.'+number,topic:section.title},q: section.generate(rng,level)};
    });
  }
  (root.FormLabs||={}).s4||={};root.FormLabs.s4[5]={sections,chapterMock:mock};
})(globalThis);
