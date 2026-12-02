const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, 'arena.js'), 'utf8');
const setup = source.slice(0, source.indexOf('function arenaBattleArea'));
const topicCounts = {1:5,2:5,3:6,4:5,5:6};
const context = vm.createContext({
  grade: 1,
  STAGES_PER_GRADE: 100,
  gradeById: id => ({topics: Array.from({length: topicCounts[id]}, (_, i) => [`topic-${i}`, `Chủ đề ${i}`])}),
  localStorage: {getItem: () => null, setItem: () => {}},
  window: {}
});
vm.runInContext(setup, context);
const result = vm.runInContext(`({
  total: arenaTotal(1),
  firstBoss: arenaBoss(1, 5),
  finalBoss: arenaBoss(1, 100),
  firstTopic: arenaTopic(1, 1)[0],
  lastTopic: arenaTopic(1, 100)[0],
  firstStage: createArenaStage(1).maxMonster,
  lastStage: createArenaStage(100).maxMonster,
  chapterOne: (arena = createArenaStage(1), arenaStageButtons()),
  chapterTen: (arenaChapter = 10, arenaStageButtons())
})`, context);
assert.equal(result.total, 100);
assert.equal(result.firstBoss, true);
assert.equal(result.finalBoss, true);
assert.equal(result.firstTopic, 'topic-0');
assert.equal(result.lastTopic, 'topic-4');
assert.ok(result.lastStage <= 225, 'Boss strength should remain playable in later stages');
assert.equal((result.chapterOne.match(/class="arena-stage-button/g) || []).length, 10);
assert.equal((result.chapterTen.match(/class="arena-stage-button/g) || []).length, 10);
assert.ok(result.chapterTen.includes('data-stage="100"'));
for (const [gradeId,count] of Object.entries(topicCounts)) {
  const topics = vm.runInContext(`Array.from({length:100},(_,i)=>arenaTopic(${gradeId},i+1)[0])`, context);
  assert.equal(new Set(topics).size,count,`Grade ${gradeId} must cover every topic`);
  assert.ok(topics.slice(0,10).every(topic=>topic==='topic-0'),`Grade ${gradeId} must begin with foundations`);
  assert.equal(new Set(topics.slice(90)).size,count,`Grade ${gradeId} must end with a mixed review`);
  for(let stage=1;stage<=90;stage++){
    const introduced=vm.runInContext(`arenaIntroducedTopics(${gradeId},${stage})`,context);
    assert.ok(Number(topics[stage-1].split('-')[1])<introduced,`Grade ${gradeId} stage ${stage} introduces material too early`);
  }
}
const autoSkill = (state) => vm.runInContext(`arena=${JSON.stringify(state)};arenaAutoSkill()`,context);
const base = {combo:0,cooldowns:{lightning:0,heal:0,ultimate:0},hp:100,maxHp:100,shield:20,turn:1,monsterHp:100,lastUsedSkill:'fire'};
assert.equal(autoSkill({...base,combo:3}),'ultimate');
assert.equal(autoSkill({...base,hp:65}),'heal');
assert.equal(autoSkill({...base,turn:2,shield:0}),'heal');
assert.equal(autoSkill(base),'lightning');
assert.equal(autoSkill({...base,lastUsedSkill:'lightning'}),'fire');
assert.equal(autoSkill({...base,cooldowns:{...base.cooldowns,lightning:1}}),'fire');
const saved = {};
let practiceRecords = {};
let game = {xp:0,coins:0};
const practiceContext = vm.createContext({
  grade: 1,
  STAGES_PER_GRADE: 100,
  gradeById: () => ({topics: [['topic-0','Số đến 100']]}),
  localStorage: {
    getItem: key => saved[key] || null,
    setItem: (key,value) => {saved[key] = value}
  },
  window: {MathQuestionBank:{remaining:()=>100},scrollTo:()=>{}},
  data: () => practiceRecords,
  save: value => {practiceRecords = value},
  realmGame: () => game,
  realmSave: value => {game = value},
  render: () => {}
});
vm.runInContext(setup, practiceContext);
vm.runInContext(`startArenaPractice('topic-0'); arena.turn=3; arena.correct=2; arenaVictory()`, practiceContext);
const practice = vm.runInContext(`({mode:arenaTab,topic:arena.practiceTopic,records:data(),xp:realmGame().xp,unlocked:arenaUnlocked(1),cleared:arenaCleared(1).length})`, practiceContext);
assert.equal(practice.mode, 'practice');
assert.equal(practice.topic, 'topic-0');
assert.equal(practice.records['topic-0'].sessions, 1);
assert.equal(practice.records['topic-0'].correct, 2);
assert.equal(practice.records['topic-0'].questions, 3);
assert.equal(practice.xp, 18);
assert.equal(practice.unlocked, 1, 'Free practice must not unlock journey stages');
assert.equal(practice.cleared, 0);
console.log('Verified 500 curriculum stages, progressive topic coverage, varied automatic spells, and practice isolation.');
