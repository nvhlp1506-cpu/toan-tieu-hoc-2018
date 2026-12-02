const SESSION_DAYS = 30;
const PBKDF2_ITERATIONS = 100000;
const LICENSE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function allowedOrigin(origin) {
  if (!origin) return null;
  if (origin === 'https://nvhlp1506-cpu.github.io' || origin === 'https://toan-tieu-hoc-2018.pages.dev') {
    return origin;
  }
  if (/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin)) {
    return origin;
  }
  return null;
}

function corsHeaders(request) {
  const origin = request.headers.get('Origin');
  const matched = allowedOrigin(origin);
  const headers = {
    'Access-Control-Allow-Methods': 'GET, POST, PUT, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Vary': 'Origin'
  };
  if (matched) headers['Access-Control-Allow-Origin'] = matched;
  return headers;
}

function json(request, data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...corsHeaders(request)
    }
  });
}

function toHex(bytes) {
  return Array.from(new Uint8Array(bytes), b => b.toString(16).padStart(2, '0')).join('');
}

function fromHex(hex) {
  const out = new Uint8Array(hex.length / 2);
  for (let i = 0; i < out.length; i++) out[i] = parseInt(hex.slice(i * 2, i * 2 + 2), 16);
  return out;
}

function safeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

async function sha256Hex(text) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return toHex(buf);
}

async function hashPassword(password, saltBytes) {
  const salt = saltBytes || crypto.getRandomValues(new Uint8Array(16));
  const key = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations: PBKDF2_ITERATIONS, hash: 'SHA-256' },
    key,
    256
  );
  return `pbkdf2$${toHex(salt)}$${toHex(bits)}`;
}

async function verifyPassword(password, stored) {
  const parts = String(stored || '').split('$');
  if (parts.length !== 3 || parts[0] !== 'pbkdf2') return false;
  const candidate = await hashPassword(password, fromHex(parts[1]));
  return safeEqual(candidate, stored);
}

function randomHex(byteCount = 32) {
  return toHex(crypto.getRandomValues(new Uint8Array(byteCount)));
}

function generateLicenseCode() {
  const bytes = crypto.getRandomValues(new Uint8Array(8));
  let chars = '';
  for (let i = 0; i < 8; i++) chars += LICENSE_ALPHABET[bytes[i] % LICENSE_ALPHABET.length];
  return `VQT-${chars.slice(0, 4)}-${chars.slice(4)}`;
}

function normalizeUsername(raw) {
  return String(raw || '').trim().toLowerCase();
}

function sanitizeUser(row) {
  if (!row) return null;
  const nowIso = new Date().toISOString();
  const activePro = row.role === 'admin' || (
    row.license_status === 'pro' &&
    (!row.license_expires_at || row.license_expires_at > nowIso)
  );
  return {
    id: row.id,
    username: row.username,
    displayName: row.display_name,
    grade: row.grade,
    role: row.role,
    licenseStatus: activePro ? 'pro' : 'free',
    licenseExpiresAt: row.license_expires_at || null,
    createdAt: row.created_at
  };
}

async function grantProDays(db, userRow, planDays) {
  const now = new Date();
  const nowIso = now.toISOString();
  const baseMs = userRow.license_expires_at && userRow.license_expires_at > nowIso
    ? Date.parse(userRow.license_expires_at)
    : now.getTime();
  const expiresAt = new Date(baseMs + Number(planDays) * 86400 * 1000).toISOString();

  await db.prepare(
    "UPDATE users SET license_status = 'pro', license_expires_at = ? WHERE id = ?"
  ).bind(expiresAt, userRow.id).run();

  const freshUser = await db.prepare('SELECT * FROM users WHERE id = ?').bind(userRow.id).first();
  return sanitizeUser(freshUser);
}

async function createSession(db, userId) {
  const token = randomHex(32);
  const tokenHash = await sha256Hex(token);
  const now = new Date();
  const expiresAt = new Date(now.getTime() + SESSION_DAYS * 86400 * 1000).toISOString();
  await db.prepare(
    'INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)'
  ).bind(tokenHash, userId, expiresAt, now.toISOString()).run();
  return token;
}

