// Platform administrator sign-in: wrong password, reset by email code, one-time code, sign in.
// Uses a throwaway database and a local file instead of real email.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
mkdirSync(path.join(root, 'tmp'), { recursive: true });
const dir = mkdtempSync(path.join(root, 'tmp', 'admin-otp-')), outbox = path.join(dir, 'outbox.jsonl');
const source = readFileSync(path.join(root, 'android/app/src/main/assets/business/backend.js'), 'utf8');
const email = /ADMIN_ACCESS_EMAIL='([^']+)'/.exec(source)[1], username = /ADMIN_ACCESS_USERNAME='([^']+)'/.exec(source)[1];
const child = spawn(process.execPath, [path.join(root, 'hosting/server.mjs')], { cwd: root, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'],
  env: { ...process.env, NODE_ENV: 'test', INVOICEY_TEST_EMAIL_OUTBOX: outbox, HOST: '127.0.0.1', PORT: '0', LEDGER_DATA_DIR: dir } });
let log = '', failed = 0, passed = 0, cookie = ''; child.stderr.on('data', d => log += d);
const base = await new Promise((ok, no) => { let o = ''; setTimeout(() => no(new Error('start timed out ' + log)), 20000).unref(); child.stdout.on('data', d => { const m = (o += d).match(/http:\/\/127\.0\.0\.1:\d+/); if (m) ok(m[0]); }); child.once('exit', () => no(new Error('server stopped ' + log))); });
const post = async (route, body) => { const r = await fetch(base + '/api/' + route, { method: 'POST', headers: { 'content-type': 'application/json', cookie }, body: JSON.stringify(body) }); const c = r.headers.get('set-cookie'); if (c) cookie = c.split(';')[0]; return { status: r.status, data: await r.json() }; };
const mails = () => existsSync(outbox) ? readFileSync(outbox, 'utf8').trim().split('\n').filter(Boolean).map(l => JSON.parse(l)) : [];
const code = () => /code is (\d+)/.exec(mails().at(-1).text)[1];
const check = (name, fn) => { try { fn(); passed++; console.log('PASS ' + name); } catch (e) { failed++; console.log('FAIL ' + name + ' -> ' + e.message.slice(0, 200)); } };
try {
  let r = await post('auth/email-otp/request', { purpose: 'password-reset', email });
  check('First administrator setup code is emailed', () => { assert.equal(r.status, 200); assert.equal(mails().length, 1); });
  const first = 'FirstAdmin!2026xx', second = 'SecondAdmin!2026xx';
  r = await post('auth/recover', { email, emailOtp: code(), newPassword: first, newPasswordConfirm: first });
  check('Administrator password is set with the code', () => assert.equal(r.status, 200, JSON.stringify(r.data)));
  let n = mails().length; r = await post('auth/email-otp/request', { purpose: 'admin-login', username, password: 'wrong-password-1' });
  check('A wrong password is refused, clearly, with no email', () => { assert.equal(r.status, 401); assert.match(r.data.error, /incorrect/i); assert.equal(mails().length, n); });
  n = mails().length; r = await post('auth/email-otp/request', { purpose: 'password-reset', email });
  check('Reset code is emailed to the administrator', () => { assert.equal(r.status, 200); assert.equal(mails().length, n + 1); assert.equal(mails().at(-1).to, email); });
  r = await post('auth/recover', { email, emailOtp: code(), newPassword: second, newPasswordConfirm: second });
  check('Administrator password is changed', () => assert.equal(r.status, 200, JSON.stringify(r.data)));
  r = await post('auth/email-otp/request', { purpose: 'admin-login', username, password: first });
  check('The old password stops working', () => assert.equal(r.status, 401));
  n = mails().length; r = await post('auth/email-otp/request', { purpose: 'admin-login', username, password: second });
  check('The right password emails a sign-in code', () => { assert.equal(r.status, 200, JSON.stringify(r.data)); assert.equal(mails().length, n + 1); });
  const good = code(); r = await post('auth/admin-otp/verify', { username, password: second, otp: String((Number(good) + 1) % 1e8).padStart(good.length, '0') });
  check('A wrong code is refused', () => assert.notEqual(r.status, 200));
  r = await post('auth/admin-otp/verify', { username, password: second, otp: good });
  check('The right code signs the administrator in', () => { assert.equal(r.status, 200, JSON.stringify(r.data)); assert.equal(r.data.authenticated, true); });
  const again = await post('auth/admin-otp/verify', { username, password: second, otp: good });
  check('A code works only once', () => assert.notEqual(again.status, 200));
} catch (e) { failed++; console.log('FAIL ran to the end -> ' + e.message); }
child.kill(); console.log(`${passed} passed, ${failed} failed`); process.exitCode = failed ? 1 : 0;
