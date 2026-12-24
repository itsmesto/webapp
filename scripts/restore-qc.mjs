// Backup and restore into a brand-new account, on disposable data only.
// Scenario: an account is deleted, the owner signs up again (here: a second empty
// install) and restores the backup file. Everything must come back, including the
// staff member's view of their own work.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { randomBytes } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
mkdirSync(path.join(root, 'tmp'), { recursive: true });
const password = 'Qc!' + randomBytes(12).toString('hex');
const date = '2026-12-01';
const png = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+/a9sAAAAASUVORK5CYII=';
const results = [], servers = [];
const check = (name, fn) => {
  try { fn(); results.push({ name, passed: true }); }
  catch (error) { results.push({ name, passed: false, error: error.message.split('\n').slice(0, 3).join(' ') }); }
};

async function install() {
  const directory = mkdtempSync(path.join(root, 'tmp', 'restore-qc-'));
  const outbox = path.join(directory, 'outbox.jsonl');
  const child = spawn(process.execPath, [path.join(root, 'hosting', 'server.mjs')], { cwd: root, windowsHide: true, env: { ...process.env, NODE_ENV: 'test', INVOICEY_TEST_EMAIL_OUTBOX: outbox, HOST: '127.0.0.1', PORT: '0', LEDGER_DATA_DIR: directory, LEDGER_DB: path.join(directory, 'ledgerly.sqlite') }, stdio: ['ignore', 'pipe', 'pipe'] });
  let stderr = '';
  child.stderr.on('data', chunk => stderr += chunk);
  const base = await new Promise((resolve, reject) => {
    let output = '';
    const timer = setTimeout(() => reject(new Error('Server startup timed out. ' + stderr)), 20000);
    child.stdout.on('data', chunk => { output += chunk; const match = output.match(/http:\/\/127\.0\.0\.1:\d+/); if (match) { clearTimeout(timer); resolve(match[0]); } });
    child.once('exit', code => { clearTimeout(timer); reject(new Error('Server exited ' + code + ': ' + stderr)); });
  });
  servers.push({ child, directory });

  const code = to => {
    const rows = readFileSync(outbox, 'utf8').trim().split(/\r?\n/).map(row => JSON.parse(row));
    return rows.findLast(row => row.to === to).text.match(/code is (\d{6,8})/)[1];
  };
  const client = () => {
    let cookie = '';
    const raw = async (endpoint, method = 'GET', body, headers = {}) => {
      const binary = Buffer.isBuffer(body);
      const response = await fetch(base + '/api/' + endpoint, { method, headers: { cookie, ...(body && !binary ? { 'content-type': 'application/json' } : {}), ...headers }, body: body === undefined ? undefined : binary ? body : JSON.stringify(body) });
      const set = response.headers.get('set-cookie');
      if (set && !/Max-Age=0/.test(set)) cookie = set.split(';')[0];
      return response;
    };
    const api = async (endpoint, method = 'GET', body, headers) => {
      const response = await raw(endpoint, method, body, headers), text = await response.text();
      assert.equal(response.status, 200, method + ' ' + endpoint + ' -> ' + response.status + ' ' + text.slice(0, 300));
      return JSON.parse(text);
    };
    return { raw, api };
  };
  const signUpOwner = async (companyName, username, email) => {
    const owner = client();
    await owner.api('auth/email-otp/request', 'POST', { purpose: 'registration', email });
    await owner.api('auth/setup', 'POST', { company: { name: companyName, contactNumbers: '077 123 4567' }, username, displayName: 'Owner', accountEmail: email, emailOtp: code(email), password, passwordConfirm: password });
    return owner;
  };
  const addStaff = async (owner, username, email) => {
    await owner.api('auth/email-otp/request', 'POST', { purpose: 'admin-user', email });
    return owner.api('admin/users', 'POST', { username, displayName: 'Sales ' + username, email, emailOtp: code(email), password, role: 'salesperson' });
  };
  const setPasswordByEmail = async (email) => {
    const visitor = client();
    await visitor.api('auth/email-otp/request', 'POST', { purpose: 'password-reset', email });
    await visitor.api('auth/recover', 'POST', { email, emailOtp: code(email), password, newPassword: password, newPasswordConfirm: password, passwordConfirm: password });
  };
  const signIn = async username => { const user = client(); await user.api('auth/login', 'POST', { username, password }); return user; };
  return { client, signUpOwner, addStaff, setPasswordByEmail, signIn };
}

