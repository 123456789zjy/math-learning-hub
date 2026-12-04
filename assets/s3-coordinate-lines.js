(function(root){
  'use strict';
  const entries=[
    [1,'9.1-distance-between-points',['兩點間的距離','Distance between two points']],
    [2,'9.2-slope',['直線的斜率','Slope of a straight line']],
    [3,'9.3-parallel-perpendicular',['平行線與垂直線','Parallel and perpendicular lines']],
    [4,'9.4-point-of-division',['分點','Points of division']]
  ];
  const sections=entries.map(([number,path,title])=>({
    ...root.S3Coordinates?.[number],number,path,title
  }));
  root.FormLabs||={};root.FormLabs.s3||={};
  root.FormLabs.s3[9]={sections,chapterMock:root.S3CoordinatesMock};
})(globalThis);
