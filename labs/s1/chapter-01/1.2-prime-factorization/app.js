(() => {
  const { T, lesson } = S1FoundationUI;
  const { factors } = SchoolNumbers;
  const { power } = MathRenderer;
  const host = document.createElement('section');
  host.className = 'foundation-model lab-panel lab-workspace factor-studio';
  lesson.append(host);

  const initialTree = (n = 36) => ({
    root: { value: n }, active: 0, width: Math.min(n, 5), saved: null
  });
  const initialPower = () => ({ base: 3, count: 3 });
  const book = init => ({ init, current: init(), undo: [], redo: [] });
  const trees = book(initialTree);
  const powers = book(initialPower);
  let work = trees;
  let showFactors = false, showResult = false, compare = false;
  let powerStage = 0, notice = null, drag = null;

  const leaves = node => node.children ? node.children.flatMap(leaves) : [node];
  const prime = value => factors(value).length === 2;
  const done = root => leaves(root).every(node => prime(node.value));
  const activeValue = () => leaves(trees.current.root)[trees.current.active].value;
  const validPair = (value, width) => width > 1 && width < value && value % width === 0;
  const button = (key, label, attributes = '') =>
    `<button type="button" data-model="${key}" ${attributes}>${label}</button>`;
  const toggle = (key, label, on, attrs = '') =>
    button(key, label, `aria-pressed="${on}" ${attrs}`);

  function update(change) {
    work.undo.push(structuredClone(work.current));
    if (work.undo.length > 100) work.undo.shift();
    work.redo.length = 0;
    change(work.current);
    notice = null;
    render();
  }

  function hideEvidence() {
    showFactors = showResult = compare = false;
  }

  function restore(from, to) {
    if (!from.length) return;
    to.push(work.current);
    const previous = from.pop();
    if (work === trees && previous.root.value !== work.current.root.value) hideEvidence();
    work.current = previous;
    if (!trees.current.saved) compare = false;
    render();
  }

  function select(index) {
    const leaf = leaves(trees.current.root)[index];
    if (!leaf) return;
    compare = false;
    if (index === trees.current.active) return render();
    trees.current.active = index;
    trees.current.width = Math.min(5, leaf.value);
    render();
  }

  function split(width, index = trees.current.active) {
    const leaf = leaves(trees.current.root)[index];
    if (!leaf) return;
    const value = leaf.value;
    if (!validPair(value, width)) {
      const rest = value % width;
      notice = rest
        ? [`還剩 ${rest} 粒，試試改變每行的粒數。`, `${rest} left over. Try another row width.`]
        : ['有一個因數是 1，另一個仍是原數。兩個因數都要大於 1。', 'One factor is 1, so the other is unchanged. Both factors must exceed 1.'];
      render();
      return;
    }
    update(state => {
      leaf.children = [{ value: width }, { value: value / width }];
      const ends = leaves(state.root);
      const next = ends.findIndex(node => !prime(node.value));
      state.active = next < 0 ? index : next;
      state.width = Math.min(5, ends[state.active].value);
    });
  }

  // Position each leaf in its own column. A parent sits halfway between its two children.
  function tree(root, saved = false) {
    let count = 0, depth = 0;
    const nodes = [], edges = [];
    function layout(node, level) {
      depth = Math.max(depth, level);
      const current = { value: node.value, level };
      if (node.children) {
        const [a, b] = node.children.map(child => layout(child, level + 1));
        current.column = (a.column + b.column) / 2;
        edges.push([current, a], [current, b]);
      } else {
        current.index = count++;
        current.column = current.index + 0.5;
      }
      nodes.push(current);
      return current;
    }
    layout(root, 0);
    const x = node => node.column / count * 100;
    const y = node => 27 + node.level * 72;
    const links = edges.map(([parent, child]) =>
      `<line x1="${x(parent)}%" y1="${y(parent)}" x2="${x(child)}%" y2="${y(child)}"/>`).join('');
    const labels = nodes.map(node => {
      const style = `style="left:${x(node)}%;top:${y(node)}px"`;
      const text = `<span>${node.value}</span>`;
      const marked = node.index !== undefined && (showFactors || compare) && prime(node.value);
      const attrs = `${style} class="branch math${marked ? ' is-prime' : ''}"`;
      if (saved || node.index === undefined) return `<span ${attrs}>${text}</span>`;
      const label = T(`第 ${node.index + 1} 個末端，${node.value}`, `Leaf ${node.index + 1}, ${node.value}`);
      return toggle('leaf:' + node.index, text, trees.current.active === node.index,
        `${attrs} data-receiver="leaf:${node.index}" aria-label="${label}"`);
    }).join('');
    return `<div class="tree-scroll"><div class="factor-tree" style="min-width:${count * 51}px;height:${depth * 72 + 54}px">
      <svg aria-hidden="true" width="100%" height="100%">${links}</svg>${labels}</div></div>`;
  }

  function counts(root) {
    const groups = new Map();
    for (const { value } of leaves(root)) {
      if (prime(value)) groups.set(value, (groups.get(value) || 0) + 1);
    }
    return [...groups].sort(([a], [b]) => a - b);
  }

  function result(root) {
    const remaining = leaves(root).filter(node => !prime(node.value));
    if (root.value === 1) return T('1 沒有質因數。', '1 has no prime factors.');
    if (remaining.length) return T('仍可再拆的末端', 'Leaves still to split') +
      '　' + remaining.map(node => node.value).join(', ');
    const product = counts(root).map(([p, count]) => count === 1 ? p : power(p, count)).join(' × ');
    return `<span class="math">${root.value} = ${product}</span>`;
  }

  function comparison({ saved, root }) {
    const current = new Map(counts(root));
    const matches = counts(saved).map(([p, copies]) => {
      const found = current.get(p) || 0;
      return `<tr><th class="math">${p}</th><td>${copies}</td><td>${found}</td></tr>`;
    }).join('');
    const description = done(root)
      ? T('每個質因數的個數都相同。', 'Each prime occurs equally often in both trees.')
      : T('只計已拆出的質數。', 'Only prime leaves count so far.');
    return `<div class="pairing" data-prime-comparison><table><thead><tr>
      <th>${T('質因數', 'Prime')}</th><th>${T('已保留', 'Saved')}</th><th>${T('目前', 'Current')}</th>
      </tr></thead><tbody>${matches}</tbody></table><p>${description}</p></div>`;
  }

  function spacing(n, width) {
    const lines = Math.ceil(n / width);
    return `--cols:${width};--rows:${lines};--size:min(41px,calc((100cqw - 88px) / ${width}),${93 / lines}cqh)`;
  }

  function dotBoard() {
    const n = activeValue(), w = trees.current.width;
    const rows = Math.floor(n / w), remainder = n % w;
    const complete = n - remainder;
    const dots = Array.from({ length: n }, (_, i) =>
      `<i class="bead${i >= complete ? ' rem' : ''}"></i>`).join('');
    const rest = remainder ? `<strong>+ ${remainder}</strong>` : '';
    const label = T('每行粒數', 'Dots per row');
    const description = T(`${rows} 整行，餘 ${remainder} 粒`, `${rows} full row${rows === 1 ? '' : 's'}, ${remainder} left over`);
    return `<div class="dot-board"><div class="bead-grid" style="${spacing(n, w)}">
        ${dots}
        <button type="button" role="slider" data-grip aria-label="${label}" aria-valuemin="1" aria-valuemax="${n}" aria-valuenow="${w}"
          aria-valuetext="${w} · ${description}" ${n === 1 ? 'disabled' : ''}>
          <svg aria-hidden="true" viewBox="0 0 24 24"><path d="M9 6l-6 6 6 6m6-12 6 6-6 6"/></svg>
        </button>
      </div>
      </div>
      <div class="dot-evidence" aria-live="polite">
        <span class="math">${n} = ${w} × ${rows} ${rest}</span>
        <span class="row-readout">${description}</span>
      </div>`;
  }

  function numberField(key, label, value, min, max) {
    return `<label class="factor-number">${label}<input id="${key}" type="number" inputmode="numeric"
      data-parameter="${key}" value="${value}" min="${min}" max="${max}" step="1"></label>`;
  }

  function evidence(value, list) {
    if (!showFactors) return '';
    const type = value === 1 ? T('既非質數，亦非合成數', 'Neither prime nor composite') :
      list.length === 2 ? T('質數', 'Prime') : T('合成數', 'Composite');
    const pairs = list.filter(f => f > 1 && f * f <= value).map(f =>
      button('split:' + f, f + ' × ' + value / f, `class="math pair" data-object="split:${f}"`)).join('');
    return `<div id="factors"><p>${T(value + ' 的因數', 'Factors of ' + value)}　${list.join(', ')} <br>
      ${T(`${list.length} 個正因數`, `${list.length} positive factor${list.length === 1 ? '' : 's'}`)} · <b>${type}</b></p>
      ${pairs ? `<div class="factor-actions">${pairs}</div>` : ''}</div>`;
  }

  function factorView() {
    const state = trees.current;
    const { root, width, saved } = state;
    const n = activeValue();
    const ends = leaves(root);
    const list = factors(n);
    const valid = validPair(n, width);
    const question = saved ? T('改用另一種拆法，哪些數會再次出現？', 'Which numbers reappear with a different split?') :
      T('每行放幾粒才沒有剩餘？每種排法都能分拆嗎？', 'Which rows fit exactly? Can every fit split the number?');
    const comparing = saved && compare;
    const reference = saved ? `<div class="saved-tree"><h3>${T('保留的分解樹', 'Saved tree')}</h3>
      ${tree(saved, true)}${comparing ? comparison(state) : ''}</div>` : '';
    return `<div class="factor-prompt"><h2>${question}</h2>
      ${numberField('number', T('原數', 'Start number'), root.value, 1, 100)}</div>
      <div class="factor-columns${comparing ? ' comparing' : ''}">
        ${comparing ? reference : `<div class="array-space">
          <div class="array-top"><span>${T('拖動把手重新排點', 'Drag the handle to regroup')}</span>
            <div class="factor-actions">
            ${button('narrow', '−', `aria-label="${T('每行減一粒', 'One fewer per row')}" ${width <= 1 ? 'disabled' : ''}`)}
            ${numberField('width', T('每行', 'Per row'), width, 1, n)}
            ${button('widen', '+', `aria-label="${T('每行加一粒', 'One more per row')}" ${width >= n ? 'disabled' : ''}`)}
            </div>
          </div>
          ${dotBoard()}
          <div class="factor-actions array-bottom">
            ${button('apply', valid ? T('拆成 ', 'Split into ') + `<span class="math">${width} × ${n / width}</span>` : T('嘗試分拆', 'Try this split'),
              `class="primary" ${valid ? 'data-object="apply"' : ''}`)}
            ${button('array', T('下一個整齊排列', 'Next exact fit'))}
          </div>
          <div class="factor-notice" role="status">${notice ? T(...notice) : ''}</div>
        </div>`}
        <div class="factor-side">
          <div class="factor-tree-head"><h3>${comparing ? T('目前的分解樹', 'Current tree') : T('分解樹', 'Factor tree')}</h3>
          ${toggle('reveal', T('因數與分類', 'Factors and type'), showFactors, 'id="factor-reveal"')}</div>
          <div id="tree">${tree(root)}</div>
          ${ends.length > 1 ? `<div class="leaf-product math">${root.value} = ${ends.map(node => node.value).join(' × ')}</div>` : ''}
          <p class="factor-help">${ends.length > 1 ? T('點選末端，重新排列它的點。', 'Choose a leaf to rearrange its dots.') :
            T('排成長方形後，把因數對拖到原數上。', 'Once the rows fit, drag a factor pair to the start number.')}</p>
          ${evidence(n, list)}
          <div class="factor-actions">
            ${toggle('result', T('質因數分解', 'Prime factorization'), showResult)}
            ${saved ? toggle('compare-trees', compare ? T('返回排點', 'Back to array') : T('配對質因數', 'Match primes'), compare) :
              done(root) && root.children ? button('pin-tree', T('保留並再拆', 'Save and restart')) : ''}
          </div>
          ${showResult ? `<div id="result" class="factor-result">${result(root)}</div>` : ''}
        </div>
        ${comparing ? '' : reference}
      </div>`;
  }

  function powerView() {
    const {base, count} = powers.current;
    function row(multiply) {
      const sign = multiply ? '×' : '+';
      const product = Array.from({ length: count }, () => `<b>${base}</b>`).join(` <span>${sign}</span> `);
      const notation = multiply ? power(base, count) : `${count} × ${base}`;
      const total = multiply ? base ** count : base * count;
      return `<div class="power-line">
        <span>${multiply ? T('連乘', 'Product') : T('連加', 'Sum')}</span>
        <div class="power-terms math">${product}</div>
        ${powerStage ? `<div class="math power-form">= ${notation}${powerStage === 2 ? ' = ' + total : ''}</div>` : ''}
      </div>`;
    }
    return `<div class="factor-prompt"><h2>${T('多放一個相同的數，和與積會怎樣變？', 'What happens to the sum and product when we add one more copy?')}</h2>
        ${numberField('base', T('底數', 'Base'), base, 2, 9)}</div>
      <div class="power-board" id="power">
        <div class="factor-actions">
          ${button('less', '−', `aria-label="${T('移走一個', 'Remove one')}" ${count === 1 ? 'disabled' : ''}`)}
          ${numberField('exponent', T('個數', 'Copies'), count, 1, 6)}
          ${button('more', '+', `aria-label="${T('加多一個', 'Add one')}" ${count === 6 ? 'disabled' : ''}`)}
        </div>
        ${row(false)}${row(true)}
        ${powerStage ? `<p>${T(`底數是 ${base}，指數 ${count} 表示有 ${count} 個相同因數。`, `Base ${base}, index ${count}. The product has ${count} identical factors.`)}</p>` : ''}
        <div class="factor-actions">${button('power-reveal', [T('揭示冪的寫法', 'Show powers'), T('揭示數值', 'Show values'), T('隱藏結果', 'Hide results')][powerStage], 'id="power-reveal" class="primary"')}
          ${powerStage === 1 ? button('conceal', T('收起', 'Hide')) : ''}</div>
      </div>`;
  }

  function render() {
    const focus = host.contains(document.activeElement) ? document.activeElement : null;
    const selector = focus?.dataset.model ? `[data-model="${focus.dataset.model}"]` :
      focus?.matches('[data-grip]') ? '[data-grip]' : focus?.id ? '#' + focus.id : '';
    host.innerHTML = `<div class="factor-top">
      <div class="factor-actions">
        ${toggle('factors', T('排列與分拆', 'Arrays and trees'), work === trees)}
        ${toggle('powers', T('連加與連乘', 'Sums and powers'), work === powers)}
      </div>
      <div class="factor-actions">
        ${button('example', T('換例', 'New example'))}
        ${button('undo', T('復原', 'Undo'), work.undo.length ? '' : 'disabled')}
        ${button('redo', T('重做', 'Redo'), work.redo.length ? '' : 'disabled')}
        ${button('reset', T('重設', 'Reset'))}
      </div></div>
      ${work === trees ? factorView() : powerView()}
      ${work === powers || compare ? `<div class="factor-notice" role="status">${notice ? T(...notice) : ''}</div>` : ''}`;
    if (selector) host.querySelector(selector)?.focus({ preventScroll: true });
  }

  function setField(key, value) {
    if (key === 'number' && value !== trees.current.root.value) {
      hideEvidence();
      update(s => Object.assign(s, initialTree(value)));
    } else if (key !== 'number') {
      const name = key === 'exponent' ? 'count' : key;
      if (work.current[name] !== value) update(s => { s[name] = value; });
    }
  }

  host.addEventListener('change', e => {
    const input = e.target.closest('[data-parameter]');
    if (!input) return;
    if (!input.value || !input.validity.valid) {
      notice = [`請輸入 ${input.min} 至 ${input.max} 的整數。`, `Enter an integer from ${input.min} to ${input.max}.`];
      render();
      return;
    }
    setField(input.dataset.parameter, input.valueAsNumber);
  });

  AlgebraDrag.connect(host, {
    target: (from, to) => to === 'leaf:' + trees.current.active && (from === 'apply' || from.startsWith('split:')),
    drop: (from, to) => {
      if (to !== 'leaf:' + trees.current.active) return;
      split(from === 'apply' ? trees.current.width : Number(from.split(':')[1]));
    }
  });

  // Committing a number redraws the controls. Keep the intended button alive
  // through mouseup, then validate it against the newly committed model.
  host.addEventListener('mousedown', e => {
    if (e.target.closest('[data-model]') && host.querySelector('[data-parameter]:focus')) e.preventDefault();
  });
  host.addEventListener('click', e => {
    const key = e.target.closest('[data-model]')?.dataset.model;
    if (!key || drag) return;
    const field = host.querySelector('[data-parameter]:focus');
    if (field) {
      const valid = field.value && field.validity.valid;
      field.blur();
      if (!valid || !host.querySelector(`[data-model="${key}"]:enabled`)) return;
    }
    const { root, width } = trees.current;
    notice = null;
    const [action, value] = key.split(':');
    switch (action) {
      case 'factors': work = trees; break;
      case 'powers': work = powers; break;
      case 'undo': return restore(work.undo, work.redo);
      case 'redo': return restore(work.redo, work.undo);
      case 'reset':
        work.current = work.init();
        work.undo = []; work.redo = [];
        if (work === trees) hideEvidence();
        else powerStage = 0;
        break;
      case 'example':
        if (work === trees) {
          const values = [36, 35, 37, 48, 60, 13, 1, 100];
          hideEvidence();
          return update(s => Object.assign(s, initialTree(values[(values.indexOf(root.value) + 1) % values.length])));
        }
        powerStage = 0;
        return update(s => {
          s.base = s.base === 9 ? 2 : s.base + 1;
          s.count = s.count === 6 ? 1 : s.count + 1;
        });
      case 'narrow': return setField('width', width - 1);
      case 'widen': return setField('width', width + 1);
      case 'array': return setField('width', factors(activeValue()).find(f => f > width) || 1);
      case 'leaf': return select(Number(value));
      case 'split': return split(Number(value));
      case 'apply': return split(width);
      case 'pin-tree':
        hideEvidence();
        return update(s => {
          const saved = s.root;
          Object.assign(s, initialTree(saved.value), { saved });
        });
      case 'compare-trees': compare = !compare; break;
      case 'reveal': showFactors = !showFactors; break;
      case 'result': showResult = !showResult; break;
      case 'less': return setField('exponent', powers.current.count - 1);
      case 'more': return setField('exponent', powers.current.count + 1);
      case 'power-reveal': powerStage = (powerStage + 1) % 3; break;
      case 'conceal': powerStage = 0; break;
    }
    render();
  });

  host.addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target.matches('[data-parameter]')) {
      e.preventDefault();
      e.target.blur();
    }
    if (!e.target.matches('[data-grip]')) return;
    const { width } = trees.current;
    const next = { ArrowLeft: width - 1, ArrowRight: width + 1, ArrowDown: width - 1,
      ArrowUp: width + 1, Home: 1, End: activeValue() }[e.key];
    if (next !== undefined) {
      e.preventDefault();
      setField('width', Math.min(activeValue(), Math.max(1, next)));
    }
  });

  host.addEventListener('pointerdown', e => {
    if (!e.target.closest('[data-grip]') || drag || !e.isPrimary || e.button !== 0) return;
    e.preventDefault();
    host.setPointerCapture(e.pointerId);
    drag = { id: e.pointerId, left: e.clientX, width: trees.current.width };
  });
  host.addEventListener('pointermove', e => {
    if (e.pointerId !== drag?.id) return;
    const width = Math.max(1, Math.min(activeValue(), drag.width + Math.round((e.clientX - drag.left) / 18)));
    if (width === trees.current.width) return;
    trees.current.width = width;
    notice = null;
    render();
  });
  function finishDrag(e) {
    if (e.pointerId !== drag?.id) return;
    const width = trees.current.width;
    trees.current.width = drag.width;
    drag = null;
    if (e.type === 'pointerup') setField('width', width);
    render();
  }
  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture']) host.addEventListener(event, finishDrag);
  document.addEventListener('foundation-language', render);
  render();
})();
