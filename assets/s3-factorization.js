/* The three sections share a six-question chapter mock with delayed feedback. */
(function (root) {
  const A = root.Algebra, O = root.PolynomialOperations, T = A.term;
  const expand = (left, right, scalar) => O.simplify(left.flatMap(a =>
    right.map(b => O.multiply(T(scalar), O.multiply(a, b)))));
  const plain = terms => O.show(terms).replace(/<sup>2<\/sup>/g, '²').replace(/<[^>]*>/g, '');
  const bracket = terms => '(' + plain(terms) + ')';
  const request = ['把下式在整數範圍內完全因式分解。', 'Factorize the expression completely over the integers.'];

  function productItem(left, right, scalar = 1) {
    const terms = expand(left, right, scalar);
    const product = (scalar === 1 ? '' : String(scalar)) + bracket(left) + bracket(right);
    return {
      prompt: request, terms, answer: product,
      figure: ui => ui.math(O.show(terms)),
      solution: ['乘回各因式即可核對。' + product + ' = ' + plain(terms) + '。',
        'Multiplying the factors checks every term. ' + product + ' = ' + plain(terms) + '.'],
      grade: response => root.S3FactorProducts.check(response, terms).ok
    };
  }

  function chapterMock(random = Math.random) {
    const choose = values => values[Math.floor(random() * values.length)];
    const [a, b] = choose([[3, 4], [2, 5], [5, 3], [4, 7]]);
    const content = choose([2, 3, 5]);
    const extraction = productItem([T(a, 1), T(-b)], [T(a, 1), T(b)], content);
    const sign = choose([-1, 1]);
    const square = {
      prompt: ['若下列等式恆成立，求 k。', 'Find k so the identity holds.'],
      answer: 2 * sign * a * b,
      figure: ui => ui.math(A.display(T(a*a,2)) + ' + <i>kxy</i> + ' + A.display(T(b*b,0,2)) +
        ' = (' + O.show([T(a,1),T(sign*b,0,1)]) + ')<sup>2</sup>'),
      solution: ['兩個相同的交叉乘積相加，k = ' + 2*sign*a*b + '。',
        'Add the two equal cross-products to obtain k = ' + 2*sign*a*b + '.'],
      grade: response => root.S1Planar.gradeNumber(response, 2 * sign * a * b)
    };
    const m = choose([4, 7, 9]), n = choose([3, 5, 8]);
    const monic = productItem([T(1, 1), T(-m)], [T(1,1), T(n)]);
    // Distinct leading coefficients and odd constants keep both trial products primitive.
    const k = choose([4, 8]), j = choose([3, 5, 7]);
    const left = [T(k,1), T(j)], right = [T(2,1), T(1)];
    const correct = productItem(left, right);
    const trialMiddle = k*j + 2;
    const wrongProduct = '('+ O.show([T(k,1), T(1)]) + ')(' + O.show([T(2,1), T(j)]) + ')';
    const correction = {
      prompt: ['有人提出第二行的乘積。先寫出該乘積的 x 項係數，再寫出第一行多項式的正確因式分解，兩個答案用逗號分隔。',
        'The second line is a proposed product. Enter its coefficient of x, then a correct factorization of the polynomial on the first line, separated by a comma.'],
      figure: ui => correct.figure(ui) + ui.math(wrongProduct), terms: correct.terms,
      answer: trialMiddle + ', ' + correct.answer,
      solution: ['所提乘積的交叉項係數為 ' + trialMiddle + '。交換兩個常數，得 ' + correct.answer + '。',
        'The proposed cross-products give a middle coefficient of ' + trialMiddle + '. Exchange the constants to get ' + correct.answer + '.'],
      grade(response) {
        const parts = String(response).normalize('NFKC').split(/[,;、]/);
        return parts.length === 2 && root.S1Planar.gradeNumber(parts[0], trialMiddle) && correct.grade(parts[1]);
      }
    };
    const twoVariables = productItem([T(a,1),T(b,0,1)], [T(1,1),T(-1,0,1)]);
    const mixed = productItem([T(2,1),T(-1,0,1)], [T(1,1),T(j,0,1),T(content)]);
    return [
      [extraction, '1.1', ['提出公因數與平方差', 'Common factors and difference of squares']],
      [square, '1.1', ['完全平方的中間項', 'Middle term of a perfect square']],
      [monic, '1.2', ['有號因數配對', 'Signed factor pairs']],
      [correction, '1.2', ['核對交叉乘積', 'Checking cross-products']],
      [twoVariables, '1.3', ['二元二次式', 'Quadratics in two variables']],
      [mixed, '1.3', ['提取共同括號', 'Extracting a shared bracket']]
    ].map(([q,section,topic]) => ({source:'upper', q, info:{section,topic}}));
  }

  const chapter = {sections: [root.S3BasicFactorSection, ...(root.S3CrossSections || [])].filter(Boolean), chapterMock};
  root.FormLabs ||= {};
  root.FormLabs.s3 ||= {};
  root.FormLabs.s3[1] = chapter;
  if (typeof module !== 'undefined' && module.exports) module.exports = chapter;
})(globalThis);
