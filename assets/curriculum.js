const curriculumBase = new URL('../', document.currentScript.src);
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
      ["More about Factorization of Polynomials", "續多項式的因式分解", ["十字相乘法", "分組分解", "多步因式分解"]],
      ["Laws of Integral Indices", "整數指數定律", ["正整數指數", "零指數", "負整數指數"]],
      ["Percentages (II)", "百分法（二）", ["增長與折舊", "利息", "連續百分改變"]],
      ["Areas and Volumes (III)", "面積和體積（三）", ["棱錐與圓錐", "球體", "複合立體"]],
      ["Quadrilaterals", "四邊形", ["平行四邊形性質", "特殊四邊形", "判定與證明"]],
      ["Centres of Triangles", "三角形的心", ["垂心", "內心與外心", "重心"]],
      ["Trigonometric Relations", "三角比的關係", ["特殊角三角比", "互餘角關係", "基本關係"]],
      ["Applications of Trigonometry", "三角學的應用", ["仰角與俯角", "方位角", "二維及三維問題"]],
      ["Coordinate Geometry of Straight Lines", "直線的坐標幾何", ["距離與中點", "斜率", "直線方程入門"]],
      ["Measures of Central Tendency", "集中趨勢的量度", ["平均數", "中位數與眾數", "組合平均數"]],
      ["Introduction to Probability", "概率簡介", ["樣本空間", "簡單事件概率", "互補事件"]]
    ]
  },
  s4: {
    label: "S4", name: "中四數學", accent: "#12a594", intro: "高中核心課程起點：二次方程、函數、對數、變分與三角學。",
    chapters: [
      ["Quadratic Equations in One Unknown (I)", "一元二次方程（一）", ["因式分解法", "平方根法", "應用題"]],
      ["Quadratic Equations in One Unknown (II)", "一元二次方程（二）", ["公式法", "判別式", "根的性質"]],
      ["Equation of Straight Lines", "直線的方程", ["斜率與截距", "直線方程", "平行與垂直"]],
      ["Functions and Graphs", "函數及其圖像", ["函數記號", "定義域與值域", "圖像及變換入門"]],
      ["More about Polynomials", "續多項式", ["餘式定理", "因式定理", "多項式方程"]],
      ["Exponential and Logarithmic Functions", "指數及對數函數", ["指數定律", "對數定律", "函數圖像與方程"]],
      ["Variations", "變分", ["正變與反變", "聯變", "建立變分公式"]],
      ["Trigonometry (I)", "三角學（一）", ["任意角三角比", "三角函數圖像", "基本關係"]],
      ["More about Equations", "續方程", ["分式方程", "根式方程", "聯立方程"]]
    ]
  },
  s5: {
    label: "S5", name: "中五數學", accent: "#e59b18", intro: "把函數、概率、圓、軌跡、三角學及離差整合到應用情境。",
    chapters: [
      ["More about Equations", "續方程", ["較高次方程", "圖解解方程", "建模應用"]],
      ["Inequalities in One Unknown", "一元不等式", ["二次不等式", "分式不等式", "圖像解法"]],
      ["More about Graphs of Functions", "續函數圖像", ["圖像變換", "複合圖像", "解方程及不等式"]],
      ["Permutation and Combination", "排列與組合", ["計數原理", "排列", "組合"]],
      ["More about Probability", "續概率", ["加法定律", "乘法定律", "條件概率入門"]],
      ["Variations", "變分", ["多變量關係", "部分變分", "實際應用"]],
      ["Equations of Circles", "圓的方程", ["圓的一般式", "圓心與半徑", "直線與圓"]],
      ["Locus", "軌跡", ["基本軌跡", "坐標軌跡", "方程建立"]],
      ["Solving Triangles", "解三角形", ["正弦公式", "餘弦公式", "三角形面積"]],
      ["Applications in Trigonometry", "三角學的應用", ["二維問題", "三維問題", "方位與角度"]],
      ["Measure of Dispersion", "離差的量度", ["極差與四分位距", "方差", "標準差"]],
      ["More about Dispersion", "續離差", ["組合數據", "標準分", "數據比較"]]
    ]
  },
  s6: {
    label: "S6", name: "中六數學", accent: "#e94f79", intro: "完成核心課程：數列、線性規劃與統計判讀，集中整合及公開試應用。",
    chapters: [
      ["Arithmetic Sequences", "等差數列", ["通項", "等差中項", "求和公式"]],
      ["Geometric Sequences", "等比數列", ["通項", "等比中項", "有限及無限數列"]],
      ["Linear Inequalities in Two Unknowns and Linear Programming", "二元一次不等式及線性規劃", ["可行域", "目標函數", "最優解"]],
      ["Uses and Abuses of Statistics", "統計的應用及誤用", ["抽樣方法", "數據演繹", "圖表及統計誤用"]]
    ]
  }
};
