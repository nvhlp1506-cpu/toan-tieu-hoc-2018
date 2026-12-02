/* Lớp trải nghiệm phiêu lưu. Giữ nguyên ngân hàng câu hỏi và tiến độ của bản đầu. */
const MONSTER_FALLBACK = 'data:image/svg+xml;charset=UTF-8,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 180 180"><defs><radialGradient id="g"><stop stop-color="#ad72f5"/><stop offset="1" stop-color="#6032a8"/></radialGradient></defs><path d="M42 57 28 20l38 20M138 57l14-37-38 20" fill="#7240bb" stroke="#472280" stroke-width="5"/><ellipse cx="90" cy="95" rx="66" ry="63" fill="url(#g)" stroke="#472280" stroke-width="5"/><ellipse cx="68" cy="83" rx="18" ry="15" fill="#fff"/><ellipse cx="112" cy="83" rx="18" ry="15" fill="#fff"/><ellipse cx="72" cy="84" rx="7" ry="10" fill="#25214d"/><ellipse cx="108" cy="84" rx="7" ry="10" fill="#25214d"/><path d="M66 113q24 25 48 0" fill="none" stroke="#41225f" stroke-width="8" stroke-linecap="round"/><path d="M72 118l7 12 7-10m9 0 7 10 7-13" fill="#fff"/><circle cx="46" cy="112" r="9" fill="#d995e9"/><circle cx="134" cy="112" r="9" fill="#d995e9"/></svg>');
const realmGame = () => {
  try { return {...{xp:0,coins:0,streak:0,lastDay:'',sound:true},...JSON.parse(localStorage.getItem('vqt-game')||'{}')}; }
  catch { return {xp:0,coins:0,streak:0,lastDay:'',sound:true}; }
};
const realmSave = state => { try { localStorage.setItem('vqt-game',JSON.stringify(state)); } catch {} };
const realmLevel = () => Math.floor(realmGame().xp/100)+1;
const realmPercent = () => realmGame().xp%100;
const realmGrade = id => gradeById(id);
const realmPlayed = key => !!data()[key]?.sessions;
const realmNext = g => g.topics.find(t=>!realmPlayed(t[0]))||g.topics[0];
const realmDate = () => { const d=new Date(); return `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`; };
const realmAward = correct => {
  const s=realmGame(),today=realmDate();
  if(s.lastDay!==today){const yesterday=new Date();yesterday.setDate(yesterday.getDate()-1);const prior=`${yesterday.getFullYear()}-${String(yesterday.getMonth()+1).padStart(2,'0')}-${String(yesterday.getDate()).padStart(2,'0')}`;s.streak=s.lastDay===prior?s.streak+1:1;s.lastDay=today;}
  s.xp+=correct?12:3;if(correct)s.coins+=3;realmSave(s);
};
const realmStats = () => {const s=stats(),g=realmGame();return {questions:s.questions,correct:s.correct,sessions:s.done,xp:g.xp,coins:g.coins,streak:g.streak};};
const realmBadge = (emoji,label,value) => `<div class="realm-badge"><span>${emoji}</span><div><b>${value}</b><small>${label}</small></div></div>`;
const realmArenaCount = id => {try{return JSON.parse(localStorage.getItem('vqt-arena')||'{}').grades?.[id]?.cleared?.length||0}catch{return 0}};
const realmGradeCards = () => `<div class="realm-grade-grid">${GRADES.map(g=>`<button class="realm-grade ${g.id===grade?'selected':''}" data-grade="${g.id}" data-target="play" data-arena-mode="journey" style="--zone:${g.color};--zone-soft:${g.soft}"><span class="zone-emoji">${g.icon}</span><span class="zone-number">VÙNG ĐẤT ${g.id}</span><strong>Lớp ${g.id}</strong><small>${realmArenaCount(g.id)}/${STAGES_PER_GRADE} ải đã vượt</small><span class="zone-cta">Vào vùng đất →</span></button>`).join('')}</div>`;
const realmQuestRow = (t,i,g) => `<button class="quest-row ${realmPlayed(t[0])?'cleared':''}" data-arena-practice="${t[0]}"><span class="quest-step">${realmPlayed(t[0])?'✓':String(i+1).padStart(2,'0')}</span><span class="quest-symbol">${t[4]}</span><span class="quest-name"><strong>${t[1]}</strong><small>${t[3]} · ${window.MathQuestionBank?.remaining(t[0]) ?? 0} câu mới</small></span><span class="quest-reward">${realmPlayed(t[0])?'ĐÃ LUYỆN':'✨ XP + XU'}</span><span class="quest-arrow">↗</span></button>`;

