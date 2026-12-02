/* Cổng mã đăng nhập bảo vệ quyền truy cập ứng dụng trên web tĩnh. */
(function () {
  const STORAGE_KEY = 'vqt-access-v1';
  // SHA-256 của mã truy cập chuẩn hóa (TOAN2018)
  const PASS_HASH = '1f2ba31c6448fa07671a86161f18979ef4a1db9b8bf1fb0d24f096e49ab53581';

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

  function isUnlocked() {
    try { return localStorage.getItem(STORAGE_KEY) === PASS_HASH; } catch { return false; }
  }

  function unlock(code) {
    if (!verifyCode(code)) return false;
    try { localStorage.setItem(STORAGE_KEY, PASS_HASH); } catch {}
    return true;
  }

  function lock() {
    try { localStorage.removeItem(STORAGE_KEY); } catch {}
  }

  window.AuthGate = Object.freeze({ normalizeCode, sha256, verifyCode, isUnlocked, unlock, lock });

  if (typeof document === 'undefined') return;

  function ensureLockButton() {
    const actions = document.querySelector('.top-actions');
    if (!actions) return;
    let btn = document.getElementById('authLogoutBtn');
    if (!isUnlocked()) {
      btn?.remove();
      return;
    }
    if (!btn) {
      btn = document.createElement('button');
      btn.id = 'authLogoutBtn';
      btn.type = 'button';
      btn.className = 'auth-lock-btn';
      btn.textContent = '🔒 Khóa';
      btn.setAttribute('aria-label', 'Khóa lại và đăng xuất');
      btn.addEventListener('click', () => {
        lock();
        syncGate();
      });
      actions.appendChild(btn);
    }
  }

  function removeGate() {
    document.body.classList.remove('auth-locked');
    document.getElementById('authGate')?.remove();
    ensureLockButton();
  }

  function showGate() {
    document.body.classList.add('auth-locked');
    ensureLockButton();
    if (document.getElementById('authGate')) return;

    const gate = document.createElement('div');
    gate.id = 'authGate';
    gate.className = 'auth-gate';
    gate.setAttribute('role', 'dialog');
    gate.setAttribute('aria-modal', 'true');
    gate.setAttribute('aria-labelledby', 'authTitle');
    gate.innerHTML = `<div class="auth-card">
      <div class="auth-crest" aria-hidden="true">🔐</div>
      <span class="auth-kicker">KHU VỰC HỌC TẬP NỘI BỘ</span>
      <h1 id="authTitle">Vương Quốc Toán Học</h1>
      <p class="auth-desc">Vui lòng nhập mã lớp học do giáo viên hoặc phụ huynh cung cấp để mở khóa bài luyện tập và đấu trường.</p>
      <form class="auth-form" id="authForm" novalidate>
        <label class="auth-label" for="authCodeInput">Mã đăng nhập</label>
        <div class="auth-input-wrap">
          <input id="authCodeInput" type="password" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="Nhập mã truy cập..." required>
          <button type="button" class="auth-toggle-vis" id="authToggleVis" aria-label="Hiện hoặc ẩn mã">Hiện</button>
        </div>
        <div class="auth-error" id="authError" role="alert"></div>
        <button type="submit" class="auth-submit">Vào học ngay →</button>
      </form>
      <p class="auth-note">Thiết bị sẽ ghi nhớ trạng thái đăng nhập cho những lần truy cập sau.</p>
    </div>`;

    document.body.appendChild(gate);

    const form = gate.querySelector('#authForm');
    const input = gate.querySelector('#authCodeInput');
    const toggle = gate.querySelector('#authToggleVis');
    const errorEl = gate.querySelector('#authError');

    toggle.addEventListener('click', () => {
      const hidden = input.type === 'password';
      input.type = hidden ? 'text' : 'password';
      toggle.textContent = hidden ? 'Ẩn' : 'Hiện';
      input.focus();
    });

    input.addEventListener('input', () => {
      if (errorEl.textContent) errorEl.textContent = '';
    });

    form.addEventListener('submit', event => {
      event.preventDefault();
      if (unlock(input.value)) {
        removeGate();
        if (typeof render === 'function') render();
      } else {
        errorEl.textContent = 'Mã đăng nhập chưa đúng. Vui lòng kiểm tra lại.';
        input.focus();
        input.select();
      }
    });

    setTimeout(() => input.focus(), 30);
  }

  function syncGate() {
    if (isUnlocked()) removeGate();
    else showGate();
  }

  if (typeof render === 'function') {
    const renderBeforeAuth = render;
    render = function () {
      renderBeforeAuth();
      ensureLockButton();
    };
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', syncGate);
  } else {
    syncGate();
  }
})();
