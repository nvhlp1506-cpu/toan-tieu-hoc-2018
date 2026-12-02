const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const context = vm.createContext({
  window: {},
  localStorage: { getItem: () => null, setItem: () => {} }
});

vm.runInContext(fs.readFileSync(path.join(__dirname, 'question-bank.js'), 'utf8'), context);
vm.runInContext(fs.readFileSync(path.join(__dirname, 'question-visuals.js'), 'utf8'), context);

const bank = context.window.MathQuestionBank;
const visuals = context.window.QuestionVisuals;
assert.ok(visuals && typeof visuals.renderFor === 'function');

const checks = [
  ['g1-shapes', 0, '<polygon', 'g1-shapes SVG'],
  ['g1-measure', 2, '<circle', 'g1-measure whole-hour analog clock SVG'],
  ['g1-measure', 0, '', 'g1-measure cm question has no clock'],
  ['g2-measure', 3, '<circle', 'g2-measure quarter/half-hour analog clock SVG'],
  ['g3-time', 0, '<circle', 'g3-time analog clock SVG'],
  ['g3-time', 1, '', 'g3-time unit conversion has no clock'],
  ['g3-fractions', 0, '<rect', 'g3-fractions bar SVG'],
  ['g3-perimeter', 0, '<rect', 'g3-perimeter rectangle SVG'],
  ['g3-perimeter', 1, '<rect', 'g3-perimeter square SVG'],
  ['g4-geometry', 1, 'stroke-dasharray', 'g4-geometry parallelogram height SVG'],
  ['g5-volume', 0, '<polygon', 'g5-volume 3D box SVG'],
  ['g5-volume', 1, 'stroke-dasharray', 'g5-volume trapezoid SVG'],
  ['g2-data', 0, 'qv-chart', 'g2-data bar chart SVG'],
  ['g3-data', 0, 'qv-chart', 'g3-data bar chart SVG'],
  ['g5-data', 0, 'qv-chart', 'g5-data bar chart SVG'],
  ['g5-data', 1, '<path d="M58,58', 'g5-data pie chart SVG']
];

for (const [topic, index, expectedSnippet, label] of checks) {
  const q = bank.at(topic, index);
  const html = visuals.renderFor(q);
  if (expectedSnippet === '') {
    assert.equal(html, '', label);
  } else {
    assert.ok(html.includes('<svg') && html.includes(expectedSnippet), `${label}: got ${html}`);
  }
}

console.log(`Verified ${checks.length} question visual SVG cases across shapes, clocks, fractions, geometry, and charts.`);