async function authenticate(request, db) {
  const header = request.headers.get('Authorization') || '';
  const match = header.match(/^Bearer\s+([a-f0-9]{32,128})$/i);
  if (!match) return null;
  const tokenHash = await sha256Hex(match[1]);
  const session = await db.prepare(
    'SELECT user_id, expires_at FROM sessions WHERE token_hash = ?'
  ).bind(tokenHash).first();
  if (!session || session.expires_at <= new Date().toISOString()) {
    if (session) await db.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(tokenHash).run();
    return null;
  }
  const user = await db.prepare('SELECT * FROM users WHERE id = ?').bind(session.user_id).first();
  if (!user) return null;
  return { user, tokenHash };
}

async function loadProgress(db, userId) {
  const row = await db.prepare('SELECT payload_json, updated_at FROM user_progress WHERE user_id = ?').bind(userId).first();
  if (!row) return null;
  try { return { payload: JSON.parse(row.payload_json), updatedAt: row.updated_at }; }
  catch { return null; }
}

async function applyLicenseCode(db, userRow, rawCode) {
  const code = String(rawCode || '').trim().toUpperCase();
  if (!code) return { ok: false, error: 'Vui lòng nhập mã kích hoạt.' };
  const keyRow = await db.prepare('SELECT * FROM license_keys WHERE code = ?').bind(code).first();
  if (!keyRow) return { ok: false, error: 'Mã kích hoạt không tồn tại.' };
  if (keyRow.used_count >= keyRow.max_uses) {
    return { ok: false, error: 'Mã kích hoạt này đã được sử dụng hết lượt.' };
  }

  const nowIso = new Date().toISOString();
  const updatedKey = await db.prepare(
    'UPDATE license_keys SET used_count = used_count + 1, used_by_user_id = ?, used_at = ? WHERE code = ? AND used_count < max_uses'
  ).bind(userRow.id, nowIso, code).run();
  if (!updatedKey.meta?.changes) {
    return { ok: false, error: 'Mã kích hoạt vừa được sử dụng, vui lòng kiểm tra lại.' };
  }

  const user = await grantProDays(db, userRow, keyRow.plan_days);
  return { ok: true, user };
}

async function getPaymentSettings(db) {
  let row = await db.prepare('SELECT * FROM payment_settings WHERE id = 1').first();
  if (!row) {
    const secret = randomHex(18);
    const nowIso = new Date().toISOString();
    await db.prepare(
      "INSERT OR IGNORE INTO payment_settings (id, bank_code, account_no, account_name, price_day, price_month, price_semester, price_year, price_lifetime, support_zalo, webhook_secret, updated_at) VALUES (1, '', '', '', 10000, 29000, 49000, 99000, 199000, '', ?, ?)"
    ).bind(secret, nowIso).run();
    row = await db.prepare('SELECT * FROM payment_settings WHERE id = 1').first();
  }
  return row;
}

function buildVietQrUrl(settings, amount, orderCode) {
  return `https://img.vietqr.io/image/${encodeURIComponent(settings.bank_code)}-${encodeURIComponent(settings.account_no)}-compact2.png?amount=${amount}&addInfo=${encodeURIComponent(orderCode)}&accountName=${encodeURIComponent(settings.account_name)}`;
}

