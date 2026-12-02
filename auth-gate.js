/* Cổng đăng nhập (Tài khoản Cloud / Mã lớp nhanh), đồng bộ tiến độ D1 và nâng cấp Pro tự động qua VietQR. */
(function () {
  const API_BASE = 'https://toan-tieu-hoc-api.toan-tieu-hoc-vn.workers.dev';
  const STORAGE_KEY = 'vqt-access-v1';
  const CLOUD_KEY = 'vqt-cloud-session';
  const PASS_HASH = 'de12383c1f8a69ffc47b40722510eb292d5ca25419ee4d9422d61ca5bb10deb7';
  const SYNC_KEYS = ['vtn-grade', 'vtn-progress', 'vqt-game', 'vqt-arena', 'vqt-characters', 'vqt-exams'];
  const viMoney = new Intl.NumberFormat('vi-VN');

  const K = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ]);

  function utf8Bytes(str) {
    if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(str);
    const encoded = unescape(encodeURIComponent(str));
    const out = new Uint8Array(encoded.length);
    for (let i = 0; i < encoded.length; i++) out[i] = encoded.charCodeAt(i);
    return out;
  }

  function rotr(value, bits) {
    return (value >>> bits) | (value << (32 - bits));
  }

  function sha256(str) {
    const bytes = utf8Bytes(String(str));
    const bitLen = bytes.length * 8;
    const paddedLen = Math.ceil((bytes.length + 9) / 64) * 64;
    const padded = new Uint8Array(paddedLen);
    padded.set(bytes);
    padded[bytes.length] = 0x80;
    const view = new DataView(padded.buffer);
    view.setUint32(paddedLen - 8, Math.floor(bitLen / 0x100000000), false);
    view.setUint32(paddedLen - 4, bitLen >>> 0, false);

    const H = new Uint32Array([
      0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a,
      0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19
    ]);
    const W = new Uint32Array(64);

    for (let offset = 0; offset < paddedLen; offset += 64) {
      for (let i = 0; i < 16; i++) W[i] = view.getUint32(offset + i * 4, false);
      for (let i = 16; i < 64; i++) {
        const s0 = rotr(W[i - 15], 7) ^ rotr(W[i - 15], 18) ^ (W[i - 15] >>> 3);
        const s1 = rotr(W[i - 2], 17) ^ rotr(W[i - 2], 19) ^ (W[i - 2] >>> 10);
        W[i] = (W[i - 16] + s0 + W[i - 7] + s1) >>> 0;
      }
      let [a, b, c, d, e, f, g, h] = H;
      for (let i = 0; i < 64; i++) {
        const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
        const ch = (e & f) ^ (~e & g);
        const temp1 = (h + S1 + ch + K[i] + W[i]) >>> 0;
        const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
        const maj = (a & b) ^ (a & c) ^ (b & c);
        const temp2 = (S0 + maj) >>> 0;
        h = g; g = f; f = e; e = (d + temp1) >>> 0;
        d = c; c = b; b = a; a = (temp1 + temp2) >>> 0;
      }
      H[0] = (H[0] + a) >>> 0; H[1] = (H[1] + b) >>> 0;
      H[2] = (H[2] + c) >>> 0; H[3] = (H[3] + d) >>> 0;
      H[4] = (H[4] + e) >>> 0; H[5] = (H[5] + f) >>> 0;
      H[6] = (H[6] + g) >>> 0; H[7] = (H[7] + h) >>> 0;
    }

    return Array.from(H, word => word.toString(16).padStart(8, '0')).join('');
  }

  function normalizeCode(code) {
    return String(code || '').trim().toUpperCase();
  }

  function verifyCode(code) {
    const clean = normalizeCode(code);
    if (!clean) return false;
    return sha256(clean) === PASS_HASH;
  }

  function readCloudSession() {
    try {
      const raw = JSON.parse(localStorage.getItem(CLOUD_KEY) || 'null');
      return raw && raw.token && raw.user ? raw : null;
    } catch {
      return null;
    }
  }

  function writeCloudSession(session) {
    try {
      if (session) localStorage.setItem(CLOUD_KEY, JSON.stringify(session));
      else localStorage.removeItem(CLOUD_KEY);
    } catch {}
  }

  function hasQuickCode() {
    try { return localStorage.getItem(STORAGE_KEY) === PASS_HASH; } catch { return false; }
  }

  function isUnlocked() {
    return hasQuickCode() || !!readCloudSession()?.token;
  }

  function currentUser() {
    return readCloudSession()?.user || null;
  }

  function getToken() {
    return readCloudSession()?.token || null;
  }

  function isPro() {
    if (hasQuickCode()) return true;
    const user = currentUser();
    if (!user) return false;
    return user.role === 'admin' || user.licenseStatus === 'pro';
  }

  function unlock(code) {
    if (!verifyCode(code)) return false;
    try { localStorage.setItem(STORAGE_KEY, PASS_HASH); } catch {}
    return true;
  }

  function lock() {
    const token = getToken();
    if (token && typeof fetch === 'function') {
      fetch(`${API_BASE}/api/auth/logout`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }
      }).catch(() => {});
    }
    try { localStorage.removeItem(STORAGE_KEY); } catch {}
    writeCloudSession(null);
  }

  async function apiRequest(path, options = {}) {
    const token = getToken();
    const headers = { 'Content-Type': 'application/json', ...(options.headers || {}) };
    if (token) headers.Authorization = `Bearer ${token}`;
    const res = await fetch(`${API_BASE}${path}`, { ...options, headers });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || `Lỗi máy chủ (${res.status})`);
    return data;
  }

  function collectProgressPayload() {
    const payload = {};
    try {
      for (const k of SYNC_KEYS) {
        const val = localStorage.getItem(k);
        if (val !== null) payload[k] = val;
      }
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key && key.startsWith('vqt-bank-cursor-')) {
          payload[key] = localStorage.getItem(key);
        }
      }
    } catch {}
    return payload;
  }

  function applyProgressPayload(payload) {
    if (!payload || typeof payload !== 'object') return;
    try {
      for (const [k, v] of Object.entries(payload)) {
        if (typeof v === 'string' && (SYNC_KEYS.includes(k) || k.startsWith('vqt-bank-cursor-'))) {
          localStorage.setItem(k, v);
        }
      }
      if (payload['vtn-grade'] && typeof grade !== 'undefined') {
        const parsed = Number(payload['vtn-grade']);
        if (parsed >= 1 && parsed <= 5) grade = parsed;
      }
    } catch {}
  }

  let syncTimer = null;
  let lastSyncedJson = '';

  async function syncProgress(force = false) {
    if (!getToken()) return;
    const payload = collectProgressPayload();
    const serialized = JSON.stringify(payload);
    if (!force && serialized === lastSyncedJson) return;
    try {
      await apiRequest('/api/progress', {
        method: 'PUT',
        body: JSON.stringify({ payload })
      });
      lastSyncedJson = serialized;
    } catch {}
  }

  function scheduleSync() {
    if (!getToken()) return;
    clearTimeout(syncTimer);
    syncTimer = setTimeout(() => syncProgress(false), 1400);
  }

  function urlActivationCode() {
    if (typeof window === 'undefined' || !window.location) return '';
    try {
      return normalizeCode(new URLSearchParams(window.location.search).get('code') || '');
    } catch {
      return '';
    }
  }

  function clearUrlCode() {
    if (typeof window === 'undefined' || !window.history?.replaceState) return;
    try {
      const u = new URL(window.location.href);
      if (u.searchParams.has('code')) {
        u.searchParams.delete('code');
        window.history.replaceState({}, '', u.pathname + u.search + u.hash);
      }
    } catch {}
  }

  function syncTopButtons() {
    if (typeof document === 'undefined') return;
    const actions = document.querySelector('.top-actions');
    if (!actions) return;

    let statusEl = document.getElementById('authStatusChip');
    let logoutBtn = document.getElementById('authLogoutBtn');

    if (!isUnlocked()) {
      statusEl?.remove();
      logoutBtn?.remove();
      return;
    }

    const user = currentUser();
    if (user) {
      if (!statusEl) {
        statusEl = document.createElement('button');
        statusEl.id = 'authStatusChip';
        statusEl.type = 'button';
        actions.appendChild(statusEl);
      }
      if (user.role === 'admin') {
        statusEl.className = 'auth-status-chip pro';
        statusEl.textContent = '🛡️ Admin';
        statusEl.removeAttribute('data-auth-upgrade');
      } else if (isPro()) {
        statusEl.className = 'auth-status-chip pro';
        statusEl.textContent = `👑 ${user.displayName}`;
        statusEl.removeAttribute('data-auth-upgrade');
      } else {
        statusEl.className = 'auth-status-chip free';
        statusEl.textContent = '🌱 Nâng cấp Pro';
        statusEl.setAttribute('data-auth-upgrade', '1');
      }
    } else {
      statusEl?.remove();
    }

    if (!logoutBtn) {
      logoutBtn = document.createElement('button');
      logoutBtn.id = 'authLogoutBtn';
      logoutBtn.type = 'button';
      logoutBtn.className = 'auth-lock-btn';
      logoutBtn.textContent = '🔒 Khóa';
      logoutBtn.setAttribute('aria-label', 'Khóa lại và đăng xuất');
      logoutBtn.addEventListener('click', () => {
        lock();
        syncGate();
      });
      actions.appendChild(logoutBtn);
    }
  }

  function removeGate() {
    document.body.classList.remove('auth-locked');
    document.getElementById('authGate')?.remove();
    syncTopButtons();
  }

  function openUpgradeModal(prefillCode = '') {
    if (typeof document === 'undefined') return;
    document.getElementById('authUpgradeModal')?.remove();
    const user = currentUser();
    const initialTab = prefillCode ? 'code' : 'qr';
    let pollTimer = null;
    let activeOrderCode = '';

    const modal = document.createElement('div');
    modal.id = 'authUpgradeModal';
    modal.className = 'auth-upgrade-modal';
    modal.setAttribute('role', 'dialog');
    modal.setAttribute('aria-modal', 'true');
    modal.innerHTML = `<div class="auth-card auth-upgrade-card">
      <button type="button" class="auth-modal-close" id="authUpgradeClose" aria-label="Đóng">×</button>
      <div class="auth-crest" aria-hidden="true">👑</div>
      <span class="auth-kicker">MỞ KHÓA TOÀN BỘ 500 ẢI & ÔN THI</span>
      <h1>Nâng cấp tài khoản Pro</h1>
      <div class="auth-tabs auth-tabs-2" role="tablist">
        <button type="button" class="${initialTab === 'qr' ? 'active' : ''}" data-up-tab="qr">📱 Quét VietQR (Tự động)</button>
        <button type="button" class="${initialTab === 'code' ? 'active' : ''}" data-up-tab="code">🔑 Nhập mã kích hoạt</button>
      </div>

      <div data-up-panel="qr" ${initialTab === 'qr' ? '' : 'hidden'}>
        <div id="authQrBody" class="auth-qr-body">
          <p class="auth-desc">Đang tải thông tin gói nâng cấp...</p>
        </div>
      </div>

      <form class="auth-form" id="authUpgradeForm" data-up-panel="code" ${initialTab === 'code' ? '' : 'hidden'}>
        <p class="auth-desc">${user
          ? `Tài khoản <b>${user.displayName}</b>. Nhập mã kích hoạt để mở khóa ngay lập tức.`
          : 'Vui lòng đăng nhập bằng tài khoản học sinh trước khi nhập mã.'}</p>
        <label class="auth-label" for="authLicenseInput">Mã kích hoạt (VD: VQT-XXXX-XXXX)</label>
        <div class="auth-input-wrap">
          <input id="authLicenseInput" type="text" autocomplete="off" autocapitalize="characters" placeholder="VQT-XXXX-XXXX" value="${prefillCode}" required>
        </div>
        <div class="auth-error" id="authUpgradeError" role="alert"></div>
        <button type="submit" class="auth-submit" id="authUpgradeSubmit">Kích hoạt Pro ngay →</button>
      </form>
    </div>`;
    document.body.appendChild(modal);

    const stopPolling = () => {
      if (pollTimer) {
        clearInterval(pollTimer);
        pollTimer = null;
      }
    };

    const closeModal = () => {
      stopPolling();
      modal.remove();
    };

    modal.querySelector('#authUpgradeClose').addEventListener('click', closeModal);
    modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });

    modal.querySelectorAll('[data-up-tab]').forEach(btn => {
      btn.addEventListener('click', () => {
        const t = btn.dataset.upTab;
        modal.querySelectorAll('[data-up-tab]').forEach(b => b.classList.toggle('active', b === btn));
        modal.querySelectorAll('[data-up-panel]').forEach(p => { p.hidden = p.dataset.upPanel !== t; });
      });
    });

    const qrBody = modal.querySelector('#authQrBody');

    async function selectPlan(planKey, config) {
      stopPolling();
      const box = qrBody.querySelector('#authQrStage');
      if (!box) return;
      qrBody.querySelectorAll('[data-plan-pick]').forEach(b => b.classList.toggle('active', b.dataset.planPick === planKey));
      box.innerHTML = '<p class="auth-desc">Đang tạo mã VietQR riêng cho bạn...</p>';
      try {
        const order = await apiRequest('/api/payments/create', {
          method: 'POST',
          body: JSON.stringify({ planKey })
        });
        activeOrderCode = order.orderCode;
        box.innerHTML = `<div class="auth-qr-card">
          <img class="auth-qr-img" src="${order.qrUrl}" alt="Mã VietQR thanh toán ${order.orderCode}">
          <div class="auth-qr-meta">
            <div><span>Số tiền:</span><b>${viMoney.format(order.amount)}đ</b></div>
            <div><span>Ngân hàng:</span><b>${order.bankCode} · ${order.accountNo}</b></div>
            <div><span>Chủ TK:</span><b>${order.accountName}</b></div>
            <div><span>Nội dung CK:</span><b class="auth-order-code">${order.orderCode}</b> <button type="button" class="auth-mini-copy" data-copy-txt="${order.orderCode}">Copy</button></div>
          </div>
          <div class="auth-poll-status" id="authPollStatus">⏳ Đang chờ chuyển khoản... Mở khóa tự động sau 3–5 giây khi nhận tiền.</div>
          ${order.supportZalo ? `<small class="auth-note">Cần hỗ trợ nhanh? Nhắn Zalo: <b>${order.supportZalo}</b></small>` : ''}
        </div>`;

        box.querySelector('[data-copy-txt]')?.addEventListener('click', async e => {
          const btn = e.currentTarget;
          try {
            await navigator.clipboard.writeText(btn.dataset.copyTxt);
            btn.textContent = '✓';
            setTimeout(() => { btn.textContent = 'Copy'; }, 1500);
          } catch {}
        });

        pollTimer = setInterval(async () => {
          if (!modal.isConnected || !activeOrderCode) { stopPolling(); return; }
          try {
            const st = await apiRequest(`/api/payments/status?orderCode=${encodeURIComponent(activeOrderCode)}`);
            if (st.status === 'paid') {
              stopPolling();
              writeCloudSession({ token: getToken(), user: st.user });
              window.SoundFX?.play('victory');
              clearUrlCode();
              qrBody.innerHTML = `<div class="auth-paid-ok">
                <div class="auth-paid-emoji">🎉</div>
                <h2>Kích hoạt Pro thành công!</h2>
                <p>Tài khoản <b>${st.user.displayName}</b> đã mở khóa toàn bộ 500 ải, Cuối kì và Vượt cấp.</p>
                <button type="button" class="auth-submit" id="authPaidDone">Bắt đầu học ngay →</button>
              </div>`;
              qrBody.querySelector('#authPaidDone')?.addEventListener('click', () => {
                closeModal();
                if (typeof render === 'function') render();
              });
              if (typeof render === 'function') render();
            }
          } catch {}
        }, 3000);
      } catch (err) {
        box.innerHTML = `<p class="auth-error">${err.message}</p>`;
      }
    }

    async function loadQrFlow() {
      if (!getToken()) {
        qrBody.innerHTML = '<p class="auth-desc">Bạn cần đăng nhập bằng tài khoản học sinh để tạo mã thanh toán tự động.</p>';
        return;
      }
      try {
        const cfg = await apiRequest('/api/payments/config');
        if (!cfg.configured) {
          qrBody.innerHTML = `<div class="auth-qr-empty">
            <p>Tính năng quét VietQR tự động chưa được cấu hình số tài khoản ngân hàng.</p>
            ${cfg.supportZalo ? `<p>Liên hệ Zalo <b>${cfg.supportZalo}</b> để nhận mã kích hoạt nhanh, hoặc chuyển sang tab <b>Nhập mã kích hoạt</b>.</p>` : '<p>Hãy chuyển sang tab <b>Nhập mã kích hoạt</b> nếu bạn đã có mã.</p>'}
          </div>`;
          return;
        }
        const pDay = cfg.plans.day || { label: 'Gói 1 ngày', amount: 10000, days: 1 };
        const pMonth = cfg.plans.month || { label: 'Gói 1 tháng', amount: 29000, days: 30 };
        const pYear = cfg.plans.year || { label: 'Gói 1 năm', amount: 99000, days: 365 };
        const pLife = cfg.plans.lifetime || { label: 'Gói Vĩnh viễn', amount: 199000, days: 36500 };
        qrBody.innerHTML = `<div class="auth-plan-grid">
          <button type="button" class="auth-plan-btn" data-plan-pick="day">
            <strong>${pDay.label}</strong>
            <b>${viMoney.format(pDay.amount)}đ</b>
            <small>1 ngày · Trải nghiệm full</small>
          </button>
          <button type="button" class="auth-plan-btn" data-plan-pick="month">
            <strong>${pMonth.label}</strong>
            <b>${viMoney.format(pMonth.amount)}đ</b>
            <small>30 ngày · Toàn bộ 5 lớp</small>
          </button>
          <button type="button" class="auth-plan-btn active" data-plan-pick="year">
            <span class="auth-plan-tag">PHỔ BIẾN</span>
            <strong>${pYear.label}</strong>
            <b>${viMoney.format(pYear.amount)}đ</b>
            <small>365 ngày · Toàn bộ 5 lớp</small>
          </button>
          <button type="button" class="auth-plan-btn" data-plan-pick="lifetime">
            <span class="auth-plan-tag">TIẾT KIỆM</span>
            <strong>${pLife.label}</strong>
            <b>${viMoney.format(pLife.amount)}đ</b>
            <small>Vĩnh viễn · Trọn đời 5 lớp</small>
          </button>
        </div>
        <div id="authQrStage"></div>`;

        qrBody.querySelectorAll('[data-plan-pick]').forEach(btn => {
          btn.addEventListener('click', () => selectPlan(btn.dataset.planPick, cfg));
        });
        selectPlan('year', cfg);
      } catch (err) {
        qrBody.innerHTML = `<p class="auth-error">${err.message}</p>`;
      }
    }

    loadQrFlow();

    const form = modal.querySelector('#authUpgradeForm');
    const input = modal.querySelector('#authLicenseInput');
    const errEl = modal.querySelector('#authUpgradeError');
    const submitBtn = modal.querySelector('#authUpgradeSubmit');

    form.addEventListener('submit', async e => {
      e.preventDefault();
      errEl.textContent = '';
      if (!getToken()) {
        errEl.textContent = 'Bạn cần đăng nhập bằng tài khoản học sinh trước.';
        return;
      }
      submitBtn.disabled = true;
      submitBtn.textContent = 'Đang kiểm tra mã...';
      try {
        const res = await apiRequest('/api/license/activate', {
          method: 'POST',
          body: JSON.stringify({ code: input.value.trim().toUpperCase() })
        });
        writeCloudSession({ token: getToken(), user: res.user });
        clearUrlCode();
        closeModal();
        window.SoundFX?.play('victory');
        if (typeof render === 'function') render();
      } catch (err) {
        errEl.textContent = err.message;
        submitBtn.disabled = false;
        submitBtn.textContent = 'Kích hoạt Pro ngay →';
      }
    });
  }

  function showGate() {
    document.body.classList.add('auth-locked');
    syncTopButtons();
    if (document.getElementById('authGate')) return;
    const preCode = urlActivationCode();
    const startTab = preCode ? 'register' : 'login';

    const gate = document.createElement('div');
    gate.id = 'authGate';
    gate.className = 'auth-gate';
    gate.setAttribute('role', 'dialog');
    gate.setAttribute('aria-modal', 'true');
    gate.setAttribute('aria-labelledby', 'authTitle');
    gate.innerHTML = `<div class="auth-card">
      <div class="auth-crest" aria-hidden="true">🔐</div>
      <span class="auth-kicker">ĐỒNG BỘ HỌC TẬP CLOUD</span>
      <h1 id="authTitle">Vương Quốc Toán Học</h1>
      <div class="auth-tabs" role="tablist">
        <button type="button" class="${startTab === 'login' ? 'active' : ''}" data-auth-tab="login">Đăng nhập</button>
        <button type="button" class="${startTab === 'register' ? 'active' : ''}" data-auth-tab="register">Đăng ký</button>
        <button type="button" data-auth-tab="code">Mã lớp</button>
      </div>

      <form class="auth-form" id="authLoginForm" data-auth-panel="login" ${startTab === 'login' ? '' : 'hidden'} novalidate>
        <label class="auth-label" for="authLoginUser">Tên đăng nhập</label>
        <div class="auth-input-wrap"><input id="authLoginUser" type="text" autocomplete="username" placeholder="vd: minhanh2018" required></div>
        <label class="auth-label auth-mt" for="authLoginPass">Mật khẩu</label>
        <div class="auth-input-wrap">
          <input id="authLoginPass" type="password" autocomplete="current-password" placeholder="Nhập mật khẩu..." required>
          <button type="button" class="auth-toggle-vis" data-toggle-pass="authLoginPass">Hiện</button>
        </div>
        <div class="auth-error" id="authLoginErr" role="alert"></div>
        <button type="submit" class="auth-submit">Đăng nhập & Đồng bộ →</button>
      </form>

      <form class="auth-form" id="authRegForm" data-auth-panel="register" ${startTab === 'register' ? '' : 'hidden'} novalidate>
        <label class="auth-label" for="authRegName">Tên học sinh</label>
        <div class="auth-input-wrap"><input id="authRegName" type="text" placeholder="vd: Bé Minh Anh" required></div>
        <label class="auth-label auth-mt" for="authRegUser">Tên đăng nhập (viết liền, không dấu)</label>
        <div class="auth-input-wrap"><input id="authRegUser" type="text" autocomplete="username" placeholder="vd: minhanh5a" required></div>
        <div class="auth-row-2">
          <div>
            <label class="auth-label auth-mt" for="authRegPass">Mật khẩu</label>
            <div class="auth-input-wrap"><input id="authRegPass" type="password" autocomplete="new-password" placeholder="≥ 4 ký tự" required></div>
          </div>
          <div>
            <label class="auth-label auth-mt" for="authRegGrade">Khối lớp</label>
            <div class="auth-input-wrap">
              <select id="authRegGrade">
                <option value="1">Lớp 1</option><option value="2">Lớp 2</option>
                <option value="3">Lớp 3</option><option value="4">Lớp 4</option><option value="5">Lớp 5</option>
              </select>
            </div>
          </div>
        </div>
        <label class="auth-label auth-mt" for="authRegLicense">Mã kích hoạt Pro (không bắt buộc)</label>
        <div class="auth-input-wrap"><input id="authRegLicense" type="text" autocapitalize="characters" placeholder="Để trống để dùng thử miễn phí" value="${preCode}"></div>
        <div class="auth-error" id="authRegErr" role="alert"></div>
        <button type="submit" class="auth-submit">Tạo tài khoản & Vào học →</button>
      </form>

      <form class="auth-form" id="authCodeForm" data-auth-panel="code" hidden novalidate>
        <label class="auth-label" for="authCodeInput">Mã lớp học nhanh (không đồng bộ cloud)</label>
        <div class="auth-input-wrap">
          <input id="authCodeInput" type="password" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="Nhập mã lớp..." required>
          <button type="button" class="auth-toggle-vis" data-toggle-pass="authCodeInput">Hiện</button>
        </div>
        <div class="auth-error" id="authCodeErr" role="alert"></div>
        <button type="submit" class="auth-submit">Mở khóa nhanh →</button>
      </form>
      <p class="auth-note">Tài khoản đăng ký giúp lưu tiến độ trên máy chủ và mở khóa Pro tự động qua VietQR.</p>
    </div>`;

    document.body.appendChild(gate);

    gate.querySelectorAll('[data-auth-tab]').forEach(tabBtn => {
      tabBtn.addEventListener('click', () => {
        const target = tabBtn.dataset.authTab;
        gate.querySelectorAll('[data-auth-tab]').forEach(b => b.classList.toggle('active', b === tabBtn));
        gate.querySelectorAll('[data-auth-panel]').forEach(p => { p.hidden = p.dataset.authPanel !== target; });
      });
    });

    gate.querySelectorAll('[data-toggle-pass]').forEach(btn => {
      btn.addEventListener('click', () => {
        const inp = gate.querySelector(`#${btn.dataset.togglePass}`);
        const hidden = inp.type === 'password';
        inp.type = hidden ? 'text' : 'password';
        btn.textContent = hidden ? 'Ẩn' : 'Hiện';
        inp.focus();
      });
    });

    const loginForm = gate.querySelector('#authLoginForm');
    loginForm.addEventListener('submit', async e => {
      e.preventDefault();
      const errEl = gate.querySelector('#authLoginErr');
      const btn = loginForm.querySelector('.auth-submit');
      errEl.textContent = '';
      btn.disabled = true;
      btn.textContent = 'Đang đăng nhập...';
      try {
        const data = await apiRequest('/api/auth/login', {
          method: 'POST',
          body: JSON.stringify({
            username: gate.querySelector('#authLoginUser').value,
            password: gate.querySelector('#authLoginPass').value
          })
        });
        writeCloudSession({ token: data.token, user: data.user });
        if (data.progress?.payload) {
          applyProgressPayload(data.progress.payload);
          lastSyncedJson = JSON.stringify(collectProgressPayload());
        } else {
          await syncProgress(true);
        }
        removeGate();
        if (typeof render === 'function') render();
        const urlCode = urlActivationCode();
        if (urlCode && !isPro()) openUpgradeModal(urlCode);
      } catch (err) {
        errEl.textContent = err.message;
        btn.disabled = false;
        btn.textContent = 'Đăng nhập & Đồng bộ →';
      }
    });

    const regForm = gate.querySelector('#authRegForm');
    regForm.addEventListener('submit', async e => {
      e.preventDefault();
      const errEl = gate.querySelector('#authRegErr');
      const btn = regForm.querySelector('.auth-submit');
      errEl.textContent = '';
      btn.disabled = true;
      btn.textContent = 'Đang tạo tài khoản...';
      try {
        const data = await apiRequest('/api/auth/register', {
          method: 'POST',
          body: JSON.stringify({
            displayName: gate.querySelector('#authRegName').value,
            username: gate.querySelector('#authRegUser').value,
            password: gate.querySelector('#authRegPass').value,
            grade: Number(gate.querySelector('#authRegGrade').value),
            licenseCode: gate.querySelector('#authRegLicense').value
          })
        });
        writeCloudSession({ token: data.token, user: data.user });
        if (typeof grade !== 'undefined') grade = data.user.grade || 1;
        try { localStorage.setItem('vtn-grade', String(grade)); } catch {}
        clearUrlCode();
        await syncProgress(true);
        removeGate();
        if (typeof render === 'function') render();
      } catch (err) {
        errEl.textContent = err.message;
        btn.disabled = false;
        btn.textContent = 'Tạo tài khoản & Vào học →';
      }
    });

    const codeForm = gate.querySelector('#authCodeForm');
    codeForm.addEventListener('submit', e => {
      e.preventDefault();
      const input = gate.querySelector('#authCodeInput');
      const errEl = gate.querySelector('#authCodeErr');
      if (unlock(input.value)) {
        removeGate();
        if (typeof render === 'function') render();
      } else {
        errEl.textContent = 'Mã đăng nhập chưa đúng. Vui lòng kiểm tra lại.';
        input.focus();
        input.select();
      }
    });
  }

  async function refreshCloudSession() {
    const token = getToken();
    if (!token) return;
    try {
      const data = await apiRequest('/api/auth/me');
      writeCloudSession({ token, user: data.user });
      if (data.progress?.payload) {
        applyProgressPayload(data.progress.payload);
        lastSyncedJson = JSON.stringify(collectProgressPayload());
      }
      syncTopButtons();
      if (typeof render === 'function') render();
      const urlCode = urlActivationCode();
      if (urlCode && !isPro()) openUpgradeModal(urlCode);
    } catch {
      writeCloudSession(null);
      syncGate();
    }
  }

  function syncGate() {
    if (isUnlocked()) removeGate();
    else showGate();
  }

  window.AuthGate = Object.freeze({
    API_BASE,
    normalizeCode,
    sha256,
    verifyCode,
    isUnlocked,
    unlock,
    lock,
    isPro,
    currentUser,
    getToken,
    apiRequest,
    openUpgradeModal,
    syncProgress,
    collectProgressPayload,
    applyProgressPayload
  });

  if (typeof document === 'undefined') return;

  if (typeof render === 'function') {
    const renderBeforeAuth = render;
    render = function () {
      renderBeforeAuth();
      document.querySelectorAll('[data-view]').forEach(b => {
        if (b.classList.contains('active')) b.setAttribute('aria-current', 'page');
        else b.removeAttribute('aria-current');
      });
      syncTopButtons();
      scheduleSync();
    };
  }

  document.addEventListener('click', e => {
    if (e.target.closest?.('[data-auth-upgrade]')) {
      openUpgradeModal();
    }
  });

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => {
      syncGate();
      refreshCloudSession();
    });
  } else {
    syncGate();
    refreshCloudSession();
  }
})();
