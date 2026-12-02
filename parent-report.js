/* Báo cáo học tập dành cho Phụ huynh & Bảng quản trị mã kích hoạt cho Admin. */
(function () {
  if (typeof progress !== 'function') return;
  const previousProgress = progress;

  let adminLicensesCache = null;
  let adminLoading = false;
  let adminMessage = '';

  function buildParentStats() {
    const d = typeof data === 'function' ? data() : {};
    const s = typeof realmStats === 'function' ? realmStats() : { questions: 0, correct: 0, sessions: 0, xp: 0, coins: 0, streak: 0 };
    const exams = window.MathExam?.readStorage?.() || { best: {}, history: [] };
    const topicRows = [];

    for (const g of GRADES) {
      for (const t of g.topics) {
        const rec = d[t[0]];
        if (rec && rec.questions > 0) {
          const accuracy = Math.round((rec.correct / rec.questions) * 100);
          topicRows.push({
            key: t[0],
            name: t[1],
            grade: g.id,
            sessions: rec.sessions,
            correct: rec.correct,
            questions: rec.questions,
            accuracy
          });
        }
      }
    }

    const strongTopics = topicRows.filter(x => x.accuracy >= 80).sort((a, b) => b.accuracy - a.accuracy).slice(0, 4);
    const weakTopics = topicRows.filter(x => x.accuracy < 80).sort((a, b) => a.accuracy - b.accuracy).slice(0, 4);
    const overallPct = s.questions ? Math.round((s.correct / s.questions) * 100) : 0;
    const avgExam = exams.history.length
      ? (exams.history.reduce((sum, item) => sum + Number(item.score10 || 0), 0) / exams.history.length).toFixed(1).replace('.', ',')
      : '—';

    return { s, exams, overallPct, avgExam, strongTopics, weakTopics };
  }

  function formatShareText(report) {
    const user = window.AuthGate?.currentUser?.();
    const studentName = user?.displayName || 'Học sinh';
    const weakList = report.weakTopics.length
      ? report.weakTopics.map(t => `- ${t.name} (Lớp ${t.grade}): ${t.accuracy}%`).join('\n')
      : '- Chưa có chủ đề yếu';
    return [
      `📊 BÁO CÁO HỌC TẬP TOÁN — ${studentName}`,
      `• Số câu đã luyện: ${report.s.questions} câu (Đúng ${report.overallPct}%)`,
      `• Chuỗi học liên tiếp: ${report.s.streak} ngày · Cấp ${typeof realmLevel === 'function' ? realmLevel() : 1}`,
      `• Đề thi đã nộp: ${report.exams.history.length} đề (Điểm TB: ${report.avgExam}/10)`,
      `• Chủ đề cần ôn thêm:\n${weakList}`
    ].join('\n');
  }

  function adminPanelHtml() {
    const user = window.AuthGate?.currentUser?.();
    if (!user || user.role !== 'admin') return '';
    const listHtml = adminLoading
      ? '<p class="pr-muted">Đang tải danh sách mã từ Cloudflare D1...</p>'
      : !adminLicensesCache
        ? '<p class="pr-muted">Bấm "Tải danh sách mã" để xem các mã kích hoạt đã phát hành.</p>'
        : !adminLicensesCache.length
          ? '<p class="pr-muted">Chưa có mã kích hoạt nào.</p>'
          : `<div class="pr-license-table">${adminLicensesCache.slice(0, 30).map(item => {
              const used = item.used_count >= item.max_uses;
              return `<div class="pr-license-row ${used ? 'used' : 'avail'}">
                <div class="pr-license-main">
                  <code>${item.code}</code>
                  <small>${item.plan_days} ngày · ${item.note || 'Gói Pro'}</small>
                </div>
                <div class="pr-license-state">
                  <span>${used ? `Đã dùng (${item.used_by_username || 'HS'})` : '✓ Chưa dùng'}</span>
                  <button type="button" class="pr-copy-mini" data-copy-code="${item.code}">Copy</button>
                </div>
              </div>`;
            }).join('')}</div>`;

    return `<section class="pr-admin-card">
      <div class="pr-head">
        <div>
          <span class="realm-overline">🔑 QUẢN TRỊ VIÊN</span>
          <h2>Quản lý mã kích hoạt Pro</h2>
        </div>
        <button type="button" class="arena-outline-button" id="adminRefreshLicensesBtn">↻ Tải danh sách mã</button>
      </div>
      <div class="pr-admin-form">
        <label>Số lượng: <select id="adminLicenseCount"><option value="1">1 mã</option><option value="5" selected>5 mã</option><option value="10">10 mã</option></select></label>
        <label>Thời hạn: <select id="adminLicenseDays"><option value="30">30 ngày</option><option value="90">90 ngày</option><option value="365" selected>365 ngày</option></select></label>
        <input id="adminLicenseNote" type="text" placeholder="Ghi chú (VD: Lớp 5A)" maxlength="80">
        <button type="button" class="realm-main-button" id="adminCreateLicenseBtn">+ Tạo mã mới</button>
      </div>
      ${adminMessage ? `<div class="pr-admin-msg">${adminMessage}</div>` : ''}
      ${listHtml}
    </section>`;
  }

  progress = function () {
    const baseHtml = previousProgress();
    const report = buildParentStats();
    const user = window.AuthGate?.currentUser?.();
    const isProUser = window.AuthGate?.isPro?.();
    const planText = user
      ? (user.role === 'admin' ? '🛡️ Quản trị viên (Toàn quyền)' : isProUser ? '👑 Tài khoản Pro' : '🌱 Tài khoản Dùng thử')
      : '🏫 Truy cập bằng Mã lớp';

    const parentHtml = `<section class="pr-section">
      <div class="pr-head">
        <div>
          <span class="realm-overline">👨‍👩‍👧‍👦 DÀNH CHO PHỤ HUYNH</span>
          <h2>Báo cáo kết quả & Lộ trình ôn tập</h2>
          <p>${planText}${user && !isProUser ? ' · <button type="button" class="pr-inline-link" data-auth-upgrade>Nhập mã kích hoạt Pro →</button>' : ''}</p>
        </div>
        <button type="button" class="arena-outline-button" id="copyParentReportBtn">📋 Sao chép báo cáo</button>
      </div>

      <div class="pr-kpi-grid">
        <div class="pr-kpi"><strong>${report.s.questions}</strong><small>Tổng câu đã làm</small></div>
        <div class="pr-kpi"><strong>${report.overallPct}%</strong><small>Tỉ lệ trả lời đúng</small></div>
        <div class="pr-kpi"><strong>${report.exams.history.length}</strong><small>Đề thi đã nộp</small></div>
        <div class="pr-kpi"><strong>${report.avgExam}/10</strong><small>Điểm thi trung bình</small></div>
      </div>

      <div class="pr-analysis-grid">
        <div class="pr-analysis-box good">
          <h3>🌟 Chủ đề làm tốt (≥ 80%)</h3>
          ${report.strongTopics.length
            ? report.strongTopics.map(t => `<div class="pr-topic-line"><span>Lớp ${t.grade} · ${t.name}</span><b>${t.accuracy}%</b></div>`).join('')
            : '<p class="pr-muted">Con cần luyện thêm ít nhất 1 lượt để hiển thị điểm mạnh.</p>'}
        </div>
        <div class="pr-analysis-box warn">
          <h3>🎯 Chủ đề cần ôn thêm (&lt; 80%)</h3>
          ${report.weakTopics.length
            ? report.weakTopics.map(t => `<div class="pr-topic-line">
                <span>Lớp ${t.grade} · ${t.name} (${t.accuracy}%)</span>
                <button type="button" class="pr-practice-btn" data-pr-practice="${t.key}" data-pr-grade="${t.grade}">Luyện ngay →</button>
              </div>`).join('')
            : '<p class="pr-muted">Hiện chưa có chủ đề nào dưới 80%. Rất tốt!</p>'}
        </div>
      </div>
    </section>${adminPanelHtml()}`;

    return baseHtml + parentHtml;
  };

  async function loadAdminLicenses() {
    if (!window.AuthGate?.apiRequest) return;
    adminLoading = true;
    adminMessage = '';
    if (typeof render === 'function' && view === 'progress') render();
    try {
      const res = await window.AuthGate.apiRequest('/api/admin/licenses');
      adminLicensesCache = res.licenses || [];
    } catch (err) {
      adminMessage = `Lỗi: ${err.message}`;
    } finally {
      adminLoading = false;
      if (typeof render === 'function' && view === 'progress') render();
    }
  }

  document.addEventListener('click', async event => {
    const btn = event.target.closest('button');
    if (!btn) return;

    if (btn.id === 'copyParentReportBtn') {
      const text = formatShareText(buildParentStats());
      try {
        await navigator.clipboard.writeText(text);
        btn.textContent = '✓ Đã sao chép!';
        setTimeout(() => { btn.textContent = '📋 Sao chép báo cáo'; }, 2200);
      } catch {}
      return;
    }

    if (btn.dataset.prPractice) {
      const g = Number(btn.dataset.prGrade);
      if (g >= 1 && g <= 5) {
        grade = g;
        try { localStorage.setItem('vtn-grade', String(g)); } catch {}
      }
      if (typeof startArenaPractice === 'function') startArenaPractice(btn.dataset.prPractice);
      return;
    }

    if (btn.id === 'adminRefreshLicensesBtn') {
      loadAdminLicenses();
      return;
    }

    if (btn.id === 'adminCreateLicenseBtn') {
      const count = Number(document.getElementById('adminLicenseCount')?.value || 5);
      const planDays = Number(document.getElementById('adminLicenseDays')?.value || 365);
      const note = document.getElementById('adminLicenseNote')?.value || '';
      btn.disabled = true;
      adminMessage = 'Đang tạo mã trên Cloudflare D1...';
      try {
        const res = await window.AuthGate.apiRequest('/api/admin/licenses', {
          method: 'POST',
          body: JSON.stringify({ count, planDays, note })
        });
        adminMessage = `✓ Đã tạo ${res.created.length} mã mới: ${res.created.map(x => x.code).join(', ')}`;
        await loadAdminLicenses();
      } catch (err) {
        adminMessage = `Lỗi: ${err.message}`;
        if (typeof render === 'function') render();
      }
      return;
    }

    if (btn.dataset.copyCode) {
      try {
        await navigator.clipboard.writeText(btn.dataset.copyCode);
        btn.textContent = '✓';
        setTimeout(() => { btn.textContent = 'Copy'; }, 1500);
      } catch {}
    }
  });
})();
