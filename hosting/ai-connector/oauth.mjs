// Lets a person connect Claude or ChatGPT to their own Invoicey account (OAuth 2.1 with PKCE).
import { readFileSync } from 'node:fs';
import { createHash, createHmac, randomBytes, randomUUID, timingSafeEqual } from 'node:crypto';
import { allowPage, loginPage, messagePage, returnPage } from './pages.mjs';

const MINUTE = 60e3, DAY = 864e5;
const CODE_LIFE = 5 * MINUTE, ACCESS_LIFE = 60 * MINUTE, REFRESH_LIFE = 90 * DAY, REFRESH_GRACE = MINUTE;
const SCOPE = 'invoicey';
const PARAMS = ['response_type', 'client_id', 'redirect_uri', 'code_challenge', 'code_challenge_method', 'scope', 'state', 'resource'];
const CLIENT_DOCUMENT_HOSTS = new Set(['claude.ai', 'claude.com', 'chatgpt.com', 'antigravity.google']);

const sha = value => createHash('sha256').update(String(value)).digest('hex');
const secret = () => randomBytes(32).toString('base64url');
const same = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && timingSafeEqual(x, y); };
const problem = (error, description, status = 400) => Object.assign(new Error(description), { oauth: error, status });
const cleanName = value => String(value || '').replace(/[^\p{L}\p{M}\p{N} ._()-]/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 60);

// Only addresses that belong to Claude, ChatGPT, Gemini, or a program on the person's own computer.
// Gemini's address is from developers.google.com/connected-apps/mcp/oauth. Its test addresses are left out.
// Antigravity is Google's free Gemini app for computers. It names itself by one fixed address and returns to one fixed page.
const ANTIGRAVITY = 'antigravity.google';
const GEMINI_HOST = 'oauth-redirect.googleusercontent.com';
export function redirectAllowed(value) {
  let url; try { url = new URL(value); } catch { return false; }
  if (url.username || url.password || url.hash || url.search) return false;
  if (url.protocol === 'https:' && !url.port) {
    if (['claude.ai', 'claude.com'].includes(url.hostname)) return url.pathname === '/api/mcp/auth_callback';
    if (url.hostname === 'chatgpt.com') return url.pathname === '/connector_platform_oauth_redirect' || /^\/connector\/oauth\/[A-Za-z0-9_-]{1,200}$/.test(url.pathname);
    if (url.hostname === ANTIGRAVITY) return url.pathname === '/oauth-callback';
    if (url.hostname === GEMINI_HOST) return /^\/[ra]\/[A-Za-z0-9_-][A-Za-z0-9._-]{0,199}$/.test(url.pathname);
    return false;
  }
  return isLoopback(url) && /^\/[A-Za-z0-9/_-]{0,100}$/.test(url.pathname);
}
const isLoopback = url => url.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(url.hostname);
function redirectMatches(registered, asked) {
  if (registered === asked) return true;
  try { const a = new URL(registered), b = new URL(asked); return isLoopback(a) && isLoopback(b) && a.hostname === b.hostname && a.pathname === b.pathname; } catch { return false; }
}