home = function(){const g=realmGrade(grade),s=realmStats();return `<section class="realm-hero"><div class="realm-stars" aria-hidden="true">✦ · ✧ ✦ · ✧ ✦ · ✧</div><div class="realm-hero-copy"><span class="realm-kicker">✦ HÀNH TRÌNH TOÁN HỌC BẮT ĐẦU</span><h1>Trở thành<br><em>pháp sư Toán học!</em></h1><p>Chọn phép, giải câu đố, đỡ đòn phản công và đánh bại boss trong đấu trường Toán học.</p><div class="realm-hero-actions"><button class="realm-main-button" data-view="play">⚔️ Vào đấu trường <span>→</span></button><button class="realm-ghost-button" data-arena-mode="practice">Luyện tự do</button></div></div><div class="realm-hero-scene" aria-hidden="true"><div class="scene-orbit"></div><div class="scene-spark a">✦</div><div class="scene-spark b">✧</div><div class="scene-monster">👾</div><div class="scene-mage">🧙</div><div class="scene-floor"></div></div></section><div class="realm-dashboard">${realmBadge('⚡','Cấp pháp sư',realmLevel())}${realmBadge('✨','Điểm kinh nghiệm',s.xp)}${realmBadge('🪙','Đồng xu',s.coins)}${realmBadge('🔥','Ngày liên tiếp',s.streak)}</div><div class="realm-section-head"><div><span class="realm-overline">CHỌN HÀNH TRÌNH</span><h2>Năm vùng đất Toán học</h2><p>Mỗi lớp học mở ra những ải mới để chinh phục.</p></div></div>${realmGradeCards()}<div class="realm-section-head"><div><span class="realm-overline">LUYỆN TẬP TỰ DO</span><h2>Chọn chủ đề Toán lớp ${grade}</h2><p>Chọn chủ đề bất kỳ để chiến đấu và luyện câu hỏi mới.</p></div><button class="realm-all" data-arena-mode="practice">Vào luyện tự do →</button></div><div class="realm-home-bottom"><div class="quest-list">${g.topics.map((t,i)=>realmQuestRow(t,i,g)).join('')}</div><div class="realm-profile-card"><div class="profile-top">HỒ SƠ PHÁP SƯ <span>✦</span></div><div class="profile-mage">🧙</div><strong>Cấp ${realmLevel()}</strong><p>${s.xp} điểm kinh nghiệm đã thu thập</p><div class="xp-track"><span style="width:${realmPercent()}%"></span></div><small>Còn ${100-realmPercent()} XP để lên cấp tiếp theo</small><button data-view="progress">Xem thành tích →</button></div></div>`};

learn = function(){const g=realmGrade(grade),done=g.topics.filter(t=>realmPlayed(t[0])).length;return `<div class="realm-page-heading"><div><span class="realm-overline">BẢN ĐỒ PHIÊU LƯU</span><h1>Vùng đất Toán lớp ${grade} ${g.icon}</h1><p>${g.intro}</p></div><div class="realm-map-progress"><strong>${done}/${g.topics.length}</strong><small>Chủ đề đã luyện</small></div></div><div class="realm-grade-tabs">${GRADES.map(x=>`<button class="${x.id===grade?'active':''}" data-grade="${x.id}">${x.icon} Lớp ${x.id}</button>`).join('')}</div><div class="realm-map-banner"><span class="map-flag">🚩</span><div><strong>Chọn một ải để bắt đầu!</strong><p>Trả lời 5 câu hỏi, tích điểm XP và mở rộng hành trình của em.</p></div><span class="map-stars">✦ ✧ ✦</span></div>${['Số và phép tính','Hình học và đo lường','Thống kê và xác suất'].map((domain,section)=>{const ts=g.topics.map((t,i)=>({t,i})).filter(x=>x.t[2]===domain);return ts.length?`<div class="realm-domain"><span class="domain-gem">${['🔮','📐','📊'][section]}</span><h2>${domain}</h2></div><div class="quest-list map-list">${ts.map(x=>realmQuestRow(x.t,x.i,g)).join('')}</div>`:''}).join('')}`};

