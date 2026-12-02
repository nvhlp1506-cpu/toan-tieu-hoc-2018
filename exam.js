/* Phân hệ Ôn thi: Giữa kì, Cuối kì và Ôn thi Vượt cấp (lớp 1–5). */
(function () {
  const EXAM_STORAGE_KEY = 'vqt-exams';
  const EXAM_MODES = Object.freeze({
    midterm: {
      key: 'midterm',
      icon: '📘',
      name: 'Ôn thi Giữa kì',
      badge: 'GIỮA KÌ',
      durationSeconds: 600,
      questionCount: 10,
      desc: 'Kiểm tra kiến thức nền tảng nửa đầu học kì.'
    },
    final: {
      key: 'final',
      icon: '🏅',
      name: 'Ôn thi Cuối kì',
      badge: 'CUỐI KÌ',
      durationSeconds: 900,
      questionCount: 15,
      desc: 'Tổng hợp cân đối toàn bộ chủ đề của khối lớp.'
    },
    levelup: {
      key: 'levelup',
      icon: '🚀',
      name: 'Ôn thi Vượt cấp',
      badge: 'VƯỢT CẤP',
      durationSeconds: 900,
      questionCount: 15,
      desc: 'Tổng ôn trọng tâm kết hợp làm quen kiến thức bậc tiếp theo.'
    }
  });

  function readExamStorage() {
    const base = {best: {}, history: []};
    try {
      const saved = JSON.parse(localStorage.getItem(EXAM_STORAGE_KEY) || '{}') || {};
      return {
        best: saved.best && typeof saved.best === 'object' ? saved.best : {},
        history: Array.isArray(saved.history) ? saved.history : []
      };
    } catch {
      return base;
    }
  }

  function saveExamStorage(state) {
    try { localStorage.setItem(EXAM_STORAGE_KEY, JSON.stringify(state)); } catch {}
  }

  function formatClock(totalSeconds) {
    const safe = Math.max(0, Math.floor(totalSeconds));
    const minutes = Math.floor(safe / 60);
    const seconds = safe % 60;
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }

  function formatScore10(score10) {
    return Number(score10).toFixed(1).replace('.', ',');
  }

  function topicMeta(key) {
    for (const g of GRADES) {
      const found = g.topics.find(t => t[0] === key);
      if (found) return {key: found[0], name: found[1], domain: found[2], desc: found[3], icon: found[4], grade: g.id};
    }
    return {key, name: key, domain: '', desc: '', icon: '📘', grade: Number(key[1]) || 1};
  }

  function modeMeta(gradeId, modeKey) {
    const base = EXAM_MODES[modeKey];
    if (!base) throw new Error(`Chế độ ôn thi không hợp lệ: ${modeKey}`);
    if (modeKey === 'levelup') {
      if (gradeId === 5) {
        return {
          ...base,
          title: 'Ôn thi vào lớp 6 (Vượt cấp THCS)',
          durationSeconds: 1200,
          questionCount: 20,
          scopeLabel: '75% trọng tâm lớp 5 + 25% nền tảng lớp 4'
        };
      }
      return {
        ...base,
        title: `Ôn thi vượt cấp lên lớp ${gradeId + 1}`,
        durationSeconds: 900,
        questionCount: 15,
        scopeLabel: `73% trọng tâm lớp ${gradeId} + 27% khởi động lớp ${gradeId + 1}`
      };
    }
    const topics = topicsFor(gradeId, modeKey);
    return {
      ...base,
      title: `${base.name} · Toán lớp ${gradeId}`,
      scopeLabel: topics.map(t => topicMeta(t).name).join(' · ')
    };
  }

  function topicsFor(gradeId, modeKey) {
    const current = gradeById(gradeId);
    const currentKeys = current.topics.map(t => t[0]);
    if (modeKey === 'midterm') {
      return currentKeys.slice(0, Math.ceil(currentKeys.length / 2));
    }
    if (modeKey === 'final') {
      return currentKeys;
    }
    if (modeKey === 'levelup') {
      if (gradeId >= 5) {
        return [...currentKeys, 'g4-operations', 'g4-fractions', 'g4-geometry', 'g4-data'];
      }
      const nextGrade = gradeById(gradeId + 1);
      const nextKeys = nextGrade.topics.map(t => t[0]).slice(0, Math.ceil(nextGrade.topics.length / 2));
      return [...currentKeys, ...nextKeys];
    }
    throw new Error(`Chế độ ôn thi không hợp lệ: ${modeKey}`);
  }

  function buildTopicSequence(gradeId, modeKey) {
    const meta = modeMeta(gradeId, modeKey);
    const total = meta.questionCount;
    const currentKeys = gradeById(gradeId).topics.map(t => t[0]);

    if (modeKey === 'midterm') {
      const pool = topicsFor(gradeId, 'midterm');
      return Array.from({length: total}, (_, i) => pool[i % pool.length]);
    }
    if (modeKey === 'final') {
      return Array.from({length: total}, (_, i) => currentKeys[i % currentKeys.length]);
    }
    if (modeKey === 'levelup') {
      if (gradeId >= 5) {
        const primaryCount = 15;
        const reviewKeys = ['g4-operations', 'g4-fractions', 'g4-geometry', 'g4-data'];
        const list = [];
        for (let i = 0; i < primaryCount; i++) list.push(currentKeys[i % currentKeys.length]);
        for (let i = 0; i < total - primaryCount; i++) list.push(reviewKeys[i % reviewKeys.length]);
        return list;
      }
      const primaryCount = Math.round(total * 0.7);
      const nextGrade = gradeById(gradeId + 1);
      const nextKeys = nextGrade.topics.map(t => t[0]).slice(0, Math.ceil(nextGrade.topics.length / 2));
      const list = [];
      for (let i = 0; i < primaryCount; i++) list.push(currentKeys[i % currentKeys.length]);
      for (let i = 0; i < total - primaryCount; i++) list.push(nextKeys[i % nextKeys.length]);
      return list;
    }
    return [];
  }

  function pullUniqueQuestion(topicKey, usedIds) {
    const bank = window.MathQuestionBank;
    if (!bank) throw new Error('Thiếu MathQuestionBank');
    let q = bank.next(topicKey);
    if (q && !usedIds.has(q.id)) {
      usedIds.add(q.id);
      return q;
    }
    const count = bank.counts[topicKey] || 0;
    const step = 37;
    const start = usedIds.size * 13;
    for (let offset = 0; offset < count; offset++) {
      const index = (start + offset * step) % count;
      const candidate = bank.at(topicKey, index);
      if (!usedIds.has(candidate.id)) {
        usedIds.add(candidate.id);
        return candidate;
      }
    }
    throw new Error(`Không đủ câu hỏi cho chủ đề ${topicKey}`);
  }

  function createSession(gradeId, modeKey) {
    const meta = modeMeta(gradeId, modeKey);
    const sequence = buildTopicSequence(gradeId, modeKey);
    const usedIds = new Set();
    const questions = sequence.map(topicKey => {
      const q = pullUniqueQuestion(topicKey, usedIds);
      const info = topicMeta(topicKey);
      return {
        ...q,
        topicName: info.name,
        topicGrade: info.grade
      };
    });
    return {
      id: `${gradeId}-${modeKey}-${Date.now()}`,
      grade: gradeId,
      mode: modeKey,
      title: meta.title,
      badge: meta.badge,
      durationSeconds: meta.durationSeconds,
      remainingSeconds: meta.durationSeconds,
      questions,
      answers: Array(questions.length).fill(null),
      currentIndex: 0,
      status: 'active',
      reviewFilter: 'all',
      result: null
    };
  }

  function rankFor(score10) {
    if (score10 >= 9) return {label: 'Xuất sắc', icon: '👑', tone: 'excellent'};
    if (score10 >= 8) return {label: 'Giỏi', icon: '🏆', tone: 'good'};
    if (score10 >= 6.5) return {label: 'Khá', icon: '🌟', tone: 'fair'};
    if (score10 >= 5) return {label: 'Đạt', icon: '✅', tone: 'pass'};
    return {label: 'Cần ôn thêm', icon: '📘', tone: 'needs-work'};
  }

  function gradeSession(session) {
    const total = session.questions.length;
    let correct = 0;
    const byTopic = new Map();

    session.questions.forEach((q, idx) => {
      const chosenIndex = session.answers[idx];
      const chosenText = Number.isInteger(chosenIndex) ? q.options[chosenIndex] : null;
      const ok = chosenText === q.answer;
      if (ok) correct++;
      const prev = byTopic.get(q.topic) || {key: q.topic, name: q.topicName || topicMeta(q.topic).name, grade: q.topicGrade || q.grade, total: 0, correct: 0};
      prev.total++;
      if (ok) prev.correct++;
      byTopic.set(q.topic, prev);
    });

    const score10 = total ? Math.round((correct / total) * 100) / 10 : 0;
    const rank = rankFor(score10);
    const elapsedSeconds = Math.max(1, session.durationSeconds - Math.max(0, session.remainingSeconds));
    const xpEarned = correct * 10 + (score10 >= 8 ? 25 : 10);
    const coinsEarned = correct * 2 + (score10 >= 8 ? 8 : 3);

    return {
      correct,
      total,
      score10,
      rank,
      elapsedSeconds,
      topicBreakdown: [...byTopic.values()],
      xpEarned,
      coinsEarned
    };
  }

  function saveExamResult(session, result) {
    const storage = readExamStorage();
    const bestKey = `${session.grade}-${session.mode}`;
    const previousBest = Number(storage.best[bestKey]) || 0;
    storage.best[bestKey] = Math.max(previousBest, result.score10);
    const now = new Date();
    const date = `${String(now.getDate()).padStart(2, '0')}/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()}`;
    storage.history.unshift({
      date,
      grade: session.grade,
      mode: session.mode,
      title: session.title,
      correct: result.correct,
      total: result.total,
      score10: result.score10,
      elapsedSeconds: result.elapsedSeconds
    });
    storage.history = storage.history.slice(0, 12);
    saveExamStorage(storage);
    return storage;
  }

  window.MathExam = Object.freeze({
    MODES: EXAM_MODES,
    topicsFor,
    modeMeta,
    createSession,
    gradeSession,
    formatClock,
    formatScore10,
    readStorage: readExamStorage,
    saveExamResult
  });

  if (typeof document === 'undefined') return;

  let examSession = null;
  let examTimer = null;

  function clearExamTimer() {
    if (examTimer) {
      clearInterval(examTimer);
      examTimer = null;
    }
  }

  function startExamTimer() {
    clearExamTimer();
    if (!examSession || examSession.status !== 'active' || view !== 'exam') return;
    examTimer = setInterval(() => {
      if (!examSession || examSession.status !== 'active' || view !== 'exam') {
        clearExamTimer();
        return;
      }
      examSession.remainingSeconds = Math.max(0, examSession.remainingSeconds - 1);
      const clockEl = document.getElementById('examClock');
      if (clockEl) {
        clockEl.textContent = `⏱ ${formatClock(examSession.remainingSeconds)}`;
        clockEl.classList.toggle('warning', examSession.remainingSeconds <= 60);
      }
      if (examSession.remainingSeconds <= 0) {
        submitExam();
      }
    }, 1000);
  }

  function isModeProLocked(modeKey) {
    return modeKey !== 'midterm' && typeof window !== 'undefined' && !!window.AuthGate && !window.AuthGate.isPro();
  }

  function startExam(modeKey) {
    if (isModeProLocked(modeKey)) {
      window.AuthGate.openUpgradeModal?.();
      return;
    }
    examSession = createSession(grade, modeKey);
    view = 'exam';
    render();
    startExamTimer();
    window.scrollTo(0, 0);
  }

  function submitExam() {
    if (!examSession || examSession.status !== 'active') return;
    clearExamTimer();
    const result = gradeSession(examSession);
    examSession.status = 'submitted';
    examSession.result = result;
    saveExamResult(examSession, result);
    if (typeof realmGame === 'function' && typeof realmSave === 'function') {
      const game = realmGame();
      game.xp += result.xpEarned;
      game.coins += result.coinsEarned;
      realmSave(game);
    }
    window.SoundFX?.play(result.score10 >= 5 ? 'victory' : 'click');
    render();
    window.scrollTo(0, 0);
  }

  function examHubHtml() {
    const storage = readExamStorage();
    const modes = ['midterm', 'final', 'levelup'].map(key => modeMeta(grade, key));
    const historyRows = storage.history.slice(0, 6);
    return `<div class="exam-page">
      <div class="arena-header">
        <div>
          <span class="realm-overline">📝 PHÒNG ÔN THI TỔNG HỢP</span>
          <h1>Ôn thi Toán lớp ${grade}</h1>
          <p>Luyện đề có bấm giờ, chấm điểm thang 10 và chữa chi tiết từng câu theo chủ đề.</p>
        </div>
        <div class="arena-grade-switch">${GRADES.map(g => `<button data-exam-grade="${g.id}" class="${g.id === grade ? 'active' : ''}" aria-label="Ôn thi Toán lớp ${g.id}">${g.id}</button>`).join('')}</div>
      </div>
      <div class="exam-mode-grid">
        ${modes.map(m => {
          const best = storage.best[`${grade}-${m.key}`];
          return `<article class="exam-mode-card ${m.key}">
            <div class="exam-mode-top">
              <span class="exam-mode-icon">${m.icon}</span>
              <span class="exam-mode-badge">${m.badge}</span>
            </div>
            <h2>${m.key === 'levelup' ? m.title : m.name}</h2>
            <p class="exam-mode-desc">${m.desc}</p>
            <div class="exam-mode-meta">
              <span>📋 ${m.questionCount} câu</span>
              <span>⏱ ${Math.round(m.durationSeconds / 60)} phút</span>
            </div>
            <p class="exam-mode-scope"><strong>Phạm vi:</strong> ${m.scopeLabel}</p>
            <div class="exam-mode-foot">
              <span class="exam-best">${best !== undefined ? `🏆 Cao nhất: <b>${formatScore10(best)}</b>/10` : 'Chưa có điểm'}</span>
              ${isModeProLocked(m.key)
                ? `<button class="arena-outline-button" data-auth-upgrade>🔑 Mở khóa Pro →</button>`
                : `<button class="realm-main-button" data-exam-start="${m.key}">Bắt đầu làm đề →</button>`}
            </div>
          </article>`;
        }).join('')}
      </div>
      ${historyRows.length ? `<section class="exam-history">
        <div class="exam-section-head"><h2>📜 Lịch sử ôn thi gần đây</h2><span>Lưu trên thiết bị này</span></div>
        <div class="exam-history-list">${historyRows.map(item => `<div class="exam-history-row">
          <div>
            <strong>${item.title}</strong>
            <small>${item.date} · Đúng ${item.correct}/${item.total} câu · Thời gian ${formatClock(item.elapsedSeconds)}</small>
          </div>
          <span class="exam-history-score">${formatScore10(item.score10)}/10</span>
        </div>`).join('')}</div>
      </section>` : ''}
    </div>`;
  }

  function examActiveHtml() {
    const q = examSession.questions[examSession.currentIndex];
    const selected = examSession.answers[examSession.currentIndex];
    const answeredCount = examSession.answers.filter(a => a !== null).length;
    const total = examSession.questions.length;
    const letters = ['A', 'B', 'C', 'D'];
    return `<div class="exam-page">
      <div class="exam-topbar">
        <div>
          <span class="realm-overline">${examSession.badge} · TOÁN LỚP ${examSession.grade}</span>
          <h1>${examSession.title}</h1>
        </div>
        <div class="exam-topbar-actions">
          <div id="examClock" class="exam-clock ${examSession.remainingSeconds <= 60 ? 'warning' : ''}" role="timer" aria-live="off">⏱ ${formatClock(examSession.remainingSeconds)}</div>
          <span class="exam-progress-pill">Đã làm ${answeredCount}/${total}</span>
          <button class="realm-main-button" data-exam-submit>Nộp bài</button>
          <button class="arena-outline-button" data-exam-back>Thoát đề</button>
        </div>
      </div>
      <div class="exam-workspace">
        <section class="exam-question-card">
          <div class="exam-question-meta">
            <span>CÂU ${examSession.currentIndex + 1} / ${total}</span>
            <span class="exam-topic-tag">Lớp ${q.topicGrade} · ${q.topicName}</span>
          </div>
          <h2>${q.question}</h2>
          ${window.QuestionVisuals?.renderFor(q) || ''}
          <div class="exam-options">${q.options.map((option, i) => `<button class="exam-option ${selected === i ? 'selected' : ''}" data-exam-answer="${i}" aria-pressed="${selected === i}">
            <span class="exam-letter">${letters[i]}</span>
            <span>${option}</span>
          </button>`).join('')}</div>
          <div class="exam-nav-buttons">
            <button class="arena-outline-button" data-exam-prev ${examSession.currentIndex === 0 ? 'disabled' : ''}>← Câu trước</button>
            ${examSession.currentIndex < total - 1
              ? `<button class="realm-main-button" data-exam-next>Câu sau →</button>`
              : `<button class="realm-main-button" data-exam-submit>Hoàn thành & Nộp bài ✓</button>`}
          </div>
          <small class="exam-shortcut-hint">Mẹo: Nhấn phím A, B, C, D để chọn nhanh; phím mũi tên ← → để chuyển câu.</small>
        </section>
        <aside class="exam-navigator" aria-label="Danh sách câu hỏi">
          <div class="exam-nav-title">BẢNG CÂU HỎI</div>
          <div class="exam-number-grid">${examSession.questions.map((_, i) => `<button class="exam-num-btn ${i === examSession.currentIndex ? 'current' : ''} ${examSession.answers[i] !== null ? 'done' : ''}" data-exam-jump="${i}" aria-label="Câu ${i + 1}">${i + 1}</button>`).join('')}</div>
          <div class="exam-legend">
            <span><i class="dot current"></i> Đang xem</span>
            <span><i class="dot done"></i> Đã chọn</span>
            <span><i class="dot"></i> Chưa làm</span>
          </div>
        </aside>
      </div>
    </div>`;
  }

  function examResultHtml() {
    const r = examSession.result;
    const filter = examSession.reviewFilter || 'all';
    const items = examSession.questions.map((q, idx) => {
      const chosenIdx = examSession.answers[idx];
      const chosenText = Number.isInteger(chosenIdx) ? q.options[chosenIdx] : null;
      const ok = chosenText === q.answer;
      return {q, idx, chosenText, ok};
    }).filter(item => filter === 'wrong' ? !item.ok : true);

    return `<div class="exam-page">
      <div class="exam-result-hero ${r.rank.tone}">
        <div class="exam-result-scorebox">
          <span class="exam-result-emoji">${r.rank.icon}</span>
          <strong>${formatScore10(r.score10)}</strong>
          <small>THANG ĐIỂM 10</small>
        </div>
        <div class="exam-result-copy">
          <span class="realm-overline">KẾT QUẢ ${examSession.badge}</span>
          <h1>Xếp loại: ${r.rank.label}</h1>
          <p>${examSession.title} · Đúng <b>${r.correct}/${r.total}</b> câu · Thời gian làm bài <b>${formatClock(r.elapsedSeconds)}</b>.</p>
          <div class="exam-rewards">
            <span>✨ +${r.xpEarned} XP</span>
            <span>🪙 +${r.coinsEarned} xu</span>
          </div>
          <div class="exam-result-actions">
            <button class="realm-main-button" data-exam-start="${examSession.mode}">Làm đề mới →</button>
            <button class="arena-outline-button" data-exam-back>Về danh sách ôn thi</button>
          </div>
        </div>
      </div>

      <section class="exam-breakdown">
        <div class="exam-section-head"><h2>📊 Phân tích theo chủ đề</h2><span>Chọn chủ đề yếu để luyện thêm</span></div>
        <div class="exam-breakdown-grid">${r.topicBreakdown.map(t => {
          const pct = Math.round((t.correct / t.total) * 100);
          return `<div class="exam-topic-stat ${pct < 70 ? 'weak' : ''}">
            <div class="exam-topic-stat-top">
              <strong>${t.name} <small>(Lớp ${t.grade})</small></strong>
              <span>${t.correct}/${t.total} (${pct}%)</span>
            </div>
            <div class="exam-topic-bar"><span style="width:${pct}%"></span></div>
            ${pct < 100 ? `<button class="exam-practice-link" data-exam-practice="${t.key}" data-exam-practice-grade="${t.grade}">Luyện chủ đề này →</button>` : '<small class="exam-topic-ok">✓ Nắm vững chủ đề này</small>'}
          </div>`;
        }).join('')}</div>
      </section>

      <section class="exam-review">
        <div class="exam-section-head">
          <h2>📖 Chữa bài chi tiết</h2>
          <div class="exam-filter-tabs">
            <button class="${filter === 'all' ? 'active' : ''}" data-exam-filter="all">Tất cả (${r.total})</button>
            <button class="${filter === 'wrong' ? 'active' : ''}" data-exam-filter="wrong">Chỉ câu sai (${r.total - r.correct})</button>
          </div>
        </div>
        ${items.length ? `<div class="exam-review-list">${items.map(({q, idx, chosenText, ok}) => `<article class="exam-review-item ${ok ? 'ok' : 'wrong'}">
          <div class="exam-review-head">
            <strong>Câu ${idx + 1} · ${q.topicName}</strong>
            <span>${ok ? '✓ Đúng' : '✕ Sai'}</span>
          </div>
          <p class="exam-review-question">${q.question}</p>
          ${window.QuestionVisuals?.renderFor(q) || ''}
          <div class="exam-review-answers">
            <span>Bạn chọn: <b>${chosenText ?? 'Chưa trả lời'}</b></span>
            <span>Đáp án đúng: <b class="right">${q.answer}</b></span>
          </div>
          <p class="exam-review-explain">💡 ${q.explanation}</p>
        </article>`).join('')}</div>` : '<div class="exam-empty-review">🎉 Tuyệt vời! Không có câu sai nào trong bài thi này.</div>'}
      </section>
    </div>`;
  }

  function examPage() {
    if (!examSession) return examHubHtml();
    if (examSession.status === 'active') return examActiveHtml();
    return examResultHtml();
  }

  const renderBeforeExam = render;
  render = function () {
    if (view === 'exam') {
      const main = $('#mainContent');
      if (main) main.innerHTML = examPage();
      const crumb = $('#breadcrumbText');
      if (crumb) crumb.textContent = `Ôn thi lớp ${grade}`;
      document.querySelectorAll('[data-view]').forEach(b => b.classList.toggle('active', b.dataset.view === 'exam'));
      document.querySelectorAll('#sidebarGrades [data-grade]').forEach(b => b.classList.toggle('active', Number(b.dataset.grade) === grade));
      const chip = $('#realmTopLevel');
      if (chip && typeof realmGame === 'function' && typeof realmLevel === 'function') {
        const s = realmGame();
        chip.innerHTML = `⚡ Cấp ${realmLevel()} <span>·</span> 🪙 ${s.coins}`;
      }
      const avatar = $('.avatar');
      if (avatar && typeof characterImage === 'function' && typeof selectedCharacter === 'function') {
        avatar.innerHTML = `<img src="${characterImage(selectedCharacter())}" alt="">`;
      }
      return;
    }
    clearExamTimer();
    renderBeforeExam();
  };

  document.addEventListener('click', event => {
    const button = event.target.closest('button');
    if (!button) return;

    if (button.dataset.examGrade) {
      grade = Number(button.dataset.examGrade);
      try { localStorage.setItem('vtn-grade', grade); } catch {}
      render();
      return;
    }
    if (button.dataset.examStart) {
      startExam(button.dataset.examStart);
      return;
    }
    if (button.dataset.examAnswer !== undefined && examSession?.status === 'active') {
      examSession.answers[examSession.currentIndex] = Number(button.dataset.examAnswer);
      window.SoundFX?.play('click');
      render();
      return;
    }
    if (button.dataset.examJump !== undefined && examSession?.status === 'active') {
      const idx = Number(button.dataset.examJump);
      if (idx >= 0 && idx < examSession.questions.length) {
        examSession.currentIndex = idx;
        render();
      }
      return;
    }
    if (button.dataset.examPrev !== undefined && examSession?.status === 'active') {
      if (examSession.currentIndex > 0) {
        examSession.currentIndex--;
        render();
      }
      return;
    }
    if (button.dataset.examNext !== undefined && examSession?.status === 'active') {
      if (examSession.currentIndex < examSession.questions.length - 1) {
        examSession.currentIndex++;
        render();
      }
      return;
    }
    if (button.dataset.examSubmit !== undefined) {
      submitExam();
      return;
    }
    if (button.dataset.examBack !== undefined) {
      clearExamTimer();
      examSession = null;
      render();
      window.scrollTo(0, 0);
      return;
    }
    if (button.dataset.examFilter && examSession?.status === 'submitted') {
      examSession.reviewFilter = button.dataset.examFilter;
      render();
      return;
    }
    if (button.dataset.examPractice) {
      const targetGrade = Number(button.dataset.examPracticeGrade);
      if (targetGrade >= 1 && targetGrade <= 5) {
        grade = targetGrade;
        try { localStorage.setItem('vtn-grade', grade); } catch {}
      }
      clearExamTimer();
      examSession = null;
      if (typeof startArenaPractice === 'function') {
        startArenaPractice(button.dataset.examPractice);
      }
      return;
    }
    if (button.dataset.view === 'exam' && examSession?.status === 'active') {
      startExamTimer();
    }
  });

  document.addEventListener('keydown', event => {
    if (view !== 'exam' || examSession?.status !== 'active' || event.altKey || event.ctrlKey || event.metaKey) return;
    const key = event.key.toLowerCase();
    const answerIndex = 'abcd'.indexOf(key);
    if (answerIndex >= 0) {
      event.preventDefault();
      examSession.answers[examSession.currentIndex] = answerIndex;
      window.SoundFX?.play('click');
      render();
      return;
    }
    if (event.key === 'ArrowLeft' && examSession.currentIndex > 0) {
      event.preventDefault();
      examSession.currentIndex--;
      render();
    } else if (event.key === 'ArrowRight' && examSession.currentIndex < examSession.questions.length - 1) {
      event.preventDefault();
      examSession.currentIndex++;
      render();
    }
  });
})();
