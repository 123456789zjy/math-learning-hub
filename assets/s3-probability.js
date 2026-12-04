(function(root){
  'use strict';
  const entries=[
    [1,'11.1-chance',['機會','Chance']],
    [2,'11.2-idea-of-probability',['概率的概念','The idea of probability']],
    [3,'11.3-theoretical-probability',['理論概率','Theoretical probability']],
    [4,'11.4-multistage-outcomes',['理論概率進階','Further theoretical probability']],
    [5,'11.5-expectation',['期望值','Expectation']]
  ];
  const sections=entries.map(([number,path,title])=>({...root.S3Probability?.[number],number,path,title}));
  root.FormLabs||={};root.FormLabs.s3||={};root.FormLabs.s3[11]={sections,chapterMock:root.S3ProbabilityMock};
})(globalThis);
