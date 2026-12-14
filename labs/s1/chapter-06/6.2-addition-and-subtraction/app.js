(() => {
  'use strict';
  const units={group:window.SumGroups,combine:window.SumGroups,addition:window.SumBrackets,
    subtract:window.SumBrackets,nested:window.SumBrackets,coefficient:window.SumCoefficient,practice:window.SumPractice};
  const titles={
    group:['同類項','Like terms'],combine:['合併與抵消','Collect & cancel'],
    addition:['加上一組','Add a group'],subtract:['減去一組','Subtract a group'],
    nested:['兩層括號','Nested brackets'],coefficient:['反求係數','Find coefficients'],
    practice:['獨立練習','Practice']
  };
  PolynomialClassroom({entry:'combine',units,titles});
})();
