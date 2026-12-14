(() => {
  'use strict';
  const {lesson, T} = S1FoundationUI;
  const host = document.createElement('section');
  host.className = 'foundation-model lab-panel lab-workspace divisibility';
  lesson.append(host);

  const tailLengths = {2: 1, 5: 1, 10: 1, 4: 2, 8: 3};
  // Each pair is coprime, so passing both tests is sufficient.
  const dualTests = {6: [2, 3], 15: [5, 3], 18: [2, 9], 30: [10, 3], 45: [5, 9]};
  const places = [['個','ones'], ['十','tens'], ['百','hundreds'], ['千','thousands'],
    ['萬','ten thousands'], ['十萬','hundred thousands']];
  const digits = Array.from({length: 10}, (_, digit) => digit);
  const makeNumber = (value, div) => ({
    digits: [...String(value)].map(Number), div, missing: -1, trial: null,
    cut: Math.max(1, String(value).length - 2), saved: null
  });
  let model = makeNumber(3216, 8);
  let evidence = false, verdict = false, selected = null, notice = null, startCut = null;
  const undo = [], redo = [];
  const button = (key, label, attrs = '') =>
    `<button type="button" data-model="${key}" ${attrs}>${label}</button>`;
  const option = (value, label, current) =>
    `<option value="${value}" ${value === current ? 'selected' : ''}>${label}</option>`;
  const visible = () => model.digits.map((d, i) => i === model.missing ? model.trial : d);
  const currentValue = () => visible().map(d => d ?? '□').join('');
  const complete = () => model.missing === -1 || model.trial !== null;

  function record(previous) {
    undo.push(previous);
    if (undo.length > 80) undo.shift();
    redo.length = 0;
  }

  function change(patch, conceal = false) {
    const next = {...model, ...patch};
    if (conceal) evidence = verdict = false;
    if (JSON.stringify(next) !== JSON.stringify(model)) record(model);
    model = next;
    selected = notice = null;
    render();
  }

  function travel(from, to) {
    if (!from.length) return;
    to.push(model);
    const previous = from.pop();
    if (model.div !== previous.div || model.missing !== previous.missing) evidence = verdict = false;
    model = previous;
    selected = notice = null;
    render();
  }

  function prompt() {
    if (model.missing !== -1) return T('這一格可以填哪些數字？怎樣知道沒有遺漏？',
      'Which digits fit? How can you find them all?');
    if (tailLengths[model.div]) {
      const k = model.digits.length - model.cut;
      return T(`只看末 ${k} 位，能確定整個數可否被 ${model.div} 整除嗎？`,
        `${k === 1 ? 'Is the last digit' : 'Are the last ' + k + ' digits'} enough to test divisibility by ${model.div}?`);
    }
    return T(`交換兩位，能否改變被 ${model.div} 整除的結果？`,
      `Can swapping two digits change divisibility by ${model.div}?`);
  }

  function tiles() {
    const length = model.digits.length;
    const split = Boolean(tailLengths[model.div]);
    const cards = visible().map((value, i) => {
      const active = selected === 'slot:' + i;
      const role = split && i >= model.cut ? 'tail' : '';
      const place = T(places[length - 1 - i][0] + '位', places[length - 1 - i][1]);
      const label = place + ' ' + (value ?? T('空格', 'blank'));
      return button('slot:' + i, value ?? '□',
        `class="place-card math ${role} ${model.missing === i ? 'masked' : ''}"
         data-object="slot:${i}" data-receiver="slot:${i}" aria-label="${label}" aria-pressed="${active}"`);
    }).join('');
    return `<div class="place-board" data-count="${length}" style="--count:${length};--cut:${model.cut}">
      ${split && length > 2 ? `<input class="boundary" type="range" data-parameter="cut" min="1" max="${length - 1}" value="${model.cut}"
         aria-label="${T('左右拖動，改變分隔位置', 'Drag to change the split')}">` : ''}
      ${split ? '<span class="cut-line" aria-hidden="true"></span>' : ''}
      <div class="places">${cards}</div>
    </div>`;
  }

  function splitExpression() {
    if (!tailLengths[model.div]) return '';
    const value = currentValue(), k = value.length - model.cut;
    return `<div class="split-expression math"><span>${value.slice(0, model.cut)} × ${10 ** k}</span>
      <span>+</span><span>${value.slice(model.cut)}</span></div>`;
  }

  function groupDots(count, filled, className) {
    return `<span class="dot-group ${className}" aria-hidden="true">${Array.from({length: count},
      (_, i) => `<i class="${i < filled ? 'occupied' : ''}"></i>`).join('')}</span>`;
  }

  function division(n, d) {
    return `${n} = ${Math.floor(n / d)} × ${d}${n % d ? ' + ' + n % d : ''}`;
  }

  function groupEvidence(value) {
    const {cut, div} = model;
    const k = value.length - cut, unit = 10 ** k, remainder = unit % div;
    const front = Number(value.slice(0, cut)) * unit;
    const tail = value.slice(cut);
    const reason = remainder
      ? T(`每 ${unit} 個餘 ${remainder} 個。前段換了，餘數可能改變。`,
          `Each ${unit} leaves ${remainder}. A new prefix can change the remainder.`)
      : T(`每 ${unit} 個都能分盡，前段取多少份都可以只看末 ${k} 位。`,
          `Each ${unit} divides evenly. For any prefix, test the final ${k === 1 ? 'digit' : k + ' digits'} alone.`);
    return `<div class="group-evidence">
      <div class="group-count math" aria-label="${division(unit, div)}">
        ${unit} = ${Math.floor(unit/div)} × ${groupDots(div, div, 'full')}
        ${remainder ? '+ ' + groupDots(div, remainder, 'part') : ''}
      </div>
      <div class="evidence-row">
        <span>${T('每一份','Each block')} <b class="math">${division(unit, div)}</b></span>
        <span>${T('整個前段','Whole prefix')} <b class="math">${division(front, div)}</b></span>
        <span>${T('末段','Last digits')} <b class="math">${division(tail, div)}</b></span>
      </div>
      <p>${reason}</p>
    </div>`;
  }

  function sumEvidence(value) {
    const pair = dualTests[model.div];
    const d = pair ? pair[1] : model.div;
    const total = [...value].reduce((sum, digit) => sum + Number(digit), 0);
    const difference = Number(value) - total;
    const sum = `<span class="math">${[...value].join(' + ')} = ${total}</span>`;
    if (!pair) {
      const multiples = [...value].slice(0,-1).map((digit, i) => `${digit} × ${10 ** (value.length-i-1) - 1}`);
      return `<div class="sum-evidence">${T('數位和','Digit sum')} ${sum}
        <div class="math">${multiples.join(' + ')} = ${difference}</div>
        <div class="math">${value} = ${difference} + ${total} = ${difference / d} × ${d} + ${total}</div>
        <p>${T(`每個位值減去 1 都是 ${d} 的倍數，換位後數位和不變。`,
          `Each place value minus 1 is a multiple of ${d}. Swapping digits preserves the sum.`)}</p>
      </div>`;
    }
    const ones = Number(value.at(-1)), unit = pair[0];
    const test = (n, divisor) => n % divisor === 0
      ? T(`可被 ${divisor} 整除`, `Divisible by ${divisor}`)
      : T(`除以 ${divisor} 餘 ${n % divisor}`, `Remainder ${n % divisor} on division by ${divisor}`);
    return `<div class="evidence-row paired">
      <span>${T('個位','Ones digit')} <b class="math">${ones}</b><strong>${test(ones, unit)}</strong></span>
      <span>${T('數位和','Digit sum')} ${sum}<strong>${test(total, d)}</strong></span>
    </div><p>${T(`要被 ${model.div} 整除，這兩項檢查必須同時通過。`,
      `For divisibility by ${model.div}, both tests must pass.`)}</p>`;
  }

  function proof() {
    const value = currentValue();
    const {div, missing} = model;
    let html = '';
    if (evidence && complete()) html += tailLengths[div] ? groupEvidence(value) : sumEvidence(value);
    if (verdict && complete()) {
      const n = Number(value);
      html += `<div class="decision"><span class="math">${division(n, div)}</span>
        <strong>${n % div ? T(`餘 ${n % div}，不可整除`, `Remainder ${n % div}, not divisible`)
          : T('餘 0，可整除', 'Remainder 0, divisible')}</strong></div>`;
    }
    if (verdict && missing !== -1) {
      const solutions = SchoolNumbers.missing(model.digits, missing, [div]);
      html += `<div class="decision">${T('所有可填數字','All possible digits')}
        <strong class="math">${solutions.join(', ') || T('無解','None')}</strong></div>`;
    }
    if (evidence && !complete()) html += `<p>${T('把一張數字卡放入空格，觀察這次試填的結果。','Fill the blank to inspect this trial.')}</p>`;
    return html;
  }

  function quickComparison() {
    const {div, digits: values} = model;
    if (!tailLengths[div]) {
      const swapped = values.slice();
      [swapped[swapped.length - 2], swapped[swapped.length - 1]] = [swapped.at(-1), swapped.at(-2)];
      if (swapped.join('') !== values.join('') && swapped[0]) return swapped;
    }
    const next = values.slice();
    const index = model.cut - 1;
    next[index] = next[index] <= 1 ? next[index] + 1 : next[index] - 1;
    return next;
  }

  function controls() {
    const {div, missing, digits: values} = model;
    const alternate = quickComparison();
    const hide = missing !== -1;
    const set = (field, label, options) =>
      `<label>${label}<select data-parameter="${field}">${options}</select></label>`;
    const allDivisors = [2, 3, 4, 5, 6, 8, 9, 10, 15, 18, 30, 45];
    return `<aside class="digit-tools">
      <div class="setup">
        <label>${T('被除數','Number')}<input class="math" type="text" inputmode="numeric" data-parameter="number" autocomplete="off"
          value="${currentValue()}" ${hide ? 'disabled' : ''}></label>
        ${set('div', T('除數','Divisor'), allDivisors.map(d => option(d, d, div)).join(''))}
      </div>
      ${set('missing', T('遮住一位','Cover a digit'), option(-1,T('全部顯示','Show all'),missing) +
        values.map((_,i) => {
          const [zh, en] = places[values.length - 1 - i];
          return option(i, T(zh + '位', en), missing);
        }).join(''))}
      ${hide ? button('clear-trial', T('收回試填','Clear trial'), model.trial === null ? 'disabled' : '') :
        button('compare', T('對照','Compare') + ' <span class="math">' + alternate.join('') + '</span>')}
      <div class="reveals">
        ${button('reveal', evidence ? T('收起推理','Hide reasoning') :
          tailLengths[div] ? T('展示分組','Show groups') : T('展示判別方法','Show the test'), `aria-pressed="${evidence}"`)}
        ${button('verdict', verdict ? T('隱藏判定','Hide result') : T('揭示判定','Reveal result'), `aria-pressed="${verdict}"`)}
      </div>
    </aside>`;
  }

  function comparison() {
    if (model.missing !== -1 || !model.saved) return '';
    const previous = model.saved.join('');
    return `<div class="comparison">
      ${T('原數','Previous')} <span class="math">${previous}</span>
      ${verdict ? '<span class="math">' + division(Number(previous), model.div) + '</span>' : ''}
      ${button('unpin',T('移除對照','Dismiss'))}
    </div>`;
  }

  function render() {
    const active = document.activeElement;
    const field = active?.dataset.parameter, key = active?.dataset.model;
    const source = digits.map(d => button('digit:' + d, d,
      `class="math" data-object="digit:${d}" aria-pressed="${selected === 'digit:' + d}"`)).join('');
    host.innerHTML = `<div class="digit-lab">
      <div class="number-stage">
        <h2>${prompt()}</h2>
        <div class="equation-board">
          ${tiles()} <span class="division-sign math">÷ ${model.div}</span>
        </div>
        ${splitExpression()}
      </div>
      ${controls()}
      <div class="number-tray">
        <div class="digit-bank">${source}</div>
        <p role="status" class="${notice ? 'wrong' : ''}">${notice ? T(...notice) :
          T('拖卡替換數字，或把兩張大卡互換。', 'Drag a digit onto a card or swap two large cards.')}</p>
      </div>
      <div class="evidence-stage">
        <div class="proof" aria-live="polite">${proof()}</div>
        ${comparison()}
      </div>
    </div>
    <div class="history">
      ${button('example',T('換例','New example'))}
      ${button('undo',T('復原','Undo'),undo.length ? '' : 'disabled')}
      ${button('redo',T('重做','Redo'),redo.length ? '' : 'disabled')}
      ${button('reset',T('重設','Reset'))}
      ${evidence || verdict ? button('conceal', T('全部收起','Hide all')) : ''}
    </div>`;
    if (field) host.querySelector(`[data-parameter="${field}"]`)?.focus({preventScroll:true});
    if (key) host.querySelector(`[data-model="${key}"]`)?.focus({preventScroll:true});
  }

  function reject(zh, en) {
    notice = [zh, en];
    selected = null;
    render();
  }

  function place(source, target) {
    const at = Number(target.split(':')[1]);
    const [type, raw] = source.split(':');
    const index = Number(raw);
    const values = model.digits.slice();
    if (type === 'slot') {
      if (at === index) return;
      if (at === model.missing || index === model.missing)
        return reject('請從下方拖數字到空格試填。','Use a digit from the tray to fill the blank.');
      [values[at], values[index]] = [values[index], values[at]];
    } else {
      if (index === 0 && at === 0) return reject('首位不可填 0。','The first digit cannot be zero.');
      if (at === model.missing) return change({trial: index});
      values[at] = index;
    }
    if (values[0] === 0) return reject('首位不可填 0。','The first digit cannot be zero.');
    change({digits: values});
  }

  AlgebraDrag.connect(host, {
    target: (from, to) => from !== to && to.startsWith('slot:'),
    drop: place
  });
  const validNumber = value => /^[1-9]\d{1,5}$/.test(value);
  // A blur commits the edited number and rebuilds the cards. Keep the pressed
  // button until its click, then act on the newly committed example.
  host.addEventListener('mousedown', event => {
    if (event.target.closest('[data-model]') && host.querySelector('[data-parameter=number]:focus')) event.preventDefault();
  });
  host.addEventListener('click', event => {
    const key = event.target.closest('button')?.dataset.model;
    if (!key) return;
    const field = host.querySelector('[data-parameter=number]:focus');
    if (field) {
      const valid = validNumber(field.value);
      field.blur();
      if (!valid || !host.querySelector(`[data-model="${key}"]:enabled`)) return;
    }
    const [action] = key.split(':');
    notice = null;
    if (action === 'undo') return travel(undo, redo);
    if (action === 'redo') return travel(redo, undo);
    if (action === 'reset') {
      undo.length = redo.length = 0;
      model = makeNumber(3216, 8);
      evidence = verdict = false;
    }
    if (action === 'example') {
      const n = Math.floor(1000 + Math.random() * 9000);
      return change(makeNumber(n === Number(currentValue()) ? n + (n === 9999 ? -1 : 1) : n, model.div), true);
    }
    if (action === 'compare') return change({digits: quickComparison(), saved: model.digits});
    if (action === 'unpin') return change({saved: null});
    if (action === 'clear-trial') return change({trial: null});
    if (action === 'slot' || action === 'digit') {
      if (selected && selected !== key) {
        if (action === 'slot') return place(selected, key);
        if (selected.startsWith('slot:')) return place(key, selected);
      }
      selected = selected === key ? null : key;
    } else selected = null;
    if (action === 'reveal') evidence = !evidence;
    if (action === 'verdict') verdict = !verdict;
    if (action === 'conceal') evidence = verdict = false;
    render();
  });

  function updateCut(control) {
    if (startCut === null) startCut = model;
    model = {...model, cut: Number(control.value)};
    const board = host.querySelector('.place-board');
    board.style.setProperty('--cut', model.cut);
    board.querySelectorAll('.place-card').forEach((card, i) => card.classList.toggle('tail', i >= model.cut));
    host.querySelector('h2').textContent = prompt();
    host.querySelector('.split-expression').outerHTML = splitExpression();
    host.querySelector('.proof').innerHTML = proof();
    const alternate = host.querySelector('[data-model=compare] .math');
    if (alternate) alternate.textContent = quickComparison().join('');
  }

  host.addEventListener('input', event => {
    if (event.target.dataset.parameter === 'cut') updateCut(event.target);
  });
  // Both the handle and the actual gap belong to the same split. A drag
  // previews the current cut in place and records one change on release.
  let splitPointer = null;
  function moveSplit(event) {
    const control = host.querySelector('.boundary');
    const box = control.parentElement.getBoundingClientRect();
    control.value = Math.round((event.clientX - box.left) * model.digits.length / box.width);
    updateCut(control);
  }
  function finishSplit(cancel) {
    if (cancel) model = startCut ?? model;
    else if (startCut && startCut.cut !== model.cut) record(startCut);
    startCut = null;
    splitPointer = null;
    render();
  }
  host.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0 || !event.target.matches('.boundary,.places')) return;
    const control = host.querySelector('.boundary');
    if (!control) return;
    event.preventDefault();
    splitPointer = event.pointerId;
    control.focus({preventScroll:true});
    control.setPointerCapture(splitPointer);
    moveSplit(event);
  });
  host.addEventListener('pointermove', event => {
    if (splitPointer === event.pointerId) moveSplit(event);
  });
  host.addEventListener('pointerup', event => {
    if (splitPointer === event.pointerId) finishSplit(false);
  });
  host.addEventListener('pointercancel', event => {
    if (splitPointer === event.pointerId) finishSplit(true);
  });
  host.addEventListener('change', event => {
    const field = event.target.dataset.parameter, value = event.target.value;
    if (field === 'cut') finishSplit(false);
    if (field === 'div') change({div: Number(value), saved: null}, true);
    if (field === 'missing') change({missing: Number(value), trial: null, saved: null}, true);
    if (field === 'number') {
      if (!validNumber(value)) return reject('請輸入 2 至 6 位整數，首位不可為 0。','Enter 2–6 digits without a leading zero.');
      change(makeNumber(value, model.div), true);
    }
  });

  host.addEventListener('keydown', event => {
    if (event.target.dataset.parameter === 'number' && event.key === 'Enter') event.target.blur();
    const slot = event.target.dataset.model;
    if (slot?.startsWith('slot:') && /^\d$/.test(event.key)) place('digit:' + event.key, slot);
  });
  document.addEventListener('foundation-language', render);
  render();
})();
