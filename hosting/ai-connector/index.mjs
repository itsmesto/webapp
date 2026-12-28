// Connects Claude and ChatGPT to a person's own Invoicey account (MCP over HTTPS).
import { createDispatch } from './dispatch.mjs';
import { createOAuth } from './oauth.mjs';
import { createTools, INSTRUCTIONS, TOOLS, ToolError } from './tools.mjs';

const MODERN = '2026-07-28', LEGACY = ['2025-11-25', '2025-06-18', '2025-03-26'], META = 'io.modelcontextprotocol/';
const SERVER = { name: 'lk.itsmesto/invoicey', title: 'itsme invoicey', version: '1.0.0' };
const PUBLIC = TOOLS.map(({ name, title, description, inputSchema, annotations }) => ({ name, title, description, inputSchema, annotations }));

export function createAiConnector({ getAccess, getHandler, origin, guard, usersFile }) {
  const dispatch = createDispatch({ getHandler, getAccess, origin });
  const oauth = createOAuth({ getAccess, dispatch, origin, usersFile });
  const runTool = createTools({ dispatch, getAccess, getStore: oauth.store, origin });

  const json = (res, status, body, headers = {}) => { res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers }); res.end(body === undefined ? undefined : JSON.stringify(body)); };
  const headerText = value => { const match = /^=\?base64\?(.*)\?=$/.exec(value ?? ''); return match ? Buffer.from(match[1], 'base64').toString('utf8') : value; };

  async function answer(who, message, headers) {
    const { id, method } = message ?? {}, params = message?.params ?? {};
    const fail = (code, text, status = 200, data) => ({ status, body: { jsonrpc: '2.0', id: id ?? null, error: { code, message: text, ...(data ? { data } : {}) } } });
    if (message?.jsonrpc !== '2.0' || typeof method !== 'string') return fail(-32600, 'Send one JSON-RPC message.', 400);
    // Since 2026-07-28 each request names its version. Older clients start with "initialize". Both work.
    const inHeader = headers['mcp-protocol-version'], inBody = params._meta?.[META + 'protocolVersion'];
    const modern = method !== 'initialize' && (inBody !== undefined || (inHeader !== undefined && !LEGACY.includes(inHeader)));
    if (modern) {
      if (inHeader !== inBody) return fail(-32020, 'MCP-Protocol-Version must equal the version in _meta.', 400);
      if (inBody !== MODERN) return fail(-32022, 'Unsupported protocol version', 400, { supported: [MODERN, ...LEGACY], requested: inBody });
      if (headers['mcp-method'] !== method) return fail(-32020, 'Mcp-Method must equal the method.', 400);
      if (method === 'tools/call' && headerText(headers['mcp-name']) !== params.name) return fail(-32020, 'Mcp-Name must equal the tool name.', 400);
    }
    if (id === undefined) return { status: 202 };
    const reply = result => ({ status: 200, body: { jsonrpc: '2.0', id, result: modern ? { resultType: 'complete', ...result, _meta: { [META + 'serverInfo']: SERVER } } : result } });
    const fresh = modern ? { ttlMs: 3600000, cacheScope: 'public' } : {};
    if (modern && method === 'server/discover') return reply({ supportedVersions: [MODERN, ...LEGACY], capabilities: { tools: {} }, instructions: INSTRUCTIONS, ...fresh });
    if (method === 'initialize') return reply({ protocolVersion: LEGACY.includes(params.protocolVersion) ? params.protocolVersion : LEGACY[0], capabilities: { tools: {} }, serverInfo: SERVER, instructions: INSTRUCTIONS });
    if (!modern && method === 'ping') return reply({});
    if (method === 'tools/list') return reply({ tools: PUBLIC, ...fresh });
    if (method !== 'tools/call') return fail(-32601, 'Method not found', modern ? 404 : 200);
    if (!oauth.limit('tools:' + who.grantId, 120, 60e3)) return reply({ isError: true, content: [{ type: 'text', text: 'Too many requests. Wait a minute.' }] });
    try { return reply({ content: [{ type: 'text', text: JSON.stringify(await runTool(who, params.name, params.arguments)) }] }); }
    catch (error) {
      if (!(error instanceof ToolError)) console.error('[ai] tool problem:', params.name, error);
      return reply({ isError: true, content: [{ type: 'text', text: error instanceof ToolError ? error.message : 'Invoicey could not complete this. Search for the record to check it before trying again.' }] });
    }
  }

  async function mcp(req, res) {
    const who = oauth.authenticate(req);
    if (!who) return json(res, 401, { error: 'invalid_token', error_description: 'Connect your itsme invoicey account.' }, { 'www-authenticate': `Bearer ${req.headers.authorization ? 'error="invalid_token", ' : ''}resource_metadata="${origin}/.well-known/oauth-protected-resource/mcp", scope="invoicey"` });
    if (req.method !== 'POST') return json(res, 405, { error: 'Use POST.' }, { allow: 'POST' });
    const chunks = []; let size = 0;
    for await (const chunk of req) { size += chunk.length; if (size > 1048576) return json(res, 413, { error: 'Too large.' }); chunks.push(chunk); }
    let message; try { message = JSON.parse(Buffer.concat(chunks).toString('utf8')); } catch { return json(res, 400, { jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error' } }); }
    const { status, body } = await answer(who, message, req.headers);
    return json(res, status, body);
  }

  // The Connect AI panel in Company Settings.
  function connections(req, res, url) {
    if (guard(req, res, url)) return;
    const actor = getAccess().authenticate(req);
    if (!actor) return json(res, 401, { error: 'Sign in to continue.' });
    if (actor.isSuper) return json(res, 403, { error: 'Administrator accounts cannot be connected.' });
    if (!oauth.permitted(actor.userId)) return json(res, 200, { available: false });
    if (req.method === 'GET' && url.pathname === '/api/ai-connections') return json(res, 200, { available: true, address: origin + '/mcp', connections: oauth.list(actor.userId) });
    const id = /^\/api\/ai-connections\/([0-9a-f-]{36})$/.exec(url.pathname)?.[1];
    if (req.method === 'DELETE' && id) {
      if (!oauth.revoke(actor.userId, id)) return json(res, 404, { error: 'That connection was not found.' });
      getAccess().auditRow(actor, actor.activeCompanyId, 'ai.disconnected');
      return json(res, 200, { success: true });
    }
    return json(res, 404, { error: 'Not found' });
  }

  // Returns true when the address belongs to the connector.
  return function handle(req, res, url) {
    const p = url.pathname, safely = work => { Promise.resolve().then(work).catch(error => { console.error('[ai]', error); if (!res.headersSent) json(res, 500, { error: 'server_error' }); }); return true; };
    const metadata = { '/.well-known/oauth-protected-resource': 'resource', '/.well-known/oauth-protected-resource/mcp': 'resource', '/.well-known/oauth-authorization-server': 'server' }[p];
    if (metadata) { res.setHeader('access-control-allow-origin', '*'); json(res, 200, oauth.metadata[metadata]); return true; }
    if (p === '/mcp') return safely(() => mcp(req, res));
    if (p.startsWith('/oauth/')) return safely(() => oauth.handle(req, res, url));
    if (p === '/api/ai-connections' || p.startsWith('/api/ai-connections/')) return safely(() => connections(req, res, url));
    return false;
  };
}