progress = function(){const s=realmStats();return `<div class="realm-page-heading"><div><span class="realm-overline">NHẬT KÝ PHÁP SƯ</span><h1>Thành tích của em 🏆</h1><p>Mỗi câu trả lời là một bước tiến trong hành trình.</p></div></div><div class="realm-achievements">${realmBadge('⚡','Cấp hiện tại',realmLevel())}${realmBadge('✨','Tổng XP',s.xp)}${realmBadge('🪙','Xu phép thuật',s.coins)}${realmBadge('🔥','Chuỗi ngày',s.streak)}</div><div class="realm-section-head"><div><h2>Bộ sưu tập huy hiệu</h2><p>Chơi và luyện tập để mở khóa.</p></div></div><div class="realm-medals">${[['🌱','Tân binh Toán học',s.sessions>=1],['🎯','Người chinh phục',s.sessions>=5],['💎','Bậc thầy câu đố',s.correct>=25],['👑','Pháp sư huyền thoại',s.correct>=100]].map(([icon,name,on])=>`<div class="realm-medal ${on?'unlocked':'locked'}"><span>${icon}</span><strong>${name}</strong><small>${on?'Đã mở khóa':'Chưa mở khóa'}</small></div>`).join('')}</div><div class="realm-section-head"><div><h2>Tiến độ các vùng đất</h2><p>Kết quả được lưu trên trình duyệt của thiết bị này.</p></div></div><div class="realm-progress-list">${GRADES.map(g=>`<button class="realm-progress-row" data-grade="${g.id}" data-target="play" data-arena-mode="practice"><span>${g.icon}</span><strong>Lớp ${g.id}</strong><div class="bar"><span style="width:${percent(g.id)}%"></span></div><small>${percent(g.id)}%</small><b>→</b></button>`).join('')}</div>`};

const previousRender = render;
render = function(){previousRender();const g=realmGame(),bar=$('.top-actions');if(bar){let chip=$('#realmTopLevel');if(!chip){chip=document.createElement('div');chip.id='realmTopLevel';chip.className='realm-top-level';bar.prepend(chip)}chip.innerHTML=`⚡ Cấp ${realmLevel()} <span>·</span> 🪙 ${g.coins}`;}document.querySelectorAll('[data-view]').forEach(b=>{const active=b.dataset.view===view;b.classList.toggle('active',active);if(active)b.setAttribute('aria-current','page');else b.removeAttribute('aria-current')});};

openQuiz = function(key){
  if(quiz?.advanceTimer)clearTimeout(quiz.advanceTimer);
  const topic=allTopics().find(t=>t.key===key);
  if(!topic)return;
  captureQuizTrigger();
  const round=buildTopicRound(key,5);
  if(round.status==='unavailable'){
    renderQuizNotice('battle-box result-box','⚠️','Kho câu hỏi tạm thời chưa sẵn sàng','Không thể tải câu hỏi lúc này. Em hãy thử tải lại trang hoặc quay lại sau nhé.','Kho câu hỏi tạm thời không khả dụng','realm-main-button','Chọn chủ đề khác →');
    return;
  }
  if(round.status==='empty'){
    renderQuizNotice('battle-box result-box','🏅','Em đã luyện hết chủ đề này!','Không còn câu hỏi mới trong chủ đề này. Hãy khám phá chủ đề khác để tiếp tục học mà không gặp câu trùng.','Đã hoàn thành kho câu hỏi','realm-main-button','Chọn chủ đề khác →');
    return;
  }
  quiz={topic,index:0,score:0,answered:false,consumed:0,combo:0,monsterHp:100,heroHp:100,saved:false,questions:round.questions};
  $('#quizOverlay').hidden=false;
  document.body.style.overflow='hidden';
  renderQuiz();
};

