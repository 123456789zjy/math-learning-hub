(function (root) {
  'use strict';
  const entries = [
    [1, '3.1-functions', ['函數的基本概念', 'Basic concepts of functions']],
    [2, '3.2-function-notation', ['函數記號', 'Function notation']],
    [3,'3.3-special-graphs',['特別函數的圖像','Graphs of special functions']],
    [4,'3.4-mapping-diagrams',['函數的其他表示法（增潤）','Mapping diagrams (enrichment)']]
  ];
  const sections = entries.map(([number, path, title]) => ({
    ...root.S4Functions?.[number], number, path, title
  }));
  root.FormLabs ||= {};
  root.FormLabs.s4 ||= {};
  root.FormLabs.s4[3] = {sections, chapterMock: root.S4FunctionMock};
})(globalThis);
