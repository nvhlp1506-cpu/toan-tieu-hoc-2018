const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const storage = new Map();
const context = vm.createContext({
  window: {},
  localStorage: {
    getItem: key => storage.has(key) ? storage.get(key) : null,
    setItem: (key, value) => storage.set(key, String(value)),
    removeItem: key => storage.delete(key)
  },
  TextEncoder,
  unescape,
  encodeURIComponent
});

vm.runInContext(fs.readFileSync(path.join(__dirname, 'auth-gate.js'), 'utf8'), context);
const gate = context.window.AuthGate;
assert.ok(gate, 'window.AuthGate must be defined');

// 1. Verify pure-JS SHA-256 matches Node crypto across ASCII & Unicode
for (const sample of ['', 'abc', 'TOAN2018', 'Toán 5', 'Vương Quốc Toán Học 2018']) {
  const expected = crypto.createHash('sha256').update(sample, 'utf8').digest('hex');
  assert.equal(gate.sha256(sample), expected, `SHA-256 mismatch for "${sample}"`);
}

// 2. Verify code normalization and verification
assert.equal(gate.verifyCode('nvh156'), true);
assert.equal(gate.verifyCode('  NVH156  '), true);
assert.equal(gate.verifyCode('TOAN2018'), false);
assert.equal(gate.verifyCode('123456'), false);
assert.equal(gate.verifyCode(''), false);
assert.equal(gate.verifyCode(null), false);

// 3. Verify unlock / isUnlocked / lock lifecycle
assert.equal(gate.isUnlocked(), false);
assert.equal(gate.unlock('wrong'), false);
assert.equal(gate.isUnlocked(), false);
assert.equal(gate.unlock('nvh156'), true);
assert.equal(gate.isUnlocked(), true);
gate.lock();
assert.equal(gate.isUnlocked(), false);

console.log('Verified AuthGate SHA-256, code verification, and lock/unlock state.');
