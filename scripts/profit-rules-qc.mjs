// Profit rules: company share, real costs instead of estimates, split by invoice value, partner payments.
// Real server, throwaway data. Rules are off by default, so other companies keep their figures.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
mkdirSync(path.join(root, 'tmp'), { recursive: true });
const dir = mkdtempSync(path.join(root, 'tmp', 'profit-')), outbox = path.join(dir, 'outbox.jsonl'), port = Number(process.env.QC_PORT || 3571), base = 'http://127.0.0.1:' + port;
const child = spawn(process.execPath, [path.join(root, 'hosting/server.mjs')], { cwd: root, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'], env: { ...process.env, NODE_ENV: 'test', INVOICEY_TEST_EMAIL_OUTBOX: outbox, INVOICEY_COOKIE_SECURE: '0', INVOICEY_PUBLIC_ORIGIN: base, HOST: '127.0.0.1', PORT: String(port), LEDGER_DATA_DIR: dir } });
let log = '', passed = 0, failed = 0; child.stderr.on('data', d => log += d);
await new Promise((ok, no) => { let o = ''; setTimeout(() => no(new Error('start timed out ' + log)), 20000).unref(); child.stdout.on('data', d => { if (/running at/.test(o += d)) ok(); }); child.once('exit', () => no(new Error('stopped ' + log))); });
const check = async (name, fn) => { try { await fn(); passed++; console.log('PASS ' + name); } catch (e) { failed++; console.log('FAIL ' + name + ' -> ' + String(e.message).slice(0, 600)); } };
let cookie = '';
const api = async (route, method = 'GET', body) => { const r = await fetch(base + '/api/' + route, { method, headers: { 'content-type': 'application/json', origin: base, cookie }, body: body ? JSON.stringify(body) : undefined }); const set = r.headers.getSetCookie(); if (set.length) cookie = set.map(x => x.split(';')[0]).join('; '); const text = await r.text(); let j; try { j = JSON.parse(text); } catch { j = text; } return { status: r.status, body: j?.data ?? j }; };
const ok = async (...a) => { const r = await api(...a); assert.ok(r.status < 300, a[0] + ' ' + r.status + ' ' + JSON.stringify(r.body).slice(0, 300)); return r.body; };
const boot = () => ok('bootstrap');
const code = to => /code is (\d+)/.exec(readFileSync(outbox, 'utf8').trim().split('\n').map(l => JSON.parse(l)).findLast(m => m.to === to).text)[1];
const password = 'Sandbox!Password2026', near = (a, b, what = '') => assert.ok(Math.abs(Number(a) - b) < 0.02, `${what} expected ${b}, got ${a}`);
const signUp = async (name, first) => { cookie = ''; const email = name + '@example.test'; await ok('auth/email-otp/request', 'POST', { purpose: 'registration', email }); await ok(first ? 'auth/setup' : 'auth/signup', 'POST', { company: { name: 'Company ' + name, contactNumbers: '077 123 4567' }, username: name, displayName: name, accountEmail: email, emailOtp: code(email), password, passwordConfirm: password, confirmPassword: password }); return cookie; };
// One month: a job billed on two invoices, one small job, one job with only an estimated cost, and two company bills.
async function month() {
  const customer = (await ok('customers', 'POST', { name: 'Test customer' })).id;
  for (const name of ['Food', 'Domain', 'Software', 'Partner payment']) await api('expense-categories', 'POST', { name });
  for (const name of ['Partner A', 'Partner B']) await ok('partners', 'POST', { name, sharePercent: 50 });
  const invoice = (invoiceDate, items) => ok('invoices', 'POST', { companyId: 'company-default', customerId: customer, invoiceDate, paidAmount: items.reduce((s, i) => s + i[1] * i[2], 0), paymentMethod: 'Bank transfer', items: items.map(([serviceTitle, quantity, unitPrice, unitCost]) => ({ itemType: 'service', serviceTitle, quantity, unitPrice, unitCost })) });
  const small = await invoice('2026-12-12', [['Cleaning', 1, 25800, 25800]]);
  const big = await invoice('2026-12-14', [['Maintenance', 9.3, 7400, 7400], ['Coating', 32, 1100, 1100], ['Connectors', 4, 1800, 8], ['Transport', 1, 11800, 6000]]);
  const estimate = await invoice('2026-12-12', [['Inspection', 1, 13800, 9600], ['Transport', 1, 3000, 6000]]);
  const visit = await invoice('2026-12-28', [['Site visit', 1, 10800, 10800], ['Transport', 1, 3000, 6000]]);
  const spend = (description, category, amount, expenseDate, ...invoices) => ok('expenses', 'POST', { description, category, amount, expenseDate, paymentMethod: 'Cash', invoiceIds: invoices.map(i => i.id) });
  for (const [d, c, a] of [['Solar commission', 'Other', 8000], ['Labour 1', 'Labour', 8000], ['Labour 2', 'Labour', 7000], ['Transport', 'Transport', 12180], ['Food', 'Food', 5720], ['Rent', 'Equipment', 8000], ['Chemical', 'Materials', 10000], ['Bank and tip', 'Other', 1000]]) await spend(d, c, a, '2026-12-12', small, big);
  await spend('Fuel', 'Fuel', 1600, '2026-12-28', visit); await spend('Bank charges', 'Other', 120, '2026-12-28', visit);
  await spend('Domain renewal', 'Domain', 14600, '2026-12-23'); await spend('AI subscription', 'Software', 13342, '2026-12-02');
  const paid = []; for (const [amount, date, ...to] of [[23337, '2026-12-12', small, big], [23337, '2026-12-12', small, big], [5540, '2026-12-28', visit], [5540, '2026-12-28', visit]]) paid.push(await spend('Labour charge - partner', 'Labour', amount, date, ...to));
  return { small, big, estimate, visit, paid };
}
const source = (data, invoice) => data.loss_coverage.sources.find(s => s.key === invoice.project_key);
const shares = () => ok('profit-shares/generate', 'POST', { periodStart: '2026-12-01', periodEnd: '2026-12-31' });
const rules = body => api('loss-coverage/profit-rules', 'PUT', body);
try {
  await signUp('alpha', true); const m = await month();
  await check('Rules are off at first and the old figures stay the same', async () => { const s = await shares(); near(s.totalNetProfit, 4472, 'profit'); near(s.companyCharges, 0, 'charges'); near(source(await boot(), m.visit).profit / 100, -5000, 'visit'); });
  await check('Wrong rule values are refused', async () => { for (const bad of [{ enabled: true, mode: 'revenue_after_commission', value: 130 }, { enabled: true, mode: 'other', value: 30 }, { enabled: true, mode: 'percentage', value: -1 }]) assert.equal((await rules(bad)).status, 400); });
  await check('Turning the rules on is saved', async () => { const r = await rules({ enabled: true, mode: 'revenue_after_commission', value: 30 }); assert.equal(r.status, 200, JSON.stringify(r.body)); assert.deepEqual((await boot()).loss_coverage.profitRules, { enabled: true, mode: 'revenue_after_commission', value: 30 }); });
  await check('The Partner payment category is there once', async () => assert.equal((await boot()).expense_categories.filter(c => c.name === 'Partner payment').length, 1));
  for (const e of m.paid) await ok('expenses/' + e.id, 'PUT', { description: e.description, category: 'Partner payment', amount: e.amount, expenseDate: e.expense_date, paymentMethod: 'Cash', invoiceIds: e.invoiceIds });
  await check('A job on two invoices is split by invoice value and gives the company its 30%', async () => { const d = await boot(), a = source(d, m.small), b = source(d, m.big); assert.equal(a.expenses + b.expenses, 5990000); near((a.company + b.company) / 100, 42246, 'company'); near((a.distributable + b.distributable) / 100, 46674, 'partners'); });
  await check('Real costs replace the estimate, so the small job makes a profit', async () => { const s = source(await boot(), m.visit); near(s.profit / 100, 12080, 'profit'); near(s.company / 100, 4140, 'company'); });
  await check('A job with no expenses keeps its estimated cost', async () => { const s = source(await boot(), m.estimate); near(s.profit / 100, 1200, 'profit'); near(s.company / 100, 1200, 'company'); });
  await check('Month: partner payments are not a cost', async () => { const s = await shares(); near(s.totalNetProfit, 74258, 'profit'); near(s.companyCharges, 47586, 'charges'); near(s.overheads, 27942, 'overheads'); near(s.profitBasis, 54614, 'pool'); near(s.companyNetProfit, 19644, 'company'); near(s.partnerPaid, 57754, 'paid'); });
  await check('One project can keep its own charge', async () => { await ok('loss-coverage/charges', 'PUT', { key: m.visit.project_key, mode: 'fixed', value: 1000 }); const s = await shares(); near(s.companyCharges, 44446, 'charges'); near(s.companyNetProfit, 16504, 'company'); near(s.profitBasis, 57754, 'pool'); });
  await check('Another company is not affected', async () => { const mine = cookie; await signUp('beta', false); await month(); const d = await boot(); assert.ok(!d.loss_coverage.profitRules?.enabled); near((await shares()).totalNetProfit, 4472, 'profit'); cookie = mine; });
  await check('Turning the rules off brings the old way back', async () => { const on = await shares(); assert.equal((await rules({ enabled: false, mode: 'revenue_after_commission', value: 30 })).status, 200); near((await shares()).totalNetProfit, 4472, 'profit'); await rules({ enabled: true, mode: 'revenue_after_commission', value: 30 }); near((await shares()).totalNetProfit, on.totalNetProfit, 'on again'); });
  console.log(`${passed} passed, ${failed} failed`);
  if (process.env.QC_KEEP) { await rules({ enabled: false, mode: 'revenue_after_commission', value: 30 }); console.log('open ' + base + ' as alpha'); await new Promise(r => setTimeout(r, Number(process.env.QC_KEEP) * 1000)); }
} finally { child.kill(); await new Promise(r => setTimeout(r, 500)); try { rmSync(dir, { recursive: true, force: true }); } catch {} }
process.exit(failed ? 1 : 0);