export function createOAuth({ getAccess, dispatch, origin, usersFile }) {
  const resource = origin + '/mcp';
  const rates = new Map();
  let ready = false, key = '';
  const now = () => Date.now();

  // Who may use the connector: one username or email on each line, or * for everyone. No file means nobody.
  function permitted(userId) {
    let names; try { names = readFileSync(usersFile, 'utf8').split(/\r?\n/).map(line => line.trim().toLowerCase()).filter(Boolean); } catch { return false; }
    if (names.includes('*')) return true;
    const user = getAccess().scalar('SELECT username,email,email_verified FROM users WHERE id=?', userId);
    return !!user && (names.includes(user.username.toLowerCase()) || (!!user.email_verified && names.includes(user.email.toLowerCase())));
  }

  function store() {
    const access = getAccess();
    if (!ready) {
      access.db.exec(`CREATE TABLE IF NOT EXISTS ai_settings(key TEXT PRIMARY KEY,value TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS ai_clients(id TEXT PRIMARY KEY,name TEXT NOT NULL,redirects_json TEXT NOT NULL,created_at INTEGER NOT NULL);
      CREATE TABLE IF NOT EXISTS ai_grants(id TEXT PRIMARY KEY,user_id TEXT NOT NULL,company_id TEXT NOT NULL,client_id TEXT NOT NULL,app_name TEXT NOT NULL,full_access INTEGER NOT NULL,cred_mark TEXT NOT NULL,created_at INTEGER NOT NULL,last_used INTEGER NOT NULL,revoked_at INTEGER);
      CREATE TABLE IF NOT EXISTS ai_codes(code_hash TEXT PRIMARY KEY,grant_id TEXT NOT NULL,client_id TEXT NOT NULL,redirect_uri TEXT NOT NULL,challenge TEXT NOT NULL,expires_at INTEGER NOT NULL,used_at INTEGER);
      CREATE TABLE IF NOT EXISTS ai_tokens(token_hash TEXT PRIMARY KEY,grant_id TEXT NOT NULL,kind TEXT NOT NULL,expires_at INTEGER NOT NULL,used_at INTEGER);
      CREATE TABLE IF NOT EXISTS ai_previews(id TEXT PRIMARY KEY,grant_id TEXT NOT NULL,user_id TEXT NOT NULL,company_id TEXT NOT NULL,sensitive INTEGER NOT NULL,plan_json TEXT NOT NULL,mark TEXT NOT NULL,state TEXT NOT NULL,result_json TEXT NOT NULL DEFAULT '',expires_at INTEGER NOT NULL);
      CREATE INDEX IF NOT EXISTS idx_ai_grants_user ON ai_grants(user_id);CREATE INDEX IF NOT EXISTS idx_ai_tokens_grant ON ai_tokens(grant_id);`);
      access.run('INSERT OR IGNORE INTO ai_settings(key,value) VALUES(?,?)', 'form-key', secret());
      key = access.scalar('SELECT value FROM ai_settings WHERE key=?', 'form-key').value;
      ready = true;
    }
    return access;
  }
  let cleaned = 0;
  function cleanUp() {
    if (now() - cleaned < 60 * MINUTE) return; cleaned = now();
    const access = store(), at = now();
    access.run('DELETE FROM ai_codes WHERE expires_at<?', at - DAY);
    access.run('DELETE FROM ai_tokens WHERE expires_at<?', at - DAY);
    access.run('DELETE FROM ai_previews WHERE expires_at<?', at - DAY);
    access.run('DELETE FROM ai_grants WHERE revoked_at<? OR user_id NOT IN (SELECT id FROM users)', at - 30 * DAY);
    access.run('DELETE FROM ai_clients WHERE created_at<? AND id NOT IN (SELECT client_id FROM ai_grants)', at - 7 * DAY);
  }
  function limit(name, most, span) {
    const at = now(), entry = rates.get(name);
    if (rates.size > 5000) for (const [k, v] of rates) if (v.until < at) rates.delete(k);
    if (!entry || entry.until < at) { rates.set(name, { count: 1, until: at + span }); return true; }
    return ++entry.count <= most;
  }

  async function findClient(id) {
    if (/^https:\/\//.test(id)) {
      let url; try { url = new URL(id); } catch { throw problem('invalid_client', 'Unknown app.'); }
      if (!CLIENT_DOCUMENT_HOSTS.has(url.hostname) || url.port || url.username || url.search || url.hash || url.href !== id) throw problem('invalid_client', 'Only Claude, ChatGPT and Antigravity can connect this way.');
      // The document itself is not read: the hosting server is refused by those sites. It is not needed for safety,
      // because an app named by a Claude or ChatGPT address may only return to that same company's fixed address,
      // or to the person's own computer.
      if (url.hostname === ANTIGRAVITY) {
        if (url.pathname !== '/oauth/client-metadata.json') throw problem('invalid_client', 'Unknown app.');
        return { id, name: 'Google Antigravity', accepts: value => new URL(value).hostname === ANTIGRAVITY };
      }
      const chatgpt = url.hostname === 'chatgpt.com';
      return { id, name: chatgpt ? 'ChatGPT' : 'Claude', accepts: value => { const to = new URL(value); return isLoopback(to) || (chatgpt ? to.hostname === 'chatgpt.com' : ['claude.ai', 'claude.com'].includes(to.hostname)); } };
    }
    const row = store().scalar('SELECT * FROM ai_clients WHERE id=?', id);
    if (!row) throw problem('invalid_client', 'Unknown app. Remove the connection in your AI app and add it again.', 401);
    return { id: row.id, name: row.name, redirects: JSON.parse(row.redirects_json) };
  }
  // The name shown to the person follows the address they go back to, not what the app says about itself.
  function shownName(client, redirect) {
    const url = new URL(redirect);
    if (url.hostname === 'chatgpt.com') return 'ChatGPT';
    if (['claude.ai', 'claude.com'].includes(url.hostname)) return 'Claude';
    if (url.hostname === GEMINI_HOST) return 'Google Gemini';
    if (url.hostname === ANTIGRAVITY) return 'Google Antigravity (Gemini)';
    return (client.name || 'An app') + ' on this computer';
  }

  function register(body) {
    if (!limit('register', 600, 60 * MINUTE)) throw problem('temporarily_unavailable', 'Too many new connections. Try again later.', 429);
    const redirects = Array.isArray(body?.redirect_uris) ? [...new Set(body.redirect_uris.map(String))] : [];
    if (!redirects.length || redirects.length > 10 || !redirects.every(redirectAllowed)) throw problem('invalid_redirect_uri', 'Only Claude, ChatGPT, Gemini and apps on your own computer can connect.');
    // Gemini may ask for a client secret. It is told that none is used, as RFC 7591 allows; the code check (PKCE) protects it.
    const gemini = redirects.every(value => new URL(value).hostname === GEMINI_HOST);
    if (!gemini && body.token_endpoint_auth_method && body.token_endpoint_auth_method !== 'none') throw problem('invalid_client_metadata', 'Use token_endpoint_auth_method none.');
    const id = 'inv_' + randomBytes(18).toString('base64url'), at = now(), name = cleanName(body.client_name) || 'AI app';
    store().run('INSERT INTO ai_clients(id,name,redirects_json,created_at) VALUES(?,?,?,?)', id, name, JSON.stringify(redirects), at);
    return { client_id: id, client_id_issued_at: Math.floor(at / 1000), client_name: name, redirect_uris: redirects, grant_types: ['authorization_code', 'refresh_token'], response_types: ['code'], token_endpoint_auth_method: 'none', scope: SCOPE };
  }

  const sameResource = value => !value || value === resource || value === resource + '/' || value === origin || value === origin + '/';
  async function checkRequest(input) {
    const params = Object.fromEntries(PARAMS.map(name => [name, String(input.get(name) || '')]));
    if (Object.values(params).some(value => value.length > 2000)) throw problem('invalid_request', 'The connection request is too long.');
    const client = await findClient(params.client_id);
    // Until both the app and the address are known to be good, nothing is ever sent back to that address.
    if (!redirectAllowed(params.redirect_uri) || !(client.accepts ? client.accepts(params.redirect_uri) : client.redirects.some(item => redirectMatches(item, params.redirect_uri)))) throw problem('invalid_request', 'The return address of this app is not allowed.');
    let refused = '';
    if (params.response_type !== 'code') refused = 'unsupported_response_type';
    else if (params.code_challenge_method !== 'S256' || !/^[A-Za-z0-9_-]{43}$/.test(params.code_challenge)) refused = 'invalid_request';
    else if (!sameResource(params.resource)) refused = 'invalid_target';
    return { params, client, app: shownName(client, params.redirect_uri), refused };
  }
  function back(params, values) {
    const url = new URL(params.redirect_uri);
    for (const [name, value] of Object.entries({ ...values, ...(params.state ? { state: params.state } : {}), iss: origin })) url.searchParams.set(name, value);
    return url.href;
  }
  const query = params => new URLSearchParams(Object.entries(params).filter(([, value]) => value)).toString();
  const formMark = (actor, params) => createHmac('sha256', key).update(actor.sessionHash + '\n' + query(params)).digest('base64url');

  // Every connection starts with a sign-in, even in a browser that is already signed in. Otherwise somebody using
  // a shared computer could link their own AI app to the account that happens to be open there.
  const FRESH_LIFE = 10 * MINUTE;
  const freshMark = (actor, params, at) => at + '.' + createHmac('sha256', key).update('fresh\n' + at + '\n' + actor.sessionHash + '\n' + query(params)).digest('base64url');
  function isFresh(mark, actor, params) { const at = Number(String(mark || '').split('.')[0]); return at > now() - FRESH_LIFE && at <= now() && same(mark, freshMark(actor, params, at)); }

  function issue(grantId) {
    const access = store(), at = now(), token = secret(), refresh = secret();
    access.run('INSERT INTO ai_tokens(token_hash,grant_id,kind,expires_at) VALUES(?,?,?,?)', sha(token), grantId, 'access', at + ACCESS_LIFE);
    access.run('INSERT INTO ai_tokens(token_hash,grant_id,kind,expires_at) VALUES(?,?,?,?)', sha(refresh), grantId, 'refresh', at + REFRESH_LIFE);
    return { access_token: token, token_type: 'Bearer', expires_in: ACCESS_LIFE / 1000, refresh_token: refresh, scope: SCOPE };
  }
  function endGrant(id) {
    const access = store();
    access.run('UPDATE ai_grants SET revoked_at=COALESCE(revoked_at,?) WHERE id=?', now(), id);
    access.run('DELETE FROM ai_tokens WHERE grant_id=?', id);
    access.run("UPDATE ai_previews SET state='ended' WHERE grant_id=? AND state='ready'", id);
  }
  // A connection works only while the person could sign in themselves with the same password.
  function liveGrant(id) {
    const access = store(), grant = access.scalar('SELECT * FROM ai_grants WHERE id=?', id);
    if (!grant || grant.revoked_at) return null;
    const user = access.scalar('SELECT * FROM users WHERE id=?', grant.user_id);
    if (!user || access.isPlatformUser(user) || !same(grant.cred_mark, sha(user.password_hash))) { endGrant(id); return null; }
    const company = access.primaryMembership(grant.user_id);
    if (!user.active || !company?.active || !company.enabled || company.id !== grant.company_id || !permitted(user.id)) return null;
    return { ...grant, username: user.username };
  }
  function token(input) {
    const access = store(), at = now(), type = input.get('grant_type'), clientId = String(input.get('client_id') || '');
    if (!sameResource(String(input.get('resource') || ''))) throw problem('invalid_target', 'Wrong resource.');
    if (type === 'authorization_code') {
      const row = access.scalar('SELECT * FROM ai_codes WHERE code_hash=?', sha(input.get('code') || ''));
      if (!row) throw problem('invalid_grant', 'The code is not valid.');
      if (row.used_at) { endGrant(row.grant_id); throw problem('invalid_grant', 'The code was already used.'); }
      if (row.expires_at < at || row.client_id !== clientId || row.redirect_uri !== String(input.get('redirect_uri') || '')) throw problem('invalid_grant', 'The code is not valid.');
      const verifier = String(input.get('code_verifier') || '');
      if (!/^[A-Za-z0-9._~-]{43,128}$/.test(verifier) || !same(createHash('sha256').update(verifier).digest('base64url'), row.challenge)) throw problem('invalid_grant', 'The code check failed.');
      access.run('UPDATE ai_codes SET used_at=? WHERE code_hash=?', at, row.code_hash);
      if (!liveGrant(row.grant_id)) throw problem('invalid_grant', 'The connection has ended.');
      return issue(row.grant_id);
    }
    if (type === 'refresh_token') {
      const row = access.scalar("SELECT t.*,g.client_id FROM ai_tokens t JOIN ai_grants g ON g.id=t.grant_id WHERE t.token_hash=? AND t.kind='refresh'", sha(input.get('refresh_token') || ''));
      if (!row || row.expires_at < at || row.client_id !== clientId) throw problem('invalid_grant', 'Connect again.');
      // An old token used again long after it was replaced means that someone copied it.
      if (row.used_at && at - row.used_at > REFRESH_GRACE) { endGrant(row.grant_id); throw problem('invalid_grant', 'Connect again.'); }
      if (!liveGrant(row.grant_id)) throw problem('invalid_grant', 'The connection has ended.');
      if (!row.used_at) access.run('UPDATE ai_tokens SET used_at=? WHERE token_hash=?', at, row.token_hash);
      return issue(row.grant_id);
    }
    throw problem('unsupported_grant_type', 'Unsupported grant type.');
  }

  // ---- web addresses
  async function readBody(req) {
    const chunks = []; let size = 0;
    for await (const chunk of req) { size += chunk.length; if (size > 65536) throw problem('invalid_request', 'Too large.', 413); chunks.push(chunk); }
    return Buffer.concat(chunks).toString('utf8');
  }
  const json = (res, status, body, headers = {}) => { res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers }); res.end(JSON.stringify(body)); };
  function html(res, status, body) {
    res.setHeader('content-security-policy', `default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'`);
    res.setHeader('referrer-policy', 'same-origin');
    res.writeHead(status, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store' }); res.end(body);
  }
  const go = (res, location, headers = {}) => { res.writeHead(303, { location, 'cache-control': 'no-store', 'referrer-policy': 'no-referrer', ...headers }); res.end(); };
  const fromHere = req => {
    const source = String(req.headers.origin || '');
    if (source && source !== 'null') return source === origin;
    return ['same-origin', 'none'].includes(String(req.headers['sec-fetch-site'] || ''));
  };

  async function pages(req, res, url) {
    const access = store();
    if (url.pathname === '/oauth/authorize' && ['GET', 'HEAD'].includes(req.method)) {
      const { params, app, refused } = await checkRequest(url.searchParams);
      if (refused) return go(res, back(params, { error: refused }));
      const actor = access.authenticate(req);
      if (!actor || !isFresh(url.searchParams.get('fresh'), actor, params)) return html(res, 200, loginPage({ app, params }));
      if (actor.isSuper) return html(res, 200, loginPage({ app, params, error: 'Administrator accounts cannot be connected. Sign in with a company account.' }));
      if (!permitted(actor.userId)) return html(res, 200, loginPage({ app, params, error: 'Connect AI is not open for this account yet.' }));
      const company = access.primaryMembership(actor.userId);
      return html(res, 200, allowPage({ app, returnTo: new URL(params.redirect_uri).host, company: company?.name || 'your company', user: actor.displayName || actor.username, params, csrf: formMark(actor, params), switchUrl: '/oauth/authorize?' + query(params) }));
    }
    if (req.method !== 'POST') return html(res, 405, messagePage('Not available', 'Start the connection from Claude, ChatGPT or Gemini.'));
    if (!fromHere(req)) return html(res, 403, messagePage('Not allowed', 'This form was sent from another website.'));
    const form = new URLSearchParams(await readBody(req));
    const { params, client, app, refused } = await checkRequest(form);
    if (refused) return go(res, back(params, { error: refused }));
    if (url.pathname === '/oauth/login') {
      const username = String(form.get('username') || '').slice(0, 200);
      const answer = await dispatch.send({ method: 'POST', path: '/api/auth/login', body: { username, password: String(form.get('password') || '') }, remoteAddress: req.socket?.remoteAddress, userAgent: String(req.headers['user-agent'] || '') });
      const cookie = answer.headers.get('set-cookie');
      if (answer.status !== 200 || !cookie) return html(res, answer.status === 429 ? 429 : 401, loginPage({ app, params, username, error: answer.data?.error || 'Sign in did not work.' }));
      const entered = access.authenticate({ headers: { cookie: cookie.split(';')[0] } });
      if (!entered) return html(res, 401, loginPage({ app, params, username, error: 'Sign in did not work.' }));
      return go(res, '/oauth/authorize?' + query(params) + '&fresh=' + freshMark(entered, params, now()), { 'set-cookie': cookie });
    }
    const actor = access.authenticate(req);
    if (!actor || actor.isSuper || !permitted(actor.userId)) return go(res, '/oauth/authorize?' + query(params));
    if (!same(form.get('csrf') || '', formMark(actor, params))) return html(res, 403, messagePage('Please start again', 'This page is out of date. Start the connection again from your AI app.'));
    if (form.get('decision') !== 'allow') return html(res, 200, returnPage(app, back(params, { error: 'access_denied' })));
    const user = access.scalar('SELECT password_hash FROM users WHERE id=?', actor.userId), at = now(), grantId = randomUUID(), code = secret(), full = form.get('level') !== 'basic';
    access.run('INSERT INTO ai_grants(id,user_id,company_id,client_id,app_name,full_access,cred_mark,created_at,last_used) VALUES(?,?,?,?,?,?,?,?,?)', grantId, actor.userId, actor.activeCompanyId, client.id, app, full ? 1 : 0, sha(user.password_hash), at, at);
    access.run('INSERT INTO ai_codes(code_hash,grant_id,client_id,redirect_uri,challenge,expires_at) VALUES(?,?,?,?,?,?)', sha(code), grantId, client.id, params.redirect_uri, params.code_challenge, at + CODE_LIFE);
    access.auditRow(actor, actor.activeCompanyId, 'ai.connected', app + (full ? ' full access' : ' see and create'));
    // A page that moves on by itself: browsers stop a form from being redirected to another website.
    return html(res, 200, returnPage(app, back(params, { code })));
  }

  async function handle(req, res, url) {
    cleanUp();
    const p = url.pathname;
    try {
      if (['/oauth/authorize', '/oauth/login', '/oauth/allow'].includes(p)) {
        try { return await pages(req, res, url); }
        catch (error) { if (!error.oauth) throw error; return html(res, error.status, messagePage('This connection cannot continue', error.message)); }
      }
      if (req.method !== 'POST') return json(res, 405, { error: 'invalid_request' }, { allow: 'POST' });
      const text = await readBody(req);
      if (p === '/oauth/register') { let body; try { body = JSON.parse(text); } catch { throw problem('invalid_client_metadata', 'Send JSON.'); } return json(res, 201, register(body)); }
      const input = new URLSearchParams(text);
      // Some apps send their app id in the Authorization header instead of the form. No secret is used or checked.
      const basic = /^Basic ([A-Za-z0-9+/=]{1,600})$/.exec(req.headers.authorization || '');
      if (basic && !input.get('client_id')) { try { input.set('client_id', decodeURIComponent(Buffer.from(basic[1], 'base64').toString('utf8').split(':')[0])); } catch { throw problem('invalid_client', 'Unknown app.', 401); } }
      if (p === '/oauth/token') return json(res, 200, token(input));
      if (p === '/oauth/revoke') {
        const row = store().scalar('SELECT grant_id FROM ai_tokens WHERE token_hash=?', sha(input.get('token') || ''));
        if (row) endGrant(row.grant_id);
        return json(res, 200, {});
      }
      return json(res, 404, { error: 'not_found' });
    } catch (error) {
      if (error.oauth) return json(res, error.status, { error: error.oauth, error_description: error.message });
      console.error('[ai] sign-in problem:', error);
      return json(res, 500, { error: 'server_error' });
    }
  }

  const metadata = {
    resource: { resource, authorization_servers: [origin], scopes_supported: [SCOPE], bearer_methods_supported: ['header'], resource_name: 'itsme invoicey' },
    server: { issuer: origin, authorization_endpoint: origin + '/oauth/authorize', token_endpoint: origin + '/oauth/token', registration_endpoint: origin + '/oauth/register', revocation_endpoint: origin + '/oauth/revoke',
      scopes_supported: [SCOPE], response_types_supported: ['code'], response_modes_supported: ['query'], grant_types_supported: ['authorization_code', 'refresh_token'], code_challenge_methods_supported: ['S256'],
      token_endpoint_auth_methods_supported: ['none'], revocation_endpoint_auth_methods_supported: ['none'], client_id_metadata_document_supported: true, authorization_response_iss_parameter_supported: true }
  };

  function authenticate(req) {
    const match = /^Bearer ([A-Za-z0-9_-]{20,200})$/i.exec(String(req.headers.authorization || ''));
    if (!match) return null;
    const access = store(), row = access.scalar("SELECT * FROM ai_tokens WHERE token_hash=? AND kind='access'", sha(match[1]));
    if (!row || row.expires_at < now()) return null;
    const grant = liveGrant(row.grant_id); if (!grant) return null;
    access.run('UPDATE ai_grants SET last_used=? WHERE id=?', now(), grant.id);
    return { grantId: grant.id, userId: grant.user_id, companyId: grant.company_id, username: grant.username, app: grant.app_name, full: !!grant.full_access };
  }
  const list = userId => store().all('SELECT * FROM ai_grants WHERE user_id=? AND revoked_at IS NULL ORDER BY last_used DESC', userId).filter(row => liveGrant(row.id))
    .filter(row => store().scalar('SELECT 1 AS x FROM ai_tokens WHERE grant_id=? AND expires_at>? LIMIT 1', row.id, now()))
    .map(row => ({ id: row.id, app: row.app_name, fullAccess: !!row.full_access, connectedAt: new Date(row.created_at).toISOString(), lastUsed: new Date(row.last_used).toISOString() }));
  function revoke(userId, grantId) {
    const row = store().scalar('SELECT * FROM ai_grants WHERE id=? AND user_id=? AND revoked_at IS NULL', grantId, userId);
    if (!row) return false; endGrant(row.id); return true;
  }
  return { handle, metadata, permitted, authenticate, list, revoke, limit, store };
}
