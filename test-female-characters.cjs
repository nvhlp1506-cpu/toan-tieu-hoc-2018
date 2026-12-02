const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const storage = new Map();
const game = {coins: 200};
let clickHandler;
const context = vm.createContext({
  window: {},
  localStorage: {
    getItem: key => storage.get(key) || null,
    setItem: (key, value) => storage.set(key, value)
  },
  document: {addEventListener: (name, handler) => {if (name === 'click') clickHandler = handler;}},
  realmGame: () => game,
  realmSave: () => {},
  realmLevel: () => 1,
  render: () => {},
  setTimeout, clearTimeout
});
for (const file of ['characters-data.js', 'female-characters.js', 'characters.js']) {
  vm.runInContext(fs.readFileSync(path.join(__dirname, file), 'utf8'), context);
}
const run = code => vm.runInContext(code, context);
const click = dataset => clickHandler({target: {closest: () => ({dataset})}});
const girls = run("CHARACTER_ROSTER.filter(c => c.gender === 'female')");
assert.equal(girls.length, 6);
assert.equal(new Set(girls.map(girl => girl.id)).size, 6);
for (const girl of girls) {
  assert.ok(fs.existsSync(path.join(__dirname, girl.img.replace(/^\.\//, ''))), girl.img);
  const art = fs.readFileSync(path.join(__dirname, girl.img.replace(/^\.\//, '')));
  assert.equal(art.toString('ascii', 1, 4), 'PNG');
  assert.equal(art[25], 6, `${girl.id}: image needs alpha transparency`);
  assert.deepEqual(Object.keys(context.window.GameFemaleCharacters.moves[girl.id]), ['fire','lightning','heal','ultimate']);
}
assert.ok(run("characterRead().owned.includes('luna') && characterRead().owned.includes('lyra')"));
click({characterFilter:'female'});
assert.equal(run('characterRead().preview'), 'luna');
const page = run('characterPage()');
assert.equal((page.match(/data-preview-character="/g) || []).length, 6);
click({activateForm:'luna',formIndex:'-1'});
assert.equal(run('selectedCharacter().id'), 'luna');
click({unlockCharacter:'mira'});
assert.equal(run('selectedCharacter().id'), 'mira');
assert.equal(game.coins, 160);
console.log('Verified six female heroes, transparent artwork, four moves each, filtering, starter access, and battle selection.');
