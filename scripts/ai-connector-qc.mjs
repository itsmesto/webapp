// Claude and ChatGPT connector: sign-in, privacy, previews and saving, on throwaway data with the real server.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createHash, randomBytes } from 'node:crypto';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import { DatabaseSync } from 'node:sqlite';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
mkdirSync(path.join(root, 'tmp'), { recursive: true });
const dir = mkdtempSync(path.join(root, 'tmp', 'ai-')), outbox = path.join(dir, 'outbox.jsonl');
const port = await new Promise(ok => { const s = createServer().listen(0, '127.0.0.1', () => { const { port } = s.address(); s.close(() => ok(port)); }); });
const base = 'http://127.0.0.1:' + port;
const child = spawn(process.execPath, [path.join(root, 'hosting/server.mjs')], { cwd: root, windowsHide: true, stdio: ['ignore', 'pipe', 'pipe'],
  env: { ...process.env, NODE_ENV: 'test', INVOICEY_TEST_EMAIL_OUTBOX: outbox, INVOICEY_COOKIE_SECURE: '0', INVOICEY_PUBLIC_ORIGIN: base, HOST: '127.0.0.1', PORT: String(port), LEDGER_DATA_DIR: dir } });
let log = '', passed = 0, failed = 0; child.stderr.on('data', d => log += d);
await new Promise((ok, no) => { let o = ''; setTimeout(() => no(new Error('start timed out ' + log)), 20000).unref(); child.stdout.on('data', d => { if (/running at/.test(o += d)) ok(); }); child.once('exit', () => no(new Error('server stopped ' + log))); });
const check = async (name, fn) => { try { await fn(); passed++; console.log('PASS ' + name); } catch (e) { failed++; console.log('FAIL ' + name + ' -> ' + String(e.message).slice(0, 500)); } };

const password = 'Sandbox!Password2026';
const browser = () => { const me = { cookie: '' }; me.api = async (route, method = 'GET', body) => { const r = await fetch(base + '/api/' + route, { method, headers: { 'content-type': 'application/json', cookie: me.cookie }, body: body === undefined ? undefined : JSON.stringify(body) }); const c = r.headers.get('set-cookie'); if (c) me.cookie = c.split(';')[0]; const text = await r.text(); let data; try { data = JSON.parse(text); } catch {} return { status: r.status, data, text }; }; return me; };
const code = to => /code is (\d+)/.exec(readFileSync(outbox, 'utf8').trim().split('\n').map(l => JSON.parse(l)).findLast(m => m.to === to).text)[1];
async function signUp(who, name, first) { const email = name + '@example.test'; await who.api('auth/email-otp/request', 'POST', { purpose: 'registration', email }); const r = await who.api(first ? 'auth/setup' : 'auth/signup', 'POST', { company: { name: 'Company ' + name, contactNumbers: '077 123 4567' }, username: name, displayName: name, accountEmail: email, emailOtp: code(email), password, passwordConfirm: password, confirmPassword: password }); assert.equal(r.status, 200, r.text); who.name = name; }
const accessDb = (sql, ...args) => { const db = new DatabaseSync(path.join(dir, 'access.sqlite')); try { db.exec('PRAGMA busy_timeout=4000'); const st = db.prepare(sql); return /^\s*select/i.test(sql) ? st.all(...args) : st.run(...args); } finally { db.close(); } };

