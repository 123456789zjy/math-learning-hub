(function(root){
  'use strict';
  const units=[
    [1,'8.1-inclination-gradient',['傾角與斜率','Inclination and gradient']],
    [2,'8.2-elevation-depression',['仰角與俯角','Angles of elevation and depression']],
    [3,'8.3-bearings',['方位角','Bearings']]
  ];
  const sections=units.map(([number,path,title])=>({
    ...root.S3Applications?.[number],number,path,title
  }));
  root.FormLabs||={};root.FormLabs.s3||={};
  root.FormLabs.s3[8]={sections,chapterMock:root.S3ApplicationsMock};
})(globalThis);