try {
  const first = await install();
  const owner = await first.signUpOwner('QC Restore Traders', 'qcowner', 'qc-owner@example.test');
  await first.addStaff(owner, 'qcseller', 'qc-seller@example.test');
  await first.addStaff(owner, 'qcleaver', 'qc-leaver@example.test');
  const customer = await owner.api('customers', 'POST', { name: 'QC Customer', phone: '077 000 0000' });
  const seller = await first.signIn('qcseller');
  const sale = { companyId: 'company-default', customerId: customer.id, invoiceDate: date, items: [{ itemType: 'service', serviceTitle: 'Installation', quantity: 1, unitPrice: 1500, unitCost: 100 }] };
  const sellerInvoice = await seller.api('invoices', 'POST', sale);
  const sellerQuote = await seller.api('quotations', 'POST', { companyId: 'company-default', customerId: customer.id, quoteDate: date, projectName: 'Seller quote', items: sale.items });
  await owner.api('doc-studio', 'PUT', {
    design: { template: 'bold', footerText: 'QC footer' },
    letterhead: { image: png, name: 'qc-letterhead.png', topMm: 50, bottomMm: 20, leftMm: 18, rightMm: 12 },
    terms: [{ name: 'QC terms', body: 'Pay within 7 days.', kinds: ['invoice'], defaultFor: ['invoice'] }],
  });
  await owner.api('backup/create', 'POST', {});
  const download = await owner.raw('backup/download');
  assert.equal(download.status, 200, 'backup download');
  const backup = Buffer.from(await download.arrayBuffer());
  const studioBefore = await owner.api('doc-studio');
  const upload = async (client, bytes) => client.api('backup/restore-upload', 'POST', bytes, { 'content-type': 'application/octet-stream', 'x-backup-filename': 'QC_Restore_Traders_Account_Backup.invoicey' });

  // Same account: a staff member removed after the backup must stay removed.
  const staffList = await owner.api('admin/users');
  const leaver = staffList.find(user => user.username === 'qcleaver');
  await owner.api('admin/users/' + leaver.id, 'DELETE', {});
  await upload(owner, backup);
  const afterSame = await owner.api('admin/users');
  check('Restoring into the same account does not bring back a removed staff login', () => assert.ok(!afterSame.some(user => user.username === 'qcleaver')));
  const ownView = await (await first.signIn('qcseller')).api('bootstrap');
  check('Same-account restore keeps the seller’s own invoice visible', () => assert.ok(ownView.invoices.some(row => row.id === sellerInvoice.id)));

  // New account after the old one is gone.
  const second = await install();
  const newOwner = await second.signUpOwner('QC Fresh Start', 'qcnewowner', 'qc-owner@example.test');
  const result = await upload(newOwner, backup);
  check('Restore reports the recreated staff', () => assert.ok(result.team && result.team.created >= 1, JSON.stringify(result.team)));
  const data = await newOwner.api('bootstrap'), studio = await newOwner.api('doc-studio');
  check('Customers, invoices and quotations come back', () => {
    assert.ok(data.customers.some(row => row.id === customer.id));
    assert.ok(data.invoices.some(row => row.id === sellerInvoice.id));
    assert.ok(data.quotations.some(row => row.id === sellerQuote.id));
  });
  check('Company name comes back', () => assert.equal(data.companies[0].name, 'QC Restore Traders'));
  check('Letterhead image and placement come back', () => assert.deepEqual(studio.letterhead, studioBefore.letterhead));
  check('Saved terms come back', () => assert.deepEqual(studio.terms, studioBefore.terms));
  check('Document design comes back', () => assert.deepEqual(studio.design, studioBefore.design));
  await second.setPasswordByEmail('qc-seller@example.test');
  const restoredSeller = await second.signIn('qcseller');
  const sellerView = await restoredSeller.api('bootstrap');
  check('Restored seller sees their own invoice and quotation again', () => {
    assert.ok(sellerView.invoices.some(row => row.id === sellerInvoice.id), 'invoice missing: saw ' + sellerView.invoices.length);
    assert.ok(sellerView.quotations.some(row => row.id === sellerQuote.id), 'quotation missing: saw ' + sellerView.quotations.length);
  });
  const next = await newOwner.api('invoices', 'POST', sale);
  check('The next invoice number continues instead of repeating', () => assert.ok(next.number > sellerInvoice.number, next.number + ' after ' + sellerInvoice.number));
} catch (error) {
  results.push({ name: 'Scenario ran to the end', passed: false, error: error.message });
} finally {
  for (const { child, directory } of servers) {
    if (child.exitCode === null) { const done = once(child, 'exit'); child.kill(); await done; }
    try { rmSync(directory, { recursive: true, force: true }); } catch {}
  }
}
for (const r of results) console.log((r.passed ? 'PASS ' : 'FAIL ') + r.name + (r.passed ? '' : '  -> ' + r.error));
console.log(`${results.filter(r => r.passed).length} passed, ${results.filter(r => !r.passed).length} failed`);
process.exit(results.every(r => r.passed) ? 0 : 1);
