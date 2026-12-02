const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function makeElement(id = '', tagName = 'DIV') {
  const listeners = new Map();
  const attrs = new Map();
  const el = {
    id,
    tagName,
    hidden: false,
    disabled: false,
    textContent: '',
    value: '',
    dataset: {},
    style: {},
    classList: {
      _set: new Set(),
      add(c) { this._set.add(c); },
      remove(c) { this._set.delete(c); },
      toggle(c, on) { if (on === undefined) { if (this._set.has(c)) this._set.delete(c); else this._set.add(c); } else if (on) this._set.add(c); else this._set.delete(c); },
      contains(c) { return this._set.has(c); }
    },
    _innerHTML: '',
    children: [],
    offsetParent: {},
    get innerHTML() { return this._innerHTML; },
    set innerHTML(val) {
      this._innerHTML = String(val);
      this._buttons = null;
    },
    get attributes() { return attrs; },
    setAttribute(k, v) { attrs.set(k, String(v)); },
    getAttribute(k) { return attrs.get(k) ?? null; },
    hasAttribute(k) { return attrs.has(k); },
    removeAttribute(k) { attrs.delete(k); },
    addEventListener(type, fn) {
      if (!listeners.has(type)) listeners.set(type, []);
      listeners.get(type).push(fn);
    },
    focus() {
      if (this._doc) this._doc.activeElement = this;
    },
    contains(other) {
      return other === this || (this._childrenList && this._childrenList.includes(other));
    },
    closest() { return null; },
    prepend() {},
    insertAdjacentHTML() {},
    querySelector(sel) {
      return this.querySelectorAll(sel)[0] || null;
    },
    querySelectorAll(sel) {
      if (!this._innerHTML) return [];
      const out = [];
      if (sel.includes('data-answer')) {
        const rx = /<button[^>]*data-answer="(\d+)"[^>]*>(?:<span[^>]*>[A-D]<\/span><span>([^<]+)<\/span>|([^<]+))<\/button>/g;
        let m;
        while ((m = rx.exec(this._innerHTML))) {
          const btn = makeElement('', 'BUTTON');
          btn.dataset.answer = m[1];
          btn.textContent = m[2] || m[3] || '';
          btn._doc = this._doc;
          out.push(btn);
        }
        return out;
      }
      if (sel === '[role="dialog"]') {
        if (this._innerHTML.includes('role="dialog"')) {
          const dlg = makeElement('dialog', 'DIV');
          dlg._innerHTML = this._innerHTML;
          dlg._doc = this._doc;
          return [dlg];
        }
        return [];
      }
      if (sel.includes('.answer-button') || sel.includes('button:not')) {
        const list = [];
        const addBtn = (cls, extra = {}) => {
          const b = makeElement('', 'BUTTON');
          b.className = cls;
          b._doc = this._doc;
          Object.assign(b, extra);
          list.push(b);
        };
        if (this._innerHTML.includes('data-close')) addBtn('close-button', { dataset: { close: '' } });
        for (const aBtn of this.querySelectorAll('[data-answer]')) list.push(aBtn);
        if (this._innerHTML.includes('id="quizNext"') && !this._innerHTML.includes('id="quizNext" hidden')) {
          addBtn('quiz-next', { id: 'quizNext' });
        }
        if (sel.includes('.answer-button')) {
          return list.filter(b => b.dataset && b.dataset.answer !== undefined);
        }
        return list;
      }
      return out;
    }
  };
  return el;
}

