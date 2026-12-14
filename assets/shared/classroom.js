// Projection is a view of the existing lesson. No actions, answers or handwriting
// from this file are written to the lesson's model, history or local storage.
(() => {
  'use strict';

  const present = () => document.querySelector('.lab-header [data-board="present"]');
  const practice = [
    '[data-foundation="practice"]', '[data-do="tab5"]', '[data-action="tab5"]',
    '[data-action="tab:5"]', '[data-action="mode:practice"]', '[data-module="challenge"]'
  ].join(',');
  const stages = [
    '#lab-model', '#foundation-lessons .foundation-model', '.work.lab-panel > svg',
    '#views', '.panel.active .visual', '#inequality-workspace .module.active .stage-card',
    '.lab-body .lab-workspace'
  ];

  function currentStage() {
    if (document.querySelector(':is(' + practice + ')[aria-pressed=true], #challengeModule.active')) return null;
    for (const selector of stages) {
      const el = document.querySelector(selector);
      if (el && !el.closest('[hidden], #practice, .lab-practice, #foundation-practice') &&
          el.getClientRects().length && el.getBoundingClientRect().height) return el;
    }
    return null;
  }

  // Read stable scene IDs only. New DOM, new numbers or a new language are
  // deliberately not a change of activity.
  function activity() {
    const switches = '.module-tabs button, [data-module], [data-model="powers"], [data-model="factors"]';
    return Array.from(document.querySelectorAll(':is(' + switches + ')[aria-pressed=true], [data-classroom-activity]'),
      b => JSON.stringify(b.dataset)).join('|');
  }

  const icons = {
    pointer: 'M5 3 19 13 12 14 8 20zM12 14l4 7',
    pen: 'M4 16 16 4q2-2 4 0t0 4L8 20l-5 1zM14 6l4 4',
    undo: 'M9 4 3 10l6 6M4 10h10a6 6 0 0 1 0 12',
    clear: 'M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15M10 11v5M14 11v5',
    freeze: 'M3 4h18v16H3zM12 4v16M6 9h3M6 12h3M15 9h3M15 12h3',
    replace: 'M4 10a8 8 0 0 1 14-4l2 3m0-6v6h-6M20 14a8 8 0 0 1-14 4l-2-3m0 6v-6h6',
    remove: 'M5 5l14 14M5 19 19 5'
  };
  function button(action, text, showLabel = false) {
    return '<button type="button" data-board="' + action + '" aria-label="' + text + '" title="' + text + '">' +
      '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="' + icons[action] + '"/></svg>' +
      (showLabel ? '<span>' + text + '</span>' : '') + '</button>';
  }

  const tools = document.createElement('div');
  tools.className = 'board-tools';
  tools.setAttribute('role', 'group');
  const reference = document.createElement('aside');
  reference.className = 'board-reference';
  const topBar = document.createElement('div');
  topBar.className = 'board-toolbar';
  const copy = document.createElement('div');
  copy.className = 'board-copy';
  copy.inert = true;
  copy.setAttribute('aria-hidden', 'true');
  const shadow = copy.attachShadow({mode: 'open'});
  reference.append(topBar, copy);

  let projecting = false, language, model, scene, pinned, comparing = false;
  const label = (zh, en) => LabShell.text(language, zh, en);
  const control = name => tools.querySelector('[data-board="' + name + '"]');
  function renderTools() {
    tools.setAttribute('aria-label', label('投影工具', 'Presentation tools'));
    tools.innerHTML = button('pointer', label('操作', 'Pointer'), true) +
      button('pen', label('圈畫', 'Pen'), true) +
      button('undo', label('復原一筆', 'Undo stroke')) +
      button('clear', label('清除筆跡', 'Clear ink')) +
      button('freeze', label('保留對照', 'Pin view'), true);
    topBar.innerHTML = '<strong>' + label('原來', 'Before') + '</strong>' +
      button('replace', label('替換對照', 'Replace'), true) +
      button('remove', label('移除對照', 'Remove'));
    updatePen();
  }

  // Use a separate, inert shadow tree. In particular, duplicated SVG IDs (e.g.
  // markers, patterns, clips) must never resolve to the changing live picture.
  function snapshot(source) {
    // Reflow only the panel around a picture. Scaling the entire desktop
    // including its controls to 40% would make the evidence unreadable.
    const width = Math.min(620, source.getBoundingClientRect().width);
    const frame = document.createElement('div');
    frame.style.cssText = 'display:flow-root;transform-origin:0 0;width:' + width + 'px';
    const clone = source.cloneNode(true);
    const targets = [clone, ...clone.querySelectorAll('*')];
    const scrolled = [];
    [source, ...source.querySelectorAll('*')].forEach((node, i) => {
      const target = targets[i];
      if (node.matches('script, iframe, [hidden], .lab-practice, #practice, #foundation-practice')) {
        target.remove();
        return;
      }
      if (node instanceof HTMLElement && getComputedStyle(node).display === 'none') {
        target.style.setProperty('display', 'none', 'important');
      }
      for (const attr of node.getAttributeNames()) if (/^on/i.test(attr)) target.removeAttribute(attr);
      if (node.matches('input, textarea')) {
        target.value = node.value;
        target.checked = node.checked;
      }
      if (node.matches('select')) target.selectedIndex = node.selectedIndex;
      if (node.matches('canvas') && node.width && node.height) target.getContext('2d').drawImage(node, 0, 0);
      if (node.scrollLeft || node.scrollTop) scrolled.push([target, node.scrollLeft, node.scrollTop]);
    });
    // Keep the stylesheet context but leave all surrounding lesson content out.
    let context = clone;
    for (let p = source.parentElement; p && p !== document.documentElement; p = p.parentElement) {
      const ancestor = p.cloneNode(false);
      ancestor.style.cssText = 'display:contents!important';
      ancestor.append(context);
      context = ancestor;
    }
    frame.append(context);
    const styles = Array.from(document.head.querySelectorAll('link[rel=stylesheet], style'), sheet => sheet.cloneNode(true));
    const fixed = document.createElement('style');
    fixed.textContent = `
      * { animation:none!important; transition:none!important; pointer-events:none!important }
      #lab-model .upper-model-grid, .factor-columns, .digit-lab, .columns {
        grid-template-columns:minmax(0,1fr)!important;
      }
      .divisibility :is(.history,.digit-tools,.number-tray),
      .factor-studio :is(.factor-top,.array-top,.array-bottom,[data-grip],.factor-help,.factor-side>.factor-actions),
      .module-tabs { display:none!important }
      .digit-lab :is(.evidence-stage,.number-stage) { grid-area:auto!important }
      .views > svg:only-child { grid-column:1/-1 }
    `;
    clone.style.cssText += ';margin:0!important;box-sizing:border-box!important;max-width:none!important;' +
      'width:100%!important';
    if (pinned) resize.unobserve(pinned.frame);
    shadow.replaceChildren(...styles, fixed, frame);
    resize.observe(frame);
    return {frame, scrolled};
  }

  function fitCopy() {
    if (!comparing || !copy.clientWidth) return;
    const scale = copy.clientWidth / Math.max(pinned.frame.scrollWidth, 1);
    pinned.frame.style.transform = 'scale(' + scale + ')';
    copy.style.height = Math.ceil(pinned.frame.scrollHeight * scale) + 'px';
    for (const [node, x, y] of pinned.scrolled) { node.scrollLeft = x; node.scrollTop = y; }
  }

  function unpin() {
    if (pinned) resize.unobserve(pinned.frame);
    pinned = null;
    comparing = false;
    reference.remove();
    shadow.replaceChildren();
    document.body.classList.remove('board-compare');
  }

  function compare(header) {
    const title = document.querySelector('.lab-title');
    document.body.classList.toggle('board-compare', comparing);
    const freeze = control('freeze');
    const name = comparing ? label('收起對照', 'Hide view') :
      pinned ? label('重開對照', 'Show view') : label('保留對照', 'Pin view');
    if (freeze.title !== name) {
      freeze.title = name;
      freeze.setAttribute('aria-label', name);
      freeze.querySelector('span').textContent = name;
    }
    freeze.setAttribute('aria-pressed', String(comparing));
    if (!comparing) return reference.remove();
    if (!reference.isConnected) title.before(reference);
    title.dataset.now = label('現在', 'Now');
    reference.style.setProperty('--board-head', header.offsetHeight + 'px');
    fitCopy();
  }

  // The pen lives outside the lesson's event delegation and re-render roots.
  const svgNS = 'http://www.w3.org/2000/svg';
  const ink = document.createElementNS(svgNS, 'svg');
  ink.classList.add('board-ink');
  ink.setAttribute('aria-hidden', 'true');
  let drawing = false, stroke, bounds;
  function updatePen() {
    ink.classList.toggle('drawing', drawing);
    control('pointer').setAttribute('aria-pressed', String(!drawing));
    control('pen').setAttribute('aria-pressed', String(drawing));
    control('undo').disabled = control('clear').disabled = !ink.childElementCount;
  }
  function clearInk() {
    stroke = null;
    if (ink.childElementCount) { ink.replaceChildren(); updatePen(); }
  }
  function placeInk() {
    if (!projecting || !model) return;
    const r = model.getBoundingClientRect();
    const next = [r.left + scrollX, r.top + scrollY, r.width, r.height];
    if (bounds && bounds.every((n, i) => Math.abs(n - next[i]) < .5)) return;
    clearInk();
    bounds = next;
    ['left','top','width','height'].forEach((key, i) => ink.style[key] = bounds[i] + 'px');
  }

  function addPoint(e) {
    const r = ink.getBoundingClientRect();
    const samples = e.getCoalescedEvents?.();
    for (const p of samples?.length ? samples : [e]) {
      stroke.d += (stroke.d ? ' L' : 'M') + (p.clientX - r.left).toFixed(1) + ' ' + (p.clientY - r.top).toFixed(1);
    }
    stroke.path.setAttribute('d', stroke.d + 'l.01 0');
  }
  ink.addEventListener('pointerdown', e => {
    if (!drawing || stroke || !e.isPrimary || e.button !== 0) return;
    e.preventDefault();
    ink.setPointerCapture(e.pointerId);
    stroke = {id: e.pointerId, path: document.createElementNS(svgNS, 'path'), d: ''};
    ink.append(stroke.path);
    addPoint(e);
    updatePen();
  });
  ink.addEventListener('pointermove', e => {
    if (e.pointerId === stroke?.id) addPoint(e);
  });
  ink.addEventListener('pointerup', e => { if (e.pointerId === stroke?.id) stroke = null; });
  ink.addEventListener('lostpointercapture', e => {
    if (e.pointerId !== stroke?.id) return;
    stroke.path.remove();
    stroke = null;
    updatePen();
  });

  const resize = new ResizeObserver(() => {
    if (comparing) reference.style.setProperty('--board-head', tools.parentElement?.offsetHeight + 'px');
    placeInk();
    fitCopy();
  });
  const changes = new MutationObserver(records => {
    if (records.some(r => !tools.contains(r.target) && !ink.contains(r.target) &&
       !reference.contains(r.target) && r.target !== present())) schedule();
    if (ink.childElementCount && records.some(r => model?.contains(r.target))) clearInk();
  });
  function leave() {
    projecting = drawing = false;
    clearInk();
    unpin();
    changes.disconnect();
    resize.disconnect();
    tools.remove();
    ink.remove();
    model = scene = bounds = null;
    document.body.classList.remove('board-presenting');
    const entry = present();
    if (entry) {
      entry.setAttribute('aria-pressed', 'false');
      entry.textContent = label('教師展示', 'Present');
    }
  }

  function sync() {
    const entry = present();
    const oldLanguage = language;
    language = LabShell.read();
    if (!entry || (entry.dataset.labAction === 'teacher' && !entry.closest('[data-lab-presenting]'))) return leave();
    const next = currentStage();
    if (!next) return leave();
    const nextScene = activity();
    if (nextScene !== scene) {
      unpin();
      drawing = false;
      scene = nextScene;
      clearInk();
    }
    if (next !== model) {
      clearInk();
      if (model) resize.unobserve(model);
      model = next;
      resize.observe(model);
    }
    const header = entry.closest('.lab-header');
    if (language !== oldLanguage || !tools.isConnected) renderTools();
    if (tools.parentNode !== header) header.prepend(tools);
    resize.observe(header);
    if (entry.getAttribute('aria-pressed') !== 'true') entry.setAttribute('aria-pressed', 'true');
    const exit = label('退出展示', 'Exit');
    if (entry.textContent !== exit) entry.textContent = exit;
    compare(header);
    updatePen();
    placeInk();
  }
  let pending = false;
  function schedule() {
    if (!projecting || pending) return;
    pending = true;
    requestAnimationFrame(() => { pending = false; if (projecting) sync(); });
  }

  function enter() {
    projecting = true;
    document.body.classList.add('board-presenting');
    document.body.append(ink);
    sync();
    if (!projecting) return;
    resize.observe(copy);
    changes.observe(document.body, {subtree: true, childList: true, characterData: true, attributes: true,
      attributeFilter: ['aria-pressed', 'hidden', 'class', 'open', 'transform', 'd', 'points', 'viewBox']});
  }
  document.addEventListener('click', e => {
    const button = e.target.closest('button[data-board]');
    if (!button) return;
    if (button.dataset.board === 'present') {
      if (projecting) leave();
      else enter();
      return;
    }
    if (!projecting) return;
    switch (button.dataset.board) {
      case 'pointer': drawing = false; break;
      case 'pen': drawing = true; break;
      case 'undo': ink.lastElementChild?.remove(); break;
      case 'clear': clearInk(); break;
      case 'freeze':
        if (!pinned) pinned = snapshot(model);
        comparing = !comparing;
        break;
      case 'replace': pinned = snapshot(model); reference.scrollTop = 0; break;
      case 'remove': unpin(); control('freeze').focus({preventScroll: true}); break;
    }
    sync();
  });
  document.addEventListener('keydown', e => {
    if (!projecting || e.key !== 'Escape' || e.defaultPrevented) return;
    if (drawing) { drawing = false; updatePen(); }
    else present()?.click();
  });
  document.addEventListener('input', e => { if (model?.contains(e.target)) clearInk(); }, true);
  document.addEventListener('scroll', e => {
    if (projecting && e.target !== document && !reference.contains(e.target)) {
      clearInk();
      placeInk();
    }
  }, true);
  window.addEventListener('resize', () => { clearInk(); schedule(); });
})();