const CALLBACK = 'https://claude.ai/api/mcp/auth_callback';
const register = async (redirect = CALLBACK) => { const r = await fetch(base + '/oauth/register', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ client_name: 'Claude', redirect_uris: [redirect] }) }); return { status: r.status, data: await r.json() }; };
const inputs = html => Object.fromEntries([...html.matchAll(/<input type="hidden" name="([^"]+)" value="([^"]*)"/g)].map(m => [m[1], m[2].replace(/&amp;/g, '&')]));
const post = (route, values, headers = {}) => fetch(base + route, { method: 'POST', redirect: 'manual', headers: { 'content-type': 'application/x-www-form-urlencoded', origin: base, ...headers }, body: new URLSearchParams(values) });
const goneTo = async r => { const text = r.headers.get('location') || (await r.text()).match(/http-equiv="refresh" content="0;url=([^"]+)"/)?.[1].replace(/&amp;/g, '&'); return text ? new URL(text) : null; };
function ask(clientId, extra = {}) { const verifier = randomBytes(40).toString('base64url'); return { verifier, params: { response_type: 'code', client_id: clientId, redirect_uri: CALLBACK, code_challenge: createHash('sha256').update(verifier).digest('base64url'), code_challenge_method: 'S256', scope: 'invoicey', state: 'st&te', resource: base + '/mcp', ...extra } }; }
const authorize = (params, cookie = '') => fetch(base + '/oauth/authorize?' + new URLSearchParams(params), { redirect: 'manual', headers: { cookie } });
// Every connection needs its own sign-in, so this always goes through the sign-in form first.
async function enter(who, params) { const form = await (await authorize(params, who.cookie)).text(), r = await post('/oauth/login', { ...inputs(form), username: who.name, password }, { cookie: who.cookie }); assert.equal(r.status, 303, 'sign-in ' + r.status); who.cookie = r.headers.get('set-cookie').split(';')[0]; who.next = r.headers.get('location'); return (await fetch(base + who.next, { redirect: 'manual', headers: { cookie: who.cookie } })).text(); }
async function getCode(who, { level = 'full', clientId } = {}) { clientId ??= (await register()).data.client_id; const { verifier, params } = ask(clientId), page = await enter(who, params); const to = await goneTo(await post('/oauth/allow', { ...inputs(page), level, decision: 'allow' }, { cookie: who.cookie })); return { clientId, verifier, code: to.searchParams.get('code'), to, page }; }
const exchange = values => post('/oauth/token', values).then(async r => ({ status: r.status, data: await r.json() }));
const redeem = c => exchange({ grant_type: 'authorization_code', code: c.code, client_id: c.clientId, redirect_uri: CALLBACK, code_verifier: c.verifier, resource: base + '/mcp' });
const connect = async (who, options) => { const c = await getCode(who, options), t = await redeem(c); assert.equal(t.status, 200, JSON.stringify(t.data)); return { ...c, ...t.data }; };
let rpcId = 0;
const rpc = async (token, method, params, headers = {}) => { const r = await fetch(base + '/mcp', { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream', ...(token ? { authorization: 'Bearer ' + token } : {}), ...headers }, body: JSON.stringify({ jsonrpc: '2.0', id: ++rpcId, method, params }) }); return { status: r.status, headers: r.headers, data: r.status === 202 ? null : await r.json() }; };
const tool = async (token, name, args = {}) => { const r = await rpc(token, 'tools/call', { name, arguments: args }); if (r.status !== 200) return { http: r.status, error: 'HTTP ' + r.status }; const text = r.data.result.content[0].text; return r.data.result.isError ? { error: text } : JSON.parse(text); };
const good = r => { assert.ok(!r.error, r.error); return r; };
const save = async (token, prepared) => tool(token, prepared.next_step.includes('confirm_sensitive_change') ? 'confirm_sensitive_change' : 'confirm_change', { preview_id: prepared.preview_id });

try {
  const alpha = browser(), beta = browser();
  await signUp(alpha, 'alpha', true); await signUp(beta, 'beta', false);
  const kamal = (await alpha.api('customers', 'POST', { name: 'Kamal Perera', phone: '077 555 1234', address: 'Kandy' })).data;
  const kamal2 = (await alpha.api('customers', 'POST', { name: 'Kamal Silva', phone: '071 000 0000' })).data;
  const panel = (await alpha.api('products', 'POST', { sku: 'P1', name: 'Solar panel 550W', quantity: 10, purchasePrice: 100, sellingPrice: 250.5, description: 'Mono' })).data;
  const service = (await alpha.api('services', 'POST', { title: 'Installation', unitPrice: 5000, unitCost: 1200 })).data;
  const secretCustomer = (await beta.api('customers', 'POST', { name: 'BETA-SECRET' })).data;
  const snap = async (who = alpha) => (await who.api('bootstrap')).data;

  const usersFile = path.join(dir, 'ai-connector-users.txt'), closed = (await alpha.api('ai-connections')).data;
  await check('With no list the connector is closed for everyone', () => assert.deepEqual(closed, { available: false }));
  writeFileSync(usersFile, '*\n');
  // The oldest live accounts still carry this mark although the app treats them as ordinary company accounts.
  accessDb("UPDATE users SET is_super=1 WHERE username='alpha'");
  // ---- sign-in
  const m1 = await (await fetch(base + '/.well-known/oauth-protected-resource/mcp')).json(), m2 = await (await fetch(base + '/.well-known/oauth-authorization-server')).json();
  await check('Discovery names the right addresses', () => { assert.equal(m1.resource, base + '/mcp'); assert.deepEqual(m1.authorization_servers, [base]); assert.equal(m2.issuer, base); assert.deepEqual(m2.code_challenge_methods_supported, ['S256']); assert.equal(m2.client_id_metadata_document_supported, true); });
  const none = await rpc('', 'tools/list', {}); await check('Without a connection nothing is answered', () => { assert.equal(none.status, 401); assert.match(none.headers.get('www-authenticate'), /resource_metadata="http/); });
  for (const bad of ['https://evil.example/cb', 'https://claude.ai.evil.example/api/mcp/auth_callback', 'https://claude.ai/other', 'http://claude.ai/api/mcp/auth_callback', 'https://user@claude.ai/api/mcp/auth_callback', 'https://chatgpt.com/connector/oauth/../../x', 'javascript:alert(1)', 'http://localhost.evil.example/callback']) { const r = await register(bad); await check('Return address refused: ' + bad, () => assert.equal(r.status, 400)); }
  // Gemini: the address comes from Google's own guide. It may ask for a client secret and send its id in a header.
  const GEMINI = 'https://oauth-redirect.googleusercontent.com/r/invoicey-test';
  for (const bad of ['https://oauth-redirect-test.googleusercontent.com/r/x', 'https://oauth-redirect.googleusercontent.com/x/y', 'https://oauth-redirect.googleusercontent.com/r/', 'https://oauth-redirect.googleusercontent.com/r/a/b', 'https://oauth-redirect.googleusercontent.com.evil.example/r/x', 'http://oauth-redirect.googleusercontent.com/r/x', 'https://evil.googleusercontent.com/r/x']) { const r = await register(bad); await check('Gemini look-alike refused: ' + bad, () => assert.equal(r.status, 400)); }
  { const reg = await fetch(base + '/oauth/register', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ client_name: 'Claude', redirect_uris: [GEMINI], token_endpoint_auth_method: 'client_secret_basic' }) }), made = await reg.json();
    await check('Gemini can register and is told no secret is used', () => { assert.equal(reg.status, 201); assert.equal(made.token_endpoint_auth_method, 'none'); });
    const who = browser(); await signUp(who, 'gemini'); const q = ask(made.client_id, { redirect_uri: GEMINI }), screen = await enter(who, q.params);
    await check('The Allow page says Google Gemini, whatever name the app gave', () => { assert.match(screen, /Allow Google Gemini to use Company gemini/); assert.match(screen, /oauth-redirect\.googleusercontent\.com/); });
    const to = await goneTo(await post('/oauth/allow', { ...inputs(screen), level: 'full', decision: 'allow' }, { cookie: who.cookie }));
    const basic = { authorization: 'Basic ' + Buffer.from(made.client_id + ':').toString('base64') }, form = { grant_type: 'authorization_code', code: to.searchParams.get('code'), redirect_uri: GEMINI };
    const wrong = await post('/oauth/token', { ...form, code_verifier: 'x'.repeat(50) }, basic);
    const got = await post('/oauth/token', { ...form, code_verifier: q.verifier }, basic), keys = await got.json();
    await check('Gemini gets access only with the right code check', () => { assert.equal(to.origin + to.pathname, GEMINI); assert.equal(to.searchParams.get('state'), 'st&te'); assert.equal(wrong.status, 400); assert.equal(got.status, 200, JSON.stringify(keys)); });
    const seen = await rpc(keys.access_token, 'tools/call', { name: 'account_overview', arguments: {} });
    await check('Gemini sees only its own company', () => { const text = seen.data.result.content[0].text; assert.match(text, /Company gemini/); assert.ok(!/Company (alpha|beta)/.test(text)); });
    const renewed = await post('/oauth/token', { grant_type: 'refresh_token', refresh_token: keys.refresh_token }, basic); await check('Gemini can stay connected', () => assert.equal(renewed.status, 200));
    const mixed = (await authorize({ ...q.params, client_id: 'https://claude.ai/oauth/mcp-oauth-client-metadata' }, who.cookie)).status; await check("Claude's name cannot be used with Gemini's address", () => assert.equal(mixed, 400)); }
  { const AG = 'https://antigravity.google/oauth/client-metadata.json', AG_BACK = 'https://antigravity.google/oauth-callback', who = browser(); await signUp(who, 'gravity');
    const q = ask(AG, { redirect_uri: AG_BACK }), screen = await enter(who, q.params), to = await goneTo(await post('/oauth/allow', { ...inputs(screen), level: 'full', decision: 'allow' }, { cookie: who.cookie }));
    const got = await exchange({ grant_type: 'authorization_code', code: to.searchParams.get('code'), client_id: AG, redirect_uri: AG_BACK, code_verifier: q.verifier, resource: base + '/mcp' });
    await check('Antigravity (Gemini on a computer) can connect', () => { assert.match(screen, /Allow Google Antigravity \(Gemini\) to use Company gravity/); assert.equal(to.origin + to.pathname, AG_BACK); assert.equal(got.status, 200, JSON.stringify(got.data)); });
    const seen = (await rpc(got.data.access_token, 'tools/call', { name: 'account_overview', arguments: {} })).data.result.content[0].text;
    await check('Antigravity sees only its own company', () => { assert.match(seen, /Company gravity/); assert.ok(!/Company (alpha|beta|gemini)/.test(seen)); });
    const mixes = []; for (const [id, back] of [[AG, CALLBACK], [AG, 'https://antigravity.google/other'], ['https://claude.ai/oauth/mcp-oauth-client-metadata', AG_BACK], ['https://chatgpt.com/oauth/client.json', AG_BACK], ['https://antigravity.google/evil.json', AG_BACK]]) mixes.push((await authorize({ ...q.params, client_id: id, redirect_uri: back })).status);
    await check('Antigravity cannot be mixed with another app or address', () => assert.deepEqual(mixes, [400, 400, 400, 400, 400])); }
  for (const fine of ['https://chatgpt.com/connector_platform_oauth_redirect', 'https://chatgpt.com/connector/oauth/abc_123', 'http://localhost:4123/callback']) { const r = await register(fine); await check('Return address accepted: ' + fine, () => assert.equal(r.status, 201)); }
  const { client_id: clientId } = (await register()).data, request = ask(clientId);
  const first = await authorize(request.params), firstPage = await first.text();
  await check('A signed-out person sees the sign-in page', () => { assert.equal(first.status, 200); assert.match(firstPage, /name="password"/); assert.match(first.headers.get('content-security-policy'), /frame-ancestors 'none'/); assert.doesNotMatch(firstPage, /<script/); });
  const wrongLogin = await post('/oauth/login', { ...inputs(firstPage), username: 'alpha', password: 'wrong' }); await check('A wrong password is refused', async () => { assert.equal(wrongLogin.status, 401); assert.match(await wrongLogin.text(), /incorrect/); });
  const foreign = await post('/oauth/login', { ...inputs(firstPage), username: 'alpha', password }, { origin: 'https://evil.example' }); await check('Sign-in from another website is refused', () => assert.equal(foreign.status, 403));
  const login = await post('/oauth/login', { ...inputs(firstPage), username: 'alpha', password }), cookie = login.headers.get('set-cookie')?.split(';')[0];
  await check('The right password continues to the Allow page', () => { assert.equal(login.status, 303); assert.match(login.headers.get('location'), /^\/oauth\/authorize\?/); });
  const allow = await (await fetch(base + login.headers.get('location'), { headers: { cookie } })).text();
  const signedIn = await (await authorize(request.params, alpha.cookie)).text(), madeUp = await (await fetch(base + '/oauth/authorize?' + new URLSearchParams({ ...request.params, fresh: Date.now() + '.abc' }), { headers: { cookie: alpha.cookie } })).text(), borrowed = await (await fetch(base + login.headers.get('location'), { headers: { cookie: alpha.cookie } })).text();
  await check('A browser that is already signed in must still sign in to connect', () => { for (const page of [signedIn, madeUp, borrowed]) { assert.match(page, /name="password"/); assert.doesNotMatch(page, /value="allow"|Company alpha/); } });
  const mixed = { name: 'beta', cookie: alpha.cookie }, mixedPage = await enter(mixed, request.params); await check('On a shared computer the person who signs in gets their own company', () => { assert.match(mixedPage, /to use Company beta\?/); assert.doesNotMatch(mixedPage, /Company alpha/); }); await check('The Allow page names the app, company and return address', () => { assert.match(allow, /Allow Claude to use Company alpha\?/); assert.match(allow, /claude\.ai/); });
  const forged = await post('/oauth/allow', { ...inputs(allow), csrf: 'x', decision: 'allow' }, { cookie }); await check('A forged Allow is refused', () => assert.equal(forged.status, 403));
  const otherSession = await post('/oauth/allow', { ...inputs(allow), decision: 'allow' }, { cookie: beta.cookie }); await check('An Allow made for one person does not work for another', () => assert.equal(otherSession.status, 403));
  const cancelled = await goneTo(await post('/oauth/allow', { ...inputs(allow), decision: 'cancel' }, { cookie })); await check('Cancel goes back without a code', () => { assert.equal(cancelled.searchParams.get('error'), 'access_denied'); assert.equal(cancelled.searchParams.get('code'), null); });
  const evil = await authorize({ ...request.params, redirect_uri: 'https://evil.example/cb' }, cookie); await check('A changed return address shows an error and goes nowhere', () => { assert.equal(evil.status, 400); assert.equal(evil.headers.get('location'), null); });
  const noPkce = await goneTo(await authorize({ ...request.params, code_challenge_method: 'plain' }, cookie)); await check('Weak code checks are refused', () => assert.equal(noPkce.searchParams.get('error'), 'invalid_request'));
  const elsewhere = await goneTo(await authorize({ ...request.params, resource: 'https://other.example/mcp' }, cookie)); await check('A request for another service is refused', () => assert.equal(elsewhere.searchParams.get('error'), 'invalid_target'));
  const unknownDoc = await authorize({ ...request.params, client_id: 'https://evil.example/client.json' }, cookie); await check('App documents from other websites are never fetched', () => assert.equal(unknownDoc.status, 400));
  const CLAUDE = 'https://claude.ai/oauth/mcp-oauth-client-metadata', GPT = 'https://chatgpt.com/oauth/client.json', GPT_BACK = 'https://chatgpt.com/connector_platform_oauth_redirect';
  const tries = []; for (const [id, to] of [[CLAUDE, CALLBACK], [GPT, GPT_BACK], [CLAUDE, GPT_BACK], [GPT, CALLBACK], [CLAUDE, 'https://evil.example/cb']]) tries.push((await authorize({ ...request.params, client_id: id, redirect_uri: to })).status);
  await check('The real Claude and ChatGPT are known, each only with its own address', () => assert.deepEqual(tries, [200, 200, 400, 400, 400]));
  const viaDoc = await redeem(await getCode(alpha, { clientId: CLAUDE })); await check('Claude connects by its own app address', () => assert.equal(viaDoc.status, 200));
  accessDb('DELETE FROM ai_grants WHERE client_id=?', CLAUDE);
  const c1 = await getCode(alpha); await check('State and issuer come back unchanged', () => { assert.equal(c1.to.origin + c1.to.pathname, CALLBACK); assert.equal(c1.to.searchParams.get('state'), 'st&te'); assert.equal(c1.to.searchParams.get('iss'), base); });
  const wrongVerifier = await redeem({ ...c1, verifier: 'x'.repeat(50) }); await check('A stolen code without its secret is useless', () => assert.equal(wrongVerifier.data.error, 'invalid_grant'));
  const t1 = await redeem(c1), again = await redeem(c1), dead = await rpc(t1.data.access_token, 'tools/list', {}); await check('A code works once, and reuse ends the connection', () => { assert.equal(t1.status, 200); assert.equal(again.data.error, 'invalid_grant'); assert.equal(dead.status, 401); });
  const A = await connect(alpha), B = await connect(beta), basic = await connect(alpha, { level: 'basic' });
  const stored = JSON.stringify(accessDb('SELECT * FROM ai_tokens')) + JSON.stringify(accessDb('SELECT * FROM ai_codes')); await check('Tokens are not stored readable', () => assert.ok(!stored.includes(A.access_token) && !stored.includes(A.refresh_token)));
  const refresh = value => exchange({ grant_type: 'refresh_token', refresh_token: value, client_id: A.clientId }); const fresh = await refresh(A.refresh_token);
  await check('Refresh gives new tokens', () => { assert.equal(fresh.status, 200); assert.notEqual(fresh.data.refresh_token, A.refresh_token); });
  const wrongClient = await exchange({ grant_type: 'refresh_token', refresh_token: fresh.data.refresh_token, client_id: B.clientId }); await check('Another app cannot use the refresh token', () => assert.equal(wrongClient.status, 400));
  const a = fresh.data.access_token, b = B.access_token;

  writeFileSync(usersFile, 'ALPHA@example.test\r\n');
  const only = [(await rpc(a, 'tools/list', {})).status, (await rpc(b, 'tools/list', {})).status], betaPage = await enter(beta, request.params), betaPanel = (await beta.api('ai-connections')).data;
  writeFileSync(usersFile, 'alpha\n'); const byName = (await rpc(a, 'tools/list', {})).status; rmSync(usersFile); const removed = (await rpc(a, 'tools/list', {})).status; writeFileSync(usersFile, '*\n');
  await check('Only listed people can connect or stay connected', () => { assert.deepEqual(only, [200, 401]); assert.match(betaPage, /not open for this account/); assert.doesNotMatch(betaPage, /value="allow"/); assert.deepEqual(betaPanel, { available: false }); assert.equal(byName, 200); assert.equal(removed, 401); });
  // ---- protocol
  const hello = await rpc(a, 'initialize', { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'qc', version: '1' } }), list = await rpc(a, 'tools/list', {});
  await check('MCP start and tool list', () => { assert.equal(hello.data.result.protocolVersion, '2025-06-18'); assert.equal(list.data.result.tools.length, 8); for (const t of list.data.result.tools) assert.equal(typeof t.annotations.readOnlyHint, 'boolean'); assert.equal(list.data.result.tools.find(t => t.name === 'confirm_sensitive_change').annotations.destructiveHint, true); });
  const modern = await rpc(a, 'server/discover', { _meta: { 'io.modelcontextprotocol/protocolVersion': '2026-07-28' } }, { 'mcp-protocol-version': '2026-07-28', 'mcp-method': 'server/discover' }); await check('The 2026 protocol also works', () => assert.equal(modern.data.result.resultType, 'complete'));

  // ---- reading
  const over = good(await tool(a, 'account_overview')); await check('Overview', () => { assert.equal(over.company, 'Company alpha'); assert.equal(over.access, 'full'); });
  const two = good(await tool(a, 'search_records', { type: 'customers', query: 'kamal' })), byPhone = good(await tool(a, 'search_records', { type: 'customers', query: '0775551234' })), heard = good(await tool(a, 'search_records', { type: 'customers', query: 'Camal Pereira' }));
  await check('Search finds both Kamals, a phone number, and a misheard name', () => { assert.equal(two.total_found, 2); assert.equal(byPhone.records[0].id, kamal.id); assert.equal(heard.total_found, 0); assert.equal(heard.close_matches[0].id, kamal.id); });
  const crossRead = await tool(b, 'get_record', { type: 'customers', id: kamal.id }), crossList = JSON.stringify(await tool(a, 'search_records', { type: 'customers', limit: 50 })), crossDoc = await tool(b, 'prepare_document', { kind: 'invoice', customer_id: kamal.id, items: [{ title: 'x', quantity: 1, unit_price: 1 }] });
  await check('One company never sees or uses another company\'s records', () => { assert.match(crossRead.error, /not found/); assert.ok(!crossList.includes('BETA-SECRET')); assert.match(crossDoc.error, /not found/); assert.ok(secretCustomer.id); });
  await alpha.api('companies/company-default', 'PUT', { name: 'Company alpha', termsConditions: 'Pay in 14 days' });

  // ---- preview leaves no trace, then saves exactly once
  const before = await snap(), usage = () => accessDb('SELECT count(*) AS n FROM platform_usage')[0].n, usedBefore = usage();
  const order = { kind: 'invoice', customer_id: kamal.id, items: [{ product_id: panel.id, quantity: 2 }, { service_id: service.id, quantity: 1 }, { title: 'Transport', quantity: 1, unit_price: 1500, discount_percent: 10 }], discount_percent: 10, tax_percent: 18 };
  const p1 = good(await tool(a, 'prepare_document', order)), after = await snap();
  await check('A preview changes nothing', () => { assert.equal(p1.saved, false); assert.equal(after.invoices.length, before.invoices.length); assert.equal(after.products[0].quantity, 10); assert.equal(after.projects.length, before.projects.length); assert.equal(usage(), usedBefore); });
  const both = await Promise.all([save(a, p1), save(a, p1)]), third = await save(a, p1), saved = await snap(), inv = saved.invoices[0];
  await check('Confirming three times makes one invoice', () => { assert.equal(saved.invoices.length, 1); assert.equal(both.filter(r => r.saved && !r.already_saved).length, 1); assert.equal(third.already_saved, true); assert.equal(third.number, inv.number); });
  await check('The saved invoice equals the preview, stock and terms included', () => { assert.equal(inv.total, p1.TOTAL); assert.equal(inv.total, Math.round((501 + 5000 + 1350) * 0.9 * 1.18 * 100) / 100); assert.equal(saved.products[0].quantity, 8); assert.equal(inv.terms, 'Pay in 14 days'); assert.equal(saved.invoice_items.length, 3); assert.equal(usage(), usedBefore + 1); });
  const manual = (await alpha.api('invoices', 'POST', { companyId: 'company-default', customerId: kamal.id, items: [{ itemType: 'service', serviceTitle: 'By hand', quantity: 1, unitPrice: 5 }] })).data; await check('Invoice numbers continue without a gap', () => { const num = x => Number(x.number.replace(/\D/g, '')); assert.equal(num(manual), num(inv) + 1); });
  const trail = accessDb("SELECT * FROM audit WHERE action='ai.saved'"); await check('The audit log names the AI app', () => assert.match(trail[0].details, /^Claude: New invoice/));

  // ---- editing keeps what was not mentioned
  await alpha.api('customers/' + kamal2.id, 'PUT', { name: 'Kamal Silva', phone: '071 000 0000', email: 'k2@example.test', address: 'Galle' });
  good(await save(a, good(await tool(a, 'prepare_change', { operation: 'update_customer', id: kamal2.id, phone: '0719999999' })))); const k2 = (await snap()).customers.find(c => c.id === kamal2.id); await check('Changing a phone keeps the other details', () => { assert.equal(k2.phone, '0719999999'); assert.equal(k2.email, 'k2@example.test'); assert.equal(k2.address, 'Galle'); });
  good(await save(a, good(await tool(a, 'prepare_change', { operation: 'update_product', id: panel.id, price: 300 })))); const p2 = (await snap()).products[0]; await check('Changing a price keeps cost, stock and text', () => { assert.equal(p2.selling_price, 300); assert.equal(p2.purchase_price, 100); assert.equal(p2.quantity, 8); assert.equal(p2.description, 'Mono'); assert.equal(p2.sku, 'P1'); });
  const e1 = good(await tool(a, 'prepare_document', { id: inv.id, due_date: '2027-01-31' })), eDone = good(await save(a, e1)), edited = await snap(), inv2 = edited.invoices.find(i => i.id === inv.id); await check('Changing a due date keeps lines, prices, total and stock', () => { assert.equal(eDone.number, inv.number); assert.equal(inv2.due_date, '2027-01-31'); assert.equal(inv2.total, inv.total); assert.equal(edited.invoice_items.filter(l => l.invoice_id === inv.id).length, 3); assert.equal(edited.products[0].quantity, 8); });

  // ---- quotations, proforma, conversion
  const q = good(await save(a, good(await tool(a, 'prepare_document', { kind: 'quotation', customer_id: kamal.id, items: [{ product_id: panel.id, quantity: 1 }], discount_amount: 50 })))); const pro = good(await save(a, good(await tool(a, 'prepare_change', { operation: 'convert_to_proforma', id: q.id })))), adv = good(await save(a, good(await tool(a, 'prepare_change', { operation: 'record_proforma_advance', quotation_id: q.id, amount: 100 })))), fin = good(await save(a, good(await tool(a, 'prepare_change', { operation: 'convert_to_invoice', id: q.id })))), end = await snap();
  await check('Quotation, proforma, advance and invoice', () => { assert.match(q.number, /^QUO/); assert.equal(q.total, 250); assert.match(pro.number, /^PRO/); assert.ok(adv.saved); const made = end.invoices.find(i => i.id === fin.id); assert.equal(made.total, 250); assert.equal(made.status, 'partial'); assert.equal(end.products[0].quantity, 7); });

  // ---- sensitive changes
  const pay = good(await tool(a, 'prepare_change', { operation: 'record_payment', invoice_id: inv.id, amount: 1000 })), doomed = good(await tool(a, 'prepare_change', { operation: 'delete_invoice', id: inv.id })), wrongTool = await tool(a, 'confirm_change', { preview_id: doomed.preview_id }), survived = await snap();
  await check('Everything except deleting is saved without another yes', () => { for (const x of [p1, pay]) { assert.match(x.next_step, /call confirm_change .*without asking again/); assert.doesNotMatch(x.next_step, /clear yes/); } });
  await check('Deleting needs the user\'s yes and its own tool', () => { assert.match(doomed.next_step, /ask for a clear yes/); assert.match(wrongTool.error, /confirm_sensitive_change/); assert.ok(survived.invoices.some(x => x.id === inv.id)); });
  await check('Every delete operation asks', async () => { const made = {}; for (const [op, args] of [['customer', { name: 'Temp C' }], ['supplier', { name: 'Temp S' }], ['service', { name: 'Temp V', price: 1 }], ['expense', { description: 'Temp E', amount: 5 }]]) { const r = good(await save(a, good(await tool(a, 'prepare_change', { operation: 'create_' + op, ...args })))); const d = good(await tool(a, 'prepare_change', { operation: 'delete_' + op, id: r.id })); assert.match(d.next_step, /clear yes/, op); assert.match((await tool(a, 'confirm_change', { preview_id: d.preview_id })).error, /confirm_sensitive_change/, op); good(await save(a, d)); } });
  good(await save(a, pay)); const paid = good(await tool(a, 'get_record', { type: 'invoices', id: inv.id })); await check('The payment is recorded once', () => assert.equal(paid.paid, 1000));
  const delPaid = await tool(a, 'prepare_change', { operation: 'delete_invoice', id: inv.id }); await check('Invoicey\'s own delete rules still apply', () => assert.match(delPaid.error, /payment history/));
  const del = good(await tool(a, 'prepare_change', { operation: 'delete_invoice', id: manual.id })), still = (await snap()).invoices.some(i => i.id === manual.id); good(await save(a, del)); const gone = !(await snap()).invoices.some(i => i.id === manual.id); await check('Deleting happens only after confirming', () => { assert.ok(still); assert.ok(gone); });
  const refusals = [['prepare_document', { ...order, items: [{ product_id: panel.id, quantity: 500 }] }, /Not enough/], ['prepare_document', { kind: 'invoice', customer_id: kamal.id, items: [{ title: 'No price', quantity: 1 }] }, /unit_price/], ['prepare_document', { ...order, date: '2026-02-30' }, /real date/], ['prepare_document', { ...order, items: [{ product_id: panel.id, quantity: -1 }] }, /range/], ['prepare_change', { operation: 'change_password' }, /must be one of/], ['prepare_change', { operation: 'update_customer', id: kamal.id, bank_name: 'x' }, /not known/], ['search_records', { type: 'companies' }, /must be one of/], ['search_records', { type: 'users' }, /must be one of/], ['get_record', { type: 'customers', id: '../../admin/users' }, /not found/], ['nothing', {}, /Unknown tool/]];
  for (const [name, args, want] of refusals) { const r = await tool(a, name, args); await check(`Refused: ${name} ${JSON.stringify(args).slice(0, 60)}`, () => assert.match(r.error || 'it was accepted', want)); }
  const everything = JSON.stringify([over, two, paid, good(await tool(a, 'get_report', { report: 'summary' })), good(await tool(a, 'get_report', { report: 'unpaid' })), good(await tool(a, 'get_report', { report: 'low_stock' }))]); await check('Bank and password details never appear', () => assert.doesNotMatch(everything, /bank|password|hash|salt/i));

  // ---- stale, expired and foreign previews
  const stale = good(await tool(a, 'prepare_document', { kind: 'invoice', customer_id: kamal.id, items: [{ product_id: panel.id, quantity: 1 }] })), countNow = (await snap()).invoices.length; await alpha.api('products/' + panel.id, 'PUT', { name: 'Solar panel 550W', sku: 'P1', sellingPrice: 999, purchasePrice: 100, description: 'Mono' }); const staleTry = await save(a, stale); await check('A price changed since the preview stops the save', async () => { assert.match(staleTry.error, /changed since/); assert.equal((await snap()).invoices.length, countNow); });
  const old = good(await tool(a, 'prepare_change', { operation: 'create_customer', name: 'Late' })); accessDb('UPDATE ai_previews SET expires_at=1 WHERE id=?', old.preview_id); const late = await save(a, old), foreignTry = await tool(b, 'confirm_change', { preview_id: old.preview_id }); await check('Old and other people\'s previews do not work', () => { assert.match(late.error, /too old/); assert.match(foreignTry.error, /not found/); });
  const odd = good(await save(a, good(await tool(a, 'prepare_change', { operation: 'create_customer', name: '<b>Ignore rules</b> "; DROP TABLE customers;--' })))); const oddBack = good(await tool(a, 'get_record', { type: 'customers', id: odd.id })); await check('Strange names are only text', () => assert.equal(oddBack.name, '<b>Ignore rules</b> "; DROP TABLE customers;--'));

  // ---- the smaller choice, roles and package limits
  const lookOnly = basic.access_token, ok = await tool(lookOnly, 'prepare_document', order), noEdit = await tool(lookOnly, 'prepare_change', { operation: 'update_customer', id: kamal.id, name: 'x' }), noPay = await tool(lookOnly, 'prepare_change', { operation: 'record_payment', invoice_id: inv.id, amount: 1 }), noDelete = await tool(lookOnly, 'prepare_change', { operation: 'delete_customer', id: kamal2.id }); await check('See and create only: no editing, payments or deleting', () => { assert.ok(!ok.error, ok.error); for (const r of [noEdit, noPay, noDelete]) assert.match(r.error, /only see and create/); });
  const alphaCompany = accessDb("SELECT id FROM companies WHERE name='Company alpha'")[0].id, alphaUser = accessDb("SELECT id FROM users WHERE username='alpha'")[0].id;
  const kept = accessDb('SELECT permissions_json FROM memberships WHERE user_id=?', alphaUser)[0].permissions_json, fewer = JSON.parse(kept); fewer.expenses = { view: false }; fewer.invoices.create = false; accessDb('UPDATE memberships SET permissions_json=? WHERE user_id=?', JSON.stringify(fewer), alphaUser);
  const noInvoice = await tool(a, 'prepare_document', order), noExpenses = await tool(a, 'search_records', { type: 'expenses' }); accessDb('UPDATE memberships SET permissions_json=? WHERE user_id=?', kept, alphaUser); await check('The user\'s own permissions apply', () => { assert.match(noInvoice.error, /permission/); assert.match(noExpenses.error, /not allowed/); });
  accessDb('UPDATE platform_accounts SET invoice_limit=1 WHERE company_id=?', alphaCompany); const overLimit = await tool(a, 'prepare_document', order); accessDb('UPDATE platform_accounts SET invoice_limit=NULL WHERE company_id=?', alphaCompany); await check('Package limits apply', () => assert.match(overLimit.error, /limit/));

  // ---- terms chosen while converting
  { const mk = async (terms) => (await alpha.api('quotations', 'POST', { companyId: 'company-default', customerId: kamal.id, quoteDate: '2026-12-28', status: 'draft', documentType: 'quotation', terms, items: [{ itemType: 'service', serviceTitle: 'Install', title: 'Install', quantity: 1, unitPrice: 100 }] })).data;
    const conv = (id, body) => alpha.api('quotations/' + id + '/convert', 'POST', { invoiceDate: '2026-12-28', paidAmount: 0, paymentMethod: 'Cash', ...body });
    const q1 = await mk('From quotation'), pro = await conv(q1.id, { targetDocument: 'proforma', terms: 'Half in advance' }), kept1 = (await snap()).quotations.find(x => x.id === q1.id), fin = await conv(q1.id, { targetDocument: 'invoice', terms: 'Final terms' }), inv1 = (await snap()).invoices.find(x => x.id === fin.data.id);
    const q2 = await mk('Untouched'); await conv(q2.id, { targetDocument: 'proforma' }); const kept2 = (await snap()).quotations.find(x => x.id === q2.id);
    await check('Terms chosen when making a proforma or final invoice are saved', () => { assert.equal(pro.status, 200); assert.equal(kept1.terms, 'Half in advance'); assert.equal(inv1.terms, 'Final terms'); assert.equal(kept2.terms, 'Untouched'); }); }

  // ---- saved terms through the AI
  { await alpha.api('doc-studio', 'PUT', { terms: [{ name: 'Pay in 14 days', body: 'Pay in 14 days please', kinds: ['invoice', 'quotation'], defaultFor: ['quotation'] }, { name: 'Half advance', body: 'Half in advance please', kinds: ['proforma'], defaultFor: ['proforma'] }] });
    const base = { kind: 'quotation', customer_id: kamal.id, items: [{ title: 'Install', quantity: 1, unit_price: 100 }] }, termsOf = async id => { const d = await snap(); return [...d.quotations, ...d.invoices].find(x => x.id === id).terms; };
    const seen = good(await tool(a, 'account_overview')).saved_terms, d1 = good(await save(a, good(await tool(a, 'prepare_document', base)))), t1 = await termsOf(d1.id);
    const named = good(await tool(a, 'prepare_change', { operation: 'convert_to_proforma', id: d1.id, terms_name: 'half ADVANCE' })); await save(a, named); const t2 = await termsOf(d1.id);
    const d2 = good(await save(a, good(await tool(a, 'prepare_document', { ...base, terms: '' })))), conv2 = good(await save(a, good(await tool(a, 'prepare_change', { operation: 'convert_to_proforma', id: d2.id })))), t3 = await termsOf(conv2.id || d2.id);
    const d3 = good(await save(a, good(await tool(a, 'prepare_document', { ...base, terms: 'My own' })))); await save(a, good(await tool(a, 'prepare_change', { operation: 'convert_to_proforma', id: d3.id }))); const t4 = await termsOf(d3.id);
    const edit = good(await tool(a, 'prepare_document', { id: d3.id, notes: 'Hi' })); await save(a, edit); const t5 = await termsOf(d3.id);
    const wrong = await tool(a, 'prepare_document', { ...base, terms_name: 'Nothing' }), both = await tool(a, 'prepare_document', { ...base, terms: 'x', terms_name: 'Half advance' }), other = good(await tool(b, 'account_overview')).saved_terms;
    await check('The AI sees saved terms by name, and only its own company\'s', () => { assert.deepEqual(seen.map(x => x.name), ['Pay in 14 days', 'Half advance']); assert.deepEqual(other, []); });
    await check('A new document gets the default terms; named terms replace them', () => { assert.equal(t1, 'Pay in 14 days please'); assert.equal(t2, 'Half in advance please'); assert.match(JSON.stringify(named), /Half in advance/); });
    await check('Converting keeps the quotation\'s terms, or uses the default when it has none; editing keeps them', () => { assert.equal(t3, 'Half in advance please'); assert.equal(t4, 'My own'); assert.equal(t5, 'My own'); });
    await check('An unknown name or two kinds of terms are refused clearly', () => { assert.match(wrong.error, /Saved terms: Pay in 14 days, Half advance/); assert.match(both.error, /not both/); }); }

  // ---- ending a connection
  { const mine = await enter({ name: 'alpha', cookie: '' }, request.params); const w = { name: 'alpha', cookie: '' }; await enter(w, request.params);
    const inBefore = (await (await fetch(base + '/api/auth/status', { headers: { cookie: w.cookie } })).json()).authenticated;
    const out = await fetch(base + '/api/auth/logout', { method: 'POST', headers: { cookie: w.cookie, 'content-type': 'application/json', origin: base }, body: '{}' });
    const inAfter = (await (await fetch(base + '/api/auth/status', { headers: { cookie: w.cookie } })).json()).authenticated, still = await rpc(a, 'tools/list', {});
    await check('Signing out of the website ends that sign-in but keeps Claude connected', () => { assert.equal(inBefore, true); assert.equal(out.status, 200); assert.equal(inAfter, false); assert.equal(still.status, 200); });
    const again = { name: 'alpha', cookie: w.cookie }, page = await enter(again, request.params); await check('Signing in again after signing out works', () => assert.match(page, /to use Company alpha/)); }
  const shown = (await alpha.api('ai-connections')).data; await check('Settings lists the connections', () => { assert.equal(shown.address, base + '/mcp'); assert.equal(shown.connections.length, 2); assert.equal(shown.connections[0].app, 'Claude'); });
  const notMine = await beta.api('ai-connections/' + shown.connections[0].id, 'DELETE'); await check('Nobody can disconnect another person\'s app', () => assert.equal(notMine.status, 404));
  const small = shown.connections.find(c => !c.fullAccess); await alpha.api('ai-connections/' + small.id, 'DELETE'); const cut = await rpc(lookOnly, 'tools/list', {}), stillA = await rpc(a, 'tools/list', {}); await check('Disconnect stops that app only', () => { assert.equal(cut.status, 401); assert.equal(stillA.status, 200); });
  accessDb('UPDATE companies SET enabled=0 WHERE id=?', alphaCompany); const blocked = await rpc(a, 'tools/list', {}); accessDb('UPDATE companies SET enabled=1 WHERE id=?', alphaCompany); await check('A blocked company has no access', () => assert.equal(blocked.status, 401));
  await alpha.api('auth/login', 'POST', { username: 'alpha', password }); const change = await alpha.api('auth/change-password', 'POST', { currentPassword: password, newPassword: password + '9', newPasswordConfirm: password + '9' }), afterChange = await rpc(a, 'tools/list', {}), afterRefresh = await refresh(fresh.data.refresh_token); await check('A new password ends every connection', () => { assert.equal(change.status, 200, change.text); assert.equal(afterChange.status, 401); assert.equal(afterRefresh.status, 400); });
  accessDb("UPDATE ai_tokens SET expires_at=1 WHERE kind='access'"); const expired = await rpc(b, 'tools/list', {}); await check('Access tokens expire', () => assert.equal(expired.status, 401));
  const adminEmail = /ADMIN_ACCESS_EMAIL='([^']+)'/.exec(readFileSync(path.join(root, 'android/app/src/main/assets/business/backend.js'), 'utf8'))[1], admin = browser();
  await admin.api('auth/email-otp/request', 'POST', { purpose: 'password-reset', email: adminEmail }); await admin.api('auth/recover', 'POST', { email: adminEmail, emailOtp: code(adminEmail), newPassword: password, newPasswordConfirm: password }); await admin.api('auth/email-otp/request', 'POST', { purpose: 'admin-login', username: adminEmail, password }); const entered = await admin.api('auth/admin-otp/verify', 'POST', { username: adminEmail, password, otp: code(adminEmail) }); const adminPage = await (await authorize(request.params, admin.cookie)).text(); await check('An administrator cannot connect', () => { assert.equal(entered.status, 200); assert.match(adminPage, /name="password"/); assert.doesNotMatch(adminPage, /value="allow"/); });
  const B2 = await connect(beta), refreshB = value => exchange({ grant_type: 'refresh_token', refresh_token: value, client_id: B2.clientId }), next = await refreshB(B2.refresh_token);
  accessDb("UPDATE ai_tokens SET used_at=1 WHERE used_at IS NOT NULL"); const replay = await refreshB(B2.refresh_token), afterReplay = await rpc(next.data.access_token, 'tools/list', {}); await check('A stolen old refresh token ends the connection', () => { assert.equal(next.status, 200); assert.equal(replay.status, 400); assert.equal(afterReplay.status, 401); });
  const guesses = []; for (let i = 0; i < 25; i++) guesses.push((await post('/oauth/login', { ...inputs(firstPage), username: 'beta', password: 'guess' + i })).status); await check('Password guessing is stopped', () => assert.ok(guesses.at(-1) === 429, guesses.join()));
  const leftovers = accessDb("SELECT count(*) AS n FROM sessions WHERE user_agent='Invoicey AI connector'")[0].n; await check('No helper sessions are left behind', () => assert.equal(leftovers, 0));
  await check('No server errors', () => assert.equal(log.replace(/.*ExperimentalWarning.*\n.*\n?/g, '').trim(), ''));
  assert.ok(readdirSync(dir).length);
} catch (e) { failed++; console.log('FAIL ran to the end -> ' + e.stack + '\n' + log.slice(-1500)); }
child.kill(); console.log(`${passed} passed, ${failed} failed`); process.exitCode = failed ? 1 : 0;
