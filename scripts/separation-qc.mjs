// Two separate companies on throwaway data: neither may read or change the other's records.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
mkdirSync(path.join(root, 'tmp'), { recursive: true });
const dir = mkdtempSync(path.join(root, 'tmp', 'separation-')), outbox = path.join(dir, 'outbox.jsonl');
const child = spawn(process.execPath, [path.join(root, 'hosting/server.mjs')], { cwd: root, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'],
  env: { ...process.env, NODE_ENV: 'test', INVOICEY_TEST_EMAIL_OUTBOX: outbox, HOST: '127.0.0.1', PORT: '0', LEDGER_DATA_DIR: dir } });
let log = '', failed = 0, passed = 0; child.stderr.on('data', d => log += d);
const base = await new Promise((ok, no) => { let o = ''; setTimeout(() => no(new Error('start timed out ' + log)), 20000).unref(); child.stdout.on('data', d => { const m = (o += d).match(/http:\/\/127\.0\.0\.1:\d+/); if (m) ok(m[0]); }); child.once('exit', () => no(new Error('server stopped ' + log))); });
const client = () => { let cookie = ''; return async (route, method = 'GET', body) => { const r = await fetch(base + '/api/' + route, { method, headers: { 'content-type': 'application/json', cookie }, body: body === undefined ? undefined : JSON.stringify(body) }); const c = r.headers.get('set-cookie'); if (c) cookie = c.split(';')[0]; const t = await r.text(); let data; try { data = JSON.parse(t); } catch { data = t; } return { status: r.status, data, text: t }; }; };
const code = to => /code is (\d+)/.exec(readFileSync(outbox, 'utf8').trim().split('\n').map(l => JSON.parse(l)).findLast(m => m.to === to).text)[1];
const check = (name, fn) => { try { fn(); passed++; console.log('PASS ' + name); } catch (e) { failed++; console.log('FAIL ' + name + ' -> ' + e.message.slice(0, 300)); } };
const password = 'Sandbox!Password2026';
async function company(call, name, first) { const email = name + '@example.test'; await call('auth/email-otp/request', 'POST', { purpose: 'registration', email }); const r = await call(first ? 'auth/setup' : 'auth/signup', 'POST', { company: { name: 'Company ' + name, contactNumbers: '077 123 4567' }, username: name, displayName: name, accountEmail: email, emailOtp: code(email), password, passwordConfirm: password, confirmPassword: password }); assert.equal(r.status, 200, r.text); }
try {
  const a = client(), b = client(); await company(a, 'alpha', true); await company(b, 'beta', false);
  const boot = (await a('bootstrap')).data, companyId = boot.companies[0].id;
  const cust = (await a('customers', 'POST', { name: 'SECRET-ALPHA-CUSTOMER', phone: '0770000001' })).data;
  const prod = (await a('products', 'POST', { sku: 'SECRET-SKU', name: 'SECRET-ALPHA-PART', quantity: 9, purchasePrice: 10, sellingPrice: 20 })).data;
  const inv = await a('invoices', 'POST', { companyId, customerId: cust.id, invoiceDate: '2026-12-24', items: [{ itemType: 'product', productId: prod.id, quantity: 1, unitPrice: 20 }] });
  check('Company A can create an invoice', () => assert.equal(inv.status, 200, inv.text));
  for (const route of ['bootstrap', 'customers', 'products', 'invoices', 'backup/history']) { const r = await b(route); check('Company B sees nothing of A in ' + route, () => assert.ok(!r.text.includes('SECRET'), 'leaked')); }
  for (const [route, method, body] of [['customers/' + cust.id, 'PUT', { name: 'HACKED' }], ['customers/' + cust.id, 'DELETE'], ['products/' + prod.id, 'PUT', { sku: 'X', name: 'HACKED', quantity: 0, purchasePrice: 1, sellingPrice: 1 }], ['invoices/' + inv.data.id, 'GET'], ['invoices/' + inv.data.id, 'DELETE'], ['payments', 'POST', { invoiceId: inv.data.id, amount: 5 }]]) { const r = await b(route, method, body); check(`Company B is refused: ${method} ${route.split('/')[0]} of A`, () => { assert.ok(!r.text.includes('SECRET')); if (method !== 'GET') assert.ok(r.status >= 400 || r.data?.error, r.status + ' ' + r.text.slice(0, 120)); }); }
  const sw = await b('auth/switch-company', 'POST', { companyId }); check('Company B cannot switch into A', () => assert.notEqual(sw.status, 200));
  for (const route of ['admin/platform', 'admin/companies']) { const r = await b(route); check('Company account is refused at ' + route, () => assert.ok(r.status >= 400, String(r.status))); }
  const after = await a('bootstrap'); check("A's records are unchanged", () => { assert.ok(after.data.customers.some(c => c.name === 'SECRET-ALPHA-CUSTOMER')); assert.equal(after.data.products.find(p => p.id === prod.id).quantity, 8); });
} catch (e) { failed++; console.log('FAIL ran to the end -> ' + e.message); }
child.kill(); console.log(`${passed} passed, ${failed} failed`); process.exitCode = failed ? 1 : 0;
