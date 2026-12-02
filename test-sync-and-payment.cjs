const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function createMockDb() {
  const tables = {
    users: [],
    sessions: [],
    license_keys: [],
    user_progress: [],
    payment_settings: [{
      id: 1,
      bank_code: 'TCB',
      account_no: '502200622222',
      account_name: 'NGUYEN VAN HUY',
      price_day: 10000,
      price_month: 29000,
      price_semester: 49000,
      price_year: 99000,
      price_lifetime: 199000,
      support_zalo: '0900000000',
      webhook_secret: 'test-webhook-secret-123',
      updated_at: '2026-12-02T00:00:00.000Z'
    }],
    payment_orders: []
  };
  let seq = { users: 0, payment_orders: 0, license_keys: 0 };

  function exec(sql, args) {
    const s = sql.replace(/\s+/g, ' ').trim();

    if (s === 'SELECT 1 AS ok') return { first: { ok: 1 }, results: [{ ok: 1 }], meta: { changes: 0 } };
    if (s.startsWith('SELECT * FROM payment_settings WHERE id = 1')) {
      const row = tables.payment_settings[0] || null;
      return { first: row ? { ...row } : null, results: row ? [{ ...row }] : [], meta: { changes: 0 } };
    }
    if (s.startsWith('SELECT id FROM users WHERE username = ?')) {
      const row = tables.users.find(u => u.username === args[0]) || null;
      return { first: row ? { id: row.id } : null, results: row ? [{ id: row.id }] : [], meta: { changes: 0 } };
    }
    if (s.startsWith('INSERT INTO users ')) {
      const id = ++seq.users;
      const row = {
        id, username: args[0], display_name: args[1], password_hash: args[2],
        grade: args[3], role: args[4], license_status: args[5], license_expires_at: null, created_at: args[6]
      };
      tables.users.push(row);
      return { first: null, results: [], meta: { changes: 1, last_row_id: id } };
    }
    if (s.startsWith('SELECT * FROM users WHERE id = ?')) {
      const row = tables.users.find(u => u.id === args[0]) || null;
      return { first: row ? { ...row } : null, results: row ? [{ ...row }] : [], meta: { changes: 0 } };
    }
    if (s.startsWith('SELECT * FROM users WHERE username = ?')) {
      const row = tables.users.find(u => u.username === args[0]) || null;
      return { first: row ? { ...row } : null, results: row ? [{ ...row }] : [], meta: { changes: 0 } };
    }
    if (s.startsWith('UPDATE users SET license_status =')) {
      const row = tables.users.find(u => u.id === args[1]);
      if (row) { row.license_status = 'pro'; row.license_expires_at = args[0]; }
      return { first: null, results: [], meta: { changes: row ? 1 : 0 } };
    }
    if (s.startsWith('INSERT INTO sessions ')) {
      tables.sessions.push({ token_hash: args[0], user_id: args[1], expires_at: args[2], created_at: args[3] });
      return { first: null, results: [], meta: { changes: 1 } };
    }
    if (s.startsWith('SELECT user_id, expires_at FROM sessions WHERE token_hash = ?')) {
      const row = tables.sessions.find(x => x.token_hash === args[0]) || null;
      return { first: row ? { ...row } : null, results: row ? [{ ...row }] : [], meta: { changes: 0 } };
    }
    if (s.startsWith('DELETE FROM sessions WHERE token_hash = ?')) {
      const before = tables.sessions.length;
      tables.sessions = tables.sessions.filter(x => x.token_hash !== args[0]);
      return { first: null, results: [], meta: { changes: before - tables.sessions.length } };
    }
    if (s.startsWith('SELECT payload_json, updated_at FROM user_progress WHERE user_id = ?')) {
      const row = tables.user_progress.find(x => x.user_id === args[0]) || null;
      return { first: row ? { ...row } : null, results: row ? [{ ...row }] : [], meta: { changes: 0 } };
    }
    if (s.startsWith('INSERT INTO user_progress ')) {
      const existing = tables.user_progress.find(x => x.user_id === args[0]);
      if (existing) { existing.payload_json = args[1]; existing.updated_at = args[2]; }
      else tables.user_progress.push({ user_id: args[0], payload_json: args[1], updated_at: args[2] });
      return { first: null, results: [], meta: { changes: 1 } };
    }
    if (s.startsWith('INSERT INTO payment_orders ')) {
      const id = ++seq.payment_orders;
      tables.payment_orders.push({
        id, order_code: args[0], user_id: args[1], plan_key: args[2], plan_days: args[3],
        amount: args[4], status: args[5], tx_ref: null, created_at: args[6], paid_at: null
      });
      return { first: null, results: [], meta: { changes: 1, last_row_id: id } };
    }
    if (s.startsWith('UPDATE payment_orders SET order_code = ? WHERE id = ?')) {
      const row = tables.payment_orders.find(o => o.id === args[1]);
      if (row) row.order_code = args[0];
      return { first: null, results: [], meta: { changes: row ? 1 : 0 } };
    }
    if (s.startsWith('SELECT order_code, status, paid_at, user_id FROM payment_orders WHERE order_code = ? AND user_id = ?')) {
      const row = tables.payment_orders.find(o => o.order_code === args[0] && o.user_id === args[1]) || null;
      return { first: row ? { ...row } : null, results: row ? [{ ...row }] : [], meta: { changes: 0 } };
    }
    if (s.startsWith('SELECT * FROM payment_orders WHERE order_code = ?')) {
      const row = tables.payment_orders.find(o => o.order_code === args[0]) || null;
      return { first: row ? { ...row } : null, results: row ? [{ ...row }] : [], meta: { changes: 0 } };
    }
    if (s.startsWith('UPDATE payment_orders SET status = \'paid\', tx_ref = ?, paid_at = ? WHERE id = ? AND status = \'pending\'')) {
      const row = tables.payment_orders.find(o => o.id === args[2] && o.status === 'pending');
      if (row) { row.status = 'paid'; row.tx_ref = args[0]; row.paid_at = args[1]; return { first: null, results: [], meta: { changes: 1 } }; }
      return { first: null, results: [], meta: { changes: 0 } };
    }
    throw new Error(`Unsupported SQL in mock DB: ${s}`);
  }

  return {
    tables,
    prepare(sql) {
      let bound = [];
      return {
        bind(...args) { bound = args; return this; },
        async first() { return exec(sql, bound).first; },
        async all() { const res = exec(sql, bound); return { results: res.results, meta: res.meta }; },
        async run() { const res = exec(sql, bound); return { success: true, meta: res.meta }; }
      };
    }
  };
}

