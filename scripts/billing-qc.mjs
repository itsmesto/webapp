// Packages, 30-day periods, document limits, timed blocking and required phone numbers, on throwaway data.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
mkdirSync(path.join(root, 'tmp'), { recursive: true });
const dir = mkdtempSync(path.join(root, 'tmp', 'billing-')), outbox = path.join(dir, 'outbox.jsonl');
const child = spawn(process.execPath, [path.join(root, 'hosting/server.mjs')], { cwd: root, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'],
  env: { ...process.env, NODE_ENV: 'test', INVOICEY_TEST_EMAIL_OUTBOX: outbox, HOST: '127.0.0.1', PORT: '0', LEDGER_DATA_DIR: dir } });
let log = '', failed = 0, passed = 0; child.stderr.on('data', d => log += d);
const base = await new Promise((ok, no) => { let o = ''; setTimeout(() => no(new Error('start timed out ' + log)), 20000).unref(); child.stdout.on('data', d => { const m = (o += d).match(/http:\/\/127\.0\.0\.1:\d+/); if (m) ok(m[0]); }); child.once('exit', () => no(new Error('server stopped ' + log))); });
const client = () => { let cookie = ''; return async (route, method = 'GET', body) => { const r = await fetch(base + '/api/' + route, { method, headers: { 'content-type': 'application/json', cookie }, body: body === undefined ? undefined : JSON.stringify(body) }); const c = r.headers.get('set-cookie'); if (c) cookie = c.split(';')[0]; const text = await r.text(); let data; try { data = JSON.parse(text); } catch { data = text; } return { status: r.status, data, text }; }; };
const code = to => /code is (\d+)/.exec(readFileSync(outbox, 'utf8').trim().split('\n').map(l => JSON.parse(l)).findLast(m => m.to === to).text)[1];
const check = (name, fn) => { try { fn(); passed++; console.log('PASS ' + name); } catch (e) { failed++; console.log('FAIL ' + name + ' -> ' + e.message.slice(0, 300)); } };
const password = 'Sandbox!Password2026', wait = ms => new Promise(r => setTimeout(r, ms));
const day = n => new Date(Date.now() + 5.5 * 3600e3 + n * 864e5).toISOString().slice(0, 10);
const edit = (sql, ...args) => { const db = new DatabaseSync(path.join(dir, 'access.sqlite')); try { db.exec('PRAGMA busy_timeout=4000'); db.prepare(sql).run(...args); } finally { db.close(); } };
async function signUp(call, name, first, contactNumbers) { const email = name + '@example.test'; await call('auth/email-otp/request', 'POST', { purpose: 'registration', email }); return call(first ? 'auth/setup' : 'auth/signup', 'POST', { company: { name: 'Company ' + name, contactNumbers }, username: name, displayName: name, accountEmail: email, emailOtp: code(email), password, passwordConfirm: password, confirmPassword: password }); }
try {
  const a = client(), b = client(), admin = client();
  for (const bad of [undefined, '', 'no phone', '123', '000000000']) { const r = await client()('auth/setup', 'POST', { company: { name: 'No Phone', contactNumbers: bad }, username: 'nophone', displayName: 'No', accountEmail: 'nophone@example.test', emailOtp: '123456', password, passwordConfirm: password }); check('New account is refused with phone ' + JSON.stringify(bad), () => { assert.equal(r.status, 400); assert.match(r.data.error, /mobile phone/); }); }
  const made = await signUp(a, 'alpha', true, '077 123 4567'); check('New account with email and phone works', () => assert.equal(made.status, 200, made.text));
  const noMail = await b('auth/signup', 'POST', { company: { name: 'No Mail', contactNumbers: '0771234567' }, username: 'nomail', displayName: 'No', accountEmail: '', password, confirmPassword: password }); check('New account without email is refused', () => { assert.equal(noMail.status, 400); assert.match(noMail.data.error, /email/); });
  assert.equal((await signUp(b, 'beta', false, '+94 77 765 4321')).status, 200);
  const adminEmail = /ADMIN_ACCESS_EMAIL='([^']+)'/.exec(readFileSync(path.join(root, 'android/app/src/main/assets/business/backend.js'), 'utf8'))[1];
  await admin('auth/email-otp/request', 'POST', { purpose: 'password-reset', email: adminEmail }); await admin('auth/recover', 'POST', { email: adminEmail, emailOtp: code(adminEmail), newPassword: password, newPasswordConfirm: password });
  await admin('auth/email-otp/request', 'POST', { purpose: 'admin-login', username: adminEmail, password }); const entered = await admin('auth/admin-otp/verify', 'POST', { username: adminEmail, password, otp: code(adminEmail) }); assert.equal(entered.status, 200, entered.text);
  const snap = async name => (await admin('admin/platform')).data.companies.find(c => c.name === 'Company ' + name), A = (await snap('alpha')).id, B = (await snap('beta')).id;
  const act = (id, body) => admin('admin/platform/companies/' + id + '/action', 'POST', body);
  const records = async call => { const companyId = (await call('bootstrap')).data.companies[0].id, customerId = (await call('customers', 'POST', { name: 'SECRET-CUSTOMER', phone: '0770000001' })).data.id, productId = (await call('products', 'POST', { sku: 'P1', name: 'SECRET-PART', quantity: 500, purchasePrice: 10, sellingPrice: 20 })).data.id; return (kind, extra = {}) => call(kind, 'POST', { companyId, customerId, invoiceDate: day(0), quoteDate: day(0), items: [{ itemType: 'product', productId, quantity: 1, unitPrice: 20 }], ...extra }); };
  const makeA = await records(a), makeB = await records(b);
  const q1 = await makeA('quotations'); await makeA('quotations', { documentType: 'estimate' }); await makeA('invoices'); assert.equal(q1.status, 200, q1.text);
  let c = await snap('alpha'), whole = await admin('admin/platform');
  check('Administrator sees the numbers', () => { assert.deepEqual([c.documents.quotations, c.documents.estimates, c.documents.invoices], [1, 1, 1]); assert.equal(whole.data.stats.invoices, 1); assert.equal(c.phone, '077 123 4567'); });
  check('Administrator sees no record content', () => assert.ok(!whole.text.includes('SECRET')));
  check('Free account has no limit', () => assert.equal(c.quota.quotation.limit, null));
  await act(A, { action: 'set-quota', quoteLimit: 3, invoiceLimit: '' }); const third = await makeA('quotations'), fourth = await makeA('quotations'), invOk = await makeA('invoices');
  check('Monthly limit stops the next quotation only', () => { assert.equal(third.status, 200, third.text); assert.equal(fourth.status, 402); assert.equal(fourth.data.limitReached, 'quotation'); assert.match(fourth.data.error, /limit of 3/); assert.equal(invOk.status, 200); });
  await a('quotations/' + q1.data.id, 'DELETE'); const afterDelete = await makeA('quotations'); check('Deleting a quotation does not free the limit', () => assert.equal(afterDelete.status, 402));
  const change = await a('quotations/' + third.data.id, 'PUT', { companyId: third.data.company_id, customerId: third.data.customer_id, quoteDate: day(0), items: [{ itemType: 'service', description: 'Work', quantity: 1, unitPrice: 5 }] }); check('Saved quotations can still be edited at the limit', () => assert.notEqual(change.status, 402, change.text));
  const other = await makeB('quotations'); check('Another client is not affected', () => assert.equal(other.status, 200));
  for (const bad of [-1, 1.5, 'x']) { const r = await act(A, { action: 'set-quota', quoteLimit: bad }); check('Limit ' + bad + ' is refused', () => assert.equal(r.status, 400)); }
  await act(A, { action: 'mark-paid' }); const paidNow = await makeA('quotations'); check('A payment lifts the monthly limit', () => assert.equal(paidNow.status, 200, paidNow.text)); await act(A, { action: 'set-plan', plan: 'free' }); const freeAgain = await makeA('quotations'); check('The limit returns on the free package', () => assert.equal(freeAgain.status, 402));
  await act(A, { action: 'set-quota' }); const free = await makeA('quotations'); check('Empty limits remove the limit', () => assert.equal(free.status, 200));
  // 30 days
  await act(B, { action: 'mark-paid', months: 1 }); c = await snap('beta'); check('A payment activates exactly 30 days', () => { assert.equal(c.plan, 'paid'); assert.equal(c.paidUntil, day(30)); assert.equal(c.daysLeft, 30); assert.equal(c.billingState, 'paid'); });
  await act(B, { action: 'mark-paid', months: 2 }); c = await snap('beta'); check('Paying early adds 60 days after the current ones', () => assert.equal(c.paidUntil, day(90)));
  edit('UPDATE platform_accounts SET paid_until=? WHERE company_id=?', day(0), B); let s = (await b('billing/status')).data; check('The last paid day still works', () => { assert.equal(s.state, 'paid'); assert.equal(s.daysLeft, 0); });
  edit('UPDATE platform_accounts SET paid_until=? WHERE company_id=?', day(-1), B); s = (await b('billing/status')).data; check('After 30 days the payment message starts by itself', () => { assert.equal(s.state, 'due'); assert.equal(s.frozen, false); assert.equal(s.quota.quotation.limit, 3); assert.ok(s.accountNumber); });
  const tries = []; for (let i = 0; i < 4; i++) tries.push((await makeB('invoices')).status); check('Unpaid: three invoices, then stopped', () => assert.deepEqual(tries, [200, 200, 200, 402]));
  const quotesDue = []; let lastQuote; for (let i = 0; i < 4; i++) { const r = await makeB('quotations'); quotesDue.push(r.status); if (r.status === 200) lastQuote = r; } check('Unpaid: the first quotation counted, two more, then stopped', () => assert.equal(quotesDue.at(-1), 402));
  const convert = await b('quotations/' + lastQuote.data.id + '/convert', 'POST', { invoiceDate: day(0) }); check('Converting a quotation cannot get round the invoice limit', () => assert.equal(convert.status, 402, convert.text));
  const read = await b('bootstrap'); check('Unpaid client can still open saved records', () => { assert.equal(read.status, 200); assert.ok(read.text.includes('SECRET-CUSTOMER')); });
  await act(B, { action: 'mark-paid', months: 1 }); const back = [(await makeB('invoices')).status, (await makeB('quotations')).status]; s = (await b('billing/status')).data; check('Payment brings everything back', () => { assert.deepEqual(back, [200, 200]); assert.equal(s.state, 'paid'); });
  // automatic hold
  await admin('admin/platform/settings', 'PUT', { autoHoldDays: 5 }); edit('UPDATE platform_accounts SET paid_until=? WHERE company_id=?', day(-7), B); let r = await b('bootstrap'); check('Automatic hold after the chosen unpaid days', () => assert.equal(r.status, 402)); r = await act(B, { action: 'unfreeze' }); check('A late payment hold asks for a payment', () => assert.equal(r.status, 400)); await act(B, { action: 'mark-paid', months: 1 }); r = await b('bootstrap'); check('Payment opens the automatic hold', () => assert.equal(r.status, 200));
  // timed changes
  r = await act(B, { action: 'schedule', what: 'block', minutes: 0 }); check('A timed block in the past is refused', () => assert.equal(r.status, 400));
  await act(B, { action: 'schedule', what: 'freeze', minutes: 1440 }); c = await snap('beta'); check('Timed hold is shown and waits', () => { assert.equal(c.schedule.action, 'freeze'); assert.equal(c.frozen, false); });
  edit('UPDATE platform_accounts SET sched_at=? WHERE company_id=?', new Date(Date.now() - 1000).toISOString(), B); await wait(5200); r = await b('bootstrap'); check('Timed hold starts at its time', () => assert.equal(r.status, 402)); await act(B, { action: 'unfreeze' });
  await act(B, { action: 'schedule', what: 'block', minutes: 60 }); await act(B, { action: 'cancel-schedule' }); c = await snap('beta'); check('Timed block can be cancelled', () => assert.equal(c.schedule, null));
  await act(B, { action: 'schedule', what: 'block', minutes: 60 }); edit('UPDATE platform_accounts SET sched_at=? WHERE company_id=?', new Date(Date.now() - 1000).toISOString(), B); await wait(5200); r = await b('bootstrap'); c = await snap('beta'); check('Timed block signs the client out', () => { assert.equal(r.status, 401); assert.equal(c.status, 'blocked'); });
  await act(B, { action: 'mark-paid', months: 1 }); r = await b('auth/login', 'POST', { username: 'beta', password }); check('Payment opens a blocked account', () => assert.equal(r.status, 200, r.text));
  r = await a('admin/platform/companies/' + A + '/action', 'POST', { action: 'mark-paid' }); check('A client cannot activate itself', () => assert.ok(r.status >= 400));
  // deletion
  const del = body => act(B, { action: 'schedule-delete', confirmName: 'Company beta', password, ...body });
  for (const [delay, minutes] of [['5m', 5], ['24h', 1440], ['48h', 2880]]) { await del({ delay }); c = await snap('beta'); const left = (Date.parse(c.deletion?.dueAt) - Date.now()) / 60e3; check('Deletion can be set for ' + delay, () => assert.ok(Math.abs(left - minutes) < 1)); await act(B, { action: 'cancel-delete', password }); }
  await del({ delay: '5m' }); edit('UPDATE platform_accounts SET deletion_due_at=? WHERE company_id=?', new Date(Date.now() - 1000).toISOString(), B); await wait(31000); c = await snap('beta'); const keep = await a('bootstrap'); check('Account is erased at its time and the other one is untouched', () => { assert.equal(c, undefined); assert.equal(keep.status, 200); assert.ok(keep.text.includes('SECRET-CUSTOMER')); });
  check('No server errors', () => assert.ok(!/could not|failed/i.test(log), log.slice(0, 300)));
} catch (e) { failed++; console.log('FAIL ran to the end -> ' + e.stack); }
child.kill(); console.log(`${passed} passed, ${failed} failed`); process.exitCode = failed ? 1 : 0;
