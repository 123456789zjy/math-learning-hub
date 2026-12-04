(function(root) {
  'use strict';
  const N = root.SchoolNumbers;
  const b = (zh, en) => [zh, en];
  const item = (section, topic, prompt, fields, grade, solution, figure) => ({
    source: 'upper', info: {section, topic}, q: {prompt, fields, grade, solution, figure}
  });
  const number = (raw, expected) => N.same(N.parse(String(raw)), N.frac(expected));
  function setEquals(raw, expected) {
    const parts = String(raw).normalize('NFKC').replace(/[{}]/g, '').split(/[,，、]/).map(x => N.parse(x.trim()));
    return parts.every(Boolean) && parts.every(v => expected.some(x => N.same(v,N.frac(x)))) &&
      expected.every(x => parts.some(v => N.same(v,N.frac(x))));
  }
  function mock(rng = Math.random) {
    const r = (a,b) => root.S1Planar.integer(rng,a,b);
    const a = r(1,5), shift = r(1,4), repeat = r(-5,0), other = r(1,5);
    const pairs = [[a,repeat],[a+shift,other],[a+2*shift,repeat],[a+shift,repeat]];
    const listed = pairs.map(p => '('+p.join(', ')+')').join(', ');
    const first = item('3.1', b('辨認衝突的輸出','Identify conflicting outputs'),
      b('定義域為 {'+[a,a+shift,a+2*shift].join(', ')+'}，關係為 '+listed+'。哪個輸入違反函數條件？給出該輸入的全部輸出，以逗號分隔。',
        'The domain is {'+[a,a+shift,a+2*shift].join(', ')+'} and the relation is '+listed+'. Which input violates the function condition? List all its outputs separated by commas.'),
      [b('輸入','Input'),b('全部對應輸出','All corresponding outputs')],
      v => number(v[0],a+shift) && setEquals(v[1],[repeat,other]),
      b((a+shift)+' 同時對應 '+other+' 和 '+repeat+'。不同輸入可以有相同輸出。','Input '+(a+shift)+' has both '+other+' and '+repeat+' as outputs. Different inputs may share an output.'));
    const k = r(1,4), h = r(1,3), t = r(-4,-1), f = x => x*x+k;
    const inner = f(t+h), outer = f(t)+h;
    const second = item('3.2',b('運算位置','Position of an operation'),
      b('已知 f(x) = x² + '+k+'。當 t = '+t+'，分別計算 f(t + '+h+') 及 f(t) + '+h+'。',
        'Given f(x) = x² + '+k+', evaluate f(t + '+h+') and f(t) + '+h+' when t = '+t+'.'),
      [b('先改變輸入','Change the input first'),b('先求函數值','Find the output first')],
      v => number(v[0],inner) && number(v[1],outer),
      b('f(t + '+h+') = ('+(t+h)+')² + '+k+' = '+inner+'；f(t) + '+h+' = ('+t+')² + '+k+' + '+h+' = '+outer+'。',
        'f(t + '+h+') = ('+(t+h)+')² + '+k+' = '+inner+'. f(t) + '+h+' = ('+t+')² + '+k+' + '+h+' = '+outer+'.'));
    const left = -r(1,4), right = r(2,5), base = r(1,3);
    const at = x => x*x+base;
    const target = at(right);
    const possible = [-right,right].filter(x => x >= left && x <= right);
    const third = item('3.3',b('限制圖像的定義域','Restrict a graph to its domain'),
      b('在 '+left+' ≤ x ≤ '+right+' 繪畫 y = x² + '+base+'。水平線 y = '+target+' 在指定區間內與圖像相交於哪些橫坐標？用逗號分隔。',
        'Plot y = x² + '+base+' for '+left+' ≤ x ≤ '+right+'. At which x-values in the specified interval does the horizontal line y = '+target+' meet the graph? Separate values with commas.'),
      [b('所有橫坐標','All x-coordinates')], v => setEquals(v[0],possible),
      b('令 x² = '+right*right+'，再按定義域留下 '+possible.join(', ')+'。',
        'Solve x² = '+right*right+' and keep '+possible.join(', ')+' within the domain.'),
      ui => {
        const G=root.S1Planar, P=root.S3DistancePlot;
        const view=P.fit([[left,at(left)],[right,at(right)],[0,0],[-right,target]]);
        const pts=Array.from({length:121},(_,i)=>{const x=left+(right-left)*i/120; return view.point([x,at(x)]).join(',');});
        return ui.svg(P.grid(view)+'<polyline fill="none" stroke="'+G.colors.teal+'" stroke-width="3" points="'+pts.join(' ')+'"/>'+
          G.line(view,[view.bounds.xmin,target],[view.bounds.xmax,target],G.colors.orange,2,'6 4')+
          [left,right].map(x=>G.point(view,[x,at(x)],G.colors.teal,4)).join(''),b('指定區間的拋物線與水平線','Restricted parabola and horizontal line'),P.W,P.H);
      });
    const input = r(1,5), spare = input*input+1;
    const last = item('3.4',b('上域與值域','Co-domain and range'),
      b('定義域為 {−'+input+', 0, '+input+'}，上域為 {0, '+input*input+', '+spare+'}，規則為 x ↦ x²。列出值域，並指出上域內未被配對的值。',
        'The domain is {−'+input+', 0, '+input+'}, the co-domain is {0, '+input*input+', '+spare+'}, and x maps to x². Give the range and the unused member of the co-domain.'),
      [b('值域（逗號分隔）','Range (comma-separated)'),b('未被配對的值','Unused value')],
      v => setEquals(v[0],[0,input*input]) && number(v[1],spare),
      b('兩個相反數都對應 '+input*input+'，而 0 對應 0。上域另有 '+spare+'。',
        'The opposite inputs both map to '+input*input+', and 0 maps to 0. The remaining co-domain member is '+spare+'.'));
    return [first,second,third,last];
  }
  root.S4FunctionMock=mock;
  if(typeof module!=='undefined' && module.exports) module.exports=mock;
})(globalThis);
