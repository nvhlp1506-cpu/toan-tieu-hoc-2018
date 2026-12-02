/* Báo cáo học tập dành cho Phụ huynh & Bảng quản trị VietQR / Mã kích hoạt cho Admin. */
(function () {
  if (typeof progress !== 'function') return;
  const previousProgress = progress;

  const BANKS = [
    ['MB', 'MB Bank'], ['VCB', 'Vietcombank'], ['TCB', 'Techcombank'],
    ['BIDV', 'BIDV'], ['ICB', 'VietinBank'], ['ACB', 'ACB'],
    ['VPB', 'VPBank'], ['TPB', 'TPBank'], ['MSB', 'MSB'],
    ['VIB', 'VIB'], ['SHB', 'SHB'], ['HDB', 'HDBank']
  ];

  let adminLicensesCache = null;
  let adminOrdersCache = null;
  let adminSettingsCache = null;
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
    const cfg = adminSettingsCache || { bank_code: '', account_no: '', account_name: '', price_day: 10000, price_month: 29000, price_semester: 49000, price_year: 99000, price_lifetime: 199000, support_zalo: '', webhook_secret: '' };
    const webhookUrl = `${window.AuthGate.API_BASE}/api/webhook/sepay`;
    const basePageUrl = typeof window !== 'undefined' && window.location ? `${window.location.origin}${window.location.pathname}` : 'https://nvhlp1506-cpu.github.io/toan-tieu-hoc-2018/';

    const ordersHtml = !adminOrdersCache
      ? '<p class="pr-muted">Bấm "Tải dữ liệu Admin" để xem đơn chuyển khoản VietQR.</p>'
      : !adminOrdersCache.length
        ? '<p class="pr-muted">Chưa có đơn thanh toán VietQR nào.</p>'
        : `<div class="pr-license-table">${adminOrdersCache.slice(0, 20).map(o => {
            const paid = o.status === 'paid';
            return `<div class="pr-license-row ${paid ? 'used' : 'avail'}">
              <div class="pr-license-main">
                <code>${o.order_code}</code>
                <small>${o.username || 'HS'} · ${Number(o.amount).toLocaleString('vi-VN')}đ (${o.plan_days >= 36500 ? 'Vĩnh viễn' : `${o.plan_days} ngày`})</small>
              </div>
              <div class="pr-license-state">
                <span>${paid ? '✓ Đã thanh toán' : '⏳ Chờ thanh toán'}</span>
                ${paid ? '' : `<button type="button" class="pr-copy-mini" data-approve-order="${o.order_code}">Duyệt ngay</button>`}
              </div>
            </div>`;
          }).join('')}</div>`;

    const listHtml = adminLoading
      ? '<p class="pr-muted">Đang tải dữ liệu từ Cloudflare D1...</p>'
      : !adminLicensesCache
        ? '<p class="pr-muted">Bấm "Tải dữ liệu Admin" để xem các mã kích hoạt đã phát hành.</p>'
        : !adminLicensesCache.length
          ? '<p class="pr-muted">Chưa có mã kích hoạt nào.</p>'
          : `<div class="pr-license-table">${adminLicensesCache.slice(0, 30).map(item => {
              const used = item.used_count >= item.max_uses;
              const oneTapUrl = `${basePageUrl}?code=${encodeURIComponent(item.code)}`;
              return `<div class="pr-license-row ${used ? 'used' : 'avail'}">
                <div class="pr-license-main">
                  <code>${item.code}</code>
                  <small>${item.plan_days >= 36500 ? 'Vĩnh viễn' : `${item.plan_days} ngày`} · ${item.note || 'Gói Pro'}</small>
                </div>
                <div class="pr-license-state">
                  <span>${used ? `Đã dùng (${item.used_by_username || 'HS'})` : '✓ Chưa dùng'}</span>
                  <button type="button" class="pr-copy-mini" data-copy-code="${item.code}">Copy mã</button>
                  ${used ? '' : `<button type="button" class="pr-copy-mini" data-copy-code="${oneTapUrl}">Copy link</button>`}
                </div>
              </div>`;
            }).join('')}</div>`;

    return `<section class="pr-admin-card">
      <div class="pr-head">
        <div>
          <span class="realm-overline">🔑 QUẢN TRỊ VIÊN</span>
          <h2>Thu tiền tự động VietQR & Quản lý Pro</h2>
        </div>
        <button type="button" class="arena-outline-button" id="adminRefreshAllBtn">↻ Tải dữ liệu Admin</button>
      </div>
      ${adminMessage ? `<div class="pr-admin-msg">${adminMessage}</div>` : ''}

      <div class="pr-subcard">
        <h3>🏦 1. Cấu hình tài khoản nhận tiền VietQR (SePay Webhook)</h3>
        <div class="pr-settings-grid">
          <label>Ngân hàng
            <select id="adminBankCode">
              <option value="">-- Chọn ngân hàng --</option>
              ${BANKS.map(([code, name]) => `<option value="${code}" ${cfg.bank_code === code ? 'selected' : ''}>${code} - ${name}</option>`).join('')}
            </select>
          </label>
          <label>Số tài khoản
            <input id="adminAccountNo" type="text" value="${cfg.account_no || ''}" placeholder="VD: 0987654321">
          </label>
          <label>Tên chủ TK (IN HOA không dấu)
            <input id="adminAccountName" type="text" value="${cfg.account_name || ''}" placeholder="VD: NGUYEN VAN HUY">
          </label>
          <label>Giá Gói 1 ngày (đ)
            <input id="adminPriceDay" type="number" min="1000" step="1000" value="${cfg.price_day || 10000}">
          </label>
          <label>Giá Gói 1 tháng 30 ngày (đ)
            <input id="adminPriceMonth" type="number" min="1000" step="1000" value="${cfg.price_month || 29000}">
          </label>
          <label>Giá Gói 1 năm 365 ngày (đ)
            <input id="adminPriceYear" type="number" min="1000" step="1000" value="${cfg.price_year || 99000}">
          </label>
          <label>Giá Gói Vĩnh viễn (đ)
            <input id="adminPriceLifetime" type="number" min="1000" step="1000" value="${cfg.price_lifetime || 199000}">
          </label>
          <label>Zalo / SĐT hỗ trợ
            <input id="adminZalo" type="text" value="${cfg.support_zalo || ''}" placeholder="VD: 0987654321">
          </label>
        </div>
        <div class="pr-webhook-box">
          <div><span>Webhook URL (dán vào SePay):</span><code>${webhookUrl}</code> <button type="button" class="pr-copy-mini" data-copy-code="${webhookUrl}">Copy</button></div>
          <div><span>API Key (Header Authorization):</span><code>${cfg.webhook_secret || '(Bấm Tải dữ liệu Admin để xem)'}</code> ${cfg.webhook_secret ? `<button type="button" class="pr-copy-mini" data-copy-code="${cfg.webhook_secret}">Copy</button>` : ''}</div>
        </div>
        <button type="button" class="realm-main-button" id="adminSaveSettingsBtn">💾 Lưu cấu hình VietQR</button>
      </div>

      <div class="pr-subcard">
        <h3>⚡ 2. Nâng Pro trực tiếp theo tên tài khoản</h3>
        <div class="pr-admin-form">
          <input id="adminUpgradeUser" type="text" placeholder="Tên đăng nhập (vd: minhanh5a)">
          <select id="adminUpgradeDays"><option value="1">1 ngày</option><option value="30">1 tháng (30 ngày)</option><option value="365" selected>1 năm (365 ngày)</option><option value="36500">Vĩnh viễn</option></select>
          <button type="button" class="realm-main-button" id="adminUpgradeUserBtn">👑 Nâng Pro ngay</button>
        </div>
      </div>

      <div class="pr-subcard">
        <h3>🧾 3. Đơn chuyển khoản VietQR gần đây</h3>
        ${ordersHtml}
      </div>

      <div class="pr-subcard">
        <h3>🎟️ 4. Tạo mã kích hoạt dùng 1 lần / Link 1 chạm</h3>
        <div class="pr-admin-form">
          <label>Số lượng: <select id="adminLicenseCount"><option value="1">1 mã</option><option value="5" selected>5 mã</option><option value="10">10 mã</option></select></label>
          <label>Thời hạn: <select id="adminLicenseDays"><option value="1">1 ngày</option><option value="30">1 tháng (30 ngày)</option><option value="365" selected>1 năm (365 ngày)</option><option value="36500">Vĩnh viễn</option></select></label>
          <input id="adminLicenseNote" type="text" placeholder="Ghi chú (VD: Lớp 5A)" maxlength="80">
          <button type="button" class="realm-main-button" id="adminCreateLicenseBtn">+ Tạo mã mới</button>
        </div>
        ${listHtml}
      </div>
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
          <p>${planText}${user && !isProUser ? ' · <button type="button" class="pr-inline-link" data-auth-upgrade>Nâng cấp Pro qua VietQR →</button>' : ''}</p>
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

  async function loadAdminData(keepMessage = false) {
    if (!window.AuthGate?.apiRequest) return;
    adminLoading = true;
    if (!keepMessage) adminMessage = '';
    if (typeof render === 'function' && view === 'progress') render();
    try {
      const [licRes, ordRes, setRes] = await Promise.all([
        window.AuthGate.apiRequest('/api/admin/licenses'),
        window.AuthGate.apiRequest('/api/admin/orders'),
        window.AuthGate.apiRequest('/api/admin/payment-settings')
      ]);
      adminLicensesCache = licRes.licenses || [];
      adminOrdersCache = ordRes.orders || [];
      adminSettingsCache = setRes.settings || null;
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

    if (btn.id === 'adminRefreshAllBtn') {
      loadAdminData(false);
      return;
    }

    if (btn.id === 'adminSaveSettingsBtn') {
      btn.disabled = true;
      adminMessage = 'Đang lưu cấu hình VietQR...';
      try {
        const res = await window.AuthGate.apiRequest('/api/admin/payment-settings', {
          method: 'PUT',
          body: JSON.stringify({
            bankCode: document.getElementById('adminBankCode')?.value || '',
            accountNo: document.getElementById('adminAccountNo')?.value || '',
            accountName: document.getElementById('adminAccountName')?.value || '',
            priceDay: Number(document.getElementById('adminPriceDay')?.value || 10000),
            priceMonth: Number(document.getElementById('adminPriceMonth')?.value || 29000),
            priceYear: Number(document.getElementById('adminPriceYear')?.value || 99000),
            priceLifetime: Number(document.getElementById('adminPriceLifetime')?.value || 199000),
            supportZalo: document.getElementById('adminZalo')?.value || ''
          })
        });
        adminSettingsCache = res.settings;
        adminMessage = '✓ Đã lưu cấu hình VietQR thành công!';
      } catch (err) {
        adminMessage = `Lỗi: ${err.message}`;
      } finally {
        if (typeof render === 'function' && view === 'progress') render();
      }
      return;
    }

    if (btn.id === 'adminUpgradeUserBtn') {
      const username = document.getElementById('adminUpgradeUser')?.value || '';
      const planDays = Number(document.getElementById('adminUpgradeDays')?.value || 365);
      btn.disabled = true;
      try {
        const res = await window.AuthGate.apiRequest('/api/admin/users/upgrade', {
          method: 'POST',
          body: JSON.stringify({ username, planDays })
        });
        adminMessage = `✓ Đã nâng tài khoản "${res.user.username}" lên Pro (${planDays >= 36500 ? 'Vĩnh viễn' : `${planDays} ngày`}).`;
      } catch (err) {
        adminMessage = `Lỗi: ${err.message}`;
      } finally {
        if (typeof render === 'function' && view === 'progress') render();
      }
      return;
    }

    if (btn.dataset.approveOrder) {
      btn.disabled = true;
      try {
        await window.AuthGate.apiRequest('/api/admin/orders/approve', {
          method: 'POST',
          body: JSON.stringify({ orderCode: btn.dataset.approveOrder })
        });
        adminMessage = `✓ Đã duyệt đơn ${btn.dataset.approveOrder} và mở khóa Pro cho học sinh.`;
        await loadAdminData(true);
      } catch (err) {
        adminMessage = `Lỗi: ${err.message}`;
        if (typeof render === 'function' && view === 'progress') render();
      }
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
        await loadAdminData(true);
      } catch (err) {
        adminMessage = `Lỗi: ${err.message}`;
        if (typeof render === 'function') render();
      }
      return;
    }

    if (btn.dataset.copyCode) {
      const old = btn.textContent;
      try {
        await navigator.clipboard.writeText(btn.dataset.copyCode);
        btn.textContent = '✓';
        setTimeout(() => { btn.textContent = old; }, 1500);
      } catch {}
    }
  });
})();
