// Question paper and correction overlays share the same paper coordinates.
(function (root) {
  'use strict';
  const WIDTH = 720, PAGE = 864;
  const colours = ['#172238', '#11634c', '#245abd', '#bd2b43'];
  const widths = [2, 3.5, 6];
  const sessions = new Map();
  let database, serial = 0;

  // A single load per id. A language change or an immediate jump back to the
  // same question sees the newest strokes even during a pending disk write.
  function openDatabase() {
    if (!database) database = new Promise((resolve, reject) => {
      const request = indexedDB.open('mlh-review-ink', 1);
      request.onupgradeneeded = () => request.result.createObjectStore('paper');
      request.onsuccess = () => resolve(request.result);
      request.onerror = request.onblocked = reject;
    });
    return database;
  }
  function session(id) {
    // Only retain recent, safely saved questions' undo stacks in memory.
    if (sessions.size >= 12) {
      for (const [key, entry] of sessions) {
        if (key === id || entry.open || !entry.db || entry.saving || entry.failed) continue;
        sessions.delete(key);
        if (sessions.size < 12) break;
      }
    }
    if (!sessions.has(id)) {
      const entry = { work: [], marking: [], height: PAGE, grid: 'ruled', zoom: 1, x: 0, y: 0, saving: 0,
        history: { work: { past: [], future: [] }, marking: { past: [], future: [] } } };
      entry.ready = openDatabase().then(db => new Promise((resolve, reject) => {
        const request = db.transaction('paper').objectStore('paper').get(id);
        request.onsuccess = () => {
          if (request.result) Object.assign(entry, request.result);
          entry.db = db;
          resolve();
        };
        request.onerror = reject;
      })).catch(() => { entry.failed = true; });
      sessions.set(id, entry);
    }
    return sessions.get(id);
  }
  function save(entry, id) {
    if (!entry.db) return;
    // IndexedDB transactions for this object store commit in creation order.
    try {
      const { work, marking, height, grid } = entry;
      const tx = entry.db.transaction('paper', 'readwrite');
      entry.saving++;
      tx.oncomplete = () => entry.saving--;
      tx.onabort = () => { entry.saving--; storageError(); };
      tx.objectStore('paper').put({ work, marking, height, grid }, id);
    } catch { storageError(); }
    function storageError() {
      entry.failed = true;
      entry.notifyError?.();
    }
  }

  const icons = {
    pen: 'm4 15 12-12a2 2 0 0 1 3 0l2 2a2 2 0 0 1 0 3L9 20l-6 1z M14 5l5 5',
    erase: 'M13 20H8l-6-6L14 2l8 8-10 10M8 8l8 8m-5 4h10',
    hand: 'M7 12V5a1.6 1.6 0 0 1 3.2 0v6-8a1.6 1.6 0 0 1 3.2 0v8-6a1.6 1.6 0 0 1 3.2 0v7-4a1.6 1.6 0 0 1 3.2 0v7a7 7 0 0 1-7 7h-1a6 6 0 0 1-5-2.7L2.5 13a1.8 1.8 0 0 1 2.6-2.4L7 13z',
    undo: 'M9 5 3 11l6 6M3 11h10q8 0 8 8',
    redo: 'm15 5 6 6-6 6m6-6H11q-8 0-8 8',
    options: 'M3 7h3m6 0h9M3 17h9m6 0h3M6 7a3 3 0 1 0 6 0 3 3 0 1 0-6 0M12 17a3 3 0 1 0 6 0 3 3 0 1 0-6 0',
    clear: 'M4 6h16M9 6V3h6v3M6 6l1 15h10l1-15m-8 4v7m4-7v7',
    extend: 'M5 10V3h14v7M5 14v7h14v-7M2 12h6m8 0h6m-10-4v8m-4-4h8',
    smaller: 'M5 12h14',
    larger: 'M5 12h14M12 5v14'
  };
  const icon = name => '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="' + icons[name] + '"/></svg>';
  function pathData(points) {
    return 'M' + points.join(' ') + (points.length === 2 ? 'l.01 0' : '');
  }
  function draw(layer, stroke) {
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path.setAttribute('d', pathData(stroke.points));
    path.setAttribute('stroke', colours[stroke.colour]);
    path.setAttribute('stroke-width', widths[stroke.width]);
    layer.append(path);
    return path;
  }
  // A point close enough to any segment (including an isolated dot) erases
  // the whole stroke. Sample between pointer events to avoid skipping lines.
  function near(points, x, y, radius) {
    let a = points[0], b = points[1];
    for (let i = 0; i < points.length; i += 2) {
      const dx = points[i] - a, dy = points[i + 1] - b;
      const fraction = ((x - a) * dx + (y - b) * dy) / (dx * dx + dy * dy || 1);
      const t = Math.min(1, Math.max(0, fraction));
      if ((a + t * dx - x) ** 2 + (b + t * dy - y) ** 2 <= radius ** 2) return true;
      a = points[i]; b = points[i + 1];
    }
    return false;
  }

  let penOnly = false;
  function mount(host, { id, lang, mode = 'work', onChange, onError }) {
    const entry = session(id), history = entry.history[mode], marking = mode === 'marking';
    entry.open = true;
    const t = (zh, en) => root.LabShell.text(root.LabShell.normalize(lang), zh, en);
    const gridID = 'review-lines-' + (++serial);
    const paperLabel = marking ? t('訂正筆跡', 'Corrections') : t('手寫作答', 'Handwritten working');
    const coloursText = [t('黑色','Black'), t('綠色','Green'), t('藍色','Blue'), t('紅色','Red')];
    const widthsText = [t('細筆','Fine'), t('中筆','Medium'), t('粗筆','Bold')];
    function button(name, title, body = icon(name)) {
      return '<button type="button" data-ink="' + name + '" title="' + title + '" aria-label="' + title + '">' + body + '</button>';
    }
    function tool(name, title) {
      return button(name, title, icon(name) + '<span>' + title + '</span>');
    }
    const wrap = document.createElement('div');
    wrap.className = 'review-ink';
    wrap.setAttribute('aria-busy', 'true');
    wrap.inert = true;
    wrap.innerHTML =
      (marking ? '<div class="review-ink-compare">' + button('original', t('原稿','Original'), t('原稿','Original')) +
        button('corrections', t('訂正','Corrections'), t('訂正','Corrections')) + '</div>' : '') +
      '<div class="review-ink-tools" role="group" aria-label="' + paperLabel + '">' +
        tool('pen', t('筆','Pen')) + tool('erase', t('橡皮','Eraser')) + tool('hand', t('移動','Hand')) +
        button('undo', t('復原','Undo')) + button('redo', t('重做','Redo')) +
        button('options', t('筆和紙張設定','Ink and paper settings')) +
      '</div><div class="review-ink-options" hidden>' +
        '<div>' + coloursText.map((text,i) => button('colour' + i, text, '<i style="background:' + colours[i] + '"></i>')).join('') + '</div>' +
        '<div>' + widthsText.map((text,i) => button('width' + i, text, '<b style="height:' + widths[i] + 'px"></b>')).join('') + '</div>' +
        ['ruled','grid','blank'].map((name,i) => {
          const text = [t('橫線','Ruled'), t('方格','Grid'), t('白紙','Blank')][i];
          return button(name, text, text);
        }).join('') +
        tool('clear', marking ? t('清除訂正','Clear corrections') : t('清除筆跡','Clear ink')) +
      '</div><div class="review-ink-scroll" tabindex="0" role="region" aria-label="' + paperLabel + '">' +
        '<svg class="review-ink-paper" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="' + paperLabel + '">' +
          '<defs><pattern id="' + gridID + '" patternUnits="userSpaceOnUse" width="36" height="36">' +
          '<path stroke="#c4d9ed" stroke-width="1.5" fill="none"/></pattern></defs>' +
          '<rect width="100%" height="100%" fill="url(#' + gridID + ')"/>' +
          '<g fill="none" stroke-linecap="round" stroke-linejoin="round"><g data-ink-layer="work"></g><g data-ink-layer="marking"></g></g>' +
        '</svg></div><div class="review-ink-foot">' +
          button('pencil', t('只用觸控筆書寫','Write with stylus only'), t('只用筆','Pen only')) +
          tool('extend', t('加紙','Add space')) + button('smaller',t('縮小','Zoom out')) +
          '<span class="review-ink-zoom"></span>' + button('larger',t('放大','Zoom in')) +
        '</div>';
    host.replaceChildren(wrap);
    const find = selector => wrap.querySelector(selector);
    const paper = find('.review-ink-paper'), scroller = find('.review-ink-scroll');
    const options = find('.review-ink-options');
    const controls = Object.fromEntries([...wrap.querySelectorAll('button')].map(b => [b.dataset.ink, b]));
    const layers = { work: find('[data-ink-layer=work]'), marking: find('[data-ink-layer=marking]') };
    const active = layers[mode];
    let disposed = false, gesture = null;
    let { original = false, current = 'pen', colour = marking ? 3 : 0, width = 1 } = history.view || {};
    options.hidden = !history.view?.settings;
    function refresh() {
      const pressed = (key, value) => controls[key].setAttribute('aria-pressed', String(value));
      if (marking) {
        pressed('original', original);
        pressed('corrections', !original);
        layers.marking.style.display = original ? 'none' : '';
      }
      paper.dataset.tool = original ? 'hand' : current;
      for (const tool of ['pen','erase','hand']) pressed(tool, paper.dataset.tool === tool);
      for (const key of ['pen','erase','hand','options','extend','pencil']) controls[key].disabled = original;
      controls.undo.disabled = original || !history.past.length;
      controls.redo.disabled = original || !history.future.length;
      controls.clear.disabled = original || !entry[mode].length;
      controls.options.setAttribute('aria-expanded', String(!options.hidden));
      pressed('pencil', penOnly);
      colours.forEach((_,i) => pressed('colour' + i, i === colour));
      widths.forEach((_,i) => pressed('width' + i, i === width));
      for (const grid of ['ruled','grid','blank']) pressed(grid, entry.grid === grid);
      controls.smaller.disabled = entry.zoom <= 1;
      controls.larger.disabled = entry.zoom >= 2.5;
      find('.review-ink-zoom').textContent = entry.zoom * 100 + '%';
    }
    function resize() {
      paper.setAttribute('viewBox', '0 0 ' + WIDTH + ' ' + entry.height);
      paper.style.width = entry.zoom * 100 + '%';
      find('pattern path').setAttribute('d', { ruled: 'M0 .8H36', grid: 'M0 .8H36M.8 0V36', blank: '' }[entry.grid]);
    }
    function redraw() {
      active.replaceChildren();
      entry[mode].forEach(stroke => draw(active, stroke));
    }
    function hasInk() { return entry.work.length > 0; }
    function change(next, action) {
      if (action !== 'undo') {
        history.past.push(entry[mode]);
        if (history.past.length > 60) history.past.shift();
      }
      if (action === 'undo') history.future.push(entry[mode]);
      else if (action !== 'redo') history.future.length = 0;
      entry[mode] = next;
      if (action !== 'pen') redraw();
      refresh();
      save(entry, id);
      onChange?.(hasInk());
    }
    function activate(name) {
      if (gesture || controls[name].disabled) return;
      if (name === 'undo') return change(history.past.pop(), name);
      if (name === 'redo') return change(history.future.pop(), name);
      if (name === 'clear') return change([]);
      if (name === 'options') options.hidden = !options.hidden;
      if (name === 'original' || name === 'corrections') {
        original = name === 'original';
        options.hidden = true;
      }
      if (['pen','erase','hand'].includes(name)) current = name;
      if (name === 'pencil') penOnly = !penOnly;
      if (name.startsWith('colour')) { colour = Number(name.slice(-1)); current = 'pen'; }
      if (name.startsWith('width')) { width = Number(name.slice(-1)); current = 'pen'; }
      if (['ruled','grid','blank','extend'].includes(name)) {
        const end = scroller.scrollHeight;
        if (name === 'extend') entry.height += PAGE / 2;
        else entry.grid = name;
        resize();
        if (name === 'extend') scroller.scrollTop = end - 50;
        save(entry, id);
      }
      if (name === 'smaller' || name === 'larger') {
        const old = entry.zoom, x = scroller.clientWidth / 2, y = scroller.clientHeight / 2;
        entry.zoom += name === 'smaller' ? -.25 : .25;
        resize();
        scroller.scrollLeft = (scroller.scrollLeft + x) * entry.zoom / old - x;
        scroller.scrollTop = (scroller.scrollTop + y) * entry.zoom / old - y;
      }
      refresh();
    }
    wrap.addEventListener('click', event => {
      const target = event.target.closest('button[data-ink]');
      if (target) activate(target.dataset.ink);
    });
    wrap.addEventListener('keydown', event => {
      if (event.key === 'Escape') {
        cancel();
        options.hidden = true;
        refresh();
      }
      if (!(event.ctrlKey || event.metaKey) || !['z','y'].includes(event.key.toLowerCase())) return;
      event.preventDefault();
      activate(event.shiftKey || event.key.toLowerCase() === 'y' ? 'redo' : 'undo');
    });

    function cancel(event) {
      if (!gesture || (event && gesture.id !== event.pointerId)) return;
      if (gesture.tool !== 'hand') redraw();
      gesture = null;
    }
    function track(event) {
      const g = gesture;
      if (!g || g.id !== event.pointerId) return;
      if (g.tool === 'hand') {
        scroller.scrollTo(g.x - event.clientX, g.y - event.clientY);
        return;
      }
      const box = paper.getBoundingClientRect(), clip = scroller.getBoundingClientRect();
      const events = event.getCoalescedEvents?.() || [];
      for (const e of events.length ? events : [event]) {
        if (e.clientX < clip.left || e.clientX > clip.right || e.clientY < clip.top || e.clientY > clip.bottom) {
          g.outside = true;
          break;
        }
        if (g.outside) break;
        const x = Math.round((e.clientX - box.left) * WIDTH / box.width);
        const y = Math.round((e.clientY - box.top) * entry.height / box.height);
        if (x === g.lastX && y === g.lastY) continue;
        if (g.tool === 'pen') {
          g.stroke.points.push(x, y);
        } else {
          const radius = 9 * WIDTH / box.width;
          const dx = (g.lastX ?? x) - x, dy = (g.lastY ?? y) - y;
          const steps = Math.max(1, Math.ceil(Math.hypot(dx,dy) / radius));
          entry[mode].forEach((stroke,i) => {
            if (g.removed.has(i)) return;
            for (let n = 0; n < steps; n++) {
              if (!near(stroke.points, x + dx * n / steps, y + dy * n / steps, radius)) continue;
              g.removed.add(i);
              active.children[i].style.display = 'none';
              break;
            }
          });
        }
        g.lastX = x; g.lastY = y;
      }
      if (g.tool === 'pen') {
        if (!g.path) g.path = draw(active, g.stroke);
        else g.path.setAttribute('d', pathData(g.stroke.points));
      }
    }
    paper.addEventListener('pointerdown', event => {
      const tool = paper.dataset.tool;
      if (event.button !== 0 || (tool === 'hand' && event.pointerType === 'touch')) return;
      if (tool !== 'hand' && penOnly && event.pointerType === 'touch') return;
      if (gesture?.pointer === 'touch' && event.pointerType === 'pen') cancel();
      if (gesture || !event.isPrimary) return;
      event.preventDefault();
      paper.setPointerCapture(event.pointerId);
      scroller.focus({ preventScroll: true });
      gesture = { tool, id: event.pointerId, pointer: event.pointerType, removed: new Set(),
        x: scroller.scrollLeft + event.clientX, y: scroller.scrollTop + event.clientY,
        stroke: { colour, width, points: [] } };
      track(event);
    });
    paper.addEventListener('pointermove', track);
    paper.addEventListener('pointerup', event => {
      if (gesture?.id !== event.pointerId) return;
      track(event);
      const { tool, stroke, removed } = gesture;
      gesture = null;
      if (tool === 'pen' && stroke.points.length) change([...entry[mode], stroke], tool);
      if (tool === 'erase' && removed.size) change(entry[mode].filter((_,i) => !removed.has(i)), tool);
    });
    for (const name of ['pointercancel','lostpointercapture']) paper.addEventListener(name, cancel);
    const ready = entry.ready.then(() => {
      if (disposed) return;
      entry.notifyError = onError;
      resize();
      refresh();
      entry.work.forEach(stroke => draw(layers.work, stroke));
      if (marking) entry.marking.forEach(stroke => draw(active, stroke));
      scroller.scrollTo(entry.x, entry.y);
      wrap.inert = false;
      wrap.setAttribute('aria-busy', 'false');
      if (entry.failed) onError?.();
      onChange?.(hasInk());
    });
    function destroy() {
      if (disposed) return;
      disposed = true;
      entry.open = false;
      history.view = { original, current, colour, width, settings: !options.hidden };
      if (!wrap.inert) {
        entry.x = scroller.scrollLeft;
        entry.y = scroller.scrollTop;
      }
      entry.notifyError = null;
      wrap.remove();
    }
    return { destroy, hasInk, ready };
  }
  root.ReviewInk = { mount };
})(window);
