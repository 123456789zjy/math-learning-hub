(() => {
  'use strict';
  const units={
    monomial:window.ProductFactors,area:window.ProductFactors,
    distribute:window.ProductGrid,grid:window.ProductGrid,square:window.ProductGrid,
    mixed:window.ProductPaths,coefficient:window.ProductPaths,
    more:window.ProductExtension,practice:window.ProductPractice
  };
  const titles={
    monomial:['單項式','Monomials'],area:['面積','Area'],
    distribute:['分配律','Distribute'],grid:['乘法格','Products'],square:['平方','Squares'],
    mixed:['混合運算','Mixed'],coefficient:['反求係數','Find coefficients'],
    more:['延伸','Extension'],practice:['獨立練習','Practice']
  };
  PolynomialClassroom({entry:'distribute',units,titles});
})();