function createHarness(withAdventure = true) {
  const storage = new Map();
  const docListeners = new Map();
  const mainContent = makeElement('mainContent', 'MAIN');
  const quizOverlay = makeElement('quizOverlay', 'DIV');
  quizOverlay.hidden = true;
  const breadcrumbText = makeElement('breadcrumbText', 'STRONG');
  const sidebarGrades = makeElement('sidebarGrades', 'DIV');
  const triggerButton = makeElement('triggerBtn', 'BUTTON');

  const elements = new Map([
    ['#mainContent', mainContent],
    ['#quizOverlay', quizOverlay],
    ['#breadcrumbText', breadcrumbText],
    ['#sidebarGrades', sidebarGrades],
    ['#feedbackArea', makeElement('feedbackArea', 'DIV')],
    ['#quizNext', makeElement('quizNext', 'BUTTON')]
  ]);

  const doc = {
    body: { style: {} },
    activeElement: triggerButton,
    contains(el) { return el === triggerButton || el === mainContent || el === quizOverlay; },
    querySelector(sel) {
      if (sel === '#feedbackArea') {
        const fa = elements.get('#feedbackArea');
        return fa;
      }
      if (sel === '#quizNext') return elements.get('#quizNext');
      return elements.get(sel) || null;
    },
    querySelectorAll(sel) {
      if (sel === '[data-answer]') return quizOverlay.querySelectorAll('[data-answer]');
      return [];
    },
    getElementById(id) { return elements.get(`#${id}`) || null; },
    createElement(tag) { return makeElement('', tag.toUpperCase()); },
    addEventListener(type, fn) {
      if (!docListeners.has(type)) docListeners.set(type, []);
      docListeners.get(type).push(fn);
    }
  };
  mainContent._doc = doc;
  quizOverlay._doc = doc;
  triggerButton._doc = doc;
  triggerButton.closest = () => triggerButton;

  const ctx = vm.createContext({
    window: {
      scrollTo() {},
      QuestionVisuals: { renderFor: () => '<div class="qv-box"></div>' }
    },
    document: doc,
    localStorage: {
      getItem: k => (storage.has(k) ? storage.get(k) : null),
      setItem: (k, v) => storage.set(k, String(v)),
      removeItem: k => storage.delete(k)
    },
    setTimeout,
    clearTimeout,
    console
  });
  ctx.window.document = doc;
  ctx.window.localStorage = ctx.localStorage;

  vm.runInContext(fs.readFileSync(path.join(__dirname, 'question-bank.js'), 'utf8'), ctx);
  ctx.window.selectedCharacter = () => ({ id: 'star', name: 'Học Đồ Tinh Tú', img: './assets/characters/star.png' });
  ctx.window.characterImage = () => './assets/characters/star.png';
  ctx.selectedCharacter = ctx.window.selectedCharacter;
  ctx.characterImage = ctx.window.characterImage;
  vm.runInContext(fs.readFileSync(path.join(__dirname, 'app.js'), 'utf8'), ctx);
  if (withAdventure) {
    vm.runInContext(fs.readFileSync(path.join(__dirname, 'adventure.js'), 'utf8'), ctx);
  }

  function clickButton(dataset = {}, extra = {}) {
    const btn = makeElement(extra.id || '', 'BUTTON');
    btn.dataset = dataset;
    btn.textContent = extra.textContent || '';
    btn.closest = s => (s === 'button' ? btn : null);
    for (const fn of docListeners.get('click') || []) {
      fn({ target: btn });
    }
  }

  function pressKey(key, shiftKey = false) {
    let prevented = false;
    for (const fn of docListeners.get('keydown') || []) {
      fn({ key, shiftKey, preventDefault() { prevented = true; } });
    }
    return prevented;
  }

  return { ctx, storage, doc, quizOverlay, triggerButton, clickButton, pressKey };
}

