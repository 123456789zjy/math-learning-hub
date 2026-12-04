(function (root) {
  'use strict';
  const T = root.S4LineTools;
  const {b, pair, standard, normalize, through, rnd} = T;

  function transfer(random) {
    const x = rnd(random, 1, 4), y = rnd(random, 1, 3);
    const [dx,dy] = T.pick(random, [[2,1], [1,-2], [3,-1], [0,1], [1,0]]);
    const step = T.pick(random, [-1, 1, 2]);
    const A = [x, y], B = [x + dx, y + dy];
    const H = [x + step*dx, y + step*dy], P = [H[0] - dy, H[1] + dx];
    const given = through(A, B);
    const perpendicular = normalize([dx, dy, -dx*H[0]-dy*H[1]]);
    return {
      prompt: b('直線 L 通過 A' + pair(A) + ' 和 B' + pair(B) + '。由 P' + pair(P) + ' 向 L 作垂線。求垂線方程及垂足坐標。',
        'Line L passes through A' + pair(A) + ' and B' + pair(B) + '. Construct the perpendicular from P' + pair(P) + ' to L. Give its equation and the coordinates of its foot.'),
      fields: [b('垂線方程', 'Perpendicular equation'), b('垂足坐標', 'Coordinates of the foot')],
      figure: u => T.draw(u, T.P.fit([A,B,P]), [{l:given,c:T.C.blue}], [A,B,P].map((p,i)=>({p,name:['A','B','P'][i]})), b('直線 L 與點 P', 'Line L and point P')),
      grade(values) {
        const foot = T.parsePair(values?.[1]);
        return !!foot && T.equationOK(values[0], perpendicular) && foot.every((v,i)=>T.eq(v,H[i]));
      },
      solution: b('由 A 至 B 的有向改變為 '+pair([dx,dy])+'。垂線可沿 '+pair([-dy,dx])+' 的方向通過 P，其方程為 '+standard(perpendicular)+'。與 L 聯立得垂足 '+pair(H)+'。',
        'From A to B the signed changes are '+pair([dx,dy])+'. A perpendicular through P has direction '+pair([-dy,dx])+' and equation '+standard(perpendicular)+'. Solving it together with L gives the foot '+pair(H)+'.')
    };
  }

  root.S4LineMock = function (random = Math.random) {
    const items = root.FormLabs.s4[2].sections.map(section => ({
      source: 'upper', info: {section:'2.'+section.number,topic:section.title},
      q: section.generate(random, section.number === 1 ? 2 : 1)
    }));
    items.push({source:'upper',info:{section:'2.5',topic:b('垂足與交點','Perpendicular foot and intersection')},q:transfer(random)});
    return items;
  };
})(globalThis);
