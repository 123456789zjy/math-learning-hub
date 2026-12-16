const curriculumBase = new URL('../', document.currentScript.src);
// Local copies have no HTTP server to resolve a directory URL to its index.
function curriculumURL(path) {
  const url = new URL(path, curriculumBase);
  if (url.protocol === 'file:' && url.pathname.endsWith('/')) url.pathname += 'index.html';
  return url;
}
// Senior books keep their printed chapter numbers even when a school teaches them in a different order.
function numberedChapters(rows) {
  return rows.map(([number, ...entry]) => Object.assign(entry, {number}));
}

const CURRICULUM = {
  s1: {
    label: "S1", name: "中一數學", accent: "#ff6b4a", intro: "建立數與代數、基礎幾何、量度及統計的共同語言。",
    chapters: [
      ["Basic Computation", "基礎計算", ["4、6、8 和 9 的整除性", "冪和質因數分解", "HCF 與 LCM", "混合運算"], [new URL('labs/s1/chapter-01/1.1-divisibility/index.html', curriculumBase).href, new URL('labs/s1/chapter-01/1.2-prime-factorization/index.html', curriculumBase).href, new URL('labs/s1/chapter-01/1.3-hcf-lcm/index.html', curriculumBase).href, new URL('labs/s1/chapter-01/1.4-mixed-operations/index.html', curriculumBase).href], new URL('labs/s1/chapter-01/review/', curriculumBase).href],
      ["Directed Numbers", "有向數", ["負數與有向數", "有向數加減", "有向數乘除"], [new URL('labs/s1/chapter-02/2.1-directed-numbers/index.html', curriculumBase).href, new URL('labs/s1/chapter-02/2.2-directed-add-subtract/index.html', curriculumBase).href, new URL('labs/s1/chapter-02/2.3-directed-multiply-divide/index.html', curriculumBase).href], new URL('labs/s1/chapter-02/review/', curriculumBase).href],
      ["Algebraic Expressions", "代數式", ["代數簡介", "公式與代入", "數列"], [new URL('labs/s1/chapter-03/3.1-introduction-to-algebra/index.html', curriculumBase).href, new URL('labs/s1/chapter-03/3.2-formulas/index.html', curriculumBase).href, new URL('labs/s1/chapter-03/3.3-sequences/index.html', curriculumBase).href], new URL('labs/s1/chapter-03/review/', curriculumBase).href],
      ["Linear Equations in One Unknown (I)", "一元一次方程（一）", ["解簡單一元一次方程", "簡單一元一次方程的應用"], [new URL('labs/s1/chapter-04/4.1-equations/index.html', curriculumBase).href, new URL('labs/s1/chapter-04/4.2-applications/index.html', curriculumBase).href], new URL('labs/s1/chapter-04/review/', curriculumBase).href],
      ["Areas and Volumes (I)", "面積和體積（一）", ["多邊形及面積", "稜柱", "稜柱體積", "直稜柱總表面面積"], ["labs/s1/chapter-05/5.1-polygons-and-areas/", "labs/s1/chapter-05/5.2-prisms/", "labs/s1/chapter-05/5.3-volume-of-prisms/", "labs/s1/chapter-05/5.4-surface-area/"], new URL('labs/s1/chapter-05/review/', curriculumBase).href],
      ["Manipulations of Polynomials", "多項式的運算", ["多項式", "多項式的加減", "多項式的乘法"], ["labs/s1/chapter-06/6.1-polynomials/", "labs/s1/chapter-06/6.2-addition-and-subtraction/", "labs/s1/chapter-06/6.3-multiplication/"], "labs/s1/chapter-06/review/"],
      ["Linear Equations in One Unknown (II)","一元一次方程（二）",["解較複雜的一元一次方程","較複雜的一元一次方程的應用"],["labs/s1/chapter-07/7.1-solving-more-complicated-linear-equations/","labs/s1/chapter-07/7.2-applications-of-linear-equations/"],"labs/s1/chapter-07/review/"],
      ["Statistics (I)","統計（一）",["簡單統計圖重溫","表示兩組不同數據的統計圖","數據分類","數據整理","莖葉圖"],["labs/s1/chapter-08/8.1-statistical-diagrams/","labs/s1/chapter-08/8.2-two-data-sets/","labs/s1/chapter-08/8.3-classifying-data/","labs/s1/chapter-08/8.4-organizing-data/","labs/s1/chapter-08/8.5-stem-and-leaf/"],"labs/s1/chapter-08/review/"],
      ["Percentages (I)","百分法（一）",["百分數重溫","百分數簡易問題","百分變化","盈利與虧損","折扣"],["labs/s1/chapter-09/9.1-percentages-review/","labs/s1/chapter-09/9.2-percentage-problems/","labs/s1/chapter-09/9.3-percentage-change/","labs/s1/chapter-09/9.4-profit-and-loss/","labs/s1/chapter-09/9.5-discount/"],"labs/s1/chapter-09/review/"],
      ["Introduction to Coordinates","坐標簡介",["直角坐標系","直角坐標平面上的點之間的距離","直角坐標平面上多邊形的面積","直角坐標平面上點的變換"],["labs/s1/chapter-10/10.1-rectangular-coordinates/","labs/s1/chapter-10/10.2-coordinate-distances/","labs/s1/chapter-10/10.3-coordinate-areas/","labs/s1/chapter-10/10.4-coordinate-transformations/"],"labs/s1/chapter-10/review/"],
      ["Angles Related to Straight Lines and Triangles","與直線和三角形相關的角",["相交線的角","平行線的角","三角形的內角和"],["labs/s1/chapter-11/11.1-intersecting-lines/","labs/s1/chapter-11/11.2-parallel-lines/","labs/s1/chapter-11/11.3-triangle-angle-sum/"],"labs/s1/chapter-11/review/"],
      ["Congruent Triangles","全等三角形",["全等三角形及其性質","三角形全等的條件","全等平面圖形"],["labs/s1/chapter-12/12.1-congruent-triangles/","labs/s1/chapter-12/12.2-congruence-conditions/","labs/s1/chapter-12/12.3-congruent-figures/"],"labs/s1/chapter-12/review/"],
      ["Numerical Estimation","數值估算",["有效數字","數值估算"],["labs/s1/chapter-13/13.1-significant-figures/","labs/s1/chapter-13/13.2-numerical-estimation/"],"labs/s1/chapter-13/review/"],
      ["Rate, Ratio and Proportion","率、比和比例",["率","比","比例圖","比例"],["labs/s1/chapter-14/14.1-rate/","labs/s1/chapter-14/14.2-ratio/","labs/s1/chapter-14/14.3-scale-drawings/","labs/s1/chapter-14/14.4-proportion/"],"labs/s1/chapter-14/review/"]
    ]
  },
  s2: {
    label: "S2", name: "中二數學", accent: "#3a86ff", intro: "深化代數運算與演繹幾何，並連接量度、統計及三角學。",
    chapters: [
      ["Similar Triangles", "相似三角形", ["相似三角形及其性質", "三角形相似的條件", "相似平面圖形"], ["labs/s2/chapter-01/1.1-similar-triangles/", "labs/s2/chapter-01/1.2-similarity-conditions/", "labs/s2/chapter-01/1.3-similar-figures/"], "labs/s2/chapter-01/review/"],
      ["Angles Related to Triangles and Polygons", "與三角形及多邊形相關的角", ["三角形的外角", "等腰三角形與等邊三角形", "多邊形的角"], ["labs/s2/chapter-02/2.1-exterior-angles/", "labs/s2/chapter-02/2.2-isosceles-triangles/", "labs/s2/chapter-02/2.3-polygon-angles/"], "labs/s2/chapter-02/review/"],
      ["Identities", "恆等式", ["恆等式的意義", "完全平方恆等式", "平方差恆等式"], ["labs/s2/chapter-03/3.1-meaning-of-identities/", "labs/s2/chapter-03/3.2-perfect-squares/", "labs/s2/chapter-03/3.3-difference-of-two-squares/"], "labs/s2/chapter-03/review/"],
      ["Factorization of Polynomials", "多項式的因式分解", ["簡單因式分解", "利用平方差及完全平方式分解因式"], ["labs/s2/chapter-04/4.1-simple-factorization/", "labs/s2/chapter-04/4.2-factorization-by-identities/"], "labs/s2/chapter-04/review/"],
      ["Algebraic Fractions and Formulas", "代數分式與公式", ["代數分式", "代數分式的四則運算", "公式及更換主項"], ["labs/s2/chapter-05/5.1-algebraic-fractions/", "labs/s2/chapter-05/5.2-operations/", "labs/s2/chapter-05/5.3-formulas/"], "labs/s2/chapter-05/review/"],
      ["Errors in Measurement", "量度的誤差", ["量度與量度工具", "絕對誤差與最大絕對誤差", "相對誤差與百分誤差"], ["labs/s2/chapter-06/6.1-measuring-instruments/", "labs/s2/chapter-06/6.2-absolute-errors/", "labs/s2/chapter-06/6.3-relative-errors/"], "labs/s2/chapter-06/review/"],
      ["Statistics (II)", "統計（二）", ["組織圖、頻數多邊形與頻數曲線", "累積頻數多邊形與累積頻數曲線"], ["labs/s2/chapter-07/7.1-frequency-distributions/", "labs/s2/chapter-07/7.2-cumulative-frequency/"], "labs/s2/chapter-07/review/"],
      ["Linear Inequalities in One Unknown", "一元一次不等式", ["簡單不等式", "解一元一次不等式"], ["labs/s2/chapter-08/8.1-simple-inequalities/", "labs/s2/chapter-08/8.2-solving-inequalities/"], "labs/s2/chapter-08/review/"],
      ["Linear Equations in Two Unknowns", "二元一次方程", ["二元一次方程", "圖解聯立方程", "代數法解聯立方程", "聯立方程的應用"], ["labs/s2/chapter-09/9.1-linear-equations/", "labs/s2/chapter-09/9.2-graphical-method/", "labs/s2/chapter-09/9.3-algebraic-methods/", "labs/s2/chapter-09/9.4-applications/"], "labs/s2/chapter-09/review/"],
      ["Pythagoras’ Theorem and Irrational Numbers", "畢氏定理與無理數", ["平方根", "畢氏定理及其應用", "畢氏定理的逆定理及其應用", "有理數、無理數與根式", "根式運算", "n 次方根"], ["labs/s2/chapter-10/10.1-square-roots/", "labs/s2/chapter-10/10.2-pythagoras-theorem/", "labs/s2/chapter-10/10.3-converse/", "labs/s2/chapter-10/10.4-irrational-numbers/", "labs/s2/chapter-10/10.5-surds/", "labs/s2/chapter-10/10.6-nth-roots/"], "labs/s2/chapter-10/review/"],
      ["Geometric Proofs", "幾何證明", ["與直線及三角形有關的證明", "與全等及等腰三角形有關的證明", "與相似三角形有關的證明", "公開試題研習"], ["labs/s2/chapter-11/11.1-lines-and-triangles/", "labs/s2/chapter-11/11.2-congruence/", "labs/s2/chapter-11/11.3-similarity/", "labs/s2/chapter-11/11.4-proof-transfer/"], "labs/s2/chapter-11/review/"],
      ["Introduction to Trigonometry", "三角學簡介", ["直角三角形的邊", "三角比的定義", "利用三角比求未知邊", "利用三角比求未知銳角", "三角比的應用"], ["labs/s2/chapter-12/12.1-sides/", "labs/s2/chapter-12/12.2-ratios/", "labs/s2/chapter-12/12.3-unknown-sides/", "labs/s2/chapter-12/12.4-unknown-angles/", "labs/s2/chapter-12/12.5-applications/"], "labs/s2/chapter-12/review/"],
      ["Areas and Volumes (II)", "面積和體積（二）", ["弧長", "扇形面積", "圓柱", "圓柱體積", "直圓柱總表面面積"], [
        "labs/s2/chapter-13/13.1-arc-lengths/", "labs/s2/chapter-13/13.2-areas-of-sectors/",
        "labs/s2/chapter-13/13.3-circular-cylinders/", "labs/s2/chapter-13/13.4-volumes-of-circular-cylinders/",
        "labs/s2/chapter-13/13.5-total-surface-areas-of-right-circular-cylinders/"
      ], "labs/s2/chapter-13/review/"]
    ]
  },
  s3: {
    label: "S3", name: "中三數學", accent: "#8b5cf6", intro: "整合因式分解、三角學、坐標幾何及概率，銜接高中課程。",
    chapters: [
      ["More about Factorization of Polynomials", "續多項式的因式分解", ["重溫基本因式分解", "一元二次式的十字相乘法", "二元二次式的十字相乘法"], [
        "labs/s3/chapter-01/1.1-basic-factorization/", "labs/s3/chapter-01/1.2-one-variable-cross-method/",
        "labs/s3/chapter-01/1.3-two-variable-cross-method/"
      ], "labs/s3/chapter-01/review/"],
      ["Laws of Integral Indices", "整數指數定律", ["正整數指數定律", "零及負整數指數", "科學記數法及其應用", "不同的記數系統", "不同記數系統之間的轉換"], [
        "labs/s3/chapter-02/2.1-positive-indices/", "labs/s3/chapter-02/2.2-zero-negative-indices/",
        "labs/s3/chapter-02/2.3-scientific-notation/", "labs/s3/chapter-02/2.4-numeral-systems/",
        "labs/s3/chapter-02/2.5-base-conversion/"
      ], "labs/s3/chapter-02/review/"],
      ["Percentages (II)", "百分法（二）", ["百分變化進階", "增長與衰減", "單利息", "複利息"], [
        "labs/s3/chapter-03/3.1-percentage-changes/",
        "labs/s3/chapter-03/3.2-growth-decay/",
        "labs/s3/chapter-03/3.3-simple-interest/",
        "labs/s3/chapter-03/3.4-compound-interest/"
      ], "labs/s3/chapter-03/review/"],
      ["Areas and Volumes (III)", "面積和體積（三）", ["稜錐", "圓錐", "球體", "相似圖形"], [
        "labs/s3/chapter-04/4.1-pyramids/", "labs/s3/chapter-04/4.2-circular-cones/",
        "labs/s3/chapter-04/4.3-spheres/", "labs/s3/chapter-04/4.4-similar-figures/"
      ], "labs/s3/chapter-04/review/"],
      ["Quadrilaterals", "四邊形", ["四邊形的基本概念", "平行四邊形的性質", "平行四邊形的判定", "菱形、長方形與正方形", "平行四邊形的進一步證明", "中點定理及截線定理"], [
        "labs/s3/chapter-05/5.1-quadrilateral-basics/",
        "labs/s3/chapter-05/5.2-parallelogram-properties/",
        "labs/s3/chapter-05/5.3-parallelogram-conditions/",
        "labs/s3/chapter-05/5.4-rhombuses-rectangles-squares/",
        "labs/s3/chapter-05/5.5-parallelogram-proofs/",
        "labs/s3/chapter-05/5.6-midpoint-intercept-theorems/"
      ], "labs/s3/chapter-05/review/"],
      ["Centres of Triangles", "三角形的心", ["三角形的四種特殊線", "三角形的四心"], [
        "labs/s3/chapter-06/6.1-special-lines/", "labs/s3/chapter-06/6.2-triangle-centres/"
      ], "labs/s3/chapter-06/review/"],
      ["Trigonometric Relations", "三角比的關係", ["三角比的性質", "利用畢氏定理求三角比", "特殊角的三角比", "三角恆等式", "互餘角的三角比", "簡單三角恆等式的證明"], ["labs/s3/chapter-07/7.1-ratio-properties/", "labs/s3/chapter-07/7.2-pythagoras-ratios/", "labs/s3/chapter-07/7.3-special-angles/", "labs/s3/chapter-07/7.4-trigonometric-identities/", "labs/s3/chapter-07/7.5-complementary-angles/", "labs/s3/chapter-07/7.6-simple-identity-proofs/"], "labs/s3/chapter-07/review/"],
      ["Applications of Trigonometry", "三角學的應用", ["傾角與斜率", "仰角與俯角", "方位角"], ["labs/s3/chapter-08/8.1-inclination-gradient/", "labs/s3/chapter-08/8.2-elevation-depression/", "labs/s3/chapter-08/8.3-bearings/"], "labs/s3/chapter-08/review/"],
      ["Coordinate Geometry of Straight Lines", "直線的坐標幾何", ["兩點間的距離", "直線的斜率", "平行線與垂直線", "分點"], ["labs/s3/chapter-09/9.1-distance-between-points/", "labs/s3/chapter-09/9.2-slope/", "labs/s3/chapter-09/9.3-parallel-perpendicular/", "labs/s3/chapter-09/9.4-point-of-division/"], "labs/s3/chapter-09/review/"],
      ["Measures of Central Tendency", "集中趨勢的量度", ["不分組數據的集中趨勢", "頻數分佈表的集中趨勢", "集中趨勢量數的應用與誤用", "加權平均數", "數據改變對集中趨勢的影響"], ["labs/s3/chapter-10/10.1-ungrouped-data/", "labs/s3/chapter-10/10.2-frequency-tables/", "labs/s3/chapter-10/10.3-uses-and-abuses/", "labs/s3/chapter-10/10.4-weighted-mean/", "labs/s3/chapter-10/10.5-changes-in-data/"], "labs/s3/chapter-10/review/"],
      ["Introduction to Probability", "概率簡介", ["機會", "概率的概念", "理論概率", "理論概率進階", "期望值"], ["labs/s3/chapter-11/11.1-chance/", "labs/s3/chapter-11/11.2-idea-of-probability/", "labs/s3/chapter-11/11.3-theoretical-probability/", "labs/s3/chapter-11/11.4-multistage-outcomes/", "labs/s3/chapter-11/11.5-expectation/"], "labs/s3/chapter-11/review/"]
    ]
  },
  s4: {
    label: "S4", name: "中四數學", accent: "#12a594", intro: "高中核心課程起點：二次方程、函數、對數、變分與三角學。",
    chapters: [
      ["Quadratic Equations and Number Systems", "二次方程與數系", ["數系", "一元二次方程", "因式分解法", "公式法", "根的性質", "建立二次方程", "應用題", "複數系的發展（增潤）"], ["labs/s4/chapter-01/1.1-number-systems/", "labs/s4/chapter-01/1.2-quadratic-equations/", "labs/s4/chapter-01/1.3-factor-method/", "labs/s4/chapter-01/1.4-quadratic-formula/", "labs/s4/chapter-01/1.5-nature-of-roots/", "labs/s4/chapter-01/1.6-forming-quadratics/", "labs/s4/chapter-01/1.7-quadratic-modelling/", "labs/s4/chapter-01/1.8-complex-number-system/"], "labs/s4/chapter-01/review/"],
      ["Equations of Straight Lines", "直線方程", ["直線方程", "直線的截距", "傾斜角", "平行線與垂直線", "兩直線的交點"], ["labs/s4/chapter-02/2.1-equations-of-lines/", "labs/s4/chapter-02/2.2-intercepts/", "labs/s4/chapter-02/2.3-angle-of-inclination/", "labs/s4/chapter-02/2.4-parallel-and-perpendicular-lines/", "labs/s4/chapter-02/2.5-intersection-of-lines/"], "labs/s4/chapter-02/review/"],
      ["Basic Knowledge of Functions", "函數基礎", ["函數的基本概念", "函數記號", "特別函數的圖像", "函數的其他表示法（增潤）"], ["labs/s4/chapter-03/3.1-functions/", "labs/s4/chapter-03/3.2-function-notation/", "labs/s4/chapter-03/3.3-special-graphs/", "labs/s4/chapter-03/3.4-mapping-diagrams/"], "labs/s4/chapter-03/review/"],
      ["Quadratic Functions and their Graphs", "二次函數及其圖像", ["二次函數的圖像", "頂點式", "圖解二次方程"], ["labs/s4/chapter-04/4.1-parabola-features/", "labs/s4/chapter-04/4.2-vertex-form/", "labs/s4/chapter-04/4.3-graphical-solutions/"], "labs/s4/chapter-04/review/"],
      ["More about Polynomials", "續多項式", ["多項式長除法", "除法算式", "餘式定理", "因式定理", "立方和差與綜合除法（增潤）"], ["labs/s4/chapter-05/5.1-long-division/", "labs/s4/chapter-05/5.2-division-algorithm/", "labs/s4/chapter-05/5.3-remainder-theorem/", "labs/s4/chapter-05/5.4-factor-theorem/", "labs/s4/chapter-05/5.5-cubes-synthetic/"], "labs/s4/chapter-05/review/"],
      ["Trigonometric Functions and their Graphs", "三角函數及其圖像", ["旋轉角與象限", "任意角的三角比", "三角恆等式", "三角函數的圖像", "圖解三角方程", "代數法解三角方程"], ["labs/s4/chapter-06/6.1-rotation-and-quadrants/", "labs/s4/chapter-06/6.2-coordinate-ratios/", "labs/s4/chapter-06/6.3-reduction-identities/", "labs/s4/chapter-06/6.4-trigonometric-graphs/", "labs/s4/chapter-06/6.5-graphical-solutions/", "labs/s4/chapter-06/6.6-algebraic-solutions/"], "labs/s4/chapter-06/review/"],
      ["More about Quadratic Functions, Quadratic Equations and Complex Numbers", "續二次函數、二次方程與複數", ["續二次函數", "二次函數應用", "根與係數的關係", "含複根的二次方程", "複數運算"], ["labs/s4/chapter-07/7.1-complete-square/", "labs/s4/chapter-07/7.2-optimisation/", "labs/s4/chapter-07/7.3-roots-coefficients/", "labs/s4/chapter-07/7.4-complex-roots/", "labs/s4/chapter-07/7.5-complex-arithmetic/"], "labs/s4/chapter-07/review/"],
      ["Rational Functions", "有理函數", ["最高公因式與最低公倍式", "有理函數"], ["labs/s4/chapter-08/8.1-hcf-lcm/", "labs/s4/chapter-08/8.2-rational-functions/"], "labs/s4/chapter-08/review/"],
      ["More about Equations", "續方程", ["圖解聯立方程", "代數法解聯立方程", "可化為二次方程的方程", "應用題"], ["labs/s4/chapter-09/9.1-graphical-systems/", "labs/s4/chapter-09/9.2-algebraic-systems/", "labs/s4/chapter-09/9.3-reducible-equations/", "labs/s4/chapter-09/9.4-practical-problems/"], "labs/s4/chapter-09/review/"],
      ["Exponential Functions", "指數函數", ["有理數指數定律", "指數方程", "指數函數"], ["labs/s4/chapter-10/10.1-rational-indices/", "labs/s4/chapter-10/10.2-index-equations/", "labs/s4/chapter-10/10.3-exponential-functions/"], "labs/s4/chapter-10/review/"],
      ["Logarithm and Logarithmic Functions", "對數與對數函數", ["對數的概念", "對數的性質", "對數方程", "對數函數的圖像", "對數的應用", "對數與對數表的發展（增潤）"], ["labs/s4/chapter-11/11.1-exponent-coordinate/", "labs/s4/chapter-11/11.2-log-laws/", "labs/s4/chapter-11/11.3-log-equations/", "labs/s4/chapter-11/11.4-log-graphs/", "labs/s4/chapter-11/11.5-log-applications/", "labs/s4/chapter-11/11.6-log-tables/"], "labs/s4/chapter-11/review/"],
      ["Solving Triangles and Trigonometric Equations", "解三角形與三角方程", ["三角形面積", "正弦公式", "餘弦公式", "解三角形", "海倫公式", "續三角方程"], ["labs/s4/chapter-12/12.1-triangle-area/", "labs/s4/chapter-12/12.2-sine-rule/", "labs/s4/chapter-12/12.3-cosine-rule/", "labs/s4/chapter-12/12.4-solving-triangles/", "labs/s4/chapter-12/12.5-heron/", "labs/s4/chapter-12/12.6-trig-equations/"], "labs/s4/chapter-12/review/"]
    ]
  },
  s5: {
    label: "S5", name: "中五數學", accent: "#e59b18", intro: "把函數、概率、圓、軌跡、三角學及離差整合到應用情境。",
    chapters: numberedChapters([
      [13, "Compound Linear Inequalities in One Unknown", "一元複合線性不等式", ["以「及」連接的不等式", "以「或」連接的不等式", "複合不等式應用"], ["labs/s5/chapter-13/13.1-and/", "labs/s5/chapter-13/13.2-or/", "labs/s5/chapter-13/13.3-applications/"], "labs/s5/chapter-13/review/"],
      [14, "Solving Equations and Inequalities by Graphical Method", "圖解方程與不等式", ["用二次函數圖像解二次不等式", "利用圖像求解"], ["labs/s5/chapter-14/14.1-quadratic-sign/", "labs/s5/chapter-14/14.2-compare-graphs/"], "labs/s5/chapter-14/review/"],
      [23, "More about Quadratic Inequalities", "續二次不等式", ["代數法解二次不等式", "二次不等式的應用"], ["labs/s5/chapter-23/23.1-sign-analysis/", "labs/s5/chapter-23/23.2-applications/"], "labs/s5/chapter-23/review/"],
      [15, "Variations", "變分", ["正變", "反變", "聯變", "部分變"], ["labs/s5/chapter-15/15.1-direct/", "labs/s5/chapter-15/15.2-inverse/", "labs/s5/chapter-15/15.3-joint/", "labs/s5/chapter-15/15.4-partial/"], "labs/s5/chapter-15/review/"],
      [16, "Basic Properties of Circles", "圓的基本性質", ["圓的弦", "圓內的角", "弧、弦與角", "相似三角形與圓（增潤）"], ["labs/s5/chapter-16/16.1-chords/", "labs/s5/chapter-16/16.2-angles/", "labs/s5/chapter-16/16.3-arcs/", "labs/s5/chapter-16/16.4-similarity/"], "labs/s5/chapter-16/review/"],
      [24, "Concyclic Points and Tangents of Circles", "共圓點與圓的切線", ["圓內接四邊形", "共圓點", "圓的切線", "過圓外一點的切線", "交錯弓形角及其逆定理", "三角形的四心與九點圓（增潤）"], ["labs/s5/chapter-24/24.1-cyclic-quadrilaterals/", "labs/s5/chapter-24/24.2-concyclic-points/", "labs/s5/chapter-24/24.3-tangents/", "labs/s5/chapter-24/24.4-external-tangents/", "labs/s5/chapter-24/24.5-alternate-segment/", "labs/s5/chapter-24/24.6-nine-point-circle/"], "labs/s5/chapter-24/review/"],
      [18, "Measures of Dispersion", "離差的量度", ["離差的概念", "分佈域與四分位數間距", "框線圖", "標準差"], ["labs/s5/chapter-18/18.1-dispersion/", "labs/s5/chapter-18/18.2-range-iqr/", "labs/s5/chapter-18/18.3-box-plots/", "labs/s5/chapter-18/18.4-deviation/"], "labs/s5/chapter-18/review/"],
      [19, "More about Dispersion", "續離差", ["標準差的應用", "數據改變對離差的影響"], ["labs/s5/chapter-19/19.1-standard-scores/", "labs/s5/chapter-19/19.2-transforming-data/"], "labs/s5/chapter-19/review/"],
      [17, "Loci and Equations of Circles", "軌跡與圓的方程", ["軌跡的概念", "軌跡方程", "圓的方程", "軌跡應用（增潤）"], ["labs/s5/chapter-17/17.1-locus/", "labs/s5/chapter-17/17.2-equations/", "labs/s5/chapter-17/17.3-circles/", "labs/s5/chapter-17/17.4-midpoint-locus/"], "labs/s5/chapter-17/review/"],
      [25, "More about Equations of Circles", "續圓的方程", ["直線與圓的交點", "圓的切線方程"], ["labs/s5/chapter-25/25.1-intersections/", "labs/s5/chapter-25/25.2-tangents/"], "labs/s5/chapter-25/review/"],
      [21, "Permutation and Combination", "排列與組合", ["計數原理", "排列", "組合"], ["labs/s5/chapter-21/21.1-counting/", "labs/s5/chapter-21/21.2-permutations/", "labs/s5/chapter-21/21.3-combinations/"], "labs/s5/chapter-21/review/"],
      [22, "More about Probability", "續概率", ["集合", "概率加法定律", "概率乘法定律", "以排列及組合求概率"], ["labs/s5/chapter-22/22.1-sets/", "labs/s5/chapter-22/22.2-addition/", "labs/s5/chapter-22/22.3-multiplication/", "labs/s5/chapter-22/22.4-counting-probability/"], "labs/s5/chapter-22/review/"],
      [29, "Applications of Trigonometry", "三角學的應用", ["進一步平面應用", "立體三角學應用", "進一步立體應用", "立體幾何定理的證明"], ["labs/s5/chapter-29/29.1-plane-trigonometry/", "labs/s5/chapter-29/29.2-spatial-angle/", "labs/s5/chapter-29/29.3-spatial-applications/", "labs/s5/chapter-29/29.4-spatial-proofs/"], "labs/s5/chapter-29/review/"],
      [20, "Uses and Abuses of Statistics", "統計的應用及誤用", ["統計的應用", "統計的誤用"], ["labs/s5/chapter-20/20.1-sampling/", "labs/s5/chapter-20/20.2-misleading-statistics/"], "labs/s5/chapter-20/review/"]
    ])
  },
  s6: {
    label: "S6", name: "中六數學", accent: "#e94f79", intro: "完成核心課程：數列、線性規劃與統計判讀，集中整合及公開試應用。",
    chapters: numberedChapters([
      [26, "Transformations of Functions", "函數變換", ["縱向變換", "橫向變換", "函數圖像綜合"], ["labs/s6/chapter-26/26.1-vertical/", "labs/s6/chapter-26/26.2-horizontal/", "labs/s6/chapter-26/26.3-combined/"], "labs/s6/chapter-26/review/"],
      [27, "Arithmetic Sequences and their Sums", "等差數列及其和", ["等差數列", "等差數列的性質", "等差數列的和"], ["labs/s6/chapter-27/27.1-sequence/", "labs/s6/chapter-27/27.2-properties/", "labs/s6/chapter-27/27.3-sum/"], "labs/s6/chapter-27/review/"],
      [28, "Geometric Sequences and their Sums", "等比數列及其和", ["等比數列", "等比數列的性質", "等比數列的和", "無限等比數列的和"], ["labs/s6/chapter-28/28.1-ratio/", "labs/s6/chapter-28/28.2-properties/", "labs/s6/chapter-28/28.3-finite-sum/", "labs/s6/chapter-28/28.4-infinite-sum/"], "labs/s6/chapter-28/review/"],
      [30, "Linear Programming", "線性規劃", ["二元一次不等式", "二元一次不等式組", "線性規劃", "線性規劃的應用"], ["labs/s6/chapter-30/30.1-half-planes/", "labs/s6/chapter-30/30.2-intersection/", "labs/s6/chapter-30/30.3-objective/", "labs/s6/chapter-30/30.4-production/"], "labs/s6/chapter-30/review/"],
      [31, "Further Applications of Mathematics", "數學的進一步應用", ["度量、圖形與空間", "數與代數", "數據處理"], ["labs/s6/chapter-31/31.1-area-ratios/", "labs/s6/chapter-31/31.2-number-algebra/", "labs/s6/chapter-31/31.3-candlesticks/"], "labs/s6/chapter-31/review/"]
    ])
  }
};
