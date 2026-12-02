/* Đấu trường độc lập: mỗi câu trả lời điều khiển một lượt chiến đấu. */
const ARENA_SKILLS = {
  fire:{damage:24,cooldown:0,desc:'Đòn cơ bản · 24 sát thương'},
  lightning:{damage:42,cooldown:2,desc:'Đòn mạnh · 42 sát thương'},
  heal:{damage:8,cooldown:2,desc:'Hồi máu và tạo khiên'},
  ultimate:{damage:70,cooldown:3,desc:'Tuyệt chiêu · cần 3 đòn đúng'}
};
const ARENA_MONSTERS=[
  ['bong-dem-tim.png','Bóng Tím Tinh Nghịch','shadow'],
  ['su-tu-lua.png','Sư Tử Lửa Tí Hon','fire'],
  ['cua-dai-duong.png','Cua Đại Dương','water'],
  ['yeu-tinh-dong-ho.png','Yêu Tinh Đồng Hồ','clock'],
  ['cu-tuyet.png','Cú Tuyết Pha Lê','ice'],
  ['rong-nham-thach.png','Rồng Nham Thạch','magma']
];
const arenaStorage=()=>{try{return {...{grades:{},upgrades:{hp:0,power:0}},...JSON.parse(localStorage.getItem('vqt-arena')||'{}')}}catch{return {grades:{},upgrades:{hp:0,power:0}}}};
const arenaSave=s=>{try{localStorage.setItem('vqt-arena',JSON.stringify(s))}catch{}};
const ARENA_STAGES_PER_GRADE=STAGES_PER_GRADE;
const ARENA_STAGES_PER_CHAPTER=10;
const arenaTotal=()=>ARENA_STAGES_PER_GRADE;
const arenaUnlocked=g=>Math.min(arenaTotal(g),Math.max(1,arenaStorage().grades?.[g]?.unlocked||1));
const arenaCleared=g=>arenaStorage().grades?.[g]?.cleared||[];
const ARENA_CURRICULUM_SPREAD=[0,0,-1,0,0,-1,-2,0,-1,0];
const arenaIntroducedTopics=(g,stage)=>{
  const count=gradeById(g).topics.length;
  const chapter=Math.floor((stage-1)/ARENA_STAGES_PER_CHAPTER);
  return Math.min(count,1+Math.ceil(chapter*(count-1)/6));
};
const arenaTopic=(g,stage)=>{
  const topics=gradeById(g).topics;
  const chapter=Math.floor((stage-1)/ARENA_STAGES_PER_CHAPTER);
  if(chapter===9)return topics[(stage-91)%topics.length];
  const newest=arenaIntroducedTopics(g,stage)-1;
  const offset=ARENA_CURRICULUM_SPREAD[(stage-1)%ARENA_STAGES_PER_CHAPTER];
  return topics[offset===-2?0:Math.max(0,newest+offset)];
};
const arenaBoss=(g,stage)=>stage%5===0||stage===arenaTotal(g);
let arena=null;
let arenaChapter=1;
let arenaTab='journey';
let journeyArena=null;
let practiceArena=null;
const activeArenaTopic=()=>arena?.practice?gradeById(grade).topics.find(t=>t[0]===arena.practiceTopic):arenaTopic(grade,arena.stage);

function showArenaTab(mode){
  if(mode!=='journey'&&mode!=='practice')return;
  if(arena?.advanceTimer)clearTimeout(arena.advanceTimer);
  if(arenaTab==='journey')journeyArena=arena;
  else practiceArena=arena;
  arenaTab=mode;
  arena=mode==='journey'?journeyArena:practiceArena;
  view='play';render();window.scrollTo(0,0);
}
function showArenaTopics(){
  if(arena?.advanceTimer)clearTimeout(arena.advanceTimer);
  arenaTab='practice';practiceArena=null;arena=null;view='play';render();window.scrollTo(0,0);
}
function startArenaPractice(key){
  const topic=gradeById(grade).topics.find(t=>t[0]===key);
  if(!topic||!window.MathQuestionBank?.remaining(key))return;
  if(arena?.advanceTimer)clearTimeout(arena.advanceTimer);
  if(arenaTab==='journey')journeyArena=arena;
  arenaTab='practice';arena=createArenaStage(1);
  arena.practice=true;arena.practiceTopic=key;arena.boss=false;
  arena.maxMonster=100;arena.monsterHp=100;
  arena.message=`Luyện tự do: ${topic[1]}. Trả lời đúng để đánh trúng quái vật!`;
  practiceArena=arena;view='play';render();window.scrollTo(0,0);
}