for (const mode of [false, true]) {
  const modeLabel = mode ? 'app.js + adventure.js' : 'app.js standalone';

  // Legacy progress + 0, 1, 4, 5 remaining cases
  for (const rem of [0, 1, 4, 5]) {
    const h = createHarness(mode);
    const topic = 'g1-shapes';
    const totalCount = h.ctx.window.MathQuestionBank.counts[topic];
    h.storage.set(`vqt-bank-cursor-${topic}`, String(totalCount - rem));
    h.storage.set('vtn-progress', JSON.stringify({ [topic]: { sessions: 2, correct: 8, questions: 10 }, 'g1-add': { sessions: 1, correct: 5, questions: 5 } }));
    h.doc.activeElement = h.triggerButton;

    h.ctx.openQuiz(topic);
    assert.equal(h.quizOverlay.hidden, false, `${modeLabel} rem=${rem}: overlay should open`);

    if (rem === 0) {
      assert.ok(h.quizOverlay.innerHTML.includes('hết chủ đề'), `${modeLabel} rem=0: expected exhausted notice`);
      assert.equal(h.ctx.window.MathQuestionBank.remaining(topic), 0);
      // Escape should close notice dialog and restore focus to triggerButton
      const prev = h.pressKey('Escape');
      assert.equal(prev, true, `${modeLabel} rem=0: Escape should be handled on notice dialog`);
      assert.equal(h.quizOverlay.hidden, true);
      assert.equal(h.doc.activeElement, h.triggerButton, `${modeLabel} rem=0: focus should restore to trigger`);
      const saved = JSON.parse(h.storage.get('vtn-progress'));
      assert.equal(saved[topic].sessions, 2);
      assert.equal(saved[topic].questions, 10);
      continue;
    }

    assert.ok(h.quizOverlay.innerHTML.includes(`1 / ${rem}`) || h.quizOverlay.innerHTML.includes(`1/${rem}`),
      `${modeLabel} rem=${rem}: expected 1/${rem} counter in dialog`);
    assert.equal(h.ctx.window.MathQuestionBank.remaining(topic), rem,
      `${modeLabel} rem=${rem}: opening quiz must NOT consume questions before answering`);

    // Answer every question in this round
    for (let step = 0; step < rem; step++) {
      const activeQuiz = vm.runInContext('quiz', h.ctx);
      const q = activeQuiz.questions[activeQuiz.index];
      const ansIdx = q.options.indexOf(q.answer);
      h.clickButton({ answer: String(ansIdx) }, { textContent: q.answer });
      if (step < rem - 1) {
        h.clickButton({}, { id: 'quizNext' });
      } else {
        h.clickButton({}, { id: 'quizNext' });
      }
    }

    assert.equal(h.ctx.window.MathQuestionBank.remaining(topic), 0, `${modeLabel} rem=${rem}: all ${rem} questions consumed after answering`);
    assert.ok(h.quizOverlay.innerHTML.includes(`${rem}/${rem}`), `${modeLabel} rem=${rem}: result should show ${rem}/${rem}`);

    const saved = JSON.parse(h.storage.get('vtn-progress'));
    assert.equal(saved[topic].sessions, 3, `${modeLabel} rem=${rem}: sessions incremented`);
    assert.equal(saved[topic].questions, 10 + rem, `${modeLabel} rem=${rem}: saved exact question count`);
    assert.equal(saved[topic].correct, 8 + rem, `${modeLabel} rem=${rem}: saved exact correct count`);
    assert.equal(saved['g1-add'].questions, 5, `${modeLabel}: unrelated saved progress preserved`);

    h.clickButton({ close: '' });
    assert.equal(h.quizOverlay.hidden, true);
    assert.equal(h.doc.activeElement, h.triggerButton, `${modeLabel} rem=${rem}: focus restored after closing result`);
  }

  // Test open then close immediately (0 consumed) and answer 2 then close mid-round (2 consumed)
  {
    const h = createHarness(mode);
    const topic = 'g1-add';
    const initialRem = h.ctx.window.MathQuestionBank.remaining(topic);
    h.doc.activeElement = h.triggerButton;
    h.ctx.openQuiz(topic);
    h.clickButton({ close: '' });
    assert.equal(h.ctx.window.MathQuestionBank.remaining(topic), initialRem, `${modeLabel}: exit without answering preserves all questions`);

    h.ctx.openQuiz(topic);
    for (let i = 0; i < 2; i++) {
      const q = vm.runInContext('quiz', h.ctx).questions[i];
      const idx = q.options.indexOf(q.answer);
      h.clickButton({ answer: String(idx) }, { textContent: q.answer });
      if (i === 0) h.clickButton({}, { id: 'quizNext' });
    }
    h.pressKey('Escape');
    assert.equal(h.quizOverlay.hidden, true);
    assert.equal(h.ctx.window.MathQuestionBank.remaining(topic), initialRem - 2, `${modeLabel}: closing after 2 answers consumes exactly 2`);
    const saved = JSON.parse(h.storage.get('vtn-progress') || '{}');
    assert.equal(saved[topic], undefined, `${modeLabel}: exiting mid-round does not record finished session`);
  }

  // Test bank temporarily unavailable
  {
    const h = createHarness(mode);
    h.ctx.window.MathQuestionBank = null;
    h.ctx.openQuiz('g1-add');
    assert.equal(h.quizOverlay.hidden, false, `${modeLabel}: unavailable bank opens notice dialog`);
    assert.ok(h.quizOverlay.innerHTML.includes('tạm thời') || h.quizOverlay.innerHTML.includes('chưa sẵn sàng'),
      `${modeLabel}: expected unavailable notice`);
    h.pressKey('Escape');
    assert.equal(h.quizOverlay.hidden, true);
  }
}

console.log('Verified topic practice exhaustion, short rounds (1/4), mid-round exit preservation, unavailable bank, legacy progress, and dialog focus/Escape across app.js & adventure.js.');
