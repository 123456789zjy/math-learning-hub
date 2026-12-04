(function(root){
  'use strict';
  const entries=[
    ['7.1-ratio-properties',['三角比的性質','Properties of trigonometric ratios']],
    ['7.2-pythagoras-ratios',['利用畢氏定理求三角比','Trigonometric ratios using Pythagoras’ theorem']],
    ['7.3-special-angles',['特殊角的三角比','Trigonometric ratios of special angles']],
    ['7.4-trigonometric-identities',['三角恆等式','Trigonometric identities']],
    ['7.5-complementary-angles',['互餘角的三角比','Trigonometric ratios of complementary angles']],
    ['7.6-simple-identity-proofs',['簡單三角恆等式的證明','Proofs of simple trigonometric identities']]
  ];
  const sections=entries.map(([path,title])=>{
    const number=Number(path.match(/^[0-9]+[.]([0-9]+)/)[1]);
    return {...root.S3TrigSections?.[number],number,path,title};
  });
  root.FormLabs ||= {}; root.FormLabs.s3 ||= {};
  root.FormLabs.s3[7]={sections,chapterMock:root.S3TrigMock};
})(globalThis);
