const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = __dirname;
const storage = new Map();
const appSource = fs.readFileSync(path.join(root, 'app.js'), 'utf8');
const gradesSetup = appSource.slice(0, appSource.indexOf('const $ ='));

const context = vm.createContext({
  window: {},
  localStorage: {
    getItem: key => storage.get(key) || null,
    setItem: (key, value) => storage.set(key, value)
  },
  grade: 1,
  view: 'home',
  render: () => {}
});

vm.runInContext(fs.readFileSync(path.join(root, 'question-bank.js'), 'utf8'), context);
vm.runInContext(gradesSetup, context);
vm.runInContext('const gradeById = id => GRADES.find(g => g.id === id) || GRADES[0];', context);
vm.runInContext(fs.readFileSync(path.join(root, 'exam.js'), 'utf8'), context);

const exam = context.window.MathExam;
const bank = context.window.MathQuestionBank;
assert.ok(exam, 'window.MathExam must be defined');

// 1. Test all 15 combinations (5 grades x 3 modes)
for (let g = 1; g <= 5; g++) {
  for (const mode of ['midterm', 'final', 'levelup']) {
    const session = exam.createSession(g, mode);
    const expectedCount = mode === 'midterm' ? 10 : (mode === 'levelup' && g === 5) ? 20 : 15;
    assert.equal(session.questions.length, expectedCount, `Grade ${g} ${mode} question count`);
    assert.equal(session.answers.length, expectedCount);
    assert.equal(session.status, 'active');

    const ids = new Set(session.questions.map(q => q.id));
    assert.equal(ids.size, expectedCount, `Grade ${g} ${mode} must have unique question IDs`);

    const topicGrades = new Set(session.questions.map(q => q.topicGrade));
    if (mode === 'midterm' || mode === 'final') {
      assert.deepEqual([...topicGrades], [g], `Grade ${g} ${mode} must stay within grade ${g}`);
    } else if (g < 5) {
      assert.ok(topicGrades.has(g) && topicGrades.has(g + 1), `Level-up grade ${g} must include grade ${g} and ${g + 1}`);
    } else {
      assert.ok(topicGrades.has(5) && topicGrades.has(4), 'Level-up grade 5 must include grade 5 and grade 4');
    }
  }
}

// 2. Test grading, score10 rounding, topic breakdown, and storage history
const sample = exam.createSession(3, 'final');
sample.remainingSeconds = sample.durationSeconds - 125;
sample.questions.forEach((q, idx) => {
  const correctIdx = q.options.indexOf(q.answer);
  assert.ok(correctIdx >= 0);
  // Answer first 12 correctly, last 3 wrongly
  sample.answers[idx] = idx < 12 ? correctIdx : (correctIdx + 1) % 4;
});
const result = exam.gradeSession(sample);
assert.equal(result.correct, 12);
assert.equal(result.total, 15);
assert.equal(result.score10, 8);
assert.equal(result.rank.label, 'Giỏi');
assert.equal(result.elapsedSeconds, 125);
assert.equal(result.topicBreakdown.reduce((sum, t) => sum + t.total, 0), 15);
assert.equal(result.topicBreakdown.reduce((sum, t) => sum + t.correct, 0), 12);

const saved = exam.saveExamResult(sample, result);
assert.equal(saved.best['3-final'], 8);
assert.equal(saved.history.length, 1);
assert.equal(saved.history[0].score10, 8);

// 3. Test fallback when a topic cursor is exhausted in MathQuestionBank
for (const topic of ['g1-numbers', 'g1-add', 'g1-shapes']) {
  storage.set(`vqt-bank-cursor-${topic}`, String(bank.counts[topic]));
}
const exhaustedSession = exam.createSession(1, 'midterm');
assert.equal(exhaustedSession.questions.length, 10);
assert.equal(new Set(exhaustedSession.questions.map(q => q.id)).size, 10);

console.log('Verified all 15 exam combinations, level-up cross-grade coverage, grading, history, and exhausted-bank fallback.');