function createArenaStage(stage){const save=arenaStorage(),maxHp=100+(save.upgrades?.hp||0)*20,boss=arenaBoss(grade,stage),maxMonster=boss?165+Math.min(stage,20)*3:80+Math.min(stage,20)*2;return {grade,stage,boss,mode:'choose',maxHp,hp:maxHp,maxMonster,monsterHp:maxMonster,shield:0,combo:0,turn:0,correct:0,cooldowns:{lightning:0,heal:0,ultimate:0},skill:null,question:null,seen:new Set(),message:'Trả lời đúng: đánh trúng và không mất máu. Trả lời sai: quái vật phản công!',resultSaved:false};}
function startArenaStage(stage){const proReady=typeof window==='undefined'||!window.AuthGate||window.AuthGate.isPro();if(!proReady&&stage>10){window.AuthGate.openUpgradeModal?.();return}if(stage<1||stage>arenaUnlocked(grade))return;if(arena?.advanceTimer)clearTimeout(arena.advanceTimer);arenaTab='journey';arena=createArenaStage(stage);journeyArena=arena;arenaChapter=Math.ceil(stage/ARENA_STAGES_PER_CHAPTER);view='play';render();window.scrollTo(0,0);}
function arenaQuestion(){const key=activeArenaTopic()[0],q=makeQuizQuestion(key);if(q)arena.seen.add(q.id);return q;}
function chooseArenaSkill(key){if(!arena||arena.mode!=='choose'||!ARENA_SKILLS[key]||arena.cooldowns[key]>0||(key==='ultimate'&&arena.combo<3))return;const question=arena.question||arenaQuestion();if(!question){arena.mode='exhausted';arena.message='Em đã luyện hết câu hỏi mới của chủ đề này. Hãy chọn chủ đề khác để tiếp tục!';render();return}arena.skill=key;arena.lastUsedSkill=key;arena.question=question;arena.mode='question';arena.lastDamage=0;arena.lastIncoming=0;arena.message=`${characterMoves()[key].name} đã sẵn sàng. Giải đúng để thi triển!`;render();}
function arenaAutoSkill(){
  if(arena.combo>=3&&arena.cooldowns.ultimate===0)return 'ultimate';
  if(arena.cooldowns.heal===0&&arena.monsterHp>25&&
    (arena.hp<=arena.maxHp-22||(arena.shield<10&&arena.turn>=2&&arena.turn%3===2)))return 'heal';
  if(arena.cooldowns.lightning===0&&arena.lastUsedSkill!=='lightning')return 'lightning';
  return 'fire';
}
function arenaHit(correct){const skill=ARENA_SKILLS[arena.skill],move=characterMoves()[arena.skill],upgrade=arenaStorage().upgrades?.power||0,evolution=characterEvolutionStage(selectedCharacter());arena.turn++;for(const key of ['lightning','heal','ultimate'])arena.cooldowns[key]=Math.max(0,arena.cooldowns[key]-1);let damage=0;
  if(correct){arena.combo++;arena.correct++;damage=Math.round((skill.damage+upgrade*7+Math.min(12,(arena.combo-1)*3))*(1+evolution*.12));arena.monsterHp=Math.max(0,arena.monsterHp-damage);if(arena.skill==='heal'){arena.shield+=18+evolution*4;arena.hp=Math.min(arena.maxHp,arena.hp+Math.round(28*(1+evolution*.1)))}if(skill.cooldown)arena.cooldowns[arena.skill]=skill.cooldown;arena.lastMove=move;if(arena.skill==='ultimate')arena.combo=0;arena.message=`Chính xác! ${move.shout||move.name} Gây ${damage} sát thương${arena.combo>1?` · chuỗi ${arena.combo} đòn`:''}.`;
  }else{arena.combo=0;arena.message=`Chưa đúng! Đáp án là ${arena.question.answer}. ${arena.question.explanation}`;}
  arena.lastDamage=damage;arena.lastCorrect=correct;realmAward(correct);
  if(arena.monsterHp<=0){arena.mode='victory';arenaVictory();return;}
  const rawIncoming=correct?0:(arena.boss?27:20)+Math.floor(Math.min(arena.stage,20)/3)*2;
  const incoming=Math.max(0,rawIncoming-evolution*4);
  const absorbed=Math.min(arena.shield,incoming);arena.shield-=absorbed;arena.lastIncoming=incoming-absorbed;arena.hp=Math.max(0,arena.hp-arena.lastIncoming);
  arena.message+=correct?' Quái vật bị choáng, em không mất máu.':` ${arena.boss?'Boss':'Quái vật'} phản công ${rawIncoming} sát thương${evolution?`; tiến hóa giảm ${rawIncoming-incoming}`:''}${absorbed?`; khiên chặn ${absorbed}`:''}.`;
  arena.mode=arena.hp<=0?'defeat':'feedback';
}
function answerArena(index){if(!arena||arena.mode!=='question')return;const q=arena.question;if(index<0||index>=q.options.length)return;const correct=q.options[index]===q.answer;arenaHit(correct);window.SoundFX?.play(arena.mode==='victory'?'victory':correct?'correct':'wrong');render();if(correct&&arena.mode==='feedback'){const currentArena=arena,currentTurn=arena.turn;arena.advanceTimer=setTimeout(()=>{if(arena!==currentArena||arena.mode!=='feedback'||arena.turn!==currentTurn)return;arena.advanceTimer=null;arena.mode='choose';arena.question=null;arena.skill=null;arena.message='Câu tiếp theo đã sẵn sàng!';if(view==='play')chooseArenaSkill(arenaAutoSkill())},1350)}}
function arenaVictory(){
  if(arena.resultSaved)return;
  arena.resultSaved=true;
  if(arena.practice){
    const records=data(),entry=records[arena.practiceTopic]||{sessions:0,correct:0,questions:0};
    entry.sessions++;entry.correct+=arena.correct;entry.questions+=arena.turn;
    records[arena.practiceTopic]=entry;save(records);
    const game=realmGame();game.xp+=18;game.coins+=6;realmSave(game);
    arena.reward={xp:18,coins:6};
    return;
  }
  const s=arenaStorage(),g=String(arena.grade),record=s.grades[g]||{unlocked:1,cleared:[]};
  record.cleared=Array.from(new Set([...(record.cleared||[]),arena.stage]));
  record.unlocked=Math.min(arenaTotal(arena.grade),Math.max(record.unlocked,arena.stage+1));
  s.grades[g]=record;arenaSave(s);
  const reward=25+arena.stage*5+(arena.boss?20:0),coins=10+arena.stage*2+(arena.boss?8:0),game=realmGame();
  game.xp+=reward;game.coins+=coins;realmSave(game);arena.reward={xp:reward,coins};
}
function buyArenaUpgrade(type){const s=arenaStorage(),game=realmGame(),prices={hp:30,power:45};if(!prices[type])return;const rank=s.upgrades?.[type]||0;if(rank>=4||game.coins<prices[type])return;game.coins-=prices[type];s.upgrades[type]=rank+1;realmSave(game);arenaSave(s);if(arena&&type==='hp'){arena.maxHp+=20;arena.hp+=20}render();}
function arenaHealth(label,current,max,kind){return `<div class="arena-health ${kind}"><div><strong>${label}</strong><span>${current}/${max}</span></div><div class="arena-health-track"><span style="width:${Math.max(0,current/max*100)}%"></span></div></div>`}
function arenaChapterSummary(g,chapter){
  if(chapter===10)return `Tổng ôn ${gradeById(g).topics.length} chủ đề từ dễ đến khó`;
  const start=(chapter-1)*ARENA_STAGES_PER_CHAPTER+1;
  return [...new Set(Array.from({length:ARENA_STAGES_PER_CHAPTER},(_,i)=>arenaTopic(g,start+i)[1]))].join(' · ');
}
function arenaStageButtons(){const unlocked=arenaUnlocked(grade),cleared=new Set(arenaCleared(grade)),proReady=typeof window==='undefined'||!window.AuthGate||window.AuthGate.isPro(),chapters=ARENA_STAGES_PER_GRADE/ARENA_STAGES_PER_CHAPTER,start=(arenaChapter-1)*ARENA_STAGES_PER_CHAPTER+1;return `<div class="arena-chapters" aria-label="Chọn chặng">${Array.from({length:chapters},(_,i)=>{const first=i*ARENA_STAGES_PER_CHAPTER+1;return `<button class="arena-chapter ${arenaChapter===i+1?'active':''}" data-arena-chapter="${i+1}" aria-label="Chặng ${i+1}, ải ${first} đến ${first+9}">Chặng ${i+1}</button>`}).join('')}</div><div class="arena-stage-list" aria-label="Chọn ải chặng ${arenaChapter}">${Array.from({length:ARENA_STAGES_PER_CHAPTER},(_,i)=>{const n=start+i,boss=arenaBoss(grade,n),proLocked=!proReady&&n>10,locked=n>unlocked&&!proLocked;return `<button class="arena-stage-button ${n===arena.stage?'current':''} ${cleared.has(n)?'cleared':''} ${boss?'boss':''}" data-stage="${n}" ${locked?'disabled':''} title="${proLocked?`Mở khóa Pro để vào ải ${n}`:`${boss?'Ải Boss':'Ải thường'} ${n}`}">${proLocked?'👑':locked?'🔒':cleared.has(n)?'★':n}</button>`}).join('')}</div>`}
function arenaSkillButtons(){const moves=characterMoves(),evolution=characterEvolutionStage(selectedCharacter()),power=arenaStorage().upgrades?.power||0;return `<div class="arena-skills">${Object.entries(ARENA_SKILLS).map(([key,skill])=>{const move=moves[key],cd=arena.cooldowns[key]||0,needsCombo=key==='ultimate'&&arena.combo<3,disabled=arena.mode!=='choose'||cd>0||needsCombo,baseDamage=Math.round((skill.damage+power*7)*(1+evolution*.12)),description=key==='heal'?skill.desc:`${key==='ultimate'?'Tuyệt chiêu':key==='lightning'?'Đòn mạnh':'Đòn cơ bản'} · ${baseDamage}+ sát thương`;return `<button class="arena-skill ${key} ${key==='ultimate'&&!disabled?'ultimate-ready':''}" data-skill="${key}" ${disabled?'disabled':''} style="--skill-color:${move.outerColor||'#8b5cf6'}"><span class="arena-skill-icon">${move.icon}</span><strong>${move.name}</strong><small>${cd?`Hồi sau ${cd} lượt`:needsCombo?`Cần ${3-arena.combo} đòn đúng nữa`:description}</small></button>`}).join('')}</div>`}
function arenaBattleArea(){const topic=activeArenaTopic(),monster=arena.practice?ARENA_MONSTERS[gradeById(grade).topics.findIndex(t=>t[0]===arena.practiceTopic)%4]:arena.boss?ARENA_MONSTERS[4+(Math.floor(arena.stage/5)%2)]:ARENA_MONSTERS[(arena.stage-1)%4],skin=selectedCharacter(),state=characterRead(),form=characterForm(skin,state),evolution=characterEvolutionStage(skin,state),showHit=['feedback','victory','defeat'].includes(arena.mode),attackImage=evolution?null:showHit&&arena.lastCorrect?(arena.skill==='ultimate'&&skin.transformImg||skin.attackImg):null,heroImage=attackImage||characterImage(skin,state),move=showHit&&arena.lastCorrect?arena.lastMove:null;return `<section class="arena-battlefield ${arena.boss?'boss-field':''} ${move?'attacking':''} ${move&&arena.skill==='ultimate'?'ultimate-attack':''}" style="--attack-core:${move?.coreColor||'#ffffff'};--attack-outer:${move?.outerColor||'#8b5cf6'};--attack-ring:${move?.ringColor||'#fef08a'}"><div class="arena-sky">✦ · ✧ · ✦ · ✧ · ✦</div>${move?`<div class="arena-vfx ${move.vfx||'projectile'} ${arena.skill==='ultimate'?'mega':''}" aria-hidden="true"><span></span><span></span><span></span></div><div class="arena-impact" aria-hidden="true"></div><div class="arena-shout">${move.shout||move.name}</div>`:''}<div class="arena-combatants"><div class="arena-fighter"><div class="arena-character wizard ${showHit&&arena.lastIncoming?'taking-hit':''} ${move?'casting':''}"><div class="rig-3d" data-rig-character="${skin.id}" data-rig-evolution="${evolution}" data-rig-skill="${arena.skill||''}" role="img" aria-label="Ảnh nhân vật ${form.name} đang cử động"></div><img class="rig-fallback" src="${heroImage}" alt="${form.name}"></div>${showHit&&arena.lastIncoming?`<span class="arena-damage player-damage">−${arena.lastIncoming}</span>`:''}${arenaHealth(form.name,arena.hp,arena.maxHp,'player')}<div class="arena-shield-tag">🛡️ Khiên ${arena.shield}${evolution?` · ✨ Bậc ${evolution}`:''}</div></div><div class="arena-center"><span>⚔️</span><small>LƯỢT ${arena.turn+1}</small></div><div class="arena-fighter"><div class="arena-character enemy ${arena.mode==='victory'?'fallen':showHit&&arena.lastDamage?'taking-hit':''}"><img src="./assets/monsters/${monster[0]}" alt="${monster[1]}" onerror="this.onerror=null;this.src=&#39;${MONSTER_FALLBACK}&#39;"></div>${showHit&&arena.lastDamage?`<span class="arena-damage monster-damage">−${arena.lastDamage}</span>`:''}${arenaHealth(monster[1],arena.monsterHp,arena.maxMonster,'monster')}<div class="arena-enemy-tag">${arena.boss?'👑 ĐẠI BOSS':'👾 QUÁI VẬT'}</div></div></div><div class="arena-ground"></div></section><div class="arena-message" role="status"><span>📜</span><div><strong>${topic[1]}</strong><p>${arena.message}</p></div><span class="arena-combo">🔥 ${arena.combo} liên tiếp</span></div>`}
function arenaActionPanel(){if(arena.mode==='choose')return `<div class="arena-action-head"><span>CHỌN PHÉP THUẬT</span><small>Đúng: đánh trúng, không mất máu · Sai: quái vật phản công</small></div>${arenaSkillButtons()}`;
  if(arena.mode==='exhausted')return `<div class="arena-end victory"><span class="arena-end-icon">🏅</span><div><small>ĐÃ LUYỆN HẾT CHỦ ĐỀ</small><h2>Không còn câu hỏi mới</h2><p>Em đã hoàn thành kho câu của chủ đề này. Hãy chọn một chủ đề khác để tiếp tục chiến đấu.</p></div><button class="realm-main-button" data-arena-topic-list>Chọn chủ đề khác →</button></div>`;
  if(arena.mode==='question'){const q=arena.question,move=characterMoves()[arena.skill],visual=window.QuestionVisuals?.renderFor(q)||'';return `<div class="arena-question"><span class="arena-question-kicker">${move.icon} ${move.name.toUpperCase()} · CÂU ĐỐ LƯỢT ${arena.turn+1}</span><h2>${q.question}</h2>${visual}<div class="arena-answers">${q.options.map((option,i)=>`<button data-arena-answer="${i}"><span>${'ABCD'[i]}</span>${option}</button>`).join('')}</div><small>Chọn một đáp án hoặc nhấn phím A, B, C, D.</small><button class="arena-outline-button arena-change-skill" data-arena-change-skill>Đổi chiêu</button></div>`}
  if(arena.mode==='feedback')return `<div class="arena-feedback"><span>${arena.lastCorrect?'✨':'💫'}</span><div><strong>${arena.lastCorrect?'Chiêu thức đã đánh trúng!':'Cố lên, pháp sư!'}</strong><p>${arena.question.explanation}</p></div>${arena.lastCorrect?'<span class="arena-auto-next" role="status">Tự sang câu tiếp theo…</span>':'<button class="realm-main-button" data-arena-continue>Lượt tiếp theo →</button>'}</div>`;
  if(arena.mode==='victory'){
    if(arena.practice)return `<div class="arena-end victory"><span class="arena-end-icon">🏆</span><div><small>HOÀN THÀNH LUYỆN TẬP</small><h2>Chinh phục chủ đề rồi!</h2><p>Đúng ${arena.correct}/${arena.turn} câu · thêm ✨ ${arena.reward.xp} XP và 🪙 ${arena.reward.coins} xu. Câu đã gặp sẽ không lặp lại.</p></div><div class="arena-end-buttons">${window.MathQuestionBank?.remaining(arena.practiceTopic)?`<button class="realm-main-button" data-arena-practice="${arena.practiceTopic}">Luyện tiếp →</button>`:''}<button class="arena-outline-button" data-arena-topic-list>Chọn chủ đề khác</button></div></div>`;
    return `<div class="arena-end victory"><span class="arena-end-icon">🏆</span><div><small>CHIẾN THẮNG ẢI ${arena.stage}</small><h2>${arena.boss?'Boss đã bị đánh bại!':'Quái vật đã gục ngã!'}</h2><p>Nhận thêm ✨ ${arena.reward.xp} XP và 🪙 ${arena.reward.coins} xu. ${arena.stage<arenaTotal(grade)?'Ải kế tiếp đã mở khóa!':'Em đã chinh phục hết vùng đất này!'}</p></div><div class="arena-end-buttons">${arena.stage<arenaTotal(grade)?`<button class="realm-main-button" data-stage="${arena.stage+1}">Sang ải ${arena.stage+1} →</button>`:''}<button class="arena-outline-button" data-stage="${arena.stage}">Chơi lại</button></div></div>`;
  }
  if(arena.practice)return `<div class="arena-end defeat"><span class="arena-end-icon">💫</span><div><small>LUYỆN TẬP TỰ DO</small><h2>Thử lại chủ đề này nhé!</h2><p>Điểm đã kiếm được vẫn được giữ. Những câu tiếp theo sẽ là câu mới.</p></div><div class="arena-end-buttons">${window.MathQuestionBank?.remaining(arena.practiceTopic)?`<button class="realm-main-button" data-arena-practice="${arena.practiceTopic}">Thử lại →</button>`:''}<button class="arena-outline-button" data-arena-topic-list>Chọn chủ đề khác</button></div></div>`;
  return `<div class="arena-end defeat"><span class="arena-end-icon">💫</span><div><small>PHÁP SƯ CẦN HỒI SỨC</small><h2>Thử lại nhé!</h2><p>Em vẫn giữ XP đã kiếm được. Hãy chọn Khiên Sao hoặc Hồi Phục đúng lúc.</p></div><button class="realm-main-button" data-stage="${arena.stage}">Thử lại ải →</button></div>`;
}
function arenaShop(){const s=arenaStorage(),game=realmGame(),skin=selectedCharacter(),form=characterForm(skin);return `<aside class="arena-shop"><div class="arena-shop-title">🛍️ CỬA HÀNG PHÉP THUẬT <span>🪙 ${game.coins}</span></div><button class="arena-character-switch" data-view="characters"><img src="${characterImage(skin)}" alt=""><span><strong>${form.name}</strong><small>Đổi nhân vật và xem bộ chiêu →</small></span></button><div class="arena-shop-items"><div><span>❤️</span><strong>Thêm máu</strong><small>Cấp ${s.upgrades.hp||0}/4 · +20 máu tối đa</small><button data-buy="hp" ${game.coins<30||s.upgrades.hp>=4?'disabled':''}>${s.upgrades.hp>=4?'Đã tối đa':'30 xu'}</button></div><div><span>⚔️</span><strong>Tăng sức mạnh</strong><small>Cấp ${s.upgrades.power||0}/4 · +7 sát thương</small><button data-buy="power" ${game.coins<45||s.upgrades.power>=4?'disabled':''}>${s.upgrades.power>=4?'Đã tối đa':'45 xu'}</button></div></div></aside>`}
function arenaModeTabs(){return `<div class="arena-mode-tabs" role="group" aria-label="Chế độ đấu trường"><button data-arena-mode="journey" class="${arenaTab==='journey'?'active':''}" aria-pressed="${arenaTab==='journey'}">🏰 Hành trình 100 ải</button><button data-arena-mode="practice" class="${arenaTab==='practice'?'active':''}" aria-pressed="${arenaTab==='practice'}">🎯 Luyện tự do</button></div>`}
function arenaPracticePicker(){const topics=gradeById(grade).topics;return `<section class="arena-practice-picker"><div class="arena-stage-caption"><strong>CHỌN CHỦ ĐỀ TOÁN LỚP ${grade}</strong><span>Chiến đấu với câu hỏi chưa từng gặp</span></div><div class="arena-practice-grid">${topics.map(t=>{const remaining=window.MathQuestionBank?.remaining(t[0])||0;return `<button data-arena-practice="${t[0]}" ${remaining?'':'disabled'}><span>${t[4]}</span><strong>${t[1]}</strong><small>${t[2]} · ${remaining.toLocaleString('vi-VN')} câu mới</small><b>${remaining?'Vào trận →':'Đã luyện hết'}</b></button>`}).join('')}</div></section>`}
function arenaPage(){
  if(arenaTab==='journey'&&(!arena||arena.practice||arena.grade!==grade)){arena=journeyArena?.grade===grade?journeyArena:createArenaStage(arenaUnlocked(grade));journeyArena=arena;arenaChapter=Math.ceil(arena.stage/ARENA_STAGES_PER_CHAPTER)}
  if(arenaTab==='practice'&&(!arena?.practice||arena.grade!==grade)){arena=null;practiceArena=null}
  const practice=arenaTab==='practice',topic=arena?activeArenaTopic():null;
  const header=`<div class="arena-header"><div><span class="realm-overline">⚔️ ĐẤU TRƯỜNG PHÁP SƯ</span><h1>${practice?'Luyện tự do':`Vùng đất lớp ${grade} · Ải ${arena.stage} ${arena.boss?'👑':''}`}</h1><p>${practice?topic?`Chủ đề: ${topic[1]} · câu mới, không lặp`:'Chọn một chủ đề bất kỳ để luyện bằng trận đấu':`Chủ đề: ${topic[1]} · ${arena.boss?'Đại Boss':'Thử thách thường'}`}</p></div><div class="arena-grade-switch">${GRADES.map(g=>`<button data-arena-grade="${g.id}" class="${g.id===grade?'active':''}" aria-label="Toán lớp ${g.id}">${g.id}</button>`).join('')}</div></div>`;
  if(practice&&!arena)return `<div class="arena-page">${header}${arenaModeTabs()}${arenaPracticePicker()}</div>`;
  const stages=practice?`<div class="arena-practice-toolbar"><span>🎯 ${topic[1]}</span><button class="arena-outline-button" data-arena-topic-list>Chọn chủ đề khác</button></div>`:`<div class="arena-stage-wrap"><div class="arena-stage-caption"><strong>HÀNH TRÌNH ${arenaTotal(grade)} ẢI</strong><span>★ Đã vượt · 🔒 Chưa mở</span></div><p class="arena-chapter-summary">Chặng ${arenaChapter}: ${arenaChapterSummary(grade,arenaChapter)}</p>${arenaStageButtons()}</div>`;
  return `<div class="arena-page">${header}${arenaModeTabs()}${stages}${arenaBattleArea()}<div class="arena-lower"><div class="arena-action-card">${arenaActionPanel()}</div>${arenaShop()}</div></div>`;
}
progress=function(){const s=realmStats(),cleared=GRADES.reduce((n,g)=>n+arenaCleared(g.id).length,0);return `<div class="realm-page-heading"><div><span class="realm-overline">NHẬT KÝ PHÁP SƯ</span><h1>Thành tích của em 🏆</h1><p>Chiến thắng trong đấu trường và luyện tập để mở khóa huy hiệu.</p></div></div><div class="realm-achievements">${realmBadge('⚡','Cấp hiện tại',realmLevel())}${realmBadge('✨','Tổng XP',s.xp)}${realmBadge('🪙','Xu phép thuật',s.coins)}${realmBadge('🔥','Chuỗi ngày',s.streak)}</div><div class="realm-section-head"><div><h2>Bộ sưu tập huy hiệu</h2><p>Huy hiệu mở theo số ải đã vượt.</p></div></div><div class="realm-medals">${[['🌱','Tân binh Toán học',cleared>=1,'Vượt 1 ải'],['🎯','Người chinh phục',cleared>=5,'Vượt 5 ải'],['💎','Bậc thầy câu đố',cleared>=15,'Vượt 15 ải'],['👑','Pháp sư huyền thoại',cleared>=30,'Vượt 30 ải']].map(([icon,name,on,goal])=>`<div class="realm-medal ${on?'unlocked':'locked'}"><span>${icon}</span><strong>${name}</strong><small>${on?'Đã mở khóa':goal}</small></div>`).join('')}</div><div class="realm-section-head"><div><h2>Tiến độ đấu trường</h2><p>${cleared} ải đã vượt qua trên năm vùng đất.</p></div></div><div class="realm-progress-list">${GRADES.map(g=>{const count=arenaCleared(g.id).length,total=arenaTotal(g.id);return `<button class="realm-progress-row" data-grade="${g.id}" data-target="play"><span>${g.icon}</span><strong>Lớp ${g.id}</strong><div class="bar"><span style="width:${Math.round(count/total*100)}%"></span></div><small>${count}/${total}</small><b>→</b></button>`}).join('')}</div><div class="realm-section-head"><div><h2>Luyện tập theo chủ đề</h2><p>${s.sessions} lượt luyện · ${s.correct} câu đúng · lưu trên thiết bị này.</p></div></div><div class="realm-progress-list">${GRADES.map(g=>`<button class="realm-progress-row" data-grade="${g.id}" data-target="play" data-arena-mode="practice"><span>📘</span><strong>Lớp ${g.id}</strong><div class="bar"><span style="width:${percent(g.id)}%"></span></div><small>${percent(g.id)}%</small><b>→</b></button>`).join('')}</div>`};
const homeBeforeCharacters=home;
home=function(){const skin=selectedCharacter();return homeBeforeCharacters().replace('<div class="scene-mage">🧙</div>',`<div class="scene-mage scene-rig-host"><div class="rig-3d" data-rig-character="${skin.id}" data-rig-evolution="${characterEvolutionStage(skin)}" role="img" aria-label="Ảnh nhân vật ${skin.name} đang cử động"></div><img class="rig-fallback" src="${characterImage(skin)}" alt="${skin.name}"></div>`).replace('<div class="scene-monster">👾</div>',`<img class="scene-monster scene-character-img" src="./assets/monsters/bong-dem-tim.png" alt="" onerror="this.onerror=null;this.src=&#39;${MONSTER_FALLBACK}&#39;">`).replace('<div class="profile-mage">🧙</div>',`<div class="profile-mage"><img src="${characterImage(skin)}" alt="${skin.name}"></div>`)};
const renderBeforeArena=render;
render=function(){if(view==='play'){$('#mainContent').innerHTML=arenaPage();$('#breadcrumbText').textContent=`Đấu trường lớp ${grade}`;document.querySelectorAll('[data-view]').forEach(button=>button.classList.toggle('active',button.dataset.view==='play'))}else if(view==='characters'){$('#mainContent').innerHTML=characterPage();$('#breadcrumbText').textContent='Nhân vật 3D';document.querySelectorAll('[data-view]').forEach(button=>button.classList.toggle('active',button.dataset.view==='characters'))}else renderBeforeArena();document.querySelectorAll('#sidebarGrades [data-grade]').forEach(b=>b.classList.toggle('active',Number(b.dataset.grade)===grade));const chip=$('#realmTopLevel');if(chip){const s=realmGame();chip.innerHTML=`⚡ Cấp ${realmLevel()} <span>·</span> 🪙 ${s.coins}`}const avatar=$('.avatar');if(avatar)avatar.innerHTML=`<img src="${characterImage(selectedCharacter())}" alt="">`}
document.addEventListener('click',event=>{
  const button=event.target.closest('button');
  if(!button)return;
  if(button.dataset.arenaGrade){
    if(arena?.advanceTimer)clearTimeout(arena.advanceTimer);
    grade=Number(button.dataset.arenaGrade);
    try{localStorage.setItem('vtn-grade',grade)}catch{}
    arena=null;journeyArena=null;practiceArena=null;
    arenaChapter=Math.ceil(arenaUnlocked(grade)/ARENA_STAGES_PER_CHAPTER);
    render();return;
  }
  if(button.dataset.arenaMode){showArenaTab(button.dataset.arenaMode);return}
  if(button.dataset.arenaTopicList!==undefined){showArenaTopics();return}
  if(button.dataset.arenaPractice){startArenaPractice(button.dataset.arenaPractice);return}
  if(button.dataset.arenaChapter){arenaChapter=Number(button.dataset.arenaChapter);render();return}
  if(button.dataset.stage){startArenaStage(Number(button.dataset.stage));return}
  if(button.dataset.skill){chooseArenaSkill(button.dataset.skill);return}
  if(button.dataset.arenaChangeSkill!==undefined){if(arena?.mode==='question'){arena.mode='choose';arena.message='Chọn chiêu khác cho câu hỏi hiện tại.';render()}return}
  if(button.dataset.arenaAnswer!==undefined){answerArena(Number(button.dataset.arenaAnswer));return}
  if(button.dataset.arenaContinue!==undefined){if(arena?.mode==='feedback'&&!arena.lastCorrect){arena.mode='choose';arena.question=null;arena.skill=null;arena.message='Chọn phép cho lượt tiếp theo!';render()}return}
  if(button.dataset.buy)buyArenaUpgrade(button.dataset.buy);
});
document.addEventListener('keydown',event=>{if(view!=='play'||arena?.mode!=='question'||event.altKey||event.ctrlKey||event.metaKey)return;const index='abcd'.indexOf(event.key.toLowerCase());if(index>=0){event.preventDefault();answerArena(index)}});
render();