async function runTests() {
  // 1. Test AuthGate client-side sync payload collect, apply & push/restore
  const storage = new Map([
    ['vtn-grade', '3'],
    ['vtn-progress', JSON.stringify({ 'g3-numbers': { sessions: 2, correct: 9, questions: 10 } })],
    ['vqt-arena', JSON.stringify({ grades: { '3': { unlocked: 12, cleared: [1, 2, 3] } } })],
    ['vqt-exams', JSON.stringify([{ grade: 3, score: 18, total: 20 }])],
    ['vqt-bank-cursor-g3-numbers', '42'],
    ['unrelated-key', 'should-not-sync'],
    ['vqt-cloud-session', JSON.stringify({ token: 'mock-tok-12345678901234567890123456789012', user: { username: 'be_an', licenseStatus: 'free' } })]
  ]);
  const fetchCalls = [];
  const authCtx = vm.createContext({
    window: { location: { search: '' } },
    localStorage: {
      get length() { return storage.size; },
      key: i => Array.from(storage.keys())[i] || null,
      getItem: k => (storage.has(k) ? storage.get(k) : null),
      setItem: (k, v) => storage.set(k, String(v)),
      removeItem: k => storage.delete(k)
    },
    fetch: async (url, init) => {
      fetchCalls.push({ url, init });
      return { ok: true, status: 200, json: async () => ({ ok: true }) };
    },
    TextEncoder,
    unescape,
    encodeURIComponent,
    setTimeout,
    clearTimeout
  });
  vm.runInContext(fs.readFileSync(path.join(__dirname, 'auth-gate.js'), 'utf8'), authCtx);
  const gate = authCtx.window.AuthGate;

  const collected = gate.collectProgressPayload();
  assert.equal(collected['vtn-grade'], '3');
  assert.equal(collected['vqt-bank-cursor-g3-numbers'], '42');
  assert.equal(collected['unrelated-key'], undefined);
  await gate.syncProgress(true);
  assert.equal(fetchCalls.length, 1);
  assert.ok(fetchCalls[0].url.endsWith('/api/progress'));
  assert.equal(fetchCalls[0].init.method, 'PUT');
  assert.ok(fetchCalls[0].init.headers.Authorization.startsWith('Bearer mock-tok-'));

  storage.clear();
  gate.applyProgressPayload({
    'vtn-grade': '4',
    'vqt-bank-cursor-g4-fractions': '15',
    'bad-key': 'ignored'
  });
  assert.equal(storage.get('vtn-grade'), '4');
  assert.equal(storage.get('vqt-bank-cursor-g4-fractions'), '15');
  assert.equal(storage.has('bad-key'), false);

  // 2. Test Cloudflare Worker register -> progress sync -> 4-plan VietQR -> SePay webhook -> idempotency
  const workerSource = fs.readFileSync(path.join(__dirname, 'backend', 'worker.js'), 'utf8')
    .replace('export default {', 'const __worker = {') + '\nmodule.exports = __worker;\n';
  const mod = { exports: {} };
  vm.runInContext(workerSource, vm.createContext({
    module: mod,
    exports: mod.exports,
    crypto: globalThis.crypto,
    TextEncoder,
    Response,
    URL,
    Date,
    Math,
    Number,
    String,
    Boolean,
    Array,
    Object,
    JSON,
    Uint8Array
  }));
  const worker = mod.exports;
  const mockDb = createMockDb();

  async function callApi(method, apiPath, bodyObj = null, headers = {}) {
    const req = new Request(`https://api.example.test${apiPath}`, {
      method,
      headers: { Origin: 'https://nvhlp1506-cpu.github.io', 'Content-Type': 'application/json', ...headers },
      body: bodyObj ? JSON.stringify(bodyObj) : undefined
    });
    const res = await worker.fetch(req, { DB: mockDb });
    const data = await res.json();
    return { status: res.status, data };
  }

  // Config returns all 4 plans
  const cfg = await callApi('GET', '/api/payments/config');
  assert.equal(cfg.status, 200);
  assert.equal(cfg.data.configured, true);
  assert.deepEqual(Object.keys(cfg.data.plans), ['day', 'month', 'year', 'lifetime']);
  assert.equal(cfg.data.plans.day.amount, 10000);
  assert.equal(cfg.data.plans.month.amount, 29000);
  assert.equal(cfg.data.plans.year.amount, 99000);
  assert.equal(cfg.data.plans.lifetime.amount, 199000);

  // Register student user + save progress + restore via /api/auth/me
  const reg = await callApi('POST', '/api/auth/register', { username: 'hocsinh1', password: 'password123', displayName: 'Bé An', grade: 2 });
  assert.equal(reg.status, 201);
  const token = reg.data.token;
  assert.equal(reg.data.user.licenseStatus, 'free');

  const putProg = await callApi('PUT', '/api/progress', { payload: collected }, { Authorization: `Bearer ${token}` });
  assert.equal(putProg.status, 200);
  assert.equal(putProg.data.ok, true);

  const me = await callApi('GET', '/api/auth/me', null, { Authorization: `Bearer ${token}` });
  assert.equal(me.status, 200);
  assert.equal(me.data.progress.payload['vqt-bank-cursor-g3-numbers'], '42');

  // Create order for lifetime plan
  const ord = await callApi('POST', '/api/payments/create', { planKey: 'lifetime' }, { Authorization: `Bearer ${token}` });
  assert.equal(ord.status, 201);
  assert.equal(ord.data.planKey, 'lifetime');
  assert.equal(ord.data.planDays, 36500);
  assert.equal(ord.data.amount, 199000);
  assert.match(ord.data.orderCode, /^VQTPRO\d+$/);
  assert.ok(ord.data.qrUrl.includes('amount=199000') && ord.data.qrUrl.includes(ord.data.orderCode));

  // Bad webhook secret rejected (401)
  const badAuth = await callApi('POST', '/api/webhook/sepay', { content: ord.data.orderCode, transferAmount: 199000 }, { Authorization: 'Apikey wrong' });
  assert.equal(badAuth.status, 401);

  // Underpayment rejected (400)
  const underpay = await callApi('POST', '/api/webhook/sepay', { content: ord.data.orderCode, transferAmount: 50000, transferType: 'in' }, { Authorization: 'Apikey test-webhook-secret-123' });
  assert.equal(underpay.status, 400);

  // Valid SePay webhook activates Pro (lifetime)
  const paidHook = await callApi('POST', '/api/webhook/sepay', {
    id: 'tx-9988',
    transferType: 'in',
    content: `CHUYEN KHOAN ${ord.data.orderCode} NGUYEN VAN HUY`,
    transferAmount: 199000
  }, { Authorization: 'Apikey test-webhook-secret-123' });
  assert.equal(paidHook.status, 200);
  assert.equal(paidHook.data.activated, true);

  // Duplicate webhook is safely ignored (idempotent)
  const dupHook = await callApi('POST', '/api/webhook/sepay', {
    id: 'tx-9988',
    transferType: 'in',
    content: ord.data.orderCode,
    transferAmount: 199000
  }, { Authorization: 'Apikey test-webhook-secret-123' });
  assert.equal(dupHook.status, 200);
  assert.equal(dupHook.data.ignored, 'already-processed-or-missing');

  // Status poll returns paid + pro user with lifetime expiry (~100 years ahead)
  const st = await callApi('GET', `/api/payments/status?orderCode=${ord.data.orderCode}`, null, { Authorization: `Bearer ${token}` });
  assert.equal(st.status, 200);
  assert.equal(st.data.status, 'paid');
  assert.equal(st.data.user.licenseStatus, 'pro');
  const yearsAhead = (Date.parse(st.data.user.licenseExpiresAt) - Date.now()) / (365 * 86400 * 1000);
  assert.ok(yearsAhead >= 99, `Expected lifetime expiry ~100 years ahead, got ${yearsAhead}`);

  console.log('Verified AuthGate sync payload collect/apply/PUT and full Worker payment/SePay webhook lifecycle in simulation.');
}

runTests().catch(err => { console.error(err); process.exit(1); });
