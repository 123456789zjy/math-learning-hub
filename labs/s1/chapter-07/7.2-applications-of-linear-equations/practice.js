(function (root) {
  'use strict';

  const E = root.S1EquationBoard || require('../../../../assets/s1-chapter-07.js');
  const N = root.SchoolNumbers || require('../../../../assets/shared/number-engine.js');
  const M = root.MathRenderer || require('../../../../assets/shared/math-renderer.js');
  const {frac, calc, same, parse} = N;
  const {atom, group, equation, number, evaluate} = E;
  const x = M.variable('x');
  const variable = (n = 1) => atom(n, true);
  const integer = (r, lo, hi) => lo + Math.floor(r() * (hi - lo + 1));
  const choose = (r, a) => a[integer(r, 0, a.length - 1)];
  const flip = r => r() < .5;
  const levels = [['sequence', 'compare', 'unit'], ['receipt', 'age', 'mass'], ['transfer', 'model', 'possible', 'error']];
  const keyOf = ([n,d]) => d === 1n ? String(n) : n + '/' + d;
  const numeric = raw => typeof raw === 'string' && raw.length <= 40 ? parse(raw.normalize('NFKC')) : null;
  const plain = n => String(n).replace('-', '−');
  const math = expr => '<span class="math">' + expr + '</span>';
  const line = expr => '<div class="story72-line math">' + expr + '</div>';
  const statement = copy => '<p>' + copy + '</p>';
  const working = (...steps) => '<ol class="story72-work">' +
    steps.map(s => '<li>' + s + '</li>').join('') + '</ol>';
  const malformed = u => u.t('請輸入整數、小數或分數，如 3/4。毋須輸入單位。',
    'Enter a number, decimal or fraction such as 3/4. Leave out the unit.');

  // One-variable equations built from the givens. Compare the generated quantities
  // against an independent affine solve before exposing a problem.
  function verify(sides, expected) {
    const root = E.powerSolution(sides);
    if (!same(root, expected) || !same(evaluate(sides[0], root), evaluate(sides[1], root)))
      throw new Error('Inconsistent story equation');
    return root;
  }
  function reduce(sides, value) {
    const [a, b, c, d] = sides.flatMap(E.affine);
    const expanded = [0, 2].map(i => {
      const [v, n] = i ? [c, d] : [a, b];
      return [v[0] && variable(v[0]), n[0] && atom(n[0])].filter(Boolean);
    });
    const coefficient = calc('−', a, c), constant = calc('−', d, b);
    return [...new Set([equation(sides), equation(expanded),
      equation([[variable(coefficient[0])], [atom(constant[0])]]), x + ' = ' + number(value)])].map(line).join('');
  }
  function check(u, sides, v) {
    const [a, b] = sides.map(side => evaluate(side, v));
    return line(sides.map(side => E.substitution(side, v)).join(same(a,b) ? ' = ' : ' ≠ ')) +
      line(number(a) + (same(a,b) ? ' = ' : ' ≠ ') + number(b));
  }
  function base(q) {
    return {...q, retry:true, figure(u) {
      return '<div data-story-kind="' + q.kind + '">' + (q.visual?.(u) || '') + '</div>';
    }};
  }
  function solve(q) {
    const root = verify(q.sides, q.root);
    const answer = q.answer || root;
    return base({...q, answer:keyOf(answer), grade: s => !!same(numeric(s), answer),
      diagnoseHtml(u, s) {
        const value = numeric(s);
        if (!value) return malformed(u);
        const reason = q.diagnose?.(u, value);
        if (reason) return reason;
        const trial = q.toRoot ? q.toRoot(value) : value;
        return u.t('按你的答案倒推，再代回題意，兩邊相等嗎？', 'Work back from your answer. Do the two sides agree?') +
          statement(u.text(q.unknown) + math(' = ' + number(trial))) +
          check(u, q.sides, trial);
      },
      solutionHtml(u) {
        return working(math(x) + ' ' + u.t('表示' + q.unknown[0] + '。', 'represents ' + q.unknown[1] + '.'),
          u.text(q.reason) + reduce(q.sides, root),
          u.t('代回原條件。', 'Check the original condition.') + check(u, q.sides, root) + (q.confirm?.(u) || ''),
          '<strong>' + u.text(q.ask) + '</strong> ' + math(' = ' + (q.bridge || '') + number(answer)) + ' ' + u.text(q.unit));
      }
    });
  }

  function sequence(r) {
    const style = integer(r, 0, 2), step = style ? 2 : 1, n = choose(r,[2,3]);
    const first = integer(r, -12, 20) * step + (style === 2 ? 1 : 0);
    const values = Array.from({length:n}, (_, i) => first + i * step);
    const total = values.reduce((a,b) => a + b), delta = flip(r) ? 0 : (n - 1) * step;
    const [zh,en] = [['整數','integers'],['偶數','even integers'],['奇數','odd integers']][style];
    const ask = delta ? ['最大數','Largest number'] : ['最小數','Smallest number'];
    return solve({kind:'sequence', givens:{style,n,total,largest:!!delta}, ask, unit:['',''],
      prompt:[n + ' 個連續' + zh + '的和為 ' + plain(total) + '。求' + ask[0] + '。',
        n + ' consecutive ' + en + ' sum to ' + plain(total) + '. Find the ' + ask[1].toLowerCase() + '.'],
      hint:['從最左一個數走向右鄰，要跨過幾個單位？','How many unit steps separate two neighbours?'],
      unknown:['最小數','the smallest number'], root:frac(first), answer:frac(first + delta),
      toRoot:v => calc('−', v, frac(delta)), bridge:delta ? plain(first) + ' + ' + delta + ' = ' : '',
      sides:[[variable(), ...values.slice(1).map((_,i) => group(1,[variable(),atom((i+1)*step)]))], [atom(total)]],
      reason:['相鄰兩數相差 ' + step + '，據此列出各數再相加。','The gap is ' + step + '. Write each number and add.'],
      confirm:() => line(values.map(plain).join(', ')),
      diagnose(u, [v,d]) {
        if (d !== 1n) return u.t('題目要求整數，試把相鄰兩數的間距標出。','The numbers must be integers. Mark the gap between neighbours.');
        if (style && (v % 2n === 0n) !== (style === 1)) return u.t('所填數的奇偶性不符。檢查題目指定了哪一類整數。','Check the required parity. Your number is of the other kind.');
      }
    });
  }

  function compare(r) {
    const k = integer(r,2,7), d = integer(r,1,18), a = integer(r,2,22), b = k * a + d;
    const diff = flip(r), larger = flip(r), total = diff ? b - a : b + a;
    const [A,B] = flip(r) ? ['A','B'] : ['B','A'];
    const ask = larger ? B : A;
    return solve({kind:'compare', givens:{k,d,total,diff,larger}, ask:[ask + ' 箱','Box ' + ask], unit:['枚','counters'],
      prompt:[B + ' 箱的籌碼數比 ' + A + ' 箱的 ' + k + ' 倍多 ' + d + ' 枚。兩箱' + (diff ? '相差 ' : '合共 ') + total + ' 枚。' + ask + ' 箱有多少枚？',
        'Box ' + B + ' holds ' + d + ' more counters than ' + k + ' times the number in ' + A + '. ' +
        (diff ? 'The counts differ by ' : 'The total is ') + total + '. How many are in ' + ask + '?'],
      hint:['畫兩條帶。差段接一次還是每份一次？題目給的是總和還是兩端的距離？',
        'Draw two bars. How often do you attach the extra piece? Is the given number the total or the gap?'],
      unknown:[A + ' 箱的枚數','the count in ' + A], root:frac(a), answer:frac(larger ? b : a),
      toRoot:v => larger ? calc('÷',calc('−',v,frac(d)),frac(k)) : v,
      bridge:larger ? k + ' × ' + a + ' + ' + d + ' = ' : '',
      sides:[[group(1,[variable(k),atom(d)]),variable(diff ? -1 : 1)], [atom(total)]],
      reason:diff ? ['用較大的枚數減較小的枚數。','Subtract the smaller count from the larger one.'] :
        ['將兩箱的枚數相加。','Add the two counts.'],
      diagnose(u,v) {
        if (v[1] !== 1n || v[0] <= 0n) return u.t('每箱的籌碼數須是正整數。','Each box must hold a positive whole number of counters.');
        if (same(v,frac(larger ? a : b))) return u.t('這是另一箱的枚數。再讀最後一句。','You found the other count. Check the last sentence.');
      }
    });
  }

  function unit(r) {
    const n = integer(r,3,16), w = integer(r,3,24) * 5, price = integer(r,2,17);
    const units = [['包','packs'],['克','grams'],['元','dollars']];
    const index = integer(r,0,2);
    const role = [['總包數','number of packs'],['總重量','total mass'],['總價','total cost']][index];
    const unitOrder = choose(r, [[0,1,2],[2,0,1],[1,2,0],[0,2,1],[2,1,0],[1,0,2]]);
    const options = unitOrder.map(i => units[i]);
    const sum = [n,w*n,price*n][index];
    return base({kind:'unit', givens:{n,w,price,index}, answer:units[index], options,
      prompt:['買了 ' + n + ' 包杏仁，每包重 ' + w + ' 克，售 ' + price + ' 元。', 'You buy ' + n + ' packs of almonds weighing ' + w + ' g and costing $' + price + ' each.'],
      visual:u => statement(math(x) + ' ' + u.t('表示' + role[0] + '，應使用甚麼單位？', 'denotes the ' + role[1] + '. Which unit goes with it?')),
      hint:['分清用手數、用秤量及付款這三個動作。','Are you counting, weighing or paying?'],
      grade:v => Array.isArray(v) && v.length === 2 && v.every((text,i) => text === units[index][i]),
      diagnoseHtml(u,s) {
        const i = unitOrder[Number(s)];
        return u.t('你選的單位用來表示' + ['件數','重量','金額'][i] + '。題目問哪個量？',
          'The unit you chose describes ' + ['a count','a mass','a cost'][i] + '. Which quantity was asked for?');
      },
      solutionHtml:u => working(u.t('要找的是' + role[0] + '。', 'We need the ' + role[1] + '.'), line(x + ' = ' +
        (index ? n + ' × ' + [0,w,price][index] + ' = ' : '') + sum + ' ' + u.text(units[index])))
    });
  }

  function age(r) {
    const k = integer(r,2,5), before = integer(r,2,Math.min(8,Math.floor(21/(k-1))));
    const past = integer(r,1,Math.min(8,(k-1)*before - 1));
    const future = (k-1)*before - past, now = before + past, later = before * k;
    const askLater = flip(r);
    const ago = past === 1 ? 'one year ago' : past + ' years ago';
    const ahead = future === 1 ? 'one year' : future + ' years';
    return solve({kind:'age', givens:{past,future,k,askLater}, ask:askLater ? [future+' 年後的年齡','Age in '+ahead] : ['現齡','Present age'],
      unit:['歲','years'], prompt:['小晴 ' + future + ' 年後的年齡，是她 ' + past + ' 年前的 ' + k + ' 倍。' +
        (askLater ? '她到時幾歲？' : '她現在幾歲？'), 'In ' + ahead + ', Ching will be ' + k + ' times as old as she was ' + ago +
        (askLater ? '. How old will she be then?' : '. How old is she now?')],
      hint:['在時間線上標出現在。哪一段年齡要整個乘？','Mark the present on a timeline. Which entire age do you multiply?'],
      root:frac(now), answer:frac(askLater ? later : now), unknown:['現齡（歲）','the present age in years'],
      toRoot:v => askLater ? calc('−',v,frac(future)) : v,
      bridge:askLater ? now + ' + ' + future + ' = ' : '',
      sides:[[variable(),atom(future)], [group(k,[variable(),atom(-past)])]],
      reason:['未來年齡等於過去年齡的指定倍數。','Multiply the entire past age to get the future age.'],
      confirm:() => line(before + ' → ' + now + ' → ' + later),
      diagnose(u,v) {
        if (v[0] <= BigInt(askLater ? past + future : past) * v[1]) return u.t('倒推至題中的過去年份，年齡不大於零。','Working back to the past date gives an age at or below zero.');
        if (same(v,frac(askLater ? now : later))) return u.t('你找到了另一時刻的年齡。重看問的是哪一天。','You found the age at a different time. Check which date is requested.');
      }
    });
  }

  function mass(r) {
    const k = integer(r,3,7), j = integer(r,1,k-2), d = integer(r,1,10);
    return solve({kind:'mass', givens:{k,j,d}, ask:['小包重量','Small pack'], unit:'kg',
      prompt:['一大包米的重量等於 ' + k + ' 小包的重量，又比 ' + j + ' 小包重 ' + d + ' kg。每小包米重多少 kg？可用分數。',
        'One large bag of rice weighs as much as ' + k + ' small bags. It also weighs ' + d + ' kg more than ' +
        j + (j===1 ? ' small bag.' : ' small bags.') + ' Find the mass in kg of one small bag. Fractions are allowed.'],
      hint:['兩種說法都在描述同一包米。應相加還是相等？','Both descriptions refer to the same large bag. Should you add them or equate them?'],
      root:frac(d,k-j), unknown:['小包重量（kg）','the mass of a small bag in kg'],
      sides:[[variable(k)],[variable(j),atom(d)]],
      reason:['將同一重量的兩個表示式相等。','Equate the two expressions for the same mass.']
    });
  }

  function transfer(r) {
    const j = integer(r,2,3), k = j + integer(r,2,4), d = integer(r,1,9);
    const start = Math.floor(j*d/(k-j)) + integer(r,2,16), moved = (k-j)*start - j*d;
    const after = flip(r), end = start + moved;
    return solve({kind:'transfer', givens:{j,k,d,moved,after}, ask:after ? ['移交後 B 箱','Box B after transfer'] : ['原有 B 箱','Box B before transfer'],
      unit:['枚','counters'], prompt:['原有 A 箱的籌碼數是 B 箱的 ' + k + ' 倍，C 箱比 B 箱多 ' + d + ' 枚。從 A 移 ' + moved +
        ' 枚到 B 後，A 有 C 的 ' + j + ' 倍。求 B 箱' + (after ? '移交後' : '原有') + '的枚數。',
        'Originally A holds ' + k + ' times as many counters as B, and C holds ' + d + ' more than B. Move ' + moved +
        ' from A to B. Now A has ' + j + ' times as many as C. How many ' + (after ? 'are in B now?' : 'were in B at first?')],
      hint:['哪一箱沒有收取或交出籌碼？比較的是哪兩箱？','Which box stays unchanged? Which two boxes are compared after the move?'],
      root:frac(start), answer:frac(after ? end : start), unknown:['B 原有枚數','the original count in B'],
      toRoot:v => after ? calc('−',v,frac(moved)) : v, bridge:after ? start + ' + ' + moved + ' = ' : '',
      sides:[[variable(k),atom(-moved)], [group(j,[variable(),atom(d)])]],
      reason:['A 減少，B 增加，C 不變。把移交後的 A 和 C 比較。','A gives, B receives and C stays unchanged. Compare A with C after the move.'],
      confirm:u => statement(u.t('依 A、B、C 次序，總數保持不變。','In A, B, C order the total is unchanged.')) +
        line(k*start + ' + ' + start + ' + ' + (start+d) + ' = ' + (k*start-moved) + ' + ' + end + ' + ' + (start+d)),
      diagnose(u,v) {
        if ((after && v[0] <= BigInt(moved) * v[1]) || v[0] <= 0n || v[1] !== 1n)
          return u.t('倒推 B 原有的枚數，應為正整數。','Work back to the original B count. It must be a positive integer.');
        if (same(v,frac(after ? start : end))) return u.t('你找的是 B 的另一個時刻。再核對移交方向。','That is B at the other time. Check the transfer direction.');
      }
    });
  }

  function possible(r) {
    const notes = flip(r), [a,b] = notes ? [10,50] : [2,5], k = integer(r,2,7);
    const groupValue = a + k*b, count = integer(r,2,24), remainder = flip(r) ? 0 : a;
    const total = count*groupValue + remainder, verdict = remainder ? 'no' : 'yes';
    const unit = notes ? '張' : '枚', kind = notes ? 'notes' : 'coins';
    const sides = [[variable(a), group(b,[variable(k)])], [atom(total)]];
    const root = verify(sides,frac(total,groupValue));
    if ((root[1] === 1n) !== !remainder) throw new Error('Incorrect whole-count check');
    return base({kind:'possible',givens:{a,b,k,total}, answer:[String(count),verdict],
      prompt:['只有 ' + a + ' 元及 ' + b + ' 元' + (notes ? '紙幣' : '硬幣') + '。高面額的' + unit + '數是低面額的 ' + k +
        ' 倍。總值可否剛好是 ' + total + ' 元？用完整組數解釋。',
        'You have only $' + a + ' and $' + b + ' ' + kind + '. There are ' + k + ' times as many of the higher denomination. Can the total be exactly $' +
        total + '? Justify using complete groups.'],
      visual:u => statement(u.t('每組一' + unit + '低面額，配 ' + k + unit + '高面額。', 'One group has one $' + a + ' and ' + k + ' × $' + b + '.')),
      fields:[['不超過目標金額，最多有幾組？','Most whole groups within the target'],['金額剛好嗎？','Is the amount exact?']],
      fieldChoices:[null,[['yes',['可以','Yes']],['no',['不可以','No']]]],
      hint:['先求一整組的總值。多放一組會怎樣？','Find the value of one whole group. Try adding one more.'],
      grade:v => Array.isArray(v) && !!same(numeric(v[0]),frac(count)) && v[1] === verdict,
      diagnoseHtml(u,v) {
        const trial = numeric(v[0]);
        if (!trial) return malformed(u);
        if (trial[1] !== 1n || trial[0] < 0n) return u.t('一整組含固定數目的錢幣。組數不可是負數或分數。','A whole group has a fixed number of pieces. Check for a negative or fractional count.');
        return u.t('核對你填的組數與目標金額。試多一組或少一組。','Compare your groups with the target. Try one more or one less.') +
          line(number(trial) + ' × (' + a + ' + ' + k + ' × ' + b + ') = ' + number(calc('×',trial,frac(groupValue))) + '　·　$' + total);
      },
      solutionHtml:u => working(math(x) + ' ' + u.t('表示低面額的' + unit + '數，即完整組數。', 'counts the lower denomination, one per group.'),
        reduce(sides,root), line(count + ' × ' + groupValue + ' = ' + count*groupValue) +
        line((count+1) + ' × ' + groupValue + ' = ' + (count+1)*groupValue),
        u.t('最多 ' + count + ' 組。','At most ' + count + ' groups. ') + (remainder ?
          u.t('還差 ' + remainder + ' 元，不能用部分一組補足。','The remaining $' + remainder + ' cannot be made with part of a group.') :
          u.t('剛好達到指定金額。','The exact amount is possible.')))
    });
  }

  function error(r) {
    const n = integer(r,2,6), m = integer(r,2,6), gap = integer(r,1,16);
    const price = integer(r,3,16), total = n*(price + gap) + m*price;
    const missing = (n-1)*gap;
    const sides = [[group(n,[variable(), atom(gap)]), variable(m)],[atom(total)]];
    verify(sides,frac(price));
    return base({kind:'error',givens:{n,m,gap,total}, answer:String(missing),
      prompt:['買了 ' + n + ' 本簿和 ' + m + ' 支筆。每本簿比每支筆貴 ' + gap + ' 元，共付 ' + total +
        ' 元。以每支筆的價錢為未知數。下式把總價少算了多少元？',
        'Buy ' + n + ' notebooks and ' + m + ' pens for $' + total + '. Each notebook costs $' + gap +
        ' more than each pen. The unknown is the price of one pen. How many dollars does this equation miss on the left?'],
      visual:u => statement(u.t('同學的算式','A suggested equation')) + line(equation([[variable(n),atom(gap),variable(m)],[atom(total)]])),
      hint:['哪個差價要為每一本簿算一次？','Which extra cost should be counted once per notebook?'],
      grade:v => !!same(numeric(v),frac(missing)),
      diagnoseHtml(u,v) {
        const trial = numeric(v);
        return trial ? u.t('式中已計一次差價。加上你填的數，是否補足每一本的差價？','One extra charge is already present. Does your correction cover all the notebooks?') +
          line(gap + ' + (' + number(trial) + ') = ' + number(calc('+',trial,frac(gap))) + ' ≠ ' + n + ' × ' + gap) : malformed(u);
      },
      solutionHtml:u => working(math(x) + ' ' + u.t('表示每支筆的價錢（元）。每一本都要另加差價。','is the pen price in dollars. Each notebook costs extra.'),
        u.t('比較應付與已計的差價。','Compare the full and counted extra charges.') + line(n + ' × ' + gap + ' − ' + gap + ' = ' + missing),
        u.t('代入實際單價核對。','Check with the actual prices.') + reduce(sides,frac(price)) +
        line(n + ' × ' + price + ' + ' + gap + ' + ' + m + ' × ' + price + ' = ' + (total - missing)),
        u.t('少算了 ' + missing + ' 元。','The left side misses $' + missing + '.'))
    });
  }

  function shopping(r, kind) {
    const n = integer(r,3,20), a = integer(r,1,n-1), b = n-a;
    const values = [integer(r,2,9),integer(r,10,22)];
    const [pa,pb] = flip(r) ? values : values.reverse();
    const total = a*pa + b*pb;
    const givens = {n,pa,pb,total};
    const prompt = ['A 每件 ' + pa + ' 元，B 每件 ' + pb + ' 元。兩款都有買，共 ' + n + ' 件，付了 ' + total + ' 元。',
      'A costs $' + pa + ' and B costs $' + pb + ' each. You buy both kinds, ' + n + ' items in all, for $' + total + '. '];
    const hint = ['一款的件數是已知的總件數減去另一款的件數。金額要怎樣算？',
      'Subtract one count from the total count to find the other. How do you turn each count into a cost?'];
    const amount = (p, direct) => direct ? variable(p) : group(p,[atom(n),variable(-1)]);
    function sides(anchor) {
      return [[amount(pa,anchor==='A'),amount(pb,anchor==='B')],[atom(total)]];
    }
    const confirm = () => line(a + ' + ' + b + ' = ' + n) + line(pa + ' × ' + a + ' + ' + pb + ' × ' + b + ' = ' + total);
    if (kind==='model') {
      prompt[0] += '選哪款的件數作未知數，再用兩款各自的金額和總價列式。';
      prompt[1] += 'Choose an unknown count. Form an equation using the two separate costs and the total cost.';
      return buildReceipt(r,{kind,givens,prompt,hint,confirm,sides},a,b,amount);
    }
    const ask = choose(r,['A','B']), root = frac(ask === 'A' ? a : b);
    prompt[0] += '買了多少件 ' + ask + '？';
    prompt[1] += 'How many ' + ask + ' items did you buy?';
    return solve({kind,givens:{...givens,ask},prompt,hint,root,confirm,sides:sides(ask),
      ask:[ask + ' 的件數', 'Count of ' + ask],unit:['件', root[0] === 1n ? 'item' : 'items'],unknown:[ask + ' 的件數','the count of ' + ask],
      reason:['將每款的單價乘以件數。兩筆金額加起來就是收據總額。','Multiply each price by its count. Add the amounts to match the receipt.'],
      diagnose(u,v) {
        const other = calc('−',frac(n),v);
        if (other[0] <= 0n || v[0] <= 0n) return u.t('兩款都要買。按你的答案，另一款的件數是',
          'Both kinds were bought. Your answer leaves this many of the other kind') +
          line(n + ' − (' + number(v) + ') = ' + number(other));
        if (v[1] !== 1n) return u.t('兩款都要有整數件，不能把分數件四捨五入。','Both counts must be whole. Rounding does not fix a fractional count.');
        if (same(v,frac(ask === 'A' ? b : a))) return u.t('這是另一款的件數。請再核對所求。','This is the other count. Check which one was asked for.');
      }
    });
  }

  // Role cards model the customer's receipt, not arbitrary equations with
  // numerically coincident roots. Both x anchors and all rearrangements of the
  // three whole amounts have the same meaning.
  function buildReceipt(r,q,a,b,amount) {
    const {n,pa,pb,total} = q.givens;
    const roots = {A:verify(q.sides('A'),frac(a)), B:verify(q.sides('B'),frac(b))};
    const pieces = {ax:amount(pa,true),ac:amount(pa,false),bx:amount(pb,true),bc:amount(pb,false),
      total:atom(total), count:atom(n)};
    const keys = Object.keys(pieces);
    for (let i = keys.length-1; i>0; --i) {
      const j = integer(r,0,i);
      [keys[i],keys[j]] = [keys[j],keys[i]];
    }
    const start = choose(r,['A','B']);
    const empty = start + ':+:0:::';
    const answer = start === 'A' ? 'A:+:0:ax:bc:total' : 'B:+:0:ac:bx:total';
    const undo = [], redo = [];
    let anchor = start;
    function status(raw) {
      if (typeof raw !== 'string' || raw.length > 40) return 'incomplete';
      const [who,op,reverse,i,j,k,...rest] = raw.split(':');
      if (!['A','B'].includes(who) || !['+','−'].includes(op) || !['0','1'].includes(reverse) ||
          rest.length || ![i,j,k].every(id => keys.includes(id))) return 'incomplete';
      const wanted = who === 'A' ? ['ax','bc'] : ['ac','bx'];
      if ([i,j,k].includes('count')) return 'unit';
      if (![i,j,k].includes('total')) return 'total';
      if (!wanted.every(id => [i,j,k].includes(id))) return 'role';
      if (op === '+' ? k !== 'total' : i !== 'total') return 'operation';
      const sides = [[pieces[i],E.multiply(pieces[j],frac(op==='+' ? 1 : -1))],[pieces[k]]];
      if (reverse === '1') sides.reverse();
      return same(E.powerSolution(sides),roots[who]) ? 'ok' : 'role';
    }
    return base({...q, answer, grade:raw => status(raw) === 'ok',
      isIncomplete:raw => status(raw) === 'incomplete',
      diagnoseHtml(u,raw) {
        return u.text({
          incomplete:['只給答案或一筆金額還不夠。請把 A 的金額、B 的金額和總價都放進等式。','A root or one cost alone is insufficient. Include the cost of A, the cost of B and the total.'],
          unit:['總件數不是金額。等號兩邊的單位要相同。','The total count is not a cost. Both sides must be in dollars.'],
          total:['等式中缺少收據的總價。','The total on the receipt is missing.'],
          role:['核對設元。兩款件數相加要等於總件數，還須各自乘上配對的單價。','Check what the unknown counts. The counts must add to the total and match their own prices.'],
          operation:['兩款金額應合成總價。若用減法，應從哪一筆金額開始？','The two costs make up the total. For subtraction, which amount comes first?']
        }[status(raw)]);
      },
      solutionHtml(u) {
        const other = anchor==='A' ? 'B' : 'A';
        return working(math(x) + ' ' + u.t('表示 ' + anchor + ' 的件數。', 'counts ' + anchor + ' items.') + ' ' +
          math(n + ' − ' + x) + ' ' + u.t('表示 ' + other + ' 的件數。', 'counts ' + other + ' items.'),
          u.t('各款金額相加得總價（元）。', 'Add both costs in dollars.') + reduce(q.sides(anchor),roots[anchor]),
          u.t('換設元，收據仍相同。','Switch the unknown. The receipt stays the same.') +
            line(equation(q.sides(other))) + line(x + ' = ' + number(roots[other])),
          u.t('A 有 ' + a + ' 件，B 有 ' + b + ' 件。','Count of A = ' + a + '. Count of B = ' + b + '.') + q.confirm());
      },
      mountAnswer(el,u,raw,locked,save) {
        let current = raw || empty, selected = '';
        const button = (id,title,attrs='',disabled=false) => '<button type="button" data-piece="' + id + '" ' +
          attrs + (locked || disabled ? ' disabled' : '') + '>' + title + '</button>';
        const pressed = on => 'aria-pressed="' + on + '"';
        const card = id => math(E.termMarkup(pieces[id]));
        function render(focus) {
          const [who,op,reverse,...slots] = current.split(':');
          anchor = who;
          const slot = i => button('slot'+i, slots[i] ? card(slots[i]) : '□',
            'data-receiver="practice:' + i + '" aria-label="' + u.t('第 ' + (i+1) + ' 格','Slot ' + (i+1)) +
            (slots[i] ? ' ' + E.termMarkup(pieces[slots[i]]).replace(/<[^>]+>/g,'') : '') + '"');
          const pair = '<div>' + slot(0) + button('sign',math(op),'aria-label="' + u.t('切換加減','Toggle plus or minus') + '"') + slot(1) + '</div>';
          const left = reverse==='0' ? pair : slot(2), right = reverse==='0' ? slot(2) : pair;
          el.innerHTML = '<div class="controls">' + math(x) + ' ' + u.t('表示哪一款的件數？','counts which kind?') +
            ['A','B'].map(id => button(id,id,pressed(who===id))).join('') + '</div>' +
            (locked ? '' : '<p class="lab-caption">' + u.t('拖動金額到方格，或依次點選金額和方格。點方格可清除，點運算符號切換加減。',
              'Drag an amount into a box, or select an amount then a box. Tap a box to clear it. Tap the sign to switch between plus and minus.') + '</p>' +
              '<div class="story72-cards">' + keys.map(id => button(id,card(id),'data-object="practice:' + id + '" ' + pressed(id===selected))).join('') + '</div>') +
            '<div class="story72-slots">' + left + math('=') + right + '</div>' +
            (locked ? '' : '<div class="controls">' + button('reverse',u.t('等式換邊','Swap sides')) +
              button('undo',u.t('撤銷','Undo'),'',!undo.length) + button('redo',u.t('重做','Redo'),'',!redo.length) +
              button('clear',u.t('重設','Reset')) + '</div>');
          if (focus) el.querySelector('[data-piece="' + focus + '"]')?.focus({preventScroll:true});
        }
        render();
        if (locked) return;
        function move(id) {
          const parts = current.split(':');
          if (keys.includes(id)) {
            selected = selected === id ? '' : id;
            render(id);
            return;
          }
          let value;
          if (id==='undo' && undo.length) {redo.push(current); value = undo.pop();}
          else if (id==='redo' && redo.length) {undo.push(current); value = redo.pop();}
          else {
            if (id==='clear') value = empty;
            else {
              if (id==='reverse') parts[2] = parts[2]==='1' ? '0' : '1';
              else if (id==='sign') parts[1] = parts[1]==='+' ? '−' : '+';
              else if (id==='A' || id==='B') parts[0] = id;
              else if (/^slot[012]$/.test(id)) parts[3+Number(id.slice(-1))] = selected;
              else return;
              value = parts.join(':');
            }
            if (current !== value) {
              undo.push(current);
              if (undo.length>100) undo.shift();
              redo.length=0;
            }
          }
          selected = '';
          current = value;
          save(current===empty ? '' : current);
          render(id);
        }
        const valid = (from,to) => keys.includes(from.slice(9)) && /^practice:[012]$/.test(to);
        el.addEventListener('pointerdown',e => e.stopPropagation());
        const cancel = root.AlgebraDrag.connect(el,{
          target:valid,
          drop(from,to) {
            if (!valid(from,to)) return;
            selected = from.slice(9);
            move('slot'+to.slice(-1));
          }
        });
        el.addEventListener('click',e => {
          const node = e.target.closest('[data-piece]');
          if (node) move(node.dataset.piece);
        });
        const release = () => { cancel(); selected=''; };
        function cancelKey(e) {
          if (e.key !== 'Escape' || !(selected || el.contains(e.target) || el.querySelector('.drag-source'))) return;
          e.preventDefault();
          const id = document.activeElement?.dataset.piece;
          release();
          render(id);
        }
        document.addEventListener('keydown', cancelKey, true);
        const monitor = new MutationObserver(() => {
          if (el.isConnected) return;
          release();
          document.removeEventListener('keydown', cancelKey, true);
          monitor.disconnect();
        });
        monitor.observe(el.closest('[data-s1-lab]'),{subtree:true,childList:true});
      }
    });
  }

  function build(r, kind) {
    return kind === 'receipt' || kind === 'model' ? shopping(r, kind) :
      ({sequence, compare, unit, age, mass, transfer, possible, error})[kind](r);
  }
  function practice(r,level) { return build(r,choose(r,levels[level])); }
  root.S1Labs[7].sections[1].practice = practice;
  if (typeof module !== 'undefined' && module.exports) module.exports = {practice, levels, build};
})(globalThis);
