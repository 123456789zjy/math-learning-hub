(function(root){
  const entries=[[1,'2.1-equations-of-lines',['直線方程','Equations of straight lines']],
    [2,'2.2-intercepts',['直線的截距','Intercepts of a straight line']],
    [3,'2.3-angle-of-inclination',['傾斜角','Angle of inclination']],
    [4,'2.4-parallel-and-perpendicular-lines',['平行線與垂直線','Parallel and perpendicular lines']],
    [5,'2.5-intersection-of-lines',['兩直線的交點','Intersection of two lines']]];
  const sections=entries.map(([number,path,title])=>({...root.S4Lines?.[number],number,path,title}));
  root.FormLabs||={};root.FormLabs.s4||={};root.FormLabs.s4[2]={sections,chapterMock:root.S4LineMock};
})(globalThis);
