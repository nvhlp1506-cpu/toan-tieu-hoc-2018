const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = __dirname;
const storage = new Map();
const game = {coins: 500};
let clickHandler;
let renders = 0;
const context = vm.createContext({
  window: {},
  localStorage: {
    getItem: key => storage.get(key) || null,
    setItem: (key, value) => storage.set(key, value)
  },
  document: {addEventListener: (type, handler) => {if (type === 'click') clickHandler = handler;}},
  realmGame: () => game,
  realmSave: () => {},
  realmLevel: () => 10,
  setTimeout,
  clearTimeout,
  render: () => {renders++}
});
vm.runInContext(fs.readFileSync(path.join(root, 'characters-data.js'), 'utf8'), context);
vm.runInContext(fs.readFileSync(path.join(root, 'characters.js'), 'utf8'), context);
const call = expression => vm.runInContext(expression, context);
const click = dataset => clickHandler({target: {closest: () => ({dataset})}});
const goku = call("characterById('goku')");

click({previewCharacter: 'goku'});
assert.match(call("characterPage()"), /Goku Bản Năng Vô Cực/);
assert.equal(call("characterEvolutionStage(characterById('goku'))"), 0);
click({evolveCharacter: 'goku', evolveIndex: '0'});
assert.equal(game.coins, 500, 'Cannot evolve before unlocking the character');
click({unlockCharacter: 'goku'});
assert.equal(game.coins, 445);
click({evolveCharacter: 'goku', evolveIndex: '1'});
assert.equal(game.coins, 445, 'Cannot skip the first evolution');
click({evolveCharacter: 'goku', evolveIndex: '0'});
assert.equal(game.coins, 355);
assert.equal(call("characterForm(characterById('goku')).name"), 'Goku Super Saiyan Blue');
click({evolveCharacter: 'goku', evolveIndex: '1'});
assert.equal(game.coins, 205);
assert.equal(call("characterEvolutionStage(characterById('goku'))"), 2);
assert.equal(call("characterForm(characterById('goku')).name"), 'Goku Bản Năng Vô Cực');
click({activateForm: 'goku', formIndex: '-1'});
assert.equal(call("characterEvolutionStage(characterById('goku'))"), 0);
assert.equal(call("characterForm(characterById('goku')).name"), goku.name);
click({activateForm: 'goku', formIndex: '1'});
assert.equal(call("characterEvolutionStage(characterById('goku'))"), 2);
assert.ok(renders >= 5);

// Evolved forms must also change battle damage and defense.
const arenaCode = fs.readFileSync(path.join(root, 'arena.js'), 'utf8');
const skills = arenaCode.slice(arenaCode.indexOf('const ARENA_SKILLS'), arenaCode.indexOf('const ARENA_MONSTERS'));
const hit = arenaCode.slice(arenaCode.indexOf('function arenaHit'), arenaCode.indexOf('function answerArena'));
context.arenaStorage = () => ({upgrades: {power: 0}});
context.realmAward = () => {};
context.arenaVictory = () => {};
vm.runInContext(skills + hit, context);
function battle(correct = true, shield = 0) {
  context.arena = {
    skill: 'fire', turn: 0, cooldowns: {lightning: 0, heal: 0, ultimate: 0},
    combo: 0, monsterHp: 100, hp: 100, maxHp: 100, shield,
    boss: false, stage: 1, question: {answer: 1, explanation: ''}
  };
  call(`arenaHit(${correct})`);
  return {damage: context.arena.lastDamage, incoming: context.arena.lastIncoming, hp: context.arena.hp, shield: context.arena.shield};
}
assert.deepEqual(battle(), {damage: 30, incoming: 0, hp: 100, shield: 0});
assert.deepEqual(battle(false), {damage: 0, incoming: 12, hp: 88, shield: 0});
click({activateForm: 'goku', formIndex: '-1'});
assert.deepEqual(battle(), {damage: 24, incoming: 0, hp: 100, shield: 0});
assert.deepEqual(battle(false, 10), {damage: 0, incoming: 10, hp: 90, shield: 0});

for (const skin of call("CHARACTER_ROSTER.filter(c => ['pokemon','dragonball'].includes(c.category))")) {
  for (const form of [skin, ...skin.evolutions]) {
    assert.ok(fs.existsSync(path.join(root, form.img.replace(/^\.\//, ''))), `Missing ${form.name} art`);
  }
}
console.log('Evolution previews, unlock order, switching forms, and all Pokémon/Dragon Ball art passed.');
