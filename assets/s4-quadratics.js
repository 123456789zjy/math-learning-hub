(function(root){
  'use strict';
  const entries=[
    [1,'1.1-number-systems',['數系','Number systems']],
    [2,'1.2-quadratic-equations',['一元二次方程','Quadratic equations in one unknown']],
    [3,'1.3-factor-method',['因式分解法','Factor method']],
    [4,'1.4-quadratic-formula',['公式法','Quadratic formula']],
    [5,'1.5-nature-of-roots',['根的性質','Nature of the roots']],
    [6,'1.6-forming-quadratics',['建立二次方程','Forming quadratic equations']],
    [7,'1.7-quadratic-modelling',['應用題','Practical problems']],
    [8,'1.8-complex-number-system',['複數系的發展（增潤）','Development of complex numbers (enrichment)']]
  ];
  const sections=entries.map(([number,path,title])=>({...root.S4Quadratics?.[number],number,path,title}));
  root.FormLabs||={};root.FormLabs.s4||={};root.FormLabs.s4[1]={sections,chapterMock:root.S4QuadraticMock};
})(globalThis);