renderQuiz = function(){
  if(!quiz)return;
  const el=$('#quizOverlay'),total=quiz.questions.length;
  if(quiz.index>=total){
    const perfect=quiz.score===total,good=quiz.score>=Math.ceil(total*0.6);
    if(!quiz.saved){
      const d=data(),entry=d[quiz.topic.key]||{sessions:0,correct:0,questions:0};
      entry.sessions++;entry.correct+=quiz.score;entry.questions+=total;d[quiz.topic.key]=entry;save(d);quiz.saved=true;
      if(perfect){const s=realmGame();s.xp+=20;s.coins+=5;realmSave(s)}
    }
    const moreLeft=(window.MathQuestionBank?.remaining?.(quiz.topic.key)||0)>0;
    el.innerHTML=`<div class="battle-box result-box" role="dialog" aria-modal="true" aria-label="Kết quả vượt ải"><button class="battle-close" data-close aria-label="Đóng">×</button><div class="victory-burst">${perfect?'👑':good?'🏆':'✨'}</div><span class="realm-overline">${perfect?'HOÀN HẢO!':'VƯỢT ẢI THÀNH CÔNG'}</span><h2>${perfect?'Pháp sư xuất sắc!':good?'Chiến thắng rồi!':'Em đã hoàn thành ải!'}</h2><p class="victory-copy">Em trả lời đúng <b>${quiz.score}/${total}</b> câu trong ải <b>${quiz.topic.name}</b>.</p><div class="victory-rewards"><span>✨ +${quiz.score*12+(total-quiz.score)*3+(perfect?20:0)} XP</span><span>🪙 +${quiz.score*3+(perfect?5:0)} xu</span></div><div class="victory-actions"><button class="realm-main-button" data-close>Về bản đồ →</button>${moreLeft?`<button class="realm-replay-button" data-replay="${quiz.topic.key}">Chơi lại ải</button>`:''}</div></div>`;
    focusQuizDialog();
    return;
  }
  const q=quiz.questions[quiz.index],numbers=['A','B','C','D'],visual=window.QuestionVisuals?.renderFor(q)||'';
  el.innerHTML=`<div class="battle-box" role="dialog" aria-modal="true" aria-label="Ải ${quiz.topic.name}"><div class="battle-top"><span>⚔️ ẢI ${quiz.index+1}/${total} · ${quiz.topic.name}</span><button class="battle-close" data-close aria-label="Đóng">×</button></div><div class="battle-stage"><div class="fighter hero-fighter"><div class="fighter-sprite"><img src="${characterImage(selectedCharacter())}" alt="" decoding="async"></div><div class="fighter-name">PHÁP SƯ CẤP ${realmLevel()}</div><div class="health-track"><span id="battleHeroHp" style="width:${quiz.heroHp}%"></span></div></div><div class="battle-flash" id="battleFlash">✦</div><div class="fighter monster-fighter"><div class="fighter-sprite"><img src="./assets/monsters/bong-dem-tim.png" alt="" decoding="async" onerror="this.onerror=null;this.src=&#39;${MONSTER_FALLBACK}&#39;"></div><div class="fighter-name">QUÁI CÂU ĐỐ</div><div class="health-track monster-health"><span id="battleMonsterHp" style="width:${quiz.monsterHp}%"></span></div></div></div><div class="battle-question"><div class="battle-question-label">🔮 PHÉP THUẬT THỨ ${quiz.index+1} / ${total} <span>🔥 Chuỗi đúng: <b id="battleCombo">${quiz.combo}</b></span></div><h2>${q.question}</h2>${visual}<div class="answer-grid">${q.options.map((a,i)=>`<button class="answer-button" data-answer="${i}"><span class="answer-letter">${numbers[i]}</span><span>${a}</span></button>`).join('')}</div><div id="feedbackArea" role="status" aria-live="polite" aria-atomic="true"></div><div class="quiz-actions"><button class="quiz-next" id="quizNext" hidden>${quiz.index===total-1?'Nhận phần thưởng 🎁':'Tiếp tục chiến đấu →'}</button></div></div></div>`;
  focusQuizDialog();
};

document.addEventListener('click',event=>{
  const button=event.target.closest('button');
  if(!button)return;
  if(button.dataset.replay){openQuiz(button.dataset.replay);return}
  if(button.dataset.answer===undefined||!quiz||!quiz.answered)return;
  const q=quiz.questions[quiz.index],correct=q.options[Number(button.dataset.answer)]===q.answer,total=quiz.questions.length;
  if(quiz.lastAwarded===quiz.index)return;
  quiz.lastAwarded=quiz.index;
  quiz.combo=correct?quiz.combo+1:0;
  const dmg=Math.ceil(100/Math.max(1,total));
  quiz.monsterHp=Math.max(0,quiz.monsterHp-(correct?dmg:0));
  quiz.heroHp=Math.max(10,quiz.heroHp-(correct?0:15));
  realmAward(correct);
  document.querySelectorAll('[data-answer]').forEach(option=>{
    if(q.options[Number(option.dataset.answer)]===q.answer)option.classList.add('correct');
    else if(option===button)option.classList.add('wrong');
  });
  const monster=$('#battleMonsterHp'),hero=$('#battleHeroHp'),combo=$('#battleCombo'),flash=$('#battleFlash');
  if(monster)monster.style.width=`${quiz.monsterHp}%`;
  if(hero)hero.style.width=`${quiz.heroHp}%`;
  if(combo)combo.textContent=quiz.combo;
  if(flash){flash.textContent=correct?'💥':'💫';flash.classList.add('burst')}
  const feedback=$('#feedbackArea');
  if(feedback)feedback.insertAdjacentHTML('afterbegin',`<div class="battle-reward">${correct?'⚡ Đòn đánh chính xác! +12 XP · +3 xu':'🛡️ Thử lại ở câu kế tiếp! +3 XP'}</div>`);
  if(correct){
    const next=$('#quizNext');
    if(next)next.hidden=true;
    const currentQuiz=quiz,currentIndex=quiz.index;
    quiz.advanceTimer=setTimeout(()=>{
      if(quiz!==currentQuiz||quiz.index!==currentIndex||!quiz.answered)return;
      quiz.advanceTimer=null;
      quiz.index++;
      quiz.answered=false;
      renderQuiz();
    },1000);
  }
});

render();



