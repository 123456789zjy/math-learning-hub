(function (root) {
  const L = root.LabShell, M = root.MathRenderer;
  const host = document.querySelector('[data-s1-lab], [data-area-volume-lab], [data-form-lab]');
  if (!host) return;

  const areaForm = host.dataset.areaVolumeLab;
  const form = host.dataset.formLab || areaForm;
  const chapter = host.dataset.formLab ? root.FormLabs[form][Number(host.dataset.chapter)] : areaForm ? root.AreaVolumeLabs[areaForm] : root.S1Labs[Number(host.dataset.chapter)];
  const chapterNumber = Number(host.dataset.chapter);
  const section = chapter.sections.find(entry => entry.path === host.dataset.section);
  const index = section ? chapter.sections.indexOf(section) : chapter.sections.length;
  const hasReview = chapter.review !== false;
  const navigation = {
    chapter: chapterNumber,
    form: form?.toUpperCase(),
    review: hasReview,
    numbers: chapter.sections.map((entry, i) => entry.number ?? i + 1),
    paths: chapter.sections.map(entry => entry.path),
    titles: chapter.sections.map(entry => entry.title)
  };
  if (hasReview) {
    navigation.paths.push('review');
    navigation.titles.push(['全章複習', 'Chapter Review']);
  }

  let lang = L.read(), active = 0, level = 0, teacher = false, concealResults = false, figureZoom = 1;
  if(section && location.hash.length>1){
    const linked=section.modules.findIndex(module=>module.fragment===location.hash.slice(1));
    if(linked>=0)active=linked;
  }
  let playbackFrame=0;
  function stopPlayback(){cancelAnimationFrame(playbackFrame);playbackFrame=0;}
  function togglePlayback(){
    if(playbackFrame){stopPlayback();renderModel();return;}
    const module=currentModule(),key=module.playbackKey || module.animation?.key;
    if(!key)return;
    const start=models[active][key]>=100?0:models[active][key];
    previous.push(models[active]);next=[];
    const began=performance.now();
    function frame(now){
      const value=Math.min(100,start+Math.floor((now-began)/55));
      playbackFrame=value<100?requestAnimationFrame(frame):0;
      if(value!==models[active][key] || !playbackFrame)change(module.act(models[active],key,value),false);
    }
    playbackFrame=requestAnimationFrame(frame);
    renderModel();
  }
  let practiceVisible = location.hash === '#practice', question, draft = '', submitted = null, hint = false, showSolution = false;
  let questionNumber = 0, solved = 0, firstAttempts = 0, attempted = false, comparisonOpen = false;
  let previous = [], next = [], gesture = null, rangeDrag = null;
  const models = section?.modules.map(module => module.initial()) || [];
  const reveals = models.map(() => new Set());
  const esc = M.escape, t = (zh, en) => L.text(lang, zh, en);
  const labelText = label => Array.isArray(label) ? t(...label) : String(label);
  const label = value => esc(labelText(value));
  const pressed = selected => selected === undefined ? '' : ' aria-pressed="' + selected + '"';
  const ui = {
    t,
    text: labelText,
    escape: esc,
    range(key, name, value, min, max, step = 1) {
      const attrs = ' min="' + min + '" max="' + max + '" step="' + step + '" value="' + value + '"';
      return '<div class="upper-range"><span>' + label(name) + '</span><input type="range" aria-label="' + label(name) +
        '" data-lab-control="' + esc(key) + '"' + attrs + '><input type="number" inputmode="decimal" aria-label="' +
        label(name) + '" data-lab-control="' + esc(key) + '"' + attrs + '></div>';
    },
    select(key, name, value, options) {
      return '<label>' + label(name) + '<select data-lab-control="' + esc(key) + '">' +
        options.map(([id, title]) => '<option value="' + esc(id) + '"' + (String(id) === String(value) ? ' selected' : '') +
          '>' + label(title) + '</option>').join('') + '</select></label>';
    },
    button(key, name, value, selected) {
      return '<button type="button" data-lab-action="' + esc(key) + '"' +
        (value === undefined ? '' : ' data-value="' + esc(value) + '"') + pressed(selected) + '>' + label(name) + '</button>';
    },
    playback(){return ui.button('playback',playbackFrame?['暫停','Pause']:['播放重組','Play rearrangement']);},
    animate(){return ui.button('playback',playbackFrame?['暫停','Pause']:['播放展開','Play unfolding']);},
    visible(key) {
      return reveals[active].has(key) && !(teacher && concealResults && currentModule().resultKeys?.includes(key));
    },
    reveal(key, showLabel, hideLabel) {
      const visible = ui.visible(key);
      return ui.button('reveal', visible ? hideLabel : showLabel, key, visible);
    },
    svg(body, name, w = 640, h = 360, role = 'img') {
      return '<svg class="upper-diagram" viewBox="0 0 ' + w + ' ' + h + '" role="' + esc(role) + '" aria-label="' + label(name) + '">' + body + '</svg>';
    },
    orbitSvg(body, name, w = 640, h = 360, instructions = [
      '拖動或用方向鍵旋轉，按 Home 重設視角。', 'Drag or use the arrow keys to rotate. Press Home to reset the view.'
    ]) {
      return ui.svg(body, name, w, h, 'group').replace('<svg ', '<svg data-lab-orbit tabindex="0" aria-description="' + label(instructions) + '" ');
    },
    math: html => M.equation(html)
  };
  const currentModule = () => section.modules[active];
  const recordsAction = key => !currentModule().presentationActions?.includes(key);

  function applyAction(key, value) {
    const module = currentModule(), model = models[active];
    const updated = module.act(model, key, value);
    const newProblem = updated && module.problemChanged?.(model, updated);
    if (newProblem || (updated && updated !== model && module.resetPresentationOn?.includes(key))) {
      const editing = newProblem && reveals[active].has('edit-inputs') && module.keepEditor?.(key);
      reveals[active].clear();
      if (module.resultKeys) concealResults = false;
      if (editing) reveals[active].add('edit-inputs');
      if (newProblem) {
        previous = [];
        next = [];
      }
    }
    return updated;
  }

  function newQuestion() {
    question = (section.practice || section.generate)(Math.random, level);
    questionNumber++;
    attempted = comparisonOpen = false;
    draft = question.fields ? question.fields.map(() => '') : '';
    submitted = null;
    hint = false;
    showSolution = false;
  }

  function currentPracticeHint() {
    return question.hintFor?.(draft) || question.hint || ['先找出題目問的量。', 'Locate the quantity being asked for.'];
  }

  function renderPractice() {
    const target = host.querySelector('#practice');
    if (!target) return;
    if (!practiceVisible) {
      target.innerHTML = ui.button('practice-open', ['開啟獨立練習', 'Open independent practice']);
      return;
    }
    if (!question) newQuestion();
    const locked = submitted !== null;
    const practiceText = section.practiceText ? value => section.practiceText(labelText(value)) : label;
    const options = question.options?.map((option, i) => ui.button('option', option, i, draft === String(i))
      .replace('<button', locked ? '<button disabled' : '<button')).join('');
    const answerInputs = (question.fields || [['答案', 'Answer']]).map((name, i) => {
      const field = question.fields ? ' data-field="' + i + '"' : ' id="upper-answer"';
      const value = question.fields ? draft[i] : draft;
      const choices = question.fieldChoices?.[i];
      if (choices) {
        return '<fieldset class="practice-field-choices"><legend>' + practiceText(name) + '</legend>' +
          choices.map(([id, title]) => '<label><input type="radio" data-upper-answer' + field +
            ' name="practice-field-' + i + '" value="' + esc(id) + '"' + (id === value ? ' checked' : '') +
            (locked ? ' disabled' : '') + '> ' + label(title) + '</label>').join('') + '</fieldset>';
      }
      return '<label><span>' + practiceText(name) + '</span><input data-upper-answer' + field + ' value="' + esc(value) + '"' +
        (locked ? ' readonly' : '') + '></label>';
    }).join('');
    const proofSteps = question.proofCards ? '<div class="practice-proof-cards">' +
      question.proofCards.map(({code,title}) => {
        const content=section.practiceCardText
          ? section.practiceCardText(labelText(title))
          : label(title);
        return '<button type="button" data-lab-action="proof-step" data-value="'+esc(code)+'"'+(locked?' disabled':'')+'>'+
          esc(code)+' · '+content+'</button>';
      }).join('') +
      (locked ? '' : ui.button('proof-back',['撤回上一步','Remove last step'])) + '</div>' : '';
    const canRetry = submitted === false && question.retry && !showSolution;
    const statusTag = question.diagnoseHtml ? 'div' : 'p';
    const feedback = submitted === null ? '' : '<' + statusTag + ' role="status" class="' + (submitted ? 'upper-correct' : 'upper-incorrect') + '"><b>' +
      label(submitted ? ['正確。', 'Correct.'] : ['請核對。', 'Check your answer.']) + '</b> ' +
      (submitted ? (question.solutionHtml ? '' : practiceText(question.solution)) :
        question.diagnoseHtml?.(ui, draft) || practiceText(question.diagnose?.(question.options ? question.options[Number(draft)] : draft) ||
        question.feedback || question.hint || ['重新核對圖上標示和題目條件。', 'Check the diagram labels and the conditions in the question.'])) + '</' + statusTag + '>';
    target.innerHTML = '<h2>' + label(['獨立練習', 'Independent Practice']) + '</h2>' +
      (question.retry ? '<div class="lab-caption"><span data-practice-count>' + t('題號', 'Question') + ' ' + questionNumber +
        '</span> · <span data-practice-score>' + t('首次答對', 'First try') + ' ' + solved + ' / ' + firstAttempts + '</span></div>' : '') +
      L.difficulty(lang, level, (value, name, selected) => ui.button('level', name, value, selected)) +
      '<p>' + practiceText(question.prompt) + '</p>' + (typeof question.figure === 'function' ? question.figure(ui) : question.figure || '') +
      proofSteps + (question.mountAnswer ? '<div data-practice-builder></div>' :
        options ? '<div class="controls">' + options + '</div>' : answerInputs) +
      '<div class="controls">' + (canRetry ? ui.button('retry', ['再試', 'Try again']) : '') +
      (locked ? (submitted ? '' : ui.button('solution', showSolution ? ['隱藏解法', 'Hide solution'] : ['查看解法', 'Show solution'], undefined, showSolution)) :
        ui.button('submit', ['提交', 'Submit']) + ui.button('hint', ['提示', 'Hint'], undefined, hint)) +
      ui.button('new', ['下一題', 'New question']) + '</div>' +
      (hint && !locked ? '<p class="lab-caption" data-practice-hint>' + practiceText(currentPracticeHint()) + '</p>' : '') +
      feedback + (question.solutionHtml && (submitted || showSolution) ? question.solutionHtml(ui) :
        showSolution ? '<p>' + practiceText(question.solution) + '</p>' : '') + '<p data-practice-message role="status"></p>';
    question.mountAnswer?.(target.querySelector('[data-practice-builder]'), ui, draft, locked, answer => { draft = answer; });
    const comparison = target.querySelector('details[data-equation-compare]');
    if (comparison) {
      comparison.open = comparisonOpen;
      comparison.ontoggle = () => { if (comparison.isConnected) comparisonOpen = comparison.open; };
    }
  }

  function replaceKeeping(oldParent, newParent, kept, placeholder) {
    const oldChild = Array.from(oldParent.children).find(node => node.contains(kept));
    const newChild = Array.from(newParent.children).find(node => node.contains(placeholder));
    if (oldChild !== kept) replaceKeeping(oldChild, newChild, kept, placeholder);
    const next = newChild.nextSibling;
    while (oldChild.previousSibling) oldChild.previousSibling.remove();
    while (oldChild.nextSibling) oldChild.nextSibling.remove();
    while (newChild.previousSibling) oldParent.insertBefore(newParent.firstChild, oldChild);
    for (let sibling = next; sibling;) {
      const following = sibling.nextSibling;
      oldParent.append(sibling);
      sibling = following;
    }
  }

  function diagramPositions() {
    return Array.from(host.querySelectorAll('.upper-diagram-viewport'), view => {
      const horizontal = view.scrollWidth - view.clientWidth;
      const vertical = view.scrollHeight - view.clientHeight;
      return [horizontal ? view.scrollLeft / horizontal : .5, vertical ? view.scrollTop / vertical : .5];
    });
  }

  function renderModel(restoreFocus = true, kept = null, positions = diagramPositions()) {
    const model = host.querySelector('#lab-model');
    if (!model) return;
    const focused = restoreFocus && document.activeElement;
    const selector = focused && model.contains(focused) ?
      ['labControl', 'labAction', 'labPoint', 'labOrbit'].find(key => focused.dataset?.[key] !== undefined) : null;
    const selection = selector && ['text', 'search'].includes(focused.type) ? [focused.selectionStart, focused.selectionEnd] : null;
    const markup = currentModule().render(models[active], ui);
    // Keep the pause button under the pointer between animation frames.
    if (!kept && playbackFrame) kept = model.querySelector('[data-lab-action="playback"]');
    if (kept) {
      const replacement = document.createElement('div');
      replacement.innerHTML = markup;
      const playbackButton = kept.dataset.labAction === 'playback';
      const placeholder = playbackButton ? replacement.querySelector('[data-lab-action="playback"]') :
        Array.from(replacement.querySelectorAll('input[data-lab-control]')).find(node =>
          node.type === kept.type && node.dataset.labControl === kept.dataset.labControl);
      if (placeholder) {
        if (playbackButton && kept.textContent !== placeholder.textContent) kept.textContent = placeholder.textContent;
        replaceKeeping(model, replacement, kept, placeholder);
      }
      else model.innerHTML = markup;
    } else model.innerHTML = markup;
    const diagrams = model.querySelectorAll('svg.upper-diagram, svg.lab-diagram');
    diagrams.forEach((svg, index) => {
      if (figureZoom === 1) return;
      svg.style.setProperty('--diagram-width', (figureZoom * 100) + '%');
      if (figureZoom < 1) return;
      const view = document.createElement('div');
      view.className = 'upper-diagram-viewport';
      view.tabIndex = 0;
      view.setAttribute('role', 'region');
      view.setAttribute('aria-label', t('放大圖形，可捲動查看', 'Zoomed diagram, scroll to explore'));
      svg.before(view);
      view.append(svg);
      const [x, y] = positions[index] || [.5, .5];
      view.scrollLeft = (view.scrollWidth - view.clientWidth) * x;
      view.scrollTop = (view.scrollHeight - view.clientHeight) * y;
    });
    host.querySelectorAll('[data-lab-action="zoom"]').forEach(button => { button.hidden = diagrams.length === 0; });
    if (selector) {
      const replacement = Array.from(model.querySelectorAll('input,select,button,[tabindex]')).find(node =>
        node.dataset[selector] === focused.dataset[selector] && node.dataset.value === focused.dataset.value && node.type === focused.type);
      replacement?.focus({preventScroll: true});
      if (selection) replacement?.setSelectionRange(...selection);
    }
    const results = model.querySelectorAll('[data-lab-result]');
    results.forEach(node => node.toggleAttribute('hidden', teacher && concealResults));
    const resultToggle = host.querySelector('[data-lab-action="conceal"]');
    if (resultToggle) {
      resultToggle.hidden = !results.length && !(currentModule().resultKeys && concealResults);
      if (currentModule().resultKeys) {
        resultToggle.textContent = concealResults ? t('揭示結果','Reveal results') : t('隱藏結果','Hide results');
        resultToggle.setAttribute('aria-pressed', String(concealResults));
      }
    }
    const undo = host.querySelector('[data-lab-action="undo"]'), redo = host.querySelector('[data-lab-action="redo"]');
    if (undo) undo.disabled = previous.length === 0;
    if (redo) redo.disabled = next.length === 0;
  }

  function keepCurrentLinkVisible(selector) {
    const selected = host.querySelector(selector);
    const strip = selected?.parentElement;
    if (!strip || !strip.clientWidth || strip.scrollWidth <= strip.clientWidth) return;
    const item = selected.getBoundingClientRect(), frame = strip.getBoundingClientRect();
    if (item.width >= frame.width || item.left < frame.left) strip.scrollLeft += item.left - frame.left;
    else if (item.right > frame.right) strip.scrollLeft += item.right - frame.right;
  }

  function render() {
    const positions = diagramPositions();
    host.toggleAttribute('data-lab-presenting', teacher);
    const modules = section?.modules.map((module, i) => ui.button('module', module.title, i, active === i)).join('');
    const modelTools = '<div class="controls upper-model-tools">' +
      ui.button('reset', ['重設', 'Reset']) + ui.button('undo', ['撤銷', 'Undo']) + ui.button('redo', ['重做', 'Redo']) +
      ui.button('zoom', ['− 縮小', '− Zoom out'], -1) + ui.button('zoom', ['＋ 放大', '+ Zoom in'], 1) +
      (teacher ? ui.button('conceal', concealResults ? ['揭示結果', 'Reveal results'] : ['隱藏結果', 'Hide results'], undefined, concealResults) : '') +
      '</div>';
    const body = section ? '<div class="upper-lab-toolbar"><nav class="module-tabs" aria-label="' + label(['互動模組', 'Interactive modules']) + '">' +
      modules + '</nav></div>' +
      L.card('<div id="lab-model"></div>' + modelTools) +
      (teacher ? '' : '<section class="lab-panel panel lab-practice" id="practice"></section>') :
      '<section id="upper-review-original" class="lab-panel panel" data-no-inline-practice hidden></section>';
    host.innerHTML = L.shell({chapter: navigation, index, lang, body, teacher, languageButton: (value, name, selected) => ui.button('language', name, value, selected)});
    if (section) {
      const only=host.querySelector('.upper-lab-toolbar button:only-child');
      if (only) {
        only.tabIndex=-1;
        only.setAttribute('aria-disabled','true');
        if (only.textContent.trim()===label(section.title)) only.classList.add('same-heading');
      }
      keepCurrentLinkVisible('.chapter-nav [aria-current="page"]');
      keepCurrentLinkVisible('.module-tabs [data-lab-action="module"][aria-pressed="true"]');
      renderModel(false, null, positions);
      renderPractice();
    } else {
      const createMock = chapter.chapterMock || (form ? () => chapter.sections.flatMap(entry => [1,2].map(difficulty => ({
        source:'upper', q:entry.generate(Math.random,difficulty)
      }))) : undefined);
      root.ChapterReview.attach(host.querySelector('#upper-review-original'), chapterNumber, lang,
        chapter.sections.map(entry => [entry.path, entry.title]), createMock);
    }
  }

  function change(model, record = true) {
    if (!model || model === models[active]) return;
    // A disclosure can belong to just one observation. Drops and history
    // navigation also change that observation without going through applyAction.
    if (currentModule().clearRevealsOnChange?.(models[active], model)) {
      reveals[active].clear();
      concealResults = false;
    }
    if (currentModule().recordChange) record = record && currentModule().recordChange(models[active], model);
    if (record) {
      previous.push(models[active]);
      if (previous.length > 100) previous.shift();
      next = [];
    }
    models[active] = model;
    renderModel();
  }

  host.addEventListener('click', event => {
    const node = event.target.closest('[data-lab-action]');
    if (!node) return;
    const {labAction: key, value} = node.dataset;
    if (['language','module','teacher','reset'].includes(key)) cancelInteraction();
    if(key==='playback'){togglePlayback();return;}
    if(playbackFrame && !['language','teacher','reveal'].includes(key))stopPlayback();
    if (key === 'language') {
      lang = L.normalize(value);
      L.save(lang);
      render();
      host.querySelector('[data-lab-action="language"][data-value="' + value + '"]')?.focus({preventScroll: true});
    } else if (key === 'module') {
      if (active === Number(value)) return;
      if (currentModule().resultKeys) concealResults = false;
      active = Number(value);
      figureZoom = 1;
      previous = [];
      next = [];
      render();
      host.querySelector('[data-lab-action="module"][data-value="' + active + '"]')?.focus({preventScroll: true});
    } else if (key === 'teacher') {
      teacher = !teacher;
      render();
      host.querySelector('[data-lab-action="teacher"]')?.focus({preventScroll: true});
    } else if (key === 'conceal') {
      concealResults = !concealResults;
      render();
      host.querySelector('[data-lab-action="conceal"]')?.focus({preventScroll: true});
    } else if (key === 'reveal' && section) {
      const visible = reveals[active];
      const masked = currentModule().resultKeys;
      if (teacher && concealResults && masked?.includes(value)) {
        masked.forEach(k => visible.delete(k));
        concealResults = false;
      }
      if (visible.has(value)) visible.delete(value);
      else visible.add(value);
      renderModel();
    } else if (key === 'reset') {
      figureZoom = 1;
      reveals[active].clear();
      if (currentModule().resultKeys) concealResults = false;
      if (currentModule().reset) {
        previous = [];
        next = [];
        change(currentModule().reset(models[active]), false);
      } else change(currentModule().initial());
    } else if (key === 'zoom') {
      figureZoom = Math.max(0.75, Math.min(1.75, figureZoom + Number(value) * .25));
      renderModel();
    } else if (key === 'undo' || key === 'redo') {
      const from = key === 'undo' ? previous : next, to = key === 'undo' ? next : previous;
      if (from.length) {
        const current = models[active], saved = from.pop();
        to.push(current);
        change(currentModule().restore?.(saved, current) ||
          (currentModule().presentationActions ? {...saved, presentation: current.presentation} : saved), false);
      }
    } else if ((key==='proof-step' || key==='proof-back') && question?.proofCards && submitted===null) {
      const sequence=String(draft[0] || '').trim().split(/[\s,，]+/).filter(Boolean);
      if (key==='proof-step' && question.proofCards.some(card=>card.code===value)) sequence.push(value);
      if (key==='proof-back') sequence.pop();
      draft=[sequence.join(' '), ...draft.slice(1)];
      renderPractice();
      host.querySelector('[data-lab-action="'+key+'"]'+(key==='proof-step'?'[data-value="'+value+'"]':''))?.focus({preventScroll:true});
    } else if (key === 'practice-open') {
      practiceVisible = true;
      renderPractice();
      host.querySelector('#practice')?.scrollIntoView({block: 'nearest'});
    } else if (key === 'level' || key === 'new') {
      if (key === 'level') level = Number(value);
      newQuestion();
      renderPractice();
    } else if (key === 'retry' && question?.retry && submitted === false) {
      submitted = null;
      showSolution = false;
      renderPractice();
      host.querySelector('[data-upper-answer]')?.focus();
    } else if (key === 'option' || key === 'hint' || key === 'submit' || key === 'solution') {
      if (key === 'submit' && (question.isIncomplete?.(draft) ||
          (Array.isArray(draft) ? draft.some(value => !value.trim()) : !draft.trim()))) {
        host.querySelector('[data-practice-message]').textContent = question.fields
          ? t('請填寫每個答案。', 'Complete each answer field.') : t('請先作答。', 'Enter or select an answer.');
        if (question.fields) host.querySelector('[data-field="' + draft.findIndex(value => !value.trim()) + '"]')?.focus();
        return;
      }
      if (key === 'option') draft = value;
      if (key === 'hint') hint = !hint;
      if (key === 'solution') showSolution = !showSolution;
      if (key === 'submit') {
        const response = question.options ? question.options[Number(draft)] : draft;
        submitted = root.ReviewMock.grade({source: 'upper', q: question}, response);
        if (question.retry && !attempted) {
          attempted = true;
          firstAttempts++;
          if (submitted) solved++;
        }
      }
      renderPractice();
      const focus = key === 'submit' ? (submitted ? 'new' : question.retry ? 'retry' : 'solution') : key;
      host.querySelector('[data-lab-action="' + focus + '"]' + (key === 'option' ? '[data-value="' + value + '"]' : ''))?.focus({preventScroll: true});
    } else if (section) {
      change(applyAction(key, value), recordsAction(key));
    }
  });

  function restoreInvalidNumber(node) {
    if (node.type !== 'number' || !node.dataset.labControl || (node.value !== '' && node.validity.valid)) return false;
    const group = node.closest('.upper-range');
    const range = group?.querySelector('input[type="range"]');
    const actual = range ? range.value : node.defaultValue;
    node.value = actual;
    if (group) {
      let notice = group.querySelector('[data-number-feedback]');
      if (!notice) {
        notice = document.createElement('small');
        notice.setAttribute('data-number-feedback','');
        notice.setAttribute('role','status');
        group.append(notice);
      }
      const increment = node.step && node.step !== 'any' ? node.step : '';
      notice.textContent = t('目前採用 '+actual+'。請輸入 '+node.min+' 至 '+node.max+' 之間的數值'+(increment?'，每格 '+increment:'')+'。',
        'Using '+actual+'. Enter a value from '+node.min+' to '+node.max+(increment?' in steps of '+increment:'')+'.');
    }
    return true;
  }
  function useControl(node) {
    if(playbackFrame)stopPlayback();
    if (restoreInvalidNumber(node)) return;
    const value = ['number', 'range'].includes(node.type) ? Number(node.value) : node.value;
    change(applyAction(node.dataset.labControl, value), recordsAction(node.dataset.labControl));
  }
  host.addEventListener('input', event => {
    const node = event.target;
    if (node.type === 'number') node.closest('.upper-range')?.querySelector('[data-number-feedback]')?.remove();
    if (node.hasAttribute('data-upper-answer')) {
      if (node.dataset.field !== undefined) draft[Number(node.dataset.field)] = node.value;
      else draft = node.value;
      const shownHint = question?.hintFor && host.querySelector('[data-practice-hint]');
      if (shownHint) {
        const copy = currentPracticeHint();
        shownHint.innerHTML = section.practiceText ? section.practiceText(labelText(copy)) : label(copy);
      }
    }
    else if (node.dataset.labControl && (node.type === 'range' || node.hasAttribute('data-lab-draft'))) {
      if(playbackFrame)stopPlayback();
      const typing = node.hasAttribute('data-lab-draft');
      const changed = applyAction(node.dataset.labControl, typing ? node.value : Number(node.value));
      if (!changed || changed === models[active]) return;
      const record = recordsAction(node.dataset.labControl);
      if (record && (typing ? !node.hasAttribute('data-edit-recorded') : !rangeDrag?.changed)) {
        previous.push(models[active]);
        if (previous.length > 100) previous.shift();
        next = [];
        if (typing) node.setAttribute('data-edit-recorded','');
      }
      if (!typing && rangeDrag) {
        rangeDrag.changed = true;
        rangeDrag.record = record;
      }
      models[active] = changed;
      renderModel(false, node);
    }
  });
  host.addEventListener('change', event => {
    const node = event.target;
    if (node.dataset.labControl && node.type !== 'range' && !node.hasAttribute('data-lab-draft')) useControl(node);
  });
  host.addEventListener('focusout', event => {
    restoreInvalidNumber(event.target);
    event.target.removeAttribute('data-edit-recorded');
  });

  host.addEventListener('keydown', event => {
    const node = event.target;
    if (node.hasAttribute('data-upper-answer') && event.key === 'Enter' && !event.isComposing) {
      event.preventDefault();
      if (event.repeat) return;
      host.querySelector('[data-lab-action="submit"]')?.click();
    } else if (node instanceof SVGElement && node.dataset.labAction && ['Enter', ' '].includes(event.key)) {
      event.preventDefault();
      node.dispatchEvent(new MouseEvent('click', {bubbles: true}));
    } else if (node.hasAttribute('data-lab-orbit') && section && currentModule().orbit) {
      const delta = {ArrowLeft:[-14,0],ArrowRight:[14,0],ArrowUp:[0,-14],ArrowDown:[0,14]}[event.key];
      if (delta) {
        event.preventDefault();
        change(currentModule().orbit(models[active], ...delta));
      } else if (event.key === 'Home') {
        event.preventDefault();
        change(applyAction('reset-camera'));
      }
    } else if (node.dataset.labPoint && currentModule().move) {
      const step = Number(node.dataset.step) || 4;
      const delta = {ArrowLeft: [-step, 0], ArrowRight: [step, 0], ArrowUp: [0, -step], ArrowDown: [0, step]}[event.key];
      if (!delta) return;
      const x = Number(node.dataset.x ?? node.getAttribute('cx')), y = Number(node.dataset.y ?? node.getAttribute('cy'));
      if (!Number.isFinite(x) || !Number.isFinite(y)) return;
      event.preventDefault();
      change(currentModule().move(models[active], node.dataset.labPoint, [x + delta[0], y + delta[1]]));
    }
  });
  host.addEventListener('touchstart', event => {
    // SVG graphics do not consistently honour touch-action on a handle alone.
    if (event.target.closest('[data-lab-point], [data-lab-orbit]') && event.cancelable) event.preventDefault();
  }, {passive: false});
  host.addEventListener('pointerdown', event => {
    const slider = event.target.closest('input[type="range"][data-lab-control]');
    if (slider && !rangeDrag) rangeDrag = {id: event.pointerId, original: models[active], redo: next, changed: false};
    if (!section || gesture || event.button !== 0) return;
    const point = event.target.closest('[data-lab-point]');
    const inverse = point?.ownerSVGElement?.getScreenCTM()?.inverse();
    const orbit = event.target.closest('[data-lab-orbit]');
    const original = models[active];
    if (inverse && currentModule().move) {
      gesture = {id:event.pointerId, key:point.dataset.labPoint, inverse, original, changed:false,
        tap:point.hasAttribute('data-lab-tap'),downX:event.clientX,downY:event.clientY};
      // Wide price tags slide along a ruler. Keep the initial grip under the
      // pointer, even when the teacher grabs the far edge of the tag.
      if (point.hasAttribute('data-lab-grip') && Number.isFinite(Number(point.dataset.x))) {
        gesture.gripX = new DOMPoint(event.clientX,event.clientY).matrixTransform(inverse).x - Number(point.dataset.x);
      }
    } else if (orbit && currentModule().orbit) {
      const transform = orbit.getScreenCTM()?.inverse();
      gesture = {id:event.pointerId, start:[event.clientX,event.clientY], transform, original, changed:false};
    } else return;
    host.setPointerCapture(event.pointerId);
  });
  host.addEventListener('pointermove', event => {
    if (gesture?.id !== event.pointerId) return;
    // Only a dual-purpose grip needs a small tolerance for a resting finger.
    if (gesture.tap && currentModule().tap && !gesture.dragging) {
      if (Math.hypot(event.clientX-gesture.downX,event.clientY-gesture.downY)<4) return;
      gesture.dragging = true;
    }
    let model;
    if (gesture.start) {
      const dx = event.clientX - gesture.start[0], dy = event.clientY - gesture.start[1];
      const local = gesture.transform ? new DOMPoint(dx, dy, 0, 0).matrixTransform(gesture.transform) : null;
      model = currentModule().orbit(gesture.original, dx, dy, local && [local.x, local.y]);
    } else {
      const {x, y} = new DOMPoint(event.clientX, event.clientY).matrixTransform(gesture.inverse);
      const module = currentModule();
      model = module.move(module.fromDragStart ? gesture.original : models[active], gesture.key, [x - (gesture.gripX ?? 0), y]);
    }
    if (!model || model === models[active]) return;
    gesture.changed = true;
    change(model, false);
  });
  function endGesture(event) {
    if (rangeDrag?.id === event.pointerId) {
      if (event.type === 'pointercancel' && rangeDrag.changed) {
        if (rangeDrag.record) {
          previous.pop();
          next = rangeDrag.redo;
        }
        change(rangeDrag.original, false);
      }
      rangeDrag = null;
    }
    if (gesture?.id !== event.pointerId) return;
    const {changed, original, key, inverse, tap, dragging} = gesture;
    gesture = null;
    if (event.type === 'pointercancel' || (tap && event.type !== 'pointerup')) {
      change(original, false);
      return;
    }
    const module = currentModule();
    if (inverse && (module.dropAt || (tap && !changed))) {
      const {x, y} = new DOMPoint(event.clientX, event.clientY).matrixTransform(inverse);
      if (module.dropAt?.(key, [x, y], original) === false) {
        change(original, false);
        return;
      }
      // Only marked surfaces interpret a tap as a destination. A drag already
      // updated the model on pointermove and receives just one history entry.
      if (tap && !changed && !dragging) {
        change(module.tap ? module.tap(original, key, [x, y]) : module.move(original, key, [x, y]));
        return;
      }
    }
    if (changed) {
      previous.push(original);
      if (previous.length > 100) previous.shift();
      next = [];
      renderModel(false);
    }
  }
  host.addEventListener('pointerup', endGesture);
  host.addEventListener('pointercancel', endGesture);
  host.addEventListener('lostpointercapture', endGesture);
  // Roll back any live preview before the host replaces the grip or changes activity.
  function cancelInteraction() {
    cancelDrag?.();
    for (const pending of [gesture,rangeDrag]) {
      if (!pending) continue;
      endGesture({pointerId:pending.id,type:'pointercancel'});
      if (host.hasPointerCapture(pending.id)) host.releasePointerCapture(pending.id);
    }
  }
  const cancelDrag = section && root.AlgebraDrag && root.AlgebraDrag.connect(host, {
    preview(key) { return currentModule().dragPreview?.(models[active], key); },
    target(from, to) {
      const module = currentModule();
      return from !== to && (module.canDrop?.(models[active], from, to) ?? true);
    },
    drop(from, to) {
      const module = currentModule(), state = models[active];
      if (!module.handleInvalidDrop && module.canDrop?.(state, from, to) === false) {
        const status = host.querySelector('[data-lab-invalid-drop]');
        if (status && module.invalidDrop) status.textContent = labelText(module.invalidDrop);
        return;
      }
      change(module.act(state, 'drop', from + '|' + to));
    }
  });
  if (section) {
    // A drag can replace the focused node, leaving keyboard focus on the document.
    // Give the pending mathematical action first use of Esc, before presentation exits.
    document.addEventListener('keydown', event => {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      if (gesture || rangeDrag || cancelDrag?.active()) {
        event.preventDefault();
        cancelInteraction();
        return;
      }
      const updated = currentModule().cancelSelection?.(models[active]);
      if (!updated || updated === models[active]) return;
      event.preventDefault();
      change(updated, false);
    }, true);
  }
  render();
})(globalThis);