export default {
  async fetch(request, env) {
    if (request.method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders(request) });
    }

    const url = new URL(request.url);
    const path = url.pathname;
    const db = env.DB;

    try {
      if (request.method === 'GET' && path === '/api/health') {
        await db.prepare('SELECT 1 AS ok').first();
        return json(request, { ok: true, db: true });
      }

      if (request.method === 'POST' && path === '/api/auth/register') {
        const body = await request.json().catch(() => ({}));
        const username = normalizeUsername(body.username);
        const displayName = String(body.displayName || '').trim() || username;
        const password = String(body.password || '');
        const grade = Math.min(5, Math.max(1, Number(body.grade) || 1));
        const licenseCode = String(body.licenseCode || '').trim();

        if (!/^[a-z0-9._-]{3,32}$/.test(username)) {
          return json(request, { error: 'Tên đăng nhập gồm 3–32 ký tự chữ thường, số hoặc dấu . _ -' }, 400);
        }
        if (password.length < 4 || password.length > 100) {
          return json(request, { error: 'Mật khẩu cần từ 4 ký tự trở lên.' }, 400);
        }

        const existing = await db.prepare('SELECT id FROM users WHERE username = ?').bind(username).first();
        if (existing) {
          return json(request, { error: 'Tên đăng nhập này đã tồn tại.' }, 409);
        }

        if (licenseCode) {
          const cleanCode = licenseCode.toUpperCase();
          const keyRow = await db.prepare('SELECT used_count, max_uses FROM license_keys WHERE code = ?').bind(cleanCode).first();
          if (!keyRow || keyRow.used_count >= keyRow.max_uses) {
            return json(request, { error: 'Mã kích hoạt không hợp lệ hoặc đã hết lượt.' }, 400);
          }
        }

        const passwordHash = await hashPassword(password);
        const nowIso = new Date().toISOString();
        const insert = await db.prepare(
          'INSERT INTO users (username, display_name, password_hash, grade, role, license_status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
        ).bind(username, displayName.slice(0, 60), passwordHash, grade, 'student', 'free', nowIso).run();

        let userRow = await db.prepare('SELECT * FROM users WHERE id = ?').bind(insert.meta.last_row_id).first();
        if (licenseCode) {
          const activated = await applyLicenseCode(db, userRow, licenseCode);
          if (activated.ok) userRow = await db.prepare('SELECT * FROM users WHERE id = ?').bind(userRow.id).first();
        }

        const token = await createSession(db, userRow.id);
        return json(request, { token, user: sanitizeUser(userRow), progress: null }, 201);
      }

      if (request.method === 'POST' && path === '/api/auth/login') {
        const body = await request.json().catch(() => ({}));
        const username = normalizeUsername(body.username);
        const password = String(body.password || '');
        const userRow = await db.prepare('SELECT * FROM users WHERE username = ?').bind(username).first();
        if (!userRow || !(await verifyPassword(password, userRow.password_hash))) {
          return json(request, { error: 'Sai tên đăng nhập hoặc mật khẩu.' }, 401);
        }
        const token = await createSession(db, userRow.id);
        const progress = await loadProgress(db, userRow.id);
        return json(request, { token, user: sanitizeUser(userRow), progress });
      }

      if (request.method === 'GET' && path === '/api/auth/me') {
        const auth = await authenticate(request, db);
        if (!auth) return json(request, { error: 'Phiên đăng nhập đã hết hạn.' }, 401);
        const progress = await loadProgress(db, auth.user.id);
        return json(request, { user: sanitizeUser(auth.user), progress });
      }

      if (request.method === 'POST' && path === '/api/auth/logout') {
        const auth = await authenticate(request, db);
        if (auth) await db.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(auth.tokenHash).run();
        return json(request, { ok: true });
      }

      if (request.method === 'POST' && path === '/api/license/activate') {
        const auth = await authenticate(request, db);
        if (!auth) return json(request, { error: 'Vui lòng đăng nhập để kích hoạt mã.' }, 401);
        const body = await request.json().catch(() => ({}));
        const result = await applyLicenseCode(db, auth.user, body.code);
        if (!result.ok) return json(request, { error: result.error }, 400);
        return json(request, { user: result.user });
      }

      if (request.method === 'PUT' && path === '/api/progress') {
        const auth = await authenticate(request, db);
        if (!auth) return json(request, { error: 'Chưa đăng nhập.' }, 401);
        const body = await request.json().catch(() => null);
        if (!body || typeof body.payload !== 'object' || body.payload === null) {
          return json(request, { error: 'Dữ liệu tiến độ không hợp lệ.' }, 400);
        }
        const raw = JSON.stringify(body.payload);
        if (raw.length > 200000) {
          return json(request, { error: 'Dữ liệu vượt giới hạn.' }, 413);
        }
        const nowIso = new Date().toISOString();
        await db.prepare(
          'INSERT INTO user_progress (user_id, payload_json, updated_at) VALUES (?, ?, ?) ON CONFLICT(user_id) DO UPDATE SET payload_json = excluded.payload_json, updated_at = excluded.updated_at'
        ).bind(auth.user.id, raw, nowIso).run();
        return json(request, { ok: true, updatedAt: nowIso });
      }

      if (request.method === 'GET' && path === '/api/payments/config') {
        const s = await getPaymentSettings(db);
        return json(request, {
          configured: Boolean(s.bank_code && s.account_no && s.account_name),
          bankCode: s.bank_code,
          accountName: s.account_name,
          supportZalo: s.support_zalo,
          plans: {
            day: { key: 'day', label: 'Gói 1 ngày', days: 1, amount: s.price_day ?? 10000 },
            month: { key: 'month', label: 'Gói 1 tháng', days: 30, amount: s.price_month ?? 29000 },
            year: { key: 'year', label: 'Gói 1 năm', days: 365, amount: s.price_year ?? 99000 },
            lifetime: { key: 'lifetime', label: 'Gói Vĩnh viễn', days: 36500, amount: s.price_lifetime ?? 199000 }
          }
        });
      }

      if (request.method === 'POST' && path === '/api/payments/create') {
        const auth = await authenticate(request, db);
        if (!auth) return json(request, { error: 'Vui lòng đăng nhập để tạo mã thanh toán.' }, 401);
        const s = await getPaymentSettings(db);
        if (!s.bank_code || !s.account_no || !s.account_name) {
          return json(request, { error: 'Quản trị viên chưa cấu hình tài khoản ngân hàng VietQR.' }, 400);
        }
        const body = await request.json().catch(() => ({}));
        const PLANS = {
          day: { days: 1, field: 'price_day', fallback: 10000 },
          month: { days: 30, field: 'price_month', fallback: 29000 },
          year: { days: 365, field: 'price_year', fallback: 99000 },
          lifetime: { days: 36500, field: 'price_lifetime', fallback: 199000 },
          semester: { days: 90, field: 'price_semester', fallback: 49000 }
        };
        const planKey = PLANS[body.planKey] ? body.planKey : 'year';
        const planMeta = PLANS[planKey];
        const planDays = planMeta.days;
        const amount = Number(s[planMeta.field]) || planMeta.fallback;
        const nowIso = new Date().toISOString();
        const tempCode = `TMP-${randomHex(8)}`;
        const inserted = await db.prepare(
          'INSERT INTO payment_orders (order_code, user_id, plan_key, plan_days, amount, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
        ).bind(tempCode, auth.user.id, planKey, planDays, amount, 'pending', nowIso).run();
        const orderId = inserted.meta.last_row_id;
        const orderCode = `VQTPRO${100 + orderId}`;
        await db.prepare('UPDATE payment_orders SET order_code = ? WHERE id = ?').bind(orderCode, orderId).run();

        return json(request, {
          orderCode,
          planKey,
          planDays,
          amount,
          bankCode: s.bank_code,
          accountNo: s.account_no,
          accountName: s.account_name,
          supportZalo: s.support_zalo,
          qrUrl: buildVietQrUrl(s, amount, orderCode)
        }, 201);
      }

      if (request.method === 'GET' && path === '/api/payments/status') {
        const auth = await authenticate(request, db);
        if (!auth) return json(request, { error: 'Chưa đăng nhập.' }, 401);
        const orderCode = String(url.searchParams.get('orderCode') || '').trim().toUpperCase();
        if (!orderCode) return json(request, { error: 'Thiếu mã đơn hàng.' }, 400);
        const order = await db.prepare(
          'SELECT order_code, status, paid_at, user_id FROM payment_orders WHERE order_code = ? AND user_id = ?'
        ).bind(orderCode, auth.user.id).first();
        if (!order) return json(request, { error: 'Không tìm thấy đơn thanh toán.' }, 404);
        const freshUser = await db.prepare('SELECT * FROM users WHERE id = ?').bind(auth.user.id).first();
        return json(request, {
          orderCode: order.order_code,
          status: order.status,
          paidAt: order.paid_at,
          user: sanitizeUser(freshUser)
        });
      }

      if (request.method === 'POST' && path === '/api/webhook/sepay') {
        const s = await getPaymentSettings(db);
        const authHeader = request.headers.get('Authorization') || '';
        const providedKey = authHeader.replace(/^(Apikey|Bearer)\s+/i, '').trim();
        if (!s.webhook_secret || !safeEqual(providedKey, s.webhook_secret)) {
          return json(request, { success: false, error: 'Unauthorized webhook' }, 401);
        }
        const body = await request.json().catch(() => ({}));
        if (body.transferType && body.transferType !== 'in') {
          return json(request, { success: true, ignored: 'outgoing' });
        }
        const text = `${body.code || ''} ${body.content || ''} ${body.description || ''}`.toUpperCase();
        const match = text.match(/VQTPRO\d+/);
        if (!match) {
          return json(request, { success: true, ignored: 'no-order-code' });
        }
        const orderCode = match[0];
        const order = await db.prepare('SELECT * FROM payment_orders WHERE order_code = ?').bind(orderCode).first();
        if (!order || order.status !== 'pending') {
          return json(request, { success: true, ignored: 'already-processed-or-missing' });
        }
        const transferAmount = Number(body.transferAmount) || 0;
        if (transferAmount < order.amount) {
          return json(request, { success: false, error: 'Insufficient transfer amount' }, 400);
        }
        const nowIso = new Date().toISOString();
        const txRef = String(body.referenceCode || body.id || 'sepay');
        const updated = await db.prepare(
          "UPDATE payment_orders SET status = 'paid', tx_ref = ?, paid_at = ? WHERE id = ? AND status = 'pending'"
        ).bind(txRef, nowIso, order.id).run();
        if (!updated.meta?.changes) {
          return json(request, { success: true, ignored: 'race-handled' });
        }
        const targetUser = await db.prepare('SELECT * FROM users WHERE id = ?').bind(order.user_id).first();
        if (targetUser) await grantProDays(db, targetUser, order.plan_days);
        return json(request, { success: true, orderCode, activated: true });
      }

      if (path.startsWith('/api/admin/')) {
        const auth = await authenticate(request, db);
        if (!auth) return json(request, { error: 'Chưa đăng nhập.' }, 401);
        if (auth.user.role !== 'admin') return json(request, { error: 'Không có quyền quản trị.' }, 403);

        if (path === '/api/admin/licenses' && request.method === 'GET') {
          const rows = await db.prepare(
            'SELECT l.*, u.username AS used_by_username, u.display_name AS used_by_name FROM license_keys l LEFT JOIN users u ON l.used_by_user_id = u.id ORDER BY l.created_at DESC LIMIT 100'
          ).all();
          return json(request, { licenses: rows.results || [] });
        }

        if (path === '/api/admin/licenses' && request.method === 'POST') {
          const body = await request.json().catch(() => ({}));
          const count = Math.min(20, Math.max(1, Number(body.count) || 1));
          const planDays = Math.min(36500, Math.max(1, Number(body.planDays) || 365));
          const note = String(body.note || '').trim().slice(0, 120);
          const nowIso = new Date().toISOString();
          const created = [];
          for (let i = 0; i < count; i++) {
            const code = generateLicenseCode();
            await db.prepare(
              'INSERT INTO license_keys (code, plan_days, max_uses, used_count, note, created_at) VALUES (?, ?, 1, 0, ?, ?)'
            ).bind(code, planDays, note, nowIso).run();
            created.push({ code, plan_days: planDays, max_uses: 1, used_count: 0, note, created_at: nowIso });
          }
          return json(request, { created }, 201);
        }

        if (path === '/api/admin/payment-settings' && request.method === 'GET') {
          const s = await getPaymentSettings(db);
          return json(request, { settings: s });
        }

        if (path === '/api/admin/payment-settings' && request.method === 'PUT') {
          const body = await request.json().catch(() => ({}));
          const current = await getPaymentSettings(db);
          const bankCode = String(body.bankCode ?? current.bank_code).trim().toUpperCase().slice(0, 24);
          const accountNo = String(body.accountNo ?? current.account_no).trim().slice(0, 40);
          const accountName = String(body.accountName ?? current.account_name).trim().toUpperCase().slice(0, 80);
          const priceDay = Math.max(1000, Number(body.priceDay ?? current.price_day) || 10000);
          const priceMonth = Math.max(1000, Number(body.priceMonth ?? current.price_month) || 29000);
          const priceSemester = Math.max(1000, Number(body.priceSemester ?? current.price_semester) || 49000);
          const priceYear = Math.max(1000, Number(body.priceYear ?? current.price_year) || 99000);
          const priceLifetime = Math.max(1000, Number(body.priceLifetime ?? current.price_lifetime) || 199000);
          const supportZalo = String(body.supportZalo ?? current.support_zalo).trim().slice(0, 40);
          const webhookSecret = String(body.webhookSecret || current.webhook_secret).trim().slice(0, 80);
          const nowIso = new Date().toISOString();
          await db.prepare(
            'UPDATE payment_settings SET bank_code = ?, account_no = ?, account_name = ?, price_day = ?, price_month = ?, price_semester = ?, price_year = ?, price_lifetime = ?, support_zalo = ?, webhook_secret = ?, updated_at = ? WHERE id = 1'
          ).bind(bankCode, accountNo, accountName, priceDay, priceMonth, priceSemester, priceYear, priceLifetime, supportZalo, webhookSecret, nowIso).run();
          const updated = await getPaymentSettings(db);
          return json(request, { settings: updated });
        }

        if (path === '/api/admin/orders' && request.method === 'GET') {
          const rows = await db.prepare(
            'SELECT o.*, u.username, u.display_name FROM payment_orders o LEFT JOIN users u ON o.user_id = u.id ORDER BY o.id DESC LIMIT 30'
          ).all();
          return json(request, { orders: rows.results || [] });
        }

        if (path === '/api/admin/orders/approve' && request.method === 'POST') {
          const body = await request.json().catch(() => ({}));
          const orderCode = String(body.orderCode || '').trim().toUpperCase();
          const order = await db.prepare('SELECT * FROM payment_orders WHERE order_code = ?').bind(orderCode).first();
          if (!order) return json(request, { error: 'Không tìm thấy đơn hàng.' }, 404);
          if (order.status === 'paid') return json(request, { error: 'Đơn này đã được kích hoạt trước đó.' }, 400);
          const nowIso = new Date().toISOString();
          await db.prepare(
            "UPDATE payment_orders SET status = 'paid', tx_ref = 'manual-admin', paid_at = ? WHERE id = ?"
          ).bind(nowIso, order.id).run();
          const targetUser = await db.prepare('SELECT * FROM users WHERE id = ?').bind(order.user_id).first();
          const user = targetUser ? await grantProDays(db, targetUser, order.plan_days) : null;
          return json(request, { ok: true, orderCode, user });
        }

        if (path === '/api/admin/users/upgrade' && request.method === 'POST') {
          const body = await request.json().catch(() => ({}));
          const username = normalizeUsername(body.username);
          const planDays = Math.min(36500, Math.max(1, Number(body.planDays) || 365));
          const targetUser = await db.prepare('SELECT * FROM users WHERE username = ?').bind(username).first();
          if (!targetUser) return json(request, { error: `Không tìm thấy tài khoản "${username}".` }, 404);
          const user = await grantProDays(db, targetUser, planDays);
          return json(request, { ok: true, user });
        }
      }

      return json(request, { error: 'Không tìm thấy endpoint.' }, 404);
    } catch (err) {
      return json(request, { error: err?.message || 'Lỗi máy chủ.' }, 500);
    }
  }
};
